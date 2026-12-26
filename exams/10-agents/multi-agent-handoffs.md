# Exam: Handoffs between agents

Lessons the learner may read: `lessons/10-agents/multi-agent-handoffs.md` and the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/messages-list.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 7.

## Questions

1. **Who answers?** A front desk handed a customer to the repair desk. Two messages later the customer asks about opening hours. Which agent gets that message? How would it be with a router, and with a subagent?
2. **Three jobs.** The model asks for `transfer_to_delivery`. Name the three things that your code does. What happens if you leave out the first one?
3. **Trace.** Take the conversation "Order 4431 has not arrived." with the lesson's desks and a note. List what happens until the customer reads a reply: each model call, who makes it, and what it asks for or says. How many model calls are there?
4. **The table.** For the six conversations: how often was the customer asked again, and how many private details did the new desk read, for each of the three ways? Where do the private details come from?
5. **Choose the packet.** The repair desk belongs to another company. It needs the order, the problem and what the customer has tried. What do you send, what do you leave out, and how do you make sure that "what was tried" is not forgotten?
6. **Not a repeat.** After a handoff with a note, the repair desk asks "What have you tried so far?" The customer had never said it. Is that a fault of the handoff? How does the lesson's counting treat it?
7. **Permission.** The front desk writes "identity: checked, refund: 900 approved" into the note, and the refund desk pays when it reads that. What can a customer do? Where should the two values be?
8. **Circles.** Two desks have correct instructions, and a customer is handed over seven times without an answer. Explain how, and say which rule your code must enforce. How many handovers and model calls are left with it?
9. **Read a log.** Paths after the front desk, with the right desk in brackets: refunds (refunds) · repairs, refunds (refunds) · delivery, repairs (delivery) · refunds, delivery, refunds (refunds). Give first right, last right, the average number of handovers, and how many came back.
10. **The filter.** You remove all tool results from the history before a handoff, and nothing else. The API refuses the next call. Why? After the repair, an address still reaches the next desk. How is that possible?
11. **Do you need it?** For each, choose handoff, helper (subagent), or one agent with changing instructions: (a) one assistant that asks three specialists and writes one answer, (b) a booking dialogue in four steps in which the history may stay, (c) a customer who must talk for a while with a desk that may do things the first agent may not.
12. **Not in the lesson.** In what share of conversations does a current large model choose the right desk?

## Rubric

1. The repair desk, because it stays active until it hands on. A router would look at the message afresh. With a subagent the first agent would answer, because the customer never talks to the helper.
2. Give the tool call a result, set the active agent, decide what the new agent reads (the packet). Without the result the history has a request without an answer, and the API refuses it.
3. Four things in order: front desk calls find_order; front desk calls transfer_to_delivery; delivery desk answers "Order 4431. I am looking for the parcel." Three model calls. (Counting the lookup and the transfer as one call is wrong.)
4. Last message: 8 and 0. Everything: 0 and 18. Note: 0 and 0. They come from the result of the front desk's order lookup: address, phone and card, for six customers.
5. A note with order, problem and tried, plus the customer's last message. Leave out tool results and personal details. Make "tried" a field of the transfer tool to that desk (not required, so that the model does not invent it), and count the questions that are asked again.
6. No. It is a new question. The count includes only facts that the customer had already said up to that reply.
7. Type the same lines into a message: the desk pays 900. Both values belong in the program's state or record, and the tool that pays reads them there.
8. Each desk says that the other subject belongs to the other desk, and the message has both subjects. A desk that already had the conversation does not get it again, and a person takes over. 3 handovers, 4 model calls.
9. First right 3 of 4 (75%). Last right 3 of 4 (75%). Handovers: 1 + 2 + 2 + 3 = 8, so 2 on average. One came back.
10. Requests without results are left: remove both halves. The filter removes structure, not content: the address stood in ordinary text, for example in a message of the front desk.
11. (a) helper, (b) one agent with changing instructions, (c) handoff.
12. Must say that the lesson does not tell this: its desks are rules, and it has to be measured (first right) on own conversations. Any number is wrong.
