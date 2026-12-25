---
id: base-vs-chat-model
title: Base model and chat model
lesson: 0-start/kinds-of-models~one-machine-trained-three-ways
check: You send the bare text "What is the capital of France?" to a base model. Does it answer, or continue the text?
answer: continue|continues|continue the text|it continues
---
A **base model** has been trained only to continue text. Send it a question and it writes whatever tends to follow that question on a page, which may be another question. It has no reason to stop after one reply.

A **chat model** is a base model after more training on conversations, each written out as one text with markers around every message. Your request is put into that same format before the model reads it. After the marker that opens the assistant's turn, the likeliest continuation is a reply, and then an end marker, which stops it.

One real pair, on the same question: the base model SmolLM2-135M wrote `The capital of France is the capital of the country.` and went on. The chat version, sent the wrapped text, wrote `The capital of France is Paris.` and stopped.
