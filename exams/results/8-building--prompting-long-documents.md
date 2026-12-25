# Exam result: Prompting 4: long documents

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, its catch-up cards and the case-study card. Grader: a separate agent, against the exam's rubric.

The exam was taken before the browser checks of the lesson. The lesson's text is final except for possible fixes after those checks.

**Score: 10 of 12 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 5 and 9). Questions 1, 5 and 9 are all right.

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Fixed, moved, computed, reading the failures, the short control and the closed-book score. Known answers are implied ("answered right") and not stated. |
| 2 | Right | 85%, 55%, 75%, spread 12, the paper's U, and level beside spread with the tagged example. |
| 3 | Right | 1 of 24, 19 copied from the first note with `source_of`, and why a count cannot show it. |
| 4 | **Partly** | (a) right. (b) named one fault, the changed list, counted twice as two. The off-by-one place is missing. |
| 5 | Right | The short control, 4 of 24 and 16 copied, and that length was not the cause. |
| 6 | Right | All six totals, the vendors' positions and the rule. It added one false statement (see below). |
| 7 | Right | All four results with reasons, and what (d) has not proved. |
| 8 | **Partly** | (a), (b) and (d) right. In (c) it said the file `handbook/on-call.md` does not exist. It is another note's real file name, and that note was in the prompt. |
| 9 | Right | No number, why, how to find out and the cost. Its own estimate of $0.08 for 120 requests is correct arithmetic. |
| 10 | Right | $0.0095 and $0.0525, the whole-request rule, and two actions. |
| 11 | Right | The change, the reported numbers, the kind of source, and the limit of the guarantee. |
| 12 | Right | All six steps, with an honest stopping point. |

The learner mostly wrote "the lesson says" and did not name sections, so citations were not checked section by section. One was checked and is misplaced: in question 1, the sentence about how much text fits is in "The idea", not in the context-window card.

The rubric's numbers for questions 2, 3, 5, 6, 8, 9 and 10 were recomputed from the recordings and the prices in the lesson, and they agree.

## Misses

| Miss | Cause | Fix needed |
|---|---|---|
| Q4 (b): one fault only | The learner's slip. The question says the teammate returns `rest`, and the learner answered as if the function returned `None`. Its own repair line uses `position - 1`, but it did not name the place as a fault. The lesson's check messages cover both faults. | None |
| Q8 (c): "the file does not exist" | The learner's slip, since step 3 says "the file name of another note". The lesson's advice may have added to it: the only rule given in words is to check a source against the list of sources sent, next to an example of a name that does not exist. That check would **pass** the `on-call.md` reply. | Lesson fix 2 |

## Extra error that did not cost a mark

Question 6 (d): the learner wrote that question-first was the worst of the three orders. Question-first scored 49, and notes-then-question was the worst at 33. The sentence "For the small model and this short prompt it was the worst of the three orders" was misread: "it" follows a paragraph about question first. Lesson fix 3.

## Confusing parts

| Item | Verdict |
|---|---|
| "For that, In real models reports published tests." and "Newer tests found other shapes. In real models lists them." | A real fault. "In real models" is a section title written as plain words. Lesson fix 1. |
| "In 80 and 116 of them it numbered the new one 21." | A real fault. The counts are correct: 80 of the 84 tagged replies and 116 of the 120 quote-first replies. The other 4 in each set are numbered 1. Lesson fix 4. |
| Why `source_of` asks for two shared runs | Not a gap. The reason is given: one run can be chance. |
| 23 of 24, 15 of 24 and 1 of 24 not side by side | Mostly harmless. They are different measures (right answers for two models, and replies copied from the first note). The answer "1 of 24." in experiment 2 would be clearer with its measure. Optional fix 5. |
| The GPT-4.1 line is about instructions, not the question | Fair, and the learner read it correctly. The quotation says "instructions". Optional fix 6. |
| What would count as a test description for the 30 percent figure | Harmless. The lesson's point, that the figure cannot be checked from the page, was understood. |
| Tags such as `claim-tag` and `api-key` in the text | Not a gap. The learner read the source file, and a reader of the page sees the rendered parts. |
| No result for Claude Haiku 5.5 | Intended. It is the trap. |

## Suggested wording (none blocks publishing)

In `lessons/8-building/prompting-long-documents.md`.

1. "What runs on this page": replace "For that, In real models reports published tests." with: "For that, the section "In real models" below reports published tests."
   "The idea": replace "Newer tests found other shapes. In real models lists them." with: "Newer tests found other patterns. The section "In real models" below reports them."
2. Step 3, "The small model: 0 of 120": replace "real sentences from the admin note, under the file name of another note, `handbook/on-call.md`. It looks like a source and is not one." with: "real sentences from the admin note, under `handbook/on-call.md`, which is the file name of another note in the same prompt. It looks like a source and is not one. The name is on your list of sources, so checking the name alone would pass it: check that the words are in that file."
   "In production", last point: replace "Check it against the list of sources you sent." with: "Check it against the list of sources you sent, and check that the quoted words are in that file. A real name can sit on another file's text."
3. Experiment 2: replace "For the small model and this short prompt it was the worst of the three orders." with: "For the small model and this short prompt, question last was the worst of the three orders: 33 of 120."
4. "Every layout, place by place": replace "In 80 and 116 of them it numbered the new one 21." with: "It numbered the new document 21 in 80 of those 84 tagged replies and in 116 of the 120 quote-first replies."
5. Optional. Experiment 2: replace "**1 of 24.** With the question on both sides," with: "**1 of 24 replies is copied from the first note.** With the question on both sides,"
6. Optional. After the vendor table, after "and above if only once.", add: "That advice is about instructions, not about the user's question."

In `exams/8-building/prompting-long-documents.md`.

1. Rubric 8 (c): after "check it against the list of sources you sent", add: "and check that the words are in that file, because `handbook/on-call.md` is itself a source that was sent".
