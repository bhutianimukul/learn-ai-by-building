---
id: context-window
title: Context window
lesson: 0-start/context-window-and-limits~the-idea
check: A model has a context window of 1,000 tokens. Your request is 700 tokens. What is the most it can write back, in tokens?
answer: 300|three hundred
---
A model can work with only a fixed number of tokens in one request. That number is its context window.

Everything shares it: the system prompt, the descriptions of any tools, the whole conversation so far, the new question, and what the model writes back, including thinking it does not show you. So the more you send, the less room is left for the answer. With a window of 1,000 tokens and a request of 700, the model can write at most 300.

A chat sends the whole conversation again on every turn, so the input grows and the window does not. When it no longer fits, a program has three choices: refuse with an error, drop the oldest messages, or replace them with a summary. Dropping is why a long chat "forgets" something said early: that message is no longer sent.

Fitting is not the same as being used well. Models read a very long input less reliably than a short one.
