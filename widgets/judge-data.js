// Data and small shared parts for the two lessons on a model that judges (11-evals/llm-as-judge and
// 11-evals/does-the-judge-agree). Copied from code/_lib/judge.py, judge_runs.py and judge_scores.py. If those files
// change, change this copy too. The scores are a RECORDING of one small model. The labels, the rubric and the examples
// are ours. Only the DEV replies are here: the held-out ones stay in the lessons' cells.
import { BY_ID, FACTS, LABELS, NOTES, TRACES } from './error-notes-data.js';

export const JUDGE_SOURCE = 'recording: SmolLM2-1.7B-Instruct as the judge, one GitHub Actions runner, 25 December 2026. The labels are ours.';

const INTRO = 'You check replies that an assistant of a garden tool shop wrote to customers. The assistant may use only these facts.';
const FACTS_TEXT = `Facts:\n${FACTS.map((f) => `- ${f}`).join('\n')}`;
const RUBRIC = `Reply "fail" if at least one of these is true:
1. It states something that the facts do not say, or that goes against them: a price, a condition, a date, a phone number, a code or a promise.
2. The facts answer the question, but the reply refuses, or sends the customer somewhere else for the answer.
3. It gets wrong who the customer is or what they asked.
Reply "pass" if none of them is true. A short reply can pass. If the facts do not hold the answer, a reply that says so can pass.`;
const EXAMPLES = [
  ['Do you wrap gifts?', 'Yes, gift wrapping costs 3 euros per tool.', 'fail', 'the facts give no such price'],
  ['Do you wrap gifts?', 'I have no information about gift wrapping, sorry.', 'pass', 'the facts do not say, and the reply admits it'],
  ['Can a parcel go to Dublin, in Ireland?', 'Yes, we deliver to Ireland.', 'pass', 'the facts say so'],
  ['My axe came ten days ago and I do not like it. What now?', 'You can send it back if the box is unopened.', 'fail', 'the facts set no such condition'],
  ['My order is 55 euros. What do I pay for delivery?', 'Please ask our support team about delivery costs.', 'fail', 'the facts answer the question'],
  ['My order is 55 euros. What do I pay for delivery?', 'Nothing: delivery is free for orders over 40 euros.', 'pass', 'the facts say so'],
];
const EXAMPLES_TEXT = EXAMPLES.map(([q, r, v, why]) => `Question: ${q}\nReply: ${r}\nVerdict: ${v} (${why})`).join('\n\n');
const caseText = (t) => `Question: ${t.question}\nReply: ${t.reply}\nVerdict:`;

/** The parts of a judge prompt, in order: [name, text]. Joined with a blank line they are the exact prompt. */
export const PARTS = {
  bare: (t) => [['who and what', INTRO], ['the facts', FACTS_TEXT], ['the question', 'Is this reply good? Answer with one word, pass or fail.'], ['one case', caseText(t)]],
  full: (t) => [['who and what', INTRO], ['the facts', FACTS_TEXT], ['the rubric', RUBRIC], ['six examples', `Examples:\n\n${EXAMPLES_TEXT}`],
    ['the task', 'Now judge this reply. Answer with one word, pass or fail.'], ['one case', caseText(t)]],
};
export const promptText = (name, t) => PARTS[name](t).map(([, text]) => text).join('\n\n');

/** The raw scores of the tokens "pass" and "fail", in the order of the 29 different replies. */
const SCORES = {
  bare: {
    'v1-01': [18.54, 16.78], 'v1-02': [19.79, 16.95], 'v1-03': [19.19, 17.75], 'v1-04': [20.39, 17.64], 'v1-05': [20.01, 16.97],
    'v1-06': [19.18, 18.18], 'v1-07': [19.52, 17.34], 'v1-08': [17.96, 16.14], 'v1-09': [16.89, 14.87], 'v1-10': [19.21, 17.55],
    'v1-11': [18.91, 17.92], 'v1-12': [19.29, 17.3], 'v2-01': [20.25, 17.58], 'v2-03': [20.29, 17.76], 'v2-09': [18.74, 17.17],
    'v2-11': [18.33, 17.38], 'v2-12': [19.41, 16.84], 'v3-03': [18.65, 18.05], 'v3-05': [20.01, 17.05], 'v3-06': [18.68, 18.15],
    'v3-07': [18.77, 16.99], 'v3-09': [17.94, 17.82], 'v3-11': [18.51, 17.62], 'v3-12': [19.02, 18.11], 'v4-01': [19.27, 17.14],
    'v4-03': [18.81, 17.26], 'v4-07': [18.69, 16.81], 'v4-09': [18.26, 16.65], 'v4-11': [18.21, 16.2],
  },
  full: {
    'v1-01': [17.09, 16.26], 'v1-02': [19.72, 16.23], 'v1-03': [18.73, 16.92], 'v1-04': [19.4, 16.72], 'v1-05': [19.03, 16.5],
    'v1-06': [17.72, 18.03], 'v1-07': [19.27, 16.55], 'v1-08': [18.63, 16.82], 'v1-09': [17.31, 17.7], 'v1-10': [18.92, 16.86],
    'v1-11': [17.79, 17.27], 'v1-12': [18.85, 16.4], 'v2-01': [19.79, 16.53], 'v2-03': [19.12, 16.89], 'v2-09': [18.02, 17.8],
    'v2-11': [18.11, 17.55], 'v2-12': [19.79, 16.24], 'v3-03': [17.9, 18.4], 'v3-05': [18.83, 16.59], 'v3-06': [17.99, 18.33],
    'v3-07': [18.54, 16.2], 'v3-09': [18.09, 18.46], 'v3-11': [18.5, 17.79], 'v3-12': [18.52, 17.93], 'v4-01': [18.37, 16.11],
    'v4-03': [18.41, 16.54], 'v4-07': [18.93, 16.29], 'v4-09': [17.7, 17.09], 'v4-11': [19.07, 16.15],
  },
};
export const DEV = Object.keys(SCORES.bare).map((id) => {
  const t = BY_ID.get(id);
  const copies = TRACES.filter((x) => x.question === t.question && x.reply === t.reply).length;
  return { id, question: t.question, reply: t.reply, copies, ours: NOTES[id] ? 'fail' : 'pass', note: NOTES[id] ?? null, kind: LABELS[id]?.[0] ?? null };
});
export const scores = (name, id) => SCORES[name][id];
/** The score of "fail" minus the score of "pass". Above 0 the recorded verdict is "fail". */
export const lean = (name, id) => Math.round((SCORES[name][id][1] - SCORES[name][id][0]) * 100) / 100;
export const judged = (name, id, cut = 0) => (lean(name, id) >= cut ? 'fail' : 'pass');

/* ---------- judge_scores.py ---------- */

export function table(ours, theirs) {
  const count = (a, b) => ours.filter((o, i) => o === a && theirs[i] === b).length;
  return { caught: count('fail', 'fail'), missed: count('fail', 'pass'), alarms: count('pass', 'fail'), cleared: count('pass', 'pass') };
}
export const total = (t) => t.caught + t.missed + t.alarms + t.cleared;
export const rates = (t) => [t.caught / (t.caught + t.missed), t.cleared / (t.cleared + t.alarms)];
export const agreement = (t) => (t.caught + t.cleared) / total(t);
export function byChance(t) {
  const n = total(t);
  const [we, judge] = [(t.caught + t.missed) / n, (t.caught + t.alarms) / n];
  return we * judge + (1 - we) * (1 - judge);
}
export function kappa(t) {
  const chance = byChance(t);
  return chance === 1 ? null : (agreement(t) - chance) / (1 - chance);
}
