# Claims sheet: "Follow an AI conversation" (`0-start/follow-an-ai-conversation`)

Compiled 25 December 2026. Every page below was opened that day. Hugging Face model cards, file lists and API records were fetched as raw text or JSON from huggingface.co and read whole. The OpenAI and Anthropic posts and the Qwen Cloud page were fetched as HTML and the quoted sentences were located in the page text with a script. The benchmark chart on the Qwen model card is an image; it was downloaded and read by eye. "Page date" is the date the page itself shows.

**Labels.** *Documented*: the page quoted says it. *Computed*: arithmetic on documented numbers, done with local `python3`. *Run*: printed by the lesson's code today. *Inferred*: follows from documented facts; nobody states it. *Not public*: no primary source found.

**Why this release.** `research/state-of-ai-2026-12.md` §2.6 lists Qwen4-35B-A3B (3 December 2026, Apache-2.0). Its name carries a total and an active count, the vendor ships BF16 and FP8 builds, GGUF builds exist, a hosted price exists, and the card has a benchmark chart with footnotes. It also turned out that the name (35B) and the file (56.8B parameters) disagree, which became the lesson's opening.

---

## 1. Qwen4-35B-A3B model card — https://huggingface.co/Qwen/Qwen4-35B-A3B (raw: `/raw/main/README.md`; repo created 2026-12-03, last modified 2026-12-08; card note "Update (2026/12/07)")

| Claim in the lesson | Quote | Label |
|---|---|---|
| Parameter line | "Number of Parameters: 35B with 3B activated, plus 20B n-gram embedding and 2B MTP" | Documented |
| Context | "Context Length: 1,048,576 natively." | Documented |
| Licence | front matter `license: apache-2.0`; the repo's `LICENSE` file is the Apache 2.0 text ("perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and distribute") | Documented |
| "allows commercial use" | Follows from that grant, which has no field-of-use limit. The licence does not use the word "commercial". | Inferred |
| MoE | "Number of Experts: 256", "Number of Activated Experts: 8 Routed + 1 Shared" (not quoted in the lesson; supports "uses a few for each token") | Documented |
| MTP speeds up writing | "The Multi-Token Prediction (MTP) module has been updated to improve generation speed" | Documented |
| Effort levels exist | "The supported reasoning effort levels are: `xhigh` … `high` … `low` … `off`" | Documented |
| Lower effort warning (Go deeper) | "Although it may produce faster per-turn responses, it can also lead to insufficient analysis, more failures, and repeated retries, which may increase total latency and token consumption." | Documented |
| Chart footnotes | "Terminal Bench 4.1, FrontierCode-AA 2.0, AA-Briefcase v1.1 and AutomationBench-AA: Scores are cited from Artificial Analysis." · "APEX-Agents v1.1: Scores are cited from the Mercor leaderboard." · "Work360: Our built-in benchmark for evaluating models' capabilities across industrial and professional workflows." | Documented |
| The card does not state the number of tasks or the effort setting behind the scores | Whole card read; neither appears. | Documented (absence) |

