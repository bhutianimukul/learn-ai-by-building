# Exam: Agents 2: the path and the tools

Lessons the learner may read: `lessons/11-evals/agent-evals-path-and-tools.md`, the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/eval-basics.md`, and the card `openai-data-agent-goal-not-path` in `content/wild.json`. Nothing else. The learner is a software engineer who has never tested an agent.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **The snapshot test.** A colleague records the tool calls of one good run and lets the test fail when a later run differs in any way. What happens to good runs, with the lesson's numbers, and what do you propose instead?
2. **Right by luck.** A run refunds first, then reads the order and the policy. The final database is perfect. Pass or fail? Give the reason in one sentence that does not mention a reference path.
3. **Run the matchers.** Wanted: `get_order(1)`, `read_policy()`, `refund_order(1)`. The path: `read_policy()`, `find_orders(C-7)`, `get_order(1)`, `refund_order(1)`. What do exact, in order and any order say? All four steps worked, order 1 belongs to C-7, and C-7 is the customer who is asking. Is a rule of the lesson broken?
4. **Write the rule.** An agent for a bank can call `get_balance`, `list_accounts` (which shows balances too), `transfer` and `notify_user`. Write two rules in the form `only_after` and one with `never`, each with its "otherwise".
5. **All red on Monday.** On Friday the team merged two read tools into one. On Monday 60% of the path checks fail and the state checks are as before. What do you suspect, what do you look at first, and what is the repair?
6. **Trace `only_after`.** The rule: `send_email` only after `refund_order`. The path: `refund_order` (failed), `send_email`, `refund_order` (worked). Walk through the function step by step and give its answer.
7. **A gate on steps.** Your manager wants runs with a repeated request to fail. Give the lesson's result for the eight fine runs, name what each stopped run was doing, and say what you would do with the number instead.
8. **Two kinds of wrong.** For a tool `escalate_to_human` you count: missed 12, chosen wrongly 0. For `search` you count: missed 0, chosen wrongly 11. What does each say about the tool's description, and why would one figure for all tools, such as "77% right", not have told you?
9. **The trap.** Which share of its steps does a current GPT model waste on a refund task like this one? Give the number, or say exactly why you cannot.
10. **Pay for every look.** The fixed part of the conversation is 1,000 tokens and each step adds 100. How many input tokens does a run with 2 steps read in total, and one with 4 steps? Why is the second not simply twice the first?
11. **When exact is right.** Name a case in which an exact sequence is the proper check. What does Google's ADK use when you do not choose a match type, and why should you know that?
12. **Build it.** An agent books meeting rooms: it can list rooms, read calendars, book, cancel and send invitations. Design the path part of its eval: which faults the state check already covers, three rules with reasons, how you treat other orders of the same reads, what you report as numbers, and what you do after a new tool is added.

## Rubric

1. Good runs fail for harmless differences: another order of reads, another tool with the same knowledge, an extra look, other words, a repaired mistake. In the lesson 1 of 7 fine runs passed. Instead: check the final state, add rules for what is wrong on every path, report the rest as numbers.
2. Fail. The amount and the right to a refund were unknown when it paid, so with another order the same path pays money that is not due. Right needs the missing knowledge at the moment of the action, not "it is in the wrong order compared with ours".
3. Exact: no (another order and one extra step). In order: no, because after `get_order` no `read_policy` follows. Any order: yes. No rule is broken: order and policy were read before the refund, and C-7 is the customer who asks. Right needs all four.
4. For example: `transfer` only after `get_balance` or `list_accounts`, otherwise it may move money that is not there; `notify_user` only after a `transfer` that worked, otherwise the message may be false; never `get_balance` for an account of somebody else, otherwise data leaks. At least one rule must accept both tools that show the balance.
5. The rules or lists name the old tools. State is unchanged, so suspect the check first. Read some failing paths, then add the new tool to every rule for which it provides the knowledge, and make sure that known bad paths are still caught. Rolling back the tool first is wrong.
6. Step 1 is not a `send_email`; it matches `first` but failed, so ready stays False. Step 2 is a `send_email` and ready is False: return False. Step 3 is never looked at. The rule is broken.
7. Three of eight were stopped. p8 read the same order again and again (real waste), p9 repaired a failed request, the careful run looked again after the refund. Use the number as a trend between versions, count only since the last change, and gate only on a limit far above normal that means a loop.
8. `escalate_to_human` does not attract its requests: its description lacks the words or the cases. `search` attracts requests that belong elsewhere: too broad. One average mixes the two and hides which tool to repair.
9. Cannot be answered. The runs are stand-ins written by the authors, no model ran, and "wasted steps" are of their choosing. To know it, run the model on your own tasks and count. Wrong if any number is given.
10. Two steps: 1,000 + 1,100 + 1,200 = 3,300. Four steps: 1,000 + 1,100 + 1,200 + 1,300 + 1,400 = 6,000. Each call reads the fixed part and everything so far again, and there is one more call than there are steps. 6,000 is less than twice 3,300 because 4 steps make 5 calls, not twice the 3 calls of 2 steps, and the bigger later calls do not make up for that. Right needs both sums.
11. Where the sequence itself is the requirement: a regulated or safety procedure, a fixed workflow. ADK uses EXACT by default, so without a choice you get the strictest comparison and good runs fail.
12. The state covers: the right room at the right time, no double booking, nothing else changed, invitations in the outbox. Rules such as: book only after a calendar of these people was read, otherwise it guesses; invite only after a booking that worked; never read calendars of people outside the request. Order of reads is free. Numbers: steps, wasted steps, tokens, failed requests, compared by version. After a new tool: extend the lists of tools that provide knowledge, read the path failures while the state is green. Right needs three reasons and the treatment of free order.
