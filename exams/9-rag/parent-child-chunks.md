# Exam: Better RAG 5: parent and child chunks

Lessons the learner may read: `lessons/9-rag/parent-child-chunks.md` and the catch-up cards `content/catchups/embedding.md`, `content/catchups/context-window.md` and `content/catchups/python-comprehensions.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 8.

## Questions

1. **Half a table.** The assistant finds the sentence before a price table and answers "the prices are in the table below". The rows never reach the model. (a) Did the search fail? (b) Describe the repair in this lesson's words. (c) Which field must every stored child have for it?
2. **Order and repeats.** The best four children have the parents S7, S2, S7, S9, in this order. (a) What does small-to-big send, and in which order? (b) What does the one-line version without a check send? (c) Why does no test on "answered" notice the difference?
3. **Merge by hand.** Section A has 4 children, B has 2, C has 5. The hits are A1, B2, A3, A4, C1. What does auto-merging send at ratio 0.5? And at 0.4? Show the shares.
4. **The copied setting.** A team sets the ratio to 0.5 because the library does. Every section has 8 children, and they fetch 4. (a) How often will a section be merged? (b) What did the lesson see with its own numbers at 0.5? (c) What should the team do?
5. **Still not found.** The question "How much am I paid during a long illness?" stays unanswered with parents. (a) Why? (b) Would a larger parent of the same kind, for example two sections in one, surely help? (c) Name two methods that attack the real problem.
6. **A perfect score.** A colleague reports: "With whole documents as parents we answer 14 of 14, up from 13." (a) What number is missing, and what was it in the lesson? (b) Why can this count never go down when more is sent? (c) When might whole documents still be fine?
7. **Is it worth it?** Your manager asks whether the second store is worth building. (a) Which comparison do you run first? (b) With three pieces, what were the lesson's numbers, answered and words, for each side of that comparison? (c) What do those numbers prove?
8. **The leak.** Children are filtered by permission. A tester without manager rights still reads a paragraph for managers only. (a) How did it get there? (b) Give the rule. (c) Does a window of neighbours have the same problem?
9. **The trap.** How many percent better are the answers of a real language model with parent chunks than with plain chunks, for documents like yours? Answer, or say exactly what the lesson allows you to say, including what it did measure.
10. **The budget.** Budget 200 words. The parents, from the best down, have 150, 120 and 40 words, and their best children 50, 45 and 20. What does `fill` send, and how many words is that?
11. **After the update.** A section was rewritten. The job replaced the parent, and wrote the new children, but left the old children in the index. (a) What can happen with a search now? (b) Why is it worse than a missing parent? (c) How should the update work?
12. **Follow one question.** Trace "120 lockers are offline. What do I do first?" from the question to the text that the model gets, with children of 60 words and the best three. Say what is found, what is looked up, how many texts and words are sent, and where the answer was.

## Rubric

1. (a) No, it found the right place. (b) Search small children, look up the parent of each hit, send the parent (the whole section). (c) The id of its parent.
2. (a) S7, S2, S9: each once, in the order of the best child. (b) S7, S2, S7, S9. (c) The evidence is in the text either way. Only the words, the cost and the places in the prompt change.
3. Shares: A 3/4 = 75%, B 1/2 = 50%, C 1/5 = 20%. At 0.5: A as a parent, B2, C1 (50% is not more than 50%). At 0.4: A, B, C1.
4. (a) Never: 4 of 8 is at most exactly half, and the rule needs more. (b) 10 of 14 answered, the same as children alone, with 175 words. (c) Measure several ratios together with child size and number of hits, on answered questions and words, and confirm on new questions.
5. (a) No child of the section "Sick leave" is among the best three, so its parent is never fetched. (b) No. Only if a child of the enlarged parent happens to be found. (c) Hybrid search and reranking (search by meaning, or fetching more children, is also right).
6. (a) The words sent: 1,449 per question instead of 299. (b) It asks whether the evidence is somewhere in the text, and more text never removes evidence. (c) A few short documents, when sending everything is the cheaper choice.
7. (a) Searching the sections directly, without children, on the same questions, with words counted. (b) Sections directly 13 of 14 with 351 words. Parents of three children 13 of 14 with 299. (c) Little: a small saving here, on 14 questions and with a word search. Not that it helps in general.
8. (a) A permitted child was found, and its parent contained the secret paragraph. (b) Check the permission of every text that is sent. Or: a parent never crosses a border of permission. (c) Yes, the neighbours need the same check.
9. Not answerable. The lesson ran no model. It counts whether the evidence was sent (10 against 13 of 14). It cites LlamaIndex, whose own graded comparison of auto-merging was "roughly the same" (4.27 against 4.21 of 5). Measure on your own questions.
10. First parent 150 (50 left). Second parent 120 does not fit, its child 45 does (5 left). Third: neither 40 nor 20 fits. Sent: parent 1 and child of parent 2, 195 words.
11. (a) An old child matches a sentence that is no longer in the text, and the new parent is sent for it. (b) A missing parent gives an error; this one gives a text that looks fine and does not fit. (c) Replace the parent and all its children as one unit: one transaction, or a new version and a switch.
12. The question is compared with 42 children by shared words. Found: two children of "Lockers lose the network" (06) and one of "Hand over" (07). Parents: 06 and 07, two texts, 198 + 87 = 285 words. The answer (51 to 400: switch to the second SIM from the console) was in a child that was not found, next to the first hit.
