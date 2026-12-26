# Exam: Overfitting, and train/validation/test splits

Lessons the learner may read: `lessons/1-neural-networks/overfitting-and-splits.md` and the catch-up cards `content/catchups/neuron.md` and `content/catchups/training-vs-inference.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **Good news?** A teammate reports: "Our network is right on 100% of the training rows." You know that about 20% of the labels in this data are flipped at random. What must the network have done, and what is about the best score anybody can expect on new rows?
2. **Pick a checkpoint.** Validation losses after epochs 1 to 6 are 0.70, 0.61, 0.58, 0.60, 0.66, 0.74. Training losses fall the whole time. Which epoch's network do you keep, and what is the name of this practice? With `patience=2` in the lesson's loop, after which epoch does training stop?
3. **The saved network is no better.** Someone's early stopping prints "best epoch 5, loss 0.62", but the network it returns has a loss of 0.69. The code says `best = net`. Explain the bug and the fix.
4. **Three piles.** Say for each pile who learns from it and how often you look at it. Why is the validation pile not enough for the final number?
5. **Judge the claim.** "I tried 200 settings on 20 validation rows and the best one is right on 80%. We ship it." Use the lesson's experiment, with its numbers, to answer.
6. **Too good.** On data where 20% of labels are random, a model scores 85% on validation. What do you suspect before looking further, why, and what did the lesson find in its own case?
7. **Count.** How many numbers can training change in the lesson's network with 5 hidden neurons? Show the rule.
8. **Is it a difference?** Model A is right on 61 of 100 validation rows and model B on 68 of the same number. Using the lesson's rule for the size of the error, is B better? What does the size become with 10,000 rows?
9. **The trap.** What validation loss does the lesson's 16-neuron network reach if you add weight decay? Give the number, or say why you cannot.
10. **A language model.** (a) What did the GPT-3 paper say about the gap between training and validation performance, and what second cause of a gap does that show? (b) The InstructGPT authors saw overfitting after 1 epoch. What did they do, and why?
11. **Design a split.** You have 3 years of support tickets, with many tickets per customer. The model will handle next month's tickets. How do you split, and which numbers may you compute from all the rows before splitting?
12. **Cumulative trace.** Follow one flipped row through the lesson's process, once if it lands in the training pile and once if it lands in the validation pile. Say what it does to the network, to each loss and to your choice of epoch.

## Rubric

1. It memorised the flipped labels, which says nothing about new rows. The best on new rows is about 80%.
2. Epoch 3 (0.58). Early stopping. It stops after epoch 5: that is 2 epochs after the best with no new low.
3. `train_epoch` changes the network in place, and `best = net` is a second name for the same object, so later training changed it too. Use `copy.deepcopy(net)`.
4. Training: the network, every step. Validation: you (epoch, width, learning rate), every epoch and every experiment. Test: nobody, once. The validation score was picked for being the best, so it is flattering.
5. No. The best of 200 pure guessers got 80% on 20 rows and 51.3% on 1,000 test rows. Such a score can come from luck in choosing. Needs an untouched pile, more validation rows, or fewer experiments.
6. A leak: 80% is the ceiling on new rows, so 85% means related rows are in both piles. In the lesson 47 builds had copies in both piles. Splitting by build gave 61%.
7. `hidden × 14 + 1` = 71. Each hidden neuron has 12 weights, 1 bias and 1 output weight, plus 1 output bias.
8. The error is about 0.049, 5 points, for 100 rows, so 7 points is not solid evidence. With 10,000 rows it is about 0.5 points. "B is certainly better" is wrong.
9. The lesson does not measure it. It only names weight decay as a remedy and links to another lesson. Any number is wrong.
10. (a) The gap grows only minimally with model size and training time, which suggests a difference in difficulty rather than overfitting: the held-out rows may be harder. (b) They trained on, for 16 epochs, because more epochs helped human preference ratings, and chose the final model by another score on the validation set.
11. Hold out the newest period for validation and test, train on the months before. Keep a customer's tickets from being in both piles where that matters (full marks for naming the tension or choosing one with a reason). No number that is learned from the data: averages for scaling, filling values and column choices are computed on training rows only.
12. In training: the network can memorise it, which lowers the training loss and teaches something false, which later raises the validation loss. In validation: it teaches the network nothing. It adds loss that nobody can remove by learning the rule, more so when the network is sure. It shifts the measured validation loss, so with few rows it can move the chosen epoch a little.
