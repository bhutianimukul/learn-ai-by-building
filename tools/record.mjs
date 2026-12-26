// Records replies of one pinned open model for a lesson. Runs on a GitHub runner, not on a laptop:
//   gh workflow run record.yml -f job=<name>     (.github/workflows/record.yml, job file recordings/<name>.json)
// Job file: { model, revision, dtype, max_new_tokens, items: [{ id, messages | text, max_new_tokens?, scores? }] }
//   messages  uses the model's own chat template.   text  is sent as it is, with no template.
//   scores    strings whose first token's raw score (logit) is wanted at the first step, before anything is picked.
// A job with `texts: [...]` instead of items records one embedding per text (mean pooling, length 1, 5 decimals).
// A job with `queries: {id: text}` and `passages: {id: text}` instead records a cross-encoder's score for every pair, one
//   pair per call: with 8-bit weights the other rows of a batch would change a score a little. `check` holds the example
//   of the model's page, and the run stops if the scores are far from it. `timing` measures batches: { repeats, queries, sets }.
// `embedder: { model, revision, dtype }` in a job with items adds one embedding for each reply and each line of it.
// `build: [script, ...arguments]` runs a Python file of this repository that prints the rest of the job as JSON.
// Decoding is always greedy, so the same files on the same kind of machine give the same text.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { AutoModelForCausalLM, AutoModelForSequenceClassification, AutoTokenizer, env, pipeline } from '@huggingface/transformers';

const [jobPath, outPath] = process.argv.slice(2);
const job = JSON.parse(readFileSync(jobPath, 'utf8'));
if (job.build) {
  const [script, ...args] = job.build;
  Object.assign(job, JSON.parse(execFileSync('python3', [join(dirname(jobPath), '..', script), ...args], { encoding: 'utf8', maxBuffer: 2 ** 26 })));
}
for (const m of [job, job.embedder]) {
  if (m && !/^[0-9a-f]{40}$/.test(m.revision || '')) throw new Error('Pin the model: revision must be a full commit id.');
}
const machine = `GitHub Actions runner, CPU (${cpus()[0].model}, ${cpus().length} threads)`;
if (job.texts) {
  const embed = await pipeline('feature-extraction', job.model, { revision: job.revision, dtype: job.dtype, device: 'cpu' });
  const vectors = {};
  for (const t of job.texts) vectors[t] = Array.from((await embed(t, { pooling: 'mean', normalize: true })).data, (x) => +x.toFixed(5));
  writeFileSync(outPath, JSON.stringify({ job: basename(jobPath), model: job.model, revision: job.revision, dtype: job.dtype, library: `@huggingface/transformers ${env.version}`, machine, date: new Date().toISOString().slice(0, 10), vectors }));
  console.log(`${Object.keys(vectors).length} embeddings`);
  process.exit(0);
}
if (job.queries) {
  const tok = await AutoTokenizer.from_pretrained(job.model, { revision: job.revision });
  const model = await AutoModelForSequenceClassification.from_pretrained(job.model, { revision: job.revision, dtype: job.dtype, device: 'cpu' });
  const score = async (query, passages) => {
    const inputs = tok(passages.map(() => query), { text_pair: passages, padding: true, truncation: true });
    const { logits } = await model(inputs);
    return { scores: Array.from(logits.data, Number), tokens: inputs.input_ids.dims[1] };
  };
  const got = (await score(job.check.query, job.check.passages)).scores;
  console.log('check', got, 'expected', job.check.expect);
  if (got.length !== job.check.expect.length || got.some((x, i) => Math.abs(x - job.check.expect[i]) > 0.5)) throw new Error('The scores differ from the example on the page of the model.');

  const passages = Object.keys(job.passages), scores = {}, tokens = {};
  for (const [id, query] of Object.entries(job.queries)) {
    scores[id] = []; tokens[id] = [];
    for (const p of passages) {
      const one = await score(query, [job.passages[p]]);
      scores[id].push(+one.scores[0].toFixed(3));
      tokens[id].push(one.tokens);
    }
    console.log(id, passages[scores[id].indexOf(Math.max(...scores[id]))], Math.max(...scores[id]));
  }

  const { repeats, queries, sets } = job.timing;
  const clock = async (run) => {           // milliseconds, after two runs that do not count
    const ms = [];
    for (let n = -2; n < repeats; n++) {
      const started = performance.now();
      await run(queries[(n + 2) % queries.length]);
      if (n >= 0) ms.push(+(performance.now() - started).toFixed(2));
    }
    return ms;
  };
  const timing = {};
  for (const [name, texts] of Object.entries(sets)) {
    timing[name] = { pieces: texts.length, tokens: (await score(queries[0], texts)).tokens, ms: await clock((q) => score(q, texts)) };
  }
  const embed = await pipeline('feature-extraction', job.embedder.model, { revision: job.embedder.revision, dtype: job.embedder.dtype, device: 'cpu' });
  timing['embed the question'] = { ms: await clock((q) => embed(q, { pooling: 'mean', normalize: true })) };
  writeFileSync(outPath, JSON.stringify({ job: basename(jobPath), commit: process.env.GITHUB_SHA, model: job.model, revision: job.revision, dtype: job.dtype, library: `@huggingface/transformers ${env.version}`, machine, date: new Date().toISOString().slice(0, 10), check: got, timing, passages, scores, tokens }));
  process.exit(0);
}
if (new Set(job.items.map((i) => i.id)).size !== job.items.length) throw new Error('Two items share an id.');

