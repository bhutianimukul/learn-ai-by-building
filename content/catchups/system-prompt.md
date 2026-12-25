---
id: system-prompt
title: System prompt
lesson: 0-start/messages~one-more-piece-the-system-prompt
check: By default, is the system prompt sent once per conversation, or again with every request?
answer: every|each|again|every request|with every request
---
A system prompt is the instructions the developer of an app gives the model, such as "You are a support agent for Acme. Keep replies short." The person chatting usually never sees it.

It is not a switch inside the model. It is text placed in front of the messages. By default you send it with every request and pay input tokens for it each time. Even when an API stores it for you, it is still text that the model reads first, every time.

Models are trained to give it more weight than a user's message. That is a habit, not a guarantee: a rule that must never be broken belongs in code, not in the system prompt.
