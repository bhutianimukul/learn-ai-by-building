# Claim and link check: 8-building/testing-code-that-calls-a-model

Stage 4, 2026-12-25. Web pages were opened with the fetch and search tools, and quotations were compared on the rendered page (preview tab, page text) or the page's own Markdown. Nothing was run, installed or committed. No model was loaded.

## Must fix

### M1. The "no official SDK page on a fake model" statement is wrong

Lesson, "In real models", `right-now` box:

> We also searched OpenAI's and Anthropic's own SDK docs for a page about a fake model for tests, and found none. That is a statement about our search, not about the SDKs.

Official pages from both vendors exist:

- https://openai.github.io/openai-agents-python/testing/ ("Testing - OpenAI Agents SDK"): "The SDK provides deterministic, provider-neutral testing utilities for Agent workflows, Sandbox sessions, Realtime sessions, and Voice pipelines. These utilities run in memory, make no model, sandbox-provider, or Realtime API requests". The fake is `ScriptedModel`, from `agents.testing`.
- https://openai.github.io/openai-agents-js/guides/testing/: "The SDK provides deterministic, provider-neutral test doubles ..." with `ScriptedModel`.
- https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/rust, section "Testing": "With the `test-util` Cargo feature, you can test your code against a mock client. Queue responses on the mock, and check the requests that it recorded".

Suggested wording:

> OpenAI's Agents SDK has a testing page with a `ScriptedModel`, in Python and TypeScript. Anthropic's Rust SDK page shows a mock client behind its `test-util` feature: you queue responses and check the requests it recorded. We saw no testing section on Anthropic's pages for its other SDKs.

Add the three pages to the front matter and the "Sources" line. Correct the claims sheet, "Could not confirm", second bullet. Both pages could also be rows in "Fakes that ship with a library".

What was checked for the last sentence of the suggestion: the Markdown of the Python, TypeScript, Go, Java, C#, Ruby and PHP SDK pages under `platform.claude.com/docs/en/cli-sdks-libraries/sdks/` has no line with "mock", "fake", "unit test" or "testing". The READMEs of `openai-python`, `openai-node`, `anthropic-sdk-python` and `anthropic-sdk-typescript` have no testing or mocking section (read through the fetch tool).

### M2. The case-study card gives a quotation to the wrong subject

`content/wild.json`, `block-testing-pyramid-agents`, `problem`:

> A team that builds an AI agent wanted tests it could trust. A classic integration test would call a live model, and the post says of that: "It's too expensive, too slow, and too flaky."

