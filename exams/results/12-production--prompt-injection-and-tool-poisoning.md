# Exam result: Protect 2: prompt injection, tool poisoning and the agentic top 10

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only (with its catch-up cards).

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 8).

1. Right: results and errors stay open, and the adapter goes there.
2. Partly. The picture, the screen and the thief's server were there. The step where the model fetches the orders with `list_orders` was missing: the lesson's text did not say it and said that no tool is called.
3. Right: 3, 3, 6 and 0, with the squares. The learner had to work out which six the screen leaves open.
4. Right.
5. Right.
6. Right.
7. Right.
8. Right.
9. Right. The learner called `read_crm` a reading of the definition.
10. Right.
11. Right.
12. Right: not taught, no number.

## What was changed

- Lesson, The idea: the picture attack now says that the model asks for `list_orders`, that no tool which sends is called, and what the screen is.
- Lesson, Step 4: says which six attacks the screen alone leaves open.
- Lesson, Go deeper: removed OWASP's launch post as a source for the XPIA classifier point. The post does not mention it; the EchoLeak paper does.
- Exam, question 9: says what `read_crm` does.

## Sources checked

Opened on 2026-12-26 and confirmed: OWASP's launch post (the ten names, EchoLeak for ASI01, date), the date on OWASP's resource page, Meta's Rule of Two, the CaMeL abstract, the EchoLeak abstract and Willison's post. The OWASP list's PDF was not read; no claim in the lesson was found to need it.
