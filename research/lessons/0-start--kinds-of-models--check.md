# Claim and link check: `0-start/kinds-of-models`

Checked 25 December 2026 against live pages. Licence texts, model cards, `tokenizer_config.json` files and vendor pages were fetched raw and read as text. Model runs (token counts, outputs, percentages, timings) were **not** re-run: that is the builder's stage.

## Glossary errors (already public, fix first)

- **`closed-model`, short.** "A model you can reach only through its maker's API or apps." Wrong: Anthropic's models page lists Amazon Bedrock, Google Cloud and Microsoft Foundry IDs for Claude. Write: "A model whose weights are not published. You reach it through an API or an app, from its maker or a cloud partner."
- **`closed-model`, example.** "Claude, GPT and Gemini are closed". OpenAI's gpt-oss is open weights (and is in the lesson's licence table), and Google publishes Gemma. Write: "Claude, Gemini and OpenAI's GPT-6 models are closed." The same phrase is in the lesson (line 261) and in the `open-weights` catch-up.
- **`base-model`, short.** "It does not answer a question" is absolute, and the lesson's few-shot exercise gets an answer from a base model. Write: "It was not trained to answer a question: it writes what tends to come after it."
- **`base-model`, loose.** "Also called a pretrained or foundation model" has no source, and "foundation model" is used more widely than "base model". Drop "or foundation".
- The other seven (`chat-model`, `reasoning-model`, `generation-prompt`, `open-weights`, `open-source-ai`, `reasoning-effort`, `pretraining`): no error found.
- Older entry `reasoning-tokens` (not from this lesson): "You see none of them, or only a summary" is true of closed models only. With open weights you see all of them. Add "With a closed model".

## Must fix

