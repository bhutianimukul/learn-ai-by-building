// Records replies of one pinned open model for a lesson. Runs on a GitHub runner, not on a laptop:
//   gh workflow run record.yml -f job=<name>     (.github/workflows/record.yml, job file recordings/<name>.json)
// Job file: { model, revision, dtype, max_new_tokens, items: [{ id, messages | text, max_new_tokens?, scores? }] }
//   messages  uses the model's own chat template.   text  is sent as it is, with no template.
//   scores    strings whose first token's raw score (logit) is wanted at the first step, before anything is picked.
// A job with `texts: [...]` instead of items records one embedding per text (mean pooling, length 1, 5 decimals).
// Decoding is always greedy, so the same files on the same kind of machine give the same text.
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { basename } from 'node:path';
import { AutoModelForCausalLM, AutoTokenizer, env, pipeline } from '@huggingface/transformers';

const [jobPath, outPath] = process.argv.slice(2);
const job = JSON.parse(readFileSync(jobPath, 'utf8'));
if (!/^[0-9a-f]{40}$/.test(job.revision || '')) throw new Error('Pin the model: revision must be a full commit id.');
const machine = `GitHub Actions runner, CPU (${cpus()[0].model}, ${cpus().length} threads)`;
if (job.texts) {
  const embed = await pipeline('feature-extraction', job.model, { revision: job.revision, dtype: job.dtype, device: 'cpu' });
  const vectors = {};
  for (const t of job.texts) vectors[t] = Array.from((await embed(t, { pooling: 'mean', normalize: true })).data, (x) => +x.toFixed(5));
  writeFileSync(outPath, JSON.stringify({ job: basename(jobPath), model: job.model, revision: job.revision, dtype: job.dtype, library: `@huggingface/transformers ${env.version}`, machine, date: new Date().toISOString().slice(0, 10), vectors }));
  console.log(`${Object.keys(vectors).length} embeddings`);
  process.exit(0);
}
if (new Set(job.items.map((i) => i.id)).size !== job.items.length) throw new Error('Two items share an id.');

const at = { revision: job.revision };
const tok = await AutoTokenizer.from_pretrained(job.model, at);
const model = await AutoModelForCausalLM.from_pretrained(job.model, { ...at, dtype: job.dtype, device: 'cpu' });
const eos = Number(tok.eos_token_id);

const done = {};
const save = () => writeFileSync(outPath, JSON.stringify({
  job: basename(jobPath), model: job.model, revision: job.revision, dtype: job.dtype, decoding: 'greedy', library: `@huggingface/transformers ${env.version}`,
  machine, date: new Date().toISOString().slice(0, 10), replies: done,
}, null, 1));

for (const [n, item] of job.items.entries()) {
  const inputs = item.messages
    ? tok.apply_chat_template(item.messages, { add_generation_prompt: true, return_dict: true })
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
  done[item.id] = row;
  console.log(`${n + 1}/${job.items.length} ${item.id} ${((performance.now() - started) / 1000).toFixed(1)}s ${JSON.stringify(row.reply.slice(0, 80))}`);
  save();                               // after every reply, so a run that is stopped keeps what it has
}
