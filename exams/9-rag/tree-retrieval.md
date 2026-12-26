# Exam: Better RAG 7: tree and page-index retrieval

Lessons the learner may read: `lessons/9-rag/tree-retrieval.md` and the catch-up card `content/catchups/reading-a-benchmark-claim.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 9.

## Questions

1. **The parts.** What does a node of the tree hold, what does the chooser see of it, and what must not be in the menu? Why?
2. **The stack.** The headings of a file are: `# A`, `## B`, `### C`, `## D`. When D arrives, which open headings are closed, and who is D's parent? What goes wrong if you close only headings of exactly the same level?
3. **A wrong turn.** The walk opens the runbook for a question about leave for adopting parents. What does it return, and why does nothing stop it? Name two repairs.
4. **An unknown id.** A model answers with an id that is not on the menu, followed by a good one, and `width` is 1. What must the loop do, and in which order?
5. **Signs.** The score went from 9 to 1 to 0 of 14. What was changed? How much of that says something about language models?
6. **Two per level.** Give the score and the tokens per question for one and for two per level. Which question stays lost, and why does opening more not help it?
7. **One list.** What is a collapsed tree? What did RAPTOR's authors find, on how much data, and what reason do they give? What did our own search over whole sections reach with 300 tokens?
8. **Depth by hand.** 8,000 sections, 20 entries per menu, 30 tokens per entry, each choice right with 0.95. How many levels, how many tokens of menus on one way, and what chance of no wrong turn?
9. **The trap.** How many of the 14 questions would GPT or Claude answer by walking this tree with titles only? Give the number or explain why you cannot.
10. **Two trees.** A colleague says PageIndex and RAPTOR are the same idea. Compare how each is built, what a parent is, and how each is searched. Which one would you take for transcripts of meetings?
11. **98.7%.** Your manager forwards this figure for FinanceBench. What does the lesson say about its origin? What does the vendor's own later benchmark show about the model that searches? What would you do before deciding?
12. **Trace a failure.** Users of your tree search get wrong answers from a 400-page manual. The menu of the first level has 12 entries called "Part 1" to "Part 12". One leaf has 40 pages. Summaries were written a year ago, and the manual was edited last month. Give the order in which you look and repair, and the test that tells a bad entry from a bad model.

## Rubric

1. Id, title, summary, children; a leaf holds the whole section. The chooser sees id, title and summary. The text must not be in the menu, or you pay for everything again. The id is needed so that a choice can name it.
2. C and B are closed (level equal or deeper), and A is the parent. With only "same level", C stays open and D hangs under C.
3. The best section of the runbook, so a wrong section. Each level compares only the entries in front of it, and a plain walk never goes back. Repairs: two per level (beam), a model that reads and goes back, search over all nodes at once, a better entry. Any two.
4. Drop unknown ids first, then cut to the width. The other way round, the unknown id uses up the only place and nothing is opened. It must not crash.
5. Only the entries: titles with summaries, titles, numbers. The text stayed the same. The size of the drop belongs to our rule, which only counts shared words; a model would do far better with titles. With numbers no chooser beats chance. What holds for both: the walk sees only the entries.
6. One: 9 of 14, 456 tokens (296 menus, 160 sections). Two: 13 of 14, 853 tokens (403 and 450). "Holiday": no entry shares a word with it, since the entry says "holidays", so nothing opens at any width.
7. All nodes of all levels in one list, searched at once within a budget of tokens. "Consistently performs better" than going level by level, tested on 20 stories from one collection. The right level of detail can be found for each question. Ours: 13 of 14.
8. 20 × 20 × 20 = 8,000, so 3 levels. 3 × 20 × 30 = 1,800 tokens. 0.95³ = 0.86.
9. Cannot be given: no model ran on this page. Our 1 of 14 is the score of a rule. One would have to run it. Wrong if a number is presented as the answer.
10. PageIndex: from the document's headings and layout; a parent is a chapter; a model reasons over the entries; no vectors. RAPTOR: from chunks of about 100 tokens, grouped by similar meaning and summarised, again and again; a parent is a new text; all levels are searched by similarity. Transcripts have no headings, so RAPTOR.
11. The vendor reports it about its own product. In its later benchmark the tree stayed and the model changed: Claude Haiku 5.5 went from 68.3% to 88.7% only with more reasoning, so the chooser matters much. Before deciding: ask about the baseline, cost and time, then run about 50 own questions against whole sections in hybrid search.
12. First the first menu: "Part 1" says nothing, so write titles and summaries. Then refresh summaries of changed sections and their parents (hash each section). Then split the leaf of 40 pages. Then consider two per level or going back. Test: give the menu to a person. If they choose right and the model does not, it is the model; if they cannot choose, it is the entry.
