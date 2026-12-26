# Exam result: A dedicated vector database, Qdrant

2026-12-26, zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong, 0 not taught. Pass** (pass mark 10 of 12, none wrong on 3, 5 and 10).

| Q | Score | Note |
|---|---|---|
| 1 | right | |
| 2 | partly | Did not say what to do with the points already duplicated: the lesson did not say |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | |
| 10 | partly | Said the lesson cannot answer, but offered no measurement: the lesson did not suggest one |
| 11 | right | |
| 12 | right | Noted that the payload has no answer text and that filter plus compressed copy was not explained |

## Changed

Lesson:
- Says plainly that it has no timing of Qdrant against Postgres, and how to get one.
- Points already stored twice: fill a new collection from the rows.
- The payload holds no document text; the program fetches it by itself.
- The stand-in applies the filter before comparing, including with the compressed copy.
- From the sources: the compressed copy follows the originals to `cold` unless set to `pinned`; collections created on 1.21 or later rescore per shard.

Claims sheet: two rows added for the last two points. Exam and rubric: unchanged.

## Sources checked

Release 1.21.0 (date), and Qdrant's pages on points (acknowledged, replacing, ids), payload (set, overwrite), strict mode, quantization (rescoring defaults), capacity planning and security. Qdrant was not run.

The sentence "Rescoring now works per shard by default for new collections, and reads fewer original vectors" is not in the release notes word for word. The notes say "Add per-shard rescoring, reading fewer original vectors for faster search"; the default for collections created on 1.21 or later is stated on the quantization page.
