# Exam: Conversations: multi-turn sessions

Lessons the learner may read: `lessons/11-evals/multi-turn-evals.md` and the catch-up cards `content/catchups/eval-basics.md`, `content/catchups/agent-loop.md` and `content/catchups/messages-list.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 9.

## Questions

1. **After one reply.** A travel agent gets "Please change my flight." It answers "Which booking do you mean?" The test looks at the database after this reply, finds nothing changed, and reports a failure. Is the checker broken? What is missing from the test?
2. **Write a card.** Design a simulated customer who wants to cancel one of two hotel bookings and mixes them up at first. Say what is on the card, what the agent may see of it, and the rules the customer follows.
3. **Who ended it?** Two sessions of the lesson's `form` agent: with `vague` and with `no number`. Say how each goes, who ends it, and what the grader reports.
4. **A perfect score.** A support agent gets 98% from a judge that rates one customer message and one reply at a time. Customers complain that it asks the same thing again and again. Explain with the lesson's experiment how both can be true, and what to change.
5. **Ranking.** The one-message test passes `hasty` and `form` and fails `careful`. Over four customers the counts are 1, 3 and 4. Why does `careful` fail the first test, and which kind of customers does the first test leave out?
6. **What to tell the team.** Why is "fails with customers who have no order number" more useful than "3 of 4"?
7. **Old tapes.** Someone wants to replay last month's conversations: send the customers' old lines one after another to the new agent and check the end state. (a) What went wrong with that in the lesson? (b) Which use of old conversations does work, and what is it called?
8. **A drop.** The score of an agent falls from 100% to 75% overnight. Nobody touched the agent. Give the lesson's example of this, and say what you check first and what you do with the affected sessions.
9. **The trap.** How often would a Claude model, playing the customer in your shop, say yes to the wrong lamp? Give the number, or say what the lesson does and does not let you say.
10. **Compute.** Your agent solves 95% of tasks with a perfect customer. The simulated customer ruins 12% of sessions, independently of the agent. (a) What do you measure? (b) What would a perfect agent get? (c) Name the assumption.
11. **A fault is not a verdict.** With the polite customer, `forgetful` has four failed sessions, and one carries a customer fault. A colleague says: "So that failure is the customer's." Answer.
12. **Cumulative.** You own a support agent that can refund. Design its conversation tests from the first card to the report: cards, loop, layers of grading, repeats, what runs when, and how you keep the simulated customer honest.

## Rubric

1. The checker is right about the state. The test ends too early: the agent asked a sensible question and nobody answered. It needs a (simulated) user who answers, a loop with a limit, and a grade at the end of the session. Wrong if the answer is to accept "no change" as a pass after one reply.
2. On the card: the wish (which booking), what the customer knows (and does not), an opening that names the wrong booking, and exactly one right end state; a good card also says when to stop. The agent sees none of it, only the messages. Rules: answer what is asked, do not volunteer, never invent, correct a wrong proposal, say stop when the wish is met.
3. `vague`: the agent asks for the number, gets A-1042, refunds 60 euros; the customer says stop; pass. `no number`: the agent asks for the number, the customer says it does not have it and names the lamp, and the agent asks again until the limit of 6 replies; nobody was finished; the grader reports the missing status change, the missing refund, and "the customer was never finished".
4. `forgetful` had 24 good replies of 24 and served 0 of 4. It sees only the last message, so it asks for what it was told, and a judge that sees one message cannot notice that. Grade the whole session: end state, did the customer finish; show a judge the full talk; a rule that counts repeated messages also finds it. Single-reply checks may stay to locate a fault.
5. It asked for a yes before moving money, so nothing had changed after one reply. The test uses only the complete, correct request; it leaves out customers who are vague, lack the number, or name the wrong item.
6. It names the kind of customer and so the behaviour to repair (accept an item in place of a number). A score alone does not say where to look.
7. (a) The recorded lines answer the questions of the old agent. `form` asked for a number and heard "The floor lamp."; it failed with the recording and passed with a live customer. (b) Keep the real conversation fixed up to one point, let the new agent write the next reply, grade that: N-1 testing.
8. The customer who says yes to every proposal: `careful` fell from 4 of 4 to 3 of 4, because the customer accepted the wrong lamp. Check the customer's lines against the card, and whether its model or prompt changed. Take such sessions out of the score, report how many, repair the customer; do not count them as passes.
9. No number. No model was run; the lesson's customers are rules. It does give published error rates of another simulated user (τ²-bench, gpt-4.1: 40% of shop conversations with an error, 12% critical), which are for that model and those prompts and are not about this particular error. To know, run it and read the sample. Wrong if a rate for Claude is stated.
10. (a) 0.95 × 0.88 = 0.836, about 84%. (b) 88%. (c) That the customer's faults are independent of the agent, that is, it ruins the same share whichever agent it meets.
11. Not shown. `forgetful` fails with a good customer as well, in the same session, because it forgets. A fault makes the session unusable as evidence; it does not say who caused the failure.
12. Cards from real conversations by what customers leave out, mix up or do not know, one right end state each; a fresh environment and a loop with a limit; the end state by code decides pass or fail, rules on the talk (confirmation before a refund, number of replies, repeated messages), a judge or a person for tone, seeing the whole talk; several runs per card and pass^k; one-message tests on every change, sessions nightly or before a release; pinned model and prompt for the customer; an audit of the customer's lines, critical errors reported beside the score, those sessions excluded and counted; failures listed by card; new cards from production. Right needs the end state, the limit, repeats and the audit of the customer.
