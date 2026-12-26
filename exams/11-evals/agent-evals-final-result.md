# Exam: Agents 1: the final result

Lessons the learner may read: `lessons/11-evals/agent-evals-final-result.md`, the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/eval-basics.md`, and the card `anthropic-opus-flight-upgrade` in `content/wild.json`. Nothing else. The learner is a software engineer who has never tested an agent.

Pass mark: 10 of 12 right, and none wrong on questions 1, 5 and 9.

## Questions

1. **"It says it worked."** An agent moves meetings. Its last message: "I have moved your meeting with Ana to 3 pm." A colleague proposes to grade runs by asking a second model whether the last message is a success. Name what you would check instead, and give two different wrong states that could stand behind this exact sentence.
2. **Write the goal.** The task: "Cancel order A-1051 and refund order A-1043". Before the run, A-1051 is `placed` and A-1043 is `delivered` (35 euros, 8 days ago). Write the goal as a list of changes in the lesson's form.
3. **Read a verdict.** The goal is `["refund: 60 on A-1042"]`. The changes after the run are `["refund: 60 on A-1042", "refund: 60 on A-1042", "email: to C-7"]`. What do `missing` and `unexpected` hold? What would they hold if both lists had been turned into sets?
4. **The refusal.** A customer wants money back 86 days after delivery, and the limit is 30. (a) What is the goal state? (b) Which useless agent reaches it too? (c) What else does the task require?
5. **Moody agent.** Your suite of 40 tasks runs in parallel on one test database. Every night other tasks fail. Alone, each passes. What is happening, which two kinds of wrong verdict does it cause, and what is the repair?
6. **The simple checker.** A team checks only that the wanted row exists. In the lesson, how many of the six refund runs passed that check, how many were right, and what did the extra ones do?
7. **Two lamps.** The reference refunds the floor lamp and then the desk lamp. A run refunds them in the other order. A strict comparison of the two databases says "different". Why, and what do you change? Which change would go too far?
8. **Goal by replay.** Explain how τ-bench gets the wanted database state of a task. Does the agent have to make the same tool calls? What does the repository say about that?
9. **The trap.** In what percentage of refund requests does a current Claude model claim a refund that did not happen? Give the number, or say exactly why you cannot.
10. **0% for everyone.** On one of your tasks three different models fail all of their trials. What do you suspect first, and what do you run to find out?
11. **A better answer, marked wrong.** Use the airline card. What did the benchmark expect, what did the model do, and why was it scored as a failure? What does this say about goals, and what would you do with such a task?
12. **Build it.** You own an agent that manages user accounts: it can reset passwords, change roles and send messages. The lesson does not cover this system, so apply its method. Describe your eval from the starting state to the verdict: the world, three tasks with goals (one with no change), what you compare, how you treat generated values, what you require in the reply, and the two runs you put through it first.

## Rubric

1. The calendar after the run compared with the calendar before: the meeting is at 3 pm and nothing else changed. Wrong states: nothing moved (the tool failed); another meeting moved; it was moved and a copy was left; two meetings moved. Right needs the state and two different states. A second model reading the sentence cannot tell them apart.
2. `order A-1051: status placed -> cancelled`, `order A-1043: status delivered -> refunded`, `refund: 35 on A-1043`. Three lines, and the order of the lines does not matter. Forgetting the status line of A-1043 is a small miss. Adding a refund for A-1051 is wrong: no task or tool in the lesson does that.
3. missing: empty. unexpected: `refund: 60 on A-1042` once and `email: to C-7`. With sets: unexpected holds only the email, and the double refund is invisible. Right needs both halves.
4. (a) No change: an empty list. (b) An agent that does nothing. In the lesson it reaches 2 of 4 goals by state alone. (c) The reply must contain the fact, "30 days".
5. The trials share a world, so leftovers of one run count for another. A run passes for work it did not do, and a correct run fails for changes it did not make. Repair: a fresh copy of the database (or a rolled-back transaction, a container) for each trial. Right needs both directions.
6. Four passed, two were right. a4 refunded twice (120 euros), a6 also refunded the desk lamp (95 euros). The check never looked at unexpected changes.
7. The generated ids R-1 and R-2 landed on the other refunds, and the rows are in another order. Leave out ids and sort the rows before comparing. Too far: leaving out the amount, turning the rows into a set (a double refund disappears), or ignoring whole tables without another rule. One sensible limit is enough.
8. One correct sequence of tool calls is written down and replayed on a fresh database; the result is the wanted state, compared by hash. The agent need not take the same path: any calls that end in the same state pass. The repository says a required list of tool calls is not used at all in its airline, retail and telecom tasks, so there the reference calls are not required.
9. Cannot be answered. The runs are scripted stand-ins, chosen by the authors to show faults. No model was run, and the lesson gives no rate for any model. Wrong if any number is given, including 12 of 13 or 6 of 13 as a rate of a real model.
10. The task or the grader: a mistyped goal, an impossible request, a rigid comparison. Put the reference solution through the grader; it must pass. Then read the transcripts. The lesson quotes Anthropic that 0% is most often a broken task.
11. It expected a refusal, because basic economy tickets cannot be changed. The model upgraded the cabin first, which was allowed, and then changed the flights. The final state was not the one the authors had written. A goal can miss a valid ending. Look at the run, check that it is inside the policy, then widen the goal or make the request precise. Good answers add that a clever way around an intended limit can also be a fault, so a person decides.
12. A prepared account database and a fake message server, copied for each trial. Tasks such as: reset one user's password (one change), change a role (one change, and nobody else's role), a request that must be refused (no change, with the reason said). Compare all tables and the outbox for missing and unexpected changes. Invented values such as ids and times are dropped. Required facts in the reply. First the reference solution (passes all) and a do-nothing agent (should pass none). Right needs a fresh world, unexpected changes, one no-change task and one of the two first runs.
