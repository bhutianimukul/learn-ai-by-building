# Claim and link check: 8-building/prompting-reasoning

Stage 4, 2026-12-25. Every link in the front matter, lesson, resources and case card opened. All arXiv abstracts and submission dates were read from the arXiv pages. Anthropic pages were read as Markdown (returned whole). OpenAI, Google, the postmortem and the video page were checked in the preview browser.

## Must fix

**M1. The Anthropic fallback is cut off before the part that reverses it.**
Current (In real models): `Anthropic keeps written steps as a fallback: "When thinking is off, you can fall back on chain-of-thought (CoT) prompting. Ask Claude to think through the problem first and to put its final answer in `<answer>` tags so you can extract it."`
Evidence, https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices, the paragraph goes on: "Some models need a different approach: **Models with safety classifiers:** Use adaptive thinking instead, with a lower effort level if cost or latency matters. These models might decline a prompt that asks them to write their reasoning". The models the lesson names all have these classifiers, and on Fable 5.2, Opus 5.6 and Sonnet 5.6 thinking cannot be turned off.
Suggested: `For models where thinking is off, Anthropic still suggests written steps: "When thinking is off, you can fall back on chain-of-thought (CoT) prompting." The same paragraph makes an exception for models with safety classifiers, which include the current Claude models: "Use adaptive thinking instead, with a lower effort level if cost or latency matters."`
Also change the next bullet's opening ("Anthropic also says some current models...") so it does not repeat this, and exam question 8 and rubric 8, which ask for "one situation where the lesson says written steps are still the vendor's suggested fallback". Rubric should accept: thinking off, on a model without safety classifiers.

**M2. The JSON advice can get a request refused, and contradicts the lesson's own warning.**
Current (Go deeper, parser): `Ask for the answer in a fixed field of a structured reply, which the lesson on structured output covers, and keep any working before that field.` Also (Experiment 2): `The same holds for the fields of a JSON reply.`
Evidence, https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/reference/categories: a `reasoning_extraction` refusal usually comes from, among others, "A `reasoning`, `thinking`, or `trace` field in JSON output or in a tool input".
Suggested: `Ask for the answer in a fixed field of a structured reply. On a model that thinks, let the thinking hold the working: a "reasoning" field in the JSON can be refused by current Claude models. If you want something to show, ask for a short evidence field.` In Experiment 2 add: `(On current Claude models, do not add a field that asks for the model's reasoning: see the box on refusals.)`

**M3. The OpenAI default is one model's, shown as every reasoning model's.**
Current (table): `` `reasoning.effort`. "When you omit effort in either API, the model defaults to `medium`." ``
Evidence, https://developers.openai.com/api/docs/guides/reasoning: the paragraph opens "For a text request without tools using gpt-6.3-astra, ..." and "the model" is that one.
Suggested: `` `reasoning.effort`. On GPT-6.3 Astra, "When you omit effort in either API, the model defaults to `medium`." Supported levels and defaults depend on the model. ``

**M4. "Thinking is built in" on all hosted models.**
Current: `On the hosted models of late 2026 thinking is built in, and the control is a setting.`
Evidence: https://aistudio.google.com/docs/thinking lists `gemini-2.5-flash-lite` with default thinking "Off". The Anthropic configuration page lists Opus 4.8, 4.7 and 4.6, Sonnet 4.6 and Haiku 4.5 as "Off" when there is no `thinking` field.
Suggested: `On the newest models from Anthropic, OpenAI and Google, thinking is mostly built in and on by default (December 2026), and the control is a setting.`

**M5. Statement about hidden reasoning with no label, stated absolutely.**
Current (Go deeper): `**Hidden thinking is the same mechanism.** ... Training taught it to do that without being asked, and to stop. The provider may then hide the text. Nothing else is different.`
No source in the claims sheet; nothing public shows that nothing else differs inside closed models.
Suggested: drop "Nothing else is different." and add `<claim-tag kind="inferred"></claim-tag>`: "For open models you can read this in the output. For closed models we infer it: the vendors document that thinking is billed as output tokens."

