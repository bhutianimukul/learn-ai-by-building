# Exam: Keeping an index in sync

Lessons the learner may read: `lessons/9-rag/keeping-an-index-in-sync.md`, the catch-up cards `content/catchups/embedding.md` and `content/catchups/python-comprehensions.md`, and the case-study card `notion-page-state-two-hashes` in `content/wild.json`. Nothing else. The learner has built a semantic search, a chunker and a small RAG system in earlier lessons.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 5.

## Questions

1. **The ghost page.** A page was deleted from the wiki last week, and the assistant still quotes it. The nightly job asks for pages "updated since the last run" and is green every night. (a) Why does this happen? (b) What is such a row called? (c) Give two ways to repair the job.
2. **Four chunks.** Say what the job does, and what it costs, for each: (a) one word in the sentence changed; (b) only the page's team changed; (c) nothing changed; (d) the chunk is in the notes, but not in the source.
3. **The swapped lines.** A teammate writes the note before the row, "so that no two workers do the same". The process dies between the two. (a) What does the next run do with this chunk? (b) When is it repaired? (c) What did the lesson count over 13 crashes for both orders? (d) Why is the other order harmless?
4. **The fingerprint.** You switch to a new embedding model and run the job. It reports "nothing to do". (a) What is missing in the fingerprint? (b) Another team puts the date of the export into the text fingerprint. What happens every night? (c) Which quick test finds the second bug?
5. **A bad night.** The wiki's API returns 10 of 25 pages and no error. (a) What does the job built in Code along do with this list, and why? (b) Why does the audit not help here? (c) Name the two defences. (d) For which kind of deletion must the brake not apply?
6. **Audit.** (a) What are its three numbers, and what does each mean? (b) Why must it not use the notes? (c) Name two ways in which the index can be wrong although the job has no bug.
7. **Half way.** To avoid a second index, a team replaces the vectors with those of a new model row by row in the live index, over two days. (a) What do users see? (b) Why is there no error message? (c) Describe the better way in order.
8. **The first line.** Someone adds one sentence at the top of a page with 40 sentences. Chunks are sentences, and ids are positions. (a) How many embeddings does the lesson's plan ask for? (b) How many with a cache under the text fingerprint, and why not zero? (c) What still has to be written?
9. **The trap.** How much would your company save per month with incremental sync, and how many minutes of lag does Notion's current pipeline have? Answer, or say precisely what the lesson allows you to say.
10. **Two workers.** Two edits of the same page are processed at the same time, and the older one is written last. (a) Does "row first, note second" prevent this? (b) Give two repairs. (c) What finds it if it slips through?
11. **Do not build it.** A colleague wants incremental sync for 300 pages that change weekly. A full rebuild takes two minutes. What do you advise, and how do you make the rebuild safe?
12. **Follow one edit and one deletion.** At noon the refund limit changes from 40 to 50 euros, and an old page is deleted. Trace both through plan, run (with a crash after the first write), second run and audit. Say at each point what a search returns.

## Rubric

1. (a) A page that is gone was not updated, so it is not in the answer, and the job never hears of it. (b) An orphan. (c) Any two: compare the full list with the notes, soft delete at the source, deletion events, a regular audit or full rebuild.
2. (a) Embed and write the row: one call of the model. (b) Patch the fields: one cheap write, the vector stays. (c) Nothing. (d) Delete the row, then the note: one cheap write.
3. (a) It skips it, because the note says "done". (b) Only when somebody changes that chunk again, or when an audit finds it. (c) Note first: a lasting error after 13 of 13. Row first: 0 of 13. (d) The work is done again, and an upsert is safe to repeat.
4. (a) The name of the model. (b) Every chunk looks changed and is embedded again, every night. (c) Run the job twice: the second plan must be empty.
5. (a) It deletes the rows of the other 15 pages (54 of 92 chunks), because it concludes "gone" from "not in the list". (b) It was given the same incomplete list. (c) Know that the list is complete (compare with the reported count, fail the run if a part fails), and a brake on the share of deletions. (d) Deletions that somebody demanded, such as erasing a customer's data: their own path, at once.
6. (a) Missing: in the source, not in the index. Stale: there, but with old text or fields. Orphans: in the index, not in the source. (b) The notes say what the job believes. A wrong note hides exactly the error you look for. (c) Any two: a restore from a backup, a script or a person that changed rows, an incomplete list, two workers.
7. (a) Worse results while the index is mixed: questions embedded with one model are compared with rows of the other. (b) Both are lists of numbers of the same length here, so the comparison returns a number. (c) Build a second index, sync once more for edits made meanwhile, audit, compare both on labelled questions, switch the alias and the question's model together, keep and feed the old one for some days.
8. (a) 41: every position moved, so every fingerprint differs from its note. (b) One: the new sentence. The other texts are known, only their ids are new. (c) All 41 rows under their new ids, which is cheap.
9. Not taught. The lesson gives no prices. It gives Notion's own number, 70% less data volume, for their data. It gives no lag for Notion. To find out: count changed chunks for a week, multiply by your price, and measure lag with a test page.
10. (a) No. Both did the right order. (b) Any two: all events of a page to one worker, read the page again before writing, a version number in the row and a write that is refused when its version is lower. (c) The comparison of the index with the source.
11. Rebuild fully. It handles edits, deletions and new models in one way. Build beside the live index, audit, then switch, so that a failed rebuild harms nobody.
12. Plan: 1 embed (the sentence), patches for the page's other sentences if its date changed, deletes for the old page. Until the run, a search returns 40 euros and the deleted page. Crash after the first write (the row with 50 euros): row written, its note perhaps not. A search returns 50 euros and still the deleted page. Second run: embeds that sentence again if the note is missing, then patches, then deletes. Then 50 euros and no old page. Audit: 0, 0, 0. In the lesson's code the crash comes before the next write, so the first note is already written. Both readings are right.
