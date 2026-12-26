# Exam: Getting data in 4: cleaning and metadata

Lessons the learner may read: `lessons/9-rag/cleaning-and-metadata.md` and the catch-up cards `content/catchups/python-comprehensions.md` and `content/catchups/bytes-and-unicode.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **The missing word.** A support agent sees "fire exit" on a PDF page. Keyword search for `fire` does not find the page. The text was extracted without errors. (a) Give a likely cause. (b) How do you make it visible in Python? (c) What repairs it, and on which two sides must the repair run?
2. **The vanished rule.** After a "remove near-duplicates" job the assistant quotes last year's return period. The new page was crawled. (a) What probably happened? (b) Why was the new page so similar to the old one? (c) Will a higher limit repair it? (d) What will?
3. **By hand.** Text A is "keep the receipt until Monday", text B is "keep the receipt until Friday". Use pieces of three words. (a) List the pieces of A. (b) What is the Jaccard index of A and B? (c) What does this say about short texts with one changed word?
4. **No date.** A teammate fills empty `updated` fields with the date of the import. (a) What will go wrong? (b) What should be stored instead, and where does the import date belong?
5. **Order of work.** Someone proposes: first hash and remove exact copies, then clean. (a) What goes wrong? (b) The same person joins all lines while cleaning. What breaks later?
6. **Two audiences.** The same text is in the staff wiki and on the public site. (a) What can go wrong when only one copy is kept? (b) What does the lesson recommend, and how do you change the fingerprint for it?
7. **Dates from abroad.** A source writes "05/06/2026". (a) Which two dates can it mean? (b) How do you find out which one, for this source? (c) In which form do you store it, and why is that form handy?
8. **Too many pairs.** You have a million documents. (a) Why not compute the Jaccard index for all pairs? (b) What does a MinHash signature estimate, and why does it work? (c) With 16 bands of 4, which pairs meet, roughly? (d) What do you do with the pairs that meet?
9. **The trap.** How much better do RAG answers get, in percent, after near-duplicates are removed? Answer, or say precisely what the lesson allows you to say.
10. **The strange number.** An answer says a depot handled "106 parcels". The page says 10⁶. (a) What happened? (b) What warning does the Unicode standard give? (c) Describe a setup that avoids it.
11. **Look at the chunk.** `{"id": "p#3", "text": "The first 3 days are free.", "source": "", "section": "Prices > Small and large doors", "updated": null}` (a) What is missing? (b) Which gap must stop the chunk from being indexed, and which one do you count? (c) Why is it hard to add these fields later?
12. **Follow six documents.** Trace the lesson's six documents from raw text to chunks. Say how many are left after exact copies, which similarity the PDF and the old wiki page have to the web page, what you do with the pairs, and how many chunks come out with what gaps.

## Rubric

1. (a) "fi" is stored as one sign (a soft hyphen inside the word is also right). (b) Print `ascii(text)`. (c) `clean` with NFKC, without invisible signs. For the documents and for the questions.
2. (a) The old version was kept first, and the new one was dropped as a near-duplicate. (b) A new version often changes only one number; in the lesson 58 of 70 pieces were shared, 83%. (c) No. In the lesson the old rule stayed for every limit when the wiki came first. (d) Go through the documents newest first, or let a person decide. Similarity only finds candidates.
3. (a) "keep the receipt", "the receipt until", "receipt until monday". (b) 2 shared, 4 in all: 0.5. (c) One changed word changes up to three pieces (here one, as it is the last word), so in a short text the index falls a lot.
4. (a) Undated pages look like the newest and win over valid ones; you also cannot count the gaps any more. (b) Leave it empty, count it, ask the source or owner. The import date goes into its own field, `fetched`.
5. (a) Copies with an invisible difference have different hashes and stay. (b) The headings can no longer be found: one chunk per document, without sections.
6. (a) Public label kept: a staff text may become public. Staff label kept: customers lose a page. (b) Remove copies only within one audience; put the audience into the fingerprint.
7. (a) 5 June or 6 May 2026. (b) Look in the source's other dates for a day above 12, and make a rule for that source. (c) 2026-06-05 or 2026-05-06: alphabetical order is time order.
8. (a) About 500 billion pairs. (b) The Jaccard index. The smallest hashed piece of both texts is the same exactly when it is a shared piece, so the chance of agreement is the index. (c) Almost all at 80%, 89% of those at 60%, about 3% of those at 20%. (d) Compute the exact similarity, then decide by date or by a person.
9. Not taught. The lesson gives a result for training (memorized text ten times less often, Lee and others) and an argument for search (copies take places among the results). It has no number for RAG answers.
10. (a) NFKC turned the raised 6 into a plain 6. (b) The forms with a K "must not be blindly applied to arbitrary text". (c) Two texts per chunk: lightly cleaned for showing and quoting, strongly cleaned for hashing and keyword search. Or NFC with chosen replacements. Keep the raw text.
11. (a) Source, updated and audience. (b) No source or no audience: do not index. The missing date is counted. (c) The step that opens the document knows them. The bare chunk does not say where it came from.
12. Clean all. Six different raw texts, five after exact copies (the newsletter link equals the web page, its address is kept). PDF 62%, wiki of 2025 83%. Treat both as candidates; by date the web page and the PDF agree, and the wiki page is older. The lesson's step 4 cuts all five documents into 10 chunks, two of them, from the price page, without a date. If the learner drops the wiki page or the PDF first, 8 or 6 chunks is also right with that reasoning.