**M6. The model's own warning against our setting is left out.**
Current (What runs on this page): `Settings: always take the most likely next token. It is far weaker than Claude or GPT, and its failures are shown as they came out.`
Evidence, https://huggingface.co/Qwen/Qwen3-0.6B: for thinking mode, "DO NOT use greedy decoding", which "can lead to performance degradation and endless repetitions". This bears on the headline result (thinking 0 of 5 on multi-step, three runs cut). The claims sheet records it; the lesson does not.
Suggested: add `The model's makers advise against this setting in thinking mode, because it can lower quality and cause repetition. We used it so that the recording is one fixed run. With their recommended sampling the thinking scores could differ; we did not measure that.` Put the same short note near the 0 of 5 reveal if possible.

**M7. A number with no source.**
Current (In production): `A thinking run can take ten times the median.`
Nothing in the claims sheet or the recording supports "ten times". The pages say only that long tails happen (postmortem: "occasional very long tail latencies for thinking").
Suggested: `Some thinking runs take far longer than the typical one.`

**M8. One small model's limit result written as a general fact.**
Current (Experiment 1): `With a model that thinks, a low limit does not give you a shorter answer. It gives you no answer and a bill.` Summary note: `low limit + thinking = no answer, and a bill`.
Evidence, https://platform.claude.com/docs/en/build-with-claude/thinking/pricing: "A limit that's too low cuts off the answer". The reply may be cut rather than empty. OpenAI says the cut "might occur before any visible output".
Suggested: `With a model that thinks, a low limit does not make it answer more briefly. You can get a cut answer or none at all, and you pay either way.` Note: `low limit + thinking = a cut or empty answer, and a bill`.

## Should fix

**S1. A choice made after results is not disclosed: the thinking-mode wording.**
Current (Play): `- **think**: thinking mode on. The model writes its thinking between...`
The think runs were also told `Output only the final number. No words, no steps.` (`ASKED["think"]`), a wording picked after trying several (claims sheet, items 1 to 3). The reader learns this only deep in Go deeper.
Suggested: `- **think**: thinking mode on, and the prompt adds "Output only the final number. No words, no steps." We picked that sentence after trying other wordings on a few problems.` Also mention in Go deeper that one more mode (answer line first, then explain) was recorded and dropped because the model wrote the placeholder (item 4).

**S2. Billing of earlier thinking, vendor and model not named.**
Current: `**Thinking comes back as input.** On the next turn the earlier thinking is part of the conversation and is billed as input, at its full length even when you were shown a summary.`
https://platform.claude.com/docs/en/build-with-claude/thinking/reference/context-and-caching: current models keep it, but Haiku 4.5 and some older ones "strip earlier blocks", and stripped blocks are "Not billed".
Suggested: `**Thinking can come back as input.** On current Claude models, earlier thinking stays in the conversation and is billed as input at its full length, even when you were shown a summary. Other models and vendors differ.`

