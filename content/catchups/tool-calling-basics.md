---
id: tool-calling-basics
title: Tool calling: the model asks, your code runs
lesson: 0-start/agent-loop-in-40-lines~step-2-describe-a-tool-and-watch-the-model-ask
check: A reply arrives with stop_reason "tool_use" and a request for cancel_order. Has the order been cancelled? Answer yes or no.
answer: no|No|not yet|it has not
---
A tool is one of your functions plus a description of it: a name, a sentence in plain words, and the shape of the arguments. You send the descriptions with every request. The model never sees the function's code.

When the model wants a tool, its reply is a request, not an action. A made-up example:

```json
{"id": "call_1", "name": "get_order", "input": {"order_id": "17"}}
```

The reply's `stop_reason` is `tool_use`, and nothing has run. Your code calls `get_order("17")` and sends the result back in a tool result message that carries the same id. Only then can the model use what the function returned.

Every request needs exactly one result, even when the tool failed. A failure goes back as a result marked as an error, so the model can read what went wrong.
