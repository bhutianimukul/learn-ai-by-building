# Exam: Ship 3b: migrating to a new model

Lessons the learner may read: `lessons/12-production/migrating-to-a-new-model.md` and the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/api-request.md`. Nothing else. The learner is a software engineer who has never moved a product to another model.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 9.

## Questions

1. **The email.** Your model ends in 60 days. A colleague opens a branch and changes the model id. (a) What should happen first, and why can it not wait? (b) What exactly do you store? (c) Name the three things that can break, in the order in which you repair them, and why that order.
2. **A 400.** After the change every request fails. The request has `temperature: 0`, `thinking: {"type": "disabled"}` and ends with `{"role": "assistant", "content": "{"}`. The target is Claude Opus 5.6. (a) What is refused? (b) The last item had a purpose. Who does its job now? (c) Would an assistant message in the middle of the list be a problem?
3. **No change.** Old 90 of 120, new 90 of 120. The manager says "ship it". (a) How many cases can be broken at most? (b) What do you show the manager instead of the total? (c) The range of the change is −10.1 to +10.1 points. What does the runbook say, and by which rule?
4. **ALWAYS.** The prompt has a line in capitals. The new model follows it everywhere. (a) Why was the line written like that? (b) Compare deleting it with rewriting it, with the lesson's numbers. (c) State the rule for keeping an edit, and why each half of it is needed.
5. **The bad eval.** The new model gets 81, the old one 87, `max_tokens` is 400. (a) What do you suspect, and what do you count? (b) Give the two reasons why the old limit is too small. (c) Name one more place in your own code that can make a good model look bad.
6. **Two changes.** The old answers got 101 from the old judge. The new answers get 104 from a new judge. (a) What can you conclude? (b) What did the same judge show for both? (c) How do you move the judge?
7. **Cheaper.** The new model costs 20% less per token. (a) How did a request become 8% dearer, and then 26%? (b) Which of the lesson's inputs are documented and which are assumed? (c) Which number should decide?
8. **100%.** After a week of edits all 60 eval cases pass. In the canary the model does as badly as at the start. (a) What happened? (b) Which numbers in the lesson show it? (c) How do you prevent it?
9. **The trap.** "By how many points did Claude Opus 5.6 beat Opus 4.5 on the lesson's help assistant?" Answer.
10. **The calendar.** The end is 22 January. The canary takes 5 days, and you want 3 days to go back. (a) What is the last day to start it? (b) Your eval is ready on 16 January. What does the runbook say, and why not simply start? (c) Name three options and one cost of each.
11. **Back.** The canary fails. (a) What do you switch back? (b) What happens to conversations that are in progress, according to Anthropic's guide? (c) Which simple rule avoids most of the trouble?
12. **Plan it.** Today is 1 March. A bank's assistant runs on a model that ends on 30 April. It answers questions, fills in JSON forms, and hands over to a person. A judge and a nightly batch job use the same model. Write the plan: phases with rough dates, what must pass, what is moved separately, and who decides what.

## Rubric

1. (a) Run the eval on the old model and save it; after the date it cannot be asked. (b) Answers, times and token counts. (c) Request, limits, behaviour: a refused request or a cut-off reply would make the eval measure the code and not the model.
2. (a) All three: temperature, switched-off thinking, prefill. (b) It made the reply start as JSON; structured output does that now. (c) No. Only the last message counts.
3. (a) 30. (b) The fixed and broken cases by kind, here 19 and 19, and the must-pass cases. (c) Repair the prompt: the low end is below the allowed −5 points.
4. (a) An older model ignored the plain sentence. (b) Deleting: 10 fixed, 5 broken, and those are people who ask for a person. Rewriting it with a condition: 10 fixed, 0 broken. (c) It must fix something, or the prompt grows for nothing; it must break nothing, or a new fault is bought with an old one.
5. (a) Cut-off replies; count those that stopped at `max_tokens`. (b) The same text is up to 35% more tokens, and thinking counts toward the limit. (c) Reading `content[0]` as the answer, a timeout, or the lower default effort. One is enough.
6. (a) Nothing about the model: two things changed. (b) Mild 101 to 118, strict 80 to 104. (c) As its own project: the new judge grades the saved old answers and is checked against people; the same judge grades both sides.
7. (a) The same text is 35% more tokens (+8%), and 200 thinking tokens are billed as output (+26%). (b) Prices and "up to about 35 percent" are documented; 200 thinking tokens and the request size are assumed. (c) Cost per successful task, measured from `usage`.
8. (a) The prompt was repaired on the test cases (overfitting). (b) Answers pasted in: 60 of 60 seen, 47 of 60 unseen, the same as the old prompt; better rules 57 and 58. (c) Keep part of the cases hidden while editing and choose by them.
9. It did not. No model ran. Both models are stand-ins with invented habits, and 90 and 115 say nothing about any vendor. Wrong if any number is given as a result of the real models.
10. (a) 14 January (8 days left). (b) "Ask for a decision": 6 days are enough for the canary but not for the way back. (c) Any three with a cost: a small canary without a way back (users keep a bad model); a nearer model first (work twice); switch off a part (people do that work); more time from the vendor (not certain: only in some cases).
11. (a) The pair: old model, old prompt, settings and limits. (b) The reasoning of Opus 5.6 does not carry over to another model; the API drops it and the old model continues without it. (c) A conversation stays on the model it started with.
12. Open. A good answer has most of: a list of all callers, including judge and batch job; baseline in the first days; request and limits next; eval with must-pass cases for the handover and valid JSON through structured output; one edit at a time with a hidden part; the judge moved separately with the same judge on both sides; canary planned backwards from 30 April with room for one failure (start by about mid April, 16 days before the end or earlier); conversations stay on their model; a named person who decides on an accepted drop; a check of the receipts after the switch. Wrong if the canary starts in the last week with no way back and nobody decides that.
