---
id: fake-replay-eval
title: A fake, a replay, an eval
lesson: 8-building/testing-code-that-calls-a-model~the-idea
check: Every unit test of your model feature passes, with the model replaced by a fake. Do the tests show how often the model's answers are right? Answer yes or no.
answer: no|No|they do not|not at all
---
Code that calls a model has two halves. Your half builds the request, reads the stop reason, parses and falls back. The model's half writes the reply. They need different checks.

| Check | What takes the model's place | What it answers |
|---|---|---|
| Unit test with a fake | A script you typed | Is my code right for this reply? |
| Replay test | A file of replies the model wrote once | Does my code handle what the model really sent, that day? |
| Eval | Nothing: the live model, on many inputs | How often is the answer right? |

The first two run on every commit, with no network. The third costs money and gives a rate, not a pass.

A recording is a cache. Its key is a hash of everything that is sent: the model, the settings and every message. A request that is not in the file is an error, never a quiet call to the model.

One measured case: five tests were green while a small model's replies put 19 of 20 support tickets in a queue and got 0 of 20 right. The code did the correct thing with each wrong answer.
