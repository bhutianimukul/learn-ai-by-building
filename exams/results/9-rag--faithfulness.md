# Exam result: 9-rag/faithfulness

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 1, 4 and 9).

1. By hand: right
2. Three questions: right. The lesson did not say whether "does it answer" needs a right answer.
3. The rule for numbers: right
4. Ship it: right
5. The great week: right. The lesson did not say which average was which.
6. Simpler code: right
7. Trust: right. The sentence on the stricter threshold read as a contradiction.
8. The judge's reply: right
9. The trap: right
10. 95%: right
11. Splitting: right
12. Trace one reply: right. The exact passage was not quoted, and the lesson did not say plainly what a refusal-only check would miss.

## Changed

- Lesson: the table of three questions says that "does it answer" needs no right answer.
- Lesson: the four averages are each named.
- Lesson: the threshold sentence now states the cost of a stricter bar.
- Lesson: says what a check for the refusal words alone would do with a reply that refuses and then claims something.
- Lesson: two wording fixes ("each claim" in experiment 1, "the same text" under the splitter).
- Exam: question 12 quotes the 2024 passage. Rubric 2 covers "does it answer" on live traffic.

## Outside claims checked at the source

All five held; nothing corrected.

- Ragas defines faithfulness as supported claims divided by all claims, with a model for both steps (paper).
- The quoted statement-extraction prompt, and a brief explanation with a Yes or No per statement (paper).
- 95% pairwise agreement on WikiEval, 50 Wikipedia pages, answers with and without the source (paper).
- The documentation gives the same formula and shows HHEM-2.1-Open for the second step.
- FActScore: atomic facts, biographies, ChatGPT at 58% (abstract).
