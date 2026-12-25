# Claims sheet: "Base, chat and reasoning models; open and closed" (`0-start/kinds-of-models`)

Compiled 25 December 2026. Every source below was opened on that date. Vendor documentation pages carry no date of their own, so "opened 2026-12-25" is the only date there is. Model repositories carry the creation date reported by the Hugging Face API.

**How the checks were done.** Anthropic, OpenAI and Google documentation was fetched with `curl` (Anthropic and Google as Markdown by adding `.md`; OpenAI as HTML, stripped of tags) and read as text, so quotations are copied. Hugging Face model cards, `tokenizer_config.json` files and `LICENSE` files were fetched raw with `curl` from `huggingface.co/<repo>/resolve/main/<file>`; repository metadata (licence field, file sizes, creation dates) came from `https://huggingface.co/api/models/<repo>?blobs=true`. The two company posts were fetched with `curl` and stripped of tags, and each quoted number was found in the text. Model outputs were produced in the preview browser with Transformers.js 4.3.2 (the version pinned in `js/versions.js`) on WebGPU.

**Labels.** *Documented*: the page says it. *Run*: observed today by running the model or the lesson's code. *Arithmetic*: computed from numbers in the lesson. *Inferred*: our reading, marked as such in the lesson.

---

## 1. The two SmolLM2 models (Play, Predict, Break it 1)

| Claim | Evidence | Source |
|---|---|---|
| A chat-tuned ONNX model that Transformers.js runs in a browser exists | Repository `HuggingFaceTB/SmolLM2-135M-Instruct`, card tags `onnx`, `transformers.js`; `base_model: HuggingFaceTB/SmolLM2-135M`; card has a Transformers.js example. **Run:** it loaded and generated in the preview browser with Transformers.js 4.3.2, `device: 'webgpu', dtype: 'q4f16'` | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct (created 2024-10-31, last modified 2025-09-22, sha `12fd25f7`) |
| Licence | Card front matter `license: apache-2.0`; card section "License: Apache 2.0" | same |
| Download size | `onnx/model_q4f16.onnx` 117,691,126 bytes (one file, no external data); `onnx/model_quantized.onnx` (q8) 137,147,981 bytes; `tokenizer.json` 2,104,556; `tokenizer_config.json` 3,764 | HF API, `?blobs=true` |
| Chat template, exact | `{% for message in messages %}{% if loop.first and messages[0]['role'] != 'system' %}{{ '<\|im_start\|>system\nYou are a helpful AI assistant named SmolLM, trained by Hugging Face<\|im_end\|>\n' }}{% endif %}{{'<\|im_start\|>' + message['role'] + '\n' + message['content'] + '<\|im_end\|>' + '\n'}}{% endfor %}{% if add_generation_prompt %}{{ '<\|im_start\|>assistant\n' }}{% endif %}` (the backslashes before `\|` are only for this table) | https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/blob/main/tokenizer_config.json |
| Tokens | `bos_token` `<\|im_start\|>` (id 1), `eos_token` and `pad_token` `<\|im_end\|>` (id 2). The base model's tokenizer has the same vocabulary, including ids 1 and 2, but its `eos_token` is `<\|endoftext\|>` (id 0) and it has no `chat_template` | both `tokenizer_config.json` files; `generation_config.json` (`eos_token_id: 2` for Instruct, `0` for `onnx-community/SmolLM2-135M-ONNX`) |
| "the same model, trained further on conversations" | Card: "We developed the instruct version through supervised fine-tuning (SFT) using a combination of public datasets and our own curated datasets. We then applied Direct Preference Optimization (DPO) using UltraFeedback." | Instruct card |
| "trained on 2 trillion tokens" | "The 135M model was trained on 2 trillion tokens using a diverse dataset combination" | both cards |
| Scores in Go deeper | Instruct table: IFEval 29.9, MMLU (cloze) 29.3. Base table ("SmolLM2-135M-8k"): MMLU (cloze) 31.5 | Instruct card |
| The other candidate | `onnx-community/SmolLM2-135M-Instruct-ONNX` also exists (created 2025-03-17, q4f16 117,266,133 bytes) but has no licence field and no card. **The official repository was chosen.** | HF API |

