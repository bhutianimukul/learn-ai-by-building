# Exam result: Prompting 2: examples

Run on 2026-12-26. Learner: a small-model agent that read only the lesson, its catch-up cards and the two case-study cards. Grader: a separate agent, against the exam's rubric.

The exam was taken before the browser checks of the lesson.

**Score: 11 of 12 right, 1 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Five messages, the instruction once, bare labels, the real input last, the model writes only the next reply. |
| 2 | Right | 9, not by teaching labels or the form of a reply, `docs` fell to 2, no explanation claimed. |
| 3 | Right | 3 of 5, the counts with `other`, all four leans. Also saw why the leans do not add to 0 here. |
| 4 | Right | The flat scores, the cost, and the order noise. Its figure for 16 examples is marked as its own estimate. |
| 5 | Right | Not shown, noise of 8, `False`, both passing pairs. It did not add that three orders make a thin ruler. |
| 6 | Right | `said` and lean, balance and order, 23 against 10, examples taken from what is at hand. |
| 7 | Right | 15 against 25, both are measurements of particular models, the review rule. |
| 8 | Partly | All numbers and the held-out change. It never says to run each change alone, and it says most of the lift on the 40 came from the examples, though 10 of 21 is less than half. |
| 9 | Right | No result for GPT-6 Luna, with the reason, and 3 to 5 from the vendor's page. |
| 10 | Right | The three vendors, the disagreement, the gaps. |
| 11 | Right | Judged by eye with no numbers, similarity search, 54% to 93% on about 100 queries, two cautions. |
| 12 | Right | The whole path with honest limits. |

The learner mostly wrote "the lesson says" and did not always name a section, so the citations were not all checked section by section. The statements match the material, apart from the note on question 8.

## Miss

**Question 8.** Two causes.

- Lesson: the rule "Run each change alone" appears only in the last interview question, under "Go deeper". The part of the lesson that reports the four numbers does not state it.
- Exam: "state the lesson's conclusion" does not say which conclusion is meant. The learner gave "the pair did more than its parts", which the lesson does say of the 40.

The "most of the lift" sentence is the learner's own slip.

## Confusing parts

| Item | Verdict |
|---|---|
| Predict: `docs` "from 1 to 13" against "1 to 9" in Go deeper | A real unclear passage. One counts replies, the other right answers. Lesson fix 2. |
| "This run was not repeated" may seem to cover the 24 | Harmless. The sentence says the second set, and the learner read it correctly. |
| Go deeper says the step added a `docs` example, Predict says `docs` and `chore` | A real gap. The step added both, and Go deeper names only one. Lesson fix 3. |
| "Six more added nothing" | Harmless. The table is directly above. |
| The leans do not add to 0 when a reply is `other` | Not a gap. The lesson states the sum only for replies that are all labels. |
| No token count for four examples in the text | A small gap. The count is printed only by a code cell. Lesson fix 4. |
| Google's note on the order of prompt parts | Not a gap. The learner read it correctly. |
| Which difference from the 2022 paper matters most | Intended. Nothing tested it, and the lesson claims no answer. |
| The vendor's "3–5" is known only as a quotation | Intended. |
| How far "roughly added up" goes | Harmless. The lesson gives the numbers, 2 and 7 against 11. |
| The exact behaviour of `chat()` with a real API | Not needed here. |

## Checks on the material

- The numbers in the rubric were recomputed from the recording and agree.
- No question, rubric item or passage read for this exam still depends on the withdrawn claim that the examples taught the shape of the exchange.
- None of them treats a difference between the 40 and the 24 as an effect.

## Suggested wording (none blocks publishing)

In `lessons/8-building/prompting-examples.md`.

1. Step 3, at the end of the paragraph that starts "On the 24 unseen subjects the same four prompts scored", add: "When two changes go into a prompt together, run each one alone before you give either the credit."
2. Predict reveal. Replace "`feat` went from 31 replies to 14, and `docs` from 1 to 13." with: "The number of replies that said `feat` went from 31 to 14, and the number that said `docs` went from 1 to 13. That counts replies, right or wrong."
3. Go deeper, "Two to four". Replace "The step added a `docs` example, `update readme with setup steps`, and the model got worse at `docs`." with: "The step added two examples, a `docs` one (`update readme with setup steps`) and a `chore` one (`bump stripe sdk to 14.2`), and the model got worse at `docs`."
4. "What examples cost". Replace "Eight examples take a request from 60 tokens to 247," with: "Four examples take a request from 60 tokens to 156, and eight take it to 247,".

In `exams/8-building/prompting-examples.md`.

1. Question 8. Replace "state the lesson's conclusion" with: "say what the lesson tells you to do when two changes arrive together".
