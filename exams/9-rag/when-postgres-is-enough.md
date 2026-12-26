# Exam: When plain Postgres is enough

Lessons the learner may read: `lessons/9-rag/when-postgres-is-enough.md`, the catch-up cards `content/catchups/embedding.md` and `content/catchups/model-size-and-memory.md`, and the case cards `yelp-support-vectorstore` and `notion-vector-stores` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **The gates.** Name the three questions of the calculator in order, with the limit of each, and what follows after three times no. Why this order?
2. **A scan by hand.** A table has 300,000 vectors of 384 numbers and 4 searches per second. With the lesson's assumed rate: (a) seconds per search, (b) busy cores, (c) does the scan pass on 16 cores? Say which limit decides.
3. **Twenty million.** A manager says: "We have 20 million vectors, so we need a vector database." Each search is limited to one customer of about 10,000 rows, 768 numbers. Answer with numbers.
4. **Average and largest.** In step 2, what did the average say, what did the largest tenant say, and what was the cheap repair, in gigabytes?
5. **Table or filter?** In `verdict`, one line uses `seen` and another uses `rows`. Which is which, and why?
6. **Unmeasured.** A colleague says the calculator is worthless because nobody measured the rate. Answer with the experiment of the lesson, and say when the colleague would be right.
7. **One index for all.** A customer has 4,000 of 20 million rows. All customers share one HNSW index, and the walk stops after about 20,000 rows. How many of 10 results are expected under the lesson's assumption? What does a scan give? Which assumption is a simplification?
8. **Your own rate.** An exact query over 200,000 rows of 768 numbers takes 0.4 seconds on one core. What is the rate? Which two settings does the lesson use for this measurement, and what is each for?
9. **The trap.** For the product-search case, how many searches per second will the halfvec HNSW index serve, and at which recall? Give the numbers, or explain why you cannot.
10. **Two companies.** (a) Check Yelp's "around 8 megabytes" against the length of its vectors: about how many vectors is that, and what does it mean for the choice? (b) Does Notion's post show that Postgres was too small for its vectors? (c) What does it show?
11. **The second store.** 200,000 writes a day, 1 in 10,000 fails in the second store, and a repair runs once a week. How many rows disagree at most just before the repair? Name the two parts of the usual design against it.
12. **Trace a decision.** A start-up has 20,000 vectors of 768 numbers, 5 searches per second, no filter, one server with 16 cores and 64 GB, and grows by 10% per month. Walk through the verdict today and its later changes. What would you measure, when would you set an alarm, and what does the calculator not tell you?

## Rubric

1. Scan everything: at most 0.1 s per search and at most half of the cores busy. Index in full: at most half of the memory. Index as `halfvec`: the same limit. After three times no, one server is too small: divide over several, or a system built for that. The order goes from the simplest to run; the scan is also exact.
2. (a) 0.3 s. (b) 1.2 cores. (c) No: 0.3 s is over the limit of 0.1 s, although 1.2 cores are under 8. Both must hold.
3. A normal index finds the 10,000 rows, and all are compared: 10,000 × 2 ÷ 1,000,000 = 0.02 s. At 50 searches per second that is one busy core. No vector index and no second store are needed, if the largest customer is not much larger. A good answer says that the rate is assumed.
4. Average 11,758 rows and 0.024 s. Largest 3 million rows and 6 s. A partial index or partition for the large one only: 12.3 GB instead of 81.9 GB.
5. `seen` for the scan: only the rows left by the filter are compared. `rows` for the index: a shared index holds the whole table, whatever one search may see.
6. With the rate four times lower or higher, none of the five verdicts changes. Two change at a factor of 16 (many tenants at the slow end, company wiki at the fast end). The colleague is right when a case is near a border, so that a small factor changes the verdict: then measure first.
7. 20,000 × 4,000 ÷ 20,000,000 = 4 of 10. A scan compares 4,000 rows in 0.008 s and finds all ten. The simplification is that the customer's rows are spread evenly over what is visited; a question usually lands near its own company's rows.
8. 200,000 × 2 ÷ 0.4 = 1,000,000 rows of 384 numbers per second. `max_parallel_workers_per_gather = 0` so that one core is timed, and `enable_indexscan = off` so that the search is exact. Bonus: run it twice, because the first run may read from disk.
9. Cannot be given. The calculator only says that the index fits (13.7 GB). The lesson lists the speed of the approximate index and its recall among the things left out, and ran no Postgres. Test with your own data. Wrong if a number is stated.
10. (a) 1,536 × 4 = 6,144 bytes, so about 1,300 vectors. A file and a scan in memory are enough. (b) No. The post never says that the vectors were tried in Postgres; they started with a dedicated vector database. (c) What matters at that size: billing by uptime or by use, growing without moving data by hand, and the yearly cost.
11. 200,000 × 0.0001 × 7 = 140. An outbox (the change and the note in one transaction, and a worker that sends until confirmed) and a regular comparison of both sides.
12. Today: 20,000 × 2 ÷ 1,000,000 = 0.04 s, 0.2 cores, so scan. After 10 months about 52,000 rows: over 0.1 s, so an index. After 63 months about 8.1 million rows: only `halfvec` fits. After 70 months about 15.8 million: more than one server. Measure the own rate, since the first change depends on it. Alarm at half of a limit, about 7 months of warning at this growth. Not told: speed and recall of the approximate index, building time, the size of the table, writes, copies. Right needs scan first, the order of the changes, and two things left out.
