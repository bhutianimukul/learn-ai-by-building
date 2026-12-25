# Claim and link check: 0-start/run-a-tiny-model

Checked 25 December 2026. Pages and raw files were fetched with `curl` and searched for the quoted words; the arXiv paper was read from arXiv's HTML version; `bbycroft.net/llm` was read in the preview browser. Line numbers refer to `lessons/0-start/run-a-tiny-model.md`. Numbers measured on the local model were not re-measured (that is the builder's job).

## Must fix

**M1. GPT-6.3 Astra does not give you `top_logprobs` (lines 586, 595, 599).** The lesson presents OpenAI's option as usable today. The newest and the other reasoning models reject it.
- GPT-6.2 Astra guide: "**Unsupported parameters:** When migrating Chat Completions requests, omit `temperature`, `top_p`, `logprobs`, and `top_logprobs`. For Responses requests, omit `temperature`, `top_p`, and `top_logprobs` and remove `message.output_text.logprobs` from `include`." https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md
- The GPT-6.3 guide says to keep "most other API settings" from 6.2 Astra. https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra.md . The 6.3 model page offers efforts `low` to `max`, no `none`.
- GPT-6 family guide: "When reasoning effort is not `none`, remove `temperature`, `top_p`, and `top_logprobs`." It says GPT-6 Astra and GPT-6.1 Sol do not support `none`; GPT-6.1 Terra, GPT-6 Sol and GPT-6 Luna do. https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md
- Suggested text: "`top_logprobs` (0 to 20) works only with reasoning turned off, on models that allow that, such as GPT-6 Luna and GPT-6.1 Terra. The flagship GPT-6.3 Astra does not offer it." (The statement about 6.3 rests on the 6.2 guide plus the "keep other settings" line; no page says it in one sentence.)

**M2. Gemini: Google says 3.x models return no logprobs (line 596).** "We did not confirm which current Gemini models accept it" can now be answered in part. On Google's AI developer forum, a reply marked as Google staff, dated 5 August 2026: "This is currently WAI, logprobs are no longer returned for 3.X models" (WAI means working as intended). https://discuss.ai.google.dev/t/missing-logprobs-support-in-the-newest-gemini-models-3-1-pro-3-6-flash-on-vertex-ai-and-ai-studio/176557
- For Gemini 4 (Carbon, Neon, Helium, Hydrogen) I found no statement either way. Their model pages do not mention logprobs.
- The API reference still lists `responseLogprobs` and `logprobs` with the quoted words, so keep the quote but add the limit.

**M3. "So the most you can see through an API today is the top 20" (line 599).** Follows from M1 and M2. Claude shows none, Gemini 3.x shows none, OpenAI's flagship shows none. Say "where an API shows them at all, it shows at most the top 20, usually on older or non-reasoning settings". The same "OpenAI and Google document options" sentence on line 586 needs "on some models".

## Should fix

**S1. Claude logprobs are documented as unavailable on one endpoint (lines 586, 597; claims sheet 3.3 and 6).** Anthropic's OpenAI-compatibility page lists `logprobs` "Ignored", `top_logprobs` "Ignored", `seed` "Ignored", and the response field `logprobs` "Always empty". https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk . This is stronger than "Inferred by absence". It covers the compatibility layer; the Messages reference itself still just lists no such option (confirmed: no "logprob" anywhere on it).

**S2. The sampling dials: add what Anthropic and OpenAI actually say (lines 601 to 607).**
- Same Anthropic page: "On Claude 4.7 and later models and Claude Mythos Preview, a `temperature` below 1 or a `top_p` other than `0.99` returns a 400 error. Omit both fields."
- OpenAI's guides (M1) say to omit `temperature` and `top_p` on GPT-6.2 Astra, and on the GPT-6 family when reasoning is not `none`. Line 605 alone suggests the dial still works on the newest OpenAI models.

**S3. "Reads at most 1,050,000 tokens" for GPT-6.3 Astra (line 618).** 1,050,000 is the context window (input plus output). The model page also says "Maximum input tokens: 922,000". Use 922,000, or retitle the column "Context window". https://developers.openai.com/api/docs/models/gpt-6.3-astra.md

**S4. `stop_reason` has more values than three (lines 587, 840 to 846).** The reference also lists `tool_use`, `pause_turn`, `refusal`, `model_context_window_exceeded` and `schema_enforcement_failed`. "Among others, `end_turn`…" and "Three stop rules you will meet first" would be accurate.

**S5. "One browser maker now ships a model with the browser itself" (line 631), and the card's "A language model that comes with the browser".** Google's page says the opposite of bundled: "While the API is built into Chrome, the model is downloaded separately the first time an origin uses the API." Say "builds a model API into the browser; the browser downloads the model when a page first asks". The card's own quote is right.

**S6. `run.c` does not send all the tokens each time (line 909).** Its loop calls `forward(transformer, token, pos)` with one token, and the rest is cached inside. Calling it "your step 3" is fair, but add "(it passes only the newest token, because it caches the rest; see Go deeper)". Without that it contradicts "ALL the tokens so far go in, every time".

**S7. GPT-6.3 Astra price (line 623).** $8 and $40 are the short-context rates. The page says: "Above 272,000 input tokens, long-context rates apply" ($16 input, $60 output). Claude Fable 5.2 has one rate across the window (pricing page). Add "for prompts under 272,000 tokens".

## Could not open

None. Every link in the lesson, front matter, its resources and the case-study source returned 200. Two redirect (not broken, worth updating): Anthropic models overview now lives at `/docs/en/models/overview`; OpenAI "create a response" now at `/api/reference/resources/responses/methods/create`.

## Claims with no source

