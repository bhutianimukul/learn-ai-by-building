# Claim and link check: 8-building/structured-output

Stage 4, 2026-12-25. Pages were read in the preview browser (rendered page or the vendor's own Markdown).

**Result.** Every link opened. Every quotation checked is word for word, including all the OpenAI, arXiv, llama.cpp, LinkedIn and Microsoft ones that the author had seen only as extracts. The two OpenAI fragments about unrelated input are one sentence. The problems are claims around the quotations: one missed Anthropic page, and several statements that are too wide.

`E` below = https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models ("This page covers Claude Mythos Preview and every model with a version number of 5.5 or lower, such as Claude Haiku 5.5 and Claude Fable 5.2.").

## Must fix

### M1. Missed: on Claude 5.5 and earlier, a finished reply can break an enum

Current text:
- "**The guarantee has exits.** A reply that was cut off, or refused, may not fit the schema."
- "- **Closed sets as `enum`, with an exit.** An enum removes "suspension"."
- "So the output always fits, as long as generation is allowed to finish."
- "No. The guarantee covers replies that finished normally."
- The dated table has no row for it. Exam rubric 1 does not list it.

Evidence (E, "Enum value capitalization"): "Structured outputs don’t guarantee the capitalization of string `enum` and `const` values. Claude might return a value that differs from your schema only in capitalization, typically in the first letter of a word following a space. [...] The response completes normally, with no error and no special `stop_reason`. This applies to both JSON outputs and strict tool use." The same page: "These models don’t return `schema_enforcement_failed`." The main Anthropic pages link to it.

Suggested wording:
- New table row "Capital letters in `enum`": Anthropic, "On Claude 5.5 and earlier, including Haiku 5.5, a value can differ from your schema in capitalization, with a normal stop reason. Compare case-insensitively." OpenAI: "We found nothing about this on the page."
- "**The guarantee has exits.** A reply that was cut off or refused may not fit the schema, and vendors document a few other cases."
- Interview answer: "So a finished reply fits the grammar. A vendor's feature has documented exceptions, so keep the validator."
- Add to exam rubric 1 and add E to the front-matter sources.
- In the same table row "The model could not match", add: "Claude 5.5 and earlier don't return it."

### M2. "A changed `description` counts as a change" is model-dependent

Current (Common bugs table): "A changed `description` counts as a change"

Evidence: schema-rules says "It happens after any change to the schema, including a `description`, and it can happen again with the same schema." E says the opposite for 5.5 and earlier: "Changing the JSON schema structure invalidates the grammar cache. [...] Changing only `description` fields doesn’t."

Suggested: "On models later than Claude 5.5, a changed `description` counts too, and Anthropic says a compile can happen again with the same schema. On 5.5 and earlier, changing only descriptions does not recompile."

### M3. Neither vendor says its compile step builds the Willard and Louf index

Current: "That index is the "compile" step in both vendors' pages, and it is why the first request with a new schema is slower and later ones are not."

Evidence: https://openai.com/index/introducing-structured-outputs-in-the-api/ says OpenAI does **not** use that method: "Alternate approaches to this problem often use finite state machines (FSMs) or regexes [...] they have some key differences from the CFG approach." Anthropic's pages only say schemas compile "into grammars". "Later ones are not" also conflicts with "it can happen again with the same schema" (M2). https://arxiv.org/abs/2307.09702 describes its own method.

Suggested: "Vendors also do work up front: both say the first request with a new schema is slower because the schema is processed. Their pages do not say they build this index; OpenAI says it uses a context-free grammar instead."

### M4. "A real grammar is a state machine" is wrong

Current: "A real [[grammar|output-grammar]] is a state machine: it reads one character at a time and always knows what may come next."

Evidence: same OpenAI post: "CFGs can express a broader class of languages than FSMs. [...] FSMs cannot generally express recursive types". The OpenAI guide has "Recursive schemas are supported". (The lesson's own `seq`/`alt` grammar is not recursive, so the exercise is fine.)

Suggested: "A real [[grammar|output-grammar]] is a program that reads one character at a time and keeps a state: what is still required. For a schema with no recursion, as here, it can be a state machine." The heading "The grammar as a state machine" can stay (a glossary entry links to its anchor).

### M5. "The vendors offered JSON mode": only OpenAI is sourced

Current: "Before schema-constrained output, the vendors offered [[JSON mode|json-mode]]: the reply is valid JSON, and nothing more."

Evidence: only the OpenAI guide documents it. I found no Anthropic JSON mode on any Anthropic page read for this check. The same OpenAI guide: "the model's output is ensured to be valid JSON, except for in some edge cases that you should detect and handle appropriately."

Suggested: "Before schema-constrained output, OpenAI offered [[JSON mode|json-mode]]: the reply is valid JSON, apart from edge cases such as a cut-off, and nothing more."

### M6. "valid JSON = the right shape" contradicts the lesson

Current (hand note, and `content/notes/8-building/structured-output.html`): "valid JSON = the right shape." The aria-labels say "valid JSON means the right shape" and "valid is not correct".

Evidence: the lesson's own JSON mode section: three replies are valid JSON and fail the schema.

Suggested: "fits the schema = the right shape." Change the crossed-out line's aria-label to match.

### M7. A resource card shown on this lesson is false here

Current (`content/resources.json`, `smollm2-135m-instruct-card`, listed in this lesson's `<res-list>`): "The chat model you ran in Play."

Evidence: this lesson's Play runs a lookup table, and the introduction says "No cell calls a model".

Suggested (true for both lessons that show it): "The small chat model used on this site." Or drop the id from this lesson's list.

### M8. What's new candidate: "three ways" is wrong

Current: "The vendor's own page lists three ways a reply can still fail to fit: a token limit, a refusal, and this one."

Evidence (troubleshooting): "With any other stop reason, the output might not match your schema." It also names a stop sequence ("Elsewhere, it counts as output that doesn’t match."), and E adds enum capitalization with no stop reason at all.

Suggested: "The vendor's own page lists several ways a reply can still fail to fit, among them a token limit, a refusal and this one."

## Should fix

### S1. The candidate can be dated properly

Current: "date": "2026-12-25", and the claims sheet says the introduction date is unknown.

Evidence: https://platform.claude.com/docs/en/release-notes/overview, **December 21, 2026**: "a response with structured outputs or strict tool calls can stop with the new stop reason `schema_enforcement_failed`."

Suggested: date 2026-12-21, title "A new Claude stop reason for output that could not match its schema", and cite the release notes. The "what" text should also include step 3 of the recovery (S6).

### S2. Absolute wording about shape

Current:
- "so that a wrong shape cannot be written at all"
- "only 3 makes a wrong shape impossible" (hand note)
- "**The grammar gave 0 invalid replies with either prompt.** That is true by construction."
- "**A schema guarantees shape.**"
- Glossary `constrained-decoding`: "It guarantees the shape of the text"; `structured-output`: "the vendor feature that guarantees the shape".

Evidence: the lesson's own limit-4 and limit-20 runs; Anthropic: "In rare cases, a response might not match your schema."

Suggested: "cannot be written, as long as the reply finishes"; "only 3 blocks a wrong token"; "True by construction for a reply that reaches its end, as all of these did."; "guarantees the shape of a finished reply" (glossary: "...with documented exceptions").

I checked the recording: all 200 constrained runs end with the end token, so "as all of these did" is true.

### S3. "A schema is part of the prompt ... gets a made-up one"

Current: "**A schema is part of the prompt.** Its keys, its allowed values and what it leaves out all steer the model. A field with no "none" value gets a made-up one."

Evidence: true of Anthropic ("Claude automatically receives an additional system prompt that explains the output format"), not of every system: llama.cpp says the schema "is not injected into the prompt. The model has no visibility into the schema". Anthropic says "Claude **might** make up a value". The lesson's own grammar never showed the model the schema.

Suggested: "**A schema steers the reply.** A mask changes what can be picked, and some APIs also show the model the schema (Anthropic does; llama.cpp does not). A required field with no "none" value can get a made-up one."

### S4. Claims with no source

| Current text | Suggested |
|---|---|
| "A strong hosted model gets far more values right than this one." | "We expect a strong hosted model to get far more values right; we did not measure it." |
| "A stronger model often does." | "A stronger model may." |
| "A schema with dozens of optional branches is also harder for the model to fill well." | Cut, or: "Anthropic's advice for schemas that are too complex includes flattening nested optional fields." |
| "Production systems compile the schema to a table instead, for speed." | "Faster decoders work this out ahead of time and cache it." (OpenAI: "we can use a cached data structure") |
| "What we expect to carry over to any model [...] **Asking still matters.** With the grammar on, this model got 3 of 100 right with one prompt and 9 with the other." | 3 against 9 from one run of a 135M model is not evidence about "any model". Add "In this recording", or cite llama.cpp: "describe it explicitly in your prompt". |
| "So "temperature 0" does not mean reproducible across machines, libraries or versions." | The test was two greedy decoders of our own on one machine. "So do not assume "temperature 0" gives the same reply across libraries or versions." |

### S5. "No personal data" is narrower at the source

Current: "do not get the same protection: no personal data in key names or enum values."

Evidence: "these cached schemas do not receive the same PHI protections as prompts and responses. Do not include PHI in schema property names, `enum` values, `const` values, or `pattern` regular expressions." PHI is health data under HIPAA.

Suggested: "do not get the same protection: Anthropic says to keep protected health information out of property names, `enum` and `const` values and patterns. Treat other personal data the same way."

### S6. Retry advice skips a step

Current: "send the request once more, and if it fails again to "log the request or send it to a person""

Evidence: step 3 is "If it fails again, check that your prompt and your schema ask for the same keys and values." Step 4 begins "If they do, log the request or send it to a person".

Suggested: "send the request once more; if it fails again, check that prompt and schema ask for the same keys and values, and if they do, "log the request or send it to a person"".

### S7. "Argued over" shows one side

Current: "Whether forcing a format lowers the quality of the content, on strong models and real tasks, is argued over."

Evidence: only Tam et al. is cited. A published reply exists: https://blog.dottxt.ai/say-what-you-mean.html (Will Kurt, "Say What You Mean: A Response to 'Let Me Speak Freely'"): "our results did not match those found in the paper". Its authors build structured generation tools (Outlines).

Suggested: add "The team behind the Outlines library reran some of those tasks and reports the opposite." with the link.

### S8. Smaller source points

- Front matter "Anthropic, Handling stop reasons": the page title is "Stop reasons and fallback".
- "Required, and nullable" has a cost the lesson does not mention: on 5.5 and earlier, E limits a request to "Parameters with union types | 16" (also 24 optional, 20 strict tools), and `["string","null"]` counts. Suggest one sentence.
- `anthropic-stop-reasons` and `smollm2-135m-instruct-card` are in this lesson's `<res-list>` but their `lessons` arrays do not name it.
- LinkedIn card: the post also says "We also modified our prompts to inject hints around some of these common mistakes, to improve the accuracy of our patching." Add it to "built", and soften "The repair was ordinary code" to "The repair was mostly ordinary code".
- Microsoft card: "Every output parsed from the first day" is not in the post, which says "The JSON parsed every time." Use that.

## Could not open or check

- Nothing failed to open.
- The recording was not re-run (no model loaded). From `code/_lib/json_runs.py` I recomputed the six table rows, "all 100 say shipping", "47", "40 without an order number", "forced 100 and 4", "4 of 10 off-topic invalid" and "2 with K2210": all match.
- The Microsoft post names no model. A text search found no API feature name, which supports the card's "names no model and no API feature".
- "We found no equivalent on the page" (OpenAI, `schema_enforcement_failed`): confirmed on the full Markdown of the guide. It has no "rare" mismatch case and no word on enum capitalization.

## Confirmed, no change needed

- Field names and shapes: `output_config.format` with `type: "json_schema"`; `text.format` with `name`, `schema`, `strict: true`.
- Anthropic: refusal (200, billed, may not match), `max_tokens`, 24-hour schema cache, 180-second compile timeout, 256 strict tools, unsupported keywords (400) against `minLength`/`maxLength` (accepted, not enforced), key order, citations and prefill, thinking not constrained.
- OpenAI: all quoted sentences, 5,000 properties, 10 levels, the first-request latency note, the `incomplete` / `max_output_tokens` check; launch post dated August 6, 2024, with "less than 40%", "93% on our benchmark" (model without the constraint) and "perfect 100%".
- Papers: titles, authors and v1 dates for 2307.09702 and 2408.02442, and the Tam quotation.
- SmolLM2 file listing at the pinned commit (`model_q4f16.onnx`, 118 MB); LinkedIn and Microsoft quotations, authors and dates.
