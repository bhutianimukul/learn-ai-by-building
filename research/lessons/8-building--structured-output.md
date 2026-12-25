# Claims sheet: 8-building/structured-output

Stage 1, written 2026-12-25. Every page below was opened on that date with the fetch tool.

**How the pages were read.** Anthropic's doc pages were fetched as Markdown (the address with `.md` added) and came back as the raw page text, so the Anthropic quotations below were copied from the page itself. Every other page (OpenAI, arXiv, GitHub, LinkedIn, Microsoft) was seen **only as a model-written extract** that quotes at most about 120 characters at a time. Those quotations are marked (extract). A checker should confirm each against the page.

## The decision about the model, and how it was reached

The plan says "count failures in 100 runs". No API key was used, so the runs are of a local model.

- **Model.** SmolLM2-135M-Instruct, file `onnx/model_q4f16.onnx`, 117,691,126 bytes: under the 200 MB line, so no `model.lock` was taken. The copy in the browser cache was stored under `resolve/main`, not under the pinned commit. Checked before use: the repository's `sha` from the Hugging Face API is `12fd25f77366fa6b3b4b768ec3050bf629380bac`, the commit pinned in `js/versions.js`; and the SHA-256 of the cached file, computed in the browser, is `9358cd4ce037c304621f8c194a525607ae7c5ea73239fcae4c21bd02f2e34ff7`, equal to the LFS oid of that file at the pinned commit. Nothing was downloaded.
- **Harness.** A script pasted into a page on localhost: Transformers.js 4.3.2, WebGPU, the model's own chat template with its default system prompt, greedy decoding, at most 48 new tokens, one full forward pass per token (no cache). Copy in the session scratch folder (`author-structured-output/harness.js`).
- **Constrained decoding is ours, not a vendor's.** At each step the harness walks every one of the 49,152 token texts through a small grammar for the schema, keeps the tokens that fit, and takes the most likely one. The end token is allowed only when the object is complete. The Python port of that grammar is in `code/_lib/json_runs.py` (`step`, `feed`, `GRAMMAR`), and the lesson's script checks all recorded constrained replies against it.
- **Written down before the runs** (`author-structured-output/prereg.md`): the task, the schema, the validator, the three ways, and three sets: PROBE (10 hand-written messages, used to choose the wording), RUNS (100 messages from 20 templates, not run until the wording was fixed, then each way once), OFF (10 texts that are not support messages, run once at the end).
- **Wordings tried: two**, both on PROBE only, free decoding. `plain` (instructions and two examples in one user message): 10 of 10 invalid. `turns` (the same instructions and examples as earlier user and assistant turns): 0 of 10 invalid, 8 of 10 with the category "shipping". A third wording was written and not run. The rule written beforehand (fewest invalid on PROBE) picks `turns`. An amendment, written before any run on RUNS, keeps both and runs both in all three ways, because the contrast is part of the lesson.

The 135M model is far weaker than any hosted model. The lesson says so wherever a number appears, and gives no number for Claude or GPT.

## Claims and sources

### Anthropic (quotations copied from the raw page)

