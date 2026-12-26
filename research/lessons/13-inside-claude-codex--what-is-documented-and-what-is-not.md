# Claims sheet: 13-inside-claude-codex/what-is-documented-and-what-is-not

All pages opened on 2026-12-26. **raw**: the page's own text was seen. **extract**: a quote returned by the fetch tool, which reads the page with a small model.

Second check, 2026-12-26: the raw pages behind the three "extract" rows (OpenAI caching, Privacy Center and its date, postmortem) were fetched and each quoted sentence matches word for word. The system card word counts, the fast mode sentence and the ticked GPT-6 Astra box were confirmed the same way.

| Claim | Quote | Source, date, how seen |
|---|---|---|
| Thinking text is a summary | "A different model writes the summary, and the thinking model never receives it." | platform.claude.com/docs/en/build-with-claude/thinking/reference/blocks, living, raw |
| Never raw | "A block holds a summary or no text, never the raw thinking." "Claude writes a response one token at a time" | platform.claude.com/docs/en/build-with-claude/thinking, living, raw |
| Temperature 0 | "Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls." | platform.claude.com/docs/en/about-claude/glossary, living, raw |
| OpenAI cache | "The prompt cache stores key-value (KV) tensors, not the tokens themselves." | developers.openai.com/api/docs/guides/prompt-caching, living, extract, same wording in two fetches |
| Fast mode | "Fast mode runs the same model with a faster inference configuration." | platform.claude.com/docs/en/build-with-claude/fast-mode, living, raw |
| API training | "By default, we will not use your inputs or outputs from our commercial products" (sentence goes on); exception: feedback, or if you otherwise allow it | privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training, updated 2026-08-18, extract |
| Gemini 2.5 | "The Gemini 2.5 models are sparse mixture-of-experts (MoE)" | arxiv.org/abs/2507.06261 v6, 2025-12-19, section 2.1, raw from the PDF |
| GPT-4 declines | "Given both the competitive landscape … this report contains no further details about the architecture (including model size), hardware, training compute, dataset construction, training method, or similar." | arxiv.org/abs/2303.08774, v1 2023-03-15, v6 2024-03-04, raw from the PDF |
| Opus 5.6 card silent | Text search of the PDF (pdftotext, lines joined, case ignored): parameter 2, architecture 2, trillion 1, mixture 0, experts 13. Each hit was read in its line | www.anthropic.com/claude-opus-5-6-system-card, 2026-12-21, 276 pages, raw |
| Prices, ratio 5 | $8/$40, $4/$20, $2/$10, from $0.10/$0.50; Opus 4.6 and 4.7 both $5/$25 | platform.claude.com/docs/en/models/overview, living, raw. No parameter count or design on it |
| Tokenizer | "The same input text produces approximately 30 percent more tokens than on earlier models. The exact increase depends on the content and workload shape." | platform.claude.com/docs/en/build-with-claude/token-counting, living, raw |
| GPT-6 Astra text | "More than 10 trillion tokens" ticked, last update 2 September 2026 | cdn.openai.com/pdf/gpt-6-astra-eu-ai-act-public-summary-of-training-content.pdf, raw |
| Quality promise and bug | "We never reduce model quality due to demand, time of day, or server load." "At the worst impacted hour on August 31, 16% of Sonnet 4 requests were affected." | www.anthropic.com/engineering/a-postmortem-of-three-recent-issues, 2025-09-17, extract |

The titles about 10 trillion and 5 trillion parameters come from one web search on 2026-12-26. The articles were not opened. The lesson says so.

## Our own readings, not the vendors' words

- `says` and `models` of every source record. The token counting page speaks of "Claude 4.7 and later models"; the record lists only Opus 4.7, the model of the claim.
- Claims 9 and 10 as inferences. The statement that a server can process prompt tokens together is general knowledge about transformers and carries no vendor source.
- "Living page" means that no date was visible to us.

## Could not confirm

- Whether Anthropic has stated a size or design anywhere else. Only the card and the models page were looked at.
- The Transparency Hub had no visible entry for Opus 5.6 in the part that was read.
- Whether Anthropic's newest models still accept a temperature setting. The lesson only quotes the glossary.
- What the OpenAI data page says in full. Exercise 1 sends the reader there.

## Browser list

- `<claim-desk>`: the select with long options at 390 px, the evidence list, untick and tick, focus after a choice, both themes.
- Flow `claim-trace`: claim 7 (three sources) wide and narrow, claim 1 (one source), everything unticked.
- The right-now table at 390 px. Links to glossary terms `system-card` and `claim-scope`.
