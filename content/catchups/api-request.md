---
id: api-request
title: A model call is one HTTP request
lesson: 8-building/first-api-call~one-post
check: The JSON body of a request to Anthropic's Messages API has three required fields. Which one caps the length of the reply?
answer: max_tokens|max tokens|the output limit|output limit
---
Calling a model is one HTTP `POST` to the vendor's endpoint. Your key goes in a header, never in the body. The body is JSON:

```json
{
  "model": "claude-haiku-5-5",
  "max_tokens": 200,
  "messages": [{"role": "user", "content": "What is 17 * 23?"}]
}
```

`model` picks the model, and so the price. `max_tokens` is the most tokens the reply may hold. `messages` is the conversation. A system prompt, if there is one, is a fourth field beside these.

The answer is JSON too. The text is one field of it. Beside the text are a stop reason, which says whether the reply is whole, and `usage`, the token counts you pay for.

If the request itself fails (a wrong key, a rate limit, a body the API cannot accept) the HTTP status is not 200, and you get an error object with no reply in it.
