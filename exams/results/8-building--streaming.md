# Exam result: Streaming

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, its catch-up cards and the case-study card. Grader: a separate agent, against the exam's rubric.

The exam was taken before the browser checks of the lesson. The lesson's text is final except for possible fixes after those checks.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 2, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | One event, both data lines with the one leading space, handed on at the first empty line, and why `ping` hands on nothing. |
| 2 | Right | Three failures with the silent one as worst, why the tests passed, and one sentence per layer. |
| 3 | Right | The half character waits undecoded in `tail`, and byte 10 against 128 or more. It assumed that the read holds no line feed, which the question does not say. |
| 4 | Right | 40 and 3, both with the arithmetic. |
| 5 | Right | 200 is sent first, three endings, `message_stop` and stop reason. It named only the `error` event as what this user saw; a dropped connection reported by the client's own code would also fit. |
| 6 | Right | 800 ms with the reason, 20 tokens per second, total unchanged, numbers called invented. |
| 7 | Right | 15, cumulative, and 16 comes from adding. |
| 8 | Right | The joined object, do not run, the rule and the quotation, parsed once at block stop. |
| 9 | Right | No number given, why, and how to measure, with percentiles. It said Harder exercise 6 says results vary; the exercise only asks how much they vary. |
| 10 | Right | Buffering and the nginx default, first token at each hop, the 60 s read timeout between two reads. |
| 11 | Right | The documented charge, what is not public, both rules, and its own estimate for the log. |
| 12 | Right | All seven steps, with an honest stopping point. It did not mention recording the two times and the stream's outcome. |
| 13 | Right | No error event, `refusal`, replace and remove, billed, design 2 and its cost. |

The learner mostly wrote "the lesson says" and did not name sections, so the citations were not checked section by section. The statements match the material, apart from the note on question 9.

## Misses

None. No change to the lesson is needed to pass.

## What the learner reported as only partly answerable

| Report | Verdict |
|---|---|
| Q3: the bytes of `₹` are not listed | Not a gap. The question gives the count, three, and no byte value is needed. The lesson's "two inside `₹`" agrees with it. |
| Q4: the stream's total length is not given | Intended. The question asks only for the positions that lose text or crash in decoding, and both follow without the length. |
| Q9: no timing for Haiku | Intended. It is the trap. |

## Confusing parts

| Item | Verdict |
|---|---|
| Q1: what a `retry` value means outside a browser | Harmless. A model's request is not replayed, so the parser skips it, and the lesson says so. |
| Q3: bytes of `₹` | As above. |
| Q4: total length, and no 4-byte count | Intended. The 4-byte case is the transfer the question tests, and the learner did it. |
| Q6: can "faster" be a percentage | The learner's doubt, not needed. The lesson says the total is the same and only the start of reading moves. |
| Q8: whether `content_block_stop` arrived | A fault in the exam. The question does not say, and the rubric says the block did not close. Exam fix 1. |
| Q9: does any timing apply to a hosted model | Harmless. The lesson says no timing is claimed, and the learner read it correctly. |
| Q12: how tokens map onto events | A real unclear point. The catch-up note says each token is sent when its pass ends; "Rendering pieces" says a piece is not a token and vendors group them. Lesson fix 1. |
| Q13: what a "turn" is | A small real gap. The sentence is the vendor's, and the lesson does not say what to drop. Lesson fix 2. |
| "Same total" said in two ways | Harmless. Both say the same thing, and the lesson gives the two times. |

## Suggested wording (none blocks publishing)

In `lessons/8-building/streaming.md`.

1. "The idea", the `generate-loop` catch-up note. Replace "Streaming sends each one out when its pass ends, and does not wait for the loop to finish." with: "Streaming sends the text out while the loop is still running, and does not wait for it to finish. A vendor may group several tokens into one piece."
2. "Moderation and refusals in a stream", after the sentence that quotes the page's instruction, add: "In your code, that means the next request's `messages` must not carry the declined reply." Check this against the vendor's page first, in case "turn" also covers the person's message.

In `exams/8-building/streaming.md`.

1. Question 8. Replace "No `message_delta` and no `message_stop` arrive." with: "No `content_block_stop`, `message_delta` or `message_stop` arrives."
2. Question 3. Replace "A read from the network ends after the first of the three." with: "A read from the network holds no line feed and ends after the first of the three."
