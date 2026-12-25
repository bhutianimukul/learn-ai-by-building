# Beginner walk-through: "Project: a tiny assistant" (`0-start/project-tiny-assistant`)

Stage 3, 25 December 2026. Done in the preview browser at 1280 and 390 px, with the stand-in. **No real key was used or looked for. Everything about a real model below is read from code or simulated.**

## Core time

**About 20 minutes after the changes (19 to 21).** Before them I measured about 25, not the 21 to 22 of the first estimate. The table adds up to 20.1: it is at the limit, not under it.

Method, the same as the earlier walk-throughs: words counted by script (code, hints and SVG left out) and read at 230 words a minute, plus a time for each activity. Text that belongs to an activity (a question, a "why") is counted once, as reading.

| | Before | After |
|---|---|---|
| Core words without the catch-up notes | 1,973 | 1,856 |
| Reading | 8.6 min | 8.1 |
| Catch-up cards that open by themselves, 8 in the core, 0.25 each | 2.0 | 2.0 |
| Reading the code in the four cells (184, now 189 starter lines) | 2.2 | 2.2 |
| Predict, and the question in The idea | 0.4 | 0.2 (one question) |
| Play | 2.5 (four things, about 11 calls) | 1.0 (two things, 7 calls) |
| The flow | 1.7 (a tool turn, 21 steps) or two steps with no question (after the limit) | 1.0 (7 steps, 2 questions) |
| Four cells: 1.2, 1.0, 1.0, 1.2 with one mistake each | 4.4 | 4.4 |
| Two experiments | 3.0 (two runs each) | 1.2 (one run each) |
| **Total** | **about 25** | **about 20** |

Honest limits of this number:

- An open catch-up card is 130 to 240 words. A reader who skipped every lesson and reads all eight in full adds about four minutes. The 0.25 a card is the convention of the earlier walk-throughs.
- A reader who makes two mistakes in every cell is nearer 22.
- The cost box (178 words) is counted in full. A reader without a key reads its first line.

Longest stretch without something to do: Code along's opening, about 240 words before the step 1 cell, of which 178 are the cost box.

## What moved out of the core (nothing was deleted)

| What | Where it is now |
|---|---|
| The $0.15 / $0.10 question (`p-check`) | Go deeper, "A limit that is checked before the call". The overshoot rule itself stays in the core, in two sentences after step 3 |
| Play item 3, "keep sending until the limit" | The same Go deeper section, as a thing to try |
| The second run of Experiment 1 (limit $0.0001) | The same section |
| "Stop only where the list is whole": the five reasons, its hand note and the `max-output-tokens` card | After step 1, where `run_turn` returns the reason. The "asked before a call" half is one sentence before step 4 |
| The middleware comparison | Go deeper, "The shape: a request handler with middleware" |
| The temperature paragraph | Go deeper, inside "From `hello` to the reply" |
| Save, New chat, Load as a numbered thing to do | One line under the Play list |

The core now has five questions: one Predict, two in the flow, one for each experiment.

**Experiment 2 was rebuilt.** Its first run (the assistant forgets the name) repeated what Play, step 2 and step 4 already show. It is now "a fact that must survive": the name is in the system prompt from the start, the reader predicts, and one run shows the answer `Your name is Ada. It is in the system prompt you sent.` while the status line still counts old turns not sent. The run without the line is offered as optional. This also removes an "uncomment and run again" step.

**Play ends on a short turn on purpose.** Before, the last thing to try was the spending limit, so the flow below replayed a refused turn: two steps and no question, although the text promised two questions.

## Decisions applied

