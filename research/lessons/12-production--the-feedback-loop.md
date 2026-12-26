# Claims sheet: 12-production/the-feedback-loop

Written 2026-12-26. Pages read as raw text.

## Where the numbers come from

`code/_lib/feedback_desk.py`, a seeded simulation. Texts, faults and chances are invented. `code/12-production/the-feedback-loop.py` asserts the numbers. The widget holds a copy: a script compared all 9,000 traces, the reading lists, the cases and the split with the Python, and they were equal.

The salt of the split was chosen so that six of the twelve questions are on each side. The lesson says so.

## Claims

| Claim | Quote or value | Source |
|---|---|---|
| Explicit feedback | "Low response rates", "Unhappy users more likely to respond" | langfuse.com, User Feedback |
| Implicit feedback | "High volume on every interaction", "Ambiguous signals" | same |
| Production to CI | "when production monitoring reveals new failure patterns through error analysis and evals, add representative examples to your CI dataset" | hamel.dev, evals FAQ |
| Random part | "Keep some random traces in every batch." | same |
| Reports to tests | "Converting user-reported failures into test cases ensures your suite reflects actual usage" | anthropic.com, Demystifying evals |
| Limits of feedback | "Sparse and self-selected", "Users rarely explain why something failed" | same |
| Thumbs as reward | "the update introduced an additional reward signal based on user feedback—thumbs-up and thumbs-down data from ChatGPT"; "in aggregate, these changes weakened the influence of our primary reward signal"; "User feedback in particular can sometimes favor more agreeable responses" | openai.com, Expanding on sycophancy |
| Fine-tuning closed | "shut down on December 15, 2026"; existing models usable "until its base model shuts down" | developers.openai.com, Deprecations |
| Fine-tuning closure, steps | Notice date May 7, 2026: no new users; July 2, 2026: no training jobs without inference in the past 60 days; Dec 15, 2026: API and dashboard tab gone | same |
| What to do with saved data | "try few-shot prompting"; "For direct preference optimization (DPO) datasets, use the preferred response from each pair. Test the prompt on examples you didn't include." | developers.openai.com, Model optimization |
| Preferences from edits | "infers a description of the user's latent preference based on historic edit data"; fine-tuning is "costly, challenging to scale with the number of users, and may even degrade its performance on other tasks" | arXiv 2404.15269, abstract, first version 2024-04-23, last revised 2024-11-23 |

## Could not confirm

- Shankar and Husain, Evals for AI Engineers (the source named in the plan). Not opened. The lesson takes nothing from it.
- Real rates of ratings or of silent failures. The page calls its own rates invented.
- Fine-tuning offers of other vendors. The page says they were not compared.

## Browser list

- `<loop-desk>`: the table and the select at 390 px, both themes, keyboard.
- The flow for a bad trace with an email address, for a quiet one and for a fine one, on both widths. Longest drawing is about 320 units high on a phone.
- The table row with `[[Preference pair\|preference-pair]]` renders as a term.
- Experiment 1 and the rate exercise build six weeks: check their time in the browser.
