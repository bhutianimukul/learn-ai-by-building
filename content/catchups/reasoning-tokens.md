---
id: reasoning-tokens
title: Reasoning tokens
lesson: 0-start/kinds-of-models~what-reasoning-tokens-cost
check: A reply has 3,000 thinking tokens and a 500-token answer. How many output tokens are you billed for?
answer: 3500|3,500
---
A reasoning model writes its working before its answer: it tries an approach, checks it, then answers. The working is made of ordinary tokens, called **reasoning tokens** or thinking tokens. With a closed model you usually see none of them, or only a summary.

They cost you twice:

- **Money.** They are billed at the output price. At $20 per million output tokens, 3,000 thinking tokens and a 500-token answer cost $0.07, where the answer alone would cost $0.01.
- **Time.** They are written before the first word of the answer, so you wait for all of them.

They also count against the limit you set on output. If the limit is reached while the model is still thinking, you pay and get no answer.
