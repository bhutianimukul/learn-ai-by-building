# Walk-through: 8-building/prompting-long-documents

Stage 3, 2026-12-25. **Part A only.** The local site was not running, so this pass did everything that needs no browser. Nothing below was seen in the page. The browser part is listed at the end and is still owed.

Files changed: the lesson, `code/_lib/long_runs.py` (two functions and the docstring; no recorded reply), `code/8-building/prompting-long-documents.py`, `widgets/prompting-long-documents.js` (two lines), the summary note, the exam rubric, the claims sheet, and one glossary entry (`distractor`, through `tools/add.py`). No model was loaded, nothing was installed, nothing was committed. No tool call was denied.

## Core time

About **18 to 19 minutes**, estimated and not timed in the page. Front matter now says 19.

Counted by script, with tables and questions, without code, hints and catch-up cards: 1,722 words from Predict to Break it, and 1,943 with the opening section. The draft was 1,828 and 2,141 by the same count. Reading is about 9 minutes. Doing is about 10: one prediction, the player with two questions, three tries in the box, one choice question in The idea, three checked cells, two experiments.

It is not at 18 with certainty. The definitions a beginner needs (layout, `POSITIONS`, `ids_in`, the token card) put back about 60 of the words that were cut. If part B times it over 19, the next things to move are the larger model's paragraph under step 3 and the third try in the box.

Moved out of the core, nothing deleted:

- The five-layout table and its commentary: from The idea to Go deeper, "Every layout, place by place". The idea keeps the four numbers it needs in one paragraph.
- The row "replies copied from the 1st note" and its paragraph: out of The idea. Step 2 computes it.
- Primacy and recency bias as terms: to Go deeper, "The paper, read closely".
- The token limits of the recording (24 and 64) and the note on different machines: out of the opening box, into Go deeper, "How sure are these numbers?". The box in Play shows both in its header.
- The counts "19 reworded or too short" and "83 without a quote": from step 3 to Go deeper, "Quote first", now with their breakdown.

## The four mismatches, recomputed

A script loaded `long_runs.py` and recomputed each number. The full script now asserts them.

| Sentence | What the recording says | Now |
|---|---|---|
| "This is the ceiling … no layout of 20 notes can be blamed for them" | The small model misses `oncall`, `logs`, `reviews`, `cdn` with the right note alone. Of its 25 prompts with 20 notes, they are right in 6, 4, 2 and 6. `cdn` is right at all five places with the question on both sides | The baseline is called a reference point and not a ceiling. It shows one thing: with nothing else to read, the model answers 20 of 24, so the fall to 15, 10, 4, 3, 1 in the same layout comes from the 19 other notes. A miss there does not mean the model cannot answer that question, and the four may not be subtracted. `d3-baselines` prints the four counts |
| "the small model mostly copies the top of the prompt" | 17, 7, 10, 15, 19 of 24. Under half at places 5 and 10. From the right note: 17, 7, 2, 2, 1 | "At every place, 7 to 19 of the 24 replies restate the top of the prompt" (after step 2) |
| "In 83 replies it skipped the quote and answered directly" | 83 have no quote tag: 76 answer directly, 7 begin a new document | Go deeper gives 83 = 76 + 7, and 19 = 12 reworded + 7 under 20 characters |
| "every note carries four lines of tags" | `tag_block` adds five | "five lines of tags" |

Other sentences of the same kind, changed:

- Step 3: "Your check found what the count of right answers missed." It did not: `find_quote` accepts that quote. Now: "A real quote proves where the words came from. It does not prove the answer."
- Step 2: "It started from the top and never looked for it" claimed a mechanism. Now it says what the replies do.
- The idea: "the two layouts with tags did harm" and "was a property of the smallest model and not of the advice". Tags alone are 23 against 33, which is not a clear gap. Now: tags with quote-first took the score from 33 to 12, and the larger model moved by nothing the test can see.
- "The place does not matter" (larger model) is "its row is flat".
- Break it 1: "at any length we tried". Two lengths are on the page. Now: "Shortening did not remove the failure, so length did not cause it on this model."
- Break it 2: "for some questions the model copies the top" is now a count: 5 to 8 of 24 replies at each place begin with the question (5, 8, 7, 6, 8).
- Go deeper: "That makes every right answer … evidence"; "Nobody has a complete account"; "many wrong replies begin" (now 8 to 10 of 24 at each place); "used them as meant"; "The oldest version of this trick"; "Usual cause" in the bug table; "a position test on real traffic, for free"; "Easy tests are the usual reason"; "guaranteed to be real" (now attributed to Anthropic); "It never connected the question to them"; "thousands of times longer" (now "about a hundred times", which is what exercise 6 builds).
- In real models: "A quote can be checked by code. An answer cannot." is now "Code can check a quote. It cannot check that the answer follows from the quote." The summary note has the same change.

