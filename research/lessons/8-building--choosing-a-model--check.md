# Claim and link check: 8-building/choosing-a-model

Checked 25 December 2026. Vendor pages, both case studies (the Thumbtack paper body too) and the book's table of contents were fetched as raw page text (the pages' own Markdown or server HTML), not through a summarising tool. Sums were redone with `python3`. No vendor console or account page was opened, and no model was called. Line numbers are those of `lessons/8-building/choosing-a-model.md`.

## Must fix

**M1. Thumbtack did not beat a "large" model (line 693, wild card, resource, exam q12).** The paper tried GPT-4o and GPT-4o mini, found "GPT-4o mini ended up outperforming GPT-4o", and used **GPT-4o mini**, zero-shot (no examples), for every reported number. The lesson says "a small trained model beat prompting a large one". https://arxiv.org/html/2504.04277v3
- Line 693 also says "years of labelled data". The data is 45,122 descriptions, all from Fall 2024. The labels are the category of the professional the customer chose. "Over the years" in the paper refers to the category taxonomy.
- Fix, line 693: "One team had tens of thousands of labelled requests and found that a small trained classifier beat prompting GPT-4o mini with no examples."
- Card `built`: add "The model prompted was GPT-4o mini, with no examples (they report it did better than GPT-4o)."
- Card `happened`: "49.5% higher accuracy" is relative: 44.1% against 29.5% top-1 over 95 categories, where always guessing the commonest category scores 28.2%. Say so. The paper's introduction words it "up to a 49.5% accuracy improvement".
- Card `turn`: "requests that staff already labelled" is not their setting. "requests already labelled" is enough.
- Resource `thumbtack-embeddings-vs-prompting-paper`: "beat zero-shot prompting of GPT-4o mini". Exam q12: the same.

**M2. "a different model answers at a different price" is false for the example given (line 633).** Argon and Carbon have the same rates. Google: "Both models share the same API schema, rate limits, and Standard, Batch, Flex, and Priority rates. `gemini-4-carbon` can spend more thinking tokens." https://aistudio.google.com/docs/models/gemini-4-argon (same on the Carbon migration guide: "rates match").
- Fix: "The ID in your code stays the same, and a different model answers. Google lists the same rates for both, but says Carbon can spend more thinking tokens, so a request can cost more."
- Same error in resource `gemini-deprecations` ("at the newer price" → "to a newer one, billed at its rates") and in What's new candidate 1 ("a different price").

**M3. "A deprecated model is not always switched off" (line 631).** `gemini-4-argon` was switched off: the deprecations table gives shutdown date December 15, 2026, and "New projects cannot call" it. What is true is that the old ID does not fail for existing projects. https://aistudio.google.com/docs/deprecations
- Fix: "A retired model ID does not always fail."

**M4. The `not-public` label on OpenAI pinning is wrong (line 625).** OpenAI's model pages do address it. On the `gpt-6-luna` page: "Snapshots let you lock in a specific version of the model so that performance and behavior remain consistent. Below is a list of all available snapshots and aliases for GPT-6 Luna." The list holds one entry, `gpt-6-luna` ("Default snapshot: `gpt-6-luna`"). https://developers.openai.com/api/docs/models/gpt-6-luna
- Fix, tagged Documented: "OpenAI's page for `gpt-6-luna` says snapshots let you 'lock in a specific version of the model so that performance and behavior remain consistent', and lists `gpt-6-luna` as the one snapshot." Add that page to Sources. (The `gpt-6.2-sol` page was not seen to carry this section in the part read, so name Luna only.)

## Should fix

