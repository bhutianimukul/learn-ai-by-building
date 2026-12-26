# Exam: LangGraph 3: human approval

Lessons the learner may read: `lessons/10-agents/langgraph-human-approval.md` and the catch-up card `content/catchups/agent-loop.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Order of lines.** A node (i) reads the order, (ii) writes "approval requested" to an audit log, (iii) calls `interrupt`, (iv) refunds. It pauses once and gets a yes. How often does each line run? What do you change?
2. **Three calls.** A thread waits at a question. What happens with (a) `invoke(None, config)`, (b) `invoke(Command(resume={"decision": "approve"}), config)`, (c) `invoke({"messages": [new_message]}, config)` in the lesson's refund graph?
3. **The restart.** Process 1 asks and ends. Process 2 should answer. Name the two things that process 2 needs in order to find the question, and say how it can see what is being asked before it answers.
4. **The incident.** Refunds went out that nobody approved. The node has `try: answer = interrupt(card(request))` and `except Exception: answer = default`. Explain what happened, and give the test that would have found it before the release.
5. **The edit.** A reviewer changes 60 to 30. What must the code do with the request, what must the tool's result say, and why does the check in the refund tool stay?
6. **The old tab.** A customer has had two refunds on one thread. The first was approved in the morning. The second waits. Someone presses Approve on the morning's card. What happens with `Command(resume=answer)`, and what must the button's code do?
7. **Nonsense.** The answer arrives as `{"decision": "yes"}`, and the code tests `if answer["decision"] == "reject"`. What happens, and what is the rule?
8. **Asking again.** A person gives four answers to "how many euros?", and only the last one works. How many times is `interrupt` called (a) with one question per start and an edge back, (b) with `while True` in the node? Why is the second design worse than the count says?
9. **The trap.** What share of refund requests do people approve without reading, and how long does a paused LangGraph thread cost per day on Postgres? Answer, or say what the lesson lets you say.
10. **The deploy.** While 40 threads wait at "finance?", you add the question "team lead?" in front of it, in the same node. What happens to the next answer from finance? How do you roll the change out?
11. **Breakpoint or interrupt.** A colleague wants `compile(interrupt_before=["tools"])` as the approval gate of the refund agent. Give two reasons against it, and its proper use.
12. **Trace.** The lesson's refund agent runs with `ask_first`, a new thread, and a SQLite saver. Give the node starts, model calls, checkpoints and refunds (a) at the pause, (b) after a process restart and `invoke(None, config)`, (c) after a yes. Then say what a replay from the checkpoint before the refund would do.

## Rubric

1. (i), (ii) and (iii) run twice, (iv) once. Reading twice is harmless. The log gets two lines: move it to a node of its own before this one, or write it so that a repeat changes nothing. Right needs "twice" for the log and one repair.
2. (a) The node starts again, finds no answer and asks again. (b) The node starts again, `interrupt` returns the answer, and the refund runs. (c) The new input starts from START and gives up the open question. The list holds a request without a result, so the model refuses with 400.
3. The same saver's data (the same file or database) and the same `thread_id`. `get_state(config).interrupts` shows the open questions with their values.
4. `interrupt` pauses by raising an exception, and `except Exception` catches it. The graph never pauses, and the default is used. Test: run to the point of the question and assert that the result has an open question and that nothing was paid. The repair is to keep `interrupt` outside the `try`, or to catch only named errors.
5. Run the request with the new amount. The result says that a person changed 60 to 30, because the model's list still holds a request for 60. The tool's check stays because a person can mistype: 600 is refused by the tool.
6. It approves the second refund, because an answer without an id goes to whatever waits now. The button sends the id of its question. The code compares it with the open questions, says "too late" if it is not there, and otherwise answers with `{id: answer}`.
7. "yes" is not "reject", so the refund runs. Accept only the known good answers, and treat everything else as a no.
8. (a) 8, which is 2 × 4. (b) 14, which is 1 + 2 + 3 + 4 and 4 more. Each restart also repeats everything else in the loop's body, such as a model call. Partly right with one correct number and the reason.
9. The lesson gives neither. Its approvals are written in the code or pressed by the reader, and LangGraph and Postgres were not run. It lets you say that a paused thread needs no running process, that it waits for ever without reminding anyone, and that each super-step leaves a saved checkpoint. Wrong if a percentage or a price is given.
10. Answers are matched by position. The answer from finance goes to the first question, "team lead?", and then finance is asked again. Put the new question in a node of its own, and let the old threads finish, or keep the old node for them. Right needs the position.
11. Two of: it stops before every tool, also reading; it carries no question and no answer; it does not look at the request. The docs do not recommend static interrupts for this and keep them for debugging.
12. (a) 4 starts (model, tools, model, tools), 2 model calls, 5 checkpoints, no refund. (b) One more start of tools, the rest unchanged, and it asks again. (c) tools and model start, so 7 starts in all, 3 model calls, 7 checkpoints, one refund of 60. A replay asks again, and after another yes the shop pays again unless the refund has a key from the business action. One slip in a count is partly right.
