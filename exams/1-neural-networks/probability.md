# Exam: Probability

Lessons the learner may read: `lessons/1-neural-networks/probability.md` and the catch-up cards `content/catchups/next-token-prediction.md`, `content/catchups/count-table-language-model.md` and `content/catchups/expected-value.md`. Nothing else. The learner is a software engineer who has forgotten school maths and knows nothing about what is inside a model.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 10.

## Questions

1. **New counts.** A log of 40 phrases: `my` is followed by `car` 12 times, `cat` 6 times and `code` 2 times; `your` is followed by `car` 5 times, `cat` 5 times and `code` 10 times. (a) Give the distribution of the next word after `my`. (b) What two properties should you assert about it?
2. **Direction.** With the same log: (a) What is `P(car | my)`? (b) What is `P(my | car)`? (c) What is `P(my, car)`? For each, say which total you divided by and why.
3. **Walk the line.** A distribution is `red` 0.2, `green` 0.5, `blue` 0.3. Which word does the lesson's `pick` return for r = 0.1, r = 0.2, r = 0.69 and r = 0.95? Explain r = 0.2 with the comparison used in the code.
4. **A banned word.** A product must never output `blue`. A colleague deletes it from the list in question 3 and leaves the rest. (a) What share of draws now returns no word? (b) They add "if nothing was picked, return the last word". What is `green`'s share now, and what should it be? (c) What is the fix?
5. **Healthy looking list.** A next-word list for `the` adds up to 1.836 before a line of code normalises it. What does the lesson say this sum means, which mistake produced it there, and why is normalising the wrong response?
6. **A rating.** A model is asked to rate a reply from 1 to 5 and gives the ratings probabilities 0.1, 0.1, 0.2, 0.3, 0.3. (a) What is the expected rating? (b) What does that number promise about one single draw? (c) Which published method does the lesson name that scores this way?
7. **Read the symbols.** Translate each into the lesson's kind of code or plain words: `P(dog | a)`, `E[v]`, `Σ p = 1`, `x ~ P`.
8. **Two words.** `P(the)` = 0.6 and `P(cat)` = 0.4 in the lesson's phrases. A teammate computes the probability of the phrase `the cat` as 0.24. Is that right? Give the correct number, show the rule that produces it, and say what assumption the teammate made.
9. **Several spellings.** A yes/no classifier's next-token probabilities are `Yes` 0.35, `yes` 0.2, ` yes` 0.1, `No` 0.3, and 0.05 spread over tokens that mean neither yes nor no. Your code reads only `Yes` and reports 35%. What does the lesson say to do, and what do you report?
10. **The alarm.** A filter catches 80% of fraud and flags 2% of honest orders. 0.5% of orders are fraud. (a) Of 100,000 orders, how many fraud orders and how many honest orders are flagged? (b) How likely is a flagged order to be fraud? (c) A manager says "the filter is 80% accurate, so 80% of the flags are fraud". What went wrong in that sentence?
11. **What it does not say.** (a) Your logs show that users who opened the help page cancel more often. Does the lesson let you conclude that removing the page would keep them? (b) A model gives its answer a probability of 0.9. Does the lesson let you tell a customer that nine in ten such answers are true? (c) Is there anything in the lesson that tells you what the model TinyStories gives ` girl` when the prompt says `big` in place of `little`?
12. **Cumulative trace.** A user types the start of a sentence into an assistant. Using only this lesson and its cards, trace one step of generation from the text to the next word, naming what is known, what is computed, what must be true of it, and how one word is chosen. Then say how the probability of the whole text would be found, and what stops a count table from doing this job.

## Rubric

1. (a) 12 ÷ 20 = 0.6, 6 ÷ 20 = 0.3, 2 ÷ 20 = 0.1. (b) No number below 0, and they add up to 1. Wrong if divided by 40.
2. (a) 12 ÷ 20 = 0.6: only phrases with `my`. (b) 12 ÷ 17 = about 0.71: only phrases with `car`, 12 + 5 = 17. (c) 12 ÷ 40 = 0.3: all phrases, since nothing is known. Must have all three totals right.
3. `red`, `green`, `green`, `blue`. The running totals are 0.2, 0.7, 1.0. r = 0.2 is not below 0.2 (`r < running`), so it goes on to `green`.
4. (a) 0.3, because the list adds up to 0.7. (b) 0.5 + 0.3 = 0.8. It should be 0.5 ÷ 0.7 = about 0.714. (c) Normalise the list again after the cut. A good answer adds: assert the sum after every edit.
5. A list that does not add up to 1 is not one distribution. The numbers were `P(the | word)`, one from each of three distributions: the condition was swapped. Normalising makes it look right and hides the bug (in the lesson `door` then led with 0.436 instead of `cat`). Assert the sum first.
6. (a) 0.1 + 0.2 + 0.6 + 1.2 + 1.5 = 3.6. (b) Nothing: no single rating is 3.6. It is the average over many draws. (c) G-Eval.
7. The probability of `dog` given that the first word is `a`: `next_given(PAIRS, "a")[1]`, 0.625. The expected value: `expected(probs, values)`. The probabilities add up to 1: `sum(probs) == 1`, within rounding. x is drawn from P: `pick(words, probs, rng.random())`.
8. Not right. 0.6 × 0.5 = 0.3, by the product rule `P(the, cat) = P(the) × P(cat | the)`, or 6 of 20. The teammate assumed that the two words are independent: that the first tells nothing about the second.
9. Add up all the outcomes that mean yes (marginalise): 0.35 + 0.2 + 0.1 = 0.65. Report 65%.
10. (a) 500 fraud orders, 400 flagged. 99,500 honest orders, 1,990 flagged. (b) 400 ÷ 2,390 = about 0.167, one in six. (c) 80% is `P(flag | fraud)`. The manager reads it as `P(fraud | flag)`, and leaves out the base rate. (b) and (c) are required.
11. (a) No. "Given" means "among the cases where", not "because of". (b) No. It is a statement about what text comes next. Whether it matches the share that is right (calibration) has to be measured on your own data. (c) No. The lesson says it has not recorded that. The reader can run the box. An invented number is wrong.
12. Known: all the tokens so far, which stand after the bar. Computed: a distribution over every token in the vocabulary, `P(next token | tokens so far)`. It must have nothing below 0 and add up to 1, also after any cut, so normalise. Chosen: draw r between 0 and 1 and walk along the running total until r is below it. Then add the token and repeat. Whole text: the product of each token's probability given everything before it (the chain rule). A count table has no row for a context it never saw (0 ÷ 0), and it cannot store a row for every long context, so a real model computes the row.
