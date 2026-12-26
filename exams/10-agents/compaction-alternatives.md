# Exam: Compaction 3: the alternatives

Lessons the learner may read: `lessons/10-agents/compaction-alternatives.md` and the catch-up cards `content/catchups/context-window.md`, `content/catchups/agent-loop.md` and `content/catchups/tool-calling-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 2 and 5.

## Questions

1. **Four tasks.** Choose clear, notes, helpers or summary for each, with one reason. (a) A support chat of three hours, almost no tool calls. (b) An agent greps through a repository, and each result can be fetched again in a second. (c) An agent reads 40 supplier contracts and needs three values from each, and no contract depends on another. (d) An agent watches a live feed whose messages can be read only once, and must be able to continue after a restart.
2. **Gone.** An agent calls a one-time export, notes "export ok", and the result is cleared. An hour later the user asks for the number of rows. Would notes, a helper or a summary have saved the answer? What is the reliable fix?
3. **The API says no.** A developer clears by deleting the old `tool_result` blocks. The next request is refused. Why, and what should they do?
4. **Same report, larger bill.** The prompt says "save a note when something fails". The reports are right and the bill has almost doubled. Explain the mechanism, say how you would see it in the logs, and give the fix.
5. **Trace it.** What is always in a list takes 160 tokens. Each job adds a request of 40 tokens and a result of 300. The program checks the size after each new result. If it is over 1,000, it clears all results but the newest, and a cleared result takes 10 tokens. Give the size after jobs 1 to 7, before and after clearing. From which job on does it clear after every job? At which job is the list still over 1,000 right after clearing?
6. **Not enough room.** An agent writes long thoughts between its calls. Clearing old results is on, and still a request is too large. Why? Describe the combination from the lesson, with the test it makes after clearing and the list that the summary call reads.
7. **Two numbers.** In the lesson's table helpers have the smallest largest request and send the fewest tokens. Why might you still not use them for a user who is waiting? What else did the main agent have to do for the late question?
8. **To save money.** Your provider caches the start of repeated requests. A colleague wants to clear results before every request, to save money. What do the lesson's numbers with a cache say about that?
9. **No warning.** You use context editing together with a memory tool on Claude Opus 5.6, and expect Claude to save what matters before results are cleared. What do the docs say about this model, and what do you do?
10. **Forever?** "With notes in a file our agent can run forever." Use the lesson's estimate to answer. What has to change for very long work?
11. **29% better.** A slide says: "Context editing improves agents by 29%, by Anthropic's own measurement." Which two things that you would need are missing in the source, according to the lesson? What kind of claim is it?
12. **The best for real agents.** Your team asks: "According to the lesson's table, which way gives the best answers with a real model?" What do you say, and what would you measure?

## Rubric

1. (a) Summary: the conversation itself fills the window, and clearing frees little. (b) Clear: results fill it and can be read again. (c) Helpers: independent parts, much to read, little to report. (d) Notes: the text will be gone and the file survives a restart, together with saving the raw messages. Three of four with reasons is enough; (a) must be right.
2. Not by themselves. Each keeps only what somebody thought worth writing, and nobody wrote down the number. In the lesson none of the four could answer. Fix: save every result that cannot be fetched again, whole, when it arrives, and leave its path in the list. Protecting the result works only if you know in advance which one.
3. Every tool request needs its result with the same id. Keep the block and replace only its text by a placeholder.
4. After each new start the agent sees no trace of the healthy items, so it checks them again. Logs: the same tool with the same arguments several times per task (24 logs read instead of 11 in the lesson). Fix: note every finished item, also "ok".
5. 500, 840, 1,180 → 600, 940, 1,280 → 700, 1,040 → 750, 1,090 → 800. It clears after every job from job 5 on. After clearing at job k the size is 450 + 50 × k. At job 11 that is exactly 1,000, which is not over. At job 12 it is 1,050: still over. Allow one slip in arithmetic if the method is right.
6. Clearing removes results only. The agent's own words stay, and they fill the window. Combination: clear; if the request is then at most a share of the trigger (60% in the lesson), go on; otherwise summarise. The summary call reads the original list, not the cleared one, because the cleared one has no log texts. The headroom prevents that it fires again at once.
7. 35 calls, one after the other in the run, so it takes longer. For the detail the main agent had to have the log read again, because the helper had reported only the finding. "Helpers cost more tokens" is wrong for this run.
8. With a cache, all ways cost nearly the same: 5,465 to 6,033 units, against 5,856 for sending everything. Each clearing changes the start of the list, so the rest is fresh again. Clear rarely and much at once, and do it because of the window or the quality, not for the money.
9. On Opus 5.6 the API does not send the warning. The docs say to test whether Claude saves what it needs in time. So test it, instruct it to save after each step, and exclude the results of critical tools from clearing. Needed: testing, and the instruction to save.
10. No. Each finished job leaves about 14 tokens in the list, so the estimate is about 92 jobs in the lesson's small window. It is an estimate, only ten jobs were run. For longer work the notes must leave the list too: keep the file outside and read only the part that is needed.
11. The model and the number of tasks are missing (also accepted: what "better" means). It is a vendor's claim about its own product, on an internal set.
12. The table cannot say. Its model is a stand-in that notes every finding and overlooks nothing, and all ways gave the same right report. Measure on your own tasks, several runs each: finished tasks, cost per finished task with the cache, time, repeated tool calls, and questions about details. Naming a winner from the table is wrong.
