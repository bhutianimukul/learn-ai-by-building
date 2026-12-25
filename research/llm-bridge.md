# Model bridge: what the request code is based on

For `code/_lib/llm.py`. Every page below was opened on 2026-12-25. The pages are undated, so that is the only date there is. Both vendors serve Markdown when `.md` is added to the address.

## Status

| Path | State |
|---|---|
| Stand-in, terminal and browser | Tested |
| Real call with a wrong key, terminal and browser | Tested: both providers answer 401 and the reader sees a plain message |
| Real call that succeeds | **Not tested.** There was no key. The response code is based on the doc examples below and was run against copies of them |

To test it: open `dev/llm.html`, paste a real key with a spending limit, and run cells 1 to 4, once per provider. Then run the same cells from a terminal with `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` set. Check that cell 2 calls both tools and ends with text, because that covers sending thinking blocks back.

## Anthropic: Messages API

| Page | Used for |
|---|---|
| https://platform.claude.com/docs/en/api/overview | Headers: `Authorization: Bearer <key>`. `x-api-key` is now described as a "Legacy fallback for `Authorization`". `anthropic-version` and `content-type` are required |
| https://platform.claude.com/docs/en/api/versioning | Current version `2026-10-21`. "The `temperature`, `top_p`, and `top_k` request parameters are removed. A request that sends any of them returns a 400 error on every model." |
| https://platform.claude.com/docs/en/manage-claude/authentication | Browser calls: "The API accepts one only when it includes the `anthropic-dangerous-direct-browser-access: true` header." Organizations with legacy zero data retention or HIPAA readiness are blocked even so, with a 401 that begins `CORS requests are not allowed for this Organization` |
| https://platform.claude.com/docs/en/api/messages/create | Body, response, `stop_reason` values, `usage`. Total input is `input_tokens` + `cache_creation_input_tokens` + `cache_read_input_tokens` |
| https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | `tool_use` and `tool_result`. All results of one turn go in one user message, before any text |
| https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `pause_turn`, `refusal`, `model_context_window_exceeded`, `schema_enforcement_failed` |
| https://platform.claude.com/docs/en/build-with-claude/thinking/reference/tool-use | "send the assistant message whole, with every `thinking` and `redacted_thinking` block in its original order" |
| https://platform.claude.com/docs/en/api/errors | Error shape and status codes. Spending limits arrive as a 400, or as a 429 with `error.details.error_code` |
| https://platform.claude.com/docs/en/models/haiku-5-5/overview | Default model and price |
| https://platform.claude.com/docs/en/build-with-claude/effort | "Use `low`, the cheapest and fastest level, for chat, short tool tasks, and simple, high-volume requests." Thinking counts toward `max_tokens` |

Default model: `claude-haiku-5-5`, the cheapest current Claude model ($0.10 in and $0.50 out per million tokens for prompts up to 100,000 tokens), and it supports tools.

Request example from the API reference, shortened:

```bash
curl https://api.anthropic.com/v1/messages \
    -H 'Content-Type: application/json' \
    -H 'anthropic-version: 2026-10-21' \
    -H "Authorization: Bearer $ANTHROPIC_API_KEY" \
    -d '{"max_tokens": 1024,
         "messages": [{"content": "Hello, world", "role": "user"}],
         "model": "claude-opus-5-5",
         "tools": [{"input_schema": {"type": "object",
                                     "properties": {"location": {"type": "string"}},
                                     "required": ["location"]},
                    "name": "name"}]}'
```

Tool call and result, from "Handle tool calls":

```json
{"id": "msg_01Aq9w938a90dw8q", "model": "claude-opus-5-6", "stop_reason": "tool_use", "role": "assistant",
 "content": [
   {"type": "text", "text": "I'll check the current weather in San Francisco for you."},
   {"type": "tool_use", "id": "toolu_01A09q90qw90lq917835lq9", "name": "get_weather",
    "input": {"location": "San Francisco, CA", "unit": "celsius"}}]}
```
```json
{"role": "user", "content": [
  {"type": "tool_result", "tool_use_id": "toolu_01A09q90qw90lq917835lq9", "content": "15 degrees"}]}
```

## OpenAI: Responses API

