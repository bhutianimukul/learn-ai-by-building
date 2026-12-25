---
id: token
title: Token
lesson: 0-start/tokens-and-cost~the-idea
check: A model's price list says "$2 per million input tokens". You send a 1,000-word English prompt. Is that 1,000 tokens?
answer: no|not|more|it is more|no, more
---
A token is a piece of text that a model reads or writes as one unit. A model never sees letters or words. It sees a list of tokens.

A common English word is usually one token. A long or rare word is several. For GPT-4o, `hello` is 1 token and `strawberry` is 3: `st`, `raw`, `berry`.

Three things to remember when you use them:

- **Tokens are the unit of everything.** Price, speed and limits are all counted in tokens, not in words or characters.
- **Each model family cuts text its own way.** The same sentence can be a different number of tokens on Claude, GPT and Gemini.
- **Rules of thumb are rough.** For English, OpenAI says a token is about 4 characters, or three-quarters of a word. Anthropic says 1 million tokens is roughly 555,000 words on its current models, so 1,000 English words are about 1,800 tokens there. Hindi, code and JSON take more tokens for the same number of characters.

To know a count, ask the vendor's own counter for the exact model you will call.
