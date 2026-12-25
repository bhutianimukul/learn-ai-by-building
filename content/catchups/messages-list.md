---
id: messages-list
title: A chat is a list of messages
lesson: 0-start/messages~a-chat-is-a-list
check: A chat has had 3 messages from the user and 2 replies so far. How many messages does the third request carry?
answer: 5|five
---
A conversation with a chat model is a list. Each item is a message: a `role` that says who wrote it (`user` for the person, `assistant` for the model) and `content`, the text.

```json
[
  {"role": "user",      "content": "My name is Ada."},
  {"role": "assistant", "content": "Hello, Ada."},
  {"role": "user",      "content": "What is my name?"}
]
```

Your program keeps this list. To ask the next question it appends the model's reply and the new question, and sends the whole list again. Request 1 carries 1 message, request 2 carries 3, request 3 carries 5.
