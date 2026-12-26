# Exam: RNNs and LSTMs, and the problem attention solved

Lessons the learner may read: `lessons/2-language-models/rnns-and-lstms.md` and the catch-up cards `content/catchups/neuron.md`, `content/catchups/softmax.md` and `content/catchups/dot-product.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 6.

## Questions

1. **By hand.** An RNN with a state of one number: what the symbol adds is 0.5, the weight is 2, the bias is −0.1, the old state is 0.3. (a) What goes into tanh? (b) The new state is about 0.76. By what is the blame multiplied when it goes back through this step?
2. **Room or signal?** A colleague wants to raise the state from 8 to 800 numbers, because the RNN "has no room" to remember the first symbol over 8 steps. Answer with the memory test and the measured blame.
3. **One LSTM step.** Cell content 2, forget gate 0.9, input gate 0.5, new content −0.4, output gate 0.1. (a) The new cell content. (b) The new `h`, as a formula with numbers. (c) A blame of 1 on the new cell content: how much arrives at the old one on the straight path? (d) And after 3 such steps?
4. **Never learns.** A model on log lines must connect an event with one 60 lines earlier. Training uses windows of 25 steps, and the state is handed from window to window. Loss is fine, the connection is never learned. What is wrong, why does a lower learning rate not help, and what do you try?
5. **A choice of bias.** You start an LSTM for sequences of 100 steps. Compare forget biases of 0, 1 and 3 with the lesson's numbers. Which do you start with? What risk remains in the other direction, and what is done about it?
6. **Whose state?** A name service with an RNN sometimes starts names strangely, and only under load (many users at once). The same request twice in a row gives two different answers, even with sampling switched off. What is the likely bug, and which test finds it?
7. **Backwards.** Reversing the input took the RNN from 53% to 100%. (a) Why? (b) Who used this in practice, for what? (c) Why is it not a solution in general?
8. **Five runs.** A report says: "LSTM solves distance 8, the RNN does not." It is based on one run each. What do the lesson's five runs per setting show for 8 and 15 symbols, and what may you say?
9. **Names.** What rule did the RNN learn that a table with one letter of context cannot, and how was it measured? Give both numbers after one pass. Which mistake in preparing the answers would give a loss close to 0 and useless names?
10. **Why transformers?** Name the three problems of recurrence that attention addresses, with one piece of evidence from the lesson for each. What does it cost?
11. **Still a case.** Your team must score an endless sensor stream on a small device, with constant memory. Someone says "RNNs are dead". Reply, and name one modern family of recurrent models and what it is built for.
12. **The trap.** How many LSTM layers does GPT-4 use? Answer, or say precisely what the lesson lets you say.

## Rubric

1. (a) 0.5 + 2 × 0.3 − 0.1 = 1.0. (b) By the tanh slope and the weight: (1 − 0.76²) × 2 ≈ 0.42 × 2 ≈ 0.84.
2. It is one bit, and 8 numbers have room for it. The same RNN solves it with 3 in between, and with 15 if the sequence is reversed. What is missing is the signal: 0.068 of the blame is left after five steps and 0.0037 after ten, so training hardly learns to store the symbol. More numbers do not change the factor per step. An LSTM or shorter paths do.
3. (a) 0.9 × 2 + 0.5 × (−0.4) = 1.6. (b) 0.1 × tanh(1.6) (about 0.092). (c) 0.9. (d) 0.9³ = 0.729.
4. Blame stops at the window's edge, so events 60 lines apart never share a window: the slope does not exist, and any rate times nothing is nothing. Windows longer than the distance (or a shorter distance by design, such as filtering lines), then a cell or model that carries blame that far. The state is handed on, but nobody learns what to put into it.
5. Gates 0.5, 0.73 and 0.95: 1% left on the straight path after 7, 15 and 95 steps. Measured at 40 steps: 0.00000026, 0.007 and 6.8. Start with about 3 for 100 steps, and test. Risk: exploding (6.8 is above 1); clip the gradient.
6. The state is not reset between sequences, so one user's request starts from another's state. Send the same input twice, or before and after a different one, and require equal answers.
7. (a) The symbol that matters is now read last, so the blame travels one step. The information is the same. (b) Sutskever and others in 2014, for translation, because it introduced many short-term dependencies. (c) It moves the problem to the other end of the sequence.
8. At 8: RNN 2 of 5, LSTM 3 of 5 with forget bias 1 and 4 of 5 with 3. At 15: 1, 2 and 3 of 5. So the LSTM does better in this test, neither is reliable, and five runs are few. The report's sentence is too strong.
9. All vowels of a name are bright or all are dark. It was measured on 500 written names: 9% broke it after one pass, against 39% for the table; the held-out loss was 1.79 against 2.01. Mistake: the answers are not shifted by one, so the network predicts the letter it just read.
10. Long paths for the blame (0.0037 after ten steps; or the memory test). One fixed-size state as a bottleneck (Bahdanau: quality fell sharply with sentence length without attention, and not with it). Sequential training ("precludes parallelization"). Cost: work per new token and memory grow with the length.
11. A constant cost and a fixed state per event are exactly what a recurrent model offers, so it is a sound candidate; test it with the real distances. State space models such as Mamba: constant cost per token when reading a stream, and training that can run in parallel.
12. The lesson says nothing about GPT-4. It says that the 2017 transformer dropped the recurrence. Any number, or a confident "zero, it is documented", goes beyond the lesson; saying that it is probably a transformer is fine if marked as an inference.
