# Exam result: When plain Postgres is enough

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong of 12. Pass (mark 10, none wrong on 2, 4 and 9).**

| Question | Score | Note |
|---|---|---|
| 1 | right | |
| 2 | right | The 0.1 s and half-of-the-cores limits were only in code. Fixed. |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | Correctly said that speed and recall cannot be given. |
| 10 | right | |
| 11 | right | |
| 12 | right | The alarm "half the limit" was not explicit. Fixed. |

## Changes to the lesson

- "The idea": the limits for a scan are now stated in the text.
- "When will the answer change?": the alarm now names the values and says where the 7 months come from.

The page already says that the scan rate of 1,000,000 rows per second and core is an assumption.

## Outside claims checked against their sources

Yelp's vector length and store size; Notion's capacity, billing, cost and latency statements; the pgvector 1.0.0 README on memory, table limit, scaling and tenants; iterative index scans being on by default in 1.0, with the 20,000-row default; Instacart's results. All held.
