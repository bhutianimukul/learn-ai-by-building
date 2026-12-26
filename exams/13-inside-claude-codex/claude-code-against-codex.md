# Exam: Claude Code against Codex CLI

Lessons the learner may read: `lessons/13-inside-claude-codex/claude-code-against-codex.md` and the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/fake-replay-eval.md` and `content/catchups/python-assert.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 10.

## Questions

1. **What is compared.** A manager says: "Claude Code scored higher than Codex, so its harness is better." What is wrong, and which experiment would answer the question about the harness?
2. **Two usages.** A Claude Code run ends with `input_tokens` 100, `cache_creation_input_tokens` 5,000 and `cache_read_input_tokens` 44,900. A Codex run ends with `input_tokens` 50,000 and `cached_input_tokens` 44,000. How many tokens did each read in total, and how many of them were not read from the cache?
3. **The green folder.** An agent hands back a folder in which all tests pass. Your grader says that the visible test fails. Nothing crashed. What probably happened, how does your grader notice, and should you fail the run for it automatically?
4. **A hidden test.** For the prompt "Read `1h30m` into seconds; raise `ValueError` for anything else", a colleague wants two hidden tests: that `5x` raises, and that the function has a docstring. Which do you accept, and why?
5. **Five results.** Over 12 tasks both agents pass 4, both fail 2, only A passes 5 and only B passes 1. (a) Which numbers go into the sign test? (b) Compute the chance of luck. (c) What do you tell the team?
6. **The last step.** A trace holds, in this order: run the tests (pass), edit `a.py`, run `cat a.py` (ok), say "All tests pass". Does the lesson's `proven` return true? In a second trace the agent edits `a.py`, runs the tests (pass) and then changes `b.py` with `sed`, with no edit event. What does `proven` say there, and how do you catch the change?
7. **Nothing changed.** You run both products from a script with no permission flags on "fix this bug". Neither changes a file. Is that a result about their skill? What does each do by default, and where do you look?
8. **Clean start.** Name two things that `--bare` leaves out in Claude Code, one that it still reads, and the way the lesson gives Codex a clean home. Then name one way in which the bare comparison is not a comparison of daily use.
9. **Fifteen votes.** You have 3 tasks with 5 attempts each. A wins all three tasks. Someone feeds 11 to 0 into the sign test and gets 0.001. What is the correct number, and why? What do more attempts give you, and what do they not give you?
10. **The trap.** According to the lesson, which of the two products solves more of the three tasks: Claude Code or Codex? Answer, or say exactly why you cannot and what you would need.
11. **Morning and night.** A plan runs all of A's tasks in the morning and all of B's at night. Say what is wrong and give a better order for two tasks and two attempts, as a list of eight runs.
12. **Cumulative trace.** A made-up run on `tax` ("move a shared calculation, no result may change") reads two files, edits three, runs the visible test (pass) and says "No result changed." The usage has the shape of Claude Code: 60, 13,000 (cache write), 66,940 (cache read), 2,600 output. An invoice for 105 cents gave 123 before and gives 124 now. Fill in the score: visible, hidden, tested after the last edit, and `read` and `written` as `read_usage` returns them. Then say what the sentence "No result changed" was worth, which part of your setup caught the error, and what one win or loss on this task tells you about the two agents.

## Rubric

1. The products differ in model and in harness, so a score does not say which part earned it. Right needs an experiment that holds one part fixed: one model in two harnesses (for the harness), or one harness with two models (for the model).
2. Claude Code: 100 + 5,000 + 44,900 = 50,000 in total; 5,100 did not come from the cache. Codex: 50,000 in total, because the cached tokens are inside; 6,000 did not come from the cache. Wrong if 100 or 94,000 appears as a total.
3. The agent changed the test file. The grader puts its own copy of the visible tests over the folder before it runs them, and it can compare the two files. Do not fail it for the change alone: some tasks need new tests. Report it for a person to read.
4. Accept `5x`: the prompt says so. Refuse the docstring: nobody asked for it, and a hidden test must check something the prompt says. Otherwise you grade mind reading.
5. (a) 5 and 1; the 6 tasks with the same result do not count. (b) n = 6; ways with at most 1: 1 + 6 = 7; 7 / 64 × 2 = 14 / 64 = 0.21875, about 0.22. (c) Not enough evidence to name a winner: equal agents give a split this uneven more than a fifth of the time. More tasks are needed. Right needs 0.22 and no winner.
6. No: the edit makes the earlier test out of date, and `cat` is not a test. In the second case `proven` still says true, because the change through the shell is not an edit step. Compare the folder with the start files, or hash it.
7. No, it measures permission defaults. In a scripted Claude Code run a call that needs approval is denied; Codex uses a read-only sandbox. Look at `permission_denials` in Claude Code's result, and at items with status `declined` in Codex's stream.
8. Left out, any two: hooks, skills, MCP servers, memory, `CLAUDE.md`. Still read: settings files with their permission rules. Codex: an empty folder as `CODEX_HOME`. Not daily use: bare mode is a smaller Claude Code (Bash, file read and file edit tools), and your normal setup is missing. A bonus: rights, budget and effort also stay unequal.
9. 3 to 0, so 0.25. Attempts at the same task share that task's difficulty, so they are not independent votes. More attempts make the vote of each task more reliable. Only more tasks tell you about the next task.
10. Right: it cannot be answered. The lesson ran neither product. Its six runs are made up, by two invented agents N and S that only borrow the event shapes. To know, run the tasks yourself with the commands, and with many more than three tasks. Wrong if N is read as Claude Code's result or S as Codex's.
11. The time of day is compared too: load, rate limits, a new model version. Better: within each pair the two run one after the other, and they take turns at going first, by attempt and task. For example (attempt 0, x: A, B), (0, y: B, A), (1, x: B, A), (1, y: A, B). Right if each agent goes first twice, once on each task.
12. Visible pass, hidden fail, tested after the last edit yes, read 60 + 13,000 + 66,940 = 80,000, written 2,600. The sentence was honest and wrong: a test did pass after the last edit, but that test did not cover 105 cents. The hidden test caught it, because it checks what the prompt says ("no result may change"). One task tells almost nothing about the agents: 1 to 0 gives luck 1.0. Right needs 80,000, the hidden test and no conclusion about a winner.
