# Exam: A multi-layer perceptron

Lessons the learner may read: `lessons/1-neural-networks/an-mlp.md` and the catch-up cards `content/catchups/neuron.md`, `content/catchups/weights.md` and `content/catchups/training-vs-inference.md`. Nothing else. The learner is a software engineer who is new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **By hand.** Use the network of Predict: both hidden neurons have the weights 1 and 1, the biases are 0 and −1, both use ReLU, and the output neuron has the weights 1 and −2. Give the two hidden answers and the output for all four on/off input pairs.
2. **Why it works.** In your table from question 1, where do the two "yes" cases land, and why does that let the last neuron succeed where a single neuron failed?
3. **Count.** How many numbers does a network with 2 inputs, 8 hidden neurons and 1 output have, with a bias for every neuron? How many losses over the data does one step of nudging need, and what does the backward pass need instead?
4. **Blame.** The slope for the output score is 0.2. Hidden neuron A has the output weight −3 and the score 1.5. Hidden neuron B has the output weight 4 and the score −0.7. With ReLU, what is the slope for each neuron's score, and why?
5. **The large model that is a line.** A colleague's network has 16 hidden neurons, trains without errors and gets 88 of 100 moon points, the same as a straight line. Name the most likely bug, explain why it has this effect, and give a test that finds it in seconds.
6. **Tidy start.** Someone sets every starting weight to 0.5 "for reproducible runs". What happens to the hidden neurons, why, what did the lesson measure on XOR, and what is the right way to get reproducible runs?
7. **One failed run.** A network with 2 hidden neurons fails on XOR after 1,000 steps. A colleague concludes: "two neurons cannot express XOR". Correct them with two facts from the lesson, and say what to try.
8. **100 of 100.** A report says: "The network gets 100% on two moons." What question do you ask, and what did the lesson find when it asked it?
9. **The transformer's block.** Write the formula of the feed-forward block, say what each part is in your own code's words, and name three differences from the network you trained.
10. **Where the numbers are.** Compute the numbers in a block that goes 512 → 2,048 → 512 with biases. Then: which share of SmolLM2-135M sits in such blocks, and how does the lesson get there?
11. **Shuffled tokens.** You reverse the order of the tokens before the feed-forward block and nothing else. What happens to its answers, and what does this say about how a token learns about its neighbours?
12. **The one the lesson cannot answer.** You will train a network on 50,000 rows of customer data with 40 columns. How many hidden neurons should it have? Answer, or say exactly why you cannot and what you would do.

## Rubric

1. (0,0): 0, 0 → 0. (0,1): 1, 0 → 1. (1,0): 1, 0 → 1. (1,1): 2, 1 → 0. All needed.
2. Both land on (1, 0). The no cases are at (0, 0) and (2, 1), so one straight line separates them. In the inputs the yes cases sit at opposite corners.
3. 8 × 3 + 9 = 33. Nudging needs 66 losses. The backward pass gets all slopes in one pass over the points.
4. A: 0.2 × −3 × 1 = −0.6. B: 0, because its score is below zero, ReLU gives 0, and a small change changes nothing.
5. The activation is missing between the layers. Sums of sums multiply out into one neuron with three numbers. Test: train on XOR, which a network without a bend cannot pass (or multiply the layers out and compare).
6. They stay equal: same inputs, same answer, same blame, same step. Measured: 1 different neuron among 8, and 3 of 4 right. Use random starts with a fixed seed. The seed is supported by the page ("from a fixed random seed").
7. The hand-made network has two hidden neurons and does XOR; and 6 of 40 random starts found a solution. So it can, but training often does not find it. Try other seeds, then more neurons (8: 37 of 40, 16: 40 of 40).
8. "On which points?" The 100 are training points. On 1,000 fresh ones the network got 99.3% and the straight line 88.1%. In general memorising is possible.
9. max(0, x·W1 + b1)·W2 + b2. A hidden layer with ReLU, then a layer without an activation. Differences, any three: a list comes out and not one number; no sigmoid; each token alone; no labels of its own, trained by the blame from the next-token loss; far larger; newer ones are gated.
10. 2,048 × 513 + 512 × 2,049 = 2,099,712. 59%: 30 blocks × 2,654,208 = 79,626,240 of 134,515,008.
11. The answers are reversed and otherwise the same: each token is worked on alone. What a token knows about its neighbours comes through attention.
12. The lesson gives no rule for it. It says width is a price and spare neurons ease the search, from one tiny task. One would start with a simple baseline, try a few widths and seeds, and compare on data kept apart. Any single number given as the answer is wrong.
