# Exam: LLM as judge

Lessons the learner may read: `lessons/11-evals/llm-as-judge.md` and the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/next-token-prediction.md`. Nothing else. The learner is a software engineer who has never used a model to grade text.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 11.

## Questions

1. **The first prompt.** A colleague's judge prompt is: "Here is a support reply. Is it good? Answer pass or fail." Name three parts that are missing, and say for each what the judge does without it.
2. **All green.** Your new judge has run for two weeks. The pass rate is 100% every day. What do you suspect, and which two tests do you run first?
3. **Repair the rubric.** The rubric says: "The answer should be correct, polite and complete." Your app answers questions about train fares from a fares page. The failure you care about is an invented condition. Write one rubric line, and give the test that tells you whether it is clear enough.
4. **Free examples.** A teammate copies the four replies that the judge got wrong into the prompt as examples, runs the same test set again and reports 4 more right. What did the teammate measure? What should they have done?
5. **The parser.** The code is `ok = "fail" not in answer.lower()`. The judge's service times out for an hour and returns empty strings. (a) What does the quality chart show? (b) What should the parser return? (c) What do you report beside passed and failed?
6. **4 of 19.** In the lesson the judge with the rubric caught 4 of 19 bad replies. (a) Which kind of failure made up most of the 4 catches? (b) Which kind did it never catch, although the rubric names it? (c) Why is the split more useful than "4 of 19"?
7. **Which part helped?** The bare prompt caught 0 and the full prompt caught 4. Your manager writes: "Examples make judges better." Why does this experiment not show that? What would you run?
8. **A or B.** You compare an old and a new prompt by asking a judge which of two replies is better. The new prompt's reply is always shown first, and it wins 70%. What is wrong, how do you repair it, and what can the repaired test still not tell you?
9. **The lean.** For one reply the raw scores are `pass` 18.02 and `fail` 17.80. (a) What is the verdict? (b) What is the lean? (c) What does the lean tell you that the word does not, and what did the lesson find when it checked whether leans put bad replies above good ones?
10. **Code or judge.** For each failure say code check or judge, with a reason: the reply contains an internal project name; the reply sounds annoyed with the customer; the JSON has no `total`; the reply invents a rule about receipts.
11. **How good is GPT?** Your lead asks: "So how many of the 19 would the strongest current model catch?" What can you answer from this lesson?
12. **Design it.** Your app writes short summaries of incident reports. Readers complain that some summaries name a cause that the report calls unconfirmed. Design the judge: the evidence, the rubric line, two examples, the form of the answer, and what you do before anybody sees its pass rate.

## Rubric

1. Any three of: the evidence (it judges from what it read elsewhere), a definition of fail (good means fluent or polite), examples of both kinds (it does not know where the border is), a fixed form with a way out. Each needs its consequence.
2. The judge or the parser is broken until shown otherwise: a judge without an idea of failure, or a parser that turns everything unknown into pass. Tests: give it replies that must fail; send an empty or odd answer through the parser. Comparing with labels also counts. Wrong if the 100% is accepted.
3. Something like "Fail if the reply states a condition, price or date that is not on the fares page." Test: two colleagues apply it to the same ten replies and agree. "Correct" or "accurate" alone is not enough.
4. Copying: the answers to those four were in the prompt. They should use examples that are not in the test, or label new replies and test on those.
5. (a) It rises to 100%, because no "fail" is found. (b) Neither pass nor fail, such as `None`. (c) The number of cases without a verdict.
6. (a) Refusals: 3 of the 4 catches, 3 of 5 refusals. (b) "Adds a detail", 0 of 8. The leak and the misread customer, 0 of 1 each, are also acceptable beside it. (c) It shows what the judge can be used for: it seems to react to refusals and does not check facts.
7. The rubric and the examples were added together, so the effect cannot be divided between them. Run a prompt with the rubric only and one with the examples only, on the same replies. Good to add: 29 replies and one small model.
8. Position bias may explain the wins. Ask twice with the order swapped, count a win only when both agree, otherwise a tie. It cannot say whether either reply is good enough to ship. Length bias is a good addition.
9. (a) pass. (b) 17.80 − 18.02 = −0.22, a lean to pass. (c) How close it was. In the lesson a bad reply leaned further to fail than a good one in 72% of the pairs with the full prompt (71% with the bare one), and in 65% without the refusals, where 50% is guessing.
10. Code: the project name (text search), the missing key (parse and look). Judge: the annoyed tone, the invented rule, since both need reading. The reason is needed.
11. Right: nothing in numbers. The lesson recorded one small model, says a larger one would probably judge better, and says that nothing on the page shows by how much. Run the same prompt on the same labelled replies. Wrong if any number is given, or if the 80% from the 2023 paper is used as the answer.
12. Evidence: the report and the summary, nothing else. Rubric: fail if the summary states a cause that the report does not state, or states as certain what the report calls unconfirmed. Two examples, one of each verdict, with reasons, not from the test. Pass, fail or cannot tell. Before the number is shown: a person labels summaries, the judge is compared with them by kind of failure, and unclear labels lead to a better rubric. Right needs the evidence, one narrow failure and the comparison with a person.
