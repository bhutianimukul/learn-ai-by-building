# Claim and link check: 8-building/when-not-to-use-an-llm

Stage 4, checked 25 December 2026. All external pages opened that day.

## Must fix

### M1. The patched rules also change the order of the labels
Go deeper, "Patching rules by reading their failures" (and `d4-patch`). The cell builds `patched` in the order docs, fix, chore, feat. `KEYWORDS` is fix, feat, docs, chore, and the first match wins. So the cell adds 12 words **and** changes the priority. Recomputed from `code/_lib/commit_notes.py`:

| Change | the 24 read | the other 200 |
|---|---|---|
| original rules | 8 | 105 |
| 12 words only | 19 | 114 |
| new order only | 11 | 120 |
| both (the cell) | 23 | 131 |

"Twelve keywords bought 26 subjects" is false: the words alone bought 9.

Suggested: "This cell does that: 12 new keywords, and a new order for the labels (docs, fix, chore, feat), each chosen by looking at failing subjects." and "The changes bought 26 subjects." Also fix the glossary entries `overfitting` and `test-set` if they say only keywords were added, and exam rubric 4 ("twelve keywords ... took the rules from 8 to 23" → "twelve keywords and a new label order"). The alternative is to keep the original order in the cell and change the numbers to 19/24 and 114/200 everywhere (prose, r3, glossary, exam, claims sheet).

### M2. "None of them sends everything to one" is false
Lesson, after the three cards. Slack's hybrid pipeline sends each test file to Claude: the codemod runs first, then the prompt says "Complete the conversion for the test file within <codemod></codemod> tags." and "Return the entire file with all converted test cases". The model gets less work, not fewer files. Intercom's post is only about the language-detection step; Fin still answers with a language model.
https://slack.engineering/balancing-old-tricks-with-new-feats-ai-powered-conversion-from-enzyme-to-react-testing-library-at-slack/