const at = { revision: job.revision };
const tok = await AutoTokenizer.from_pretrained(job.model, at);
const model = await AutoModelForCausalLM.from_pretrained(job.model, { ...at, dtype: job.dtype, device: 'cpu' });
const eos = Number(tok.eos_token_id);

const done = {};
let vectors;                            // only with an embedder
const save = () => writeFileSync(outPath, JSON.stringify({
  job: basename(jobPath), model: job.model, revision: job.revision, dtype: job.dtype, decoding: 'greedy', library: `@huggingface/transformers ${env.version}`,
  machine, date: new Date().toISOString().slice(0, 10), replies: done,
  ...(job.embedder && { commit: process.env.GITHUB_SHA, embedder: job.embedder, vectors }),
}, null, job.embedder ? 0 : 1));

for (const [n, item] of job.items.entries()) {
  // {{reply:ID}} in a message becomes the earlier reply ID of this job, unchanged.
  const messages = item.messages?.map((m) => ({ ...m, content: m.content.replace(/\{\{reply:([^}]+)\}\}/g, (_, id) => done[id].reply) }));
  const inputs = messages
    ? tok.apply_chat_template(messages, { add_generation_prompt: true, return_dict: true })
    : tok(item.text);
  const started = performance.now();
  const input = inputs.input_ids.dims[1];
  const row = { input };
  if (item.scores) {
    const { logits } = await model(inputs);
    const last = logits.slice(0, -1).tolist().flat();
    row.scores = item.scores.map((s) => +last[tok.encode(s, { add_special_tokens: false })[0]].toFixed(2));
  }
  const cap = item.max_new_tokens ?? job.max_new_tokens;
  const out = await model.generate({ ...inputs, max_new_tokens: cap, do_sample: false });
  const ids = Array.from(out.data, Number).slice(input);
  row.output = ids.length;
  row.ended = ids.at(-1) === eos;       // false: the limit cut the reply
  row.reply = tok.decode(ids.filter((i) => i !== eos), { skip_special_tokens: true });
  if (job.embedder) row.ms = Math.round(performance.now() - started);
  done[item.id] = row;
  console.log(`${n + 1}/${job.items.length} ${item.id} ${((performance.now() - started) / 1000).toFixed(1)}s ${JSON.stringify(row.reply.slice(0, 80))}`);
  save();                               // after every reply, so a run that is stopped keeps what it has
}

if (job.embedder) {
  const embed = await pipeline('feature-extraction', job.embedder.model, { revision: job.embedder.revision, dtype: job.embedder.dtype, device: 'cpu' });
  // The same pattern as LINE in code/_lib/rewrites.py: a line without a bullet, a number or quotes around it.
  const clean = (line) => line.match(/^\s*(?:(?:[-*•]|\d+[.)])\s+)?["“]?(.*?)["”]?\s*$/)[1];
  const texts = Object.values(done).flatMap(({ reply }) => [reply.trim(), ...reply.split('\n').map(clean)]);
  vectors = {};
  for (const t of new Set(texts.filter(Boolean))) vectors[t] = Array.from((await embed(t, { pooling: 'mean', normalize: true })).data, (x) => +x.toFixed(5));
  save();
  console.log(`${Object.keys(vectors).length} embeddings`);
}
