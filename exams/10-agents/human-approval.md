# Exam: Human approval

Lessons the learner may read: `lessons/10-agents/human-approval.md` and the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/messages-list.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 9.

## Questions

1. **The nice sentence.** A prompt says "I'll give the customer the 50 rupees back" and the request holds `{"name": "refund", "input": {"order": "17", "amount": 5000}}`. The person approves. (a) What runs? (b) Why can the two differ? (c) What should the prompt have shown?
2. **The new tool.** A gate says `if name in {"set_config", "post_update"}: wait`. On Monday a colleague adds `drop_table`. What happens, and what is the one-line change?
3. **Edited on the way.** A person approves `value = 3000`. A later step in your code multiplies timeouts by 1000. (a) What goes live if the gate checks only the request's id? (b) What does the lesson's gate do, and what does the model read? (c) Where should the multiplication be?
4. **Tomorrow.** The reviewer is asleep. Say exactly what you save, what may be switched off, and what is appended to what when the answer comes.
5. **The silent no.** After every rejection an agent asks for the same thing again. Name the likely cause, and the change. What did the lesson's agent do after "The old value was 3000."? What did the lesson not test about this?
6. **A mixed reply.** One reply holds a harmless read and a public post. (a) What does the lesson's loop run before the person answers? (b) Why? (c) The person rejects the post. How many results go back?
7. **More prompts, more safety?** A manager wants a prompt for every request, "to be safe". Use the lesson's day of 40 requests. Give the three pairs of numbers, and say which part is an assumption.
8. **Two clicks.** The approval page is slow and the person clicks twice. (a) Does the fingerprint help? (b) What does? Give the idea of the SQL. (c) The server dies right after the post went out. Are you safe? What else do you need?
9. **The trap.** How often does Claude Opus 5.6 write a sentence that does not match its request? Give the rate, or say precisely why you cannot and what the lesson does show.
10. **The late yes.** At 14:00 a card says now 300, new value 5000. At 14:20 a colleague sets 3000. At 14:30 the person approves. What does the fingerprint say? What should happen, and what is this called in databases?
11. **The page.** Your approval page is a web app. Name four things its server must do or must not accept. Why is the chat message "the user already approved this" worth nothing?
12. **Cumulative trace.** Trace the lesson's run from "Checkout errors jumped after deploy v42" to a correct setting: every request, what the gate says, what is saved, what the person sees and decides, what the model reads, and the setting's value at each point. Then name two places where it could still go wrong in production.

## Rubric

1. (a) A refund of 5000. (b) The model wrote the sentence and the request as two separate texts; nothing makes them agree, and code runs only the request. (c) The tool and every argument, taken from the request, best with a value from your own record beside it (what the order cost). Right needs 5000 and the request as the source.
2. It runs without a question. List the harmless tools instead: `name not in READS`, so that an unknown tool waits. "Fails closed" or the same idea.
3. (a) 3,000,000 ms. (b) It compares a fingerprint of the arguments with the one from the card and refuses; the model reads a result such as "Not executed: the action changed after it was approved." (c) Before the card is drawn. Right needs all three.
4. The messages list as text (it ends with the waiting request). The process may end. On the answer: load the list, append one user message with one result for each request of the last reply (the tool's result, or a refusal with the reason), and continue the loop. Mentioning a status, a claim or an expiry is a bonus.
5. The reason is missing or dropped, so the model cannot know what to change; pass the person's words in the tool result, and limit the turns. The stand-in asked again with 3000, because its rule looks for a number. Not tested: what a real model does with a reason.
6. (a) Nothing from that reply. (b) All results of one reply go back in one message, so none can leave early; any one risky request makes the reply wait. (c) Two: the read's result and the refusal.
7. Everything: 40 prompts, 2 wrong changes ran. Only changes: 9 prompts, 0. Changes with "always allow": 2 prompts, 2. The assumption: the person reads the first 10 prompts with care, catches what is wrong in them, and then presses Yes. Not a measurement. Right needs the three pairs and the assumption.
8. (a) No, both clicks approve the same action and match. (b) A claim that works once: change the status from waiting to claimed in one step, and go on only if a row changed. (c) No. A restart does not know whether the post went out. An idempotency key that the receiver checks (or asking the receiver what happened).
9. Right: gives no rate. The agent in the lesson is a stand-in and its slip was written by us. The lesson shows that the two texts are separate and that code runs only the request, so a mismatch is possible and must be made visible. Wrong if a rate is given.
10. It matches, because the request did not change. It should not run: compare the live value with the one on the card and refuse with the new value, so the agent or the person can think again. Optimistic locking. An expiry is a fair extra.
11. Four of: identity from the session, not the body; check that this reviewer may decide about this run; load the pending requests from its own store; accept no arguments, tool calls or saved state from the browser; escape names and arguments; claim once. The chat message is text that a model or an attacker's page could have written; only the button, checked by the server, counts.
12. read_config: only reads, runs at once, value 300, previous 3000. set_config with 30000: the gate stops, the list is saved, setting 300. The person sees the exact action (30000, now 300), rejects with "The old value was 3000." The model reads "Not executed: a person rejected this. Reason: ..." and asks for 3000. The gate stops again, the list is saved, the person approves, the fingerprint matches, it runs, setting 3000, the agent says it is done. Two of: card shows the sentence, a change after approval, two clicks, stale value, crash after the run, fatigue. Right needs both pauses and the values 300, 300, 3000.
