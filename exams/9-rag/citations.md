# Exam: Citations

Lessons the learner may read: `lessons/9-rag/citations.md`, the catch-up card `content/catchups/system-prompt.md` and the case-study card `endex-citations-not-prompts`. Nothing else. The learner has built a RAG pipeline and has never checked a citation.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **The request.** The prompt asks the model to put the document's id after its sentence. (a) What did the model in the lesson do, with numbers? (b) What does the lesson conclude about rules in prompts? (c) Which rule of the same prompt did the model follow, and how often?
2. **Verdicts.** Two documents are in the prompt. The whole text of `refunds` is "Refunds take 5 working days." and the whole text of `hours` is "Support is open until 20:00." Give the lesson's verdict for each sentence. (a) "Refunds take 5 working days. [refunds]" (b) "Refunds take 7 working days. [refunds]" (c) "Support is open until 20:00. [opening-times]" (d) "Support is open until 20:00."
3. **The wrong lookup.** A colleague checks each cited id against the whole index of 40,000 documents, "because it is safer". Name two problems.
4. **Foreign key.** (a) Which of the three checks are like a foreign key? (b) Where does the comparison stop?
5. **By hand.** The claim has the key words {lockr, weigh, 90, kilog, empty}. The document has {lockr, weigh, 80, kilog, stand, floor, empty}. (a) What is the share? (b) Does the claim pass with the lesson's rule, and why? (c) Would it pass on the share alone?
6. **Fooled.** Give the lesson's three false sentences, or three of the same kinds, that pass the check, and say for each what the check cannot see.
7. **Two sides.** (a) How many right and wrong replies pass, over both halves? (b) A right reply was rejected. Which kind of writing does the check punish? (c) A limit of 0.7 would have looked better. Why does the lesson not report it as its result?
8. **Window.** (a) What does the sliding window of sentences change about the sentence with "24 hours"? (b) Why does the lesson not recommend it for its own data? (c) When might you still want it?
9. **The guarantee.** A manager reads that an API guarantees valid pointers and says: "Then our citations are correct." (a) What is guaranteed? (b) What is not? (c) Name one thing you cannot combine with that API's citations.
10. **Precision and recall.** An answer has 10 sentences. 4 carry a citation, 3 of these support their sentence. Give citation precision and recall. Then describe a system with perfect precision that is useless.
11. **The trap.** Your team will use a current large model with the lesson's prompt. In what share of its answers will it write the ids? Give the number, or explain precisely why you cannot and what you would do.
12. **Cumulative trace.** Trace "How many days of sick leave do I get?" through step 4: what the search supplies, the reply, the rows, the best document, the share and numbers, the result. Then say why the result is more dangerous than the bare reply, and which further check could stop it.

## Rubric

1. (a) 36 prompts, 7 answers, 0 with an id (the other 29 said "Not in the documents"). (b) A rule in a prompt is a request; only code can tell whether it was met. (c) "Reply exactly: Not in the documents", 29 times.
2. (a) ok. (b) not supported: 7 is not in the document. (c) unknown id. (d) no citation. All four needed.
3. The model can only have read the documents in this prompt, so any other id is a guess even if it exists. It may link the user to a document that the search filtered out for them.
4. (a) Is there one, and does the id exist (1 and 2). (b) The database does not know whether you pointed to the right row: support is not checked.
5. (a) 4 of 5 = 0.8. (b) No: 90 is a number that the document lacks. (c) Yes, 0.8 is above 0.65.
6. Wrong combination ("The head of engineering is the second engineer"); an added "not" ("An agent can not extend a code"); a number that stands in the document about something else ("24 hours"). A set of words has no order and no grammar.
7. (a) 15 of 16 right, 6 of 20 wrong. (b) Saying it in other words, such as the words of the question; it rewards copying. (c) It was found after the held-out run; reporting it would mean tuning on the held-out half.
8. (a) With 1 or 2 sentences it no longer passes; with 3 it does. (b) It lost right replies (8 to 7 and 7 to 5 with a window of 2) and stopped no more wrong ones at 2. (c) With long documents, where any number stands somewhere; measure it.
9. (a) That the citation points to a real passage of the provided documents. (b) That the passage supports the sentence, that the sentence answers the question, or that every important sentence is cited. (c) Structured outputs (error 400).
10. Precision 3/4, recall 3/10. For example: one safe sentence cited and nine without.
11. It cannot be answered from the lesson: no larger model was tested, and the lesson only expects such models to follow the rule far more often. Count it: run your questions and count answers whose rows have ids that were in the prompt. Any invented percentage is wrong.
12. The best 2 documents by BM25, annual-leave among them; "You get 28 days of sick leave a year."; one row without ids; best document annual-leave; enough key words fit, and 28 is there; result with `[annual-leave]`. More dangerous because a real source raises trust in a false sentence. A model as judge that reads the meaning (faithfulness), or a person reading passing answers. The exact share (0.67) is not required.
