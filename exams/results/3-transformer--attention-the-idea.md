# Exam result: Attention, every token looks at the others

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 11 right, 1 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 3, 4 and 9).

| Question | Score | Note |
|---|---|---|
| 1. By hand | right | |
| 2. The table | right | names the leak through the first word |
| 3. Hiding | right | 75%, no error, low loss, fails at writing |
| 4. A test | right | change the last token, earlier outputs must not move |
| 5. Shares | right | |
| 6. Long text | right | 87%, 2%, 6.9, 2.3 |
| 7. The faster loop | right | |
| 8. Reading code | right | |
| 9. The trap | partly | says the lesson cannot answer; leaves out that each layer has several such tables, which the lesson does say |
| 10. Order | right | |
| 11. Two uses | right | |
| 12. Follow one word | right | |

## What was changed

- Exam, question 4: it now says what can be done with the compiled model (give it tokens, read the output at every position). The rubric is unchanged.
- Lesson, "The same thing in NumPy": "the most common bug in hand-written attention" had no source and now reads "an easy bug to make".
- Lesson, "In real models": the note under the nanoGPT code now says that one dropout line is left out.

## Source check

Opened nanoGPT (`model.py` and the README), Karpathy's notebook, the video page and the abstracts of the 2014 and 2017 papers. Confirmed: the attention lines, the default of 1,024 tokens and 12 heads; that nanoGPT trains and runs GPT-2; the three chapter names; the notes on order, separate texts and the masking line; the two quotes from Bahdanau and others.
