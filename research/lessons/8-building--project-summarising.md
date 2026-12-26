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

Held-out total: 36 facts per method and style, from three reports. A difference of a few facts is not a finding. The reports fit into one request, so this measures the methods, not a document too long to fit.
