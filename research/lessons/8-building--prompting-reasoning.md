# Claims sheet: 8-building/prompting-reasoning

Stage 1, written 2026-12-25. Vendor documentation pages were fetched on that date as Markdown (the page address with `.md` added) and searched for each quotation by script. arXiv records were read from the arXiv API (`export.arxiv.org/api/query?id_list=…`), which returns the title, authors, dates and abstract. The saved copies were deleted after the quotations were checked.

## The decision about the model, and how it was reached

The stand-in cannot show that room to work changes an answer, so the lesson never uses it for that. The lesson is built on a labelled recording of one small open model that has a thinking switch, with the reader's code computing every score, plus one optional `llm` cell for the reader's key with no result claimed.

| Model | Repository and commit | File | Role |
|---|---|---|---|
| Qwen3-0.6B | `onnx-community/Qwen3-0.6B-ONNX` at `79346d370dfae34801d26993fda9ae2372900fd0` | `onnx/model_q4f16.onnx`, 569,789,750 bytes | The main recording: all three ways on the same weights |
| SmolLM2-1.7B-Instruct | `HuggingFaceTB/SmolLM2-1.7B-Instruct` at `31b70e2e869a7173562077fd711b654946d38674` (the site's `large`) | `onnx/model_q4f16.onnx` | Go deeper only: a model with no thinking mode |

Harness: a script pasted into a page of the local site. It imports Transformers.js 4.3.2 from the pinned CDN address, loads tokenizer and model on WebGPU with `dtype: 'q4f16'` and the commit above, applies the model's own chat template to one user message (`enable_thinking` true or false for Qwen3), and calls `model.generate` with `do_sample: false`. The copy of the script is `harness.js` in the stage's scratch folder. Qwen3 was removed from the browser cache afterwards, and the model lock was removed.

What was tried, in order, so that later stages can state it:

1. A first version of `direct` used the prompt sentence "Reply with the number only." On one problem the model wrote its working anyway.
2. Three other "number only" wordings were tried on four problems each. "Output only the final number. No words, no steps." was the one the model obeyed most, and it became the `told` and `think` wording. Two further wordings ("Reply with just the number.", "Give only the final number as your reply.") were run on all 20 with a limit of 24 tokens and each got 2 of the 5 lookups right. Those two runs were read on screen and not stored.
3. `told` scored 1 of 20, with every lookup wrong. That looked like an effect of the wording on a very small model and not of missing working, so `direct` was redefined as a forced answer: the reply is started with `Answer:` and the first line is kept. This was decided after seeing the `told` results and before scoring the answer-first runs by first line.
4. A mode that asked in words for "the first line as: Answer: <number>, then explain" was recorded on both models and dropped: Qwen3 wrote the placeholder and worked below it. It is not in the library.
5. The parser was changed twice after results were seen: from "first number after the marker" to "the first line after the last marker that has a number, last number on it" (so that `10 × 4 = 40` reads as 40), and the no-marker case was set to "last number in the text". The final rule was then applied to everything. Scores under the first rule differed on the answer-first runs only.
6. The eight held-out problems were written before any of them was run. No prompt, problem or rule changed after their results.

Each greedy run was made once. No run was repeated on another machine.

`code/_lib/reasoning_runs.py` was written by a script (`make_lib.py` in the scratch folder) from the files the browser saved, so that the replies are copied byte for byte. A check in the same session compared the library's replies with the saved files.

## Claims and sources

### Papers (read from the arXiv API record)

| Claim in the lesson | Quote | Source |
|---|---|---|
| Kojima: one sentence, 17.7% to 78.7% | "simply adding "Let's think step by step" before each answer" · "increasing the accuracy on MultiArith from 17.7% to 78.7% and GSM8K from 10.4% to 40.7% with large InstructGPT model (text-davinci-002)" | https://arxiv.org/abs/2205.11916, published 2022-05-24 |
| Wei: the technique with worked examples (resource note, front matter) | "a simple method called chain of thought prompting, where a few chain of thought demonstrations are provided as exemplars in prompting" | https://arxiv.org/abs/2201.11903, published 2022-01-28 |
| Sprague: 20 datasets, 14 models, maths and logic | "ran our own evaluations of 20 datasets across 14 models" · "CoT gives strong performance benefits primarily on tasks involving math or logic, with much smaller gains on other types of tasks." · "a quantitative meta-analysis covering over 100 papers" | https://arxiv.org/abs/2409.12183, published 2024-09-18 |
| Meincke: little gain on reasoning models | "For models designed with explicit reasoning capabilities, CoT prompting often results in only marginal, if any, gains in answer accuracy. However, it significantly increases the time and tokens needed to generate a response." | https://arxiv.org/abs/2506.07142, published 2025-06-08 |
| Wang: self-consistency, 2022 | "It first samples a diverse set of reasoning paths instead of only taking the greedy one, and then selects the most consistent answer" | https://arxiv.org/abs/2203.11171, published 2022-03-21 |
| Turpin: unfaithful explanations | "reordering the multiple-choice options in a few-shot prompt to make the answer always "(A)"--which models systematically fail to mention in their explanations" · "CoT explanations can systematically misrepresent the true reason for a model's prediction" | https://arxiv.org/abs/2305.04388, published 2023-05-07 |
| Chen: reveal rate | "for most settings and models tested, CoTs reveal their usage of hints in at least 1% of examples where they use the hint, but the reveal rate is often below 20%" | https://arxiv.org/abs/2505.05410, published 2025-05-08 |
| Liu (front matter source only, not quoted in the text) | "In three of these tasks, state-of-the-art models exhibit significant performance drop-offs with CoT" | https://arxiv.org/abs/2410.21333, published 2024-10-27 |

### Vendor pages (the dated boxes, Break it, Go deeper)

| Claim | Quote | Source |
|---|---|---|
| Adaptive thinking | "Adaptive thinking is how Claude thinks: for each request, it determines whether to think and for how long." | https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive |
| Sizes from one test | "In one test at the default effort, a question about a capital city took 0–6 thinking tokens. A pricing problem with two options took 90–163." | same |
| Cannot turn thinking off on three models | Table "Thinking types by model", column `"disabled"`: "400 error" for Fable 5.2, Opus 5.6, Sonnet 5.6; "Off, at `high` or lower" for Haiku 5.5 | https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration |
| Effort is not a budget | "Effort is a behavioral signal, not a strict token budget." Levels `low`, `medium`, `high`, `xhigh`, `max` | https://platform.claude.com/docs/en/build-with-claude/effort |
| Cache and effort (In production) | "Changing it between requests can invalidate all or part of the prompt cache." | same, Best practices |
| Billing | "Thinking has no separate price. The tokens that Claude uses to think are billed as output tokens, whether or not the response shows them." | https://platform.claude.com/docs/en/build-with-claude/thinking/pricing |
| Thinking comes back as input (In production) | "A thinking block that stays in the context counts as input at the length of the full thinking, not of its summary." | same |
| Fallback to written steps | "When thinking is off, you can fall back on chain-of-thought (CoT) prompting. Ask Claude to think through the problem first and to put its final answer in `<answer>` tags so you can extract it." | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices |
| Models may decline | "These models might decline a prompt that asks them to write their reasoning, for example in `<thinking>` tags." (about "Models with safety classifiers") | same |
| `reasoning_extraction` | "A `reasoning_extraction` refusal usually comes from a prompt that asks Claude to put its thinking or reasoning in the output, word for word or in a fixed format" · "Why Claude gave an answer \| A short explanation or the evidence behind the result" · table "Categories by model": Fable 5.2 "All six"; Opus 5.6 lists `reasoning_extraction`; Sonnet 5.6 "All six"; "Claude Sonnet 5.5, Claude Haiku 5.5 \| All but `cryptanalysis`" | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/reference/categories |
| Opus 5.6 and bare numbers | "When you ask for only a number at `low` or `medium` effort, Claude Opus 5.6 occasionally skips steps and miscalculates." · "Before you give a number, work the calculation out step by step, in your thinking or with a tool, even when the user asks for the number only." | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6 |
| Fable 5.2 thinks before greetings | "At `high` and above, the model thinks before almost every reply, including a reply to a greeting." · "In Anthropic's testing, an instruction to answer directly without deliberating didn't stop the model from thinking at `medium` and above." | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2 |
| OpenAI adaptive, default | "The models also reason adaptively across reasoning efforts, using fewer tokens for simpler tasks and thinking harder for complex tasks." · "When you omit effort in either API, the model defaults to `medium`." | https://developers.openai.com/api/docs/guides/reasoning |
| OpenAI empty reply | "This might occur before any visible output tokens are produced, meaning you could incur costs for input and reasoning tokens without receiving a visible response." | same |
| OpenAI on step-by-step prompts | "**Avoid chain-of-thought prompts**: Since these models perform reasoning internally, prompting them to "think step by step" or "explain your reasoning" is unnecessary." The page opens: "reasoning models (o3 and o4-mini, for example)" | https://developers.openai.com/api/docs/guides/reasoning-best-practices |
| Gemini | "Gemini models engage in dynamic thinking by default, automatically adjusting the amount of reasoning effort based on the complexity of the request." · "**Simple tasks**: Use minimal thinking for fact retrieval or classification" | https://aistudio.google.com/docs/thinking (fetched as `ai.google.dev/gemini-api/docs/thinking.md.txt`; the file names aistudio.google.com as its home) |
| Prices | Claude Haiku 5.5 "$0.10 / MTok" in, "$0.50 / MTok" out (prompts up to 100,000 tokens); Claude Opus 5.6 "$20 / MTok" out. GPT-6 Luna "Input \| $0.1 \| 1M tokens", "Output \| $0.5 \| 1M tokens" | https://platform.claude.com/docs/en/about-claude/pricing · https://developers.openai.com/api/docs/models/gpt-6-luna |
| "at most about $0.01" a run | Ours: 16 × (120 × 0.10 + 1,024 × 0.50) ÷ 1,000,000 = $0.0084, rounded up. The 120 input tokens are an allowance | computed |
| Cost and wait table in Go deeper | Ours: tokens per right answer × $20 ÷ 1,000,000, and ÷ 50 tokens a second. The 50 is an assumed round number and the lesson says so | computed |

The vendor pages use a curly apostrophe; the lesson's quotations use a straight one.

### The model

| Claim | Quote | Source |
|---|---|---|
| 0.6 billion weights, open | "Number of Parameters: 0.6B" · `license: apache-2.0` | https://huggingface.co/Qwen/Qwen3-0.6B |
| Thinking between tags | "In this mode, the model will generate think content wrapped in a `<think>...</think>` block, followed by the final response." | same |
| Greedy advised against | "For thinking mode, use `Temperature=0.6`, `TopP=0.95`, `TopK=20`, and `MinP=0` … **DO NOT use greedy decoding**, as it can lead to performance degradation and endless repetitions." · non-thinking: "`Temperature=0.7`, `TopP=0.8`, `TopK=20`" (used for `VOTES`) | same |
| File and commit | `onnx/model_q4f16.onnx`, 569,789,750 bytes; `sha` 79346d370dfae34801d26993fda9ae2372900fd0 | https://huggingface.co/api/models/onnx-community/Qwen3-0.6B-ONNX and its `/tree/main/onnx` listing |
| "Claude models from 4.6 on refuse a prefill" | Not checked in this stage. It rests on the published lesson `0-start/messages` and its glossary entry `prefill` | see that lesson's claims sheet |

### In the wild

| Card | Checked on the company's page | Source |
|---|---|---|
| `anthropic-effort-default` | "On March 4, we changed Claude Code's default reasoning effort from high to medium to reduce the very long latency—enough to make the UI appear frozen—some users were seeing in high mode. This was the wrong tradeoff. We reverted this change on April 7 after users told us they'd prefer to default to higher intelligence and opt into lower effort for simple tasks." · "Claude Opus 4.6 in high effort mode would occasionally think for too long, causing the UI to appear frozen and leading to disproportionate latency and token usage for those users." · "In our internal evals and testing, medium effort achieved slightly lower intelligence with significantly less latency for the majority of tasks." · "explained the rationale via in-product dialog" · "Soon after rolling out, users began reporting that Claude Code felt less intelligent." · "(notices on startup, an inline effort selector, and bringing back ultrathink), but most users retained the medium effort default" · "All users now default to xhigh effort for Opus 4.7, and high effort for all other models." Page shows "Published Apr 23, 2026" | https://www.anthropic.com/research/april-23-postmortem (the `/engineering/` address redirects there) |

No second company was found that chose differently with a measured result, so there is one card.

### Statements labelled or meant as inference

- "Why writing it down helps" in Go deeper (one pass through a fixed stack of layers per token, so a chain of dependent steps needs tokens). The lesson calls it "the usual account" and "not a proof". No paper is cited for it. The video chapter is linked as optional viewing only.
- "We found no vendor table that gives accuracy by kind of problem for each effort level." Our reading of the pages above, tagged not-public.

## What's new candidate

None new. `0-start/kinds-of-models` already proposed "Thinking is on by default across current Claude, GPT and Gemini models" and listed this lesson. A possible second entry, for the orchestrator to decide: `{"date": "2026-12-25", "title": "Asking Claude to write its reasoning can be refused", "what": "Anthropic's refusal categories page lists reasoning_extraction for Claude Fable 5.2, Opus 5.6, Sonnet 5.6 and Haiku 5.5. It is usually triggered by a prompt that asks for the model's thinking or reasoning in the output, word for word or in a fixed format. The page is undated; this is the day it was read.", "why": "Older prompts with a scratchpad or a reasoning field in JSON can now fail instead of helping.", "solidity": "Shipped", "lessons": ["8-building/prompting-reasoning"], "source": {"title": "Refusal categories", "url": "https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/reference/categories"}}`

## Widget and flow spec

File: `widgets/prompting-reasoning.js`. It defines the element `<reason-lab>` and registers the flow `tokens-before-answer`. No model is loaded. Everything shown is the recording, and must be labelled so.

### Data

The widget needs `PROBLEMS` and `RUNS` (the three modes `direct`, `steps`, `think`, twenty runs each) from `code/_lib/reasoning_runs.py`, copied into the widget as a constant with the strings identical, including line breaks, `<think>` tags and the leading space of the direct replies. A short standard-library Python snippet can print them as JSON; compare the result with the Python file before using it. The other recordings in the file are not needed.

The parser, re-implemented in JavaScript exactly as in the Python file:

- `numbers(text)`: every match of `/\d[\d,]*(?:\.\d+)?/g`, commas removed, as numbers.
- `visible(reply)`: the part after the last `</think>`; the empty string if there is a `<think>` and no `</think>`; else the reply.
- `finalAnswer(reply)`: take `visible`. If it contains `Answer:`, keep what follows the last one, split it into lines, and keep the first line that has a number (or nothing). The answer is the last number in the kept text, or none.
- A run is right when `finalAnswer(reply) === problem.answer`.

### `<reason-lab id="lab">`

- A header line, always visible: "Recording: Qwen3-0.6B, run in a browser on 25 December 2026, always the most likely next token. Not Claude or GPT."
- **Problem chips**, 20, grouped under the four kind names in the order of `PROBLEMS`. Each chip shows the id. Default `tank`. Arrow keys move between chips. Selecting one sets the element's `value` to the id and fires `input` (bubbling). The first click or key press counts as play.
- **The question** of the selected problem and "right answer: N".
- **Three columns**, `direct`, `steps`, `think` (stacked under 560 px), each with:
  - one line saying what was done: direct "reply started with `Answer:`, first line kept"; steps "prompt adds: Work it out step by step. Then write the last line as: Answer: <number>"; think "thinking mode on, told to output only the final number";
  - the reply in monospace, line breaks kept. For `direct`, a muted `Answer:` in front of the reply, labelled as written by us. For `think`, the text between `<think>` and `</think>` in muted colour inside a box that shows its first 4 lines with a "show all the thinking" toggle; the text after `</think>` in normal colour. A run with `cut: true` ends with a line in the error colour: "stopped at the limit of 1,000 tokens, still thinking: no answer";
  - "answer found: N" or "answer found: none", then a tick or a cross with an accessible label;
  - a horizontal bar whose length is in proportion to `out`, on one shared scale for the three columns (the widest is the largest `out` of the three), with the `thinking` part muted, and the text "N output tokens" (and ", M of them thinking" when M > 0).
- **Totals**, always visible under the columns: a small table of the four kinds and "all 20" by the three modes, each cell "right of 5 · tokens", computed from the data with the parser, the row of the selected problem's kind highlighted.
- `value`: the id of the selected problem.

Expected numbers for the builder to verify. Totals: lookup 5·44, 5·183, 5·645; two-step 1·41, 4·608, 5·1338; multi-step 1·61, 3·942, 0·4137; big-sum 1·74, 3·465, 5·2692; all 8·220, 15·2198, 15·8812. For `tank`: direct answer 125, wrong, 9 tokens; steps 240, right, 198 tokens; think none, wrong, 1,000 tokens, all thinking, cut. For `days`: 7 right 8 tokens; 7 right 15 tokens; 7 right 102 tokens, 99 thinking. For `mul3x2`: 10193 wrong 18; 9963 wrong 101; 10063 right 812, 805 thinking.

The lesson's Play section asks the reader to compare the three token counts for `days`, to see which way is right on `tank` and `mul3x2`, and to find in the totals the kind where think got nothing right. All three must be visible without opening anything.

### Flow `tokens-before-answer`

Input: the selected problem id from `#lab` (default `tank` when there is no value). Unknown id: throw `new Error('Pick one of the 20 problems in the box above.')`.

Layout, wide: three horizontal lanes labelled direct, steps, think. Each lane is a strip: a box "question" at the start, then a box for what is written before the answer whose width is in proportion to the number of tokens before the answer (capped so that it fits; print the count in it), then a small box "A" with the answer found, or "no answer". Narrow: the lanes stacked, each strip top to bottom. Keep ids stable (`q-<mode>`, `work-<mode>`, `a-<mode>`, `bar-<mode>`).

The count printed in the middle box: direct has no middle box (the answer is the first thing written). For steps print `out`, labelled "tokens in the reply, answer line included", because the recording does not say where the answer line starts. For think print `thinking`.

Steps (seven, two with a question):

1. Caption "One question, sent three ways." Draw the three question boxes only. `data`: `{question}`.
2. Caption "direct: the answer comes at once." Draw lane 1: no working box, the A box with the direct answer and a tick or cross. `why`: "Nothing was written before it, so it was worked out in one step." `data`: `{reply, answer, right, tokens}` for direct.
3. **Ask before drawing**: "With steps, the model writes its working first. Which can the answer use: the working, or only the question?" choices: "the question and the working", "only the question"; accept "the question and the working"; reveal "Each token is worked out from all the tokens before it, and the working is now among them." Then draw lane 2 with an arrow from the working box to the A box. Caption "steps: working first, then the answer." `data` for steps, with the first 200 characters of the reply.
4. Caption "think: the same, in a part set aside for thinking." Draw lane 3's thinking box in muted colour with its token count, no answer yet. `data`: `{thinking_tokens, starts: <first 200 characters of the thinking>}`. This step's `data` must not contain the answer or whether the run was cut.
5. **Ask before drawing**: "The limit was 1,000 tokens. Did the thinking end in time?" choices "yes", "no"; accept the truth for this problem (`cut` false → "yes"); reveal for a cut run "No. It was still thinking at 1,000 tokens, so there is no answer, and all 1,000 are billed.", else "Yes: N tokens of thinking, then the answer." Then draw lane 3's A box (answer and mark, or "no answer").
6. Caption "The bill: every token written, thinking included." Under each lane a bar in proportion to `out`, the thinking part muted, with the count. `data`: the three `out` values.
7. Caption built from the data: "Right here: <the modes that were right, or 'none'>. Cheapest right answer: <mode>, N tokens." `why`: "Try a problem of another kind in the box above."

For the default input `tank` the flow shows: direct answer 125, wrong, 9 tokens; steps 240, right, 198; think no answer, 1,000 tokens; step 5 accepts "no"; step 7 "Right here: steps. Cheapest right answer: steps, 198 tokens." For `days`: 7, 7, 7; 8, 15, 102 tokens; step 5 accepts "yes" (99 tokens of thinking); step 7 "Right here: direct, steps, think. Cheapest right answer: direct, 8 tokens."

### Not in the spec, on purpose

No live model. Qwen3-0.6B is not one of the site's pinned models, and a thinking run can take a thousand tokens. If a later stage wants a live box, it would mean pinning a sixth model (about 570 MB, WebGPU); that is the orchestrator's decision.

## Numbers and outputs quoted in the prose

All from `code/_lib/reasoning_runs.py` with the lesson's parser. `code/8-building/prompting-reasoning.py` asserts the main ones. Every cell was run from a terminal in the page's order.

| Where | Number or output |
|---|---|
| Predict 1 | tank: direct `**125 litres** are left.`, 9 tokens; steps 240, 198 tokens, four steps; think cut at 1,000, quotes "But that seems odd" and 620; with a limit of 2,500: 240 after 1,752 tokens |
| Predict 2 | days, think: 102 tokens, 99 thinking; direct `A week has 7 days.`, 8 tokens; 102 ÷ 8 = 12.75, written as "a thirteenth" |
| The idea, summary note | The table: see the widget totals above. think 0 of 5 on multi-step: tank, pencils and rolls cut, bus 18, wages 110. Thinking tokens 8,733 of 8,812, answers 79 |
| The idea | A steps reply wrote `96 - 50 - 30 = 26` (rolls) |
| Step 1 output | pens 8/30, 8/97, 8/259; tickets None/4, None/89, 42/326; tank 125/9, 240/198, None/1000 (answer/tokens for direct, steps, think) |
| Step 2 output | the table; "4,137 of its 8,812 tokens, 47%" (46.9%) |
| Step 3 output | lookup → direct 5/5 44; two-step → think 5/5 1338; multi-step → steps 3/5 942; big-sum → think 5/5 2692; routed 18/20 5016; always direct 8, 220; steps 15, 2198; think 15, 8812 |
| Break it 1 | limit 64: 0 answered, 1,280 billed; 128: 2, 2 right, 2,489; 256: 7, 7, 4,443; 512: 14, 13, 6,704; 1000: 17, 15, 8,812. pens needs 259. think_long: tank 240 after 1,752; pencils 26 after 1,194 (1,177 thinking); rolls 12 after 1,065 |
| Break it 2 | first line right 8 of 20, end of reply right 14 of 20. Rows that differ: train, pages, eggs (0 → 9), tickets, tank (125 → 230), pencils (36 → 27), wages, add3. Bus: 12, working 18, last line 12 |
| Optional key cell, no key | Stand-in: 3/8 right, 304 output tokens, both ways. Sums in 3, 4 and 7 tokens |
| Go deeper, parser | 10 of 20 steps replies contain `<number>` or a number in angle brackets; 9 of them still parse |
| Go deeper, told | 1 of 20; lookups `2`, `9`, `1`, `20`, `0`; eggs, wages and rolls cut at 60 tokens |
| Go deeper, think_steps | 13 of 20, 10,273 tokens, 5 cut; multi-step 1/5, big-sum 2/5 |
| Go deeper, vote | 27 of 50 single samples right; vote right 7 of 10 for 7,282 tokens; greedy steps on the same ten: 6 right, 1,407 tokens |
| Go deeper, held-out | the 20: routed 18, 5,016; steps 15, 2,198. Held out: routed 6 of 8, 2,534; steps 6 of 8, 821; direct lookups 2 of 2 for 14 tokens; multi-step 0 of 2 every way |
| Go deeper, other model | SmolLM2 direct 6 of 20 (261 tokens), steps 12 of 20 (2,675); lookup 5/5 both; two-step 1/5 and 5/5; multi-step 0/5 both; big-sum 0/5 and 2/5 |
| Go deeper, bill | per right answer 27.5, 146.5, 587.5 (587.47); wasted 116, 643, 4,137 |

## Could not confirm

- **Anything about Claude or GPT on these problems.** No key was used. The optional cell was run with the stand-in only.
- **That the recording reproduces elsewhere.** One machine, one browser, WebGPU, the q4f16 file, each greedy run once. `VOTES` was sampled without a seed and cannot be reproduced.
- **Token counts of `direct`.** They were made by tokenising the recorded text again and counting up to the first token that holds a line break (or to the end marker). For every answer-first run the re-tokenised length equalled the generated length, so the count should be exact, but it was not read from the generated ids.
- **Whether three `think` runs hit the limit because of greedy decoding.** The model card warns that greedy decoding can repeat. With 2,500 tokens all three finished, so they were not endless loops. The lesson states the setting and does not claim a cause.
- **The two "number only" wordings that were not stored** (item 2 above). The lesson no longer mentions them.
- **OpenAI's current models and "avoid chain-of-thought prompts".** The best-practices page still speaks of o-series models. The lesson says so. No page was found that repeats the advice for GPT-6 by name.
- **Google's page address.** See the table.
- **The prefill claim** rests on an earlier lesson.
- **The mechanism in "Why writing it down helps"** is an explanation, not a sourced claim.
- **Heading anchors** used by the five glossary entries (`~step-1-find-the-answer-in-a-reply`, `~exercise-vote-over-several-samples`, `~the-idea`, `~break-it`, `~predict`) were not opened in the browser.
- **Nothing was opened in the browser in this stage** except the harness page. The lesson page itself was not rendered.

## Notes for later stages

- **Builder.** The widget is a viewer of a recording. A new shared file was added: `code/_lib/reasoning_runs.py` (147 KB). Cells load it with `uses="reasoning_runs"`. It defines working versions of `numbers`, `visible`, `final_answer`, `score`, `bill`, `route` and `vote`; the cells define `visible`, `final_answer`, `score`, `route`, `bill`, `vote` and `routed` again. Cell ids: `s1-answer`, `s2-score`, `s3-route`, `b1-cell`, `b2-cell`, `m1-real` (`llm`, no check), `d1-told`, `d2-both`, `d3-vote`, `d4-held`, `d5-other`, `d0-bill`. From a terminal: every solution passes, every starter with a gap fails with `NameError: name '____' is not defined`, and 26 likely wrong answers each reach a message that names the mistake, with one exception: in `s1-answer`, returning `None` from `visible` raises `TypeError: argument of type 'NoneType' is not a container or iterable` from the reader's own loop before the check runs. The first hint decodes it. Please run all cells in the browser, check that the size of the library does not slow a cell noticeably, and check that `$$ \boxed{240} $$` and `$24 + 18 = 42$` inside backticks in the Go deeper table are not turned into maths.
- **Builder.** Two `<predict-q>` in Predict, one in The idea (`i-zero`), one in each experiment. The summary note is `content/notes/8-building/prompting-reasoning.html`.
- **Walk-through.** The core (Predict to Break it) is about 1,900 words counted with tables, hints, questions and the catch-up lines, three Code along cells and two experiments. My estimate is 20 to 23 minutes. First cuts if it runs over: the second Predict question; the "comparison you know" paragraph; the `think_long` lines of experiment 1. The bill step was already moved to Go deeper.
- **Walk-through.** The idea of `direct` (a reply started for the model with `Answer:`) is explained in Play in two sentences. A reader who skipped earlier lessons may need more; the glossary term `prefill` is linked only in Go deeper.
- **Claim check.** The weakest sentences: "On the hosted models of late 2026 thinking is built in" (supported for the Anthropic, OpenAI and Google pages quoted, not for every hosted model), and the unsourced mechanism section. The Liu paper is in the front matter and not used in the text; remove it from the sources or use it.
- **Exam.** Question 9 is the one the lesson cannot answer. Question 12 is the cumulative trace. Question 3 needs the parser rule as stated in Code along step 1. Question 5's word "overthinking" is in the In real models list and the glossary.
- **Orchestrator.** Added through `tools/add.py`: one wild card (`anthropic-effort-default`), five glossary entries (`chain-of-thought`, `answer-extraction`, `reasoning-faithfulness`, `self-consistency`, `overthinking`) and eleven resources; four existing resources (`openai-reasoning-guide`, `gemini-thinking-docs`, `anthropic-prompting-best-practices`, `anthropic-claude-code-quality-postmortem`) were written back unchanged except that this lesson was added to their `lessons` list. All content JSON files parse. The second wild card from the same postmortem means that page now backs two cards. `research/in-the-wild.md` B23 covers both.
- **Orchestrator.** The file `code/_lib/reasoning_runs.py` was written by a script and not with the Write tool, to keep the recording byte for byte. Two rounds of sentence replacements in the lesson were also made with scripts; the cells were run again afterwards.
- **Orchestrator.** The Karpathy chapter "models need tokens to think" (1:46:56 of "Deep Dive into LLMs like ChatGPT", published 2025-02-05) was read from the video page's chapter list and is the optional viewing.
