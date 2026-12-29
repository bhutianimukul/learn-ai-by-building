# Exam: Sampling in depth

Lessons the learner may read: `lessons/7-inference/sampling-in-depth.md`, the lesson it builds on, `lessons/0-start/sampling.md`, and the catch-up cards `content/catchups/temperature.md`, `content/catchups/softmax.md` and `content/catchups/top-p.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **By hand.** Three words were already written: `a` with the score 4, `b` with −2, `c` with 0. The repetition penalty is 1.25. Give the three new scores. What would `b` get if the code only divided, and what is wrong with that?
2. **By hand.** A word has the score 2.0 and was written three times. The frequency penalty is 0.3, the presence penalty 0.5. What is its new score? What would it be after one use?
3. **The loop returns.** In the lesson's word model a repetition penalty of 2 breaks the loop, and later the same loop is back. Explain why. Which penalty would not allow that, and what price did the lesson show for it?
4. **The order number.** A support assistant sometimes writes a wrong digit in an order number that stands in the prompt. The text is fine otherwise. Someone set `repetition_penalty: 1.2` last week. Explain the mechanism with the lesson's scores 3.0 and 2.6. Would it help to count only the answer's words? What do you change?
5. **Min-p on scores.** The best score is 1.5 and min-p is 0.1. Which of the scores 0.2, −0.7 and −1.0 survive? (log(0.1) is about −2.30.) Why is no softmax needed?
6. **Only under load.** A user sends the same prompt with `seed: 7` and gets the same answer every time in the test environment. In production the answer changes from time to time. Name the bug from Experiment 2 and one other cause that is not a bug in the sampler. How would you tell them apart?
7. **Nothing was sent.** You start Qwen2.5-7B-Instruct on vLLM with no extra options and send a request without any sampling settings. Which temperature and which repetition penalty run, and where do they come from? You then send `temperature: 0`. Is the repetition penalty now without effect?
8. **Review.** A gateway merges settings with `if value: result[name] = value`. Give one request that goes wrong, say what the user sees, and write the correct condition.
9. **Order.** A stack adds a logit bias of 1 to a word with the score 2 and applies a repetition penalty of 1.25. Give the result for both orders. Then name one difference in the order of stages between llama.cpp and Hugging Face Transformers.
10. **The unanswerable one.** How much does a frequency penalty of 0.3 lower the quality of answers of Qwen2.5-7B-Instruct?
11. **Dice without a box.** Explain how a server can give every request reproducible random picks without keeping a random generator for it. What are the inputs of each random number? What is added to the scores, and how is the word then chosen?
12. **Cumulative trace.** A vLLM server runs Qwen2.5-7B-Instruct with its normal defaults. A request sends a prompt, `temperature: 1`, `min_p: 0.05`, `frequency_penalty: 0.2`, `seed: 3`. Trace one new token: which settings run, in which order the stages act according to the lesson's table, which words count as repeats for which penalty, whose dice are used, and what has to be remembered for the next token.

## Rubric

1. `a` 4 ÷ 1.25 = 3.2. `b` −2 × 1.25 = −2.5. `c` stays 0. Dividing gives `b` −1.6, which is higher: the repeated word becomes more likely. All three values and the reason are needed.
2. 2.0 − 0.9 − 0.5 = 0.6. After one use 2.0 − 0.3 − 0.5 = 1.2.
3. The repetition penalty acts once per word. When every word has been used, all are punished in the same way, so the old winner wins again. The frequency penalty grows with each use. Its price: it also punishes the full stop and other good repeats, and the text became `the log is fine restarts up .`.
4. All digits are in the prompt, so they count as seen. 3.0 ÷ 1.2 = 2.5 is less than 2.6, the wrong digit's score. Counting only the answer helps for first uses but not for a repeated digit (`4417` became `4517`). Change: no penalty for this task (1.0), a profile per task. Naming only "lower it" is accepted if the lead is discussed (1.05 was fine in the example).
5. The bar is 1.5 − 2.30 = −0.80. 0.2 and −0.7 survive, −1.0 is cut. A probability m times as large is a score that is log(m) higher, because softmax only depends on the gaps.
6. One random generator shared by all requests: neighbours take rolls. The other cause: the scores themselves differ with batch, hardware or version. Test: greedy (temperature 0) under load uses no dice. If the text still changes, the scores differ. Comparing with own dice per request is also accepted.
7. Temperature 0.7 and repetition penalty 1.05, from the model folder's `generation_config.json`, which vLLM applies by default. No: a penalty changes scores before the pick, so it also acts on greedy picking.
8. Any request with a 0, for example `temperature: 0`. It is dropped, a lower layer's value runs (0.7 for Qwen), and the user sees varying answers with status 200. Correct: `value is not None` (and the name is known to the server).
9. Bias first (2 + 1) ÷ 1.25 = 2.4. Penalty first 1.6 + 1 = 2.6. llama.cpp applies the temperature last, Transformers before the cuts.
10. The lessons do not say. A right answer says so. It may add that no real model was run, that the penalty also hits good repeats, and that one should measure on one's own task. Any number is wrong.
11. Compute each random number from the seed, the position and the word (token). Turn it into Gumbel noise, −log(−log(u)), add it to the word's score, and take the highest. Each word wins with its softmax probability. Any machine that knows seed and position gets the same number.
12. Settings: temperature 1, min-p 0.05, frequency 0.2 and seed 3 from the request. Repetition penalty 1.05, top-k 20 and top-p 0.8 from the model folder. Presence stays neutral. Order in vLLM: (bias,) penalties, temperature, min-p, top-k and top-p, then the pick. Repetition looks at prompt and answer, frequency at the answer only. The dice are the request's own, from seed 3. To remember: the words written so far (or their counts) and the state of the dice, or only the position if the numbers are computed from seed and position. Missing the values from the model folder makes the answer wrong.
