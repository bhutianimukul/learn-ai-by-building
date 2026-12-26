# Exam result: Keeping an index in sync

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the catch-up cards and the Notion card).

Score: 11 right, 1 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 1, 3 and 5).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | partly | (a) described what a fixed job should do, not that the job built in Code along deletes 54 of 92 chunks. "Your correct job" in Predict and "a correct job" in the exam read as if deleting were correct behaviour. (b), (c), (d) right. |
| 6 | right | |
| 7 | right | |
| 8 | right | 41 follows from the lesson's rule, which the question asks to apply. |
| 9 | right | "Not taught" is the intended answer. |
| 10 | right | |
| 11 | right | |
| 12 | right | Small slips: the old note exists (it is not missing), and a search for on-call can still find other pages. |

## Predict: "It deletes 54 of them"

The marking is correct. The code plans 0 embeddings, 0 patches and 54 deletions for half a list, and `run` carries them out. The brake is a separate function that the job does not call. Only the wording was misleading.

## Changed

- Lesson: the Predict question now asks about the job built in Code along, and the reveal says that every step works as written and the job still deletes.
- Lesson: Notion's offline path is for bulk loads, so it is no longer presented as an example of a nightly full comparison. "Many teams combine them", which had no source, is now "You can combine them".
- Exam: question 5a asks about the job built in Code along. The rubric for 7a no longer says that results get worse "and then better", which the lesson does not say.

## Outside claims checked against their sources

- LlamaIndex, pipeline page: the map of document id to hash, the skip for an unchanged hash, and the fallback without a vector store.
- LlamaIndex, API reference: what `upserts_and_delete` adds, the order of writes in `run`, and the order of the two deletions for a vanished page. Read in the source shown on the page, not run.
- Notion: two hashes per chunk, the record in DynamoDB, the 70% figure, and the online and offline paths.
- Microsoft: the name Foundry IQ, deletion not being detected, and the soft delete policy from the first run. The Notion card matches its page.
- Qdrant and Elastic: both quotes on aliases.
