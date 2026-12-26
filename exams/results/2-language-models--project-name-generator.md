# Exam result: Project: a name generator with your tokenizer

2026-12-26. zero-knowledge learner, lesson only.

**Score: 11 right, 0 partly, 0 wrong, 1 not taught (of 12). Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| # | Question | Result |
|---|---|---|
| 1 | Merges by hand | Not taught: merges and glued text were right; how `cab` is cut afterwards was not in the lesson |
| 2 | Release meeting | Right |
| 3 | The right count | Right |
| 4 | Same size | Right |
| 5 | The probe | Right |
| 6 | More merges | Right |
| 7 | Temperature 0.3 | Right |
| 8 | Endless loop | Right |
| 9 | Real company names | Right: said the lesson does not tell |
| 10 | Three cuts | Right |
| 11 | An honest number | Right |
| 12 | Cumulative trace | Right |

## What was changed

- Lesson: added how `to_ids` cuts a name (merges applied in the learned order).
- Lesson: "20 letters" corrected to 20 symbols (19 letters and the end mark).
- Lesson: cut the unsourced claim that people in practice report the one-cut number; exam question 10 reworded to match.
- Lesson: "Real tokenizers keep all 256 bytes" narrowed to byte tokenizers.
- Claims sheet: noted the cut claim.
- Outside claims checked against their sources and held: makemore README, the Land and Bartolo abstract, nanochat's bits per byte, the Hugging Face perplexity guide.
