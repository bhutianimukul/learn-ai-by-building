---
id: eval-basics
title: What an eval is
lesson: 8-building/choosing-a-model~the-idea
check: An eval has 20 examples. The model's answer passes the check on 14 of them. What is the pass rate, as a percentage?
answer: 70|70%|seventy
---
An eval is a test set for a model's answers. It has three parts.

- **Examples.** Real inputs from your task, each with the answer you want. For a sorter of support messages: the message, and the queue a person would choose.
- **A check.** A rule that says whether one answer passes. The simplest is exact match: the answer must equal the wanted answer.
- **A pass rate.** The number of examples that pass, divided by the number of examples. 14 of 20 is 70%.

Always keep the list of failures beside the pass rate. "70%" does not say which six failed, and the six are what you fix.

It is like a unit test suite in one way: you run it again after every change. It differs in another: a test proves its one case, while an eval is a sample of inputs you expect, so a pass rate is an estimate and a small set gives a rough one.