| Where | Claim | Note |
|---|---|---|
| Line 517 | "the same model on different hardware can differ in the last digits" | Common knowledge; the only support is the site's own 66.7/67.5 measurement (line 855) |
| Line 832 | "Real servers ... keep the intermediate results" (KV cache) | Standard; module 7 covers it |
| Line 873 | Greedy "tends to be dull and to loop" | Common knowledge; no source in the lesson |
| Wild card, problem | "every site that does so costs the visitor another download" | No source on the card or claims sheet |
| First-visit "about 23 MB" (line 61) | Comes from `js/local-model.js` (`mb: 23`, its own measurement); the progress-bar `bytes` value there is 20.6 million. Not re-measured |

## Claims table

| Claim | Source opened | Result |
|---|---|---|
| TinyStories: title, authors Ronen Eldan and Yuanzhi Li, Microsoft Research, arXiv 2305.07759, v1 12 May 2023, v2 24 May 2023 | arxiv.org/abs and /html | OK |
| Both abstract quotes (line 663) | abstract | OK, word for word |
| "we use GPT-Neo tokenizer but only keep the top 10K most common tokens" | paper footnote | OK |
| Paper showed: models under 10M parameters, or with one transformer block, write fluent, consistent stories | abstract | OK |
| Models are named TinyStories-1M/3M/9M...; sizes "roughly 1M and 35M", 1 to 8 layers | paper | OK |
| TinyStories-3M card: no parameter count, no licence | README.md, readme.md, API (`cardData` absent) | OK, neither file states one |
| config: 8 layers, hidden 128, vocab 50,257, eos 50256, window 256 | config.json | OK |
| 8,278,400 parameters | arithmetic redone from config | OK: 6,432,896 + 262,144 + 8×197,888 + 256 = 8,278,400 |
| 3,125,504 with a 10,000-row table | arithmetic | OK. The "3M" explanation is correctly marked as the author's |
| `pytorch_model.bin` 66,708,541 bytes cross-check | HF API | OK |
| Full file 41.7 MB, quantized 17 MB | HF API: 41,719,328 and 17,016,545 | OK |
| SmolLM2: quote on 2 trillion tokens, Apache 2.0, about 135M | card, API (134,515,008) | OK. The quoted sentence goes on: "along with new filtered datasets we curated" |
| Transformers.js quotes (ONNX Runtime, CPU via WASM, `device: 'webgpu'`) | docs page | OK |
| DeepSeek-V4.1-Flash about 763 billion, 1M, MIT | HF API (763,205,315,794), config (1,048,576), card | OK. Count is from file metadata; the card states none |
| Kimi K3.1 Pro about 2.8 trillion, 1M, own licence | card ("2.8T", 1048576), API (2,780,110,363,392) | OK |
| "several hundred thousand times" | 2,780,110,363,392 / 8,278,400 ≈ 336,000 | OK |
| Claude Fable 5.2: 1M, $8 / $40 | models overview | OK |
| GPT-6.3 Astra: 1,050,000, $8 / $40 | model page | See S3, S7 |
| Gemini Carbon 1M | models page; model page (1,048,576, input and output together) | OK |
| Closed models' parameter counts not public | none found on the vendor pages opened | OK |
| 256 tokens in this page | `js/local-model.js` `MAX_CONTEXT` | OK |
| OpenAI `top_logprobs` quote, `include` value | API reference | OK quote; see M1 |
| OpenAI `temperature` 0 to 2 and "omit ... require the default of 1" | API reference | OK quote; see S2 |
| OpenAI reference lists no `seed` | API reference | OK (word absent) |
| OpenAI "each text generation request is independent and stateless"; "billed as input tokens" | conversation state guide | OK, both |
| Google `responseLogprobs`, `logprobs` 0 to 20 | generate-content reference | OK quote; see M2 |
| Google `temperature` "silently ignored on Gemini 3.6 Flash and newer" | same | OK. Gemini 4 migration pages agree |
| Google `seed` quote; stop sequence not included | same | OK |
| Anthropic Messages: no `temperature`, `top_k`, `top_p`, `seed`, logprob option | API reference, plus the beta one | OK, none of these words appear |
| "stateless multi-turn conversations"; `stream` quote; `max_tokens`; three `stop_reason` descriptions | API reference | OK; see S4 |
| Chrome card: Gemini Nano; download quote; no-data quote; 22 GB; more than 4 GB VRAM or 16 GB RAM and 4 cores; Android and iOS not supported; under 10 GB removed; oldest exchanges removed; `samplingMode` "most-predictable" to "most-creative", origin trial; updated 21 October 2026; no usage figures | developer.chrome.com | OK, all. Also: a system prompt is never removed |
| Chrome 148 web, Chrome 138 extensions | status table HTML | OK, columns line up (Web = 148, Extensions = 138). The second row is the sampling-parameter origin trial |
| Karpathy talk: 22 November 2023; "LLM Inference" 0:20, "LLM dreams" 8:58; links `run.c` | watch page | OK |
| `run.c` 973 lines, `generate()` while loop: `forward`, `sample`, `token = next`; last commit 28 November 2023 | raw file, commits API | OK; see S6 |
| Transformer Explainer: live GPT-2 small, 124 million, Georgia Tech | page | OK |
| Bycroft: 85,000 parameters, predict and feed back | page, in browser | OK |
| 3Blue1Brown: quote, 20 November 2024 | page | OK |
| OpenAI cookbook: 20 December 2023, archived, older API | page | OK |
| Glossary entries for this lesson | `content/glossary.json` | OK; numbers agree with the lesson and sources |
| Resources for this lesson | `content/resources.json` | OK, all eight |
| Catch-ups `generate-loop`, `probability-distribution-basics` | files | OK, arithmetic and answers correct |