**Run results** (25 December 2026, WebGPU, `q4f16`, greedy, both models; token counts from each model's own tokenizer, `add_special_tokens: false`):

| Prompt | Model, input | Tokens in | Output (greedy) | Stopped by |
|---|---|---|---|---|
| `What is the capital of France?` | base, raw | 7 | `\n\nThe capital of France is the capital of the country. The capital is the capital of the country.\n\nWhat is the capital of the` (30 tokens). At 40 tokens: `…The capital is the capital of the country.\n\nWhat is the capital of the United` | limit |
| same | chat, template | 37 | `The capital of France is Paris.<\|im_end\|>` (8 tokens) | end marker |
| same | chat, raw (no template) | 7 | `<\|im_end\|>` (1 token) | end marker |
| same | base, template | 37 | `What is the capital of the United States?nourishing\nnourishingassistant\nWhat is the capital of the United Kingdom?nourishing\nnourishingassistant\nWhat is the capital of the` (40) | limit |
| `hello` | base, raw | 1 | ` fit the\nparticulars of the whole, and the whole of the parts, and the\nwhole of the parts, and the whole of the` (30) | limit |
| `hello` | chat, template | 31 | `Hello! I'm here to help you with your math homework. What's been on your mind? Do you have a problem that you'd like to solve?<\|im_end\|>` (33) | end marker |
| `hello` | chat, raw | 1 | `, and the function should return the result.<\|im_end\|>` (10) | end marker |
| `A shop sells pens at 3 for $2. How much do 12 pens cost?` | base, raw | 20 | `\n\n(a) $1.20\n(b) $1.40\n(c) $1.60\n(d) $1.80\n(e` (40) | limit |
| same | chat, template | 50 | `To find the cost of 12 pens, you can divide the cost of 12 by the price of 3. \n\n12 pens * 3/4 = $2.4` (40, wrong and cut) | limit |

Top next tokens (same run): base after the raw France question: `\n` 57.9%, `\n\n` 12.7%, ` What` 2.4%. Chat after the templated question: `The` 32.6%. Chat after the raw question: `<|im_end|>` 93.2%. Chat after raw `2 + 2` and haiku prompts: `<|im_end|>` 75.9% and 81.7%.

## 2. Qwen3-0.6B (the reasoning recording, Code along, Go deeper)

| Claim | Quote or evidence | Source |
|---|---|---|
| Open model, Apache 2.0 | card `license: apache-2.0`; created 2025-04-27 | https://huggingface.co/Qwen/Qwen3-0.6B |
| Thinking is wrapped in `<think>…</think>` | "In this mode, the model will generate think content wrapped in a `<think>...</think>` block, followed by the final response." | card, "enable_thinking=True" |
| Thinking is on by default | "By default, Qwen3 has thinking capabilities enabled" | card |
| The card's own parsing code | `# rindex finding 151668 (</think>)` … `index = len(output_ids) - output_ids[::-1].index(151668)`; token ids `<think>` 151667, `</think>` 151668, `<\|im_start\|>` 151644, `<\|im_end\|>` 151645 | card and `tokenizer_config.json` |
| The end of the template (quoted in Go deeper) | `{%- if add_generation_prompt %}` / `{{- '<\|im_start\|>assistant\n' }}` / `{%- if enable_thinking is defined and enable_thinking is false %}` / `{{- '<think>\n\n</think>\n\n' }}` | https://huggingface.co/Qwen/Qwen3-0.6B/blob/main/tokenizer_config.json |
| The split rule inside the template (quoted in Go deeper) | `{%- set reasoning_content = content.split('</think>')[0].rstrip('\n').split('<think>')[-1].lstrip('\n') %}` and `{%- set content = content.split('</think>')[-1].lstrip('\n') %}` | same |
| No thinking in history | "**No Thinking Content in History**: In multi-turn conversations, the historical model output should only include the final output part and does not need to include the thinking content." | card, Best practices |
| No default system prompt | Template writes a system block only `if messages[0].role == 'system'`. **Run:** `apply_chat_template([{user: Hi}])` gave `<\|im_start\|>user\nHi<\|im_end\|>\n<\|im_start\|>assistant\n` | template; run |
| The lesson's `render`, `render_qwen` and `render_history` match the real template | **Run** in Transformers.js with the Qwen3 tokenizer: (a) system `Be brief.` + user `Hi` → `<\|im_start\|>system\nBe brief.<\|im_end\|>\n<\|im_start\|>user\nHi<\|im_end\|>\n<\|im_start\|>assistant\n`; (b) user `Hi`, `enable_thinking: false` → `…<\|im_start\|>assistant\n<think>\n\n</think>\n\n`; (c) no generation prompt → `<\|im_start\|>user\nHi<\|im_end\|>\n`; (d) history with `<think>\nShort greeting.\n</think>\n\nHello!` → the assistant message is written as `Hello!` only. These four strings are the expected values in the cells' checks | run |
| DeepSeek-R1 warning (Go deeper) | "we have observed that the DeepSeek-R1 series models tend to bypass thinking pattern (i.e., outputting "\<think\>\n\n\</think\>")" … "we recommend enforcing the model to initiate its response with "\<think\>\n" at the beginning of every output." | https://huggingface.co/deepseek-ai/DeepSeek-R1 (created 2025-01-20) |

**The recording** (25 December 2026; `onnx-community/Qwen3-0.6B-ONNX`, file `onnx/model_q4f16.onnx`, 569,789,750 bytes; Transformers.js 4.3.2, WebGPU, `model.generate` with `do_sample: false`):

| Question | Thinking | Cap | Tokens in | Tokens out | Of which thinking (through `</think>`) | Answer | Time |
|---|---|---|---|---|---|---|---|
| pens | on | 800 | 28 | 477 | 389 | 88, ends "The cost of 12 pens is $8." then `<\|im_end\|>` | 15.8 s |
| pens | off (`<think>\n\n</think>\n\n` in the prompt) | 800 | 32 | 105 | 0 | 105, ends "is **$8**." | 3.2 s |
| pens | on | 400 | 28 | 400 | 389 | 11 tokens: `\n\nTo find the cost of 12 pens at` | 13.0 s |
| `What is the capital of France?` | on | 800 | 15 | 161 | 150 | 11: `The capital of France is **Paris**.` | 6.4 s |
| `hello` | on | 800 | 9 | 83 | 70 | 13: `Hello! How can I help you today? 😊` | 2.6 s |

The full raw text of the first row is the `RECORDING` constant in `code/0-start/kinds-of-models.py` and the `RAW` setup of cell `s2-split`. The full raw texts of the last two rows are in "Widget and flow spec" below. The card advises against greedy decoding in thinking mode ("DO NOT use greedy decoding"); greedy was used here so that the recording is one fixed text, and it did not loop. A first sampled run (temperature 0.6, top-p 0.95, top-k 20, cap 400) did not finish thinking within 400 tokens.

## 3. Hugging Face: chat templates

| Claim | Quote | Source |
|---|---|---|
| Chat models continue tokens | "All causal LMs, whether chat-trained or not, continue a sequence of tokens." | https://huggingface.co/docs/transformers/chat_templating |
| Base, then fine-tuned for chat | "When causal LMs are trained, the training usually begins with "pre-training" on a huge corpus of text, which creates a "base" model. These base models are then often "fine-tuned" for chat, which means training them on data that is formatted as a sequence of messages." | same |
| One-line version | "Remember: Beneath all the chat abstractions, chat models are still just language models that continue a sequence of tokens!" | same, `add_generation_prompt` |
| Wrong template hurts | "with the wrong control tokens, these models would have drastically worse performance" | same |
| Duplicate special tokens | "Chat templates should already include all the necessary special tokens, and adding additional special tokens is often incorrect or duplicated, hurting model performance." | same |

## 4. Anthropic (thinking)

| Claim | Quote | Source |
|---|---|---|
| Current models and thinking | Table row "Thinking": "Adaptive (always on)" for Claude Fable 5.2, Opus 5.6, Sonnet 5.6; "Adaptive" for Haiku 5.5. Prices: $8/$40, $4/$20, $2/$10, "From $0.10 / From $0.50" per MTok | https://platform.claude.com/docs/en/models/overview |
| Budgets are gone | "Extended thinking is the manual thinking.type "enabled" + budget_tokens mode on earlier models; it is deprecated on Claude Opus 4.6 and Claude Sonnet 4.6 and not accepted on later models." | same |
| Adaptive | "Adaptive thinking is how Claude thinks: for each request, it determines whether to think and for how long." | https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive |
| Sizes | "In one test at the default effort, a question about a capital city took 0–6 thinking tokens. A pricing problem with two options took 90–163." | same |
| Effort table | `low` "As little as possible. It skips thinking where speed matters most." … `max` | same |
| Cannot disable on three models | Table "thinking types by model": `disabled` → "400 error" for Fable 5.2, Opus 5.6, Sonnet 5.6; "Off, at `high` or lower" for Haiku 5.5 | https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration |
| Billing | "Thinking has no separate price. The tokens that Claude uses to think are billed as output tokens, whether or not the response shows them." | https://platform.claude.com/docs/en/build-with-claude/thinking/pricing |
| Where the count is | "`usage.output_tokens_details.thinking_tokens` is the part of that total that went to thinking." | same |
| The worked example (step 3, recall 2) | "Suppose Claude Opus 5.5 gets a 2,000-token prompt, thinks for 3,000 tokens, and writes a 500-token answer. Its rates in USD are $4 per million input tokens and $20 per million output tokens." Table: $0.008, $0.06, $0.01 | same. **Note:** the page's example names Opus 5.5; the lesson calls the numbers "Anthropic's own worked example" and names no model in step 3. Opus 5.6 has the same list price |
| Next turn | "On the next turn, those 3,000 tokens come back as input, with the prompt and the answer." and "A thinking block that stays in the context counts as input at the length of the full thinking, not of its summary." | same |
| What you see | "By default, Claude thinks when a request calls for it, and the response leaves out the text of that thinking." "A block holds a summary or no text, never the raw thinking. It also holds a signature, an encrypted copy of the full thinking that Claude can pick up in a later turn." Display default `"omitted"` for all current models | https://platform.claude.com/docs/en/build-with-claude/thinking and …/reference/configuration |
| Send blocks back | "Add the whole response to `messages`, thinking blocks included, so that Claude keeps its earlier reasoning. Send the blocks unchanged, even the empty ones." | thinking |
| Limit counts thinking | "`max_tokens` covers thinking and text together" | configuration |
| Effort guidance (Go deeper) | "Most of the gain in capability is already present at `high`, and above it, gains are uneven and depend on the task." (Claude Fable 5.2) | https://platform.claude.com/docs/en/build-with-claude/effort |

## 5. OpenAI

| Claim | Quote | Source |
|---|---|---|
| Reasoning models, default effort | "Start with gpt-6.3-astra for most reasoning workloads. For lower cost, consider gpt-6.1-terra, or gpt-6-luna" · "When you omit effort in either API, the model defaults to medium." | https://developers.openai.com/api/docs/guides/reasoning |
| Effort values | "Supported values depend on the model and API and can include none, minimal, low, medium, high, xhigh, and max." | same |
| `none` rejected on some | "GPT-6.2 Astra and GPT-6.2 Sol reject requests that set reasoning.effort (Responses) or reasoning_effort (Chat Completions) to none." | same |
| Billing and visibility | "While reasoning tokens are not visible via the API, they still occupy space in the model's context window and are billed as output tokens." | same |
| Summaries | "While we don't expose the raw reasoning tokens emitted by the model, you can view a summary of the model's reasoning using the summary parameter." "This output will not be included unless you explicitly opt in" | same |
| Empty answer warning (Break it 2) | "This might occur before any visible output tokens are produced, meaning you could incur costs for input and reasoning tokens without receiving a visible response." | same |
| Count | `"output_tokens_details": {"reasoning_tokens": 1024}` | same |
| Base models gone | "gpt-3.5-turbo-instruct, babbage-002, and davinci-002 were shut down on September 28, 2026." | https://developers.openai.com/api/docs/guides/completions ; the deprecations page lists the same three with shutdown date Sep 28, 2026 |
| `gpt-6.2-sol` is current | from `research/state-of-ai-2026-12.md` §2.2 (models page). The reasoning guide itself names 6.3 Astra, 6.1 Terra, 6 Luna and uses `gpt-6.2-sol` in an example | the models page was fetched but its table is rendered by script and was not readable: see "Could not confirm" |

## 6. Google

| Claim | Quote | Source |
|---|---|---|
| On by default | "Gemini models engage in dynamic thinking by default, automatically adjusting the amount of reasoning effort based on the complexity of the request." Table "Default Thinking": every listed model "On (…)", e.g. `gemini-4-carbon` On (medium), levels low, medium, high; `gemini-4-neon` On (high), low–xhigh; `gemini-helium` On (high), minimal–xhigh; `gemini-4-hydrogen` On (high), low–xhigh; `gemini-3.8-flash` On (medium); `gemini-3.5-flash-lite` On (minimal) | https://aistudio.google.com/docs/thinking |
| `minimal` | "Near-off thinking, lowest latency" · "Not supported on other Gemini 4 models or `gemini-3.8-flash`" | same |
| Billing | "Pricing is based on the full thought tokens the model needs to generate, despite only the summary being output from the API." Price tables: "Output price (including thinking tokens)" | same; https://aistudio.google.com/docs/pricing |
| What you see | "By default, only the final output is returned." | thinking, "Thought summaries" |
| Count | `usage.total_thought_tokens` | same |
| Advice | "**Simple tasks**: Use minimal thinking for fact retrieval or classification" | same |

## 7. Open weights and licences

| Claim | Evidence | Source |
|---|---|---|
| Open Source AI Definition | "version 1.0". "An Open Source AI is an AI system made available under terms and in a way that grant the freedoms to: Use the system for any purpose and without having to ask for permission. Study how the system works and inspect its components. Modify the system for any purpose, including to change its output. Share the system for others to use with or without modifications, for any purpose." Required: "Data Information: Sufficiently detailed information about the data used to train the system so that a skilled person can build a substantially equivalent system", Code, Parameters | https://opensource.org/ai/open-source-ai-definition |
| Apache 2.0 | "perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and distribute the Work"; section 3 is a patent licence; section 4 requires giving recipients a copy of the licence and keeping notices | https://www.apache.org/licenses/LICENSE-2.0.txt |
| Qwen4-35B-A3B: Apache 2.0 | `LICENSE` begins "Apache License Version 2.0, January 2004"; HF `license: apache-2.0`; created 2026-12-03 | https://huggingface.co/Qwen/Qwen4-35B-A3B |
| gpt-oss-20b: Apache 2.0 | `LICENSE` begins "Apache License Version 2.0"; created 2025-08-04 | https://huggingface.co/openai/gpt-oss-20b |
| Gemma 4: Apache 2.0, base and chat variants | Card: `license: apache-2.0`, "License: Apache 2.0"; the licence link opens a page titled "Apache License 2.0". "This release includes open-weights models in both pre-trained and instruction-tuned variants." Repositories `google/gemma-4-12B` and `google/gemma-4-12B-it` both exist (2026-05-23) | https://huggingface.co/google/gemma-4-12B ; https://ai.google.dev/gemma/docs/gemma_4_license |
| Muse Glimmer 1.5 30B: Apache 2.0 | `LICENSE` begins "Apache License Version 2.0"; created 2026-12-10 | https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B |
| DeepSeek V4.1-Flash: MIT | `LICENSE` begins "MIT License Copyright (c) 2023 DeepSeek Permission is hereby granted, free of charge…"; created 2026-12-12 | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 |
| Mistral Large 4 | "Mistral Ecosystem Open-Weight License. This license is a modified version of the MIT license." "If the Licensee or any of its affiliates operates a Model as a Service business, the Licensee must enter into a separate commercial license with Mistral before using the Model or its derivative works for any commercial purpose." Section 3 exempts "internal use" | https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/blob/main/LICENSE |
| Kimi K3.1-Pro | "If the Licensee or any of its affiliates operates a Model as a Service business, and the aggregate revenue of the Licensee and its affiliates exceeds 20 million US dollars … over any consecutive 12 months, the Licensee must enter into a separate agreement with Moonshot AI". Section 3: products with "more than 100 million monthly active users, or more than 20 million US dollars … in monthly revenue" must display "Kimi K3.1-Pro" | https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/main/LICENSE |
| Muse Spark Open | "MUSE MODEL LICENSE … Release date: October 15, 2026". "Licensee shall prominently display "Built with Muse Spark Open"". Section 3: Model as a Service with "aggregate gross revenue … exceeds twenty (20) million US dollars" needs "a separate written agreement with Meta". A Usage Policy is attached. Access is gated (`gated: manual`) | licence text as shown in the repository's access form, via the HF API `cardData.extra_gated_prompt` of https://huggingface.co/meta-models/Muse-Spark-Open-816B-A42B |
| Llama 4 | "LLAMA 4 COMMUNITY LICENSE AGREEMENT … Effective Date: April 5, 2025". "prominently display "Built with Llama"". Acceptable Use Policy incorporated. "greater than 700 million monthly active users … you must request a license from Meta" | https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct/blob/main/LICENSE |

## 8. In the wild

| Card | Claim | Quote found in the page | Source |
|---|---|---|---|
| `phonepe-open-and-frontier` | Mixed stack | "we process routine document tasks cost-effectively via open-source models hosted on our own infrastructure, while reserving paid frontier models for tasks demanding complex reasoning." | https://tech.phonepe.com/engineering-agent-hub-how-phonepe-built-a-production-grade-internal-ai-platform/ ("PhonePe Team", "07 July, 2026") |
| | Scale | "Today, the platform runs over 200 internal agents that handle more than 1,600 daily queries for 759 Weekly Active Users" | same |
| | Cost | "By leveraging open-source models, the cost per investigation plummeted from Rs. 50 to price points between Rs.5 and Rs.15" | same |
| `mercari-small-open-model` | Why not APIs | "the sheer number of requests in a production environment would still make them prohibitively expensive" · "It's more difficult to manage and minimize hallucinations purely through prompt engineering with commercial APIs." | https://engineering.mercari.com/en/blog/entry/20240913-fine-tuning-an-llm-to-extract-dynamically-specified-attributes (2024/09/13) |
| | What they built | "fine-tuning a 2-billion parameter large language model (LLM) using QLoRA"; `gemma-2b-it`; "The 4-bit precision method (q4_k_m) worked well for our use case." | same |
| | Results | "The model is approximately 95% smaller than the gemma-2b-it base model downloaded from HuggingFace." "The model achieved a BLEU score slightly more than five percentage points higher than gpt-3.5-turbo-0125." "could reduce the cost by more than 14 times … this figure should be taken with a grain of salt" | same |
| | Baseline | "As of our experiment, GPT-4o (including the mini model) was not available." | same |

The PhonePe post calls its self-hosted models "open-source models" and does not name them or their licences. The card keeps their words inside quotation marks and says "open" outside them.

## What's new entries (not added; for the orchestrator after the claim check)

1. `{"date": "2026-09-28", "title": "OpenAI shut down its last text-completion models", "what": "gpt-3.5-turbo-instruct, babbage-002 and davinci-002 were shut down on 28 September 2026. OpenAI's API no longer offers a model that only continues text.", "why": "Base-model behaviour can now be tried only with open weights that you run yourself.", "solidity": "Shipped", "lessons": ["0-start/kinds-of-models"], "source": "https://developers.openai.com/api/docs/guides/completions"}`
2. `{"date": "2026-12-25", "title": "Thinking is on by default across current Claude, GPT and Gemini models", "what": "As of this date, Claude Fable 5.2, Opus 5.6 and Sonnet 5.6 cannot turn thinking off, some GPT-6 models reject effort none, and Gemini lists no off level. The control is an effort level, not a token budget.", "why": "Cost and time per answer now depend on a setting and on the model's own judgment, so they have to be measured.", "solidity": "Shipped", "lessons": ["0-start/kinds-of-models", "8-building/prompting-reasoning"], "source": "https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration"}` (the date is the day it was checked; none of the three pages dates the change)

---

## Widget and flow spec

File: `widgets/kinds-of-models.js`. It defines one custom element, `<kinds-play>`, and registers one flow, `three-lanes`.

### Shared code the builder changes first

1. `js/versions.js`, in `models`: add `chatLm: 'HuggingFaceTB/SmolLM2-135M-Instruct',   // about 118 MB, dtype q4f16`.
2. `js/local-model.js`, in `KINDS`: add
   `chat: { key: 'chatLm', label: 'SmolLM2 135M Instruct', plans: [{ device: 'webgpu', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: <measure>, bytes: <117691126 + tokenizer.json 2104556> }, { device: 'wasm', dtype: 'q8', file: Q8, mb: <measure>, bytes: <137147981 + 2104556> }] }`.
   Unlike the base model's repository, this one stores each ONNX build in a single file (no `.onnx_data`). Update the error text in `known()` ("Use tiny, small, chat or embed") and the `kind` row of "The local model" table in `AUTHORING.md`.
3. `encode()` calls `m.tok(text)` with default settings. For both SmolLM2 tokenizers that adds no special token (checked: 7 ids for the France question either way), so templated text is not given a second start marker. Keep it that way; if a later tokenizer adds one, pass `add_special_tokens: false` for templated text.
4. `generate()` already stops on `m.eos`. For `chat` that is id 2 (`<|im_end|>`), read from the tokenizer. For `small` it is id 0. Nothing to change, but the widget needs to know which stop happened: `stoppedBy` is `'end'` or `'length'`.
5. Expose the template: add `localModel.chatText(kind, messages)` that returns `tok.apply_chat_template(messages, { tokenize: false, add_generation_prompt: true })` for `chat`, so that the widget shows the real template's output, not a copy. Verified in Transformers.js 4.3.2: for `[{role:'user', content:'Hi'}]` it returns `<|im_start|>system\nYou are a helpful AI assistant named SmolLM, trained by Hugging Face<|im_end|>\n<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\n`.

### `<kinds-play id prompt mode>`

Attributes: `id`; `prompt` (starting text); `mode`: `pair` (default, in Play) or `swap` (in Break it 1). Member `.value` is the current prompt (read by `<flow-player input-from="#kp">`). Member `.last` is the most recent results, used by the flow: `{prompt, base: {received, tokensIn, text, tokensOut, stoppedBy}, chat: {…}, recording: bool}`. Events (bubbling): `input` when the prompt changes; `kinds-play:result` `{prompt, base, chat, recording}` after a run; in `swap` mode also `model-play:generated` `{text}` after each run or recording, so that `<break-it>` counts it as run.

**Pair mode, top to bottom:**

- A prompt box: a two-row textarea that keeps new lines (a Go deeper exercise asks the reader to paste a four-line prompt), with three preset buttons: `What is the capital of France?` (default), `hello`, `A shop sells pens at 3 for $2. How much do 12 pens cost?`.
- **Load both models** with the size from `localModel.info('small').sizeMB + localModel.info('chat').sizeMB` ("about 240 MB"; if `cached()` is true for one, show only the other), a progress bar for each, and the backend when ready. **Show a recording**, always available. **Send to both**, disabled until loaded.
- Two panels side by side (stacked under 560 px), titled **Base · SmolLM2-135M** and **Chat · SmolLM2-135M-Instruct**. Each has:
  - **The model received**: the exact text, in the mono font, in a box. New lines are real line breaks, each preceded by a quiet `↵`. The reader's own words are in the normal text colour, and everything the template added is in the muted colour with the two marker tokens in the accent colour. Under it: "7 tokens" / "37 tokens" from `localModel.tokenize`.
  - **It wrote**: tokens appear as they are generated. Greedy (`temperature: 0`), `maxNewTokens: 40`, both models. The end marker is drawn as a small chip `<|im_end|>`, not hidden. A leading `\n\n` is shown as `↵↵`.
  - **Stopped because**: "it wrote the end marker" or "it reached our limit of 40 tokens".
- A line under both: "Both models always take the likeliest token." When showing a recording, a visible label on each panel: "recording · 25 December 2026 · WebGPU, q4f16 · greedy, limit 40". Recordings exist for the three presets only (table in section 1, and below). With a custom prompt and no models loaded, **Show a recording** switches the prompt back to the first preset and says so.

**Swap mode** (Break it 1): one panel. Two switches: **Model** `Base | Chat` (starts on Chat) and **Template** `On | Off` (starts Off). **Run** (needs the models; shares them with the Play element) and **Show a recording**. Same three rows as a panel above. After a run, a quiet line suggests the opposite combination: "Now try Base with the template On." The four combinations for the default prompt are in the section 1 table. In `swap` mode the prompt input is shown but starts with the `prompt` attribute.

Expected numbers for the default prompt (WebGPU, q4f16; another backend may differ in wording after the first few tokens, so the prose says "on our run"): base raw: 7 tokens in, 40 out, starts `↵↵The capital of France is the capital of the country.`, never stops. Chat with template: 37 in, 8 out, `The capital of France is Paris.` then the end marker. Chat without template: 7 in, 1 out, the end marker only. Base with template: 37 in, 40 out, starts `What is the capital of the United States?`, contains `assistant`, no end marker.

If the wasm backend gives different text for the default prompt, tell the walk-through stage: the Predict reveal and Break it 1 quote the WebGPU run.

### Flow `three-lanes` (`input-from="#kp"`)

Input: the prompt string in `#kp`. The flow reads `document.querySelector('#kp').last` for live base and chat results when they exist for that same prompt. Otherwise it uses the recordings for the three presets. For any other prompt with no live result, throw `Object.assign(new Error('Press "Send to both" above first, or pick one of the three example prompts.'), { notReady: true })`.

Layout (wide): three horizontal lanes labelled **base**, **chat**, **reasoning**, each with an input box on the left, the same small "model" box in the middle column (one tall shared box crossing all three lanes, drawn once, so the eye sees one machine), and an output box on the right. Narrow: lanes stacked, each lane top to bottom.

Wrapped texts are computed in the widget from the prompt `P`:
- base: `P`
- chat: `<|im_start|>system\nYou are a helpful AI assistant named SmolLM, trained by Hugging Face<|im_end|>\n<|im_start|>user\n` + P + `<|im_end|>\n<|im_start|>assistant\n`
- reasoning (Qwen3, no default system prompt): `<|im_start|>user\n` + P + `<|im_end|>\n<|im_start|>assistant\n`

Reasoning outputs are always recordings, labelled in the lane: "recording · Qwen3-0.6B (q4f16) · 25 December 2026 · greedy, limit 800". For a prompt that is not a preset, the reasoning lane uses the pens recording and its caption says "No recording for your prompt. This is the recording for the pens question."

| Preset | Qwen3 tokens in | out | thinking | answer | seconds | Raw output |
|---|---|---|---|---|---|---|
| France | 15 | 161 | 150 | 11 | 6.4 | `<think>\nOkay, so I need to find out the capital of France. Let me think... I remember that France is a country in Europe, right? And I think the capital is Paris. But wait, is that correct? Let me make sure. I know that Paris is the main city in France, so maybe that's the answer. But wait, sometimes people might confuse other countries. For example, in some countries, like in the United States, the capital is Washington D.C. So maybe in France, the capital is also a city, but not the same as in the US. So if I'm thinking about the capital of France, it's definitely Paris. I think that's right. So the answer should be Paris.\n</think>\n\nThe capital of France is **Paris**.<\|im_end\|>` |
| hello | 9 | 83 | 70 | 13 | 2.6 | `<think>\nOkay, the user just said "hello". I need to respond appropriately. Since the user is probably testing or just greeting, I should acknowledge their greeting. Maybe say "Hello! How can I help you today?" to show interest. Keep it friendly and open-ended. Let me make sure the response is welcoming and not too formal.\n</think>\n\nHello! How can I help you today? 😊<\|im_end\|>` |
| pens | 28 | 477 | 389 | 88 | 15.8 | the `RECORDING` constant in `code/0-start/kinds-of-models.py` |

Steps (numbers are for the France preset on the recording):

1. Caption: "One prompt." One box with `P`. `data: {prompt: P}`.
2. Caption: "A base model receives your text as it is." The prompt box moves into the base lane's input. `why`: "Nothing is added." `data: {received: P, tokens: 7}`.
3. Caption: "A chat model receives it inside a template." A copy of the prompt box moves to the chat lane, and three muted pieces appear around it: the system lines above, `<|im_start|>user` before, `<|im_end|>` after. `data: {received: <chat text without the last line>, added_by: 'the chat template'}`.
4. **Ask**, before the step is drawn: "One more line is added at the very end of the chat model's input. Which one?" choices: `<|im_end|>` · `<|im_start|>assistant` · `<|im_start|>user`. Accept `<|im_start|>assistant`. Reveal: "The template opens the assistant's turn and stops. The model's continuation is the reply." Then draw the generation prompt in the accent colour. `data: {received: <full chat text>, tokens: 37}`.
5. Caption: "A reasoning model gets a template too." Third lane input appears with the Qwen3 text. `why`: "This model's template adds no system prompt." `data: {received: <qwen text>, tokens: 15}`.
6. Caption: "The same kind of machine reads all three." The shared model box lights up. No data change.
7. Caption: "Base: it continues the text." Output box of the base lane fills with the first line or two of the output and "…"; a tag "stopped by our limit". `data: {wrote: <full text>, tokens: 40, stopped: 'limit of 40 tokens'}`.
8. Caption: "Chat: an answer, then the end marker." Output `The capital of France is Paris.` and a chip `<|im_end|>`. `data: {wrote: …, tokens: 8, stopped: 'the model wrote <|im_end|>'}`.
9. **Ask**, before the step is drawn: "The reasoning model wrote 161 tokens in all. Its answer is 11 tokens. How many tokens came before the first word of the answer?" kind number, accept 150. Reveal: "150 thinking tokens, written first and billed as output." Then draw the reasoning lane's output as two stacked boxes: a tall muted **thinking** box labelled "150 tokens" with the first sentence of the thinking, and under it a small **answer** box "11 tokens" with the answer and the end chip. `data: {thinking: <text>, answer: <text>, thinking_tokens: 150, answer_tokens: 11, seconds: 6.4, recording: 'Qwen3-0.6B, q4f16, WebGPU, 25 December 2026, greedy, limit 800'}`. Step 8's `data` must not contain these numbers.
10. Caption: "Same question: 40 tokens that never answer, 8 tokens, and 161 tokens." Three bars, one per lane, with lengths in proportion to the output tokens (40, 8, 161), the thinking part of the third bar muted. `why`: "You pay for every one of them at the output price."

For the hello preset the question in step 9 uses 83, 13 and 70. For pens: 477, 88 and 389. For a live custom prompt, the base and chat numbers come from `.last` and the reasoning numbers from the pens recording.

Player attributes in the lesson: `<flow-player flow="three-lanes" input-from="#kp" title="One prompt, three kinds of model">`. Suggested `height: 420`.

## Numbers and outputs quoted in the prose

| Where | Number or text | Origin |
|---|---|---|
| Predict reveal | base output `The capital of France is the capital of the country. The capital is the capital of the country.` / blank line / `What is the capital of the`, "cut it off at 30 tokens" | Run, section 1. The real output begins with two new lines, which the prose leaves out |
| Predict reveal, Play, catch-up cards | chat wrote `The capital of France is Paris.` and stopped | Run |
| Play | "about 240 MB on a first visit" | 124 MB (existing `small`, WebGPU) + about 118 MB. **Builder: measure** and correct. On the wasm plan it is about 144 + 140 |
| Play | "7 tokens", "37" | Run |
| The idea, catch-up | "a new line about 58% and ` What` about 2%" | Run: 57.9%, 2.4% |
| The idea | the five-line wrapped text | the SmolLM2 template, and Run (`apply_chat_template`) |
| The idea | recording: 477 tokens, 389 thinking, 88 answer; thinking off 105; "4.5 times"; 15.8 s and 3.2 s | Run, section 2. 477 / 105 = 4.54 |
| Step 1 | "your 30 characters", "50 more" | Arithmetic: `len("What is the capital of France?")` = 30; `<\|im_start\|>user\n` 17 + `<\|im_end\|>\n` 11 + `<\|im_start\|>assistant\n` 22 = 50 |
| Step 3, recall 2, summary note, catch-up | $0.078, $0.018, 4.3 times; catch-up: $0.07 and $0.01 at $20 | Arithmetic on Anthropic's example; `code/0-start/kinds-of-models.py` asserts them |
| Break it 1 | "about 93%"; junk with `assistant` | Run: 93.2%; section 1 |
| Break it 2 | caps 800, 400, 300 → pay 477, 400, 300; see 88, 11, 0. Real reply at 400: `To find the cost of 12 pens at` | Arithmetic in the cell; Run (third row of the recording table) |
| Break it 2, second run | thinking 3,000: cap 4,000 → pay 3,088, see 88; cap 1,024 → pay 1,024, see 0 | Arithmetic in the cell |
| Go deeper, switch exercise | "Nineteen characters, four tokens" | `len("<think>\n\n</think>\n\n")` = 19; Run: 32 tokens in against 28 |
| Go deeper | IFEval 29.9; MMLU cloze 31.5 and 29.3; "2 trillion tokens" | SmolLM2 cards |
| Go deeper, "What the wrapper costs" | "37 tokens to our 7. The other 30 are the template" | Run |
| Exam q4 | $0.049, $0.009, about 5.4 | Arithmetic |

Cells, run with local `python3` (a small runner that executes setup, the `needs` chain, the code and the check): solution passes and starter fails for `s1-render`, `s2-split`, `s3-bill`, `d0-switch`, `d1-history`, `d2-fewshot`. `b2-cell` runs and prints the three lines quoted above. 24 likely wrong answers were run; each is caught with a message that names the mistake, except two that are deliberately accepted (`"</think>\n\n"` as the cut text in step 2, and `"A: "` with a trailing space in the few-shot exercise). `code/0-start/kinds-of-models.py` runs and asserts its own results.

## Could not confirm

- **A base model through any hosted API today.** A web search found only undated or second-hand pages about hosts that serve base versions of open models. No host's catalogue was opened, so the lesson says only "To use a base model today you mostly run it yourself". OpenAI's shutdown is documented. For Anthropic and Google the lesson states what their model lists hold.
- **OpenAI's models page.** Its table is drawn by script and was not readable with `curl`. `gpt-6.2-sol` as a current model rests on `research/state-of-ai-2026-12.md` and on the reasoning guide using it in an example. Claim check: open https://developers.openai.com/api/docs/models in a browser.
- **Gemini's "current models" list.** Taken from the thinking page's table of defaults, not from the models page. The lesson lists four model ids "and the Flash models".
- **How the closed models mark thinking internally.** Not published. Labelled Not public and Inferred in the lesson.
- **How reasoning models are trained.** The lesson says "the least published" and describes open recipes in one sentence ("rewards for reaching a correct final answer") without a source. This is general knowledge, not a quotation. The claim check should either accept it as a pointer to `6-post-training/reasoning-models` or cut the sentence.
- **Whether the base SmolLM2 saw the two marker tokens in pretraining.** Unknown. The lesson says only what its output shows.
- **The Mistral, Qwen4, DeepSeek and Kimi model pages' own licence summaries** were not compared with the licence files; the files were read.
- **No Karpathy video chapter** is cited: no timestamp was checked today.
- **Time before the first word.** 15.8 s and 3.2 s are total times for the two runs on one laptop. The time to the first answer token was not measured separately; the lesson gives token counts (389 of 477) for that.
- **Real-key runs.** No cell in this lesson calls an API, so no key or cost box is needed.

## Notes for later stages

- **Honest time estimate for the core: 20 to 21 minutes** for a reader on Wi-Fi who loads both models (the download is most of the risk). Words in the core, counting questions and tables: about 1,900. Three Code along steps and two Break it experiments. If it runs over, cut the "Open and closed" table to two sentences or move Break it 2 to Go deeper.
- The brief asked for the cost step and the template step; a fourth step (the `enable_thinking` switch) was written and then moved to Go deeper (`d0-switch`) to hold the time.
- `lessons/0-start/messages.md` says SmolLM2-135M-Instruct "is the "small" model that other lessons run in your browser". That was not true (`small` is the base model). After this lesson's build it is the `chat` model. Someone should correct that sentence.
- This lesson uses `<catch-up>` only for its three `needs`. Pricing is explained in one sentence in step 3; `token-pricing` is not used, because `0-start/tokens-and-cost` comes after this lesson in the order.
- New catch-up files: `base-vs-chat-model`, `chat-template`, `reasoning-tokens`, `open-weights`. The glossary's existing `chat-template` and `reasoning-tokens` entries still point at `0-start/messages` and `0-start/tokens-and-cost`; the orchestrator may want them to point here, since this lesson comes first in the order.
- Glossary entries added: `base-model`, `chat-model`, `reasoning-model`, `generation-prompt`, `open-weights`, `open-source-ai`, `closed-model`, `reasoning-effort`, `pretraining`. Resources added: `smollm2-135m-instruct-card`, `qwen3-06b-card`, `anthropic-thinking-overview`, `gemini-thinking-docs`, `osi-open-source-ai-definition`; this lesson was appended to the `lessons` of `hf-chat-templates`, `anthropic-thinking-pricing` and `openai-reasoning-guide`. The last one belongs to the draft `0-start/context-window-and-limits`: it was overwritten by mistake and restored from that author's own entries file, with both lessons listed. Wild cards added: `phonepe-open-and-frontier`, `mercari-small-open-model`.
- **A backend problem seen while recording.** With an ad-hoc loader in a hidden preview tab, `device: 'wasm', dtype: 'q8'` loaded both SmolLM2 models but the first forward pass never returned. WebGPU worked at once. The site's own `localModel` was not tested on wasm for the `chat` kind. Builder: test the wasm plan for `chat` in a visible tab.
- Break it 1 depends on `<kinds-play mode="swap">` firing `model-play:generated`, including for **Show a recording**, so that a reader who cannot download the models can still open the explanation.
- The Qwen3 card says not to use greedy decoding in thinking mode. The recording uses it and says so ("always taking the likeliest token"). If a reviewer objects, the recording has to be made again with the card's sampling settings and a fixed seed, and every number in section 2 changes.
- Step 3 says "Anthropic's own worked example" without naming a model, because the page's example names Claude Opus 5.5 and the script's comment names Opus 5.6's list price. Both are $4 and $20.
- The licence table is a summary for engineers. The claim check should read the six licence files against the "In practice" column, especially the Mistral row (any "Model as a Service" business, no revenue threshold) against the Kimi and Muse rows (20 million US dollars).
- **Already public.** While this draft was being written, another lesson was published, and that commit picked up this lesson's glossary entries, its two wild cards and its first batch of resource entries from the shared files. They are live although this lesson is not. The wild cards list only `0-start/kinds-of-models`, so check where the In the wild page shows them. The later fix to `openai-reasoning-guide` in `content/resources.json` is not committed yet.
