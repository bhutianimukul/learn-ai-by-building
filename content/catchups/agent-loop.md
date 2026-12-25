---
id: agent-loop
title: The agent loop
lesson: 0-start/agent-loop-in-40-lines~the-idea
check: A task needs two tools, one after the other, and the model asks for one tool per reply. How many times is the model called?
answer: 3|three
---
An agent is a model, a list of tools and a loop. The loop is ordinary code, and you write it:

1. Send the model the whole conversation, and a description of every tool.
2. If the reply is plain text, that is the answer. Stop.
3. If the reply asks for a tool, run that function yourself and append the result to the conversation.
4. Go back to 1. Stop anyway after a fixed number of rounds.

The model never runs anything, and it keeps nothing between calls. For "look up the total of order 17, then multiply it by 1.18" the loop calls the model three times: the model asks for `get_order`, then for `calculator`, then it answers. The conversation grows from 1 message to 6, and every call sends all of it again.
