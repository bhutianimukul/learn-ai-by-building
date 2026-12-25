---
id: json-schema
title: JSON Schema
lesson: 0-start/agent-loop-in-40-lines~step-2-describe-a-tool-and-watch-the-model-ask
check: A schema says "urgent" has the type boolean. Does the JSON {"urgent": "yes"} fit it? Answer yes or no.
answer: no|No|it does not|does not
---
JSON Schema is a standard way to describe the shape of JSON data. The description is itself JSON. It says which keys an object has, the type of each value, which keys are required, and whether other keys are allowed.

```json
{"type": "object",
 "properties": {"urgent": {"type": "boolean"}},
 "required": ["urgent"],
 "additionalProperties": false}
```

`{"urgent": true}` fits this schema. `{"urgent": "yes"}` does not: the value is a string. `{"urgent": true, "note": "hi"}` does not: `note` is an extra key. `{}` does not: `urgent` is required.

A schema describes shape only. It can say that `urgent` is true or false. It cannot say which of the two is right for a given message.
