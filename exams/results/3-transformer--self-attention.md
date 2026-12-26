# Exam result: Self-attention, queries, keys and values

Date: 2026-12-26

Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong, 0 not taught. **Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Question | Result |
|---|---|
| 1. Three roles | right |
| 2. By hand | right |
| 3. Shapes | right |
| 4. Longer text | right |
| 5. Loaded weights | right |
| 6. Saving parameters | right (noted that (a) was not explained for one shared matrix) |
| 7. The heat map | right |
| 8. Double it | right (the new shares in (b) are not printed in the lesson; the question does not ask for them) |
| 9. The trap | right |
| 10. The dictionary | right |
| 11. The formula | right |
| 12. A new sentence | right |

## Changes

- Lesson, Experiment 1: added why one shared matrix for queries and keys also gives a symmetric table of scores.
- Lesson, interview answer: "a token fits itself best" is now "a token tends to fit itself best".
- Exam: no change.

## Outside claims checked

Confirmed against the sources: the paper's formula 1; its O(n² · d) cost for self-attention; the head in Karpathy's gpt.py; the notebook's sentence on self-attention and cross-attention; nanoGPT's default sizes and its c_attn matrix.
