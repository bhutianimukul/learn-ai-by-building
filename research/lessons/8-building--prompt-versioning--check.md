# Claim and link check: 8-building/prompt-versioning

Stage 4, 2026-12-25. Pages were read with WebFetch, which returns a model-written extract. Quotes were checked as short verbatim fragments from that extract, not by eye on the rendered page. The X post was read in the preview browser. The Anthropic prompt caching page was read in full, in two parts. Nothing in the second part contradicts what is cited.

## Could not check

- Quotes by eye on the rendered pages (only the X post was seen that way). The rest rest on extracts.
- Chip Huyen's chapter 5 text: paid. Only the table of contents was checked.
- Whether a Claude prompt cache is kept per model. The caching page text read does not say, and the lesson does not claim it.
- The recorded replies and the cell outputs: not part of this stage, and no code from the lesson was run.

## Must fix

### M1. A cache write is counted twice
Lesson, "A new version starts with a cold cache":
> "The first requests of the new version find no cache entry and pay the full input price, plus the price of writing the new entry."

Also in the exam rubric 12(v): "the first requests pay the full input price plus a cache write".

A cache write replaces the normal input price for those tokens. It is not added to it.
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching : "total_input_tokens = cache_read_input_tokens + cache_creation_input_tokens + input_tokens" (three separate counts), and "Cache write tokens with a 5-minute TTL are 1.25 times the base input tokens price."
- https://developers.openai.com/api/docs/models/gpt-6-luna : "Cache writes cost 1.25x the uncached input rate."

Suggested: "The first requests of the new version find no cache entry. The new part is billed at the price of writing an entry, which is higher than the normal input price, instead of the much lower price of reading one. For Claude Haiku 5.5, for prompts up to 100,000 tokens, the price list on 25 December 2026 gives $0.10 per million input tokens, $0.125 to write a five-minute entry and $0.01 to read one."
Rubric: "the first requests pay the cache write price (above the normal input price) instead of the read price".

### M2. "A rollback makes the cache cold again" is not always true
Lesson, interview answer: "It also makes the cache cold again." Also exam rubric 8(b): "the cache is cold again".

An entry lives for a time and is refreshed by use. A rollback soon after a release, or while other traffic still uses the old version, can find the old entry warm.
- Same caching page: "By default, the cache has a 5-minute lifetime. The cache is refreshed for no additional cost each time the cached content is used." Further down: "The cache’s default minimum lifetime (TTL) is 5 minutes."

Suggested: "If the old version's cache entry has expired (Anthropic's default is at least five minutes from the last use), it is cold again too." Rubric: "the cache may be cold again".

## Should fix

### S1. "Adding", when the post says "we'll add"
- Lesson, "Who gets the new version first": "ends with the team adding \"soak periods, a broader eval suite, and gradual rollouts\"."
- Interview answer: "One of the stories above is a team that added exactly these."
- https://www.anthropic.com/research/april-23-postmortem : "For any change that could trade off against intelligence, we'll add soak periods," / "a broader eval suite, and gradual rollouts".

Suggested: "ends with the team saying it will add ... for changes that could trade off against intelligence." and "a team that said it would add exactly these."

### S2. A prompt cache statement that is too wide
"In real models": "A new version changes that start, so its first requests are served cold."
A version that changes only the settings, or only text after a cache breakpoint, can still hit. Claude caching is also opt-in.
- Caching page: "Opt in with `cache_control`"; "Because the hash is cumulative, covering everything up to and including the breakpoint, changing any block at or before the breakpoint produces a different hash".

Suggested: "If a new version changes that start, its first requests find no cache entry for the changed part."

### S3. "A reply is decided by three things"
"The idea", point 1: "A reply is decided by three things together". Go deeper then says "Three things affect the reply and are out of your reach", and Anthropic's model ID page says infrastructure updates produce differences.
Suggested: "What you send that decides a reply is three things together".