**S3.** Current (interview): `Also on a model that already thinks, where vendors say the instruction is unnecessary`. Only OpenAI says "unnecessary", on a page about o-series models (https://developers.openai.com/api/docs/guides/reasoning-best-practices). Suggested: `where OpenAI says the instruction is unnecessary for its reasoning models`.

**S4.** Current: `And a prompt does not switch it off:` This is about one model at some levels. Suggested: `And on that model a prompt does not switch it off:`.

**S5.** Current: `It gives sizes from one test: "a question about a capital city took 0–6 thinking tokens..."`. The source begins "In one test at the default effort," and names no model. Suggested: `It gives sizes from one test at the default effort, on a model it does not name: ...`.

**S6.** Current: `report accuracy on one arithmetic benchmark going "from 17.7% to 78.7%" on the model they tested.` The paper tested more than one model (InstructGPT and PaLM). Suggested: `on one of the models they tested (text-davinci-002)`.

**S7.** Current: `Log thinking tokens beside right and wrong. They are most of the bill.` True of the recording's think column only. Suggested: `In this recording they were most of the bill.`

**S8.** Current (d1-told): `a larger model answers a lookup in one token without trouble.` No source. Suggested: `we would expect a larger model to answer a lookup directly.`

**S9.** Current: `Room to work lets a model use the skill it has. It does not add skill.` A rule drawn from two small models. Suggested: `On these two small models, room to work let each use skill it had, and did not add skill.`

**S10.** Current: `With hidden thinking the user sees nothing until the thinking ends`. Vendors can stream summaries or progress updates (Anthropic `display`, https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration). Suggested: `With hidden thinking and no summary streamed, ...`.

**S11.** Current: `the vendors' own pages say to sweep effort levels again.` Checked on Anthropic's pages, not Google's. Suggested: `Anthropic's own pages say to run the effort sweep again.`

**S12.** Current (Experiment 2): `Written working is not a log of how the answer was made.` Suggested: `Written working is not always a log...`. Glossary `reasoning-faithfulness`: "Often it is not" to "It may not be".

**S13. Case card** `anthropic-effort-default` (and exam rubric 11): `Their own tests had measured the trade correctly: a little less quality, much less waiting.` The page reports what the tests showed; it does not say they were correct, and says their evals did not at first reproduce the reported issues. Suggested: `Their own tests had shown the trade: a little less quality, much less waiting.` All quoted card text, dates and numbers match https://www.anthropic.com/research/april-23-postmortem.

**S14. Front matter sources not used.** Liu et al. (2410.21333) is cited correctly but nothing in the text uses it. The "Prompting Claude Sonnet 5.6" and "Prompting Claude Haiku 5.5" pages are not used in the text either (the refusal bullet rests on the categories page). Remove them or use them.

**S15.** `Output tokens set both.` Input tokens also cost money and time. Suggested: `Here output tokens set most of both.`

## Could not open or check

- Nothing failed to open. WebFetch gave only summaries of the arXiv pages; the text was then read in the browser.
- Not checked: numbers and replies from the recording against `reasoning_runs.py` and the widget (builder stage), the stand-in description, the `chat()` helper's 1,024-token cap behind the cost box, glossary heading anchors.
- The statement that the parser changes moved only the answer-at-once scores rests on the claims sheet; it was not recomputed.

## Checked and correct

- Titles, authors and v1 dates of all eight papers (short titles drop subtitles). All quotations from Kojima, Sprague, Meincke, Turpin and Chen match word for word, including 17.7% to 78.7%, "20 datasets across 14 models" and "often below 20%".
- Anthropic: the adaptive thinking, effort, billing, "might decline", `reasoning_extraction`, Opus 5.6 and Fable 5.2 quotations; 400 errors on turning thinking off (Fable 5.2, Opus 5.6, Sonnet 5.6) and Haiku 5.5 "at `high` or lower"; the cache quotation.
- Prefill refused from Claude 4.6 on: now checked (configuration and best-practices pages), so the claims sheet's "not checked" note can go.
- Prices: Opus 5.6 $20 output; Haiku 5.5 $0.10/$0.50 up to 100,000 tokens; GPT-6 Luna $0.10/$0.50 and cheapest listed.
- OpenAI "reason adaptively", empty-reply and "Avoid chain-of-thought prompts" quotations; both Google quotations.
- Qwen card (0.6B, apache-2.0, think tags); ONNX file list at the pinned commit; video date and chapter times (1:46:56, 2:01:11).

## Added after the walk-through (checked by the orchestrator, 2026-12-25)

Read on the rendered page https://huggingface.co/Qwen/Qwen3-0.6B, not through an extract. Compared word for word with the lesson:

- "For thinking mode, use Temperature=0.6, TopP=0.95, TopK=20, and MinP=0 (the default setting in generation_config.json). DO NOT use greedy decoding, as it can lead to performance degradation and endless repetitions."
- "For non-thinking mode, we suggest using Temperature=0.7, TopP=0.8, TopK=20, and MinP=0."
- Under "Standardize Output Format", for benchmarking: "Math Problems: Include "Please reason step by step, and put your final answer within \boxed{}." in the prompt."
- "Adequate Output Length: We recommend using an output length of 32,768 tokens for most queries."