| Claim in the lesson | Quote | Source |
|---|---|---|
| What the feature is | "Structured outputs make Claude’s responses follow a specific schema, so your code can parse them. They include two features: JSON outputs (`output_config.format`), which set the format of Claude’s response, and strict tool use." | https://platform.claude.com/docs/en/build-with-claude/structured-outputs |
| How to ask | "Send your schema in `output_config.format` with `type: "json_schema"`, and read the JSON from the response." | same |
| Not an absolute guarantee | "In rare cases, a response might not match your schema. On models later than Claude 5.5, a stop reason can tell you when." | same, "How structured outputs work" |
| Check the stop reason | "**Stop reasons:** Check the stop reason before you parse. A refusal or the token limit can end a response early." | same, "Considerations" |
| Some keywords are accepted and not enforced | "**Unenforced values:** The API doesn’t enforce string lengths or some nonstandard keywords. Check these values in your code. The same applies to strict tool inputs." | same |
| Compile step and latency | "**Latency:** The API compiles a JSON output schema before Claude runs, which can add latency for a large schema." | same |
| Extra input tokens | "**Token costs:** Claude automatically receives an additional system prompt that explains the output format. It raises your input token count slightly, and costs tokens like any other system prompt." | same |
| Schemas become grammars; cached 24 hours | "The API compiles JSON schemas into grammars that are cached separately from message content" and "The JSON schema itself is temporarily cached for up to 24 hours since last use for optimization purposes." | same, "Data handling" |
| Not with citations or prefill | "The API returns a 400 error if you enable citations with `output_config.format`." and "**Message prefilling:** You can’t prefill Claude’s response in a request that uses JSON outputs." | same, "Feature compatibility" |
| Thinking is not constrained | "The response schema applies only to Claude’s direct output, not to tool calls, tool results, or thinking. Claude can think freely and still produce structured output in the final response." | same |
| Availability | "Structured outputs are available on every model and eligible for HIPAA readiness." The front matter lists 20 model ids, among them `claude-haiku-5-5` and `claude-fable-5-2` | same |
| Parse only on `end_turn` | "Parse JSON output only when `stop_reason` is `end_turn`, and a strict tool’s input only when it’s `tool_use`. With any other stop reason, the output might not match your schema." | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting |
| Cut off | "A response that is cut off this way has `stop_reason: "max_tokens"` and can stop before it reaches the limit. Its output might be short, empty, or incomplete, and not match your schema." and "Leave room for about twice the output you expect, including thinking." | same, "The JSON is cut off" |
| Refusal | "The response has a 200 status code and `stop_reason: "refusal"`." / "You’re billed for the tokens generated." / "The output might not match your schema, because the refusal message takes precedence over schema constraints." | same, "Claude refuses the request" |
| Made-up values | "Keep the property required, and allow `null` if your input might lack a value for it. Otherwise, Claude might make up a value. Claude might also skip an optional property, even when your input has a value for it." | same, "A value is made up or missing" |
| `schema_enforcement_failed` | "The response has a 200 status code and `stop_reason: "schema_enforcement_failed"`." / "`content` can be empty, and the JSON can be cut short or absent." / "You’re billed for the response." / step 4: "Sending it again might not help if the input lacks a value that your schema requires or is a case that your schema can’t express." | same |
| SDK does not retry it | "At `schema_enforcement_failed`, the SDK doesn’t retry the request." | same |
| Supported and unsupported schema features | "`required` and `additionalProperties` (must be set to `false` for objects)"; unsupported list includes "Recursive schemas that use `$defs` or `definitions`", "`oneOf` (use `anyOf` instead)", "Numerical constraints (such as `minimum`, `maximum`, `multipleOf`)"; "The API accepts `minLength` and `maxLength` but doesn’t enforce them, so check string lengths in your own code." | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules |
| Null instead of optional | "To avoid losing values on any model, it’s good practice to make each property required and to allow `null` for a value that your input might lack." | same, "Property ordering" |
| Key order | "**Required properties:** In JSON outputs, they keep the order of your schema’s `properties`." | same |
| Compile limits | "The only explicit limit is 256 tools with `strict: true` in each request." and "a **compilation timeout of 180 seconds**" | same |
| Compile errors before the model runs | "**429 `rate_limit_error`** with the error code `schema_compilation_rate_limit_exceeded`." | same, "Schema compilation" |
| Strict tool use | "Setting `strict: true` on a tool definition makes Claude’s tool inputs follow your JSON Schema." and "Strict tool use guarantees type-safe parameters when the stop reason is `tool_use`." | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use |
| Stop reasons table | `schema_enforcement_failed`: "In rare cases, the output doesn't match your schema." / "Discard the response, and don't run its tool calls." (this page came back as an extract) | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons |

### OpenAI (all extracts)

| Claim in the lesson | Quote (extract) | Source |
|---|---|---|
| What it guarantees | "Structured Outputs constrains completed, non-refusal model output to your supplied [JSON Schema]" | https://developers.openai.com/api/docs/guides/structured-outputs (page title "Structured model outputs") |
| What is left to you | "Your application still needs to handle refusals, incomplete responses, and API errors," / "and validate any business rules that the schema does not express." | same, introduction |
| How to ask | "In `text.format`, give the format a `name`, put your JSON Schema in `schema`, and set `strict` to `true`." | same, "Step 2" |
| JSON mode is weaker | "While both ensure valid JSON is produced, only Structured Outputs ensure schema adherence." and "JSON mode will not guarantee the output matches any specific schema, only that it is valid and parses without errors." | same |
| Refusals | "Since a refusal does not necessarily follow the schema you have supplied in `response_format`, the API response" / "will include a new field called `refusal` to indicate that the model refused to fulfill the request." | same |
| Cut-offs | "In some cases, the model might not generate a valid response that matches the provided JSON schema." / "or if for example you reach a max tokens limit and the response is incomplete." The example code checks `response.status === "incomplete"` with reason `max_output_tokens` | same, "Step 3: Handle edge cases" |
| Values can be wrong | "Structured Outputs can still contain mistakes." | same, "Handling mistakes" |
| Unrelated input | "The model will always try to adhere to the provided schema, which can result in hallucinations" / "if the input is completely unrelated to the schema." | same, "Handling user-generated input" |
| All fields required, null for optional | "To use Structured Outputs, all fields or function parameters must be specified as `required`." / "To represent an optional value, keep the key in `required` and allow `null` as a value." | same, "Supported schemas" |
| No extra keys | "`additionalProperties: false` to opt into Structured Outputs." | same |
| Limits | "The root schema and each definition have separate limits of 5,000 object properties." / "Schemas support up to 10 levels of nesting." / "All enum values, including `null`, count toward the limit of 1,000 values per schema." | same |
| Key order | "Structured Outputs emits keys in the order they appear in the schema the model receives." | same |
| First request is slower | "the first request you make with any schema will have additional latency as our API processes the schema." | same |
| The mechanism, in OpenAI's words | "Our approach is based on a technique known as constrained sampling or constrained decoding." / "To do this, we convert the supplied JSON Schema into a context-free grammar (CFG)." / "While sampling, after every token, our inference engine will determine which tokens are valid to be produced next" / "We then use this list of tokens to mask the next sampling step," "which effectively lowers the probability of invalid tokens to 0." | https://openai.com/index/introducing-structured-outputs-in-the-api/ , dated August 6, 2024 |
| OpenAI's own numbers (2024, their eval, their models) | "On our evals of complex JSON schema following, our new model `gpt-4o-2024-08-06` with Structured Outputs" "scores a perfect 100%." / "In comparison, `gpt-4-0613` scores less than 40%." / the model alone: "(93% on our benchmark)" | same |
| Limits stated there | "The model can fail to follow the schema if the model chooses to refuse an unsafe request." / "The model can fail to follow the schema if the generation reaches `max_tokens` or another stop condition before finishing." / "For example, the model may still make mistakes within the values of the JSON object" / "Typical schemas take under 10 seconds to process on the first request, but more complex schemas may take up to a minute." | same |

