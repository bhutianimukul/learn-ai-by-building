# Claims sheet: 8-building/project-summarising

## Analysis plan, written 2026-12-26 before any model ran

Data: `code/_lib/long_reports.py`. Four invented reports of about 1,070 words in six parts, 12 facts each (two per part), and one number per report that part 2 gives and part 5 corrects. `outage` is for practice. `move`, `bakery` and `library` are held out.

Jobs: `summarise-dev`, `summarise-held-move`, `summarise-held-bakery`, `summarise-held-library`. Prompts are not changed after the practice replies are seen.

1. **Methods.** stuff (1 request), map-reduce (6 + 1), refine (6 in a row). Each with two styles: `plain` (only a length) and `keep` (also says what must survive).
2. **Kept facts.** `check()` in the library: all patterns of a fact are found in the summary. This is the score. Patterns are not changed after the held-out replies are seen. A pattern that is wrong for a practice reply may be fixed, and the change is listed here.
3. **Reading by hand.** All held-out final summaries are also read. Each fact where the reading and the patterns disagree is listed, and the lesson gives that count. The main number stays the pattern score.
4. **Invented.** By code: a number in the summary that is not in the report. By hand: a statement that the report does not support, such as a true number tied to the wrong thing.
5. **Stale.** The summary gives the number of part 2 and not the corrected one.
6. **Where facts are lost.** For map-reduce: in a part summary or in the joining step. For refine: the step at which a fact disappears. By part number for stuff, and against `stuff-reversed` (the parts in the opposite order, style `keep`).
7. **Cost.** Input and output tokens as recorded, and the longest chain of requests that wait for each other.
8. **Length and cut replies.** Words per summary against the 150 asked for, and replies that the limit of 300 tokens (120 for a part) cut.

### Added after the practice report was read, before any held-out reply was opened

- Practice, facts kept of 12, plain and keep: stuff 4 and 3, map-reduce 4 and 5, refine 3 and 3, stuff-reversed 5 (keep). The six part summaries together keep 11 and 12. No pattern was changed.
- So one method was added: **join**, the six part summaries put one after another by code, with no last request. It is scored with the same `check()`, and its length is reported.
- All final replies on the practice report were cut by the limit of 300 tokens. The model ignores "at most 150 words".

Held-out total: 36 facts per method and style, from three reports. A difference of a few facts is not a finding. The reports fit into one request, so this measures the methods, not a document too long to fit.

### Results (all asserted in `code/8-building/project-summarising.py`)

- Facts of 36, plain and keep: stuff 7 and 13, map-reduce 9 and 15, refine 12 and 9, join 19 and 31. Stuff with the parts in reverse order (keep) 9.
- All 12 final `keep` summaries of the four reports were cut by the limit of 300 tokens, and 19 of 24 part summaries by the limit of 120.
- Refine with `keep`: from the third request on, the reply is the same text as before in all four reports. The bakery text copies the prompt ("Next part:" and the report itself).
- Only the old value of the corrected number: refine 3 of 3, map-reduce 2 of 3. Join gives both in 3 of 3.
- Reading by hand, by one reader, of the nine held-out `keep` summaries of stuff, map-reduce and refine: 4 of 37 facts counted as kept are not really said (move/stuff fact 0; bakery/map-reduce fact 4; library/map-reduce facts 4 and 6). None was present and missed. The `plain` ones: 4 of 28. The join was read less strictly, and no count is given for it.
- The planned number check missed 3.3 and 2.5 (bakery, map-reduce). This was found by reading, after the scores. The lesson says so and keeps the planned score.
- After the scores were seen, two things were added: the repaired number check and the alarm for silent parts (both exercises). Neither changes a reported score.

### Outside claims, opened 2026-12-26

| Claim | Quote | Source |
|---|---|---|
| Refine gives more detail, less coherence | "Incremental updating yields lower BooookScore but higher level of detail than hierarchical merging, a trade-off sometimes preferred by annotators." | arxiv.org/abs/2310.00785 (abstract, v4, 2024-04-13) |
| The names are the same methods | "LangChain implements incremental updating via refine and hierarchical merging via map-reduce" | same, full text, footnote 1 |
| Refine failed with a small model | "we could not get the LLaMA-2-7B-Instruct checkpoint to perform incremental updating at all, as it just copied text from the chunks until it reached the summary length limit" | same, full text |
| 100 books | "GPT-4 generated summaries of 100 recently-published books" | same, abstract |
| Complaints about omissions | "Claude-3-Opus being the least affected (52%), compared to 80.8% and 84.6% for GPT-4-Turbo and GPT-3.5-Turbo" | arxiv.org/abs/2404.01261 (full text, section 5) |
| Judges and people | "we implement several LLM raters of faithfulness and find that none correlates strongly with human annotations" | same, abstract (v2, 2024-09-30) |
| Meta-summarization, cut every 20,000 characters | "You can use a chunking method known as meta-summarization to handle this use case"; `chunk_text(text, chunk_size=20000)` | platform.claude.com/docs/en/about-claude/use-case-guides/legal-summarization |
| Haiku 5.5 prices | $0.10 and $0.50 per MTok, batch half of it | platform.claude.com/docs/en/about-claude/pricing |
| Map-reduce in parallel, refine in sequence | "This is faster than the sequential approach"; "With refinement, you have a sequential process" | cloud.google.com blog, 2024-05-01 (resource list only) |

### Could not confirm

- What Chip Huyen's book says about summarising. We have no access, and the lesson does not cite it.
- How any larger or newer model behaves with these prompts. No such number is given.
- Whether a higher output limit repairs refine or map-reduce. Not tested, and the lesson says so.
- The design under "How we would build it for real" is advice. It was not run.

### Browser list

- The desk and the flow at 390 px and wide, both themes, keyboard: ✓ and ✗ lists, the scrolling summary box, the long line above the dots.
- `summary_runs.py` is 116 KB. Check how long the first cell and the desk need to load it.
- The hand notes: arrows of the map-reduce row and of the last figure.
- Run all six checked cells in the page.
