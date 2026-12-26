# Exam: The feed-forward block

Lessons the learner may read: `lessons/3-transformer/the-mlp-block.md`, the lesson before it, `lessons/3-transformer/residuals-and-layernorm.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/neuron.md` and `content/catchups/slope-by-nudging.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **Division of labour.** Explain to a colleague what attention does and what the feed-forward block does in one layer. Use a software comparison for the second.
2. **By hand.** A block has two ReLU neurons. Keys `[1, 1]` and `[0, -1]`, biases −2 and 0, values `[0, 5]` and `[1, 0]`. The word is `[2, 3]`. Give the hidden numbers, the change, and the word after the plus. No normalisation.
3. **Another word changes.** In a text of 50 tokens you replace token 50. Which outputs of the feed-forward block for token 10 change? Answer for the block alone, given token 10's vector.
4. **The missing activation.** A refactoring drops the activation between the two matrices. Training still runs. (a) What has the block become? (b) What is wasted? (c) Would your answer be the same for a gated block that loses its SiLU?
5. **Silent neurons.** On a large batch 20% of a layer's ReLU neurons answer 0 for every input. What does this mean for training, and why would GELU help?
6. **Sizing.** A model has d = 1,536 and should use SwiGLU with as many weights as a plain block with 4 × d neurons. How many hidden neurons, and how many weights without biases?
7. **The port.** You port GPT-2 to your own code. All outputs are right to about three digits and then differ. What is a likely cause in this block, and how large can its effect be for one score?
8. **Swapped matrices.** In Llama's `w2(silu(w1(x)) * w3(x))` somebody loads `w1` and `w3` the wrong way round. (a) Why does nothing complain? (b) How do you find it?
9. **Which is better?** A colleague says: "SwiGLU is better than ReLU, so use it in our small model for |x|-shaped data." Answer with the lesson's race and with the paper's table.
10. **Long texts.** You double the length of the input. How does the work of the feed-forward blocks change, and how does the work for attention's table of scores change?
11. **Key and value.** In this block, what do key and value mean, and how does this differ from the keys and values of attention? Name one difference in how the results are added up.
12. **Not in the lesson.** Which exact fact does hidden neuron 1,204 in layer 7 of SmolLM2-135M stand for?

## Rubric

1. Attention moves information between tokens, as a weighted sum. The feed-forward block works on each token alone, with the same weights, and can test combinations and write a new feature. A `map` over the tokens.
2. Scores: 2 + 3 − 2 = 3, and −3. Hidden: 3 and 0. Change: `[0, 15]`. After the plus: `[2, 18]`.
3. None. The block reads only token 10's vector.
4. (a) One matrix (plus a shift). (b) All the width: thousands of hidden neurons do the work of one d × d table. (c) No. Key score times gate score is still not linear: doubling the input gives four times the output. The paper calls it bilinear, and it did well (1.648).
5. They are dead for this data: their slope is 0, so they get no blame and do not come back by themselves. GELU keeps a small slope for negative scores (−0.083 at −1). Far below zero it is nearly flat too.
6. 2/3 × 4 × 1,536 = 4,096 neurons. 3 × 1,536 × 4,096 = 18,874,368 weights.
7. The exact GELU instead of the tanh approximation (or the reverse). At most about 0.00047 per score.
8. (a) Both have the same shape. (b) Compare one output with the original program on the same input. Shapes prove nothing.
9. It depends on the target. In the race with 28 weights ReLU won for |a| in every start, and the gate won for a × b. The paper's result (1.636 against 1.677) is for language models. Test on your own data.
10. Feed-forward: twice as much. The table of scores: four times as much.
11. Key: the weights that decide what switches a neuron on. Value: what it adds to the word. They are stored weights, the same for every text, one pair per neuron. In attention keys and values are computed from the words. Here the hidden numbers are not shares: they need not add up to 1 and may be 0 (or negative).
12. The lesson cannot say. It says that real neurons have no names and that many react to several unrelated things. One would have to look at texts that switch it on, as Geva and others did for their model.
