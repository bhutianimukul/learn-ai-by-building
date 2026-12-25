# Beginner walk-through: "An agent in 40 lines"

Done 2026-12-25, in the preview browser at 1280 and 390 px, with the stand-in. **No real key was used or looked for: the real-key path is untested.**

## Core time

**About 20 minutes after the changes** (19 to 21, depending on step 4). Before them I measured about 27, not the author's 21 to 22.

How it was measured: words counted by script (code, hints and SVG left out), read at 230 words a minute, plus a time for each activity taken from doing it.

| | Before | After |
|---|---|---|
| Core words (Predict to Break it) | 2,103 | about 1,750, of which about 130 are question text and 130 the cost box |
| Reading | 10.5 min | 6.7 min |
| Catch-up cards that open by themselves (2 in the core, was 3) | 0.8 | 0.5 |
| Reading the code in the cells | 1.7 | 1.5 |
| Predict | 0.4 | 0.4 |
| Play box and the flow (12 steps, 2 questions, about 1.7 min at 1×) | 3.0 (three runs) | 2.0 (one run) |
| Two questions in The idea | 0.7 | 0.7 |
| Cells: tools 0.2, steps 0.4 + 1.0 + 1.2 + 1.8 + 1.5, experiments | 9.6 (three experiments) | 8.1 (two) |
| **Total** | **about 27** | **about 20** |

Not counted: "Before you start" above the lesson shows three catch-up questions to a reader who skipped everything. The shell adds it to every lesson.

Longest stretches without something to do, after the changes: 175 words at the start of The idea (it holds the four-step list and two definitions), about 150 before the tools cell, and about 170 before step 1, of which 130 are the cost box. Everything else is under 150.

## What moved or went

- **Experiment 2 (swapped descriptions) moved to Go deeper**, as "A wrong description runs the wrong tool", after "How the model decides". It is a question, the same cell (now `d-swap`) and the explanation as plain text. It is not a `<break-it>` there, because the Break it part ticks only when every `<break-it>` on the page is open, and Go deeper is collapsed. Experiment 3 is now Experiment 2 (`b2`, `b2-cell`). References in Go deeper and in the exam rubric were renumbered.
- **Play** went from three runs to one, then the flow. The "run the first question again" instruction is gone: the flow now plays the run the reader just made. The `hello` and order 99 runs are left as buttons.
- **The `generate-loop` catch-up moved to Go deeper** ("How the model decides"). `needs` is unchanged.
- The static listing of `get_order` was cut. The tools cell now comes before the cost box, so the box no longer sits in a 350-word stretch.
- The cost box was shortened. It keeps tokens in and out, both prices, the sum and the total.

## Found and fixed

Builder's findings:

1. **"Refused with status 400"** never appears on screen. The text now quotes what the cell shows: `LLMError` and "Every tool call needs exactly one tool result, in the very next message." The bug table row was changed the same way.
2. **"About 300 lines of rules"** is now "a few hundred lines of rules" in the lesson, `AUTHORING.md`, the stand-in's own text in `code/_lib/llm.py` (that string only) and the `stand-in` glossary entry. The live `messages` lesson already says "a few hundred lines", does not quote the stand-in's self-description, and its script's token asserts (15, 64 and 22, 22, 15) do not depend on it: checked by running those two requests.
3. **Raw errors before the check could explain:**
   - Step 3, `tool_result(call["name"], …)`: a hidden `setup` part in that cell now raises "tool_result needs the id of the request, and you passed the tool's name, 'get_order'… Pass the id: tool_result(call["id"], result)".
   - Step 3, `get_order(call["input"])`: `get_order` in `code/_lib/agent_tools.py` now raises "get_order was given the whole arguments dictionary… Spread it into named arguments with two stars".
   - Step 4, `function = call["name"]`: still Python's own "'str' object is not callable" (nothing can intercept a call on a string). The gap's comment now says "the model gave a name, a string. Look the function up in functions", and a fourth hint decodes this error and "get_order() got an unexpected keyword argument 'expression'" (from `function = get_order`).
   - Step 3's hints also decode the `LLMError` a wrong id gives.
4. **The flow before the first run** showed a red "This flow could not be drawn: …". `js/components/flow-player.js` now shows the message alone, in quiet text, when the thrown error has `notReady: true` (`css/flow.css` got one rule, `.fp-error.fp-waiting`). `AUTHORING.md` documents it in the flow section. `widgets/agent-loop.js` uses it. `widgets/embeddings-map.js` was not touched and still throws a plain error.

