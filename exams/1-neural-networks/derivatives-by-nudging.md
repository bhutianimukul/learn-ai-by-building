# Exam: Derivatives by nudging numbers

Lessons the learner may read: `lessons/1-neural-networks/derivatives-by-nudging.md` and the catch-up card `content/catchups/weights.md`. Nothing else. The learner is a software engineer who has forgotten school maths. A calculator or Python is allowed.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 8.

## Questions

1. **Measure one.** `f(4.00)` is 20.00 and `f(4.01)` is 19.97. (a) What slope do you measure by nudging up? (b) What does its sign say? (c) What third value would you ask for to get a better estimate, and what formula would you use then?
2. **Which way?** A weight is 0.8. The slope of the loss for it is +5. (a) Up or down? (b) With a step size of 0.01, what is its new value? (c) A teammate's code gives 0.85. What did they do?
3. **Two weights.** For the lesson's model `prediction = w × 2 + b` with the right answer 10, take `w = 4`, `b = 1`. (a) Give the prediction and the loss. (b) The loss moves how much for each unit of the prediction? (c) Give the slopes for `w` and for `b`, and say why one is twice the other.
4. **Two steps.** `first(x) = 3 * x`, `second(y) = y * y`, at `x = 2`. (a) Slope of each step, and where each is measured. (b) Slope of the whole. (c) What does someone get who measures the second slope at 2?
5. **Smaller is better?** A colleague sets the nudge to `1e-16` "for maximum precision" and gets a slope of 0 for every weight. (a) What happened? (b) Describe how the error changes as the nudge shrinks from `1e-1` to `1e-16`, and why there are two causes. (c) What nudge and what number format does the lesson use?
6. **Train on what we care about.** A product manager wants to train the spam filter on accuracy directly. (a) What slope did the lesson measure for accuracy, and why? (b) What does the lesson train on, and what property makes it work?
7. **The bill.** Someone proposes training a model with 1,000,000 weights by nudging both ways. (a) How many runs of the model for one step of training? (b) What does the lesson say replaces this, and what does it need to keep? (c) What is nudging still used for?
8. **Scores of a language model.** A model gives three tokens the probabilities 0.7, 0.2 and 0.1. The third token came. (a) Give the slope of the loss for each score. (b) What does one step do to each score? (c) When are all the slopes near 0?
9. **Three gradient checks.** Your checker prints these worst relative gaps for three new operations: `3e-9`, `0.5` and `2.0`. What do you say about each, and what mistake would you look for?
10. **A gap at a corner.** An operation computes `max(0, x)`. The check fails at `x = 0` and passes at `x = 0.3`. Is the formula wrong? Explain with the three slopes one can measure at 0.
11. **The trap.** How long does one step of backpropagation take on SmolLM2-135M, compared with one plain run of the model? Give the ratio, or explain precisely why you cannot and what the lesson does let you say.
12. **One training step from start to end.** Starting from `w = 3`, `b = 1`, input 2 and right answer 10, trace one whole training step with step size 0.01: every number on the way forward, every ratio, the two slopes, the new weights and the new loss. Then say what a program must keep on the way forward, and what the lesson leaves for the next lessons.

## Rubric

1. (a) (19.97 − 20.00) / 0.01 = −3. (b) Raising the input lowers the output. (c) `f(3.99)`, and then `(f(4.01) - f(3.99)) / 0.02`. Needs −3 and the division by twice the nudge.
2. (a) Down: positive means that raising the weight raises the loss. (b) 0.8 − 0.01 × 5 = 0.75. (c) They added instead of subtracting, so they moved with the slope and the loss rises.
3. (a) Prediction 9, loss 1. (b) 2 × (9 − 10) = −2. A nudged value close to −2 is right. (c) `w`: 2 × −2 = −4. `b`: 1 × −2 = −2. The weight is multiplied by the input 2 on its way, the bias is only added.
4. (a) The first is 3, measured at x = 2. The second is 12, measured at y = first(2) = 6. (b) 36. (c) The second slope at 2 is 4, so they get 12. Needs 36 and "at the output of the first step".
5. (a) The nudge vanished in rounding: `2.0 + 1e-16` is 2.0, so both outputs are equal. (b) The error falls at first, is smallest around `1e-5`, then grows again. A large nudge is blurred because the rate changes on the way; a small one subtracts two nearly equal numbers, so mostly rounding is left. (c) `1e-5`, both ways, 64-bit numbers.
6. (a) 0. A tiny nudge flips none of the three answers; accuracy is a staircase, flat almost everywhere. (b) Cross-entropy, which moves with every nudge because it looks at how much belief sits on the truth (−0.0977 in the example, so raise `w`). Accuracy is still what you report.
7. (a) 2,000,000. (b) Backpropagation: one run forward, one walk back, multiplying the ratios of the small steps. It must keep the numbers in the middle. (c) Checking the slopes that a formula gives, which is called a gradient check.
8. (a) 0.7, 0.2 and 0.1 − 1 = −0.9. (b) Against the slope: the first two scores go down, the first by more, and the third goes up. (c) When the model gives nearly all the probability to the token that came. Needs −0.9 with its sign.
9. `3e-9`: good, below 1e-7. `0.5`: wrong; a missing factor of 2 gives this, as in the lesson's `formula_2`. `2.0`: wrong; a flipped sign gives this. Needs all three verdicts. The two causes are likely, not proven, and a good answer says so.
10. Not necessarily. At 0 there is a corner: nudging up gives 1, nudging down gives 0, both ways gives 0.5. There is no single slope there, so formula and nudging may differ and neither is incorrect. Move the test input away from the corner; at 0.3 it passes. Needs the corner and at least two of the three slopes.
11. Right: gives no ratio. The lesson says one forward run and one walk back give all the slopes, and does not say how long the walk back takes. It gives 269,030,016 runs for nudging this model, and its 31 days rest on an assumed hundredth of a second for a run. Wrong if it states a ratio or a measured time as the lesson's.
12. Forward: prediction 3 × 2 + 1 = 7, loss (7 − 10)² = 9. Ratios: loss for each unit of the prediction −6; prediction for each unit of `w` 2 and of `b` 1. Slopes −12 and −6. New weights 3 + 0.12 = 3.12 and 1 + 0.06 = 1.06. New prediction 7.3, new loss 7.29. The program must keep the numbers in the middle (here the prediction 7), because the second ratio is measured there. Left for later: a value that remembers how it was made and the walk back (backpropagation), and how large a step to take and how to repeat it (gradient descent). Needs −12, −6, 7.29 and the kept number.