**The chart** (https://qianwen-res.oss-cn-beijing.aliyuncs.com/qwen4-35ba3b/score.png, read by eye; order Qwen4-35B-A3B / Qwen3.8-Flash-Next / Qwen3.8-27B / Inkling2 Mini). Twelve panels:
DeepSWE v1.1 61.8 / 58.7 / 42.2 / 48.2 · Terminal Bench 4.1 21.2 / 24.2 / 5.6 / 5.6 · FrontierCode-AA 2.0 16.1 / 27.1 / 14.9 / 15.1 · NL2Repo 51.7 / 48.1 / 42.3 / 41.8 · Work360 42.9 / 43.7 / 37.1 / 30.4 · APEX Agents v1.1 59.0 / 61.0 / 47.5 / 50.9 · AA-Briefcase v1.1 (Elo) 1486 / 1567 / 1391 / 1263 · **AutomationBench-AA 57.9 / 55.9 / 48.2 / 41.8** · HealthBench Professional 47.4 / 34.8 / 29.8 / 45.7 · GPQA 86.9 / 91.7 / 89.2 / 86.9 · Chartography 27.8 / 24.6 / 27.8 / 22.1 · VideoIndex 52.9 / 51.4 / 51.9 / 44.0. No Claude, GPT or Gemini model is in the chart.

## 2. Files and sizes — Hugging Face API (JSON, opened 2026-12-25)

| Claim | Source and value | Label |
|---|---|---|
| Stored parameters 56,823,261,843; file size 113,646,872,640 bytes | https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B → `safetensors.total`, `safetensors.totalFileSize`; `parameters: {BF16: 56823261808, I64: 35}` | Documented |
| 33 weight files | https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B/tree/main (`model-00001-of-00033.safetensors` …) | Documented |
| FP8 build 60,173,121,247 bytes; 53.5B at 8 bits, 3.3B at 16 | https://huggingface.co/api/models/Qwen/Qwen4-35B-A3B-FP8 → `parameters: {BF16: 3325241968, I64: 35, F8_E4M3: 53498019840}`, `totalFileSize: 60173121247` | Documented |
| `Q4_K_M` GGUF is three files, 32.9 GB | https://huggingface.co/api/models/ggml-org/Qwen4-35B-A3B-GGUF/tree/main : 10,948,032 + 27,989,660,224 + 4,897,230,240 = 32,897,838,496 bytes. The `Q4_K` files have the same three sizes. | Documented, sum Computed |
| ggml-org build notes | README: "`Q8_0` and `Q4_K_M`, without an imatrix; the 20B PLE n-gram table is at IQ4_NL." · "Small non-expert tensors (embeddings, attention, shared experts, PLE) are kept at Q8_0, the hyper-connections at BF16." · "The PLE n-gram table is lazy-loaded from disk under the default `--lazy-mode auto`, so it is not resident in RAM." | Documented |
| unsloth notes on the table | https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF/blob/main/engram/README.md : "`-ot per_layer_token_embd=CPU` keeps the table in system RAM, so a larger table needs more RAM, not more VRAM." Relative RMSE vs BF16: Q8_0 0.0053, Q5_1 0.0377, IQ4_NL 0.0758. "Sizes are GB = 10^9 bytes." | Documented |
| Smallest build in that repo is over 16 GB (not stated in the lesson; background for Break it 1) | UD-IQ1_S: 9,752,076,384 + 11,520,258,240 bytes = 21.3 GB | Computed |
| Qwen3.8-27B is dense, 27B, 55.6 GB | https://huggingface.co/api/models/Qwen/Qwen3.8-27B → `parameters: {BF16: 27781427952}`, `totalFileSize: 55563118992`; its card: "Number of Parameters: 27B". "Dense" (no experts) is from `research/state-of-ai-2026-12.md` §2.6, which read its config.json; not re-opened today. | Documented; "dense" second-hand |

## 3. Hugging Face launch post — https://huggingface.co/blog/qwen4 ("Welcome Qwen 4: Cutting-edge intelligence on-device", published December 4, 2026)

- "It is a natively multimodal Mixture-of-Experts (MoE) model with ~35B main parameters and ~3.8B active parameters per token and ~20.5B Per-Layer N-gram Embedding (PLE) parameters (~56B total)." Documented.
- "Checkpoints: BF16, FP8, OMLX, GGUF quantized versions". Documented. (Used as a line in the Play widget; "OMLX" is deliberately a term the decoder does not know.)
- "This layer has a per-layer embedding table (PLE), which consists of 20.5B parameters. Each token reads just 16 rows of the PLE table." Documented.
- "Multi-Token Prediction (MTP) drafter for GGUF and OMLX". Documented.
- This is Hugging Face's post, written "with the Qwen Team". The vendor's own blog page (`https://qwen.ai/blog?id=qwen4-35b-a3b`) rendered an empty article in the preview browser, so it is not cited. The lesson calls the Hugging Face page "the launch post", not the vendor's post.

## 4. Qwen Cloud model page — https://www.qwencloud.com/models/qwen4-35b-a3b (undated; opened 2026-12-25)

- "It utilizes a sparse Mixture-of-Experts (MoE) architecture with a total of 35 billion parameters—of which approximately 3 billion are activated per step—and supports a context window of 1 million tokens." Documented.
- Pricing: Input "$ 0.06 Per 1M tokens", Output "$ 0.36 Per 1M tokens" (also: implicit cache $0.003, batch "only 50% of the cost"). Documented.
- Limits: "Max Input 991K", "Max Output 128K", "Max Input (Thinking) 983K", "Max Output (Thinking) 256K", "Context 1M". Documented.

## 5. GGUF types — https://huggingface.co/docs/hub/gguf (undated; opened 2026-12-25)

- Q4_K: "4-bit quantization (`q`). … resulting in 4.5 bits-per-weight." Q6_K: "6.5625 bits-per-weight". Q5_K: "5.5 bits-per-weight". Q3_K: "3.4375 bits-per-weight". Q2_K: "2.625 bits-per-weight". IQ4_XS: "4.25 bits-per-weight". Q8_0: "8-bit round-to-nearest quantization … Legacy quantization method (not used widely as of today)." F32, F16, BF16 described as 32-bit and 16-bit floats. Documented.
- GGUF: "a binary format that is optimized for quick loading and saving of models"; llama.cpp is "a popular C/C++ LLM inference framework". Documented.
- `Q4_K_M` is not a row of that table. See "Could not confirm".

## 6. SWE-bench Verified — OpenAI, "Why SWE-bench Verified no longer measures frontier coding capabilities", February 23, 2026 — https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/

- "Since we first published SWE-bench Verified in August 2024, the industry has widely used it…"
- "The original SWE-bench evaluation was released in 2023. Each problem is sourced from a resolved GitHub issue in one of 12 open-source Python repositories and paired with the corresponding pull request (PR)."
- "We worked with expert software engineers to review 1,699 SWE-bench problems … This review process resulted in SWE-bench Verified, a curated set of 500 problems."
- "state-of-the-art progress on SWE-bench Verified has slowed, improving from 74.9% to 80.9% in the last 6 months."
- "We conducted an audit of 138 SWE-bench Verified problems that OpenAI o3 did not consistently solve over 64 independent runs."
- "We found that 59.4% of the 138 problems contained material issues in test design and/or problem description, rendering them extremely difficult or impossible even for the most capable model or human to solve."
- "35.5% of the audited tasks have strict test cases that enforce specific implementation details … 18.8% of the audited tasks have tests that check for additional functionality that wasn’t specified in the problem description"
- "We audited a 27.6% subset of the dataset that models often failed to solve and found that at least 59.4% of the audited problems have flawed test cases that reject functionally correct submissions"
- "all frontier models we tested were able to reproduce the original, human-written bug fix used as the ground-truth reference, known as the gold patch, or verbatim problem statement specifics for certain tasks"
- "This is why we have stopped reporting SWE-bench Verified scores, and we recommend that other model developers do so too." … "Until we have those, OpenAI recommends reporting results for SWE-bench Pro."
- All Documented. Computed from them: 6 points × 500 ÷ 100 = 30 problems; 59.4% of 138 = 82 (81.97); (500 − 82) ÷ 500 = 83.6%; (83.6 − 80.9) × 5 ≈ 13 problems. The "honest ceiling" is the lesson's own rough sum, labelled as such in the text. Inferred.

OpenAI, "Separating signal from noise in coding evaluations", July 8, 2026 — https://openai.com/index/separating-signal-from-noise-coding-evaluations/ : "estimate that ~30% of the tasks are broken"; "Our datapoint analysis pipeline flagged 200 (27.4%) broken tasks, while the human annotation campaign identified 249 (34.1%)."; "we retract our earlier recommendation to adopt SWE-Bench Pro." Documented.

## 7. Closed release — Anthropic, "Introducing Claude Opus 5.6 and Claude Sonnet 5.6", Published Dec 21, 2026 — https://www.anthropic.com/news/claude-opus-5-6

- "Opus 5.6 costs $4 per million input tokens and $20 per million output tokens". Documented.
- Table row "Terminal-Bench 4.1": Opus 5.6 73.0%, Sonnet 5.6 67.9%, GPT-6.3 Astra 67.3%, Gemini 4 Neon 65.2%, Gemini Helium 60.0% (second view: Opus 5.5 69.2%, Fable 5.2 68.0%). Documented.
- "Unless otherwise noted, scores are at each model’s highest effort setting where reported. For more information, see the system card." Documented.
- "† RoboDojo Sim: All scores are from our own runs." (the only row with a statement of who ran it). Documented.
- "The graphs below plot capability against cost per task." Documented.
- The post's text contains neither "1M" nor "context window", no parameter count, no training data size and no compute figure (page text searched). Documented (absence). The system card it links was not opened.
- Context and output: https://platform.claude.com/docs/en/about-claude/models/overview (`.md` version, opened 2026-12-25): Claude Opus 5.6 "1M tokens", Max output "128K tokens", "$4 / input MTok, $20 / output MTok". Documented.
- "No weights are released; used through the API and apps": the post says the models are "available today on all platforms" and gives API model IDs; it offers no download. Inferred.
- Computed: 4 ÷ 0.06 = 66.7 (written "67 times"); 20 ÷ 0.36 = 55.6 (written "56 times").

## 8. Loose words

The eleven "ask back" questions are the lesson's own advice, not quotations. Facts used inside them: the Qwen Cloud limits (§4), full-window cost 1M × $0.06 = $0.06 and 1M × $4 = $4 (Computed), RAG defined in plain words (general definition; module 9 builds it), hallucination as in the existing glossary entry.

## 9. In the wild

None. No company's own post about how it reads release claims before choosing a model was found in `research/in-the-wild.md` or by search. The lesson says so.

## 10. Suggested What's new entries (not added)

- `2026-12-03` · "Qwen4-35B-A3B: an open model whose name says 35B and whose file holds 56.8B" · what: Apache-2.0 mixture of experts model, 1M-token context, hosted at $0.06 / $0.36 per 1M tokens; the card's parameter line reads "35B with 3B activated, plus 20B n-gram embedding and 2B MTP" · why: a reminder to size a model from its file list, not its name · solidity: Shipped · lessons: `0-start/follow-an-ai-conversation` · source: https://huggingface.co/Qwen/Qwen4-35B-A3B
- `2026-12-21` · "Claude Opus 5.6 and Sonnet 5.6" · what: same prices as their predecessors ($4/$20 and $2/$10); scores reported at each model's highest effort setting · solidity: Shipped (scores: Vendor claim) · source: https://www.anthropic.com/news/claude-opus-5-6
- `2026-07-08` · "OpenAI retracts its recommendation of SWE-Bench Pro" (after retiring SWE-bench Verified on 2026-02-23) · why: two coding benchmarks in a row found to be about 30% to 60% broken on audit · solidity: Shipped · source: https://openai.com/index/separating-signal-from-noise-coding-evaluations/ (may already be listed by another lesson)

---

## Widget and flow spec

File `widgets/follow-an-ai-conversation.js`. It defines one custom element, `<claim-decoder id="cd">`, and registers one flow, `claim-questions`. No network, no model. Everything is computed from the text in the box and the reader's inputs.

### `<claim-decoder>`

**Layout.** (1) An editable text area (plain text, monospace, about 9 lines, `aria-label="Release text"`), with a **Reset** button that restores the default text. (2) Under it the same text rendered read-only with recognised spans as buttons ("chips"). Re-parse on every `input` event. (3) A detail panel for the selected chip. (4) A small inputs row, always visible: **My memory** [16] GB · **Requests a day** [10000] · **Tokens in** [2000] · **Tokens out** [500] · **Tasks in the test** [blank]. (5) A one-line legend: quantity · loose word · not recognised. At 390 px the inputs wrap two per row and the panel sits under the text.

**Default text** (each line is a real line from the release pages, except line 7, which restates two bars of the card's chart; show "Lines from the Qwen4-35B-A3B model card, the Hugging Face launch post, a GGUF file name and the Qwen Cloud price page, read 25 December 2026" under the box):

```
Qwen4-35B-A3B
Number of Parameters: 35B with 3B activated, plus 20B n-gram embedding and 2B MTP
Context Length: 1,048,576 natively.
Checkpoints: BF16, FP8, OMLX, GGUF quantized versions
Qwen4-35B-A3B-Q4_K_M
Input $0.06 Per 1M tokens, Output $0.36 Per 1M tokens
AutomationBench-AA 57.9 against 55.9 for Qwen3.8-Flash-Next
license: apache-2.0
```

**Parsing rules**, applied per line, in this order; a span claimed by an earlier rule is not offered to a later one. All matching is case-insensitive unless stated.

1. **Price pair**: `\$(\d+(?:\.\d+)?)\s*/\s*\$(\d+(?:\.\d+)?)` → kind `price`, input = first, output = second.
2. **Price single**: `\$(\d+(?:\.\d+)?)` followed within 30 characters by `per 1M`, `per million`, `/1M`, `per MTok` or `/MTok`; the span runs to the end of that unit (so "1M tokens" inside a price is never read as context). Direction: `input` or `output` if that word is within the 20 characters before the `$`; else "direction not stated". Two singles on one line, one input and one output, act as a pair for the sums. A `$` amount with no per-million unit → kind `unknown`, message "not recognised: a dollar amount without a unit".
3. **Precision label**, whole token: `F32`→32 · `BF16`,`F16`,`FP16`→16 · `FP8`,`Q8_0`,`INT8`→8 · `Q6_K`→6.5625 · `Q5_K`,`Q5_K_M`,`Q5_K_S`→5.5 · `Q4_K`,`Q4_K_M`,`Q4_K_S`→4.5 · `IQ4_XS`→4.25 · `Q4_0`,`FP4`,`NVFP4`,`MXFP4`,`INT4`→4 · `Q3_K`→3.4375 · `Q2_K`→2.625. Kind `bits`. The fractional values are from Hugging Face's GGUF table (§5); the 4, 8, 16, 32 values are the nominal bits in the label. Any other token shaped `Q\d…` or `IQ\d…` → `unknown`.
4. **Active parameters**: a token `A(\d+(?:\.\d+)?)([BMT])` standing alone or after a hyphen; or `(\d+(?:\.\d+)?)\s?([BMT])` followed by the word `activated` or `active`. Kind `active`. B = 10⁹, M = 10⁶, T = 10¹².
5. **Parameters**: `~?(\d+(?:\.\d+)?)\s?([BT])` as a whole token or hyphen segment, not followed by `tokens`; or `(\d+(?:\.\d+)?)\s?M` followed by a word starting `param`. Kind `params`.
6. **Context**: `(\d+(?:\.\d+)?)\s?([KM])` followed within two words by `context`, `token`, `tokens`, `window`, or preceded within three words by `context`, `window`, `max input`, `max output`; or an integer with thousands separators ≥ 1,000 on a line containing `context`. Kind `context`. K = 1,000, M = 1,000,000 (show the exact integer when the text gives one). A bare `1M`, `128K` and the like with no such word → `unknown`, message "not recognised: 1M of what? Write tokens or parameters."
7. **Score**: `(\d{1,3}(?:\.\d+)?)\s?%`; or a number with one decimal (`\d{1,2}\.\d`) on a line that also contains a word matching `bench|eval|score|index|arena|swe|gpqa|mmlu`. Kind `score`. Two scores on a line form a gap (first minus second).
8. **Licence identifier**: `apache-2.0`, `apache 2.0`, `mit` after the word `license:`/`licence:` or as a whole token `Apache-2.0`/`MIT`. Kind `licence`, text "A standard open licence identifier. Read the licence text for what you may do." Any other phrase after `license:`/`licence:` or ending in `License`/`Licence` → `unknown`: "a licence this decoder does not know: not recognised. Read its text."
9. **Loose words** (phrase match): `state of the art`, `sota`, `open source`, `open-source`, `1m context`, `agentic`, `reasoning`, `fine-tuned`, `fine tuned`, `rag` (whole word only), `grounded`, `hallucination-free`, `faster`, `cheaper`. Kind `loose`. The panel shows the matching question from the lesson's `ASK_BACK` table, word for word (copy the eleven strings from the `d1-askback` cell). Rule 6 runs first, so "1M context" is both a context chip ("1M") and, as a phrase, a loose chip on the word "context"; if that is awkward, give the whole phrase one chip of kind `context` whose panel also shows the ask-back question.
10. **Not recognised**: any remaining token that has no lower-case letter and either contains a digit or underscore together with a letter (`Q9_Z`, `X7`) or is 3 to 6 capital letters and not in the allow-list `GGUF, MTP, MOE, API, GPU, RAM, VRAM, PLE`. Kind `unknown`, panel: "`<token>`: not recognised. This decoder knows no term spelled this way. Look it up in the release's own notes. Do not guess." Allow-listed words get a plain chip of kind `term` with one line: GGUF "a file format for weights, used by llama.cpp"; MTP "multi-token prediction: a small part that drafts tokens ahead to speed up writing (model card)"; MOE "mixture of experts"; PLE "per-layer n-gram embedding table (launch post)"; the rest need no chip. Tokens with lower-case letters (`Qwen4`, `Qwen3.8`, `AutomationBench`, `n-gram`) and pure numbers are never flagged.

**Styling.** Quantity chips: accent underline. Loose: dashed underline in `--muted`. Unknown: dotted underline in `--bad` and the words "not recognised" in the panel in `--bad`. All chips are `<button>`s, focusable, Enter/Space selects.

**Panels and sums.** `mem` = My memory.

- `params` N: "N billion parameters: the numbers in the model's weights. Size = parameters × bits ÷ 8." Three rows at 16, 8 and 4.5 bits, each "X GB · fits / does not fit in `mem` GB". If the line has two or more `params` chips, add "This line stores a + b + … = S B" and the same three rows for S. Active chips are never added in.
- `active` A: "A billion parameters do the arithmetic for one token (mixture of experts). This predicts work per token, so speed. It does not predict memory or quality." Share: A ÷ line total when the line has a total, else A ÷ the `params` chip in the same hyphenated name, as a percentage with one decimal.
- `bits` b: "`LABEL`: about b bits per parameter." Uses the largest line total or `params` value in the text as the model size S and says so ("using 57B, the largest count in your text"): S × b ÷ 8 GB, fits or not, and "bits per weight that would fit `mem` GB: `mem` × 8 ÷ S". No `params` in the text → "no parameter count in the text to size".
- `context` C: "C tokens: the most the model can work with at once, input and output together." If the text has an input price: "one full window of input costs C × price ÷ 1,000,000".
- `price`: per request = in × p_in ÷ 10⁶ + out × p_out ÷ 10⁶; per day × requests; per 30-day month. If only one direction is in the text: compute that line and say the other price is missing.
- `score`: Tasks blank → "57.9% of how many tasks? The text does not say. Ask." With n: "57.9% of n = n × 57.9 ÷ 100 tasks", shown with one decimal (a fraction of a task is itself a hint that the score is an average or the size is wrong). With a gap: "lead: g points" and, with n, "= round(n × g ÷ 100) tasks". Always add: "Read as a percentage of tasks marked correct. Check the chart's axis: some scores are ratings, not percentages."
- `licence`, `loose`, `unknown`, `term`: text only, as above.

**Interface for the flow.** `el.value` is a JSON string `{kind, text, line, n, n2, unit, direction}` for the selected chip; when nothing is selected it is the first `score` chip, else the first chip, else `""`. The element fires a bubbling `input` event when the selection, the text or any input changes. Play ticks on the first chip click or text edit (the shell already does this on any input or click in the section).

**Expected values for the default text and default inputs** (builder: verify each)

| Click | Panel must show |
|---|---|
| `35B` in line 1 | 70.0 GB at 16 bits, 35.0 GB at 8, 19.7 GB at 4.5; none fits in 16 GB |
| `A3B` in line 1 | share 3 ÷ 35 = 8.6% |
| `35B` in line 2 | 70.0 / 35.0 / 19.7 GB, and "This line stores 35B + 20B + 2B = 57B": 114.0 / 57.0 / 32.1 GB |
| `3B activated` in line 2 | share 3 ÷ 57 = 5.3% |
| `1,048,576` | 1,048,576 tokens; one full window of input at $0.06 = $0.063 |
| `BF16` / `FP8` / `Q4_K_M` | using 57B: 114.0 / 57.0 / 32.1 GB, none fits; bits that would fit 16 GB: 2.25 |
| `OMLX` | not recognised |
| `GGUF` | term chip |
| `$0.06 Per 1M tokens` or `$0.36 …` | per request $0.00030 (0.00012 + 0.00018); per day $3.00; per month $90.00 |
| `57.9` | lead 2.0 points; Tasks blank → "of how many tasks? … Ask."; Tasks 500 → 289.5 tasks, lead = 10 tasks; Tasks 100 → 57.9 tasks, lead = 2 tasks |
| `apache-2.0` | licence chip |
| Edit `Q4_K_M` → `Q9_Z` | not recognised |
| Replace the price line with `$4/$20` | per request $0.018; per day $180.00; per month $5,400.00 |
| Type `It has 1M and is state of the art` | `1M`: not recognised ("1M of what?"); `state of the art`: loose chip with its question |
| Memory 128 | 57B at 16 bits (114.0 GB) now fits; at 64, FP8 (57.0) fits; at 48, only Q4_K_M (32.1) fits |

### Flow `claim-questions`

`<flow-player flow="claim-questions" input-from="#cd" title="One claim, six questions">`. Input: the decoder's `value`. Empty value → throw `notReady` with "Click a highlighted claim in the box first." Kind `unknown`, `loose`, `term` or `licence` → a three-step flow: the claim, "This decoder cannot turn it into a number", and the question to ask (the ask-back string, or "look it up; do not guess").

For the five quantity kinds the flow has eight steps. Drawing: the claim is a box (`data-id="claim"`, mono, on) that starts at the left (top when `narrow`) and travels along a row of six stations, one per question, labelled **Of what? · Measured how? · By whom? · Against what? · At what price? · So what for me?**. At each station a slot under it fills with an answer in normal ink, or with the word **ask** highlighted when the text does not say. Keep ids stable: `claim`, `q1`…`q6`, `a1`…`a6`. Each `a*` is clickable; its data is `{question, answer, from: "the text" | "your input" | "missing"}`.

Answers are computed from the parsed line and the whole text:

| Station | `score` | `params` | `active` | `bits` | `context` | `price` |
|---|---|---|---|---|---|---|
| 1 Of what | the words before the number on its line (the benchmark name); "version: not stated" unless the name has `v\d` or a number after it; "tasks: not stated" unless the Tasks box is filled | "N billion numbers in the weights" | "A billion parameters used per token" | "b bits per parameter" | "C tokens, input and output together" | "US dollars per 1M tokens, input / output" |
| 2 Measured how | "effort setting and harness: **ask**" | "from the name. Check: add up the file list" | "stated by the vendor" | "nominal. Real files keep some parts at more bits" | "the model's own limit. A host may allow less" | "list price. Cached and batch prices differ" |
| 3 By whom | text after `cited from`, `measured by` or `our` on any line; else "**ask**" | "the vendor" | "the vendor" | "whoever made the build" | "the vendor" | "the host" |
| 4 Against what | the second score on the line and the name after `for`, `vs` or `against`; else "**ask**" | "your memory: `mem` GB" | "the total: share %" | "your memory: `mem` GB" | "your largest prompt: **ask yourself**" | "the model you use today: **ask**" |
| 5 At what price | the price chips in the text as "$in in / $out out per 1M"; else "**ask**" (same for every kind) | | | | | |
| 6 So what for me | with Tasks n: "a lead of round(n × g ÷ 100) tasks"; else "cannot say until you know the number of tasks" | "X GB at 16 bits: fits / does not fit" | "work per token, not memory" | "S × b ÷ 8 GB: fits / does not fit" | "one full window costs $…" or "ask the price" | "$… a month at your traffic" |

Steps: 0 "The claim as written." · 1–6 one station each, caption = the question, `why` = the answer or "The text does not say. That is a question to ask." · 7 "k of 6 answered by the text. The rest are your questions." with all six slots visible and the **ask** slots highlighted.

Two pause-and-ask steps, built from the input:

- Before step 1: `score` → q "57.9 is a percentage of what?", choices "the tasks in the test" (right), "the model's parameters", "the price", reveal "Of the tasks marked correct. The text does not say how many tasks there are." · `params` → q "35B counts what?", choices "parameters" (right), "bytes", "tokens" · `active` → q "What does the active count mostly predict?", choices "work per token" (right), "memory", "answer quality" · `bits` → q "What does this label count?", choices "bits per parameter" (right), "billions of parameters", "tokens" · `context` → q "Does this number include the model's answer?", choices "yes, input and output together" (right), "no, input only" · `price` → q "Which side usually costs more per token?", choices "output" (right when p_out > p_in, else "input"), "input".
- Before step 6, numeric and computed: `score` with a gap g → "A lead of g points on a test of 500 tasks is how many tasks?", accept round(500 × g ÷ 100), reveal the sum · `score` without a gap → "N% of 500 tasks is about how many tasks?", accept round(5 × N), tolerance 1 · `params` → "At 16 bits each, how many GB is NB?", accept 2 × N, tolerance 0.5 · `bits` → "S B at b bits: how many GB?", accept S × b ÷ 8, tolerance 0.5 · `active` → "What percentage of the total is active?", accept the share, tolerance 0.5 · `context` → skip the second ask when there is no price; else "One full window of input costs how many dollars?", accept C × p_in ÷ 10⁶, tolerance 0.01 · `price` → "One request with `in` tokens in and `out` tokens out costs how many dollars?", accept the per-request sum, tolerance 10%.

Never put the accepted answer in the previous step's `data`.

**Expected for the default selection** (first score chip, `57.9`, defaults): station 1 "AutomationBench-AA · version: not stated · tasks: not stated"; 2 **ask**; 3 **ask** (the default text has no "cited from"; adding the line `Scores are cited from Artificial Analysis` must change station 3 to that text); 4 "55.9 for Qwen3.8-Flash-Next"; 5 "$0.06 in / $0.36 out per 1M"; 6 "cannot say until you know the number of tasks" (with Tasks = 500: "a lead of 10 tasks"). First ask: "the tasks in the test". Second ask accepts 10. Final step: "3 of 6 answered by the text" (stations 1, 4, 5; station 1 counts as answered when a benchmark name was found).
For `35B` in line 1 with memory 16: 1 "35 billion numbers in the weights"; 2 "from the name…"; 3 "the vendor"; 4 "your memory: 16 GB"; 5 "$0.06 in / $0.36 out per 1M"; 6 "70.0 GB at 16 bits: does not fit"; second ask accepts 70.

## Numbers and outputs quoted in the prose

All **Run** with local `python3` on 25 December 2026 (`code/0-start/follow-an-ai-conversation.py` exits with "all checks passed"; every cell's solution passes its check and every starter fails with `NameError`).

| Where | Quoted | Real output |
|---|---|---|
| Predict | 70 GB; 113.6 GB; 57 × 2 = 114 | `weight_gb(35e9, 16)` = 70.0; file 113,646,872,640 bytes = 113.6 GB |
| Step 1 | 70.0, 114.0; FP8 57.0 against 60.2; Q4_K_M 32.1 against 32.9 | as printed (32.0625 rounds to 32.1; 60.173 → 60.2; 32.898 → 32.9) |
| Step 2 | 114.0 GB against 54.0; 5.3%; 100.0%; "about twice"; "nine times" | `114.0`, `54.0`, `5.3%`, `100.0%`; 114 ÷ 54 = 2.1; 27 ÷ 3 = 9 |
| Step 3 | 30 problems; 2, 10, 100 tasks; `None` | as printed |
| Step 4 | card's chart 2 questions; meeting 6 | as printed (tasks and setting; all but "compared with") |
| Break it 1 | none fits; 32.1 GB; 2.25 bits; second run with 35e9: 19.7 GB | first run 114.0 / 57.0 / 32.1 and 2.25. Second run prints 70.0 / 35.0 / 19.7, none fits, and 3.66 bits (not quoted) |
| Break it 2 | 82 flawed; 83.6%; about 13 problems | `82`, `83.6%`, `about 13` |
| Right now | 67 times, 56 times | 66.7, 55.6 |
| Go deeper, ask_back | two questions; four; `not recognised` | as printed |
| Go deeper, bits | 16.00; 8.47 | as printed |
| Go deeper, cost | $0.0192 and $1.20 per attempt; $0.06 against $1.33; $11.73 against $1.89 | `0.0192`, `1.20`; `0.06` (0.064), `1.33`; `11.73`, `1.89` |
| Common mistakes | 113.6 GB is 105.8 GiB | 113,646,872,640 ÷ 2³⁰ = 105.84 |
| Go deeper | Qwen3.8-27B: 27,781,427,952 parameters in 55.6 GB; sum says 54 GB | 55,563,118,992 bytes; 27e9 × 2 = 54 GB |
| Loose words | full window: about 6 cents; $4 | 1,000,000 × 0.06 ÷ 10⁶ = $0.06; × 4 = $4 |

Likely wrong answers tested against the checks (each fires the message written for it): step 1 without `/ 8`, without `/ 1e9`, with `1024**3`, with bits and 8 swapped, and `card_says` as 35e9, 60e9, 55e9, 57; step 2 memory from active, share as a percentage, share inverted; step 3 without `/ 100`, with one score only, with a ratio; step 4 `field not in claim`, `is None`, the test reversed, returning field names; ask_back without `.lower()`, returning `[]` or a string; bits_per_weight without `* 8`, with `/ 8`; cost_per_solved multiplied, ignoring the failure cost, charging it on every attempt, adding it after dividing.

## Could not confirm

- **The vendor's own launch post.** `https://qwen.ai/blog?id=qwen4-35b-a3b` loads an empty article shell (title "Qwen", "0 words") in the preview browser and by fetch. The lesson therefore uses the model card and Qwen Cloud page as the vendor's statements and the Hugging Face post as the launch post. If the orchestrator wants a vendor-authored post, this needs another look.
- **Number of tasks in AutomationBench-AA and Terminal-Bench 4.1.** Not on the model card, not on tbench.ai's front page, not found on Artificial Analysis. The lesson uses this absence (the function returns `None`).
- **Artificial Analysis's own numbers for this model.** A fetch summary of https://artificialanalysis.ai/models/qwen4-35b-a3b returned Terminal-Bench 4.1 21.7%, AutomationBench-AA v1.5 49.1%, FrontierCode-AA 2.0 16.1%, Intelligence Index 24, price $0.06 / $0.36, context 984k. These differ from the card (21.2; 57.9 with no version). The page is rendered by script and the values were not seen directly, so none of this is in the lesson. Worth a direct look by the claim checker: if confirmed, "the card cites a tester whose page now shows a different number and version" is a strong line for the Right now box.
- **What the `_M` in `Q4_K_M` means.** Not in Hugging Face's GGUF table; llama.cpp's quantize README uses the label without defining it. The lesson says only that `Q4_K_M` is not in the table and that the `Q4_K` and `Q4_K_M` files of this model have the same sizes.
- **GPQA subset size.** The arXiv abstract (2311.12022) gives 448 questions; the 198-question "Diamond" subset was not confirmed on a page opened today, so GPQA is not used. Harder exercise 2 uses "a test of 198 questions" as an unnamed example.
- **Who or what "Inkling2 Mini" is.** It is a bar in the chart. The lesson names it and says nothing else about it.
- **Anthropic's system card for Opus 5.6** was not opened. The Right now box says so. Task counts and who ran each benchmark may be stated there.
- **"Dense" for Qwen3.8-27B** rests on `research/state-of-ai-2026-12.md` (config read by the researcher), plus today's API record showing one 27.78B block of parameters and a card that lists no experts. Its config.json was not re-opened today.
- **The effective bits per weight of the Q4_K_M GGUF.** The GGUF repo keeps the MTP head and vision encoder in separate files, so the parameter count inside the three main files is not known exactly. The lesson gives no figure, only "above 4.5".

## Notes for later stages

- **Builder.** The element name is `<claim-decoder>`, the flow is `claim-questions`, the front matter says `widget: follow-an-ai-conversation`. The ask-back strings in the widget must equal the `ASK_BACK` strings in cell `d1-askback`. The lesson's Play text says "Click **35B**, then **A3B**", "Set the memory box", "Click the price. Type your traffic", and "Change `Q4_K_M` to `Q9_Z`": keep those four interactions working as worded. `b1-cell` needs `s1-weights` and tells the reader to change `57e9` to `35e9` for a second run: the output changes from 114.0 / 57.0 / 32.1 to 70.0 / 35.0 / 19.7.
- **Links to lessons being written in parallel:** `#/l/0-start/kinds-of-models` and `#/l/0-start/context-window-and-limits` (the files exist as drafts). This lesson does not use their catch-up cards (`open-weights`, `reasoning-tokens`, `context-window`); it links to the lessons. If those cards exist at walk-through time, a `<catch-up id="open-weights">` at "Licence" in The idea and `<catch-up id="context-window">` at "Context" would fit, and then `needs` should gain them.
- **Forward links to planned lessons:** `4-architectures/mixture-of-experts`, `7-inference/quantization`, `5-training/distillation`, `11-evals/why-benchmarks-break`, `11-evals/arenas-and-elo`. All are `planned` in the curriculum today.
- **Catch-up cards written:** `model-size-and-memory`, `reading-a-benchmark-claim` (both point into this lesson). Glossary entries added through `tools/add.py`: quantization, bits-per-weight, mixture-of-experts, active-parameters, dense-model, benchmark, contamination, percentage-point, model-card, gguf, distillation, state-of-the-art, rag, grounding. Later lessons that build these (quantization, MoE, distillation, RAG) will want to repoint the `lesson` field. Six resources added.
- **Core length.** 1,281 words outside reveals and "why" boxes, 1,751 with them; four Code along steps; two Break it experiments. Honest estimate 20 minutes: Predict 1, Play 3, The idea 5, Code along 8, Break it 3. If the walk-through runs over, move the third meeting question (`m-tuned`) and its catch-up to Go deeper first.
- **Moving parts to re-check on `review_after`:** every number in the Right now box; the Qwen Cloud price and limits; whether the GGUF file sizes changed; whether OpenAI has named a replacement benchmark.
- **Rendering check done:** the draft page loads with ten sections, 9 cells, 7 predict questions, 2 break-its, 3 hand notes, 3 catch-ups, the summary note and the resource list; no KaTeX was triggered by the dollar amounts and no table overflows at 1280 px. Cells were run with local `python3`, not in the browser.
- **Exam.** The invented post in the exam is labelled as invented. Question 12 is the question the lesson cannot answer (quality lost at 4 bits). Question 11 is the cumulative CTO question.
