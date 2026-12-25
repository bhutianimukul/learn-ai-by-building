---
id: reading-a-benchmark-claim
title: Reading a benchmark claim
lesson: 0-start/follow-an-ai-conversation~six-questions-for-any-claim
check: A model is "3 points better" on a benchmark of 200 pass-or-fail tasks. How many tasks is that?
answer: 6|six|6 tasks
---
A benchmark is a fixed set of test tasks with a way to mark them. A score such as "21.2" is often the percentage of tasks passed, but not always: some benchmarks give partial credit and some report a rating. Check how it is marked. On its own a score is not yet a fact you can use.

When each task is pass or fail, turn a gap into a count first: tasks × points ÷ 100. Two points on 500 tasks is 10 tasks. Three points on 66 tasks is about 2 tasks, which is a small gap. If the claim does not give the number of tasks, that is your first question.

Then ask the rest:

- **Which version?** One name can cover two tests. On one benchmark in December 2026, a model card showed a new model 2 points ahead of an older one. The tester's own page, on a newer version of the test, showed it almost 6 points behind.
- **Measured how?** At which effort setting, and in which harness (the program around the model that runs the test)?
- **By whom?** The vendor, or someone independent?
- **Against what?** Which other model, and was it run the same way? Scores from two different posts cannot be subtracted.
- **Is the benchmark still sound?** Tests have bugs and leak into training data. In February 2026 OpenAI stopped reporting SWE-bench Verified after finding flawed tests or descriptions in 59.4% of 138 hard problems it checked, and models that could reproduce the reference answers.
