# Exam: Patterns 2: parallel calls and voting

Lessons the learner may read: `lessons/10-agents/pattern-parallel-and-voting.md` and the catch-up card `content/catchups/temperature.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 9.

## Questions

1. **Two jobs.** A team wants to (a) translate one page into six languages and (b) be surer that a contract clause is risky. Name the form of parallelization for each, and say what your code does with the replies.
2. **The clock and the bill.** Four independent calls take 2, 6, 1 and 3 seconds. How long do you wait one after another and together? What changes on the bill?
3. **The proud team.** "Our three prompts get 60%, 65% and 80% right alone. The vote gets 74%. That beats the average, so we ship the vote." What do you tell them about their numbers, and what did the lesson measure?
4. **Count it.** Votes needed: 2. Give the result of the lesson's `vote` for (a) `docs, feat, docs`, (b) `fix, docs, feat`, (c) `fix, fix, docs, docs`. Who handles a `None`?
5. **Always green.** A colleague asks one prompt three times with greedy picking and accepts unanimous answers. No answer has ever been split. What is wrong, and what did the lesson's experiment give for 40 commits?
6. **Seven voters.** Why did the vote fall from 34 to 28 when four prompts were added? Give the rule for adding a voter.
7. **All wrong together.** With unrelated mistakes, all three voters would be wrong on about 0.2 of 40 commits. What was recorded, what is this called, and why can no counting rule help there?
8. **Stop early.** Two voters are asked first and a third only if they differ. Give the lesson's numbers for calls and for the longest wait. When would you not do this?
9. **The dial.** A scan looks for security holes with three prompts. A miss is very expensive and a false alarm costs ten minutes. How many votes should raise a flag? Support it with the lesson's numbers for `docs`.
10. **A guard.** An abuse check runs beside the answering call. Name the gain in time, the waste, and two rules that keep it safe.
11. **The trap.** How many percentage points would a vote of three samples from a current hosted model add on this commit task, and how would you find out?
12. **Cumulative trace.** 200 support tickets must be labelled each night by three prompts, with people for the doubtful ones. Trace the design, from what you check before the first night, through the calls, to what people have in the morning, and name three numbers you would log.

## Rubric

1. (a) Sectioning: different work, results put together. (b) Voting: the same work several times, results compared or counted. Right needs both names and both uses.
2. 12 s and 6 s. The bill does not change: all four calls are paid for.
3. The vote must be compared with the best voter, 80%, and it loses at about three times the calls. In the lesson 30, 33 and 36 of 40 alone gave 34, for 2.6 times the tokens, and none of 35 trios beat its best member on the 40 commits (one of 35 on the 24 others). Wrong if the answer accepts the average as the baseline. Good addition: the agreement may still be useful.
4. (a) `docs`. (b) `None`: a tie, and one vote is below two. (c) `None`: a tie although both have two. A person handles it.
5. Identical voters cannot disagree, so the agreement carries no information. The lesson: 40 unanimous, 36 right, 4 wrong accepted, 0 to a person, three times the cost. Fix: variation from sampling, other prompts or models. A good answer adds that sampling only shows what the model itself wavers on.
6. The four are weak (15, 16, 25, 26 of 40) and lean the same way, towards `feat`. Each vote counts the same, so four with one habit are a majority. Add a voter only if it is about as good as the others and wrong on different inputs, measured on labelled inputs.
7. 3 commits. Correlated (shared) errors. If no voter has the right label, no way of counting can produce it; two of them were called `feat` by all three.
8. 88 calls in place of 120 with the same winners; longest wait 5.7 s against 4.4 s (the seconds are a setting). Not when a person waits, and not when the split itself is the signal, because the third opinion is then missing.
9. One vote. For `docs`, one vote caught 10 of 10 with 1 false alarm; all three caught only 5 with none. Right needs "one" and the reason about the cost of a miss. Good addition: choose it on one labelled set and test on another.
10. The wait becomes the slower of the two in place of the sum (5 s to 4 s in the example). Waste: the answers of refused messages. Two of: show nothing before the check is done, the answering call may only read, cancel on refusal, a guard that times out has not approved.
11. The lesson does not say and cannot: its replies are one recorded greedy reply per prompt from a small model. It cites a gain on school maths with sampled solutions, which is another task. Right answer: measure on labelled commits. Wrong if a number is given as a prediction.
12. Right, in some form: one call per ticket and prompt, run together with a limit on open calls and a time limit for each; replies cleaned and tied to their ticket; `vote` with all three needed; unanimous accepted, splits and missing votes to a person; each voter and the vote scored on labelled tickets first, against the best single prompt. Three numbers such as the share of splits, share of late or missing votes, tokens, right among accepted on a sample. Good: add labelled splits to the test set.
