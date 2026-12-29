# Exam: Quantization

Lessons the learner may read: `lessons/7-inference/quantization.md` and the catch-up card `content/catchups/model-size-and-memory.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 5.

## Questions

1. **By hand.** A group holds the weights 0.6, −2.8, 1.0 and 0.1. Use 4-bit codes from −7 to 7 and one scale. Give (a) the scale, (b) the four codes, (c) the four weights that come back, (d) the largest error that is possible with this scale.
2. **How large?** A model has 20 billion weights. It is stored with 4-bit codes and one 16-bit scale for every 32 weights. How many bits is that per weight, and how many GB in all?
3. **The loud one.** Somebody quantizes a table to 4 bits with one scale. One weight is 50 times as large as the typical one. What happens to the others, and what would you change?
4. **Two chats.** Users complain about (a) a slow stream of tokens and (b) a long wait before the first token with prompts of 20,000 tokens. The team wants to go from 16 to 4.5 bits. Which complaint does that help, and why not the other?
5. **Marketing.** A vendor writes: "4-bit version, no quality loss." Which three things do you ask or do?
6. **Tests are green.** A conversion script passes all tests with 8 bits. At 4 bits the model is clearly worse than with another tool, at the same group size. The code says `int(w / scale)`. Explain, and name a check that finds it at 8 bits as well.
7. **Same function, other result.** Two models give exactly the same answers. After 4-bit quantization with one scale per table, one is fine and one is ruined. How is that possible?
8. **A cliff.** In the lesson's small GPT, what did 8, 4, 3 and 2 bits do to the loss (one scale per row)? What did 2 bits mean compared with guessing? Why should you be careful with the 8-bit row?
9. **One-sided.** The numbers after a ReLU lie between 0 and 3. Why are codes from −7 to 7 a waste, and what does a zero point change? Which value must be stored without error?
10. **Where to spend.** You may give two of 15 tables more bits. How do you find out which, and what did the lesson find? What does the `M` in `Q4_K_M` have to do with it?
11. **Trace.** Follow the weight 0.82 through the lesson: ruler, code, half of a byte, and back. Its group has the largest size 1.4, its code is the first of a pair, and the second code is −2.
12. **Beyond the lesson.** Will your company's own support model still give valid JSON at 4 bits?

## Rubric

1. (a) 2.8 / 7 = 0.4. (b) 0.6 / 0.4 = 1.5, so 1 or 2 (a tie, both accepted), −7, 1.0 / 0.4 = 2.5, so 2 or 3, and 0. (c) codes × 0.4, for example 0.8, −2.8, 1.2, 0. (d) 0.2.
2. 4 + 16/32 = 4.5 bits. 20 × 4.5 / 8 = 11.25 GB.
3. The largest weight sets the scale, so the marks are far apart. Most of the others become 0. Use one scale for each small group (or keep the few large ones in more bits).
4. (a). Writing waits for the weights to come from memory, and there are fewer bytes. Reading a long prompt is limited by the arithmetic, which stays the same. In llama.cpp's table writing went from 29 to 72 tokens a second and reading from 923 to 822.
5. How many bits per weight on average (which file type), measured on what and against which original, and an own evaluation on the own task.
6. `int()` cuts towards zero, so every weight gets smaller and the errors do not cancel. In the lesson the loss went from 1.662 to 1.746 at 4 bits, and the weights kept 85% of their size. A check: the worst error must be at most half a scale (or compare the converted weights with the originals).
7. The weights can be arranged differently: into one neuron times 16, out of it divided by 16. The function is the same, but one row is loud and makes the ruler coarse for the whole table.
8. 1.642 at 8 bits, as before. 1.649 at 4, 1.710 at 3, 3.147 at 2, worse than guessing evenly (3.00). The stored model had been rounded before, to 62 levels, so 8 bits had little left to destroy.
9. The negative codes are never used, so half of the marks are lost. With a zero point the codes run from 0 to 15 over the range that is really used, and the marks are about twice as close. Zero itself must be exact.
10. Round one table at a time to very few bits and measure how much the loss grows. The first and the last table (letters in, letters out), 480 of 4,080 weights. `M` stands for a mix in which some tables get more bits. In the 2023 version all mixes kept the output table at 6 bits.
11. Scale 1.4 / 7 = 0.2. 0.82 / 0.2 = 4.1, code 4. Plus 8 is 12 (hex c), in the lower half. The neighbour is −2 + 8 = 6 in the upper half: the byte is 6c. Back: 12 − 8 = 4, times 0.2 is 0.8. Error 0.02.
12. The lesson cannot say. Perplexity or somebody else's test does not answer it. Run your own evals on the quantized model and compare with the original.