1. **Thinking blocks after trimming.** Nothing is stripped in this lesson. Go deeper has a new section, "Trimming and a real model's thinking", that describes what `llm.py` does in four numbered steps, written from `_fingerprint` and `_anthropic_request`. It says twice that neither Anthropic's check nor this code path was run with a real key. The README has one sentence on it.
2. **A reply cut off inside a tool request.** Fixed with two lines, the same in every copy of the loop: when a reply is not a tool request but still holds tool calls, each call gets an error result, `"Not run: the reply stopped early."`, and is not run.
   - Where: `code/_lib/tiny_assistant.py`, `assistant.py`, `code/0-start/project-tiny-assistant.py`, the Go deeper listing (now 45 lines, bullets renumbered), and the starter and solution of `c1-turn` and `c4-assistant`.
   - Tested in the browser with a made-up reply (a tool request with stop reason `max_tokens`): the list ends user, assistant, tool; the tool did not run; the next `hello` is accepted by the stand-in. The same list without the result is refused with "Every tool call needs exactly one tool result".
   - Also tested in the Play box with the same made-up reply: the row reads `error: Not run: the reply stopped early.`, the turn is labelled `[cut off: …]`, and the next message works.
   - The flow has one new step for this case, and its `tool_result` line marker was changed so that it still points at the right line.
   - New checks: a Test 4 in the step 1 and step 4 checks, part 6 of the script, and one test in `test_assistant.py`.
3. **`count` leaves out `original`** in the library, `assistant.py`, the script and the step 2 cell (starter and solution). The stand-in's numbers do not change. Go deeper says what this does to the estimate.
4. **`saves="tiny_assistant"` removed** from `c4-assistant`.
5. **Checks loosened.** Step 1: at least 6 messages and the first one unchanged (was exactly 10). Step 4: the loaded chat holds at least the saved one and the bill does not go down (was at least 14 messages). I ran the four solutions and their checks with 286 tokens added to every tool request and 60 output tokens to every call: all pass. That is a simulation, not a real model.
6. **The replay through `needs` stays.** The cost box now says: about 70 calls with each experiment run twice, that this counts the replays (step 2 runs step 1 again, step 4 runs steps 1 to 3), that every further Run costs again, and that the Play box adds about 7.
7. **Reading time and `needs`.** See above. `needs` now has the nine cards the core uses. `stateless-api`, `next-token-prediction`, `generate-loop` and `temperature` are no longer cards here: their "In this project" sentences are part of the trace in Go deeper, each with a link to the lesson section the card pointed to.
8. **"Turn" and "step".** One sentence added after the definition in The idea.

## The rest of the two findings files

**Build.** Mismatch 1: "about a thousandth of a cent". Mismatch 2: gone with the new last line of Experiment 2, which tests the first message, not the word "Ada". Mismatch 3: Play now says "look at the list". The $0.000069 that no cell prints is gone.

**Check, Must fix 3 to 5.** The Claude Code row names Auto mode and the working directories. `--max-budget-usd` is described as print mode only, with "Spend can pass the cap", a Documented label and the CLI reference as a source. "Either way, the model is not told what is missing" is replaced by the suggested two sentences.

**Check, Should fix.** All fourteen applied: the API version for sampling settings (lesson and exam), the turn sentence, the Codex row and the "today" wording, the dead check message in step 3 (deleted, and the $100,000 message now also names the missing brackets), "too small" for "ten times too small", "the default Claude model" for "the cheapest real model" (the constant is now `PRICED_AS`), the Codex repository's resource text (through `tools/add.py`), Claude Code's cost figure, the Not public bullet, "With the stand-in" in both experiments, the two README lines, and the reload row of the bug table.

## Found in the walk-through, and fixed

- `over()` written with `>` passed step 3. A new assert uses a limit of $0 and says "Use >=, not >".
- The step 1 check passed `if not reply["tool_calls"]:`, which runs a tool from a cut-off reply. The new Test 4 catches it and says to test the stop reason.
- In `e1-pinned`, leaving out `first +` gave "With room for everything, nothing should be dropped". The asserts are reordered, so the message about the missing first turn comes first.
- In `e2-approve`, asking about every tool gave a message that did not say what to change. It now ends with the condition.
- Two catch-up cards sat one under the other in The idea, about 1,250 px of cards for a reader who skipped the lessons. The `agent-loop` card moved under the definition of a step.
- Step 4's "Read the run" described the stand-in's run as the only one. It says so now.

## Cells

Every cell was run at both widths after the last change.

