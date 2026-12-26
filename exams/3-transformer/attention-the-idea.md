# Exam: Attention, every token looks at the others

Lessons the learner may read: `lessons/3-transformer/attention-the-idea.md`, and the catch-up cards `content/catchups/softmax.md`, `content/catchups/numpy-matmul.md`, `content/catchups/embedding.md` and `content/catchups/next-token-prediction.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 3, 4 and 9.

## Questions

1. **By hand.** Three words have the vectors `[4, 0]`, `[0, 2]` and `[2, 4]`. Each collects the plain average of the words so far. Give the three results.
2. **The table.** (a) Write the table of shares for question 1. (b) Which product replaces the loop, and what are the shapes? (c) What would go wrong with 1/3 in every cell?
3. **Hiding.** A pull request replaces `-inf` by `0` in the scores "to avoid infinities in the logs". (a) What happens to the first word of a four-word text if all scores are 0? (b) Will an error be raised? (c) What will the training loss look like, and what will the model be like when it writes?
4. **A test.** You get a compiled model without source code. You can give it any tokens and read its output at every position. How do you check that no position sees later tokens? Say what you change, what you compare, and what a leak looks like.
5. **Shares.** The scores of a row are 0, 0, 3, 1. (a) Compute the shares. (b) What are they after you add 100 to each score? Why?
6. **Long text.** One word has the score 3 and all others 0. (a) About which share does it get in a text of 4 words and in one of 1,000? (b) Roughly which score does it need for half of the share among 1,000 words? (c) And what does ten times more text cost in points?
7. **The faster loop.** A teammate computes the plain averages with a running total: 1,000 additions of rows instead of 500,500. (a) Is that correct? (b) Why can attention with learned scores not do the same?
8. **Reading code.** Explain the lines 2 to 4 of this code. Which line holds scores after it ran, and which holds shares?
   ```python
   att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))
   att = att.masked_fill(self.bias[:,:,:T,:T] == 0, float('-inf'))
   att = F.softmax(att, dim=-1)
   y = att @ v
   ```
9. **The trap.** "In GPT-2, which earlier word does `slept` look at most in 'the tired cat slept', and with which share?" Answer.
10. **Order.** The sentence becomes `tired the cat slept`. (a) What does `slept` collect with equal shares, compared with before? (b) What does that tell you about this frame?
11. **Two uses.** You build a model that sorts emails into folders. It reads the whole email and writes nothing. Must it hide the future? And why must a GPT do it in training, when all the text is there anyway?
12. **Follow one word.** Follow `cat` (`[2, 1, 0]`) through the lesson's Step 4: its scores with 0, 4, 0, 0, what is hidden, its shares, what it collects, what it has lost, and how a model repairs that.

## Rubric

1. `[4, 0]`, `[2, 1]`, `[2, 2]`.
2. (a) [1, 0, 0], [1/2, 1/2, 0], [1/3, 1/3, 1/3]. (b) shares @ vectors: (3, 3) @ (3, 2) gives (3, 2). (c) Every word would get the average of all three, so the first two would see the future.
3. (a) It gives 75% to the three later words, since exp(0) = 1. (b) No. Rows still add up to 1. (c) Very low, since the model can see the next word. When it writes there is no next word, and it fails.
4. Change the last token (or any token j) and run again. Outputs at earlier positions must stay the same, within a small tolerance. A leak: an earlier output moves.
5. (a) exp gives 1, 1, 20.09, 2.72, total 24.80: 0.04, 0.04, 0.81, 0.11. (b) The same. Only differences between scores count.
6. (a) 87% and 2%. (b) log(999), about 6.9 (7 is fine). (c) About 2.3 points.
7. (a) Yes, for equal shares. (b) Each word has its own shares, so the mix of one word cannot be reused for the next.
8. Line 2 puts −∞ where a later token would be seen. Line 3 turns each row into shares that add up to 1. Line 4 multiplies shares with the vectors. After lines 1 and 2 `att` holds scores, after line 3 shares.
9. The lesson cannot say. Its numbers are invented and no model ran. Also, a real model has several such tables in each layer. Wrong if the answer gives 0.81 as GPT-2's number.
10. (a) The same, `[0.5, 0.5, 0.5]`. (b) A sum does not know the order of its parts. Order must be put into the vectors.
11. No, a model that only reads may let every word see everything. A GPT is trained to predict the next token at every position. If a position could see that token, it would copy it and learn nothing useful.
12. Scores 0, 4, 0, −∞ after hiding `slept`. exp: 1, 54.6, 1, 0. Shares 0.018, 0.965, 0.018, 0. It collects about `[0.04, 0.02, 1.93]`: "described". It lost most of its own vector. The model adds the result to the word's own vector: about `[2.04, 1.02, 1.93]`.
