---
id: chat-template
title: Chat template
lesson: 0-start/kinds-of-models~the-wrapper
check: A chat template turns a list of messages into one text. With whose turn, left open, does that text end when a reply is wanted?
answer: assistant|the assistant|assistant's|the model|model
---
A model reads one sequence of tokens, not a list. A **chat template** is the recipe that turns your list of messages into that one text, in the exact format the model was trained on. Each model family has its own.

For the small open model SmolLM2, the list `[{"role": "user", "content": "Hi"}]` becomes:

```
<|im_start|>system
You are a helpful AI assistant named SmolLM, trained by Hugging Face<|im_end|>
<|im_start|>user
Hi<|im_end|>
<|im_start|>assistant
```

`<|im_start|>` and `<|im_end|>` are special marker tokens. The first two lines are a default system prompt that this template adds. The last line opens the assistant's turn and stops: the model continues from there, and its reply ends when it writes `<|im_end|>` itself.

With the wrong template, or none, a chat model can give empty or rambling replies.
