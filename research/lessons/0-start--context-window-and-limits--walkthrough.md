# Beginner walk-through: `0-start/context-window-and-limits`

Done 2026-12-25 in the built-in browser at 1280 and 390 px, with no key (the stand-in answered every `chat()` call). The reader played: a senior software engineer, new to machine learning, who skipped every earlier lesson.

**Result.** Every item in the build report and every Must fix and Should fix in the claim check is applied, except the two the brief said were already done (the `token-bucket` glossary entry and the What's new entries). The core measured about 21.6 minutes before and measures about 19.8 after. All 8 cells behave. The real-key path is still untested.

## Time for the core

Reading at 220 words a minute, plus the time each activity took with two or three realistic mistakes. Words are counted by a script: prose, tables, question text and reveals, without code, hints and drawings.

| Part | Before | After |
|---|---|---|
| Opening and Predict | 181 words, 1 question: 1.2 | 161 words: 1.1 |
| Play (widget 1.5, flow 1.6) | 165 words: 3.9 | 220 words: 4.1 |
| The idea (2 questions, 1.0) | 738 words: 4.4 | 600 words: 3.7 |
| Code along (3 cells) | 349 words, 5 gaps: 7.5 | 335 words, 4 gaps: 6.7 |
| Break it (2 experiments, 1.9) | 573 words: 4.5 | 507 words: 4.2 |
| **Total** | **about 21.6** (2,006 words) | **about 19.8** (1,823 words) |

The author's 20 to 21 was a little low. The margin is still thin. If a later stage finds it long, the next thing to move is the by-hand question `p-turn` (about 1.1 minutes): the flow's first question teaches the same thing. I kept it because without it The idea has about 200 words in a row with nothing to do.

Longest runs without an activity, after the changes: about 170 words from `p-which` to step 1, and about 190 from step 3 to the first experiment, of which about 85 are the cost box. Everything else is under 150.

## What moved or went

- **Step 2 has one gap, not two.** The `while` line is given and explained in a comment. The gap that stays is `room`, which is the budgeting this lesson is about. This also removes the two wrong `while` answers that got unhelpful messages.
- **The table of six parts** became one paragraph. The widget legend and the hand note in Play already show the six parts.
- **Out of the core:** the 2023 study sentence in "When it is full" (it is in In real models), "One thing a request limiter never has to handle" (Go deeper says it under "Where the queue comparison stops"), Google's "hard cutoff" quote in Break it 1 (it is in the snapshot box), the word-count figures in the `token` card's lesson line, and about half of the cost box (the spending-limit and key-storage lines repeat what the key field itself says).

## Found as the reader, and fixed

| Where | Problem | Fix |
|---|---|---|
| Play | "System prompt", "Tools" and "Thinking" appear in the widget before anything explains them. "Tokenizer" is not explained | One sentence each, above the widget. "OpenAI's published rules for cutting text into tokens" |
| Play | "until the bar turns red": only the part past the edge turns red (build 7) | "until the line under the bar says **Over**. The part past the window's edge turns red." Checked: the status reads "Over by 14 tokens." |
| Play | "until they no longer fit" against the flow's window of 250 (build 5). In fact the flow uses the reader's own window once the reader has overflowed it, and a smaller one only when everything still fits | The text now says both cases |
| Play | "It stops twice" (build 6) | "usually twice" |
| The idea | Play has four buttons, the text names three choices | One line on what Shrink the answer does |
| Step 1 | `input_tokens - window` and `window - input_tokens - max_output` raised the function's own ValueError before the check could explain | The guard is now `if input_tokens >= window`, above the gap, so a wrong `free` reaches the check. Two new messages name each mistake. The script has the same guard |
| Step 1 | `window - input_tokens - reasoning` got "Leave the `answer` line as it was given" | New checks on `free` and `output` with thinking: both say to leave `reasoning` out |
| Step 2 | `len(system)` in place of `count(system)` got a general message | Its own message. Hint 2 now decodes "unsupported operand type(s) for -: 'int' and 'str'" |
| Step 3 | "A model provider's differs… it does not reset" (check, Should fix 5) | "A per-minute limit like Anthropic's… does not reset on the minute" |
| Step 3 | "what a real 429 puts in its `retry-after` header" | "usually puts" (the snapshot table says usually) |
| Break it 2 | "Read the left column" | "Read the start of each line" |
| `d3-fixed` | `self.used = tokens` passed (build 1) | Two 200-token requests in one minute must leave `used` at 400 |
| `d2-compact` | `history[:-len(kept)]` passed (build 2) | A case where `trim` keeps nothing; the message explains `history[:0]` |
| Summary note | "no burst on the minute" beside Go deeper's "one burst" (build 8) | Note: "a bucket refills every second: it never resets". Go deeper adds "What it never does is reset." |

## Claim check, applied

Must fix: (1) OpenAI cached input "counts toward tokens per minute", source added, Go deeper's caching paragraph names OpenAI with its quote; (2) Gemini: "429 `rate_limit_exceeded`, or `quota_exceeded` for the daily quota (Interactions API)", source added; (3) Luna merged into the Astra and Sol row with 922,000 input; (4) "Anthropic and Google both say so".

Should fix: 1 (position: the 2023 study against NoLiMa's and Chroma's findings, in "What this evidence does not show" and in the interview answer), 2 ("with 20 or 30 documents"), 3 (32,768 without streaming; long decode runs in the background), 4 ("Google, on Gemini 4 models"), 5 (above), 6 ("a feature such as compaction"), 8 (catch-up `max-output-tokens`: "A request can set a cap… Anthropic requires one"), 9 (Cursor card `as_of`: renamed Grok Build, no date or owner), 10 (Grab card: "every deployment"; the link between batch size and the window is marked as ours), 11 (resource `anthropic-token-counting` lists this lesson), 12 ("often"; "By our estimate"; an Inferred tag). Should fix 7 was already done.

Front matter gained two sources: OpenAI's prompt caching guide and Google's API errors page. No fact was added from anywhere but the check file.

## Cells, from a clean state after the fixes

| Cell | Starter | Solution or second run | Wrong answers tried |
|---|---|---|---|
| `s1-budget` | fails, "Fill the ____ gap", line 10 | passes | 5, each with its own message |
| `s2-trim` | fails, line 3 | passes; the three lines in the prose | 6: five get a message, `window - reserve - system` a TypeError that hint 2 decodes |
| `s3-bucket` | fails, line 10 | passes; 13 s, 12 s, sent at 15 s | 10 before the fixes, all refused with a fitting message; unchanged |
| `b1-cell` | runs; ends `so a l`, `max_tokens`, 39 in, 16 out | with 64: whole sentence, `end`, 27 out | |
| `b2-cell` | runs; 1/1, 3/3, 3/5, 3/7, 5/9; name not known | with "error": ValueError, "2 messages do not fit in 100 tokens" | |
| `d1-which` | fails, line 4 | passes | swapped answers refused |
| `d2-compact` | fails, line 4 | passes | `-len(kept)` now refused; `len(kept)`, `kept + [note]` refused; `[note, kept]` and `note + kept` are TypeErrors that hint 2 covers |
| `d3-fixed` | fails, line 12 | passes | `self.used = tokens` now refused; `+= 1`, `pass`, a wrong reset refused |

The full script ran with local `python3` and ends "All checks passed." Console clean. No sideways scroll at 390 or 1280 px. The widget's four choices and the flow up to its first question were operated again; the widget file was not changed.

## Exam and rubric

Read against the changed lesson. Three rubric lines were brought into line: question 10 ("A limit like Anthropic's… is a token bucket"), and question 13 twice ("in the middle of 20 or 30", and position mattering less in two newer tests). Question 8 still holds: both trimmer rules are in step 2's text and code.

## Left open

- No real key was used. The cost box still says so.
- Raw Python errors remain for three wrong answers (`window - reserve - system`, `note + kept`, `[note, kept]`). Each has a hint.
- The claims sheet still says GPT-6 Luna has no maximum input line. The lesson is right; the sheet was not edited.
- `content/wild.json` and `content/resources.json` are shared. Each got a minimal edit, re-read first: two cards and one `lessons` list.
- Not tested: a failed tokenizer download, a screen reader, touch input.
