# Exam result: Versioning prompts and models in production

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught, of 12. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | The question used "label", which the lesson does not define. |
| 7 | right | |
| 8 | right | |
| 9 | right | The lesson says this was not tested, and the answer says so. |
| 10 | right | 64 against 59 can be chance from the numbers alone, as the lesson says. |
| 11 | right | |
| 12 | right | The lesson gave no step for the day after the date. |

## Changes

- Lesson, "Save a baseline": added what to check before and the day after the date (question 12).
- Lesson, under step 4: `claude-haiku-4-5-20251001` read as one of the two late models. It is not late with a 30-day move.
- Exam, question 6: replaced "move the label back to r6" with wording the lesson defines.

## Outside claims checked on 2026-12-26

Five claims, all confirmed against the vendors' pages:

1. Google: requests of existing projects to `gemini-4-argon` route to `gemini-4-carbon` at Carbon rates, effective December 15, 2026 (https://aistudio.google.com/docs/deprecations).
2. Anthropic: requests to retired models fail, with a 404 on the Messages API; at least 60 days' notice; the model dates quoted in the lesson.
3. Anthropic: model ids are pinned; infrastructure updates can cause minor differences; `temperature`, `top_p` and `top_k` are removed in API version `2026-10-21`.
4. OpenAI: notice periods; `gpt-4o`, `gpt-4.1` and their mini versions, notice October 14, 2026, shutdown January 14, 2027.
5. OpenAI: shutdown means no more requests; the advice on `shutdown_date`, eval model ids and saved baselines.
