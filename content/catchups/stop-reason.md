---
id: stop-reason
title: Read the stop reason before the text
lesson: 8-building/first-api-call~check-the-stop-reason-before-you-use-the-text
check: A call returns status 200, a text, and the stop reason max_tokens. Is the text a finished answer? Answer yes or no.
answer: no|No|not finished|it is not
---
Every reply from a model's API says why the model stopped writing. Anthropic's field is `stop_reason`. A status of 200 only means the request was processed, so this field is how you learn whether the text is a whole answer.

| `stop_reason` | Meaning | What to do |
|---|---|---|
| `end_turn` | The model finished | Use the text |
| `max_tokens` | Cut off by the output limit | Not a finished answer. Raise the limit or continue |
| `refusal` | A safety check declined | Pass on no partial text |
| `tool_use` | It wants a function run | Run it and send back the result |

Only the first row is a finished answer. Treat a value you do not know as not usable: vendors add new ones.

A cut-off text can look complete. Under a small limit, `The refund is approved. It will not be paid until the form is signed.` can come back as `The refund is approved.` The stop reason is the only sign.

OpenAI's API spreads the same signal over `status`, `incomplete_details` and the types of the items in `output`.
