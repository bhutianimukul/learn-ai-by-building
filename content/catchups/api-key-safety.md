---
id: api-key-safety
title: Where an API key lives, and where it must never go
lesson: 8-building/first-api-call~before-you-spend-anything
check: You are building a web page that calls a model. Should the API key be in the page's JavaScript? Answer yes or no.
answer: no|No|never|it should not
---
An API key is a password that spends your money. Anyone who has it can use it, and the bill is yours.

It must never be in:

- source control, including private repositories;
- code that runs in a browser or a phone app, where every user can read it;
- logs, error messages or screenshots;
- a prompt or a chat message.

It lives in an environment variable on your own machine (`ANTHROPIC_API_KEY` or `OPENAI_API_KEY`), or in a secrets manager on a server. Code reads the variable at the moment of the call. A web page calls your own server, and the server holds the key.

Before the first call, set a hard monthly spending limit in the vendor's console. Then a leaked key can spend about that much in a month, not without limit. If a key leaks, delete it as soon as you know and make a new one.
