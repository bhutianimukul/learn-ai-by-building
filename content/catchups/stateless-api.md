---
id: stateless-api
title: The model starts from nothing on every request
lesson: 0-start/messages~the-desk-is-cleared
check: You send "My name is Ada." Then you send a second, separate request that holds only "What is my name?". Does the model know the name? Answer yes or no.
answer: no|No|it does not|does not
---
A model keeps nothing from one request to the next. It reads what the request brings it, writes one reply, and that is the end of it. Calling an API this way is called stateless. Anthropic's API works like this by default.

So "memory" is a list that someone keeps. Usually it is your code: it appends each reply to the list and sends the whole list again with the next question. Some APIs can store the list for you and put it back. Either way the model reads all of it again. Leave a message out and, for the model, it was never said.

Two things follow. Every turn costs more input tokens than the one before, because it carries all the earlier turns. And when a model "forgets", look at the request first: usually the message was trimmed or never sent.
