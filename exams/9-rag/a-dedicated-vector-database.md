# Exam: A dedicated vector database, Qdrant

Lessons the learner may read: `lessons/9-rag/a-dedicated-vector-database.md` and the catch-up cards `content/catchups/embedding.md`, `content/catchups/cosine-similarity.md` and `content/catchups/api-request.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 10.

## Questions

1. **Filter by hand.** Points: A `{"team": "field", "current": true}`, B `{"team": "people", "current": true}`, C `{"team": "field", "current": false}`, D `{"team": "field"}`. The filter is `must: team = field` and `must_not: current = false`. Which points pass? A colleague wanted "field documents that are known to be current". Rewrite the filter.
2. **The collection grows.** 25 documents, an import every night, and after a week 175 points. No error was logged. What is the cause, how do you prove it with one test, and what do you change?
3. **The leak.** A search must hide documents marked `internal: true`. The filter is `must_not: {"key": "interal", "match": {"value": true}}`. What does a customer see? Why is there no error? Give two defences.
4. **A test that fails sometimes.** The test uploads a document and searches for it at once. It fails about one time in ten. What does the reply to the upload contain, what does it promise, and what do you change? Should the nightly import of a million points change in the same way?
5. **More memory, not less.** You turned on a 4-bit compressed copy for 10 million vectors of 1,536 numbers. You expected the memory to fall. It rose from about 71 GB to about 80 GB. Explain, and say what brings it to about 11 GB and what that costs.
6. **Oversampling 1.** With one bit a number, 69 of 90 exact results survive. A colleague turns rescoring on with oversampling 1 and is surprised that it is still 69. Explain. How many originals are read for a limit of 3 at factor 1 and at factor 3, and what were the results at 3?
7. **Choose the factor.** Somebody proposes oversampling 4 for your production system, "because the lesson got 90 of 90". What is wrong with that, and how do you choose?
8. **Signs.** Write the 1-bit codes of [0.4, −0.1, 0.7, −0.2] and [0.2, 0.3, 0.6, −0.5] and count the places that agree. How many bytes does a vector of 384 numbers take before and after? Two unrelated vectors agree in how many of 384 places, roughly?
9. **One server is down.** Compare 2 replicas with factor 2 and 3 replicas with factor 2. What still works, and how many copies surely hold a confirmed write? What are Qdrant's defaults, and what does a confirmed write mean with them?
10. **The trap.** Your manager asks: "According to the lesson, how many milliseconds faster is Qdrant than our Postgres?" Answer.
11. **The policy disappeared.** Someone changed a document's team with `PUT …/points/payload` and the body `{"payload": {"team": "platform"}, …}`. Since then the document is missing from searches that ask for current documents. Explain, repair it, and prevent it.
12. **Cumulative trace.** Follow one document and one question. The table row of the on-call policy is uploaded, retried once, and then found by "How quickly must I acknowledge a page?" in a collection of 25 points with a 1-bit copy, `must: current = true`, limit 3 and oversampling 3. Say what happens at each step: id, payload, upload and retry, filter (with the number of points), candidates, originals read, answer. Which document would have come first without the filter?

## Rubric

1. A and D pass: C is excluded, and D has no `current` field, so the `must_not` condition is not true for it. Rewrite: `must: team = field, current = true`, which leaves only A.
2. Random ids (uuid4, or none given to the client), so each import adds 25 points: 7 × 25 = 175. Test: upload the same rows twice and count. Change: compute the id from the document's name (uuid5) or use the source's own number, and clean up or refill the collection.
3. Everything, internal documents included. Payloads are free-form, so a missing field only makes the condition not true, and `must_not` then excludes nothing. Defences: require the safe value with `must` (for example `internal = false`, stored on every point), and strict mode with a payload index, so an undeclared field is refused. One function that builds filters also counts.
4. `acknowledged`: the request was received. The data may not be searchable yet, and the write may still fail. Use `wait=true` in the test. Not needed for each batch of the import: the default is fine there, with `wait=true` on the last batch and a count at the end.
5. The compressed copy is added, and the originals stay in memory. Move the originals to disk (`cold`) and keep the copy in memory. Cost: rescoring reads originals from disk, which takes time. The numbers come from the documentation's formulas, not from a measurement. (Exact: 71.0, 79.5, 10.9.)
6. Factor 1 fetches only the three that are returned anyway and sorts them again, so no missing result can enter. 3 and 9 originals. At factor 3, 89 of 90.
7. 12 originals were almost half of a collection of 25, with 30 questions and one model. Take own questions, get the truth with `ignore: true`, raise the factor until recall is good enough, and check latency.
8. 1010 and 1110, 3 of 4 agree. 1,536 bytes and 48. About 192, half.
9. 2 with factor 2: searches work, writes fail. 3 with factor 2: both work. Two sure copies in both cases. Defaults are 1 and 1: one copy, and with more replicas but factor 1 only one copy is sure to have the write.
10. The lesson cannot answer. No Qdrant ran, the stand-in compares with every point, and no time was measured anywhere. Say so, and offer a measurement: same data, same questions, same recall, both systems, under the expected load. Any number is wrong.
11. `PUT` overwrites the whole payload, so only `team` is left and `current` is gone. `must: current = true` no longer matches. Repair: upload the full point again from the row, or set the missing fields with `POST`. Prevent: use `POST` (set) for single fields, or always build the payload from the full row in one function.
12. Id: uuid5 of the document's name. Payload: all fields but the vector. The retry has the same id and replaces, so the count stays 25. The filter leaves 23 of 25 points. The bits pick 3 × 3 = 9 candidates by the number of equal signs. Nine originals are read, exact scores sort them, three are returned with payload, the current on-call policy first. Without the filter the outdated on-call policy of 2025 would be first (0.40 against 0.35).
