---
id: neuron
title: A neuron
lesson: 1-neural-networks/a-neuron~the-idea
check: A neuron has the weights 2 and 1 and the bias -4. What is its score for the inputs 1 and 1?
answer: -1|−1|minus 1
---
A neuron multiplies each input by its own weight, adds the products, and adds one number of its own, the bias. The total is its score. Then an activation function bends the score, for example by turning everything below zero into 0.

```python
score  = x[0]*w[0] + x[1]*w[1] + b
output = max(0, score)
```

With the weights 1 and 1 and the bias −1.5, the score for the inputs 1 and 1 is 0.5, and for every other on/off pair it is below zero. The weights and the bias are what training changes. One neuron splits its inputs with one straight line, so it cannot learn "exactly one of the two is on" (XOR).
