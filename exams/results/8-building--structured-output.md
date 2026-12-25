# Exam result: Structured output

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, its catch-up cards and the two case-study cards. Grader: a separate agent, against the exam's rubric.

The exam was taken before the browser checks of the lesson.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Keep the validator. Cut-off, refusal, "could not match", capital letters in enum values, false values, business rules, keywords not enforced. |
| 2 | Right | 0.75 and 0.25, ` false`, 0.4 and what a small share means. |
| 3 | Right | `ue}` only, the rule, and why `<end>` is not allowed yet. |
| 4 | Right | Cut-off, stop reason, raise the limit, 82 valid, and the 18 are the replies with an order number. |
| 5 | Right | The required field, 40 of 40 with `K2210`, `null` plus a prompt line, still 5 of 40. |
| 6 | Right | No: three repaired replies, two came out right, one small model and one run. It did not give the `"suspension"` to `"shipping"` example, which the rubric does not require. |
| 7 | Right | Both rows with numbers, both reasons, chance against systematic, limit, budget, fallback and the later lesson. |
| 8 | Right | Six and four, all ten under the grammar, the lost signal, both vendors' refusal channels, the exit and its two-sided test. |
| 9 | Right | No number given, why, and how to measure. It left out the larger model's table and that no current vendor figure was found. It pointed to "Break-it section 6"; the test it means is nearest to Harder exercise 6, which is a different test. |
| 10 | Right | Both stories, the stated limits, and shape against content. It added that both teams measure values with labelled data, which neither card says. |
| 11 | Right | All three verdicts, and parsing against fitting the schema. |
| 12 | Right | Request, compile, mask at each token, the endings, the checks with the stop reason first, and where the lesson stops. It left out the output limit in the request, asking for the format in the prompt, and scoring values on labelled inputs. |
| 13 | Right | All five problems with a change for each. |

The learner mostly wrote "the lesson says" and did not name sections, so the citations were not checked section by section. The statements match the material, apart from the notes on questions 9 and 10.

## Misses

None. No change to the lesson is needed to pass.

## Confusing parts

| Item | Verdict |
|---|---|
| Which models are "later than Claude 5.5" | A small real gap. The lesson splits two behaviours by this line and does not say what to do when the reader cannot place a model. Lesson fix 1. |
| 7 right to 9 had to be worked out | Harmless. The lesson says that two of the three repaired replies came out right and that this is the whole move. |
| "Steers" against "never rejects" | Harmless. The next sentence of the lesson explains it with the `"suspension"` case. |
| Is 0.5 meaningful for a "forced" step | A small real point. The number appears only as a default in the exercise's code, and the text after it counts forced runs without naming the line. Lesson fix 2. |
| Capital letters: documented or measured, and later models | Harmless. It sits in the box of documented behaviour. Fix 1 covers later models. |
| Documented against inferred mechanism | Intended. The lesson tags each. |
| The response shape is not shown | Not needed for any question. An optional pointer is lesson fix 3. |
| Q9 asks about a model the recording does not cover | Intended. It is the trap. |

## Suggested wording (none blocks publishing)

In `lessons/8-building/structured-output.md`.

1. "In real models", in the box with the vendors' table, after the table: "If you cannot tell which group your model is in, handle both: treat `schema_enforcement_failed` as no data, and compare `enum` values without regard to case."
2. "How hard did the grammar push?", replace "With the `plain` prompt every one of the 100 runs was forced, twice in the same places." with: "Call a step forced when its share is under 0.5, a line we chose. With the `plain` prompt every one of the 100 runs was forced, twice in the same places."
3. "The request, in both dialects", after "the code that reads the reply has the same four steps." add: "Where the text and the stop reason sit in the response is in [Your first API call](#/l/8-building/first-api-call)."

The exam needs no change.
