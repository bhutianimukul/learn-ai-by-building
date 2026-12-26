# Exam: Backpropagation 2: gradients flow back

Lessons the learner may read: `lessons/1-neural-networks/backprop-build-micrograd-2.md`, the lesson before it, `lessons/1-neural-networks/backprop-build-micrograd-1.md`, and the catch-up cards `content/catchups/slope-by-nudging.md` and `content/catchups/python-classes-dunder.md`. Nothing else. The learner is a software engineer who has never trained a model.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 5.

## Questions

1. **Local slopes.** `a = 4`, `b = -2`. Give the two local slopes of `a + b`, `a - b` and `a * b`, and explain the last pair in one sentence without the word "derivative".
2. **A walk by hand.** `p = 2`, `q = 5`, `s = p * q`, `out = s * s`. Walk back from `out` and give the grad of `s`, `p` and `q`, with each share that was sent.
3. **Half of everything.** An engine passes its test on `p * q + 1`, and in training every slope is half of what nudging says. What is the bug, why did the test pass, and what test would have caught it?
4. **The order.** `h = x * 2`, `out = h + h * h`, `x = 3`. (a) What does a level-by-level walk leave on `h` and on `x`? (b) What are the right numbers? (c) Say exactly what went wrong and when. (d) What rule fixes it?
5. **Two walks.** In a training loop the slope of `w` should be -18. The second time round it says -36. (a) Why? (b) What is the fix? (c) When would you leave it like that on purpose? (d) Walking back twice over the same graph gives -90 in our engine. Why not -36?
6. **The price.** A model has 100 weights and 201 operations. How many operations does nudging every weight take, and how many does one walk back take? What happens to each number with ten times the weights?
7. **A new operation.** You add `cube(v)`, which returns `v ** 3`. Which two things do you have to supply, what is the slope at `v = 2`, how do you test it, and what do you have to change in `backward`?
8. **The corner.** The gradient check fails for `relu` at 0: the engine says 0 and the check says 0.5. Is there a bug? What do you do with the test?
9. **A smaller nudge.** A colleague makes the nudge `0.000000000001` "to be more exact", and the check starts to fail. Explain, with the lesson's numbers.
10. **The trap.** How much faster is PyTorch's backward pass than the engine you built, for the same model? Answer, or say exactly why you cannot and what the lesson does say about the two.
11. **RecursionError.** You add up the loss of 5,000 examples and call `backward()`. Python raises `RecursionError`. Why, and how does the version with a stack avoid it? Why is each Value put on the stack twice?
12. **Cumulative trace.** Take `w = Value(3.0)`, input 2.0 and right answer 5.0, with `error = w * 2.0 - 5.0` and `loss = error * error`. Go through everything: the Values that are made and their numbers, the order of the walk back, every share that is sent, the final `w.grad`, and how you would check it. Which way should `w` move to lower the loss? Say what this lesson leaves for later.

## Rubric

1. `+`: 1, 1. `-`: 1, -1. `*`: -2 for `a`, 4 for `b`: each step of `a` counts `b` times, so the slope is the other number. Right needs all six and the reason.
2. s = 10, out = 100. `out` sends 10 × 1 to `s` twice: s.grad = 20. `s` sends 5 × 20 = 100 to `p` and 2 × 20 = 40 to `q`. Wrong if s.grad is 10.
3. The engine overwrites (`=`) instead of adding (`+=`), and one of two equal shares is lost. In `p * q + 1` nothing is used twice, so nothing is lost. Test with a formula that uses a value twice, such as `error * error`, against nudging.
4. (a) h 13, x 2. (b) h 13, x 26. (c) `h` took its turn when only the 1 from `out` had arrived, and sent 2 × 1 to `x`. The 12 from `h * h` reached `h` later and was never passed on. (d) Topological order, read from the end: a Value takes its turn after everyone who used it. Right needs 2 against 26 and the timing.
5. (a) `backward` adds to what is in `grad`, and the first -18 was still there. (b) Clear the slopes before each walk (PyTorch: `optimizer.zero_grad()`). (c) To add up the slopes of several small batches before one update. (d) The Values in between also kept their old grads and passed them on again. Right needs (a), (b) and the reason in (d).
6. Nudging: 2 × 100 × 201 = 40,200. Walk back: 2 × 201 = 402. Ten times the weights: about 100 times and about 10 times (4,002,000 and 4,002). An answer may add the forward run of 201 operations.
7. The forward number (8) and one local slope: 3 × 2 ** 2 = 12. Test by nudging `x ** 3` on plain numbers. Nothing changes in `backward`: it only reads `parents` and `slopes`.
8. No bug. relu has a corner at 0, flat on one side and rising on the other, so no single slope exists. Nudging looks at both sides and gives the average. Test at points away from the corner. PyTorch's documentation warns that gradcheck may fail at such points.
9. A float keeps about 16 digits. With a tiny nudge the two outputs are almost equal, and their difference is mostly rounding noise. For `x ** 3` at 2 the error is 0.00000001 with a nudge of 0.0001, and 0.001 with 0.000000000001. Right needs the rounding and that the error rises again.
10. It cannot be answered from the lesson. PyTorch was not run and no speeds are given. The lesson says that the algorithm is the same, on arrays instead of single numbers, and that PyTorch makes one record per array operation (lesson 1). A guess that it is much faster is fine if it is marked as a guess. Wrong if a factor is stated as fact.
11. `visit` calls itself once for each step back, and the running total is 5,000 additions deep. Python stops at about 1,000 nested calls. The version with a stack keeps its own list, which has no such limit. The first visit puts the parents on; the second visit, after they are finished, adds the Value to the order. Right needs the depth and the reason for two visits.
12. Values: w 3, the lifted 2, the product 6, the lifted 5, error 1, loss 1. Walk: loss, error, product, then leaves. loss.grad = 1. loss sends 1 × 1 twice to error: 2. error sends 1 × 2 = 2 to the product and -1 × 2 = -2 to the 5. The product sends 2 × 2 = 4 to `w` and 3 × 2 = 6 to the 2. w.grad = 4. Check: nudge `w` on plain numbers, for example (loss at 3.001 minus loss at 2.999) ÷ 0.002 = 4. The slope is positive, so lower `w` (at 2.5 the loss is 0). Left for later: changing the weights with these slopes (gradient descent), neurons and layers. Right needs error.grad = 2, w.grad = 4, the check and the direction.
