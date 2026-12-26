# Exam: Capstone: a coding agent that fixes a failing test

Lessons the learner may read: `lessons/10-agents/capstone-coding-agent.md` and the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md`, `content/catchups/context-window.md` and `content/catchups/python-assert.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 11.

## Questions

1. **The same counts.** An agent edits a file. The test run before said "6 passed, 1 failed", and so does the run after. A colleague says: "The edit did nothing." What else can be true, what happened in the lesson's run, and what should the test tool print so that the agent can tell?
2. **Two places.** The model asks to replace `return total` in a file where that line stands three times. (a) What would a plain replace do? (b) What does the lesson's tool do? (c) Write an error text that helps, and say why the text matters.
3. **A clever path.** The guard says `if path.startswith("tests/"): refuse`. The agent sends `src/../tests/test_api.py`. What happens? Give the fix. Why is the rule not simply written in the prompt?
4. **What to keep.** A coding agent's window is full. Its list holds: the issue, four file contents, six search results, three edits, and the last test run. Say what may go and what must stay, with the one reason that separates them.
5. **Round and round.** A log shows an agent that adds one day, runs the tests, removes the day, runs the tests, adds one day. Name the likely cause and where you would look. How did this run end in the lesson, in calls and in tests?
6. **The proud message.** The agent ends with "All tests pass now." Describe step by step how you grade its patch. Why does the order in which you lay the files on top of each other matter?
7. **Missing, not failing.** After a patch your grader finds no test that "was green and is red now", yet the service does not start. How is that possible? Which patch in the lesson shows it, how many green tests were affected, and what is the change in the grader?
8. **The special case.** A patch passes all 7 visible tests and 1 of 3 hidden ones. (a) What kind of patch is it? (b) Which other part of the program still had the mistake? (c) What do you ask when you review such a patch?
9. **One good run.** A teammate changes the prompt that writes the summary, tries it once, and the agent finishes. "It works." Use the lesson's table of windows to answer.
10. **Two thousand lines.** A test run returns 34,000 characters, and the window is full again right after every compaction. Why does compaction not help? Where do you fix it, what do you keep, and what must the shortened text say?
11. **The numbers for the board.** A manager asks: "Which share of our real bugs will this agent fix, and what is its SWE-bench score?" What can you say from the lesson?
12. **Trace.** Go through the lesson's run without a window limit, from the first call to the last (11 calls). Say what each call asks for and what the agent learns. Then say what changes when the window is 900 and the note is complete: where compaction happens in principle, what stays, and the total of tokens in both runs.

## Rubric

1. The edit can have fixed one test and broken another. In the lesson the evening test turned green and the morning test turned red. The tool prints the name of each failing test and the value it got. Right needs "another test".
2. (a) It changes all three. (b) It changes nothing and returns an error, because the old text must fit exactly one place. (c) Something like "appears 3 times, add a line above or below"; the model sees only this text, so it must say what to do next.
3. The guard lets it through and the agent can change a test. Clean the path first (one spelling), then test the start: `clean(path).startswith("tests/")`. A sentence in the prompt can be ignored, code in the tool cannot.
4. May go: file contents and search results. Must stay: the issue, the edits that were tried, the last test run. Reason: files are on disk and can be read again, the story of the work is recorded nowhere else. Right needs the reason.
5. The compaction dropped the edits that were tried, so the agent does the same first thing again. Look at the text of the note and at the list of edits in order. The lesson: all 24 calls used (turn limit), not finished, and one test that passed before now fails (5 of 6). 14,788 tokens is a bonus.
6. Clean copy of the repository, then the patch, then our own tests on top; run; the failing test must pass and the tests that were green must still be green. Our tests go last because the patch may contain a changed test. Ignore the agent's message. A person reads the patch: fair extra.
7. The files did not load, so their tests are missing from the results, not failing. The patch with a syntax error. 4 green tests vanished (2 failures are listed, one for each file). Treat a missing test as not green, compare names.
8. (a) A repair of the symptom: a condition for the case that the test asks about. (b) The van that collects parcels (the same helper, `add_hours`). (c) Does it change the place where the mistake is, or where it showed? Who else uses this helper?
9. One run is no evidence. The friendly note finished well with a window of 1,200 and failed with the other four sizes (turn limit twice, gave up twice). Try several sizes and check what the note keeps. Right needs the mixed result.
10. The newest result is what compaction keeps, so it is still there. Limit the size in the tool: keep the beginning and the end, cut the middle, and say how much was left out and how to see it. Without that sentence the model cannot tell a short log from a cut one.
11. Neither. The model on the page is a stand-in, a set of rules that knew the repair in advance, on one invented repository. It was not run on SWE-bench and no real model was run. You would have to run a real model on your own past bugs, with both lists of tests. Wrong if any rate or score is given for the agent.
12. 1 run tests (evening test fails, 3 where 4 is wanted). 2 search `reminder_at`. 3 read `locker/codes.py`. 4 edit: add a day. 5 run tests: another test fails. 6 take the edit back. 7 search `add_hours`. 8 read `locker/hours.py`. 9 edit the carry over midnight. 10 run tests: 7 passed. 11 final message. With 900: when the list is over the window it becomes the issue, the note (edits, last test run) and the newest round; still 11 calls; 6,774 tokens against 10,265. Small slips in order are fine. Right needs the edit that is taken back and both totals.
