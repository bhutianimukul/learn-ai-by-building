# Claims sheet: 8-building/testing-code-that-calls-a-model

Stage 1, written 2026-12-25. Every web page below was opened on that date with the fetch tool. That tool returns a model-written extract for most pages, so each row says whether the text was seen **raw** (the page's own Markdown came back whole) or as an **extract** (the tool's answer, with short quotations). No model was run for this lesson, local or hosted. No API key was looked for or used. The site server was not running, so nothing was checked in a browser.

## What is measured, and what is not

- Every model reply on the page is a copy. `code/_lib/model_tests.py` holds 81 replies copied from `code/_lib/json_runs.py`, the recording made for `8-building/structured-output`: the first 20 of its 100 support messages, in file order, under two prompts, from two models (80 replies), plus one reply to the message `ship5c`, picked because it lacks a key. The lesson's script checks the copies against `json_runs.py` when that file is present.
- The two models: SmolLM2-135M-Instruct, recorded in a desktop browser on WebGPU, and SmolLM2-1.7B-Instruct, recorded on a GitHub Actions runner (CPU). Both on 2026-12-25, greedy decoding, at most 48 new tokens, one run per message. They were recorded on different machines. The lesson says so, and uses the pair only to show that a recording goes stale when what is behind the API changes. It is not a comparison of the two models' quality.
- A local model has no API and no stop reason. `model_tests.py` turns the recording's `cut` flag (the run reached 48 tokens before the model stopped) into `stop_reason: "max_tokens"`, and every other run into `"end"`. The lesson says this.
- The tool request and the stream in Go deeper are Anthropic's documented examples, copied exactly. No model was run to make them.
- Every test request written by us is labelled "made up" in the code and the prose: the fake's tidy reply in Predict and Step 1, the overloaded error, the second ticket in the key checks, the API key and the customer email in the scrubbing exercise.
- Every count (routed, right, killed mutants, hits, misses, identical texts) is computed by the lesson's code from those copies. Nothing is claimed for Claude or GPT.
- "Right" means all three fields of the ticket equal the answer a person wrote down (`gold` in the source file). 20 messages, one run each: a rough number, and the lesson says so.

## Dependency on the sibling lesson (check before publishing)

`code/_lib/model_tests.py` does not import `json_runs.py`: it holds copies, so the cells do not load the 318 KB file. `code/8-building/testing-code-that-calls-a-model.py` imports `json_runs` only inside a `try`, to assert that the copies still match (`INSTRUCTIONS`, `EXAMPLES`, the first 20 `INPUTS`, `RUNS[style]["ask"][:20]`, `RUNNER[style]["ask"][:20]`, and `ship5c`). If the sibling's author re-records, that assert fails in CI and the copies and every number below must be redone.

## Claims and sources

### Chip Huyen (the plan's source)

| Claim | What was seen | Source |
|---|---|---|
| Chapter 4 is "Evaluate AI Systems" and has a section "Design Your Evaluation Pipeline" whose first step is "Step 1. Evaluate All Components in a System" | Extract of the table of contents: "**4. Evaluate AI Systems** \| 159", "Design Your Evaluation Pipeline \| 200", "- Step 1. Evaluate All Components in a System \| 200", "- Step 2. Create an Evaluation Guideline \| 202", "- Step 3. Define Evaluation Methods and Data \| 204" | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md |

The book's text is paid and was not read. The chapter summaries file in the same repository was opened, but the tool returned only a paraphrase, so nothing is quoted from it. The lesson cites the table of contents only, and says so in the resource entry. It attributes no statement about tests or evals to the book.

### Vendor and SDK testing docs

