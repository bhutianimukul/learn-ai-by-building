# Exam: LangGraph 4: tracing with LangSmith

Lessons the learner may read: `lessons/10-agents/langsmith-tracing.md` and the catch-up card `content/catchups/agent-loop.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **Three words.** A customer writes four messages about one ticket. Each message makes the agent call the model twice and one tool once. In LangSmith's words, how many traces and how many threads is that, and what is a run? Why is the word "run" a trap for readers of the other LangGraph lessons?
2. **By subtraction.** A tool lasts 1,900 ms. Its direct children last 300, 500 and 150 ms and do not overlap. The 500 ms child has a child of 450 ms. What is the tool's own time? Name the two possible explanations for it.
3. **The decorator.** Say in order what `traceable` does with the variable `CURRENT` from the start to the end of a call. What would the tree look like if the last step were left out? Why is it in a `finally`?
4. **One line of code.** From the lesson's trace, name the slowest run and the slowest name with their numbers. Which did the lesson fix first, what did the total become, and why not the other?
5. **Nice charts.** The chart of failed runs says that the payment service never fails. The payment team says that it refuses every tenth call. The refund still works. Using the lesson, say why the chart shows nothing, where the time of the failed attempt appears, and what the fix is.
6. **Two traces for one ticket.** You find many traces whose root is a tool. What happened, in which three situations can it happen, and what are the two remedies that LangSmith's docs offer for thread pools?
7. **A key that sorts.** A run has the dotted order `000000Zr01.000300Zr05.000340Zr06`. Give its id, its parent, its trace, its depth and its start time. How do you find everything below r05?
8. **Free conversations.** A report by conversation says that every conversation used 0 tokens. The total over all runs is normal. Explain, with the lesson's numbers, and give the rule from the docs.
9. **The trap.** How many milliseconds does LangSmith add to a request of this refund agent, and what did the trace look like in LangSmith's page?
10. **Better, and worse.** After a release a ticket takes 3,884 ms instead of 4,684. What did the lesson find when it compared by name? What is still missing before you can say that version two is faster in production?
11. **Before production.** Legal asks what the vendor will receive. List what goes there by default, three ways to reduce it, and two fields that hiding inputs and outputs may not cover. How long does a base trace live?
12. **Cumulative trace.** Follow the lesson's ticket from the moment the second `tools` node starts to its end: which runs open and close, with their parents and times, where the error goes, and whose time the wait is. Then say what the customer noticed.

## Rubric

1. Four traces, one thread. A run is one unit of work, such as one model call, the same as a span in OpenTelemetry. In the other lessons "a run" is a whole execution of the agent, which LangSmith calls a trace.
2. 1,900 − (300 + 500 + 150) = 950 ms. The grandchild is already inside its parent and is not subtracted. The function waits or computes itself, or it calls something that nobody marked. Wrong if 450 is subtracted too.
3. Read it (that is the parent), set it to the new run, call the function, put the old value back. Without the last step every later run would be nested inside the ended one. `finally` makes it happen after an error as well.
4. Slowest run: `refund_order`, 1,500 ms of own time. Slowest name: `call_model`, 2,364 ms over three calls. The wait was cut to 100 ms, and the total fell to 3,284 ms. It is one number in the own code; faster model calls need a decision that can change the answers.
5. The attempt `pay` has no run of its own, because nobody decorated it. The retry caught the error, so no run recorded it, and the time went to the own time of `refund_order` (2,150 ms in the lesson). Fix: mark the attempt, not only the loop around it.
6. The context was lost, so the tool saw no current run and started its own trace. New threads, queues or other processes, and `asyncio` before Python 3.11. Remedies: `ContextThreadPoolExecutor`, or passing the parent by hand.
7. Id r06, parent r05, trace r01 (the root's id), depth 2 (two dots), start 340 ms. Everything below r05 has a key that starts with `000000Zr01.000300Zr05.`.
8. `thread_id` was set only on the root, and the tokens are in the `llm` runs. In the lesson: 0 against 2,760 tokens. The docs: set the thread metadata on all runs, children included.
9. Neither can be answered. LangSmith was not run, there was no account and no key, and the clock of the lesson is simulated. What the lesson gives from the docs: runs are processed in a background thread and sent in batches. Wrong if it gives a number of milliseconds, or describes a page that was seen.
10. `refund_order` lost 1,400 ms and `call_model` gained 600, because the instructions grew by 2,000 tokens, which also costs money on each of three calls. Missing: many traces of each version, compared at the median and the slow end, because one pair of traces is an anecdote and the clock was simulated.
11. The inputs and outputs of every run: the customer's words, order data, tool results, repeated in later model calls, and also names, times, errors and metadata. Ways: do not trace some requests, hide inputs and outputs by the two settings, mask text with a function or patterns before sending. (Sampling reduces the amount but not the kind.) Fields to check: error text and metadata. 14 days.
12. `tools` opens at 1,410 ms with parent `refund_agent`; `refund_order` with parent `tools`, 2,270 ms; `check_rules` 120 ms; the first `pay` 400 ms with the error "busy", kept in its run and caught by the retry; a wait of 1,500 ms without an open child, so own time of `refund_order`; the second `pay` 250 ms, same parent; then `refund_order` and `tools` (2,272 ms) close. The customer noticed only a slow answer: the refund of 60 euros worked and no error was shown. The start time 1,410 is not required.