| Cell | Starter | Solution | Wrong answers tried (all fail with a message that names the mistake, unless noted) |
|---|---|---|---|
| `c1-turn` | "Fill the ____ gap first", line 5 | Passes: 2, 8, 10 messages | `not reply["tool_calls"]`; `== "end"`; append `reply["text"]` (raw `ValueError`, decoded in hint 2); send only the newest message (raw `LLMError`, hint 1); end on text; the two new lines deleted |
| `c2-budget` | line 13 | Passes: 141, 298; 0, 1, 3 turns; 11, 9, 1 messages | tools left out of `room`; nothing subtracted; `len` for `count`; `count(system, tools)` (raw `TypeError`, hint 1); `!= "assistant"`; `== "assistant"` |
| `c3-ledger` | line 23 | Passes: four calls, the fifth not made | no division; `/ 1000`; missing brackets; input only; prices swapped; `>`; comparison reversed |
| `c4-assistant` | line 19 | Passes: 1, 3, 2, 1 calls; 14 loaded; $0.000324 of $0.000300; last turn 0 calls | `not over()`; no check at all; `fit` arguments in the wrong order (raw `TypeError`, hint 2); no trimming; `ledger.usd` for the cost; `add(reply["usage"])` (raw `KeyError`, hint 3); `+= 0`; the two new lines deleted |
| `b1-cell` | Runs: 6 tries, step limit, `hello` answered | no check | second run with 0.0001: 4 calls, $0.000110 |
| `b2-cell` | Runs: the name comes from the system prompt, `True` and `False` | no check | with `#`: "I do not know…" |
| `d0-naive` | Raises the quoted `LLMError`, roles as quoted | no check | |
| `d1-estimate` | 157 and 157 | no check | |
| `e1-pinned` | line 7 | Passes | `count(first)` left out; `len(first)`; `first +` left out |
| `e2-approve` | line 6 | Passes | asks about every tool; never asks; flag `False`; `approve` called first |

Also done by real interaction: Predict with a wrong answer; Play (both things, Save, New chat, Load; 7 calls); the flow for a one-call turn and a three-call turn, with wrong answers to both questions, at both widths (no text leaves the drawing at 390 px); both experiments with a wrong prediction first; `p-check` with 3; the three recall questions; Hint, Show solution and Reset on one cell. All 41 lesson links point to lessons in the curriculum. No sideways scrolling at 390 px.

Recounted for the cost box: 67 calls, 16,291 tokens in and 911 out by the stand-in's estimate.

The script `code/0-start/project-tiny-assistant.py` was run in the page's Python (its path line replaced, the three library files given to it as files): "All checks passed.", part 6 included.

## Not done, and why

- **`test_assistant.py` was changed and has not been run.** Two tests were added. CI or the reader runs it.
- **The claims sheet** (`research/lessons/0-start--project-tiny-assistant.md`) is the author's and was not edited. Its "Numbers and outputs quoted in the prose" still lists the old Play list, the old Experiment 2 and thirteen cards.
- **The summary note** needed no change: nothing on it changed.
- **The exam** was updated in four places: the list of cards (nine in `needs`, four more allowed because Go deeper uses and links them), the sampling wording in rubric 1 and 9, and rubric 7, which now points at Go deeper for the second run of Experiment 1 and also accepts the step 4 check. No question changed.
- The second and later preview updates of the flow arrive about a second after a send. That is the player's delay, not a fault.

## Unverified

- Anything with a real key: the loosened checks, the thinking rule in `llm.py`, the cut-off tool request as Anthropic or OpenAI really return it, and the size of the bill.
- The five new sources in the front matter (stop reasons, prefix checks, API migration, compaction threshold, CLI reference) and the sentences that rest on them come from the claim check's quotations of today. I did not open those pages again.
- With a real model the step 4 demonstration probably reaches its $0.0003 limit in the second turn (simulated). The text says a real model gets there sooner and gives no number.

## Clean-up

The browser profile is shared. I removed this lesson's stored cell code, passes, answers, progress entry and recall entry, and the "last lesson opened" entry, which held this lesson. Nothing of another lesson was touched. My tab is closed.
