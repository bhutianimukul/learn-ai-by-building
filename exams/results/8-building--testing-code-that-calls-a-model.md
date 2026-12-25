# Exam result: Testing code that calls a model

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, its catch-up cards and the case-study card. Grader: a separate agent, against the exam's rubric.

The exam was taken before the browser checks of the lesson, and before the lesson's widget exists. No question depends on either.

**Score: 12 of 12 right. Pass** (mark: 10 of 12, none wrong on 2, 6 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | A fact about the code for one reply, three things not shown, and the real reply that says shipping. |
| 2 | Right | 19 routed and 0 right, and an eval that gives a rate with its failures. On (c) it said the lesson does not say there is a bug, and that the code did the right thing with each reply. |
| 3 | Right | The script, the kept request, the raised exception, and why an extra call fails. |
| 4 | Right | All four pairs, and why the human-queue assert does not kill the stop-reason mutant. |
| 5 | Right | The first 40 characters, `text in sent`, mutation testing. It gave 33 characters for a prefix that is 34. The conclusion holds. |
| 6 | Right | Hit against miss, 19 against 0 with 13 and 7, and a miss as an error with the reason. |
| 7 | Right | All four hit or miss answers, both halves of the vendor's statement, and the limit about aliases. |
| 8 | Right | Three causes, 0 of 20 with 19 and 19, and the table in order. |
| 9 | Right | No number for the hosted model, why, and what can be said. |
| 10 | Right | Three kinds, unfiltered request and response bodies, scrub before the key. It did not mention `x-api-key`. |
| 11 | Right | What runs in CI, the three reasons, sequences and not exact outputs, the key and what the post leaves out, the limit. |
| 12 | Right | Fakes unaffected, miss against stale green, re-record and read the diff, the eval. It did not repeat scrubbing at the re-record step. |

The learner mostly wrote "the lesson says" and did not name sections, so citations were not checked section by section. Its statements match the material, apart from the character count on question 5.

## Misses

None. No change to the lesson is needed to pass.

## Numbers recomputed

From the lesson's recorded replies, run through `triage`:

| Claim | Recomputed |
|---|---|
| 135M, examples as earlier turns: 19 routed, 0 right, all routed to shipping | Matches |
| 135M, one message: 0 routed, 13 cut off, 7 with the wrong keys | Matches |
| 1.7B, examples as earlier turns: 5 right | Matches |
| Exact text equal across the model swap: 0 of 20 | Matches |
| The `ship4b` ticket has 97 characters | Matches |
| The stream has 27 events | Matches |

The mutant counts (1 of 4, then 4 of 4) were not rerun, since that means running the test suites.

## Material in Go deeper

Every question can be answered from the lesson file. A reader who skips Go deeper would lack question 7's table, question 8 parts (a) and (c), question 10, and the step in question 12 about reading the cassette diff. The vendor statement in question 7 is in "In real models".

## Confusing parts

| Item | Verdict |
|---|---|
| "Usable" and "routed" are both 19 of 20 | A small gap. They are the same test on the same replies and the lesson does not say so. Lesson fix 3. |
| What the "extra keys" were | A real gap. The keys are never named where the number is given. Lesson fix 2. |
| "Right" means all three fields | Harmless. The prediction question spells it out. |
| `BASE_TESTS` is never defined | A real gap. The list is used in the Step 2 code and named in a check message, and the prose does not say what it holds. Lesson fix 1. |
| Question 4(b): why the human-queue assert passes on the mutant | A real gap. The reason is only in a check message, which a reader who gets the cell right never sees. Lesson fix 4. |
| The alias sentence | Harmless. The learner read it correctly. |
| Snapshot tests "sit on the last row" | An unclear sentence. Lesson fix 5. |
| The stale table: the new stop reason, and the schema row | Harmless. Both read correctly. |
| Question 9 has no hosted-model numbers | Intended. It is the trap. |
| Question 2 does not name the model | Harmless. The question asks for the lesson's numbers as the example. |
| Question 12: a test that asserts on the prompt text (from the answer itself) | A small gap. Lesson fix 6. |

## Suggested wording (none blocks publishing)

In `lessons/8-building/testing-code-that-calls-a-model.md`.

1. Step 2, after "The cell adds three tests. The first is written." add: "`BASE_TESTS`, already loaded, is a list of the two tests from Step 1."
2. Break it, Experiment 1. Replace "13 were cut off at the 48-token limit, and the other 7 had extra keys." with: "13 were cut off at the 48-token limit, and the other 7 finished but added a key of their own, such as `email` or `discount_code`, which `triage` rejects."
3. "The idea". Replace "Yet 19 of 20 were tickets the code could use before the swap, and 19 of 20 after it." with: "Yet the code could use 19 of the 20 replies, that is, send the ticket to a queue, both before the swap and after it."
4. After Step 2, after "Four of four. Two things made the difference." and its two paragraphs, add: "One assert needed care. A cut-off reply is not valid JSON either, so code that ignores the stop reason also sends it to a person. Only the reason differs, so `test_cut_reply` has to assert `why`."
5. "Exact text is a trap". Replace the first sentence on snapshot tests with: "A snapshot test, where a tool stores an output and compares it on the next run, is an exact-text assert when the output is model text, so it belongs in the last row of the table."
6. The prediction about the teammate's prompt edit, after "so a prompt edit cannot reach them." add: "A unit test can still go red if it asserts on words of the request that the edit changed. That says the request changed, not whether the answers got better."

In `exams/8-building/testing-code-that-calls-a-model.md`, rubric only.

1. Question 2(c). Replace "Not in the code: the tests are right to be green." with: "Nothing here points to the code: the tests are right to be green. Also right: green tests do not prove that the code has no bug." The lesson's first harder exercise describes a broken copy that the five tests do not catch.
2. Question 10(b). The sentence "Either of those plus the response-body point" is unclear, because the response-body point is inside the first of "those". Replace (b) with: "Any two of: the request body is not filtered, so what users typed stays; the response is not filtered (VCR.py: \"`filter_headers` only filters request headers\"), so what the model wrote stays; another header can carry a key (`x-api-key`, and header names are not case sensitive)."
