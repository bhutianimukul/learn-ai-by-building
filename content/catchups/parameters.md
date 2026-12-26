---
id: parameters
title: Parameters
lesson: 0-start/what-an-llm-is~a-function-instead-of-a-table
check: A model is the function "next number = last number + step", and step is its only adjustable number. How many parameters does it have?
answer: 1|one
---
A neural network is a function: tokens go in, a fixed sequence of arithmetic runs, and a probability for every token comes out. The arithmetic uses a long list of numbers. Those numbers are the parameters, also called weights. The code says how to compute, and the parameters decide what comes out.

A toy case: `next = last + step`. With `step = 1` the model counts 41, 42, 43. Change `step` to 5 and the same code counts 41, 46, 51. Nothing changed but one number.

Nobody types the parameters of a real model in. A training program sets them. A model's size is given as its number of parameters: the tiny network in this course has about 8 million, and the largest open models have hundreds of billions or more. "Large" in "large language model" counts them. Anthropic and OpenAI publish no number for their closed models.