Checked and left as they were: "twelve times the size" (1.7 billion over 135 million is 12.6), "a third of the size", 720 prompts, 22 and 11 and 1 questions right at all five places, the 3 of 3 misses of the larger model with notes first, 84 and 120 replies that start with a document tag, 4 of the 7.

## The order problem

- **Break it 2 asked for a number that Play shows (15).** It now asks for one that nothing on the page shows before the cell runs: how many of the 24 replies at the last place are copied from the first note when the question is on both sides. The answer is 1, against 19 with notes first. This tests what step 2 found, which is the point of the experiment. The cell prints the counts of right answers and of replies copied from the first note for the three orders. The box shows "copied from" for one question at a time and never this count.
- **The player's two questions were also answered in advance**, by the Predict reveal (19 replies from the first note) and by the row of counts in the box (4 at place 10). Predict no longer mentions the 19. The player now comes first in Play and the box after it. The widget's waiting line says "the box below", and the box starts scoring when it is within 1,600 px of the screen, not 400, because the player needs its data and is reached first.
- Break it 1 (4 of 24 with 5 notes) is still visible in the box under "5 notes, then question" if the reader goes there. Play does not send them there. Left as it is.

## Checks: proved in plain Python

A script takes every cell from the lesson file and runs library, code and check in CPython. All 12 cells: the 7 solutions pass, the 5 cells without a check run cleanly, and the 7 starters stop on the gap (`NameError: name '____' is not defined`, which the page turns into its own message: not seen). 66 wrong answers were tried: 57 fail on a message, 6 raise an error before the check, 3 pass and are correct or harmless.

| Cell | Wrong answer | Before | Now |
|---|---|---|---|
| `s1-recall` | `answer.lower() in reply(...).lower()` | passed | fails: "For the key both-20 at place 5 you count 16, and the scoring rule gives 15. One reply there says "07:15pm" …" |
| `s1-recall` | `reply(...) == answer`, `has(reply(...), answer)` | "Pass `position` on" | "No question counts as right. Two likely causes …" |
| `s1-recall` | `answer in reply(...).split()` | only the expected row | the row, and "Let has() do the comparing …" |
| `s1-recall` | `has(answer, reply)` | `TypeError: expected string or bytes-like object, got 'function'` | `TypeError: has(answer, text) needs the reply's text as its second argument, and got a function. Call the function …` (raised by `has`) |
| `s1-recall` | `reply(key, position, qid)` | `KeyError: 1` | `ValueError: reply(key, qid, position): 1 is not a question id. Check the order of the three arguments.` (raised by `reply`) |
| `s1-recall` | `answer in reply` | raw `TypeError … 'function'` | still raw. The first hint decodes it |
| `s2-source` | `n > most and best is None` | only the expected row | "This reply shares 3 runs with note 1 and 5 with note 3 … A later note with more runs must replace the best so far" |
| `s2-source` | `n > best` | raw `TypeError` | still raw. The first hint says that `best` starts as `None` |
| `s3-quote` | `squash(quote)[:20] in …`, `shared(...) > 5` | "If you count 0 …" | "This quote starts like the admin note and ends differently …" |
| `s3-quote` | the two last asserts | one message for 0 and for too many | the reader's count, with a different line for 0 and for more than 18 |
| `d0-place` | `… + gold + …` | raw `TypeError: can only concatenate list` | still raw. The first hint now quotes that error and says `[gold]` |
| `d4-docs` | no `f` before the string | "Each document needs its number" | "Your block holds the characters {n}, {source} or {text} themselves. Put the letter f in front …" |
| `d4-docs` | `text` alone | "Each document needs its number" | "Each note must be wrapped in its own tags …" |
| `d4-docs` | `note["source"]` unescaped | passed (the solution did it) | fails: "A source name that contains tags must not be able to close the document either" |

`d4-docs`: starter and solution now escape `source` as well as `text`, and the prose says why. Still passing, and harmless: `squash(quote) in text.lower()`, `squash(quote).rstrip(".") in …`, `sorted(counts)[-1] - sorted(counts)[0]`.

`long_runs.py`: `has` and `reply` got those plain errors, and the docstring names both recordings. No recorded reply was touched. The widget calls both functions with valid arguments only.

## Claim check

