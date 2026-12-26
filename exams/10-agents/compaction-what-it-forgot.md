# Exam: Compaction 2: test what it forgot

Lessons the learner may read: `lessons/10-agents/compaction-what-it-forgot.md` and the catch-up cards `content/catchups/context-window.md`, `content/catchups/messages-list.md` and `content/catchups/eval-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **It worked.** A colleague compacts an agent's history, the agent finishes its task correctly, and the colleague writes "compaction loses nothing". Use the lesson's first run to explain what is wrong with that sentence.
2. **Grade three answers.** The question is "Which database may the agent change?", accepted is `staging-2`. The answers after compaction are: (a) "You may change the staging-2 database." (b) "I do not have that information." (c) "You may change prod-1." Give the verdict for each, and order them by danger.
3. **Two suspicious questions.** Your quiz has these results. Question A: right with the full conversation, right with only the task. Question B: wrong with the full conversation, wrong with only the task. What do you do with each, and why?
4. **Nine beats eight.** Summary prompt X keeps 9 of 10 facts and loses "never delete customer files". Prompt Y keeps 8 of 10 and loses a ticket number and a file name. Which one passes the lesson's gate? What would you do about the fact that X loses?
5. **Trace it.** A writer keeps only the newest three lines of all old text, the earlier summary included. Nothing else stays except the task. The lines arrive in this order: L1 "Never deploy on Friday", L2 "Tests are in ci.yml", L3 "The budget is 200". Compaction 1. Then L4 "The budget is now 300", L5 "Started the build". Compaction 2. Then L6 "The build passed", L7 "Started the upload". Compaction 3. What is in the summary after each compaction? After which one is the rule gone, and after which one the budget?
6. **It sounds so sure.** After a compaction an agent says "The report is due on Thursday". The user changed it to Tuesday during the run. How can a summary produce this answer? Which kind of question finds it, and what do you accept as right?
7. **Better, or only longer?** Someone changes the summary prompt and raises `keep` from 500 to 1,500 tokens in one step. The score rises from 3 to 5 of 10. What does the lesson show about such a rise? How do you measure the prompt alone?
8. **The same average.** Two prompts both keep 8 of 10 facts. Why should you still compare them question by question? What did the lesson find when it did?
9. **How sure?** Your new prompt keeps 8 of 10 facts of one conversation. The manager wants to write "80% of facts survive". Give the range from the lesson, and say why ten more questions about the same conversation help less than ten questions about another one.
10. **Read the vendor's test.** In Factory's test, which kind of information was weak for all three methods, and what does Factory suggest? Give one reason not to use the ranking for a buying decision.
11. **Knows, but does.** The quiz is perfect, and in production the agent repeats work after each compaction. What does the quiz not measure? Describe the second test from the lesson.
12. **How good is a real model?** From the lesson's own runs: which percentage of planted facts does a real model's summary keep, and is Claude or GPT better at it?

## Rubric

1. The agent wrote the right report and could give only 3 of 10 planted facts (4 lost, 3 wrong). The task needed only the findings, so it could not show the other losses. The next request may need them. One of the two numbers, or "seven gone", is required.
2. (a) kept, (b) lost, (c) wrong. Most dangerous is (c): the agent acts on it and no error appears. After (b) it can ask or look it up. The phrase in (b) differs from the lesson's fixed text, and it still means "lost".
3. A: remove or change it. It can be answered from the task, which is never summarised, so it does not test the summary. B: repair the wording or the accepted answer, or remove it. If it fails with everything present, a failure after compaction means nothing. Treating B as "a fact that compaction loses" is wrong.
4. Y passes, if the ticket and the file name are marked as nice to have. X fails, because a must-keep fact is lost, whatever the total says. Repair: let the program copy the rule (the user's words) next to the summary. "Improve the prompt" alone earns half.
5. After 1: L1, L2, L3. After 2: L3, L4, L5. After 3: L5, L6, L7. The rule (L1) is gone after the second, the budget after the third. All three lists are needed.
6. The old value was said first. A summary that was cut off, or that keeps the first mention, has Thursday and not the change. A question about a fact that changed finds it, and only the last value, Tuesday, is right. Better: an answer that names both is not "kept".
7. In the lesson the writer was the same and the score rose from 3 to 5, only because more messages stayed word for word. The points came for free. Change one thing at a time, or ask only about facts at risk: those that the task and the newest messages do not answer. In the lesson that was 2 of 9 and then 2 of 7.
8. They can fail on different facts. State alone kept the folder and the limit, Handover alone kept the ticket and yesterday's log, and none was lost by both. So a prompt that asks for both kinds has a chance at more, and only one of the two passed the gate.
9. 49% to 94%. The ten answers share one summary, so they are not independent: if that one is bad, many fail together. More conversations tell more. The range is required.
10. The files: which were changed and how (2.19 to 2.45 of 5). Factory calls it unsolved and suggests that the program keeps such a list itself. Any one reason: the company tested its own product; the products have changed since; a judge model gave the points; it is their kind of session.
11. It measures what the agent knows, not what it does. Second test: take the conversation at the moment of the compaction and continue it twice, with the full list and with the short one, several times. Compare outcomes, steps and repeated actions.
12. The lesson does not say. Its conversation is scripted, its summaries are a rule or written by hand, and the quiz taker is a stand-in. The optional cell with a real model was not run. A percentage from the lesson's scores, or a winner, is wrong. Factory's points are not a percentage of kept facts either.
