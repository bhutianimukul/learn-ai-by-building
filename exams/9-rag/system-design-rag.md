# Exam: System design: search over a company's documents

Lessons the learner may read: `lessons/9-rag/system-design-rag.md`, the catch-up cards `content/catchups/embedding.md` and `content/catchups/token-pricing.md`, and the case-study card `dropbox-dash-rag-retrieval` in `content/wild.json`. Nothing else. The learner is a senior software engineer who has never designed such a search.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 9.

## Questions

1. **Size it.** 1,000,000 documents, 4 pieces each, 500 tokens a piece, vectors of 1,024 numbers in float32. (a) How large are the vectors? (b) What does the first embedding cost at $0.02 per million tokens? (c) How long does it take at 1 million tokens a minute? (d) A manager is worried about the price in (b). What do you tell them about it, compared with what the assistant costs later?
2. **What is not in (a)?** Name two things that need memory or disk beside the vectors.
3. **Ten minutes.** A vendor says: "Our index is at most 10 minutes behind your wiki." Which two questions do you ask, and why might the sentence be true and still useless for a page that was closed?
4. **The chain.** Found among 100 candidates: 94. Kept among the best 5: 94. Answered: 95. (a) The result? (b) Which assumption is in the multiplication, why is it doubtful, and how far do you trust the result? (c) Why does the lesson look up the search's rate at 100 and not at 5?
5. **The outage.** The service that knows the permissions gives no answer. (a) What goes into the prompt? (b) What does the user read, and what must they not read? (c) What did the other choice let through in the lesson? (d) How can a short outage pass unseen without breaking the limit of one minute?
6. **Three pages.** A colleague takes the best 5 of the search and then removes what the person may not read. (a) What happened to Iva's question? (b) How does the better loop work, and when does it stop? (c) How often did it ask the source?
7. **Save money.** The bill is $1,490 and should fall by $200 or more. (a) What do 3 pieces in place of 5 save, and what do they cost in quality? (b) What does the small model do? (c) Why is a cheaper database the wrong first idea?
8. **A green dashboard.** Found: contracts 40, news 96. Questions: 5% about contracts, 95% about news. Documents: 70% contracts. (a) Compute both averages. (b) What does each one tell you? (c) Why may the first one rise while nothing improves?
9. **The trap.** "Which recall did Merrowdale measure for its hybrid search, and with how many questions?" Answer.
10. **The short list.** The nightly comparison would delete 9% of the index. (a) What does the guard do? (b) When is that annoying? (c) Why is the delay harmless in the lesson's best design?
11. **Follow one page.** At 10:00 a page is closed to a team. At 10:05 somebody of that team asks about it. Follow the page through source, index, search, last check and prompt for: (a) the first draft (a new index each night, no question to the source), (b) the best design, (c) events without a question to the source, when that one event was lost.
12. **Design it.** A hospital group: 80,000 guidelines and memos, 300 changes a day, 9,000 employees, 2,000 questions a day. Some memos are for one ward only. An outdated dose must never be shown. Write at most fifteen lines: limits, both paths, permissions, the number of pieces with its reason, a failure, how you measure. Choose your own numbers where you need them.

## Rubric

1. (a) 4,000,000 × 1,024 × 4 bytes = 16.4 GB. (b) 2,000 million tokens: $40. (c) 2,000 minutes, about 33 hours. (d) That it is $40 once, and that the answers cost money every month. Two of three sums right.
2. Two of: the graph for the search, the texts, the word index, the stored fields, a second copy for failures.
3. "Does that hold for permissions?" and "for deletions?". Asking for edited pages finds only edits: a new permission is often not an edit, and a deleted page is in no list. Such a page can stay until the full comparison at night, up to a day. Wrong if only the speed is questioned.
4. (a) 83.9 of 100. (b) That the three fail independently. Hard questions are often hard for all three, so the product is a plan and not a promise. (c) The reranker reads 100 candidates, so the right piece only has to be among these.
5. (a) Nothing. (b) "I cannot check permissions right now", and not "nothing found", or they believe that the document does not exist. (c) The closed offer and a deleted page. (d) A yes is kept for one minute in a cache. Wrong if the index's copy is used as the answer.
6. (a) Three pages were left where five would fit. (b) Walk down the ranking, ask about each page, keep a clear yes, stop at 5. (c) 7 times.
7. (a) $240 a month, and 3.7 points (86.6 to about 82.9), under the limit of 85. (b) The bill falls to about a third, and right answers fall to 77.5 (accept "below 85" since the page prints the number only when the cell is run). (c) The answers are two thirds of the bill ($1,020); machines are $300.
8. (a) Questions: 0.05 × 40 + 0.95 × 96 = 93.2. Documents: 0.7 × 40 + 0.3 × 96 = 56.8. (b) What users meet today; how much of the archive is really searchable. (c) People stop asking about contracts, so their share falls.
9. None. Merrowdale is invented, no search ran, and all rates are guesses written down before building. Wrong if 97, 88 or 81 is given as measured.
10. (a) Deletes nothing and calls a person, because 9% is more than 2%. (b) When a department really closes many pages. (c) The question to the source gives a no for deleted pages, so they do not reach the prompt.
11. (a) Source closed; index still open until the night; search puts it first; no check; it is in the prompt: a leak. (b) Source closed; index still open, because the text was not edited; search finds it; the source says no, and the next page takes the place; not in the prompt. (c) As (a), until the nightly comparison. All three ends must be right.
12. Open. A good answer has: limits as numbers; outdated versions handled in the index or by the source (a new version removes the old one at once, or a check of the current version before the prompt); permissions as a filter and again before the prompt; no answer means no; words and meaning, since drug names and codes matter; few pieces with a sum; citations and "not found"; questions with their page, split by kind; what the user sees in an outage. Wrong if freshness is only "a new index every night".
