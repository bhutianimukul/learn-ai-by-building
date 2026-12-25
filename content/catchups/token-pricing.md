---
id: token-pricing
title: How model usage is priced
lesson: 0-start/tokens-and-cost~the-idea
check: A model costs $2 per million input tokens and $10 per million output tokens. You send 1,000 tokens and get 300 back. Which line of the bill is bigger, input or output?
answer: output|the output|output line
---
A model's API charges for tokens, with a separate price for each direction. Input tokens are everything you send. Output tokens are everything the model writes. Prices are quoted in US dollars per million tokens.

```
cost = input tokens  × input price  ÷ 1,000,000
     + output tokens × output price ÷ 1,000,000
```

On a model at $2 in and $10 out, a request with 1,000 tokens in and 300 out costs $0.002 + $0.003 = $0.005. Output usually costs several times more per token than input, so the smaller side can be the bigger line.

Four things change the total:

- **History.** A model keeps nothing between requests, so a chat sends the whole conversation again on every turn, and all of it is billed as input.
- **Thinking.** Tokens a model uses to reason before it answers are hidden from you and billed as output.
- **Cached input.** A start of the request that exactly repeats a recent one can be billed at a small fraction of the input price.
- **Batch.** Work that can wait is half price.

The token counts you were billed for come back with every response, in a field called `usage`.