Suggested: "All three teams use language models. Each gave part of the job to a cheaper or more predictable tool."
Heading "Three teams that kept the model small" → "Three teams that gave the model a smaller job" (Slack used Claude 2.1 and Thumbtack's post does not call its model small).
Exam question 12(d) and rubric 12(d) need the same change.

### M3. Thumbtack is not "three layers"
The post says the pipeline "runs two primary checks" (rule engine and ML model) whose results are "aggregated in the results resolver", then suspicious messages go to "a manual review team". Figure 2 of the post shows the rule engine running **beside** the filter on every message, not in front of it. Only the old CNN and the fine-tuned model form a cascade (80% / 20%). The rules never save the model a call, and the card leaves out the human reviewers.
https://medium.com/thumbtack-engineering/using-genai-to-enhance-trust-and-safety-at-thumbtack-2b8355556f1f

Card `surprise`, suggested: "The old model was not thrown away when the better one arrived. It became a filter, with its threshold adjusted, in front of the expensive one. The keyword rules run beside that pair on every message, and flagged messages go to a human review team. The post gives precision and recall only as ratios against the old system."
(The present last sentence, "gives ratios against the old system, not absolute numbers", is too wide: the post gives AUC 0.56 and 0.93.)
Card `built`: "The old small model" → "Their old model".
Resource `thumbtack-trust-safety-llm-post`: "A production system with keyword rules running beside a two-step cascade: an older model as a filter, then a fine-tuned language model that sees about a fifth of the messages. Flagged messages go to human review."
Exam rubric 12(a): replace "what are the three layers" with "which parts check a message".

### M4. Intercom: the language model was not used only once, and the live comparison has a limit that is missing
https://fin.ai/research/building-a-better-language-detection-model-for-fin
- The post also used an LLM to check label quality ("using a separate LLM as a judge"), to label the test set ("about 6K LLM labelled examples") and to judge the live test. It used about 800K FineWeb2 examples besides the 100K chats.
- "Both models achieved over 99% accuracy overall" was measured only on conversations "where both models would have made some prediction", scored by an LLM. So it leaves out the cases fastText declined. The post also says that in the disagreements (under 1%) "RoBERTa outperformed FastText by a margin of 20pp". "The ten-point gap ... nearly vanished on live traffic" is not supported as written.

Card `built`, suggested: "... for 45 languages. They trained on public web text and on about 100K of their own chats, which a language model labelled offline."
Card `surprise`, suggested: "The gap looks much smaller on live traffic. On conversations where both detectors gave an answer, “both models achieved over 99% accuracy overall”, as judged by a language model. They disagreed in fewer than 1% of cases, and there the new model was 20 points more accurate. Their explanation for the difference from the test set is that the test set was balanced across languages, while about half of real chats are English. A language model did have jobs here, offline: labelling data and judging results."
Card `happened`: "about 6,000 examples" → "about 6,000 examples labelled by a language model".
Lesson "Where the labels come from": "The Intercom card above did this for about 100,000 conversations" → "The Intercom card above labelled about 100,000 conversations this way, and checked a sample with a second language model, not by hand."
Exam rubric 12(c): "once, offline" → "offline, to label training data (and to check and judge)".

### M5. The test was made harder after a first score, and the lesson does not say so
Claims sheet, "Notes for later stages": the first run gave 23 of 24, so 8 of the 24 free-form subjects were replaced. The lesson's own rule in Go deeper is "a score counts only on examples that the tool's author, human or program, did not see".

Where: Code along intro, directly after "Every subject was written for this course." Suggested:
"The test was not written blind. The first 24 free-form subjects gave the classifier 23 right, which looked too easy, so we swapped 8 of them for harder ones after seeing that score. So 20 of 24 shows how the method behaves. It does not measure how it would do on your repository."

What it weakens (all are numbers from a test set the author shaped):
- "right on 20 of 24" and the comparison with the keyword rules' 8 (the swaps may have been harder for one tool than the other).
- The learning curve 8, 10, 15, 18, 20, and "most of the gain came from the first ten examples of each label".
- The split 16 / 17 / 7, "33 of 40 never reach a language model", and so the $102 against $585.
- The threshold table, in particular "at 0.9 ... 8, all right".
- Exam rubric 4 ("on a test set it never saw": true of the classifier, not of its author).

The same applies to "200 subjects nobody read while patching" / "200 subjects nobody had read" (`d4-patch`, Go deeper, recall r3, glossary `overfitting` and `test-set`, exam rubric 4). The same author wrote those 200. Suggested: "200 subjects that played no part in choosing the new words" (and "order").

## Should fix

### S1. The paper's conditions are missing
Go deeper, "When the language model should take a lower layer". https://arxiv.org/pdf/2504.04277
The prompts were **zero-shot** (no examples), the model used was GPT-4o mini (GPT-4o did no better), the task had 95 categories and the classifier learned from 37,634 labelled descriptions. Accuracy was 44.1% against 29.5%, so "49.5% higher" is relative. The authors say few-shot prompting was not tried. "Their closing sentence" is also wrong: the proprietary-data sentence is followed by another, and it says "may".

Suggested: "... two ways: a classifier built on embeddings (...), trained on 37,634 labelled requests, and prompts with no examples to GPT-4o mini. With 95 categories, the classifier's top answer was right 44.1% of the time against 29.5%. They report that it “outperforms the best LLM prompts in terms of accuracy, calibration, latency, and financial cost”. Their own condition is that this is for problems “that can leverage proprietary datasets”, where it “may yield” better results. They did not try prompts with examples."

### S2. The bill leaves out thinking tokens
Step 4, the cost paragraph, "In real models". The price is right, but 2 output tokens assumes no thinking. Haiku 5.5 has adaptive thinking "on by default" (https://platform.claude.com/docs/en/models/haiku-5-5/overview), thinking is billed as output, and the lesson's own `m1-real` box allows for it. `llm_cost`'s docstring says it is left out; the lesson does not.
Suggested, after "our estimates, at Claude Haiku 5.5's list price": "(counting a one-word answer and no thinking tokens; a model that thinks first costs more)". Recomputed sums are otherwise right: $0.01170 and $0.00204 per 1,000; $585 and $102; $0.0053 for one `m1-real` run.

### S3. "When it is wrong: a test fails, and you fix one line"
The idea, table. Experiment 1 shows a rule that is wrong while every test passes. Suggested: "the same way every time: add a test row and fix a line".

### S4. "Only a language model / no rule can write it"
Step 4 ("No rule and no classifier can write it"), Predict reveal ("which no rule can write"), Go deeper ("must come from a language model"); also the flow caption in the widget spec ("Only a language model can write it"). A person or a template can write a sentence. Suggested: "Neither your rules nor your classifier can write it: it is new text. A person or a language model has to." and "comes from a language model in this design".

### S5. "A large model would copy the id correctly almost every time"
Predict reveal. No source, not measured. Suggested: "A large model would probably copy the id correctly most of the time. “Most” is the problem: ..." (change “Almost” to match).

### S6. "In real models": the Anthropic quote is about agent systems
https://www.anthropic.com/research/building-effective-agents
The quoted sentence sits under "When (and when not) to use agents" and goes on: "This might mean not building agentic systems at all." It is not advice to skip the model. And one of the two sources (Google's guide) is not about selling models. Both quotations are exact.
Suggested: "**Two vendors' guides point the same way.** On building with language models, Anthropic writes: “...” (said about how complex to make a system, such as whether to build an agent)."
Also "opens with “Rule #1: ...”" → "its first rule is ...".

### S7. Slack card: two readings go past the post
- "The deterministic tool was not the weaker half": 45% against 40 to 60% does not show that. Suggested: "The deterministic tool did about as much as the model alone, and neither half was enough."
- "The 80% is from nine hand-checked files": the post's pipeline section says 80% "based on selected files", and its evaluation section says 80% of the content of nine files was accurate. Suggested: "Their evaluation section ties the 80% to nine hand-checked files."
- "45% ... for the codemod alone": the post adds "across the selected files used for evaluation"; worth adding.

## Could not open

None. Every external link, front-matter source, resource and card source opened and matched its title, author and date (the Anthropic `/engineering/` address redirects to `/research/`).

Not checked:
- The recorded small-model answer "The ticket id in the commit message is 1." and the Play text's widget behaviour: `widgets/when-not-to-use-an-llm.js` does not exist yet. The 124 MB size matches `js/local-model.js`.
- No cell was run in the page and the full script was not run. Classifier, keyword, curve, threshold, share and cost numbers were recomputed from `code/_lib/commit_notes.py`; all match except the point in M1.
- Chip Huyen's book text (only the table of contents and repository page; the lesson attributes nothing to the text).

## Checked and fine

- Google Rules of ML: both quotations exact, 43 rules, Martin Zinkevich, updated 2025-08-25.
- Conventional Commits format; scikit-learn quotation (1.10.0 page); code execution tool quotation; Haiku 5.5 price and description ("From" means prompts up to 100,000 tokens).
- Company quotations in the three cards are word for word.
- No contradiction found with `choosing-a-model.md` or `first-api-call.md` on prices or method.
- No place presents the stand-in's output as a language model's, and the small local model is labelled as very small.