| Page | Used for |
|---|---|
| https://developers.openai.com/api/reference/overview | `Authorization: Bearer`. "Don't share it with others or expose it in any client-side code such as browsers or apps." |
| https://developers.openai.com/api/reference/resources/responses/methods/create | Body, response, `incomplete_details.reason`, `usage`. `max_output_tokens` is at least 16. With `store` true, the default, a response is kept "for at least 30 days" |
| https://developers.openai.com/api/docs/guides/function-calling | `function_call` and `function_call_output`. Without `strict`, Responses tries to rewrite the schema into strict mode |
| https://developers.openai.com/api/docs/guides/reasoning | With `store: false`, reasoning items carry `encrypted_content` by default, and every output item is sent back |
| https://developers.openai.com/api/docs/guides/error-codes | Status codes, `credit_balance_exhausted`, the `*_spend_limit_exceeded` codes, 503 overloaded |
| https://developers.openai.com/api/docs/models/gpt-6-luna | Default model and price |

Default model: `gpt-6-luna`, OpenAI's most efficient current model ($0.10 in and $0.50 out per million tokens, short context), with function calling in the Responses API.

Request and response examples from the API reference, shortened:

```bash
curl https://api.openai.com/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -d '{"model": "gpt-6.3-astra",
       "input": "What is the weather like in Boston today?",
       "tools": [{"type": "function", "name": "get_current_weather",
                  "description": "Get the current weather in a given location",
                  "parameters": {"type": "object",
                                 "properties": {"location": {"type": "string"}},
                                 "required": ["location"]}}]}'
```
```json
{"id": "resp_67ca09c5efe0819096d0511c92b8c890096610f474011cc0", "status": "completed", "incomplete_details": null,
 "model": "gpt-6.3-astra",
 "output": [{"type": "function_call", "id": "fc_67ca09c6bedc8190a7abfec07b1a1332096610f474011cc0",
             "call_id": "call_unLAR8MvFNptuiZK6K6HCy5k", "name": "get_current_weather",
             "arguments": "{\"location\":\"Boston, MA\",\"unit\":\"celsius\"}", "status": "completed"}],
 "usage": {"input_tokens": 291, "output_tokens": 23, "total_tokens": 314}}
```
The result goes back as `{"type": "function_call_output", "call_id": "call_…", "output": "…"}`.

Our choices: `store: false`, so a learner's text is not kept by default. `strict: false`, so the schema is used as the lesson wrote it. The result has no error flag, so `llm.py` starts a failed result with "Error: ".

## Calling from a browser: what we measured

Requests on 2026-12-25 with the made-up key `sk-test-invalid`, from `http://localhost:8800`.

| Request | Result |
|---|---|
| Anthropic, `OPTIONS` then `POST /v1/messages` | Allowed. The 401 has `access-control-allow-origin: *`, so the page can read it |
| OpenAI, `OPTIONS /v1/responses` | Allowed: `access-control-allow-origin: *` |
| OpenAI, `POST /v1/responses` with a wrong key | The 401 is sent, but **without** `access-control-allow-origin`. The browser reports only "network error". `POST /v1/chat/completions` failed the same way |
| OpenAI, `GET /v1/models` with a wrong key | 401, readable |

So when a POST to OpenAI comes back unreadable, `llm.py` asks `GET /v1/models` whether the key is good, and then says "bad key", "blocked" or "network". That second request creates no tokens.

We found no OpenAI page that says whether browser calls are allowed. The official JavaScript SDK blocks them unless `dangerouslyAllowBrowser` is set (https://github.com/openai/openai-node, README). The preflight allows them. Whether a **successful** answer has the header is not known until somebody runs it with a key.

OpenAI's 401 message repeats the start and end of the key. `llm.py` does not show that message, and removes anything that looks like a key from every other provider message.

## Thinking tied to its history (added 2026-12-25)

Anthropic's prefix check (https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks): a thinking block is valid only while `system`, `tools` and every earlier message are what they were when Claude wrote it. After a cut or a change, Claude Haiku 5.5 may answer 400 and Opus 5.6 does. So `chat()` stores a fingerprint of what came before each reply, and sends the reply's thinking back only while the fingerprint still matches. Otherwise the text and tool blocks go back alone. `tools/check_llm.py` checks this with a fake endpoint, in CI. Not tested with a real key. When the cut falls inside an open tool call, the thinking of that turn is lost too: trim between turns, not inside one.
