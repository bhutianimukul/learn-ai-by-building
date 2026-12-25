# Exam result: Prompting 3: reasoning

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, four catch-up cards and the lesson's case study. Grader: a separate agent, against the exam's rubric.

**Score: 12 of 12 right. Pass** (mark: 10 of 12, none wrong on 1, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Tokens written first, one pass for each token, and why working after the answer is too late (8 against 14). |
| 2 | Right | All of (a) to (d). (e) gives the greedy setting, the 1,000-token limit and the unmeasured recommended settings, and does not treat 0 of 5 as a fact about thinking models. |
| 3 | Right | 8, none, none, 8, 40. |
| 4 | Right | Cut while thinking, billed, 7 of 20, nothing at 64 with 1,280 billed, and both kinds of change. |
| 5 | Right | 2 of 3 with `pencils` still wrong, the tank run, and that the longer runs were still greedy. It rejected "everything right" through `pencils`, but never said outright that the limit did cost two answers. |
| 6 | Right | 8 and 14, the eggs reply, answer after the working, JSON field order and the refusal warning. |
| 7 | Right | The bus reply, both studies, debugging yes and audit record no. Said compliance is not taught. |
| 8 | Right | Three reasons, the fallback and the exception. It gave the 13 against 15 run without the caution that both runs used the advised-against settings. |
| 9 | Right | No number for Opus 5.6, why, and how to measure it. |
| 10 | Right | How the table was chosen, 6 of 8 each at about three times the tokens, fitted lead, what held. |
| 11 | Right | What happened and more than two lessons, one marked as its own inference. It did not frame the account as "they report", and it gave the card's own reading ("the default was the product") as the team's conclusion. |
| 12 | Right | Seven or more of the nine points and an honest limit. It left out the tool for exact arithmetic. |

The cited sections teach what they are cited for. No answer relied on knowledge from outside the material. One small addition is not in the lesson: in question 12, that request fields and streaming are left to the vendor pages it cites.

## Did the learner conclude that thinking models are bad at multi-step problems?

No. Questions 2, 5 and 10 tie the 0 of 5 to this setup or to this set of problems. The nearest slip is in question 8, where the 13 against 15 run is given without its caution. The lesson states that caution beside the run, so no change is needed.

## Misses

None. No change to the lesson is needed before publishing.

## Rubric wording (optional, did not affect any grade)

**Question 5: a number the lesson's text does not give.** The lesson says `pencils` answers 26 and is wrong. It does not print the wanted number.

- Current: "and answered 26 where 23 was wanted"
- Suggested: "and answered 26, which is wrong"

**Question 12 (ii): stronger than the lesson.** The lesson says the control on current hosted models is mostly an effort setting. It does not say a prompt cannot change how much a model thinks: in its own recording the steps sentence added tokens.

- Current: "how much it thinks is decided by the model and an effort setting, not by \"think step by step\" in the prompt"
- Suggested: "how much it thinks is decided by the model and an effort setting, and adding \"think step by step\" is not the control"
