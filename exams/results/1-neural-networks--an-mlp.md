# Exam result: A multi-layer perceptron

Run on 2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

- Question 1 (by hand): right. Flagged: the output neuron's bias and bend were not stated outright.
- Question 2 (why it works): right.
- Question 3 (count): right.
- Question 4 (blame): right.
- Question 5 (the line): right.
- Question 6 (tidy start): right. Flagged: the fixed seed had to be inferred from the code.
- Question 7 (one failed run): right.
- Question 8 (100 of 100): right.
- Question 9 (the block): right.
- Question 10 (where the numbers are): right.
- Question 11 (shuffled tokens): right.
- Question 12 (cannot be answered): right. It gave no number and said what it would do.

## Changed

- Predict now says the third neuron has no bias and sets nothing to 0.
- Experiment 2 now says how to get repeatable runs: random starts with a fixed seed.

Outside claims checked against their sources, all confirmed: the feed-forward formula, quote and sizes; the two textbook quotes; the "two-thirds" sentence; SmolLM2's block and layer count; micrograd's demo and layer naming. The NumPy cell was not run here.
