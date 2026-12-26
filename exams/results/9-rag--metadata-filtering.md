# Exam result: Metadata filtering

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 3, 5 and 10).

| Question | Score | Note |
|---|---|---|
| 1. By hand | right | 1.6, and matches far from the question |
| 2. Three prices | right | 8, 97, 600 comparisons, with the reason |
| 3. The clever shortcut | right | 0.65 right, islands, silent failure |
| 4. Write the rule | right | Estimate from the indexes |
| 5. Same share | right | A longer list still holds one |
| 6. The upgrade | right | Scan continues by default; rare filters slowest |
| 7. The limit | right | About 3,300, exact |
| 8. Two filters | right | ACORN, 2 to 10 times slower, off by default |
| 9. The order of work | right | How to rebuild in Qdrant is not in the lesson; the question does not ask for it |
| 10. The trap | right | No milliseconds given |
| 11. The assistant's filter | right | Allowed values; protection filter from the session |
| 12. Cumulative trace | right | Note numbers are not in the lesson; the question now says they are not needed |

**Changed**

- Exam, rubric 3: the 9 comparisons belong to one question, not to the average.
- Exam, question and rubric 12: says what "what comes out" means; the player's figure of 297 is not required.
- Lesson: no change.

**Outside claims checked against their sources on 2026-12-26, all hold:** pgvector 1.0.0 dated 8 December 2026 with iterative scans on by default and a 20,000 limit; Qdrant's 10,000 KB threshold and estimate from the indexes; Qdrant's extra edges (only after the field is indexed, per field, not per combination); Qdrant's ACORN (off by default, 2 to 10 times slower); Weaviate's ACORN default since 1.34.