The post does not say this of classic integration tests. The sentence is about CI (https://engineering.block.xyz/blog/testing-pyramid-for-ai-agents): "But one thing we don't do is run live LLM tests in CI. It's too expensive, too slow, and too flaky."

Suggested:

> A team that builds an AI agent needed tests for output that changes from run to run. They keep live model calls out of CI, and give the reason: "It's too expensive, too slow, and too flaky."

## Should fix

### S1. Card `surprise`: "not asserting exact outputs" is said about MCP server playback

Current: "What the replay tests check: "We are not asserting exact outputs here. We are asserting tool call sequences and interaction flow.""

In the post this sits in the paragraph on MCP server sessions ("In record mode, we run real MCP servers ... In playback mode, those exact sessions are replayed"), before "We apply the same pattern to the LLM itself."

Suggested: "What they check when they replay recorded tool-server (MCP) sessions: ... They then apply the same pattern to the model." Exam question 11(b) then reads correctly with "their replay tests".

### S2. The model id guarantee leaves out aliases

Rows "Is a model id stable?" and Go deeper "Exact text", item 2. The same page (https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions) says: "This guarantee covers model IDs, not the convenience aliases that the Claude API accepts for some earlier models", and of those: "Each alias points to the most recent dated snapshot for its minor version."

This matters for a replay key: an alias in the request can move to another snapshot while the key stays the same. Add to the table cell: "The guarantee covers model ids, not the short aliases some earlier models have: an alias can move to a newer snapshot."

### S3. "The whole JSON body" does not hold on every API

Go deeper, "What goes in the key": "In: everything that is sent and can change the reply. In practice that is the whole JSON body." The same idea is in the interview answer and recall `r2`.

On Claude via Google Cloud the model is not in the body (https://platform.claude.com/docs/en/build-with-claude/claude-models-on-google-cloud/google-managed): "**Model:** The endpoint URL names the model. In a cURL request, leave `model` out of the body." A body-only key would hit after a model swap. Headers that switch behaviour (beta flags, API version) are also outside the body.

Suggested: "In practice that is the whole JSON body, plus whatever else selects behaviour: on some platforms the model's name is in the URL, and version or beta flags travel in headers. Never the header that holds your key."

The VCR.py row has the same edge: "Every call to one model endpoint is a `POST` to the same address, with the model, the prompt and the tools in the body". Suggested: "On the Claude API, every call is a `POST` to the same address ...". The documented default itself is confirmed: `['method', 'scheme', 'host', 'port', 'path', 'query']`, no body (https://vcrpy.readthedocs.io/en/latest/configuration.html). The Inferred label is right.

### S4. LangChain's page says the opposite about a changed prompt, and the lesson does not say so

https://docs.langchain.com/oss/python/langchain/test/integration-testing: "When you modify prompts, add new tools, or change expected trajectories, your saved cassettes will become outdated and your existing tests will fail." The `vcr_config` shown there sets header and query filters and no `match_on`. With VCR.py's documented default (no body), we infer that a changed prompt would not by itself cause a miss. Not run.

The lesson links this page and quotes the sentence after it. Suggested addition to the VCR.py row: "LangChain's page says tests will fail after a prompt change; check that your match includes the body before you rely on that."

### S5. Absolute wording the evidence does not carry

| Current text | Why | Suggested |
|---|---|---|
| Break it 2: "No unit test could have caught this, and no replay." | A replay test that asserts the person's answer for the recorded ticket would be red on these recordings. What the five tests cannot do is give the rate. | "These tests could not catch it: they ask what the code does with a reply, not whether the reply is right." Check the failure table row "The model sends everything to shipping | No | No" and exam 2's "Wrong if" line against the change. |
| Break it 2: "a hosted model would do far better at this task." | No hosted model was run; the lesson says nothing on the page tells what Claude or GPT would do. | "we would expect a large hosted model to do far better, but we did not run one." Also in exam rubric 9. |
| Exact text: "A hosted API makes no such promise, as the quotation says." | The quotation is about Anthropic's API (and Claude through third-party clouds). | "Anthropic's API makes no such promise, as the quotation says." |
| Secrets: "Every recorder has a filter for it, and none applies it unless you ask." | No source; only VCR.py's docs (and LangChain's config for it) were read. | "VCR.py has a filter for it, and you have to switch it on." |
| Record modes: "since most recorders copy them" | No source. The VCR.py page says only "with the same behavior as Ruby's VCR". | Delete the clause. |
| Go deeper: "A model's API has a contract for the envelope only ... It promises nothing about the content." | Strict tool use and structured outputs constrain the content's shape; the lesson itself names `schema_enforcement_failed`. | "A model's API has a contract for the envelope, and at most for the content's shape (structured output). It promises nothing about whether the content is right." |
| Interview answer: "every prompt edit changes it" | An edit can leave a reply unchanged. | "any prompt edit can change it" |
| Stale table: "The same schedule catches it" (envelope) | A new recording shows a new field only if a reply happens to contain it. | "The same schedule can show it" |

### S6. A front-matter source supports nothing in the lesson

`OpenAI, Evaluation best practices` is in `sources`, but no sentence, the Sources line or a resource uses it. The page does open and the claims sheet's three quotations match. Remove the line, or use it, for example beside "a rate is measured on many inputs": "Evals are structured tests for measuring a model's performance."

### S7. What's new candidate: leave it out

The page is undated and explains how ids have worked since the 4.6 generation; nothing on it shows a change. It is an explanation, and the lesson already has it. House entries do include undated pages marked "this date is when it was read", so if the orchestrator adds it anyway: the quoted substance is accurate (weights fixed; "request router, safety classifiers, and sampling logic"; "minor differences"), the title should say the alias point (S2), and it should not read as a new behaviour.

### S8. Small points

- "Module 12 covers handling personal data in logs and traces": no module 12 lesson is written. `curriculum.json` has `12-production/guardrails-and-personal-data` and `12-production/traces`. Suggested: "Module 12 will cover ...".
- "wrote down which of its checks run on every commit and which do not": the post says "in CI" and "not on every pull request", not "every commit". Suggested: "which of its checks run in CI and which do not".
- Front matter "Pydantic AI, Testing": the page's title is "Unit testing".

## Could not open or check

- Every link and source in the lesson, resources and card opened. None failed.
- Chip Huyen, chapter 4, the text: paid, not opened. The lesson cites the table of contents only and says so. Confirmed there: "4. Evaluate AI Systems", "Design Your Evaluation Pipeline", "Step 1. Evaluate All Components in a System"; also the chapter 1 and 5 parts named in the resource entry. The book's repository README gives "Chip Huyen, AI Engineering. O'Reilly Media, 2025."
- `pytest-recording`'s own default match was not looked up (S4 rests on LangChain's shown config and VCR.py's default). VCR.py was not run.
- READMEs in M1 were read through the fetch tool's extract, not the raw text. SDKs' other repository files were not searched.
- Recorded-reply counts and cell outputs are not claims from a web source and were not re-run. One was checked by reading the data: `AGAIN` equals `RUNS["turns"]["ask"]` on 100 of 100.

## Confirmed as written

- AI SDK: both quotations and `MockLanguageModelV4` in `ai/test`.
- Pydantic AI: all three quotations (the page uses a curly apostrophe in "won't").
- LangChain: "reads responses from an iterator" (in a note lower on the unit testing page), the two masked headers, "Delete the corresponding cassette files ...", "Instead of asserting on exact output strings ...", the three kinds of test.
- VCR.py: all four modes and their quotations, the default mode, the default match list, "`filter_headers` only filters request headers", `before_record_response`.
- Anthropic: the model id and serving infrastructure quotations, the glossary non-determinism quotation, nine stop reason values (`server_timeout` marked beta), the `message_stop` rule, "string match" and "code-graded", "errors in the event stream", "even if the tool failed", the documented tool response.
- The documented tool stream: its 27 `data:` lines match the page block on reading.
- Card: title, author (Angie Jones), date (January 12, 2026), and every other quotation in `built`, `happened` and `surprise`. The post says nothing about the model's name or tool list in the key, as the card says.
- Glossary entries, catch-up `fake-replay-eval` and the summary note: no source claim beyond those above.

## Second check (2026-12-25)

Scope: only the material added after the first check. Quotations were compared on the rendered pages (preview tab, page text).

**No quotation is wrong and no statement is contradicted by its page.** Two wording fixes, both "should fix".

### Should fix

1. **The TypeScript name differs.** Right now row "Fakes in the vendors' own SDKs" says "in Python and TypeScript" and then quotes "An extra model request raises `UnexpectedModelCall`". That is the Python page. The TypeScript page names it `UnexpectedModelCallError` ("The workflow made another model call after the script ended").
   - Right now row, suggested: `OpenAI's Agents SDK, in Python and TypeScript: ScriptedModel. Python page: "An extra model request raises UnexpectedModelCall".`
   - Go deeper table, first cell, suggested: `OpenAI Agents SDK, ScriptedModel (Python: agents.testing. TypeScript: @openai/agents/testing). Quotations are from the Python page`. `ModelStep.raise_error()` and `call.input` are Python names too.
2. **One inference has no label.** "The Rust mock stands in for the HTTP client, below the SDK, so the SDK's own request building runs and you can assert on the JSON that would be sent." The page shows `anthropic::transport::mock::MockHttpClient` and `api.last_request().json()["max_tokens"]`, but does not say which of the SDK's code runs. Suggested: "Going by its module (`transport::mock`) and its example, the Rust mock stands in for the HTTP client ..." with an Inferred claim tag.

### Confirmed

- OpenAI Python page: "Pass one sequence of normalized output items for each expected model call.", "Use `ModelStep.raise_error()` to fail one model call.", `call.input`, `call.tools`, "An extra model request raises `UnexpectedModelCall`", the "Do not use these utilities to test ... provider stream chunks" passage (the quotation stops before the sentence ends, with nothing changed), "the test cannot tell you when a model would choose to request a refund.", "Because `ScriptedModel` supplies the tool call ...", "run each case with a live model", "Repeat each case to measure how often the model meets your expectations.", `agents.testing`.
- OpenAI TypeScript page: "Model quality, instruction following, and tool-selection quality belong in evaluations or tests that use a real model.", `@openai/agents/testing`, `ScriptedModel`.
- Anthropic Rust SDK page: "Queue responses on the mock, and check the requests that it recorded", the `test-util` feature, `MockHttpClient`, one queued message, the assert on `max_tokens`, no stated limits.
- OpenAI evals page: "structured tests for measuring a model's performance" and "Generative AI is variable."
- LangChain integration page: "will fail"; the page shows no `match_on`.
- Block card: "needed tests for output that changes from run to run", the CI quotation, the MCP replay wording and "They then apply the same pattern to the model."
- Resource `openai-agents-sdk-testing`: each sentence of `adds` is carried by the Python page.