### Open implementations and papers (all extracts)

| Claim | Quote (extract) | Source |
|---|---|---|
| llama.cpp grammars | "GBNF (GGML BNF) is a format for defining formal grammars to constrain model outputs in llama.cpp." / "llama.cpp supports converting a subset of https://json-schema.org/ to GBNF grammars:" / "The JSON schema is only used to constrain the model output and is not injected into the prompt." | https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md (read through raw.githubusercontent.com), heading "GBNF Guide" |
| Grammars can be slow | "Grammars currently have performance gotchas" | same |
| Guided generation as a state machine with an index over the vocabulary | Title "Efficient Guided Generation for Large Language Models", Brandon T. Willard and Rémi Louf, v1 19 Jul 2023. The abstract was summarised, not quoted, apart from "An implementation is provided in the open source Python library Outlines." | https://arxiv.org/abs/2307.09702 |
| Format restrictions can cost reasoning quality | Title "Let Me Speak Freely? A Study on the Impact of Format Restrictions on Performance of Large Language Models", Zhi Rui Tam, Cheng-Kuang Wu, Yi-Lin Tsai, Chieh-Yen Lin, Hung-yi Lee, Yun-Nung Chen, v1 5 Aug 2024, v3 14 Oct 2024. "Surprisingly, we observe a significant decline in LLMs reasoning abilities under format restrictions." | https://arxiv.org/abs/2408.02442 |

### In the wild (both extracts)

| Card | Checked on the company's page | Source |
|---|---|---|
| `linkedin-defensive-yaml-parser` | Title "Musings on building a Generative AI product", Juan Pablo Bottaro and Karthik R., April 25, 2024. "We picked YAML because it is less verbose, and hence consumes fewer tokens than JSON." / "~10% of the time the LLM would make mistakes and often output data that was invalid as per the schema supplied" / "or worse not even valid YAML." / "we ended up writing an in-house defensive YAML parser." / "wrote code to detect and patch these appropriately before parsing." / "We were ultimately able to reduce occurrences of these errors to ~0.01%." / on asking the model again: "adds a non-trivial amount of latency" and "consumes precious GPU capacity due to the additional LLM call." | https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product |
| `microsoft-valid-json-zero-contract` | Title "Separating Deterministic Extraction from AI Inference in Industrial Summarization", Viktor Ciroski, June 19, 2026. "100% of our outputs were valid JSON. 0% met the data contract." / "Not a single output contained all required operational sections with actual content." / "The LLM was producing JSON where required sections were missing their subfields entirely or contained empty arrays." / "over half the fields fell on the deterministic side." / "The modular pipeline brought schema compliance from 0% to 47%." / "These fixes brought compliance from 47% to 73%, then to 100%." / "We ran 15 synthetic shift logs through the evaluation pipeline." / "All evaluation ran against synthetic logs designed to cover structural diversity, not real operational data." The post names no model and no API feature. | https://devblogs.microsoft.com/ise/?p=16680 , which ended at https://devblogs.microsoft.com/microsoft-frontier-company-engineering/separating-deterministic-extraction-from-ai-inference/ |

### Statements labelled Inferred or Not public

