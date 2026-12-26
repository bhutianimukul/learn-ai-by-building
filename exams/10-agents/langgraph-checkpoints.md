# Exam: LangGraph 2: checkpoints and time travel

Lessons the learner may read: `lessons/10-agents/langgraph-checkpoints.md` and the catch-up card `content/catchups/agent-loop.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **Count.** A graph takes four super-steps on a new thread. (a) How many checkpoints are there afterwards, and what are the extra ones? (b) You replay from the checkpoint just before the last node. How many are there now, and how many of the old ones changed?
2. **The debugging session.** A run in production refunded the wrong amount. To see it happen, an engineer calls `invoke(None, past.config)` with the checkpoint before the model decided. What happens in the world, may the model decide something else, and how should it have been done?
3. **Four calls.** Say what each does on a thread whose last run broke in the middle: (a) `invoke({"messages": [msg]}, thread)`, (b) `invoke(None, thread)`, (c) `invoke(None, old_checkpoint)`, (d) `update_state(old_checkpoint, {...})` and nothing else.
4. **No effect.** You want to know what the agent would have paid under the rule "half". You fork at the checkpoint where `tools` is next, set the rule, and run on. The shop pays the full amount. Why, and where do you fork?
5. **Three keys.** For a refund tool, compare these keys: the request's id, the order plus the amount, the order. Say for each whether the shop pays again after (i) a replay from before `tools`, (ii) a replay from before `model`, (iii) a fork that halves the amount. When is the last key too coarse?
6. **The shared thread.** A chat widget sends `thread_id` from the browser, and the default is `"web"`. Name two separate problems, and give a rule for making the name.
7. **The correction.** A customer's message holds the wrong order number. You call `update_state(past.config, {"messages": [corrected]})`, and the model now sees both messages. Why, and what must be true of the reducer and of the message to replace the old one?
8. **The next morning.** An engineer forked a live customer's thread to try a new rule and left it there. The customer writes again. On what state does the agent go on, and what should the engineer have done?
9. **The trap.** How many seconds does LangGraph need to write a checkpoint to Postgres, and how much slower does an agent become? Answer, or explain what the lesson lets you say.
10. **Storage.** Each checkpoint holds the full list of messages, and every message makes one checkpoint. (a) How many message copies does the refund run with 6 messages store? (b) And a conversation with 100 messages? (c) Name two things you do about it.
11. **The deploy.** Runs are paused in the middle while you deploy. The new version renames the node `tools` to `actions`, adds a node, changes an edge, and adds an optional key. Which of these is dangerous, for which threads, and what is the safe way?
12. **Trace.** The refund agent runs with a SQLite saver. The shop is down when the refund is due and process 1 dies. Process 2 finishes the run. Then you fork from before the amount was decided with the rule "half", without any idempotency key. Give the model calls, refunds and checkpoints after each of the three stages, and say which branch the thread now ends on.

## Rubric

1. (a) 6: one when the input arrives, one when it has been merged, and one after each of the 4 super-steps. (b) 8: a copy of the chosen checkpoint that starts the branch, and one for the node that ran. None of the old ones changed.
2. The nodes after the checkpoint really run again: the refund, and any email or write, happens a second time. The model is asked again and may answer differently. Use tools that point at a test system, or a write key that names the business action, and work on a separate thread. Right needs the second real effect.
3. (a) Merges the message into the saved state and starts from START; the message is there twice, and a request without a result may sit between. (b) Resumes from the newest checkpoint; finished super-steps are not repeated. (c) Replays from the old one on a new branch. (d) Only saves a new checkpoint with the changed values; no node runs and the old one is unchanged.
4. The amount was written into the request by `model`. `tools` does what the request says and does not read the rule. Fork at the checkpoint where `model` is next, before the decision.
5. Request id: (i) no, (ii) yes, the new request has a new id, (iii) yes. Order plus amount: (i) no, (ii) no, (iii) yes, the amount is new. Order: no in all three, and the fork gets the stored result of 60. Too coarse when one order may have several legitimate refunds; then use one key per return. Right needs (ii) for the first and (iii) for the second key.
6. Everyone with the default shares one state, so customers see each other's messages. And anyone who guesses or changes a name can read and continue another conversation. Make the name on the server from checked facts, such as the signed-in user and the ticket, one per conversation and customer.
7. `update_state` acts as if a node had returned the values, so they go through the reducer, and `operator.add` appends. The reducer must replace by id, as `add_messages` does, and the corrected message must carry the id of the old one.
8. On the newest checkpoint, which is the end of the experiment's branch. The engineer should have copied the state to a thread of its own.
9. The lesson gives no time and no slowdown, and it ran neither LangGraph nor Postgres. It lets you say that each super-step costs a write and storage, that each checkpoint holds the full value of every key, and that `durability` changes when it is written, with `"exit"` giving up crash recovery in the middle. Wrong if a number of milliseconds or a percentage is given.
10. (a) 21 (0+1+2+3+4+5+6). (b) 100 × 101 / 2 = 5,050. (c) Two of: keep large results outside the state and store a reference, delete old threads, `DeltaChannel` (in beta).
11. The rename, for threads that are paused and about to enter `tools`: the saved name no longer exists. Adding a node, changing an edge and adding an optional key are safe. Safe way: add the new name beside the old one, wait until no paused thread needs the old one, then remove it.
12. Right: after process 1: 2 model calls, no refund, 5 checkpoints (input, merged, model, tools, model). After process 2: 3 model calls, one refund of 60, 7 checkpoints. After the fork: the updated checkpoint and three super-steps (model, tools, model), so 5 model calls in all, refunds 60 and 30, 11 checkpoints. The thread's newest checkpoint is the end of the branch, with the rule "half". One slip in a count is partly right; 60 and 30 is required.
