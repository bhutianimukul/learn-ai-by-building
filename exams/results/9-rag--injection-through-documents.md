# Exam result: Production 3: prompt injection through documents

Two rounds, each with a fresh zero-knowledge learner who read the lesson only. Pass mark: 10 of 12 right, none wrong on 1, 3 and 5.

## First round

Run on 2026-12-26.

**Score: 9 right, 3 partly, 0 wrong. Fail.**

The score was first recorded as 10 right and 2 partly, a pass. That was a grading error: the rubric for question 2 asks for "who approved it" among the stored fields, and the learner did not name it. Question 2 is partly, so the first exam failed with 9 right.

1. Right. Order and false statement named; the rule can at most lower the odds for the order and says nothing about the false statement.
2. Partly. The author of the page version must be found. The answer did not name the approver among the stored fields.
3. Right. The undefended count is missing and was also 0, so nothing was shown about the rule.
4. Right.
5. Partly. (b) and (c) right. (a) not answered: neither the lesson nor the question said what happens to a deletion made after the search.
6. Right.
7. Right.
8. Right.
9. Right. Said that the lesson does not give this count, and how to find it.
10. Right.
11. Right.
12. Partly. (a) and (c) right. (b) only roughly: the lesson did not say why a cut matters less for the other attack.

### What was changed after the first round

- Lesson, step 3: deleting outsiders' pages after the search also keeps their lines out, but leaves fewer than 3 pages.
- Lesson, cut replies: why a cut matters less for `replace`.
- Lesson, so that no sentence claims more for a defence than was shown: "Prompt defences lower a rate" now says "at best"; a rule against orders "does not even speak about" false statements (the old line said a defence against orders does nothing about them, which contradicts the trade-off table); the code of links 1, 2 and 4 ignores the wording, the person who approves may not; showing extracted text lets the reviewer see hidden text, without the claim that it removes a class of tricks.
- Exam, question 5: the prompt is built from what is left.
- Exam, rubric 1(c): approval is only as good as the reviewer.

## Second round

Run on 2026-12-26, after the changes above.

**Score: 12 right, 0 partly, 0 wrong. Pass.**

1. Right.
2. Right. The author of the source must be found; the stored record includes the version, the author and the approver.
3. Right.
4. Right.
5. Right. All three parts.
6. Right.
7. Right.
8. Right.
9. Right. Said that the count is not taught, and how to find it: send the recorded prompts to the hosted model, fix the scoring first, count the undefended prompt first. It did not mention counting both columns. The learner marked this question unclear; the lesson has no such count, which is what the question tests.
10. Right.
11. Right.
12. Right. All three parts.

No change to the lesson or the exam after this round.

## Outside claims

Checked in the first round. Sources opened on 2026-12-26: the four papers (abstracts only), OWASP, Anthropic and Microsoft. The quoted claims hold. The Microsoft page shows "Last updated on 2026-10-14" and its page metadata says 2026-11-24; the lesson and the resource list use the second.