- **Inferred:** that Anthropic's JSON outputs remove invalid tokens step by step, as OpenAI describes. Anthropic's pages say schemas are compiled "into grammars" and call it "the same grammar pipeline" as strict tool use; they do not describe the sampling step.
- **Not public:** how often a hosted model's reply fails a schema without the feature today. OpenAI's 2024 numbers are for 2024 models on OpenAI's own eval. No current number was found on either vendor's pages.
- **Not public:** why a response can still fail to match (Anthropic's `schema_enforcement_failed`). The page says "in rare cases" and gives no cause.

### The model

| Claim | Quote | Source |
|---|---|---|
| 135 million weights; far smaller than hosted models | "SmolLM2 is a family of compact language models available in three size: 135M, 360M, and 1.7B parameters." (extract) | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct |
| File and size at the pinned commit | `onnx/model_q4f16.onnx`, size 117691126, LFS SHA-256 `9358cd4c…e34ff7` (extract of the API listing behind the files page) | https://huggingface.co/api/models/HuggingFaceTB/SmolLM2-135M-Instruct/tree/12fd25f77366fa6b3b4b768ec3050bf629380bac/onnx . The lesson's front matter links the files page for the same commit |
| 49,152 tokens | `model.config.vocab_size`, read in the harness | measured |

## What's new candidate

Not added. For the orchestrator, after the claim check:

```json
{"date": "2026-12-21", "title": "A new Claude stop reason for output that could not match its schema",
 "what": "Anthropic's release notes for 21 December 2026 say that, in rare cases on models later than Claude 5.5, a response with structured outputs or strict tool calls can stop with the new stop reason schema_enforcement_failed. The troubleshooting page's advice: discard the response, send the request once more, then check that prompt and schema ask for the same keys and values, and then log it or hand it to a person.",
 "why": "Schema-constrained output is often described as a guarantee. The vendor's own pages list several ways a reply can still fail to fit, among them a token limit, a refusal and this one. Code that parses without reading the stop reason is wrong on all of them.",
 "solidity": "Shipped", "lessons": ["8-building/structured-output"],
 "source": "https://platform.claude.com/docs/en/release-notes/overview"}
```

Dated from the release notes (entry "December 21, 2026", read as an extract on 25 December), after the claim check found it.

## After the claim check and the runner recording (25 Dec 2026, evening)

### Claim check (`8-building--structured-output--check.md`): what was applied

All eight "must" and all eight "should", with these notes.

- **M1.** Evidence read by me, raw page: https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models . "This page covers Claude Mythos Preview and every model with a version number of 5.5 or lower, such as Claude Haiku 5.5 and Claude Fable 5.2." / "These models don’t return `schema_enforcement_failed`." / "Structured outputs don’t guarantee the capitalization of string `enum` and `const` values." / "The response completes normally, with no error and no special `stop_reason`." Applied: a new table row, the "exits" bullet, the enum design bullet, two interview answers, exam rubric 1, the page in the front matter and as a resource (`anthropic-structured-outputs-earlier-models`).
- **M2.** Same page: "Changing only `description` fields doesn’t." The bugs table now gives both cases.
- **M3, M4, M5.** Reworded as suggested. The OpenAI launch post's sentences about finite state machines were taken from the check file, not read again by me.
- **M6.** Both drawings and both aria-labels now say "fits the schema", in the lesson and in the summary note.
- **M7.** The card's text had already been changed by someone else to "The chat model behind the lessons' small-model runs and recordings…", which is true here. Only its `lessons` list was extended.
- **M8, S1.** The candidate above was rewritten and dated from the release notes, which I read as an extract.
- **S2.** All five wordings changed; the two glossary entries were re-added.
- **S3, S5, S6, S8.** Applied as suggested. The union-type limit (16) and "Each property that allows `null` counts toward the limit on union types" are on the earlier-models page.
- **S4.** Five of the six applied as suggested. The sixth, "A stronger model often does", is now "A stronger model may", followed by what the larger model's recording shows.
- **S7.** Applied. Read by me as an extract: https://blog.dottxt.ai/say-what-you-mean.html , Will Kurt, "our results did not match those found in the paper". Added to the front matter and as a resource (`dottxt-say-what-you-mean`). The page's date was not in the extract.
- **Case-study cards.** The LinkedIn sentence about prompt hints and the Microsoft sentence "The JSON parsed every time." were taken from the check file.

Nothing in the check was left unapplied.

### The larger model, on a GitHub runner

Plan written before the replies: `author-structured-output/prereg-runner.md` in the session scratch folder. Job: `recordings/structured-output-ask.json`, GitHub run 51791960179. Replies file, top-level fields: model HuggingFaceTB/SmolLM2-1.7B-Instruct, revision 31b70e2e869a7173562077fd711b654946d38674, dtype q4f16, greedy, `@huggingface/transformers 4.3.2`, machine "GitHub Actions runner, CPU (AMD EPYC 9V45 96-Core Processor, 4 threads)", date 2026-12-25. 220 replies, none cut off.

| Prompt (100 messages, ask only, runner) | Invalid | Valid, a value wrong | All right |
|---|---|---|---|
| plain | 0 | 76 | 24 |
| turns | 1 | 67 | 32 |

The one invalid reply: `turns`, message `ship3e`, category `"urgent"`. Per field, right among valid replies: plain category 48, order_id 79, urgent 79; turns category 49, order_id 99, urgent 61. PROBE: plain 0 of 10 invalid, 4 right; turns 1 of 10 invalid (category `"delay"`), 3 right.

**What this contradicts in the first draft.**
- "Asking depends on the wording" (100 invalid against 3) holds for the 135M model only. The larger model wrote 0 and 1 invalid replies with the same two prompts. The lesson now says so under the second table.
- "Retrying fixed nothing here" read like a finding about retries. By the rule fixed beforehand (under 10 invalid first replies: no conclusion) the larger model cannot test retries either: one failure in 200. The lesson now says that the retry result is a fact about a very weak model, and that this recording does not show whether retries work.
- The Predict reveal said a strong hosted model "gets far more values right" with no source. It now cites the larger model's 32 of 100 and says no hosted model was measured.

**Constrain row.** Decision by the orchestrator: `tools/record.mjs` gets no grammar support. The lesson says the constrained numbers are the small model's alone.

**Retry job.** `recordings/structured-output-retry1.json` has two items: `turns-ship3e` (the only invalid reply on the 100 messages) and `probe-turns-6`. No `plain` reply needed a retry. The lesson states the first reply and what the retry returned, in Go deeper ("Why the retries fixed nothing, and when they do"); see "Retry result" below. It does not change the conclusion, which the plan fixed at "too few to say".

**Retry result (GitHub run 51794198118, 2026-12-25, runner CPU AMD EPYC 9V74 80-Core, 4 threads; the first replies came from an EPYC 9V45).** `turns-ship3e`: `{"category": "billing", "order_id": null, "urgent": true}`: valid, category wrong (gold `shipping`). `probe-turns-6` ("Order D7702 is three days late."): `{"category": "billing", "order_id": "K2210", "urgent": true}`: valid, and an exact copy of the first example's answer. The lesson quotes the first in Go deeper. The second was a probe message and is not used in the lesson.

**Other changes for length.** The sentence "47 say `null`…" left the Predict reveal; the type-checker comparison moved from The idea to Go deeper; the "whole only by luck" paragraph moved from Experiment 1 to In real models. Core is about 1,750 words without code, which I estimate at 20 to 21 minutes. If the walk-through measures over 20, the next cut is item 4 of Play.

**Library.** `code/_lib/json_runs.py` gained `RUNNER`, `RUNNER_PROBE` and `RUNNER_MODEL` (now about 318 KB). A new plain cell, `d2c-runner`, prints the larger model's counts. The full script asserts them and passed.

**For the builder.** The runs viewer covers the browser recording only. If the larger model's table is to be browsable, it needs its own labelled view; the spec above does not ask for it.

## Widget and flow spec

File: `widgets/structured-output.js`. It defines one element, `<json-lab>`, with two views, and registers the flow `constrained-steps`. **No model is loaded anywhere.** The toy view computes from the reader's settings. The runs view shows the recording and must say so.

### Data

**Toy.** Copy `VOCAB`, `TOY` (both models, `chatty` and `unwilling`) and `TOY_VALID` from `code/_lib/json_runs.py` as constants, and re-implement `fits`, `allowed`, `mask` and `generate` exactly as there:

- `fits(text)`: some string in `TOY_VALID` starts with `text`.
- `allowed(text)`: every token of `VOCAB` except `<end>` for which `fits(text + token)`; plus `<end>` when `text` is in `TOY_VALID`.
- one step: `probs` = the row of `TOY[model]` for the last token (`""` at the start), 0 for tokens not in the row; with the grammar on, `kept` = the sum of `probs` over the allowed tokens, then every other token becomes 0 and the allowed ones are divided by `kept`; the pick is the highest, and on a tie the first in `VOCAB` order.
- the loop stops on `<end>` (stop `end`) or when `max` tokens have been written (stop `max_tokens`).

**Recording.** The runs view needs, for each of the 100 `INPUTS`: `text`, `gold`, and for each of the six rows (`plain` or `turns`, by `ask`, `retry`, `constrained`) the run as stored in `RUNS`. Many replies are identical, so a string table keeps it small. A few lines of standard-library Python can write it from the library (`import json_runs`, then `json.dumps` of `INPUTS` and `RUNS`); embed the result in the widget file as a constant. The validator is re-implemented in JavaScript with the same six rules and the same messages as `problem()` in the library: not JSON; not an object; keys not exactly the three; category not one of the four; `order_id` not `null` and not `^[A-Z][0-9]{4}$`; `urgent` not a boolean. `verdict` is `invalid`, else `correct` when all three values equal `gold`, else `wrong`.

### `<json-lab id="lab">` (the toy, in Play)

- A header line, always visible: "A toy model: a lookup table with numbers we chose. It is not a recording of any model."
- Controls: **Model** (`chatty`, default, or `unwilling`), **Grammar** (off by default, because the first thing the lesson asks is to press Generate with it off), **Max tokens** (a number from 1 to 12, default 12), and a **Generate** button.
- Output after Generate: the text as token chips; then three lines: "stopped by: end" or "stopped by: the token limit"; "json.loads: ok" or the reason it fails; "fits the schema: yes" or "no". Under it a small table, one row per step: the token taken, the share of the model's probability on allowed tokens (grammar on only), how many tokens were allowed.
- `value`: `"<model>|<on or off>|<max>"`, default `chatty|off|12`. Fires `input` (bubbling) when a control changes and when Generate is pressed, so the flow redraws. The first click or key press in the element counts as play.
- Narrow layout (under 560 px): controls stack, chips wrap.

Expected results, for the builder to verify:

| Value | Text | Stopped by | JSON? |
|---|---|---|---|
| `chatty|off|12` | `Sure!{"urgent": yes}` | end | no (two faults: the words before `{`, and `yes`) |
| `chatty|on|12` | `{"urgent": true}` | end | yes |
| `chatty|on|4` | `{"urgent": true` | the limit | no |
| `chatty|on|5` | `{"urgent": true}` | the limit | yes, by luck: the end token was not written |
| `unwilling|off|12` | `Sorry.` | end | no |
| `unwilling|on|12` | `{"urgent": false}` | end | yes |

Shares kept, grammar on: `chatty` 0.3, 1, 1, 0.5, 0.9, 0.8 (tokens `{"`, `urgent`, `":`, ` true`, `}`, `<end>`); `unwilling` 0.05, 1, 1, 0.75, 1, 1 (the value is ` false`, 0.4 ÷ 0.75 = 0.533 against ` true` 0.467).

### `<json-lab id="runs" view="runs">` (the recording, in The idea)

- A header line, always visible: "Recording: SmolLM2-135M-Instruct, run in a browser on 25 December 2026, greedy, at most 48 new tokens. Not Claude or GPT. The grammar was applied by this course's own code."
- Two selectors: **Prompt** (`plain`, `turns`; default `turns`) and **Way** (`ask`, `validate and retry`, `constrain`; default `ask`).
- A grid of 100 squares in the order of `INPUTS`. Each square shows the verdict by a mark as well as a colour: `✕` invalid, `≈` valid with a value wrong, `✓` all right. Each has an accessible label such as "message 6: invalid".
- A line of counts: "invalid n · valid, a value wrong n · all right n · model calls n".
- Clicking or focusing a square opens a detail panel: the message; what it really says (`gold`); the reply in monospace with `↵` for line breaks; the validator's line, or "fits the schema"; for a valid reply, a tick or cross per field. For `retry`, every attempt with its validator line. For `constrain`, the tokens as chips with the share kept under each; a chip with a share under 0.5 is highlighted and shows "the model wanted: X" from `wanted`.
- Narrow layout: the grid stays 10 by 10 with smaller squares; the detail panel goes under it.

Expected counts (invalid, wrong, right, calls): plain ask 100, 0, 0, 100 · plain retry 100, 0, 0, 300 · plain constrain 0, 97, 3, 100 · turns ask 3, 90, 7, 100 · turns retry 3, 90, 7, 106 · turns constrain 0, 91, 9, 100. The three invalid `turns` replies are messages 6, 81 and 82 counted from 1 (indexes 5, 80, 81). Message 6 under `constrain` has two highlighted chips, `hip` (wanted `usp`) and `ping` (wanted `",`).

### Flow `constrained-steps`

Input: the value of `#lab`. With no value use `chatty|on|12`. A value that does not parse: `throw new Error('Set the model, the grammar and the limit in the box above.')`.

Layout, wide: on top the text so far as chips (`data-id` `text`); in the middle one bar per token that has a probability above 0 at this step, labelled with the token and its number (ids `bar-<index in VOCAB>`); at the bottom one line with the share kept. Narrow: the same, stacked, bars horizontal. Keep ids stable so that a bar shrinks to nothing when it is masked and the others grow.

Steps, for each turn of the loop:

- Grammar off: one step. The bars are the model's probabilities, the highest is marked. Caption: "The model's favourite is `X` (p). Nothing checks it."
- Grammar on, and only one token is allowed, and the model gave it 1.0: one step. Caption: "Only `X` fits, and the model agrees."
- Grammar on otherwise: two steps. (a) The model's probabilities. Caption: "The model's probabilities after `<text>`." (b) The masked bars: removed tokens at 0 and struck through, the rest at their new values, the pick marked. Caption: "The grammar allows `A`, `B`. The rest get 0." `why`: "The model had put <kept> of its probability on allowed tokens." `data` for a step holds, per bar key, `{token, model: p, allowed: true or false, after: q}`.
- Last step: the finished text, the stop reason, and whether it is JSON and fits the schema. When the limit ended it: caption "Stopped by the limit. Every token was allowed, and this is not JSON." or, when the text happens to be whole, "Stopped by the limit before the end token. Whole only by luck."

Questions (asked before the step is drawn; never put the answer in the step before):

1. Grammar on, first token, before step (b). `chatty`: "The toy wants `Sure` (0.6). Which token does the grammar allow at the start?" choices `Sure`, `{"`, `!`, `urgent`; accept `{"`; reveal "Every valid text starts with `{\"`. The toy gave it 0.3, so 70% of its probability is removed." `unwilling`: the same question with "`Sorry` (0.95)" and the reveal "The toy gave `{\"` 0.05. The grammar turns a refusal into the start of an object."
2. Grammar on, the value step, before step (b). `chatty`: "` yes` (0.5) is removed. ` true` had 0.3 and ` false` 0.2. What is ` true` after the mask?" kind number, accept 0.6, tolerance 0.005; reveal "0.3 ÷ 0.5 = 0.6. The two that remain keep their ratio and add up to 1." `unwilling`: "` yes` (0.25) is removed. ` false` had 0.4 and ` true` 0.35. What is ` false` after the mask?" accept 0.533, tolerance 0.005; reveal "0.4 ÷ 0.75 = 0.533."
3. Grammar off: one question before the last step. "Will `json.loads` accept this text?" choices yes, no; accept no; reveal for `chatty`: "No. It starts with words, and `yes` is not a JSON value." For `unwilling`: "No. `Sorry.` is not JSON at all."

If the limit stops the run before a question's step, that question is simply not asked.

### Not in the spec, on purpose

No live local model. The recording took a harness with its own decoder, and the page does not need it. If a later stage wants a live box, `localModel.next('chat', …)` gives the logits that a mask needs, but the pinned chat model is not in the cache under its pinned address (see Notes), and that would be a 118 MB download for the reader.

## Numbers and outputs quoted in the prose

All from `code/_lib/json_runs.py`. `code/8-building/structured-output.py` asserts the main ones and was run once from a terminal: "All checks passed."

| Where | Number or output |
|---|---|
| Predict | `turns`, constrained: 0 invalid, 9 right, 91 valid and wrong. All 100 say `shipping`. Free, the same prompt: 97 valid, 7 right. (The sentence "47 say `null`…" is no longer in the lesson) |
| The idea, toy table | after `{"urgent":` the toy gives ` yes` 0.5, ` true` 0.3, ` false` 0.2; after the mask 0, 0.6, 0.4 |
| The idea, table; step 4 output; summary note | invalid, wrong, right, calls: plain ask 100, 0, 0, 100 · plain retry 100, 0, 0, 300 · plain constrained 0, 97, 3, 100 · turns ask 3, 90, 7, 100 · turns retry 3, 90, 7, 106 · turns constrained 0, 91, 9, 100 |
| The idea | "from 100 to 3"; "206 extra calls" (200 + 6); both layouts tried on ten other messages first (PROBE: plain 10 of 10 invalid, turns 0 of 10) |
| Step 1 output | `''` → `['{"']`; `'{"urgent":'` → `[' true', ' false']`; `'{"urgent": true'` → `['}']`; `'{"urgent": true}'` → `['<end>']` |
| Step 3 output | off: `Sure!{"urgent": yes}`; on: `{"urgent": true}`; limit 4: `{"urgent": true`, stop `max_tokens` |
| Break it 1 | limit 20: 82 valid, 18 invalid (the cell prints `{'invalid': 18, 'wrong': 78, 'correct': 4}`). The 18 are the replies with an order number, cut just after it. An order number takes five more tokens than `null` (a reply is 20 tokens with `null` and 25 with a number, one reply 26, the end token not counted) |
| Break it 2 | 40 of 40 replies carry an order number, all `K2210`. With `null` allowed the same 40 messages got `null` 35 times and `K2210` 5 times |
| In real models | 3 right against 9 with the grammar on, by prompt |
| In real models, OFF | free: 6 of 10 valid tickets, 4 not; constrained: 10 of 10 valid, all `shipping`, 2 with `K2210`. "Who are you?" → `"Hugging Face"` free. The translation request: lowest share kept 0.0002, printed as 0.0 |
| Go deeper, state machine | 260,000 order numbers (26 × 10,000, ours); all 200 constrained replies accepted by `GRAMMAR` |
| Go deeper, tokens | 49,152 tokens; run 3 has 26 tokens for 62 characters; `shipping` is `sh` + `ipping`; each digit one token |
| Go deeper, forced | plain: 100 of 100 runs have a step under 0.5 (after `{` the model wanted a line break; before `}` it wanted `,`); turns: 4 of 100. First plain run: steps 0, 1, 25, 26. Run 5 (`turns`): `hip` wanted `usp`, `ping` wanted `",`, shares 0.001. Two of the three repaired replies became fully right |
| Go deeper, retries | plain: 68 of 100 messages got the same reply three times; output tokens 4,707 for `ask` and 14,054 with retries. turns: 3 retried, 0 fixed, 2 repeated word for word |
| Go deeper, repair | 25 of 100 plain replies become valid when unknown keys are dropped; 0 of them right; the other 75 were cut off at 48 tokens |
| Go deeper, JSON mode | the three invalid `turns` replies: `"suspension"`; `"order_id": "1188"`; no `urgent` key. All three parse |
| Go deeper, decoders | the same decoder twice: 100 of 100 identical. The earlier decoder without a cache: 5 of 100 different. In 4 of the 5 the order number differs: `bug4d`, `ship3d`, `bug4e` (`null` from the earlier decoder, `K2210` recorded) and `ship5b` (`W3411` and no `urgent` key from the earlier one, `null` recorded). The fifth, `bug4b`, differs only in a missing `urgent` key. The earlier decoder's replies count 4 invalid, 88 wrong, 8 right; the recorded ones 3, 90, 7. Recomputed in the walk-through from `author-structured-output/loop-decoder.json` |
| Go deeper, the unwilling toy (moved from Play in the walk-through) | grammar off: `Sorry.`; grammar on: `{"urgent": false}`; share kept at the first step 0.05 (`Sorry` 0.95, `{"` 0.05) |
| Go deeper, the larger model (table moved from The idea in the walk-through) | runner, ask only: plain 0, 76, 24; turns 1, 67, 32. The Predict reveal quotes "1 invalid reply in 200" and "at most 32 of 100" |

## Could not confirm

- **Anything about Claude or GPT on this task.** No key was used. The two request bodies in "The request, in both dialects" were written from the documented field names and were not sent. Their model ids are left as placeholders on purpose.
- **Every OpenAI, arXiv, GitHub, LinkedIn and Microsoft quotation** was seen only as a model-written extract (see the top of this file). The long OpenAI quotation about unrelated input ("The model will always try to adhere … unrelated to the schema.") was returned as two fragments and joined here; a checker should confirm that they are one sentence.
- **OpenAI's `incomplete` status.** The extract says the example code checks `response.status === "incomplete"` with the reason `max_output_tokens`; the prose sentence around it was not returned. The lesson's table says "marked `incomplete`, with the reason `max_output_tokens`".
- **That OpenAI has no equivalent of `schema_enforcement_failed`.** The lesson says only "We found no equivalent on the page". The last 56,000 characters of the guide were read through one targeted extract, not in full.
- **The 2024 OpenAI numbers** (under 40%, 93%, 100%) are from the launch post and are labelled as 2024 models on OpenAI's own test. Whether "93%" is the model with a schema in the prompt or with function calling is not clear from the extract; the lesson says "without the constraint".
- **That the recording reproduces elsewhere.** One machine, one browser, WebGPU, the q4f16 file. The same decoder gave identical replies on a second pass; a second decoder did not (5 of 100). The lesson says so.
- **Why the 135M model answers `shipping` for every message with the `turns` prompt, and `billing` with the `plain` one.** Not investigated. The lesson reports it and draws no conclusion from it beyond "the model is weak".
- **Tam et al.** Only the title, authors, dates and one sentence of the abstract were seen. The lesson quotes that sentence and calls it one study of 2024 models.
- **Willard and Louf.** Only the title, authors, dates and a summary of the abstract were seen. The lesson's description of the index is from that summary.
- **The llama.cpp page** is cited in the front matter and resources only; no sentence of the lesson rests on it alone.
- **No Karpathy video chapter** matches this lesson, so none is linked.
- **The Microsoft post's address.** `devblogs.microsoft.com/ise/?p=16680` ended at the longer address, which the card uses.

## Notes for later stages

- **Disk.** At the end of this stage `df` showed about 220 MB free on the data volume, down from 2.1 GB half an hour earlier. This stage wrote under 1 MB. Something else is filling the disk.
- **Builder.** One new shared file: `code/_lib/json_runs.py` (about 290 KB; the same order of size as `reasoning_runs.py`). It was written by a script from the downloaded recording, not with the Write tool, because the data cannot pass through an editor by hand. Cells load it with `uses="json_runs"`. It defines working versions of `allowed`, `mask`, `generate`, `verdict`, `count`, `step` and `feed`, which the reader then redefines. `s3-loop` needs `s1-allowed` and `s2-mask`.
- **Builder.** Every cell was run from a terminal in the page's order (library, needed solutions, code, check). Solutions pass. Starters fail with `NameError: name '____' is not defined`, which the Code along intro explains. For each checked cell the likely wrong answers were tried and each hits a message that names the mistake: `s1-allowed` (4 wrong answers), `s2-mask` (4), `s3-loop` (4), `s4-count` (5), `d1-step` (2), `d2-forced` (1), `d3-repair` (3). One cell, `b2-cell`, was also run in the page in the browser, and the lesson rendered with 13 cells, 3 questions, 3 hand notes, 4 catch-up cards and both case-study cards. Please run the rest there.
- **Builder.** `s4-count` wraps its print loop in `try … except ValueError`, so that a `verdict` that parses before validating reaches the check's message instead of a raw `JSONDecodeError`.
- **Builder, the chat model in the cache.** The pinned SmolLM2-135M-Instruct file is in the browser cache under `resolve/main/…`, not under the pinned commit's address, so `localModel.cached('chat')` says false and `load('chat')` would download 118 MB again. The file is the pinned one (same SHA-256). This stage loaded it with `revision: 'main'` in its own harness. This is a note about the cache on this machine, not a bug in the site.
- **Walk-through.** The core is about 1,730 words without code, plus a 260-word introduction, four Code along cells, two experiments, the toy box, the flow and the runs viewer. Honest estimate: 20 to 22 minutes. First cuts if it runs over: the third paragraph of Experiment 1's explanation ("whole only by luck") can move to Go deeper; then item 4 of Play (the `unwilling` toy), which the flow also covers.
- **Walk-through.** Predict depends on the reader not having seen the table. The introduction gives no number for that reason.
- **Walk-through.** About a dozen small replacements in the lesson were made with two short scripts early on (one sentence about the cut, three run indexes, two curly apostrophes inside quotations, the 2024 OpenAI sentence, the model ids in the request bodies, the `try` around the print loop of `s4-count`). Everything after that used the Edit tool. The file was run through the cell runner afterwards.
- **Claim check.** Anthropic's quotations contain curly apostrophes (’) as on the page. The weakest claims: the two "we found no …" statements in the dated box, and the sentence that joins two OpenAI fragments. `content/catchups/json-schema.md` is new and points at `0-start/agent-loop-in-40-lines~step-2-describe-a-tool-and-watch-the-model-ask`, the section the glossary entry already uses.
- **Claim check, private words.** Four recorded replies in `json_runs.py` contain the string `email@gmail.com`. The model made it up as a placeholder value. It is not anyone's address. The lesson's prose does not quote it. If the publish scan objects, the orchestrator decides.
- **Exam.** Question 9 is the one the lesson cannot answer. Question 12 is the cumulative trace. Questions 2 and 3 apply the mask and the `allowed` rule to new numbers and a new vocabulary; question 3 needs "a token can cross a boundary", which is in Go deeper. Question 8 needs the counts for the ten off-topic texts, which are in the prose of "What a schema does to …".
- **Orchestrator.** Added through `tools/add.py`: five glossary entries (`structured-output`, `constrained-decoding`, `output-grammar`, `json-mode`, `validator`), eight resources, two case-study cards (`linkedin-defensive-yaml-parser`, `microsoft-valid-json-zero-contract`). `research/in-the-wild.md` lists them as B27 and B51; B27 also fits later lessons on latency and evals. The front matter has `moving: true`. `model.lock` was never taken: the model is under 200 MB. The downloaded recording and the harness are in the session scratch folder under `author-structured-output/` (`recording.json`, `harness.js`, `prereg.md`, `make_lib.py`).
- **Next lessons.** Tool calling and retries are only pointed to. The off-topic experiment and the `kept` share are natural material for `8-building/tool-calling` (strict tools) and module 11 (scoring values per field).
