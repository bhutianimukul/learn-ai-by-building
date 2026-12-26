# Exam result: RNNs and LSTMs, and the problem attention solved

Date: 2026-12-26. Taker: zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong of 12. Pass** (mark: 10 right, none wrong on 2, 3 and 6).

1. Right.
2. Partly: gave the memory test and the measured blame, but not the evidence that 8 numbers are enough, nor what would help.
3. Right.
4. Partly: found the window's edge and the longer window, but not that a longer window still needs a cell that carries the blame that far.
5. Right.
6. Right.
7. Right.
8. Right.
9. Right.
10. Right.
11. Right.
12. Right.

## What was changed

- Question 2: the lesson now says why there is room (3 in between is solved), that a bigger state was not tried and would not change the per-step rule, and what helps.
- Question 4: the lesson now says that a longer window may not be enough.
- Question 6: the question now says what "under load" means.
- The first prediction said "less than a billionth" for 0.0000000013, which is slightly more. Its answer, explanation and first recall card are corrected.
- Added the 40-step value for forget bias 0, already in the script.
- Translation result: now names the model it holds for (trained on sentences of up to 50 words).
- Claims sheet: parallel training of state space models is now sourced.

Questions 1(b) and 3(b) were left as they are: 1(b) gives the value needed, and 3(b) asks for a formula.

## Source check

Confirmed against the sources: the 1997 result on gaps over 1,000 steps, the 2000 forget gate, the 2015 bias of 1 (abstracts), source reversal and the four layers of 1,000 cells, the length result of 2014, and parallel training in Mamba.
