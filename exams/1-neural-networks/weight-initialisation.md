# Exam: Weight initialisation

Lessons the learner may read: `lessons/1-neural-networks/weight-initialisation.md` and the catch-up cards `content/catchups/neuron.md` and `content/catchups/weights.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 10.

## Questions

1. **By hand.** Give the typical size of the numbers 3 and −4 as the lesson measures it. Why does the plain average not do the job?
2. **New width.** A tanh layer and a ReLU layer each have neurons with 100 inputs. Which starting size do you give the weights of each? Name the two rules.
3. **Predict.** Weights have size 0.5, each neuron has 16 inputs, and there is no activation function. By what factor does one layer change the size? What about 10 layers?
4. **It looks calm.** A 10-layer tanh network starts with weights of size 1. Every layer's scores have a size of about 7. A colleague says "stable, so it is fine". Answer with the lesson's numbers.
5. **Diagnose.** The loss of a deep ReLU network has been exactly the same for 1,000 steps, and equals the loss of a constant answer. What do you print, what do you expect to see, and what do you change?
6. **Small error.** Somebody uses Xavier with ReLU and says "it is only a factor of 1.4". When is that harmless, and when is it not? Use one measurement of the lesson and one of the paper.
7. **Zeros.** A teammate starts every weight at 0 "to be neutral". What happens? What happens with 0.1 everywhere? Where is a start at zero fine?
8. **First loss.** (a) You build a classifier with 27 classes, and the first loss is 25. What should it have been, what is wrong and what do you change? (b) What should it be for a model with 50,257 tokens?
9. **The default.** What size do PyTorch's `nn.Linear` weights have for 64 inputs, and what is left of a signal after 10 plain ReLU layers? Why do most networks survive this?
10. **The trap.** By how much does a good initialisation improve the final quality of GPT-2? Give the number, or say why you cannot and what the lesson does let you say.
11. **Adding.** A transformer has 12 blocks with 2 additions each, and each addition has size 1. How large is the signal at the end? What does nanoGPT do about it, and what is the size with that correction?
12. **Cumulative trace.** Take the lesson's network of 8 hidden ReLU layers that starts with weights of size 0.01. Follow one training step: the signal going forward, the loss, the blame going back, the update. Then say what changes at each of these four points with the Kaiming start.

## Rubric

1. √((9 + 16) / 2) = √12.5 ≈ 3.54. In a plain average the signs cancel (−0.5).
2. tanh: 1/√100 = 0.1, Xavier. ReLU: √(2/100) ≈ 0.141, Kaiming.
3. 0.5 × √16 = 2 per layer. 2^10 = 1,024.
4. tanh cuts everything to ±1, so nothing can explode. But 78% of the first layer's values are beyond ±0.97, where the slope is below 0.06. The layer is saturated and little blame gets through.
5. Print the typical size of the scores and of the slopes for each layer at the start. A steady fall towards 0 is the sign. Set the scale by the fan-in: √(2/n). Normalisation or residual connections also count. In the lesson the loss stayed at 0.426 with slopes of about 10⁻¹⁴ in the first layer.
6. Harmless in few layers. After 20 layers of the lesson's network 0.00075 of the size was left (rule: 0.001), or: 0.427 to 0.420 against 0.481 to 0.061 in training. Paper: with 22 layers both converged, with 30 layers Xavier completely stalled.
7. All 0: nothing moves, and the loss stays at 0.426. All 0.1: the 16 neurons stay identical and work as one (0.388 against 0.070 from a random start). Fine for biases, and for LoRA's B, because A is random.
8. (a) ln 27 = 3.30. The network is sure and wrong at the start: the last layer's weights are too large, so make them smaller. (b) About 10.82.
9. About 0.0722 (draws between ±0.125, divided by √3). About 0.0001 by the rule, 0.00009 measured. They have normalisation layers, or few layers.
10. The lesson gives no such number, and says that initialisation does not promise a better final model. It may cite the makemore notebook: validation loss 2.168 to about 2.10 on a small network. Any number for GPT-2 is wrong.
11. √(1 + 24) = 5. It makes the last weights of each addition smaller by 1/√(2 × layers) = 1/√24. The size is then about √2 = 1.4.
12. With 0.01: the signal shrinks at every layer until almost nothing is left, so the output is about 0. The loss is that of answering 0, 0.426. The blame shrinks on the way back through the same weights, so the slopes are about 10⁻¹⁴. The update changes nothing. With Kaiming: the size stays near 1, the first loss is 0.481, which is slightly higher, the first layer's slopes are not close to 0, every layer moves, and the loss reaches 0.061 after 60 steps.
