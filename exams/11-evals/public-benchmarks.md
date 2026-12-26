# Exam: Public benchmarks: what they measure

Lessons the learner may read: `lessons/11-evals/public-benchmarks.md`, the catch-up card `content/catchups/reading-a-benchmark-claim.md`, and the case card `anthropic-opus-flight-upgrade` in `content/wild.json`. Nothing else. The learner is a software engineer who has never opened a benchmark file.

Pass mark: 10 of 12 right, and none wrong on questions 4, 6 and 10.

## Questions

1. **Points to tasks.** A post says a model went from 74.0% to 75.2% on SWE-bench Verified. How many tasks is that? How sure can you be of one such score? What do you say about the gain?
2. **The chatty model.** Key: 42. Reply: "There are 42 apples left after giving 8 to each of 3 friends." What does the strict rule find, what does the flexible rule find, and what is the mark under each? Rewrite the reply so that both give a point.
3. **Four options or ten.** A model knows 60% of the answers and guesses the rest. What does it score with four options, and with ten? A colleague compares its MMLU score with another model's MMLU-Pro score. What do you say?
4. **All green.** An agent's patch passes all fail-to-pass and pass-to-pass tests of a task. Your manager says "so the bug is fixed". Correct the sentence, with the example of the lesson.
5. **One red.** A patch makes both failing tests pass and breaks one of 13 tests that used to pass. What does SWE-bench record, and why is that rule sensible?
6. **Same model, plus one point.** Your team updated the harness, and the score of the same model rose from 71.8% to 72.8% on 500 tasks. The team wants to announce it. What did the lesson find when it compared such a pair task by task, and what do you answer?
7. **Three hours alone.** A product manager reads "time horizon of 203 minutes" and plans to let an agent work alone for three hours at night. Give two corrections, with a number.
8. **Compute a horizon.** A fit gives a = 4 and b = -0.5, with x = log2(minutes). At what task length is the chance 50%? Is the length for 80% longer or shorter, and why?
9. **Whose average?** Version 2 leads on all 500 tasks, and version 1 leads when Django is left out. How is that possible, and what do you do if you write scientific Python?
10. **The trap.** What does Claude Opus 5.6 score on SWE-bench Verified with mini-SWE-agent 2.0.0? Give the number, or say exactly why you cannot.
11. **Marked as failed.** Claude Opus 4.5 failed a task of an airline benchmark although the customer was helped within the rules. What happened, and which of the four parts of a score was at fault?
12. **Choose a model.** You must pick a model that fixes bugs in your company's Java services. You have two days. Say what you use public benchmarks for, what you build, and any three facts about a public number that you check before you use it.

## Rubric

1. 1.2 points of 500 is 6 tasks. One score is good to about ±4 points. So the gain is within the noise, or needs a look at the tasks that changed and the same harness and effort. Right needs 6 and the ±4 (or "far below the noise").
2. Strict finds nothing (no ####), mark 0. Flexible takes the last number, 3, mark 0. A rewrite that ends in "#### 42" satisfies both, as 42 is then also the last number. Right needs "3" and a rewrite that works for both rules.
3. Four options: 0.6 + 0.4 / 4 = 70%. Ten: 0.6 + 0.4 / 10 = 64%. The two scores are from different tests with different chance levels, so they cannot be compared.
4. It means that the listed tests pass. In the lesson a patch that wrote a diagonal instead of copying the inner table passed all 13 rebuilt tests and gave a wrong table for a nested rotation. Right needs "the listed tests" and the example.
5. Not resolved, 0. No half points. A repair that breaks something else is not a repair that a project can use.
6. 61 of the 500 tasks changed: 33 newly solved and 28 lost. Each score is good to about ±4 points, and a coin splits 61 at least that unevenly about 6 times in 10. So no evidence of an improvement. Also welcome: the harness and the model's own variation cannot be separated from this data. Right needs changes in both directions and "no evidence".
7. Two of: it is the difficulty of a task in the time of a skilled person, not the working time of the model; it is the length for half of the tries, and for 80% it was 38 minutes; the 95% range was 113 to 406 minutes; it is measured on software tasks with a clear end; the timed people had little context. Right needs the first and one number.
8. x = -a / b = 8, so 2^8 = 256 minutes. 80% is shorter, because the chance falls as tasks get longer. (With a = 4 and b = -0.5: x = (1.386 - 4) / -0.5 = 5.23, about 37 minutes. Not required.)
9. Django is 231 of 500 tasks, 46%, and version 2 gained there (172 to 181), while it lost on the rest (69.5% to 68.0%). The average depends on the mix. Weigh the published results by project for your own work, and remember that these gaps are within the noise. Better still, use your own tasks.
10. It cannot be known from the lesson. The table lists Claude 4.5 Opus, not Opus 5.6, the newest entry there is from 26 February 2026, and scores cannot be carried over from another model. Any number is wrong.
11. The customer wanted to change a basic economy booking, and the benchmark expected a refusal. The model upgraded the cabin first, which the policy allows, and then changed the flights. The marking, or the goal behind it, was too narrow. Right needs the marking or key as the faulty part.
12. Public numbers make a shortlist of about three. Then a private set from the company's own closed bugs: go back to the commit before the fix, with fail-to-pass and pass-to-pass tests. Compare on success, cost and time. SWE-bench Verified is Python only, so it says little about Java. Facts to check, three of: benchmark version, harness, effort setting, number of tasks, who ran it, date, number of tries. Right needs the shortlist, the own set and three facts.