Found in the walk-through:

- **"Turn" had two meanings.** The idea now says: "A turn, in this lesson, is one trip round that loop: one call to the model, plus the tools your code runs for its reply", and that in a chat the word often means one user message and its reply. The `turn` glossary entry keeps its meaning and got the loop sense in `loose`.
- "Token" was used before it was explained. It now has a five-word gloss where it first appears.
- The list in The idea was introduced with a new task, though the reader had just watched that run. It now says so.
- Step 4, stop condition the wrong way round (`== "tool_use"`): the check said only "do not test the text". It now also says to check that the condition is not inverted.
- Step 5, `f"Stopped after {turn} turns"`: the check now says the loop variable counts from 0.
- Experiment 1's explanation said a real model retries "more wisely"; reduced to what the source says.
- "Context window" appeared in Go deeper unexplained (in the Codex sentence); reworded without the term.

Claim check file, all applied:

- Must 1: Vercel card (`surprise`) and exam rubric 12 no longer put the 5-question limit in Vercel's mouth.
- Must 2: "Codex only appends" now says Codex appends where it can and replaces the list with a shorter one when it must (compaction).
- Should 1 to 8: caching is opt-in at Anthropic (two places, and rubric 10); read-only tools "usually" safe; strict mode wording; the OpenAI failed-tool cell is Documented with the guide's sentence, and only "no error flag" stays Inferred; the calculator listing is "cut down to four operations"; GitHub card (sentence removed from `problem`, "benchmarks like", "cheap" dropped, "in benchmarks" added); Vercel "success on 5 of 5"; the two unsourced sentences softened.

Cards and glossary were changed with `python3 tools/add.py`.

## Each cell, final state (clean storage, both widths)

| Cell | Result |
|---|---|
| `tools-by-hand` | Runs: order 17, 1475, 3.11 miles, 3 tool runs |
| `s1-call` | Starter fails ("Fill the ____ gap first"); solution passes: 391, `end`, 15 tokens in |
| `s2-describe` | Starter fails; solution passes: `tool_use`, `LOG` is `[]`. `tools=order_tool` and a one-word description give clear messages |
| `s3-result` | Starter fails; solution passes: 1250. Name instead of id, missing `**`, a whole call as the id: each explained |
| `s4-loop` | Starter fails; solution passes: 227, 305, 373 tokens, 1475. Testing the text, `== "end"` and an inverted condition are each explained by the check |
| `s5-limit` | Starter fails; solution passes and stops after 2 turns; with `max_turns=8` it ends with 1475. `range(8)`, `reply["text"]`, no number, a typed number, `None` and `{turn}` each get their own message |
| `b1-cell` | 6 runs, 73 to 488 tokens, 1,653 in total; with 12: 12 runs, 6,619 |
| `b2-cell` | 5 runs; line B only: the `LLMError` quoted in the text; both lines: 1 run, 1250 |
| `d0-wire` | Runs |
| `d-swap` | `cancel_order` runs, scores 1 and 4; with the line uncommented `get_order` runs, order stays `packed` |
| `d1-cost`, `d2-idempotent`, `d3-budget` | Starters fail; solutions pass (100,775 tokens; one charge; stopped at 532) |

Also checked: the Play box (order 17: 3 calls, 2 tools, 905 tokens in; order 99: the error goes back and the stand-in stops), the flow (12 steps, both questions, at both widths), both experiments' explanations open after predict and run, the Break it part ticks with two experiments, the two cards show the new text, console clean, no sideways scroll at 390 px. `code/0-start/agent-loop-in-40-lines.py` run from a terminal with no key: "All checks passed."

## Exam

Still matches. Changed in the rubric: 4 (Experiment 2), 9 (evidence is now the swapped-descriptions cell in Go deeper), 10 (caching wording), 12 (Vercel caveat, "success on 5 of 5"). The questions are unchanged. Question 9 can still be answered from the core (step 2, In real models) and from Go deeper.

## Left open

- The real-key path is untested. With a real model the two experiments and `d-swap` will behave differently from the stand-in; the text says so.
- The cost box says "about 55 model calls" and "about 17,000 tokens in and 900 out". I re-added the counts from the cells' output (56 calls, about 16,800 in). The claims sheet's own figures (57 calls) were not edited.
- Module 0's rail still shows parts of this lesson as done from earlier agents' runs in the shared browser profile. That is local state, not a bug.
- `tools/index.py` was not run and nothing was committed.