### S4. MLflow versions are immutable, but their model config is not
The lesson quotes "Prompt versions in MLflow are immutable". That is correct. The same page says of the model config stored with a version: "unlike the prompt template, it can be changed after creation." (https://mlflow.org/docs/latest/genai/prompt-registry/). This matters for a lesson whose point is that the model is part of the version.
Suggested, after the table or in "In the repository or in a registry service": "Check what is frozen: MLflow's page says a version's template is immutable, and the model settings stored beside it can be changed afterwards."

### S5. A quoted claim with no link
Go deeper quotes Langfuse: "With prompts in code, a simple text change requires ... hours or days of waiting." The quote is exact, under "Decouple Prompt Updates from Code Deployment" on https://langfuse.com/docs/prompt-management/overview . That URL is not in the front matter, the Sources line or the resources.
Suggested: add it to the front matter `sources` and link it beside the quote.

### S6. Glossary `fingerprint`: the git comparison
"Git's commit ids are made the same way." No source was opened for it, and it misleads: a commit id also covers author and time, so the same files give different ids.
- https://git-scm.com/book/en/v2/Git-Internals-Git-Objects : "You will get a different hash value because of different creation time and author data."

Suggested: "Git also names content by its hash. A commit id covers the author and time as well, so it is not only the content."

### S7. xAI card and resource: the repository has not changed since November 2025
- Card `surprise`: "Their answer was to make every prompt change public." Resource: "Real production system prompts kept as template files in a public git repository, with their history."
- The statement promises this ("we are publishing our Grok system prompts openly on GitHub"). https://github.com/xai-org/grok-prompts/commits/main shows 14 commits, all "Updated grok prompts" after the first, the newest on 17 November 2025. Three of the ten listed files are .txt, not templates.

Suggested card: "Their answer was a promise to publish the prompts. On 25 December 2026 the newest commit in the repository was dated 17 November 2025, so do not read it as what runs today." Resource: "System prompts xAI published as files in a public git repository, last updated 17 November 2025 when read."

### S8. Card: "changed behaviour as much"
`anthropic-three-changes-one-symptom`, `surprise`: "A setting and the handling of the conversation changed behaviour as much." The post does not compare the size of the three effects.
Suggested: "A setting and the handling of the conversation changed behaviour too."

### S9. Smaller overstatements
- "When you roll back code, the old binary is gone." Data written by the bad code also stays. Suggested: "When you roll back code, the old binary stops running. When you roll back a prompt, its replies also go back into the model: ..."
- Go deeper table: "Nobody can predict a reply from a diff". Suggested: "A reviewer cannot reliably predict replies from a diff".
- "The same text on another model is another behaviour" (interview) and recall r1 "The same text on another model behaves differently". One recording of one model family shows that it can. Suggested: "can behave very differently".

### S10. Resource `huyen-ai-engineering-toc`
Its note names chapters 1 and 4 only. This lesson lists it for chapter 5, "Organize and Version Prompts" (p. 233, confirmed). Suggested: add "Chapter 5 has a part on organising and versioning prompts."

## Could not open

None. The X post returned HTTP 402 to WebFetch and was read in the preview browser.

## Claims with no source

- "An API reply usually names the model that answered" and "Log the model name that the reply reports, and compare" (to catch a moved alias). No vendor page was opened for what the reply reports. The course's `llm.py` reads `raw["model"]`.
- "Git's commit ids are made the same way" (S6).
- "the cheapest current model of your provider": now confirmed, on https://platform.claude.com/docs/en/about-claude/pricing and https://developers.openai.com/api/docs/pricing (gpt-6-luna is the lowest listed standard text price). The second URL could go beside the box.
- "The recording on this page used each model's own chat template with its default system prompt": supported by the header of `code/_lib/prompt_runs.py`, not by an outside source.
- "Conversations that began under the old version", "How strict should the gate be", the common-bugs table and the comparison tables are the course's own analysis.

## Results from small models

Fine as written: the lesson names the SmolLM2 family, says it is one recording, and warns that one changed input proves little. The only widening is in S9. "The smaller model mostly copied the bug report back" matches the 360M replies (several are the report in quotation marks).

## Checked and correct

| Source | Result |
|---|---|
| OpenAI, prompt engineering | Opens. All four quotes match. The pinning sentence uses `gpt-4.1-2025-04-14` as its example |
| OpenAI, migrate from prompt objects | Opens. "shut down on November 30, 2026", "does not restore the original template or version history", "What you gain", `prompts/` advice all match. Legacy request names id and version |
| OpenAI, deprecations | Row matches: shutdown Nov 30, 2026; `/v1/prompts` and reusable prompt objects; "Move prompts into code"; notice Jun 3, 2026 |
| OpenAI, GPT-6 Luna | `gpt-6-luna`, $0.10 input, $0.50 output (short context; 2x input above 272K). The snapshot list holds only `gpt-6-luna` |
| Anthropic, model IDs | All quotes match, including the 4.5 alias sentence and `claude-haiku-4-5-20251001` |
| Anthropic, model deprecations | "Once the model is retired, requests to it fail." matches |
| Anthropic, prompt caching | Both quotes and the 512-token minimum for Haiku 5.5 match |
| Anthropic, pricing | Haiku 5.5 up to 100,000 tokens: $0.10, $0.125, $0.01, $0.50. The $0.004 bound is right ($0.00325) |
| Langfuse, version control | Quotes match, including the 404 and no-fallback behaviour |
| MLflow, prompt registry and /genai | Immutable versions, mutable alias, `{{variable}}`, commit message, diff, open source all match (see S4) |
| Anthropic, 23 April 2026 post | Title and date right. Dates 4 March / 7 April, 26 March / 10 April, 16 April / 20 April right. Card quotes match |
| xAI statement | All quotes match, word for word. Posted 2025-05-16 01:08 UTC (15 May in US time), so the date 2025-05-16 is right in UTC |
| xAI repository | Opens. README lists ten files, seven `.j2`. Both version-named files exist |
| Huyen table of contents and repository page | Title, author, O'Reilly, 2025 and the chapter 5 entry right |

## What will go out of date first

1. Prices of Haiku 5.5 and gpt-6-luna, "cheapest current model", the two default model ids and the $0.004 bound.
2. OpenAI's prompt engineering page. Its pinning example `gpt-4.1-2025-04-14` is listed to shut down on 14 January 2027, before the review date, so the page is likely to be reworded. Its pointer to the prompt-object migration may also go, now that the shutdown has passed.
3. Anthropic's model list. `claude-opus-4-5-20251101` (and its alias) retires on 22 January 2027. `claude-haiku-4-5-20251001`, the example in the `model-snapshot` glossary entry, is past its "not sooner than" date of 15 October 2026 and can be deprecated at any time. After that the alias sentence may change.
4. The 512-token cache minimum and the cache multipliers.
5. Langfuse and MLflow page wording.
6. The xAI repository and README file list.
