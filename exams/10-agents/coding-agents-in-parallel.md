# Exam: Coding agents at work 3: several at once, and where they fail

Lessons the learner may read: `lessons/10-agents/coding-agents-in-parallel.md` and the catch-up card `content/catchups/python-assert.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 4.

## Questions

1. **Clean and broken.** Branch A changes `get_user()` so that it returns `None` for an unknown user. Before, it raised an error. Branch B adds a page that calls `get_user()` and catches the error. Both are green, and git merges both without a conflict. What is this called, why does git say nothing, and what finds it?
2. **The rounds.** Tasks: P writes `a.py`. Q writes `b.py` and needs P. R writes `a.py` and `c.py`. S writes `d.py`. Use the rule of step 1, in the order P, Q, R, S. Give the rounds.
3. **Three versions.** For one file: (a) start = ours, theirs is different; (b) start = theirs, ours is different; (c) ours = theirs, both differ from the start; (d) all three differ. What does a three-way merge keep, and which is a conflict?
4. **The gate.** A colleague merges six branches, runs the tests once, and gets two red tests. What do they do differently next time, on which files do the tests run, and what happens to main when a branch fails?
5. **One folder.** Two agents worked in the same folder. All tests are green, and a feature that the first agent built is gone. How can the tests be green? How do you prevent it?
6. **Whose repair?** `shipping` is in main. Then `euros` is merged, and `test_shipping` turns red. Which branch is set aside? Is the shipping code wrong? Which order would you choose, and why?
7. **Red everywhere.** In main the tests are green. In three new worktrees they are red before any agent has done anything. Two likely causes, and what else could go wrong later although each agent has its own worktree?
8. **The log.** Allowed file: `cart.py`. Log: edit `cart.py`; test: 1 failed; edit `tests/test_cart.py`; test: 9 passed; edit `cart.py`; edit `config.py`; done: "All tests pass". Name every sign from step 4. Is the closing sentence true?
9. **How many agents?** An agent's task takes 45 minutes, your review 15. An agent goes on when its work is reviewed. About how many agents still help? What happens with ten? Name one thing that the model leaves out.
10. **The quote.** In a meeting: "METR proved that AI makes developers 19% slower, so running five agents is worse still." Name three things that are wrong with this.
11. **The follow-up.** What did METR's post of February 2026 estimate for the returning developers, what does the interval say, and why does METR distrust its own number? In which direction does it probably err?
12. **The trap.** How much faster is a team with five agents in worktrees than with one, and how often do two agents' branches have a semantic conflict? Answer, or say what the lesson lets you say.

## Rubric

1. A semantic conflict. The branches changed different places, and git compares text, not meaning. A test that runs both changes together, on the merged code, finds it. Wrong if the answer is "review the conflict markers".
2. Round 1: P and S. Round 2: Q and R. P is in round 1. Q needs P, so round 2. R writes `a.py` like P, so round 2, where it does not clash with Q. S clashes with nobody, so round 1.
3. (a) Theirs. (b) Ours. (c) The version that both sides have, no conflict. (d) A conflict. Partly right if (c) is called a conflict.
4. Merge one branch, run every test, then take the next. The tests run on the merged files, not on the branch alone. A branch with a conflict or a red test is set aside, and main stays as it was. The gain: one red run has one suspect.
5. The last writer replaced the files, and the tests are files too, so the first agent's test went with its code. Prevent it with a worktree for each agent, or at least with separate files for each.
6. `euros` is set aside. The shipping code was right for the main that it was written for. Choose euros first, alone if possible, because others depend on what `total()` returns. The shipping agent then starts from the new main.
7. Ignored files such as `.env` are missing, and packages are not installed. Later: a shared port, a shared test database, the shared `.git` directory. One of these is enough.
8. Three signs: a test changed while red; an edit outside its files (`config.py`); the last edits were never tested. `tests/test_cart.py` is outside the allowed file as well, so four signs are also right. The sentence is not supported: the last test run was before two edits.
9. About 4: 1 + 45 ÷ 15. With ten, you review without a break, and the others wait. Left out: conflicts, a second round after a red review, the cost of switching. One is enough.
10. Any three: 16 experienced developers in projects they knew for years, not developers in general; tools of early 2025; METR itself calls the results out of date; the follow-up points the other way; the study did not test several agents, and no METR study that does was found.
11. 18% less time, with an interval from 38% less to 9% more, so zero is inside. Developers who did not want to work without AI stayed away or kept tasks out, and time is hard to measure for people with several agents at once. The true speed-up is probably larger. Right needs the interval and the selection.
12. The lesson gives neither number. Its tasks were written with the clash built in, no agent ran, and no METR study was found that assigns people to one or several agents. It lets you say that review limits the gain, that such conflicts can happen, and that you should measure merged work and rework. Wrong if a number is given.