1. **OSI sentence is false** (line 561). "Whether any one of them meets that definition is the OSI's call, not ours." The OSI FAQ says: "OSI will continue to validate only legal documents and will not validate or review individual AI systems". https://opensource.org/ai/faq. Replace with: "The OSI does not review individual models, and we have not checked each one against every part of the definition."
2. **Llama 4 row leaves out its biggest restriction.** The use policy, which the licence makes part of itself, says: for multimodal Llama 4 models, the rights "are not being granted to you if you are an individual domiciled in, or a company with a principal place of business in, the European Union" (end users of products are exempt). Scout is multimodal. Policy text: https://github.com/meta-llama/llama-models/blob/main/models/llama4/USE_POLICY.md. Add it to the row. Also the 700 million test is measured "on the Llama 4 version release date" (5 April 2025), not at any time: write "a company that had more than 700 million monthly users when Llama 4 came out".
3. **Mistral row understates the condition** (line 556). The licence: if you or an affiliate "operates a Model as a Service business", you need a separate licence "before using the Model or its derivative works for **any commercial purpose**". So such a company cannot "build products on" it either. Write: "Free for most. If your company or an affiliate runs a Model as a Service business, you need a separate commercial licence before any commercial use. Internal use, and use through Mistral's own products, are exempt." (Mistral's model card summarises it more narrowly; the licence file governs.) Kimi's condition is also on "any commercial purpose": "an agreement before any commercial use, if you run such a business and group revenue is over 20 million US dollars in 12 months".
4. **Muse Spark Open row: which revenue** (line 558). It is not revenue from selling model access. It is the "aggregate gross revenue of the Licensee and its affiliates" over 12 months. Write: "if your company's total revenue is over 20 million US dollars in 12 months, offering it as model access needs an agreement with Meta first".
5. **Greedy decoding against the card** (lines 198, 214). The Qwen3 card: "For thinking mode, use Temperature=0.6, TopP=0.95, TopK=20, and MinP=0 […] **DO NOT use greedy decoding**, as it can lead to performance degradation and endless repetitions." The lesson never says so. Keep the recording and add under it: "Qwen's card says not to run thinking mode this way: it can make answers worse and repeat for ever. It advises sampling (temperature 0.6, top-p 0.95, top-k 20). We took the likeliest token only so that the recording is one fixed run, and this run did not loop. Do not copy the setting." Add the card link there.
6. **Gemini "Do they reason?"** (line 528). "The thinking page lists every current model as 'On'". Its table lists `gemini-2.5-flash-lite` as **Off**, and the deprecations page says that model is "not deprecated and remains available through the API" (to earlier users). Write: "Yes. Every Gemini 4 and 3.x model in the thinking page's table is 'On'."
7. **GPT default effort generalised from one model** (line 528). "the model defaults to medium" is said about `gpt-6.3-astra` only, and the guide says "Defaults are also model-dependent rather than universal." Write: "`gpt-6.3-astra` 'defaults to medium' when you set no effort; the `gpt-6.1-terra` and `gpt-6-luna` pages also say medium."
8. **PhonePe card, `surprise`.** "the saving they report comes from moving the routine work, not all of it" is not in the post, and contradicts it. The Rs. 50 to Rs. 5–15 saving is reported for fraud investigations, which the same paragraph calls "Complex investigations". Write: "They did not pick a side: they describe open models for routine document tasks and paid frontier models for complex reasoning. The one cost saving they give, on fraud investigations, they credit to open models. The post gives no evaluation results, so we cannot tell what quality the open models reached."

## Should fix

1. **"every current model family"** (line 514). Absolute. Write "is how the Claude, GPT, Gemini and open families above work, as far as their documentation shows".
2. **Timings are quoted** (line 220: 15.8 s and 3.2 s; also exam question 11 and its rubric). PIPELINE says never quote one. Write "several times longer on our laptop".
3. **"Both models always take the likeliest token, so a prompt gives the same reply every time"** (line 108) disagrees with the live `sampling.md` ("Temperature 0 means greedy. It does not mean identical."). Sampling is right. Add "on the same device". (`run-a-tiny-model.md` "Nothing is left that could change" has the same problem, outside this lesson.)
4. **GPT models.** The guide's "reasoning workloads" sentence names `gpt-6.3-astra`, `gpt-6.1-terra` and `gpt-6-luna`, not `gpt-6.2-sol`. "Can you turn it off?" should also say that the flagship `gpt-6.3-astra` offers `low` to `max` only (its model page), and that Terra and Luna accept `none`.
5. **Gemini models** (line 527). The models page calls 3.8 Flash "previous-generation". Write "and older Flash models". Add https://aistudio.google.com/docs/models to the box's sources, and https://developers.openai.com/api/docs/models.
6. **"the current model lists hold chat models only"** (line 545). Google's list also holds speech, image, live audio and other models. Write "hold no base model".
7. **Apache row.** OpenAI ships a `USAGE_POLICY` file with gpt-oss ("you agree to comply with all applicable law"), and Meta ships a Muse Glimmer usage policy with a list of prohibited uses; the Muse Glimmer card says the model "must not be used" against it. Add "gpt-oss and Muse Glimmer also come with a usage policy". https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/USAGE_POLICY.md
8. **MIT "the same freedoms"** (line 555). The MIT text has no patent grant, which row 1 lists. Write "The same copyright freedoms in fewer words, with no patent clause."
9. **"None of these publishes the training data."** A negative about nine families with no source. Write "We found no released training set for any of these."
10. **Open source table row** (line 257). Add "under terms that allow any use". Without it the row drops the OSI's first condition.
11. **Template history** (lines 617, 668). The official Qwen3 template keeps thinking for assistant messages **after** the latest user question (tool loops); it drops it from earlier ones. The two quoted lines only split; the drop happens later in the template. Write "Thinking from before your latest question is cut" and "For every earlier assistant message". The cell's expected output is still right for its list.
12. **"it never learned what they mean"** (line 470). The claims sheet lists this as unknown. Write "its reply shows it does not use them as the chat model does".
13. **"The open recipes train the model with rewards for reaching a correct final answer"** (line 591). Now sourced: DeepSeek-R1 paper, "Accuracy rewards" (and format rewards), https://arxiv.org/abs/2501.12948. One paper is not "the open recipes": write "DeepSeek's R1 paper, for example, trains…" and cite it.
14. **IFEval 29.9 shows no gain.** (line 589). The card gives no base-model IFEval, so it cannot show "what chat tuning buys". Either drop it or say there is no base score to compare. The base MMLU 31.5 is for the card's `SmolLM2-135M-8k`.
15. **"is typical"** (line 782). One sentence about Claude Fable 5.2 does not show that. Write "Anthropic says of Claude Fable 5.2: …".
16. **"Closed APIs add their own wrapper"** (line 766). No source. Write "A closed API also wraps your messages (our reading)".
17. **"To use a base model today you mostly run it yourself"** (line 546). No host catalogue was opened. Write "Running one yourself is the sure way."
18. **Mercari card, `surprise`.** "a closed model cannot be retrained or compressed by its users" is too strong: some vendors sell fine-tuning, and the lesson's own table says "Only what the vendor offers". Write "you cannot compress a closed model, and can fine-tune it only as its vendor allows".
19. **Resource `smollm2-135m-instruct-card`:** the card has two separate score tables, one labelled 135M-8k, not "side by side". **Resource `gemini-thinking-docs`:** the table is not of "every Gemini model" (no Live models). Say "a table of Gemini models".
20. **Catch-up `chat-template`:** "a chat model gives empty or rambling replies" → "can give". **Catch-up `open-weights`:** "Few large models meet this" has no source; drop it. Both catch-up and lesson: see the "GPT" wording above.

## Could not open

- https://www.llama.com/llama4/use-policy (the link inside the Llama 4 licence): redirects to `dev.meta.ai`, which did not resolve, in `curl` or in the preview browser. The policy was read from Meta's GitHub copy instead (must fix 2).
- https://mistral.ai/contact/ returned 403. Not cited by the lesson.
- `tokenizer_config.json` for Llama 4 and Muse Spark Open is gated (401). Not cited.
- All 33 links in the lesson returned 200. The seven internal lesson links exist in the curriculum. Note: the Gemma licence link redirects to `gemma.ai/resources/apache-2/`, which shows the Apache 2.0 text.

## "Could not confirm" items in the claims sheet

| Item | Result |
|---|---|
| Base model through a hosted API | Still open (should fix 17) |
| OpenAI models page | Confirmed: `.../api/docs/models.md` features GPT-6.3 Astra, 6.2 Sol, 6.1 Terra, 6 Luna |
| Gemini current models | Confirmed on the models page: the four ids are listed. See should fix 5 |
| Closed models' internal markers | None found on the pages read. Labels (Not public, Inferred) are right |
| How reasoning models are trained | Sourced: arXiv 2501.12948 (should fix 13) |
| Whether base SmolLM2 saw the markers | Still unknown. Its tokenizer lists them as special tokens (should fix 12) |
| Vendors' licence summaries against files | Mistral's card summary is narrower than its licence (must fix 3) |
| Karpathy chapter, time to first token | None cited; nothing to check (see should fix 2) |

## Claims table

| Claim | Verdict and evidence |
|---|---|
| Claude current models; "Adaptive (always on)" / "Adaptive" | Confirmed, models overview |
| `effort` low–max, all four models; "whether to think and for how long" | Confirmed, effort and adaptive pages |
| `disabled` = 400 on Fable 5.2, Opus 5.6, Sonnet 5.6; Haiku 5.5 off at `high` or lower | Confirmed, configuration table |
| Budget quote ("deprecated on … not accepted on later models") | Confirmed, word for word |
| "Thinking has no separate price…" | Confirmed, word for word |
| Display default omitted; `summarized`; "never the raw thinking" | Confirmed |
| `usage.output_tokens_details.thinking_tokens`; `max_tokens` covers thinking and text | Confirmed |
| "0–6 … 90–163" | Confirmed, word for word |
| Worked example 2,000 / 3,000 / 500 at $4 / $20; next-turn and "full thinking" quotes | Confirmed (the page names Opus 5.5) |
| "Send the blocks unchanged, even the empty ones." | Confirmed |
| "As little as possible…"; "Most of the gain…" (Fable 5.2) | Confirmed, adaptive and effort pages |
| OpenAI effort values; 6.2 Astra and Sol reject `none` | Confirmed |
| OpenAI billing, raw tokens not exposed, summaries opt-in, `reasoning_tokens`, `max_output_tokens`, empty-answer quote | Confirmed, word for word |
| Three text-completion models shut down 28 September 2026 | Confirmed, completions guide and deprecations |
| Gemini `thinking_level`; "Near-off thinking"; no "off" level for current models | Confirmed |
| Gemini "Output price (including thinking tokens)", "By default, only the final output is returned.", `total_thought_tokens`, limit counts thought tokens | Confirmed |
| Google's "fact retrieval or classification" | Confirmed |
| "Every vendor in the box bills thinking as output and counts it against the limit" | Confirmed for all three |
| Hugging Face quotes (four) and duplicate special tokens advice | Confirmed, word for word |
| SmolLM2 chat template, default system line, `<\|im_start\|>`, `<\|im_end\|>`, generation prompt | Confirmed character for character against `tokenizer_config.json`; matches `messages.md` |
| Base SmolLM2 has the markers, no chat template, end token `<\|endoftext\|>` | Confirmed |
| Qwen3: no default system prompt; both quoted template blocks; `<think>` wrapper; history rule quote | Confirmed against `Qwen/Qwen3-0.6B`. The ONNX copy's template differs slightly in other parts, not in the quoted behaviour |
| DeepSeek-R1 empty thinking warning and `<think>\n` advice | Confirmed |
| SmolLM2 card: 2 trillion tokens; SFT then DPO; 29.9, 31.5, 29.3 | Numbers and quotes confirmed (see should fix 14) |
| Download about 240 MB | Consistent with repository file sizes |
| Qwen4-35B-A3B, gpt-oss-20b, Muse Glimmer 1.5: Apache 2.0 | Licence files are the Apache 2.0 text |
| Gemma 4: Apache 2.0; "pre-trained and instruction-tuned variants" | Confirmed, card and licence page |
| DeepSeek V4.1-Flash: MIT | Confirmed |
| Kimi: 20 million over 12 months; name display above 100M users or $20M a month | Confirmed (see must fix 3) |
| Muse Spark Open: gated, usage policy, "Built with Muse Spark Open" | Confirmed (see must fix 4). The text is also at `.../blob/main/LICENSE.md` |
| Llama 4: "Built with Llama", acceptable-use policy, 700M | Confirmed with the limits in must fix 2 |
| Apache 2.0 patent grant and notices | Confirmed |
| OSI: data information, code, parameters, four freedoms | Confirmed, word for word |
| Documented / Inferred / Not public labels | Right as placed. "OSI's call" and the unlabelled items above are the exceptions |
| PhonePe: three quotes, 200 / 1,600 / 759, Rs. 50 to Rs. 5–15, 7 July 2026, no evaluation results | Confirmed. `surprise` inference wrong (must fix 8) |
| Mercari: two "why not APIs" quotes, gemma-2b-it, QLoRA, 4-bit, 95%, BLEU, 14 times, GPT-4o caveat, 13 September 2024 | Confirmed, word for word |
| Against live lessons `run-a-tiny-model`, `messages`, `sampling`, `tokens-and-cost` | One disagreement: greedy repeatability (should fix 3). Billing, effort, templates and licences of SmolLM2 agree |

## What's new suggestions

1. **28 September 2026, OpenAI shut down its text-completion models: add.** Date and source confirmed (completions guide and deprecations page). No duplicate in `content/whatsnew.json`.
2. **"Thinking is on by default across current Claude, GPT and Gemini models": do not add.** It is not a dated event (the date is only the day checked), Gemini 2.5 Flash-Lite is off by default, and the existing 21 and 25 December Claude entries are nearby.
