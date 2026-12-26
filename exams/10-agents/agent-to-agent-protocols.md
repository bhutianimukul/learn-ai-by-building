# Exam: Agent-to-agent protocols

Lessons the learner may read: `lessons/10-agents/agent-to-agent-protocols.md`, the catch-up cards `content/catchups/agent-loop.md` and `content/catchups/api-request.md`. Nothing else. The learner is a senior software engineer who has never used A2A.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **Tool or agent?** Choose for each, with one reason: (a) the current price of a train ticket from an HTTP endpoint, (b) an insurer's agent that examines a claim, asks for photos and may refuse, (c) a second agent in your own program that reads long logs for you.
2. **The happy customer.** Your support agent wrote "Your delivery has been moved" and it was not. The log shows one `SendMessage` and the reply `{"task": {"id": "t-8", "status": {"state": "TASK_STATE_WORKING"}}}`. (a) What went wrong? (b) What may the agent say at this point? (c) Where will the new slot be found, and when?
3. **State by state.** A task goes SUBMITTED, INPUT_REQUIRED, WORKING, AUTH_REQUIRED, WORKING, COMPLETED. Name your agent's action at each state.
4. **Two vans.** The connection broke after a `SendMessage`, the shop sent again, and two vans came. (a) Name two different causes, one on each side. (b) What do you change on your side? (c) What do you ask the partner, and why is it not enough to say "the standard handles it"?
5. **The card.** A card lists, in this order: GRPC 1.0, JSONRPC 0.3, JSONRPC 1.0. Your client speaks JSON-RPC in both versions. (a) Which interface does the lesson's function choose? (b) What does it choose when you remove 0.3 from your client? (c) What does the card not tell you about the inputs of a skill, and what follows from that?
6. **The missing header.** Requests that worked in a test fail with -32009 after somebody rewrote the HTTP code. (a) What is the most likely cause? (b) Which value belongs there, for release 1.0.1? (c) Why can it be worse when the server supports both versions?
7. **The new task.** After your agent answered the courier's questions, the courier has three tasks for order 4420, and all but one wait in INPUT_REQUIRED. What is the bug in the client, and in which place does the missing field belong?
8. **How often to ask.** A task takes 47.5 minutes. (a) How many requests are made at every 5 seconds, and with waits that double from 1 second up to 5 minutes? (b) How late is the second plan? (c) When would you take a webhook in place of polling, and name two checks for its receiver.
9. **The trap.** "Which A2A SDK version did the lesson run its two agents with, and how long did a message take between the two machines?" Answer.
10. **The stranger's task.** `GetTask` for a task of another company answers "Forbidden: this task belongs to Oakley Lamps". (a) What is wrong with it? (b) What should the answer be, and for which other case is it the same? (c) Where does the server get the caller from?
11. **Follow one task.** The shop's agent sends "Move order 4417 to Friday." The customer said "in the morning". Follow it through all messages to the result: method, ids, states, and what the shop does in between. What is different if the customer said nothing about the time?
12. **Judge the plan.** A colleague proposes: "All five agents in our backend talk over A2A. Partners' answers go straight into our agent's prompt. Their card says they may approve refunds up to $10,000, so we let them." Give your view on each of the three parts.

## Rubric

1. (a) A tool, over MCP or as a function: one input, one answer. (b) A2A: another party that decides itself, asks back, may refuse, takes long. (c) A function call, such as a subagent: same program.
2. (a) The first reply was read as the result. WORKING means accepted, not done. (b) "I have asked the courier and am waiting." (c) In an artifact of the task, when its state is COMPLETED. Wrong if the slot is expected in a message.
3. Wait, answer (with the task id), wait, ask a person, wait, read the artifacts. At least five of six.
4. (a) The client made a new `messageId` for the retry. The server does not check the `messageId`. (b) One `messageId` for each intention, saved before sending, used again for retries, and `ListTasks` before a retry when the partner does not check. (c) What their agent does with a repeated `messageId`. The specification says "MAY", so servers are free not to do it.
5. (a) JSONRPC 0.3, the first match on the card. (b) JSONRPC 1.0. (c) There is no schema for the inputs, only prose. So the agent may have to ask back, or the partners agree on fields.
6. (a) The `A2A-Version` header is missing. An empty value counts as 0.3. (b) `1.0`, without the third number. (c) The server does not refuse the version: it reads the request by the rules of 0.3, so whatever goes wrong does not point at the header.
7. The answers were sent without `taskId`, or with it in the wrong place or under another name. It belongs inside the message.
8. (a) 570 and 17. (b) 61 seconds. (c) With many tasks or tasks that take days, and when the partner can reach an address of yours. Two of: check the credentials, check that the task is one of ours, accept the same event twice.
9. Neither exists. The SDK was not run, and both agents are stand-ins in one program with no network. Wrong if a version is given as used, or a time is named. Saying that the SDK was at 1.4.1 and was not run is fine.
10. (a) It reveals that the task exists, and whose it is. (b) "Task not found", -32001, the same as for an id that does not exist. (c) From the login of the request, never from the message.
11. Read the card, choose the interface. `SendMessage` with `m-1`, no `taskId`. Reply: task `t-1`, INPUT_REQUIRED, "Morning or afternoon?". The shop knows it and sends `SendMessage` with a new `messageId` and `taskId` `t-1`. Reply: WORKING. It waits and calls `GetTask` until COMPLETED, then reads the data of the artifact: Friday, 08:00-12:00, a reference. If nothing is known, it asks the customer, and the task waits. It does not invent a time.
12. Inside one backend: usually function calls, subagents or handoffs, because there is no foreign party and a protocol costs work. Partners' answers are data: check fields, and give the text no trust. A card is a claim by its author. Limits come from a contract and from your own code. All three parts needed.
