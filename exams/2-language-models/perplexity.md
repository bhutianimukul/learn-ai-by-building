# Exam: Perplexity

Lessons the learner may read: `lessons/2-language-models/perplexity.md` and the catch-up cards `content/catchups/probability-distribution-basics.md` and `content/catchups/count-table-language-model.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 9.

## Questions

1. **By hand.** A model gives the three symbols of a text the probabilities 1/2, 1/4 and 1/8. (a) What is the perplexity? (b) A colleague says 4.67, the average of 2, 4 and 8. What went wrong?
2. **Say it in words.** Your manager reads "perplexity 5.92" and says: "So it is right about one time in six." Correct the sentence, and say what 1 and 20 would mean for the same data.
3. **From the log.** A training run on text with 20 symbols prints a loss of 1.972 on held-out text, and the first loss it printed was 2.996. Turn both into perplexity (the lesson has both pairs) and say whether the start was healthy.
4. **Two workers.** Worker A reports perplexity 2 on 300 tokens, worker B reports 8 on 100 tokens. (a) What is the merged perplexity? (b) What should the workers send next time?
5. **Too good.** A table graded on the names it had counted reached 4.18. The program that made the names has 4.80 on them. Why is that suspicious, what was the cause, and what do you do when a real model looks too good?
6. **Which one ships?** Two versions of a name writer have perplexity 8.00 and 11.99. Which wrote better names in the lesson, by what measure, and why does the better number go with the worse names?
7. **Two papers.** One reports 12, another 15, for "a language model on news text". List what you must know before you compare. Use the lesson's 6.45 and 32.17 to show why.
8. **Same model, 19.44 and 16.44.** Explain how GPT-2 Large can have both. Which finding about our names shows the same effect?
9. **The trap.** What perplexity does the newest Claude model have on English text? Answer, or explain what the lesson lets you say.
10. **Is it real?** The network beat the best table by a ratio of 1.090. (a) How did the lesson test whether other names could change the winner, and what came out? (b) Why were whole names drawn and not letters? (c) Which source of luck does this test not cover?
11. **The alarm.** After an update of the serving library your nightly perplexity on a fixed text drops from 14 to 9. Nobody touched the model. Give two likely causes from the lesson and a check for each.
12. **Cumulative trace.** Follow the grading of the network on the 200 held-out names from the first name to the number 5.92: what is collected, how many entries there are and why, which operations follow in which order, and where the number stands between knowing nothing and the limit. Say where a probability of 0 would hurt.

## Rubric

1. (a) The product is 1/64, its cube root 1/4, so perplexity 4. (b) Perplexity averages the logs (a geometric mean), not the values 1/p.
2. On average it is as unsure as somebody who chooses between about 6 equally likely symbols. It says nothing about being right one time in six. 1: certain and right every time. 20: it knows nothing, because there are 20 symbols.
3. 7.18 and 20. The start is healthy: 20 is the vocabulary size, a model that spreads its bets evenly.
4. (a) (300 × log 2 + 100 × log 8) / 400 = 1.5 × log 2, so 2^1.5 = 2.83. (b) The sum of surprises and the count, and `exp` only once at the end. Wrong: 5 or 3.5.
5. Nobody can predict random choices better, on average, than the program that makes them. The table had counted those very names, many rows held one or two names, and nothing was smoothed. On held-out names it has 8.00. For a real model: search for the test text in the training data.
6. The one with 11.99: 0.6% of its names broke the vowel rule, against 36.9%. Smoothing insures against tiny probabilities, which improves the number, and the same smoothing gives every wrong letter a small chance that is drawn when it writes. Perplexity grades prediction of other people's text, not what the model writes.
7. The same test text, the same tokenizer, the same context for each token, end marks counted or not (and that the text was not in training). One table has 6.45 per letter and 32.17 per chunk of two letters, with the same total surprise. To compare across tokenizers, use bits per symbol of the plain text (2.69 here).
8. 19.44 comes from separate blocks of 1,024 tokens, 16.44 from overlapping blocks. In separate blocks the first tokens have little or no context. Our names: the first letter has perplexity 16.7, later ones 4 to 7, and short names score worse (7.23 against 6.10).
9. Right: the lesson does not say. It could not be compared with the lesson's numbers anyway (other text, other tokens), and perplexity is not the way to choose a chat model. Wrong if a number is given.
10. (a) A bootstrap: 200 names drawn from the 200 with repeats, 1,000 times, the ratio computed each time. 95% lay between 1.055 and 1.128, all above 1. (b) The letters of one name belong together. (c) The random start of the network.
11. Any two with a check: padding is now counted (count the symbols graded); the averaging changed, over batches and not tokens (compare total surprise and count); the context per token or the tokenizer changed (compare the settings); end marks are treated differently. A leak is less likely, since the model did not change: accept it only with that remark.
12. For each name, for each letter and the end, take the probability the network gave to the symbol that came: 1,402 entries for 200 names, end marks included. Take −log of each, add, divide by 1,402 (1.778), then `exp`: 5.92. Knowing nothing is 20, the best table 6.45, the limit 4.86, so about a third of the way from the best table to the limit. A single 0 makes the total infinite. Right needs one list over all names, not an average for each name (that gave 6.92 for the table).