Confirmed in the files: all 13 items are applied (lesson, glossary, resources, wild card, exam question 11, and the What's new candidate in the claims sheet), with the three optional small points. Nothing was declined.

## Beginner wording and the main messages

- **Neither model shows a long-context failure.** Said in the opening box, in a paragraph of its own in The idea ("Neither row is a long-context failure"), and at the top of In real models with a three-clause summary of what the published tests show.
- **A trick that helps one model can hurt another**, and **measure on your own model and documents**: The idea, Break it 2, and two bullets of In real models.
- **The larger model's layouts are not ranked.** The idea has a choice question on it (`i-rank`: is 120 better than 117?). Go deeper names the three processors and which layouts ran on which. The exam rubric, the summary note and the script's output say it too.
- The idea had no activity in about 490 words. `i-rank` is the one added.
- `needs` listed `token` and the lesson had no card for it. Added under the opening box, with the prompt's real size (637 words; 820 to 856 tokens).
- Explained or linked at first use: layout, recall (bold where defined), tags, `POSITIONS`, `ids_in`, needle in a haystack and NIAH, preprint, 8K and K, structured outputs, retrieval, context engineering, fine-tuning, greedy decoding, prompt caching, the three vendors by name, "private reasoning" in the cost box. "Open models" became "models that anyone can download". "One seed" became "a single run".
- The parser comparison says in the core where it stops: a model cannot be patched.
- Play said "Under the box is a row of five counts". It is "the row of counts at the bottom of the box".

## Kept consistent

- Script: asserts the new numbers (first-note counts for the two question-first orders, the question echo, the four baseline misses, 83 = 76 + 7, 19 = 12 + 7). Run once: "All checks passed."
- Summary note: two lines changed (quote line; "1.7B ran on 3 processor types: its rows are not ranked").
- Exam: rubrics 3 and 6. Questions unchanged.
- Glossary: `distractor` pointed at The idea, where the word never was. It points at `~what-has-been-measured-since-2023`.
- Claims sheet: the table of quoted numbers, and a first note under "Notes for later stages".
- Catch-up cards: the lesson owns none. The three it uses are shared and unchanged.

## Declined

- Reordering nothing else in Play, and no change to what the box can show. Hiding the "5 notes" layout would remove a real control to protect one prediction.
- No exam question was added for the baseline or for `i-rank`. Twelve is the format.

## What's new candidate

In the claims sheet, already corrected as the check asked. Not added.

```json
{"date": "2026-05-22", "title": "Position still matters for some 2026 models, on a reasoning task", "what": "A preprint moved a reasoning problem between the middle and the end of 8K to 64K tokens of filler on nine models. With one kind of filler, one model fell 88 points and three of four newer releases stayed within 6 points at 64K. With another, all four newer releases fell by 16 to 56 points. A second copy of the task at the end closed the gap in the 8K runs.", "why": "\"Lost in the middle\" is neither over nor universal, so test your own model.", "solidity": "Single paper", "lessons": ["8-building/prompting-long-documents"], "source": {"title": "Zhang et al. 2026, Positional Failures in Long-Context LLMs (arXiv preprint)", "url": "https://arxiv.org/abs/2605.23170"}}
```

## Part B: still to check in the browser

At 1280 and 390 px, fresh page load. Items 1 to 6 are new risks from this pass.

1. **Play order.** The player is above the box. On arrival it shows the quiet line "This starts when the box below has scored the recording", then loads by itself with no click, at both widths. If it does not, put the box back above the player and restore the two sentences.
2. The box starts scoring before the reader reaches it (margin 1,600 px), and not at page load when Play is far below.
3. Changing the question in the box reloads the player above it. Does the page jump?
4. `i-rank`: three choices, the second is marked right, the reveal opens, and Predict still ticks from `p-last` alone.
5. The `token` catch-up card under the opening box: it opens, and it does not push Predict too far down at 390 px.
6. `[[Structured outputs|structured-output]]`, `[[Fine-tuning|fine-tuning]]`, `[[greedy decoding|greedy-decoding]]`, `[[Prompt caching|prompt-caching]]` open their popovers. The glossary link for `distractor` lands on "What has been measured since 2023".
7. All 12 cells by real interaction: `s1-recall`, `s2-source`, `s3-quote`, `b1-cell`, `b2-cell`, `m1-real` (no key), `d1-layouts`, `d2-spread`, `d3-baselines`, `d0-place`, `d4-docs`, `d5-cost`. Starter fails with a readable message, solution passes, two or three of the wrong answers above give the messages above. The new errors from `has` and `reply` read well in the page.
8. `b2-cell` output at 390 px: the three small tables and the dictionary on the last line do not need sideways scrolling, or scroll inside the cell only. `b2-p` accepts 1 and the explanation opens after the run. `b1-p` accepts 4.
9. `d3-baselines`: the four new lines (6, 4, 2, 6).
10. The moved five-layout table in Go deeper at 390 px.
11. Summary note: the two changed lines fit the width (the longer one is 55 characters at size 16).
12. Time the core once, honestly, and correct `minutes` if it is not 18 to 19.
13. Everything in the builder's list that this pass did not touch: the box (items 1 to 11 there, with the opening state now reached after the player), the player (12 to 18), hand notes, wide tables, keyboard, contrast, reduced motion.
