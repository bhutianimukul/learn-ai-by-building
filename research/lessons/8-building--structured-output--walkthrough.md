# Walk-through: 8-building/structured-output

Stage 3, 2026-12-25. **Part A: done** (everything that needs no browser). **Part B: not started.** The site server was not running, so no page was opened. Nothing below says how anything looks or behaves in the page. "Passes" and "fails" below mean plain Python 3 on a terminal, with the cell's parts run in the page's order (library, needed solutions, code, check).

No model was loaded, nothing was installed, nothing was committed. No recorded reply in `code/_lib/json_runs.py` was changed; that file was not edited at all. `widgets/structured-output.js`, the summary note, the card `content/catchups/json-schema.md` and `content/*.json` were read and left as they are.

## The builder's four mismatches

| # | Was | Now |
|---|---|---|
| 1 | Play: "It stops twice to ask you something." | "It stops once or twice to ask you something." (One question with the grammar off or a limit under 4, two otherwise, by the builder's count) |
| 2 | Predict reveal: the larger model's 32 stood beside the small model's 9 and 7 with no word on the machine | "A model more than ten times larger, recorded on another machine (its table is in Go deeper), wrote 1 invalid reply in 200 when it was simply asked, and got at most 32 of 100 right." |
| 3 | "In three of them the order number changed" | "In four of them the order number changed, three times between `K2210` and `null`." Recomputed from the author's stored replies of the earlier decoder: `bug4d`, `ship3d`, `bug4e`, `ship5b`. The fifth, `bug4b`, differs in a missing key. Added the builder's sentence: that decoder counts 4, 88, 8 against the recorded 3, 90, 7 |
| 4 | "After `sh` the grammar still allows only `ipping`." | "After `sh` the only letters the grammar allows are `ipping`, and the model took them as one token." |

Also from the builder's smaller points: "with 0.1% of its probability behind that token" is now "at a step where all the allowed tokens together had 0.1% of its probability". The claims sheet's stale sentence about the retry ("does not yet state what the retry returned") is corrected. The Code along introduction no longer quotes Python's `NameError` for a gap that was left: it says "the run stops and says so", which is true of Python and of the page's own heading alike.

## The four checks that accepted a wrong answer

Each wrong answer now fails with the message shown, and the solution still passes.

| Cell | Wrong answer | Message it now gets |
|---|---|---|
| `d1-step` | `lit(node[1][1:]) if ch in node[1] else None` | "The literal true accepted r as its next character. r is in the word, but it is not the first character. Test node[1][0] == ch, not ch in node[1]." |
| `s4-count` | `"correct" if reply == json.dumps(gold) else "wrong"` | "The same three values in another key order and without spaces came out wrong. You compared text with text. Parse the reply and compare the data: json.loads(reply) == gold" |
| `d3-repair` | `dict(list(data.items())[:3])` | "The extra key came first this time, and your repair kept it or dropped a wanted key. Choose the keys by name, not by position: …" |
| `d2-forced` | `share <= threshold` | "Step 0 has a share of exactly 0.405. With that number as the threshold it is not under the threshold, and yours kept it. Use <, not <=." |

## Other check and hint changes

- `s1-allowed`: `True` or `TOY_VALID` in the gap is no longer told "you tested fits(text)". The message says the test gives the same answer for every token and names both causes.
- `s2-mask`: `1 / total` (or `total`) in the second gap is now told about the second gap, not the first.
- `s3-loop`: `len(text) < max_tokens` is told that characters were counted.
- `s4-count`: a `verdict` that returns `True` or `False` no longer ends in a raw `KeyError`. The cell's own `try` catches it and prints a plain line, and the check then says that a word must come back. The gap's comment says "the word".
- `d1-step`: the assertion without a message has one. Two messages now print what was returned and say that `step` must return a grammar node, built with `lit(…)`.
- `d2-forced`: the failure message prints a count and the first three items, not a list of over 20.
- New hints that decode raw Python errors: `s1-allowed` (`fits()` given two arguments), `s2-mask` (`ZeroDivisionError`, and `None` for a removed token), `s3-loop` (a list compared with a number), `s4-count` (`True`/`False` returned), `d1-step` (`'bool' object is not subscriptable`, `string index out of range`), `d3-repair` (a set is not JSON serializable).
- Solutions of `s2-mask`, `s4-count`, `d1-step` and `d3-repair`: the comment pushed far right by the filled gap is shortened. The longest line of any starter or solution is now 123 characters (`d1-step`, a line the starter already had); `d2b-retry` keeps its 133-character line.
- `b2-cell`: one comment line explains `feed(…) == EPS`, and the 143-character line is split in two.

## Each cell, in plain Python

| Cell | Untouched starter | Solution | Other answers tried |
|---|---|---|---|
| `s1-allowed` | NameError, line 3 | passes | 8: 7 fail in the check with a fitting message, 1 raw error (now in a hint) |
| `s2-mask` | NameError, line 2 | passes | 11: 1 passes and is right, 8 fail in the check, 2 raw (now in a hint) |
| `s3-loop` | NameError, line 3 | passes | 10: 2 pass and are right, 7 fail in the check, 1 raw (now in a hint) |
| `s4-count` | NameError, line 2 | passes | 12: 1 passes and is right, 11 fail in the check, 0 raw |
| `d1-step` | NameError, line 6 | passes | 11: 1 passes and is right, 8 fail in the check, 2 raw (now in a hint) |
| `d2-forced` | NameError, line 3 | passes | 9: all fail in the check |
| `d3-repair` | NameError, line 11 | passes | 8: 1 passes and is right, 6 fail in the check, 1 raw (now in a hint) |
| `b1-cell`, `b2-cell`, `m1-off`, `d1b-tokens`, `d2b-retry`, `d2c-runner`, `d4-again` | run cleanly, no check | | |

No wrong answer tried passes any check. `code/8-building/structured-output.py` ends with "All checks passed." (only its opening comment changed).

## The read-through, as a senior engineer new to machine learning

Terms used before they were explained, now explained or linked at first use:

- **grammar**: one sentence and a glossary link in "What runs on this page".
- **greedy decoding**: named and linked where the recording's settings are given. Break it used the word with no explanation.
- **schema** and **valid**: defined in Predict, before the question that uses both.
- **the vendors**: "Both vendors" in the Predict reveal is now "Anthropic and OpenAI".
- **max tokens** and `json.loads`: explained in Play.
- **turns**: one clause says what an earlier turn is.
- **`<end>`, `TOY_VALID`, `calls`**: used in the cells' code and absent from the prose; now introduced.
- **eval**, **stop reason**, **llama.cpp**, **hallucinations**: explained or linked in In real models.
- **samples**, **temperature 0**, **attention cache**, **context-free grammar**: explained or linked in Go deeper. "Harness" is gone.

The central lesson. "Valid JSON is not correct JSON" is now said in those words in the Predict reveal, as a fourth thing to read from the table in The idea, and after step 4 of Code along. The hand note, summary note, recall set and catch-up card already said it.

The two machines. Wherever a number of the 1.7B model stands near the 135M model's, the text says another machine: the Predict reveal, the new Go deeper section, and the retry paragraph ("On the runner, a different machine from the browser that recorded the small model"). The two models never share a table.

## Length

Moved out of the core, nothing deleted:

- Item 4 of Play (the `unwilling` toy) is now a "Try it on the toy first" paragraph in Go deeper, "How hard did the grammar push?", with its numbers (0.95, 0.05) from the library. Play says in one sentence that the box's second toy is used there.
- The larger model's table and paragraph moved from The idea to a new Go deeper section, "A larger model, on another machine", together with its cell `d2c-runner`. The Predict reveal keeps one sentence with its numbers.

Core prose (Predict to Break it, with the introduction, tables and reveals, without code, hints or catch-up cards): about 1,780 words by script, against about 1,870 before the two moves and with the new explanations. Activities: one question, three Play steps and the flow, the runs viewer, four cells, two experiments. **Estimate: 19 to 20 minutes.** It was not timed in the page.

## Consistency

- **Claim check.** All eight "Must fix" and all eight "Should fix" are in the files: lesson, summary note, front matter, exam rubric 1, the five glossary entries, the resources' `lessons` lists and the two case-study cards were each compared with the check file. Nothing was left unapplied.
- **Script**: its opening comment said "makes a wrong shape impossible". It now says a reply that reaches its end has the right shape.
- **Exam**: rubric 9 said the lesson "says a hosted model gets far more values right". The lesson says no hosted model was measured, and the rubric now says that. No question changed.
- **Claims sheet**: the retry sentence; the rows for Predict, the decoders, the unwilling toy and the larger model.
- **Card, note, glossary, widget**: no change needed.

## Declined

- **Wrapping the demo lines of `d1-step`, `s2-mask` and `d3-repair` in `try … except`**, as `s4-count` does. The brief asked for hints, and the extra lines would make three short cells longer.
- **A glossary entry for "schema" or "max tokens".** Both are explained in a clause where they first appear, and glossary entries go public before this lesson does.
- **Changing the summary note or the catch-up card.** Both already say the central point, and the card is shared with the live lesson on tool calling.

## Still to check in the browser (Part B)

At 1280 px and 390 px, by real interaction, after refetching the lesson and widget with `cache: 'reload'`.

1. **Load.** No console errors. Both boxes and the flow appear. The two labels of the boxes are visible without a click.
2. **Play, three steps as written.** Chatty, grammar off, 12: `Sure!{"urgent": yes}`. Grammar on: `{"urgent": true}`. Limit 4: `{"urgent": true`, stopped by the limit. Does anything in the box or the flow name the two faults of step 1? Does "once or twice" match the flow's questions for those three settings?
3. **The unwilling toy, from Go deeper.** Off: `Sorry.`. On: `{"urgent": false}`, with a share of 0.05 shown at the first step. Is the share visible where the paragraph says to look?
4. **Runs viewer.** The six counts lines against the table. Messages 6, 81 and 82 in each way.
5. **Flow.** Every step for the settings in 2 and 3 and a limit of 1; each question right and wrong; reduced motion.
6. **All 13 cells**, starter and solution, at both widths. In particular:
   - what the page shows for an untouched starter, now that the prose says only "the run stops and says so";
   - `s4-count` with `json.loads(reply) == gold` in the second gap: the printed line, then the check's message;
   - one raw error per cell that has a new hint (`s1`, `s2`, `s3`, `d1`, `d3`): the error as the page shows it, and that the hint is reachable with the Hint button;
   - the four wrong answers in the table above: the message as the page shows it. Messages contain `<`, `{`, quotation marks and `…`;
   - `d2c-runner` in its new place, and `b2-cell` with its new lines: output equal to the prose (40 `K2210`; `None` 35 and `K2210` 5);
   - `s3-loop` with steps 1 and 2 unsolved.
7. **Hints with code**: the six new hints render their `<code>` parts, and `&lt;` shows as `<`.
8. **Term links** added in this stage open a popover: grammar, greedy decoding, end token, eval, stop reason, hallucinations, samples, temperature.
9. **Questions**: `p-right`, `b1-p`, `b2-p`, both "why" texts, the four catch-up cards, both case-study cards, the recall set.
10. **Layout**: no sideways scroll of the page. Long code lines: `d2b-retry` (133 characters), `d1-step` (123), `s4-count` and `d2-forced` (119), `b2-cell` (118). The vendor table, the bug table and the moved larger-model table at 390 px. Three hand notes and the summary note. The part rail: Code along ticks after the four checked cells of that section.
11. **Links** to the three other lessons, the resource list, and the anchor `~the-grammar-as-a-state-machine` from the glossary.
12. **Clean up**: remove this lesson's stored keys and close the tab.