1. **"a dozen keywords" (line 57, glossary `baseline`).** `KEYWORDS` holds 17 (6 + 6 + 5). Write "17 keywords".
2. **"a third of your customers get a sorter that never works" (line 546; exam answer 5 too).** The rules scored 0 of 4 on four samples. They do sort Hinglish that carries an English keyword: "Refund chahiye bhai" → billing (run today; also in the claims sheet). Write "a sorter that failed all four times it was tried".
3. **"The same harness works on Claude, GPT and Gemini" (line 29).** `chat()` calls Claude or GPT only, and line 641 says so. Write "The same harness works for any model you can call. The cell here can call Claude or GPT."
4. **Say plainly that no language model is among the three and none was run (lines 55 to 59).** The bold line says only "None of the three candidates is Claude, GPT or Gemini", and the stand-in bullet does not say it is not a model. Write: "**None of the three is a language model, and no real model was run for any number on this page.**" and add "Not a language model." to the stand-in bullet. (Line 683 covers only the reader's own run.)
5. **OpenAI's two pages give different starting points (line 606).** The models page says "If you're not sure where to start, use GPT-6.3 Astra". The selection guide says start with GPT-6.2 Sol. The lesson notes the same kind of split for Anthropic. Add it here. https://developers.openai.com/api/docs/models
6. **Google recommends a purpose-built model for exactly this task, and the lesson omits it (line 607).** Its choosing page: "Classification, routing, and scoring | `gemini-decision-2`". One sentence fits the lesson's point that a candidate need not be a large model. https://aistudio.google.com/docs/choosing-a-model
7. **"Prices are in Tokens and cost" (line 611).** The live table has no Gemini Neon and no Gemini 3.5 Flash-Lite, two of the four Google rows. Google's page gives $3.00 / $15.00 and $0.30 / $2.50. Add a price column here, or say which two are missing. The other prices agree between the two lessons.
8. **Cost per success.** The live lesson says "Compare models on cost per successful task" (tokens-and-cost, line 659). This lesson takes the cheapest cost per request over a bar, and only says it "has the related idea". Add one sentence: retries buy nothing for a sorter that answers the same each time, so here a wrong answer is priced as a mistake (step 4) instead.
9. **"Top-tier price" (line 83, widget button).** Claude Opus 5.6 is not Anthropic's top tier: the lesson's own table puts Fable 5.2 ($8 / $40) above it. Label it "Claude Opus 5.6 price" in the widget and the prose.
10. **OpenAI notice period (line 630)** drops the page's condition: "Unless safety or compliance concerns require a faster timeline". Add it. Specialised variants and image models get 3 months.
11. **A cut-off or refused reply counts as `other` (cell `m1-real`).** `label_from` returns "other" when there is no tool call, so a `max_tokens` or `refusal` reply passes an "other" example. Count `reply["stop_reason"]` of `max_tokens` or `refusal` as a failure. This is a small point: the small-limit mistake itself is **not** made (limit 1,024, effort low for both default models, and the cost box says "thinking included").
12. **"Grab had no labelled data and no team to produce it" (card).** The post says building a classifier "would require a dedicated data science team" and manually labelled data. It does not say they had no team. Write "building their own would have needed a data science team and hand-labelled data". Also add that at the time of writing both engines (the third-party service and GPT3.5) were "working concurrently" while still being evaluated. "both compared candidates on their own task" (line 693) is thin for Grab: it reports no side-by-side numbers.
13. **"12 of 20 against a bar of 16 will not be rescued by more examples" (line 909)** is too strong. The 95% interval for 12 of 20 is about 39% to 78%. Write "is very unlikely to be".
14. **"harness measures the first three columns the same way for both" (line 924).** For your own machines, cost is not tokens times a price, as the sentence before says. Write "quality and latency are measured the same way. Cost needs your machine bill."
15. **Leaderboard as "average score" (line 29, glossary).** Some public rankings are built from people's votes between pairs, not from an average score on fixed tests (general knowledge, no page opened for it). Write "usually by".
16. **Resource lines.** `anthropic-model-deprecations` says "Every Claude model's status"; the page says "Current and recently retired models". `grab-llm-classification-post` now also serves this lesson, but its line describes only the rate-limit angle: add "and why they chose a prompted model over training a classifier".

## Could not open

Nothing. Every link in the lesson, front matter, resources and cards returned its page. Chapter 4 of the Huyen book was not read (only the table of contents and README are free), and the lesson claims only its section titles.

## The "Could not confirm" items

| Item | Result today |
|---|---|
| A real model's results on the 20 examples | Still none. No key used. The lesson shows no recording. |
| `gpt-6-luna` $0.10 / $0.50 | **Confirmed** on the model page itself: input $0.1, output $0.5 per million (short context). Over 272K input tokens it costs more; not relevant here. |
| OpenAI pinning | **Stated on the model page.** See M4. |
| Anthropic "Prioritize volume over quality" | **Confirmed** word for word, heading and sentence. |
| Body of the Thumbtack paper | Now read. See M1. |
| Huyen chapter 4 | Not read. |
| Tool-use overhead | Haiku 5.5: Anthropic's pricing page lists 286 and 406 tokens, inside the 1,500 allowance. Luna: no figure looked up beyond the pages above. |
| Karpathy chapter | No claim to check. |

## Claim table

| Claim | Result | Source |
|---|---|---|
| Anthropic quotes: start small; upgrade only for gaps; lower effort or more efficient model; "Most workloads start with Claude Opus 5.6"; tuning effort; benchmark tests | All word for word | choosing-a-model |
| "Multimodel strategies ... billed at the lower rate" | Word for word | same |
| OpenAI quotes: start with GPT-6.2 Sol at medium; experiment; same inputs and quality bar | Word for word (see S5) | guides/model-selection |
| Google quotes: matching depth, speed, price; tune `thinking_level`; lowest level that passes | Word for word | aistudio choosing-a-model |
| "Two of the three use 'quality bar'"; no page says choose by public ranking | Holds (OpenAI's guide has its own fit-ranking of its own models) | three pages |
| Anthropic names, order, speed labels, footnote | Confirmed | models overview |
| OpenAI four names, no speed label | Confirmed | models, model-selection |
| Google four names, order, speed labels | Confirmed | choosing-a-model |
| Anthropic pinning, three quotes | Word for word | model-ids-and-versions |
| Google stable and latest quotes, `gemini-flash-latest`, four version kinds | Confirmed | aistudio models |
| Anthropic 60 days; requests fail; Opus 4.5 dates (60 days apart) | Confirmed | model-deprecations |
| OpenAI 6 months; preview 2 weeks | Confirmed (see S10) | deprecations |
| Google advance-notice quote; preview 2 weeks; Argon routing quote | Confirmed (see M2, M3) | deprecations, models |
| Develop-tests and latency quotes, TTFT | Word for word | develop-tests, reduce-latency |
| Latency has three parts; a one-word sorter's gap is mostly in the first two | **No source**, no label. The author's summary; reads as general engineering. Acceptable if kept unlabelled, do not attribute | none |
| Self-hosting trade-offs; "20 in an afternoon"; cascade "a large model usually does not say" | **No source.** Author's judgement | none |
| Huyen ToC titles, publisher, year | Confirmed | ToC.md, README |
| $4 vs $0.10 (40×, and $20 vs $0.50) | Confirmed | overview, pricing |
| $1,239 vs $31 per million messages | $1,239.20 and $30.98 from 3,866 in, 466 out per 20 | recomputed |
| 193 in, 23 out, $0.00062, $0.031 per 1,000, $1.24 | Confirmed | recomputed |
| Mean 1.01 s, slowest 5.0, p50 0.7, p95 1.2 | Confirmed | run |
| 14 / 15 / 12; failures by kind; mistakes $50 / $65 / $120; $25 and about 20× | Confirmed | run |
| Scores −36.54, −38.21; 36 lines, vocabulary 132, 62 and 52 words | Confirmed | run |
| 15 → 16 (4 fixed, 3 broken, 2 billing); cascade 18; reword gives 14 vs 14 | Confirmed | run |
| Cost box at most $0.014 | $0.01324 with the stated allowance; `chat()` sends once, no retry | recomputed, llm.py |
| Counting argument: 20 examples, one is 5 points, 15 vs 14 is not a lead | Sound. "One or two apart cannot be ranked" holds; larger gaps can also be noise | arithmetic |
| Documented / Inferred / Not public labels | Four Documented are right; the one Not public is wrong (M4); no Inferred used | above |

### Case-study cards

| Card | Checked |
|---|---|
| Thumbtack | All seven quoted phrases, authors, v3 date 11 November 2025: correct. Context errors: M1. |
| Grab | All quotes word for word; date 15 July 2024; first published October 2023; GPT3.5: correct. See S12. |

### Glossary, catch-ups, resources

13 entries: candidate, eval, exact-match, baseline, latency, p95, hard-limit, quality-bar, leaderboard, naive-bayes, model-id, deprecation, cascade. Anchors match headings and numbers match the runs, apart from S1 and S15. `eval-basics` and `latency-percentile`: sums and check answers correct. Resources: links, titles and dates correct; wording fixes in M1, M2 and S16.

### What's new candidates

| Candidate | Date and source | Already in `whatsnew.json`? | Advice |
|---|---|---|---|
| 1. Gemini 4 Argon routed to Carbon, 15 December 2026 | Confirmed on deprecations page and changelog | Partly: the 25 December "Current Gemini line-up and retired models" entry says 4 Argon is deprecated and routed | Add if a dated entry is wanted. Change `why` to: "The model ID in your code can stay the same while a different model answers. Rates match, but Carbon can spend more thinking tokens. Log the `model` field and re-run your examples." |
| 2. Claude Opus 4.5 deprecated 23 November 2026, retires 22 January 2027, replacements `claude-opus-5-6` or `claude-opus-5-5` | Confirmed | No | Add as written. |
