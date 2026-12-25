---
id: training-vs-inference
title: Training and inference
lesson: 0-start/training-vs-inference~the-idea
check: A model answers one million requests in a day. How many of its numbers have changed by the evening?
answer: 0|zero|none|no numbers
---
A model has two lives. **Training** reads data and changes the model's numbers, so that its predictions get less wrong. It is a big batch job that runs rarely. **Inference** uses the finished numbers to answer. It only reads them, costs little per call, and runs on every request.

A count model trained on `the cat sat on the mat. the cat ate the fish.` has the row `the → cat 2, mat 1, fish 1`. Asking it what follows `the` gives `cat` 0.5. Asking a thousand times changes nothing in the row. Only training again, on more text, does.
