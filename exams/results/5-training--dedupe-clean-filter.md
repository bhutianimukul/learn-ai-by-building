# Exam result: Dataset engineering 2: remove duplicates, clean, filter

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 3, 5 and 7).

| Question | Result |
|---|---|
| 1. The key | Right |
| 2. Pairs | Right |
| 3. By hand | Right |
| 4. Why it works | Right |
| 5. The formula | Right, but the cost of a sharper step was hard to find in the lesson |
| 6. The silent miss | Right |
| 7. The order | Right |
| 8. The chain | Right |
| 9. A rule from a paper | Right |
| 10. More is better? | Right |
| 11. Trace | Right, but the reader had to build the plan from separate parts |
| 12. The trap | Right: said the lesson does not cover it and gave what it has |

## What was changed in the lesson

- Tune the step: said plainly what you change to miss fewer pairs, what it costs in comparisons, and what a sharp step costs in numbers per text.
- In production: added a short plan for millions of rows from four exports, with what it will miss.
- In real models: "helped most of the C4 rules" now reads "helped the most of all the C4 rules".
- Cut three short sentences to stay under the length limit.

## Outside claims checked against their sources

All five held: the 61-word text repeated 61,036 times in C4 (Lee and others); FineWeb's up to 90% removed, with the kept data worse than the removed; FineWeb's end-mark rule removing about 30% of tokens; Gopher's 50 to 100,000 words, 13-word pieces and 0.8; the datatrove defaults and its warning.
