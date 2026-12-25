# Exam result: Tool calling

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, its catch-up cards and the two case-study cards. Grader: a separate agent, against the exam's rubric.

**Score: 12 of 12 right. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | The model wrote a request, our code checked and ran it, the result went back, and nothing had run when the reply arrived. The rewritten sentence hedged with "or refused it", though the report says an email was sent. |
| 2 | Right | Three results, both error results, Anthropic's rejection, and no error named for OpenAI. |
| 3 | Right | `call_id`, a string parsed once, and the Anthropic pair with `input` as an object. |
| 4 | Right | All five lists, with the reason for (d). |
| 5 | Right | Not correct, none of the three rules broken, the exact swap, ids given where results are made, and no model answer claimed. |
| 6 | Right | Both causes, 2 emails against 1, the new id, and the intent key. |
| 7 | Right | Passes the schema, stopped by the tool's own check, error result under `x9`, no email, written by the stand-in. |
| 8 | Right | The cause, `auto` plus a check, and both placements. |
| 9 | Right | No answer to either part, and no token total. It called the 474 tokens "the definitions alone", but 286 of them are the tool-use system prompt. |
| 10 | Right | 474, which part is an estimate, $47.40, and measuring tool selection. |
| 11 | Right | Descriptions only, the missing baseline, the read against change line with the card's caveat, and no "always fewer". |
| 12 | Right | Parse, validate, decide, run, report, one result per request by id, and both silent failures. OpenAI's shape was left out of the trace. |

The learner said "the lesson says" more often than it named a section. The statements match the material. No answer relied on knowledge from outside it.

## Misses

None. No change to the lesson is needed to pass.

## What the learner reported

| Report | Verdict |
|---|---|
| `fits_type` is not printed | Harmless. It is named as given, its job is clear from the call, and question 4 was fully right. |
| `broken_rules` is not printed | Harmless. The three rules are in the prose of Step 4. |
| The refusal text is not printed | The learner's slip. It is in the starter code of the gate exercise ("Not executed: ... needs a person's approval."). |
| The address error text is not printed, nor where the check is | A small real gap. The lesson says the tool's own check refuses the email, and shows neither the check nor its words. The rubric did not require the words. Fix 2. |
| No total token count for question 9 | Intended. It is the trap, and the lesson ran no model. |

## Confusing parts

| Item | Verdict |
|---|---|
| Gate before or after validation; the live loop has no gate | A real gap. The duties are listed as validate, then decide, but `handle` asks the gate before `run_call` validates. Fix 1. |
| `run_call`'s tool-run count is not printed | Harmless, since the cell prints it. Fix 3 is optional. |
| "600 input tokens" | Harmless. "Allowing" marks it as a budget, and the learner read it correctly. |
| OpenAI's sample says nothing about Haiku | Harmless. That is the correct reading. |
| "Mythos" is not explained | Harmless. It is one name in a list of models. |
| "Results first, text after" appears only in the bug table | A small real gap. Fix 4. |
| No statement of what OpenAI does with a missing result | Harmless. The vendor page names no error, and the lesson does not invent one. |
| Module 10 and the streaming lesson are outside the material | Harmless. They are pointers. |

## Suggested lesson wording (none blocks publishing)

In `lessons/8-building/tool-calling.md`.

1. "A gate for tools that change things", after the paragraph that starts "Approval here is for one request": "`handle` asks the gate before `run_call` validates, so a request with bad arguments is refused for approval first. Nothing runs either way. In a real dispatcher, validate first, so that a person is asked only about a request that can run. The live loop above calls `run_call` without the gate: add it before a tool can really change something."
2. "Your dispatcher in a live loop", the email bullet. Replace "The tool's own check refuses it, and no email is sent." with: "`send_email` refuses an address with no `@`, so the result is an error, `Error: \"Hi bob\" is not an email address. Pass an address such as bob@email.com.`, and no email is sent."
3. Experiment 2. Replace "answer a repeat from memory: 1 email, 3 tool runs." with: "answer a repeat from memory: 1 email and 3 tool runs, where `run_call` alone made 2 emails and 6 tool runs."
4. Step 4, the messages-list note. After "Anthropic takes them as one `user` message." add: "Its `tool_result` blocks come first in that message, and any text comes after them."

## Rubric wording (did not affect any grade)

**Question 9 expects two things the lesson does not teach.** The lesson does not say that the stand-in asks for one tool at a time (its code does), and the live cell does not print `usage`.

- Either drop "the stand-in asks for one tool at a time, and that is a property of the stand-in;" and "To find out: run the optional cell with a key and read `usage`."
- Or teach both: after "It is rules, not a model, and it matches words." add "It asks for one tool at a time, which is its rule and says nothing about a model.", and have the live cell print `reply["usage"]`.

## Seen while grading, not part of the exam

Harder exercise 5 says "With your key" and then "ask the stand-in". With a key the stand-in does not answer. Suggested: "Change `send_email`'s error so it includes `try \"bob@email.com\"`, and ask the stand-in (no key) to send the email again."
