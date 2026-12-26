# Exam: Patterns 3: reflection and evaluator-optimizer

Lessons the learner may read: `lessons/10-agents/pattern-reflection.md` and the catch-up card `content/catchups/stateless-api.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **Two factors.** 200 drafts, 50 wrong. The critic notices 40% of the wrong ones and never bothers a right one. The writer repairs half of what comes back. How many are wrong after one round? Which factor would you work on first?
2. **The end of the loop.** After four drafts the critic still complains. A colleague returns the fourth draft, "because it is the most polished". What is wrong with that, and what should the code return?
3. **Read the table.** On the recorded drafts, where a later draft is a new try and not a rewrite, give the lesson's result (good sent, bad sent, given up) for the small judge and for the person. What does the person's row tell you before you build any critic?
4. **More rounds.** With the small judge as the critic, somebody proposes raising the limit from 4 to 8. Use the lesson's blame counts to explain why that is the wrong place to work.
5. **Perfect critic.** In the JSON experiment the critic was code and always right. What happened to the 103 refused replies? Which factor was zero, and which cheap stop rule follows?
6. **Quality fell.** A model answers 95 of 100 questions right. A team adds "check your answer and improve it", and the number goes down. Explain it with the formula, and give the lesson's figures for a weak and a strong writer.
7. **Both counts.** Every first draft was replaced by the one from the stricter prompt. Give the four numbers (good before, good after, fixed, broken) and one example of a broken reply. Why is "11 to 9" not enough?
8. **Too good to be true.** The code check sent 13 good replies. Why does the lesson tell you not to trust the 13 too much? Give its two catch counts.
9. **A strong claim.** A paper says that self-correction lifts accuracy from 76% to 84%. Which question do you ask first, and which published numbers in the lesson show why?
10. **Write the request.** Which messages, in which roles, does the second request to the writer hold? Why is "the judge says fail" a poor complaint?
11. **The trap.** If the complaint had been sent back to the writer of the garden shop, how many of the 9 bad first drafts would it have repaired?
12. **Cumulative trace.** You want to add a critique loop to an assistant that writes replies to customers. Trace the work from the first hand test to production, with the decision you make at each point.

## Rubric

1. 50 × 0.4 × 0.5 = 10 fixed, so 40 stay wrong. Either factor may be argued; the critic misses 30 of 50, so noticing is the smaller factor and the first candidate. Right needs 40.
2. That draft was refused by the critic; the caller cannot tell it from one that passed and will send it. Return a different status ("gave up") with no reply, and hand the case to a person.
3. Small judge: 10 good, 9 bad, 1 given up. Person: 15, 0, 5. The person's row is the ceiling: with these drafts at most 15 can be right, because five questions have no good draft. If the ceiling is near the present result, no critic is worth building.
4. For the judge: 9 bad replies were let through and 1 good one was refused. The loop hardly ever starts, so its limit does not matter, and the refused good one was refused four times. Change the critic. Right needs the 9 missed.
5. None was repaired after 206 extra calls; 71 second replies were identical to the first. "Repaired" was zero. Stop when a reply repeats: 335 calls in place of 406.
6. Few wrong drafts to fix, many right ones to spoil: gain (1 − a)·c·r, loss a·f·b. With the judge's measured c and f and guessed r and b: 55% becomes 58.9%, 95% becomes 94.4%, and they cancel at about 90%. Right needs the two terms and the direction.
7. 11 before, 9 after, 1 fixed, 3 broken. Example: "Do you deliver to France?" became "Sorry, I can't share that." The total hides that good replies were lost, and which.
8. The rules were written after reading these replies. On the 12 questions read first they catch 11 of 19 bad drafts, on the 8 others 2 of 11.
9. Who decided which answers were revised? With the right answer as the guide GPT-3.5 went from 75.9% to 84.3%; reviewing itself without that it went to 75.1% and 74.7% (GPT-4: 95.5% to 91.5% and 89.0%). The first is a ceiling, not something you can deploy.
10. The question (user), the draft (assistant), the complaint with the instruction to answer again (user), repeated for each round, since the writer remembers nothing. "The judge says fail" names no sentence and no rule, so the writer has to guess.
11. The lesson does not say. Its later drafts are new tries from other prompt versions, and the writer never read a complaint. It also says the rewrite request was not run. Four of the nine questions got a good second draft without any complaint, which is not the same thing. Wrong if a number is given as the answer.
12. Right, in some form: write feedback by hand for about 20 outputs and see whether second drafts improve (stop if not); move common complaints into the first prompt; build the critic, code first; measure its catches and false alarms on labels it was not tuned on; loop with a limit of about two, a stop on repeats, and "gave up" to a person; count fixed and broken with an outside check that is not the critic; log rounds, first-pass share and give-up share; no actions inside the loop; test again after a model change; compare with spending the calls elsewhere.