| Claim in the lesson | Quote | Source, how seen |
|---|---|---|
| AI SDK: why model code is hard to test | "Testing language models can be challenging, because they are non-deterministic and calling them is slow and expensive." | https://ai-sdk.dev/docs/ai-sdk-core/testing · extract |
| AI SDK ships mocks | "To enable you to unit test your code that uses the AI SDK, the AI SDK Core includes mock providers and test helpers." Names seen: `MockLanguageModelV4`, `MockEmbeddingModelV4`, `mockId`, `mockValues` from `ai/test`; `simulateReadableStream` from `ai` | same · extract |
| Pydantic AI: use a test model | "Use TestModel or FunctionModel in place of your actual model to avoid the usage, latency and variability of real LLM calls" | https://pydantic.dev/docs/ai/guides/testing/ (redirect from ai.pydantic.dev/testing/) · extract |
| Pydantic AI: block real calls | "Set ALLOW_MODEL_REQUESTS=False globally to block any requests from being made to non-test models accidentally" | same · extract |
| Pydantic AI: what a test model's data is | "There's no ML or AI in TestModel, it's just plain old procedural Python code that tries to generate data that satisfies the JSON schema of a tool." and "The resulting data won't look pretty or relevant, but it should pass Pydantic's validation in most cases." | same · extract |
| LangChain: three kinds | "Unit tests exercise small, deterministic pieces of your agent in isolation using in-memory fakes"; "Integration tests test the agent using real network calls to confirm that components work together"; "Evals use evaluators to assess your agent's execution trajectory, either via deterministic matching or an LLM judge." | https://docs.langchain.com/oss/python/langchain/test · extract |
| LangChain: fake model | `GenericFakeChatModel` from `langchain_core.language_models.fake_chat_models`; it "reads responses from an iterator" | https://docs.langchain.com/oss/python/langchain/test/unit-testing · extract |
| LangChain: record with pytest-recording, and mask headers | config seen: `"filter_headers": [("authorization", "XXXX"), ("x-api-key", "XXXX")]`; "The `--record-mode=once` option records HTTP interactions on the first run and replays them on subsequent runs" | https://docs.langchain.com/oss/python/langchain/test/integration-testing · extract |
| LangChain: stale cassettes | "your saved cassettes will become outdated and your existing tests" (sentence cut by the tool) and "Delete the corresponding cassette files and rerun the tests to record fresh interactions." | same · extract |
| LangChain: no exact strings | "Instead of asserting on exact output strings, verify the structural properties of the response" | same · extract |
| VCR.py: first and later runs | "Run this test once, and VCR.py will record the HTTP request to `fixtures/vcr_cassettes/synopsis.yaml`." "Run it again, and VCR.py will replay the response from iana.org when the http request is made." | https://vcrpy.readthedocs.io/en/latest/usage.html · extract |
| VCR.py: mode `none` | "Cause an error to be raised for any new requests." "The none record mode guarantees that no new HTTP requests will be made." | same · extract |
| VCR.py: mode `once` is the default | "once is the default record mode, used when you do not set one." "Cause an error to be raised for new requests if there is a cassette file." | same · extract |
| VCR.py: mode `all` | "This can be temporarily used to force VCR to re-record a cassette (i.e. to ensure the responses are not out of date)" | same · extract |
| VCR.py: the default match has no body | default `match_on` is `['method', 'scheme', 'host', 'port', 'path', 'query']`; other matchers listed include "raw_body (the entire request body as is)" and "body (the entire request body unmarshalled by content-type i.e. xmlrpc, json, form-urlencoded, falling back on raw_body)" | https://vcrpy.readthedocs.io/en/latest/configuration.html · extract |
| VCR.py: header filter is for requests | "`filter_headers` only filters request headers." Example line: `with vcr.use_cassette('test.yml', filter_headers=['authorization']):` | https://vcrpy.readthedocs.io/en/latest/advanced.html · extract |
| VCR.py: a response filter exists and is yours to write | "You can also do response filtering with the `before_record_response` configuration option." | same · extract |
| Anthropic: a model id is pinned | "Each Claude model ID identifies a pinned version of the model. When you use a model ID in an API request, the underlying model remains constant for the lifetime of that ID." | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions · raw |
| Anthropic: what is not pinned | "Model weights are fixed for a given ID, but the serving infrastructure around the model can change over time. This infrastructure includes components such as the request router, safety classifiers, and sampling logic." and "Occasionally, infrastructure updates produce minor differences in observable behavior even when the model ID and weights have not changed." | same · raw |
| Anthropic: the same input can give different output | "Users might encounter non-determinism in APIs. Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls." | https://platform.claude.com/docs/en/about-claude/glossary (entry Temperature) · raw |
| Anthropic: nine stop reasons today | `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `pause_turn`, `refusal`, `model_context_window_exceeded`, `server_timeout` (beta), `schema_enforcement_failed`; "Check this field to decide whether to use the response as-is, continue the conversation, retry, or fall back to another model." | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons · extract (first 100,000 characters of the page) |
| Anthropic: when to run a streamed tool call | "Run the tool calls in a response only if the stream ends with `message_stop` and the stop reason is `tool_use`. After any other stop or an `error` event, the last call might be incomplete, and even a closed block isn't safe to run." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use · raw |
| Anthropic: an error can arrive inside a stream | "The API might occasionally send errors in the event stream." | https://platform.claude.com/docs/en/build-with-claude/streaming · raw |
| Anthropic: the documented tool response | `msg_01Aq9w938a90dw8q`, `claude-opus-5-6`, `stop_reason: tool_use`, a text block and a `tool_use` block `toolu_01A09q90qw90lq917835lq9`, `get_weather`, `{"location": "San Francisco, CA", "unit": "celsius"}`; "one `tool_result` block for each `tool_use` block in that content, even if the tool failed" | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls · raw |
| Anthropic: the documented tool stream | The 27 `data:` lines of `DOC_TOOL_STREAM` in `model_tests.py` were each found, character for character, in the page text under "Streaming request with tool use" (checked by a script against the saved page) | https://platform.claude.com/docs/en/build-with-claude/streaming · raw |
| Anthropic: evals, grading by code | "Structure questions to allow for automated grading (for example, multiple-choice, string match, code-graded, LLM-graded)." and "Exact match evals measure whether the model's output matches a predefined correct answer, typically after normalizing whitespace and case." | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests · extract (first 100,000 characters) |
| OpenAI: evals and variability | "Evals are structured tests for measuring a model's performance." "Generative AI is variable." "which makes traditional software testing methods insufficient for AI architectures." | https://developers.openai.com/api/docs/guides/evaluation-best-practices · extract |

### The case study (In the wild)

| Claim on the card | Quote | Source |
|---|---|---|
| Title, author, date | "Testing Pyramid for AI Agents", Angie Jones, January 12, 2026 | https://engineering.block.xyz/blog/testing-pyramid-for-ai-agents · extract, read twice |
| Base layer | "Most of these tests use mock providers that return canned responses instead of calling real models." "That keeps this layer fast, cheap, and completely deterministic." "Did we write correct software?" | same |
| Record and replay | "So we record reality once and replay it forever." "Calls the real LLM, captures the request and response, and saves them to a JSON file." "keyed by a hash of the input messages." "Skips the LLM entirely and returns the previously recorded response for matching inputs." | same |
| What is asserted | "We are not asserting exact outputs here. We are asserting tool call sequences and interaction flow." | same |
| The limit they name | "if the model improves, our recorded session won't reflect that." | same |
| Upper layers | "These benchmarks run multiple times and aggregate results." "A single run tells us almost nothing but patterns tell us everything." "Each evaluation runs three times, and we take the majority result to smooth out randomness." | same |
| CI | "CI validates the deterministic layers." "But one thing we don't do is run live LLM tests in CI. It's too expensive, too slow, and too flaky." "The benchmarking framework runs on demand, not on every pull request." | same |

The extract did not name the agent the post is about, so the card does not name it. The post does not say whether the model's name or the tool list is part of the replay key, and the card says that it does not.

### Statements that are ours, not a source's

- The three questions ("is my code right for this reply", "does my code handle what the model really wrote that day", "how often is the model right") and the table that sorts failures under them.
- "A fake is a copy of what you believe the model sends."
- The rule to hash the whole request body, after removing secrets and fields that change on every call.
- That VCR.py's documented default match is not enough for a model API. The documented fact is the default list. The conclusion (every call to one endpoint is a POST to the same URL, so the body is where the prompt and the model name are) is our inference, and the lesson labels it Inferred. We did not run VCR.py.
- The four mutants and the claim that each is a realistic bug.
- The advice on where each kind of check runs (every commit, on a schedule, before a release).

## A What's new entry: withdrawn

The orchestrator decided to leave it out (claim check S7): the page is undated and explains how ids have worked for some time. The JSON below is kept only as a record.

```json
{"date": "2026-12-25", "title": "A fixed Claude model id does not fix everything behind it", "what": "Anthropic's page on model IDs says the weights behind an id never change, and also that the serving infrastructure around them (the request router, safety classifiers, sampling logic) can, with minor differences in behaviour as a result. The page is undated, so this date is when it was read.", "why": "A recorded reply in your tests can go out of date while the model id in your code stays the same. Give recordings a date and refresh them on a schedule.", "solidity": "Shipped", "lessons": ["8-building/testing-code-that-calls-a-model", "8-building/prompt-versioning"], "source": {"title": "Anthropic: Model IDs and versioning", "url": "https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions"}}
```

## Widget and flow spec

File: `widgets/testing-code-that-calls-a-model.js` (front matter `widget: testing-code-that-calls-a-model`). One custom element, `<replay-key id="rk">`, and one flow, `replay-lookup`. No Python, no model, no network. All replies below are real and are copied from `code/_lib/model_tests.py`; label the panel "recording".

### Data the widget needs

The recorded request, fixed: model `SmolLM2-135M-Instruct`, `max_tokens` 48, prompt "examples as earlier turns" (5 messages), ticket `I was charged twice for order H5623.` (id `bill1a`).

| Today's request | Real reply in `model_tests.py` | Stop reason | What `triage` returns |
|---|---|---|---|
| the recorded one (135M, turns, bill1a) | `{"category": "shipping", "order_id": null, "urgent": false}` | end | queue shipping, order none, not urgent |
| prompt in one message (135M, plain, bill1a) | `{\n  "category": "billing",\n  "order_id": "K5623",\n  "urgent": false,\n  "replies": null,\n  "replies_count": 0,` | max_tokens | queue human, why `cut_off` |
| model swapped (1.7B, turns, bill1a) | `{"category": "billing", "order_id": "H5623", "urgent": true}` | end | queue billing, order H5623, urgent |
| another ticket (135M, turns, acco2c: `Please change the email address on my account. I used the old one for order T1796.`) | `{"category": "shipping", "order_id": "T1796", "urgent": false}` | end | queue shipping, order T1796, not urgent |
| `max_tokens` raised to 96 | none. We never ran it | | unknown |

Show beside the 1.7B reply: "recorded on a different machine (a GitHub Actions runner; the 135M model was recorded in a desktop browser)".

### `<replay-key id="rk">`

- A fixed panel "Recorded on day 1" with the four fields of the recorded request and its reply.
- Control 1, "What goes into the key": four checkboxes in this order: `the ticket`, `the prompt`, `the model`, `max_tokens`. Default: only `the ticket` ticked. A button "Tick all".
- Control 2, "What changed since the recording": radio buttons or a select: `nothing` (default) · `the prompt was put into one message` · `the model was swapped` · `max_tokens was raised to 96` · `another ticket arrives`.
- Output, recomputed on every change:
  - "Key on recording day" and "Key today": the ticked fields in the fixed order model, max_tokens, prompt, ticket, as `name=value` joined with ` | `. Values: the model name; `48` or `96`; `turns` or `one message`; the ticket text. With nothing ticked both are `(nothing)`. Under them, quiet text: "in code this text is hashed".
  - HIT when the two key texts are equal, else MISS.
  - On a hit: "Replay gives the test:" the recorded reply (first row) and what `triage` does with it. Then "The model's reply to today's request:" the row for the chosen change, or for `max_tokens`: "No recording at 96 tokens, so this page cannot show it."
  - One verdict line, in the ok colour for the first two and the bad colour for the last two:
    - change `nothing`, hit: "A true hit. The request is the one that was recorded."
    - any change, miss: "An honest miss. The test fails and says a recording is missing."
    - change other than `nothing` and `another ticket`, hit: "A stale hit. The test is green on a reply the model does not give to today's request." For `max_tokens`: "A stale hit. The limit changed, and the test is answered with a reply made under the old one."
    - change `another ticket`, hit: "A wrong hit. The test got the reply to a different ticket."
- `el.value` is a JSON string `{"fields": [...ticked names...], "change": "nothing|prompt|model|max_tokens|ticket"}`. Fire `input` on every change. Play ticks on the first change.
- At 390 px the two key lines wrap; nothing is placed "left" or "right".

Expected for the three instructions in Play:

1. Only `the ticket`, change `prompt`: both keys `ticket=I was charged twice for order H5623.` → HIT, stale. Test sees queue shipping. The model's reply today is cut off (`max_tokens`), so `triage` would send it to a person.
2. All four ticked, change `prompt`: recorded `model=SmolLM2-135M-Instruct | max_tokens=48 | prompt=turns | ticket=…`, today the same with `prompt=one message` → MISS, honest.
3. Ticket, prompt and max_tokens ticked, model not, change `model`: keys equal → HIT, stale. Test sees shipping, order none. The 1.7B model's reply gives billing, H5623, urgent.

### Flow `replay-lookup`

`input-from="#rk"`; parse the JSON value. Without a value, use the defaults (only the ticket, nothing changed). Steps:

1. Caption "The test calls triage. Your code builds today's request." Four boxes: model, max_tokens, prompt, ticket, with today's values. The changed one is `on`. `data`: each box's full value (the prompt box: the list of message roles, `user, assistant, user, assistant, user` or `user`).
2. Caption "The replay makes a key from the fields you ticked." Ticked boxes stay, unticked ones are `dim`. A box "key today" with the key text. `why`: "Anything left out can change without the key noticing."
3. `ask`: "The cassette has one entry, filed under the key made on recording day. Is this a hit or a miss?" `choices: ["Hit", "Miss"]`, `accept` computed. Then draw "key on recording day" beside "key today" with `=` or `≠`. `reveal`: one sentence naming the field that differs, or "No ticked field differs."
4. On a hit: caption "Hit. Replay returns the recorded reply. The model is not called." A box with the recorded reply and an arrow to a box with `triage`'s result (queue shipping). On a miss: caption "Miss. Replay raises CassetteMiss. The test is red, and the message says a recording is missing." and this is the last step.
5. Only on a hit with a change: `ask`: "Is that the reply the model gives to today's request?" `choices: ["Yes", "No", "This page cannot know"]`; accept `No` for prompt, model and ticket, `This page cannot know` for max_tokens. Then draw today's real reply and `triage`'s result under the replayed one. `reveal`: the two results side by side in words. Do not put today's reply in the `data` of step 4.
6. The verdict line of the widget as the caption, with `why`: for a stale or wrong hit, "Put everything that is sent into the key."; for a true hit, "Nothing changed, so the recording still answers this request."

With the defaults the flow has four steps (1, 2, 3, 4) and ends on the true-hit verdict as the caption of step 4.

## Numbers and outputs quoted in the prose

All from `python3 code/8-building/testing-code-that-calls-a-model.py`, run once in a terminal on 2026-12-25 (Python 3, standard library), and from running each cell's solution and starter with a small harness of the author's own (not `tools/check_lessons.py`).

| Where | Quoted | Real output |
|---|---|---|
| Predict reveal | the 135M model's reply to "I was charged twice for order H5623." | `{"category": "shipping", "order_id": null, "urgent": false}` |
| The idea (one sentence) and Go deeper, `p-exact` | 0 of 20 texts equal; usable 19 before, 19 after | script step 6 |
| Step 1 | "Two tests, green" | `two tests: GREEN, 2 of 2 passed` |
| Step 2 | Step 1's two tests kill 1 of 4; five tests kill 4 of 4; `suspension`; ticket ship4b is 97 characters | script step 2. The four are killed by `test_unknown_category`, `test_cut_reply`, `test_model_down`, `test_sends_whole_ticket`. A happy-path test alone kills 0 of 4 (interview answer) |
| Step 2 output | `ship3a: {"category": "suspension", "order_id": "S4619", "urgent": false}` and `acco3a: max_tokens 'tings_page": null,\n  "re'` | cell output |
| Step 3 | 20 recorded with 20 calls; 20 hits, 0 calls, routed 19 of 20; a miss message | `recorded: 20 requests, 20 calls to the model` / `replayed: 20 hits, 0 calls to the model, routed 19 of 20` / `a new ticket: MISS. no recording under key 3ec68e035892. …` |
| Break it 1 | ticket-only key: 19 of 20 after the edit; whole request: MISS; the model with the edited prompt: 0 of 20; 13 cut off, 7 with extra keys | cell output and script steps 4 and 5 |
| Break it 1, model swap | ticket-only key: first ticket shipping; the 1.7B reply: account | `the model, asked today:  routed 19 of 20. First ticket -> account` |
| Break it 2 | 5 of 5 green; routed 19; right 0; queues `['human', 'shipping']`; 1.7B: 5 of 20 right | script step 5 |
| Go deeper, exact text | as `p-exact`; first ticket before `{"category": "shipping", "order_id": null, "urgent": false}`, after `{"category": "account", "order_id": "N7303", "urgent": true}` | cell `d1-exact` |
| Go deeper, same 100 replies on a second run | `json_runs.AGAIN` equals `RUNS["turns"]["ask"]` on 100 of 100 | computed by the author from the sibling's file; not asserted by this lesson's script |
| Go deeper, scrub | key removed, addresses 2 before and 0 after | script step 7, cell `d2-scrub` |
| Go deeper, tools | 3 of 3 green; deleting the stop-reason test in `dispatch` turns `test_a_cut_reply_runs_nothing` red | cell `d3-tools`, both versions run |
| Go deeper, stream | 27 events; the mutant fails at 25 | `the mutant  : RED, 1 of 2 failed … cut after 25 of 27 events` ; the mutant runs a tool at cuts 25 and 26 |
| Other configurations (not in the core) | 135M one message: routed 0, right 0. 1.7B turns: routed 19, right 5. 1.7B one message: routed 20, right 4 | script step 5 |

Likely wrong answers tried against each check (each fails with its own message unless noted):

- `s1-fake`: `self.requests = request`; `return item`; `raise ModelError`; `raise Exception(item)`; `pass` in either gap. `self.requests += [request]` passes, correctly.
- `s2-mutants`: `ticket["queue"] == "human"` in the cut-reply test (the stop-reason mutant survives); `"W8357" in sent` (the cutting mutant survives); `sent == text` and `ticket["queue"] == "shipping"` (red on the correct code); `True` three times. `ticket["queue"] != "suspension"` and `ticket == human("bad_shape")` pass: both kill the mutant.
- `s3-replay`: `request["messages"]`, the last message, `ticket_of(request)`, `[model, messages]` for the key; `return real_reply(request)`, `return None`, `pass`, `raise KeyError(k)`, `raise ValueError(...)` for the miss. `raise CassetteMiss` without a message passes.
- `d2-scrub`: `name == "x-api-key"`; `"key" in name`; `True`; `pass` for the response; replacing the reply's text wholesale. Masking the whole response or the whole entry passes.
- `d4-stream`: `not arrived['finished']`, `True`, `arrived['tool_calls'] == []` for the first assert; `True` for the second.

## Could not confirm

- **Chip Huyen, AI Engineering, chapter 4, the text.** Paid. Only the table of contents was read, and nothing is attributed to the chapter beyond two section titles. The chapter summaries file in the book's repository came back as a paraphrase, so it is not quoted.
- **Testing sections for Anthropic's SDKs other than Rust.** The claim check read the Python, TypeScript, Go, Java, C#, Ruby and PHP SDK pages and found none; the author did not repeat that. The lesson says "We saw no testing section on Anthropic's pages for its other SDKs." (The first draft wrongly said neither vendor had such a page. Corrected after the claim check, M1.)
- **Most quotations were seen as extracts**, not as raw page text: all of AI SDK, Pydantic AI, LangChain, VCR.py, Block, OpenAI, and two Anthropic pages (stop reasons, develop-tests). The claim checker should open each and compare word for word. Three VCR.py sentences were cut by the tool and are not quoted in the lesson beyond the parts shown in the table above.
- **VCR.py's behaviour with a model API.** The lesson's statement that the default match is not enough is an inference from the documented default list. VCR.py was not run. How VCR.py treats several recordings that match one request was not checked, and the lesson makes no statement about it.
- **The Anthropic stop-reasons and develop-tests pages** were read only up to 100,000 characters.
- **The agent in Block's post** is not named in the extract, so the card does not name it.
- **Nothing was seen in a browser.** The server was not running. Not verified: that the lesson renders, that the cells run in Pyodide (they use only `copy`, `hashlib`, `json`, `re`), the hand notes and summary note at 1280 and 390 px, the wild card, the glossary popovers, and the catch-up cards.

## Notes for later stages

- **Builder.** The widget and flow do not exist yet. Until they do, Play shows nothing. Check in the browser: each `<py-cell>` starter fails with the message listed above and each solution passes; `b1-cell` after the edit the "why" text describes (replace the `return` line of `edited` with the one in the comment) prints `routed 19 of 20. First ticket -> account`; `d3-tools` after deleting the `if response["stop_reason"]` line and the `return []` under it prints one RED test (deleting "the first two lines of the body" would remove the docstring and end in an `IndentationError`). `hashlib.sha256` must exist in the pinned Pyodide: it is standard, but confirm the key `3ec68e035892` in Step 3's output.
- **Two machines.** The 135M replies come from a desktop browser and the 1.7B replies from a GitHub Actions runner. DECISIONS.md says numbers a lesson compares come from one machine. The lesson therefore never presents the pair as a comparison of quality: each mention says "recorded on another machine", and the core's main example of a stale cassette is the prompt edit, which is one model on one machine. If the orchestrator wants a strict reading of the rule, the model-swap line in Break it 1, the 5 of 20 in Break it 2 and the `p-exact` question would need a recording of the 1.7B model in the same browser, or would have to go.
- **Small models.** 0 of 20 right is the 135M model's result with this prompt on these 20 messages, one run. The lesson says a hosted model would do far better and that this is the point of the experiment. It must not be edited into a general claim.
- **"Right"** is all three fields equal to `gold`. One of the three tickets printed in Break it 2 has the right queue and is still counted wrong, and the "why" text says so.
- **Shared entries changed.** Besides the five new resources, three existing ones were re-added with this lesson in `lessons`: `huyen-ai-engineering-toc` (one sentence added to `adds`), `anthropic-model-ids-versioning` (one sentence added), `anthropic-develop-tests` (unchanged text). Five glossary terms were added: `fake-model`, `record-and-replay`, `cassette`, `replay-key`, `mutant`. One wild card: `block-testing-pyramid-agents`. One new catch-up card: `fake-replay-eval`, for later lessons; this lesson does not use it.
- **Links to drafts.** The lesson links to `8-building/errors-and-retries`, `8-building/streaming` and `8-building/structured-output`, which are not published yet, and names "a later lesson in this module" for the first eval without a link.
- **Exam.** Question 9 is the one the lesson cannot answer. Question 12 is the cumulative trace.
- **Time.** Core estimate 19 minutes: Predict 1, Play 3, The idea 4, Code along 7 to 8, Break it 4. The core has about 1,950 words by a rough count that includes hints, catch-up examples and tables; about 1,600 without them. If the walk-through finds it over 20, move the `p-exact` question and its hand note to "Exact text is a trap" in Go deeper.

## After the claim check (2026-12-25)

All 2 must-fix and 8 should-fix items of `8-building--testing-code-that-calls-a-model--check.md` were applied. None was declined. Evidence opened by the author for the fixes that change meaning:

| Claim now in the lesson | Quote | Source, how seen |
|---|---|---|
| OpenAI Agents SDK ships a scripted model | "The SDK provides deterministic, provider-neutral testing utilities for Agent workflows, Sandbox sessions, Realtime sessions, and Voice pipelines." "These utilities run in memory, make no model, sandbox-provider, or Realtime API requests"; `ScriptedModel` in `agents.testing`; "Pass one sequence of normalized output items for each expected model call." | https://openai.github.io/openai-agents-python/testing/ · extract, read twice |
| An unscripted call fails | "An extra model request raises `UnexpectedModelCall`; an early exit leaves steps for `assert_complete()` to report." | same |
| A failure on demand, and a view of the request | "Use `ModelStep.raise_error()` to fail one model call." "Common assertions include `call.input`, `call.model_settings`, `call.tools`, `call.handoffs`, and `call.streamed`." | same |
| Where it stops: the wire | "Do not use these utilities to test Responses API or Chat Completions request serialization, authentication headers, provider defaults, HTTP payloads, provider stream chunks, Realtime wire frames, or provider-specific lifecycle behavior." (the tool returned this sentence in three consecutive pieces; the lesson quotes it up to "provider stream chunks") | same |
| Where it stops: the model's choices | "Because `ScriptedModel` supplies the tool call, the test cannot tell you when a model would choose to request a refund." "To evaluate that choice, run each case with a live model and keep the same approval requirement and in-memory refund tool." "Repeat each case to measure how often the model meets your expectations." (the first two came back in two pieces each) | same, under "Evaluate when the model requests a refund" |
| TypeScript | `import { ScriptedModel, assistantMessage } from '@openai/agents/testing';` "Model quality, instruction following, and tool-selection quality belong in evaluations or tests that use a real model." | https://openai.github.io/openai-agents-js/guides/testing/ · extract (second 78,000 characters of the page) |
| Anthropic's Rust SDK has a mock client | "With the `test-util` Cargo feature, you can test your code against a mock client. Queue responses on the mock, and check the requests that it recorded:" with `MockHttpClient`, `push_message`, `last_request().json()["max_tokens"]` | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/rust · raw |
| The model's name can be outside the body | "**Model:** The endpoint URL names the model. In a cURL request, leave `model` out of the body." On that page the version goes in the body, so the lesson says flags "often" travel in headers | https://platform.claude.com/docs/en/build-with-claude/claude-models-on-google-cloud/google-managed · raw |
| An alias can move | "This guarantee covers model IDs, not the convenience aliases that the Claude API accepts for some earlier models" and "Each alias points to the most recent dated snapshot for its minor version." | model IDs page · raw (first reading) |
| LangChain says tests "will fail" after a prompt change | the two words are quoted from the claim checker's reading of the full sentence; the author's extract had the sentence cut before them | integration testing page |

Statements in the new section "The vendors' own fakes, and where they stop" that are ours: that the two fakes sit at different seams (the model object against the HTTP client), that neither records real replies, and that the Rust page states no limits. The seam statement for the Rust mock rests on its module path `anthropic::transport::mock` and on the example asserting on the request's JSON.

What changed, by item:

- **M1** the false sentence is gone; two rows added to the Right now table; a new Go deeper section; three sources and one resource (`openai-agents-sdk-testing`) added.
- **M2, S1** card `block-testing-pyramid-agents`: `problem` and `surprise` reworded; exam 11(b) and its rubric follow.
- **S2** aliases, in the Right now table and under "Exact text is a trap"; exam rubric 7.
- **S3** the key section, the interview answer, recall `r2`, the VCR.py row ("On the Claude API"), a comment in the script; exam rubric 6.
- **S4** one sentence in the VCR.py row.
- **S5** all eight wordings; the failure table row for "sends everything to shipping" and exam rubrics 2 and 9 follow.
- **S6** the OpenAI evals page is now quoted, in "The line between a test and an eval".
- **S7** no What's new entry.
- **S8** "will cover", "in CI", and the Pydantic page's title in the front matter and the resource.
- **Two machines** (orchestrator's decision): said once, in the reveal of `p-exact`, where the swap first appears.

Not changed: `code/_lib/model_tests.py`, the widget and flow spec, the summary note, the catch-up card, the glossary entries. No number changed.

## After the walk-through, part A (2026-12-25)

Details: `8-building--testing-code-that-calls-a-model--walkthrough.md`. Nothing was seen in a browser. No new fact from outside this sheet was added, and no quoted number changed. What later stages need to know:

- **Moved to Go deeper, nothing deleted.** The question `p-exact` and its reveal now sit under "Exact text is a trap", before the cell `d1-exact`. The hand note about the key sits under "What goes in the key, and what stays out". The model-swap run of Experiment 1 is described under "What a recording freezes, and when it goes stale" ("Try the first row"). The core keeps one sentence with the 0 of 20 and the 19 and 19.
- **New in the core.** Three lines under the opening paragraph with the central message. A choice question `p-which` in The idea (which check can say whether a prompt edit made answers better: only an eval). Both restate the three-checks table and add no claim.
- **Step 2 has two gaps, not three.** `test_unknown_category` is given as the worked example. The cell prints the table of mutants only when the suite is green on the correct code.
- **Checks tightened**, each tried in plain Python (the list is in the walk-through file): `s1-fake` (two messages named the wrong cause), `s2-mutants` (three more broken copies made by the check), `s3-replay` (an edited instruction, an added `tools` field, the same request with its fields in another order), `d4-stream` (every call twice, a renamed call). The list "Likely wrong answers tried" above is older: `ticket["queue"] != "suspension"`, `str(request)`, `ran` and `len(ran) == 1` no longer pass.
- **The widget spec is unchanged.** Play now says the player "stops once or twice", which is what the spec gives: one question for the defaults and for a miss, two for a hit after a change.
- **Second check** (two "should fix"): applied. The Right now row says "Python page" before the `UnexpectedModelCall` quotation, the Go deeper table says its quotations and names are from the Python page, and the sentence about the Rust mock's seam starts "Going by its module (`transport::mock`) and its example" and carries an Inferred tag.
- **Two machines.** Said in "What runs on this page", in the reveal of `p-exact` (now in Go deeper), in Experiment 2 and in "Try the first row". The core's one sentence about the swap does not repeat it.
- **Time.** Core about 19 to 20 minutes for a reader who opens no catch-up card: about 1,980 words by the same rough count (tables, reveals and catch-up examples included, hints not), 9 minutes of reading and 10 to 11 of doing. Three catch-up cards open by themselves for a reader who skipped the earlier lessons, and add about two minutes.
