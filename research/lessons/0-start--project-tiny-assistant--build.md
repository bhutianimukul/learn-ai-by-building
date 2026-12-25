# Build findings: "Project: a tiny assistant" (`0-start/project-tiny-assistant`)

Stage 2, 25 December 2026. Tested in the built-in browser at 1280 and 390 px. Most interaction was scripted in the page (real clicks and input events on the real controls); at 1280 px one preset, the message box and Enter were also used with the pointer and keyboard. No real key was used, and no request went to a vendor.

Built: `widgets/project-tiny-assistant.js`, with `<tiny-assistant-play>` and the flow `assistant-turn`. No other file was changed.

## Must fix in the lesson

### 1. A correct step 4 fails its check with a real key

The last line of the step 4 check needs at least 14 messages in `later.messages`. The demo's limit is $0.0003, which fits the stand-in. A real Claude Haiku 5.5 request with tools carries 286 more tokens in (the lesson's own figure). I ran the supplied solution with 286 added to every tool request and nothing else:

- the limit is reached inside turn 3, after 5 calls ($0.000322)
- turn 4 and all three later messages get `[stopped: the spending limit is reached]`
- the loaded chat has 11 messages, and the check says "Keep the demonstration lines as they were given", which the reader did

Private thinking, billed as output, would bring the limit closer still. This is a simulation: no real model was called.

Smallest fix, in the check:

```python
assert len(_live_later.messages) >= len(_live_bot.messages) > 0 and _live_later.ledger.usd >= _live_bot.ledger.usd > 0, "..."
```

The message should then say "the saved turns", not "the four saved turns plus the new ones". The paragraph "Read the run" describes the stand-in's run, so it should say so.

The step 1 check has the same kind of risk: `len(_live_messages) == 10` assumes the model uses both tools, one after the other. A real model may work out 1250 × 1.18 itself, which leaves 8 messages. Suggested: `len(_live_messages) >= 6`. Not simulated.

### 2. "Use my own tiny_assistant" makes 21 hidden model calls per run

What happens today, measured by counting calls to `chat`:

- When step 4 passes, `py-cell` stores the whole prelude plus the cell as the reader's own `tiny_assistant`: `llm.py`, `agent_tools`, `agent_loop`, and steps 1 to 4 with their demo lines.
- The tick box "Use my own tiny_assistant" appears on six later cells after the page is reloaded. It is off by default.
- With it on, every run of any of the six first replays the demos of steps 1 to 4, silently. The note says only "your own tiny_assistant".

| Cell | Calls, supplied version | Calls, own version |
|---|---|---|
| `b1-cell` | 7 | 28 |
| `b2-cell` | 6 | 27 |
| `d0-naive` | 5, then the expected error | not counted (the cell ends in its error); 26 by the same sum |
| `d1-estimate` | 1 | 22 |
| `e1-pinned` | 0 | 21 |
| `e2-approve` | 0 | 21 |

- The 21 calls are 5,307 tokens in and 247 out by the stand-in's estimate: about $0.00065 a run. Adding 286 tokens to the 17 calls that send tools gives about $0.0011, before thinking.
- With a key, all of them go to the provider: the worker sets the keys before the first setup segment (read in `js/py/worker.js`, not tried with a key). The two extension cells call no model themselves, so the reader has no reason to expect any cost.
- **It also breaks Experiment 1.** The replayed demos leave five entries in `LOG`, so the cell prints `check_stock ran 11 times`. The prose says six.

**Smallest fix: remove `saves="tiny_assistant"` from `c4-assistant`.** One attribute, no shared code. Tried in the page by removing the attribute and the stored copy: step 4 passes, nothing is stored, no tick box is offered, and all six cells print what the prose says. Go deeper already calls the supplied version "the same as yours from steps 2 to 4", so nothing in the text needs to change.

Guarding the demo lines inside the cells does not work without other changes: a cell cannot tell a replay from a run (`__name__` is `"__main__"` in both), and step 2 and `d0-naive` use the `messages` list that step 1's demo makes.

**The same thing happens on a smaller scale through `needs`.** Each run of step 2 replays step 1 (5 of its 8 calls), and each run of step 4 replays steps 1 to 3 (12 of its 21 calls). An attempt that fails pays for the replay too. A shared fix, for the orchestrator to decide: in `run()` in `js/py/worker.js`, fill `KEYS` only when the phase is `code` or `check`, so that replayed cells use the stand-in and only the reader's own run spends money. Not tried. It would mix stand-in messages into a real chat in step 2.

## Mismatches between the prose and the output

1. **Step 3**, "a short call on the cheapest models costs a few thousandths of a cent". The four calls cost $0.000005, $0.000008, $0.000012 and $0.000016: 0.0005 to 0.0016 of a cent. Say "about a thousandth of a cent".
2. **Experiment 2, second run.** The last line now prints `in what would be sent next: True`, because the newest answer contains "Ada". The prose explains only the `False` of the first run. Add half a sentence, or print the check only for user messages.
3. **Play, item 2**, "read the budget bar: the first turn is marked **not sent**". The mark is on the rows of the list. The line under the bar says "1 old turn not sent."

Every other quoted number matches: step 1 (2, 8, 10 messages), step 2 (141 and 298 tokens; 0, 1 and 3 turns dropped; 11, 9 and 1 messages), step 3 (four calls, the fifth not made), step 4 (all amounts, 14 messages loaded), Experiment 1 (6 tries; second run 4 calls and $0.000110), Experiment 2's first run, 157 and 157, both extensions, and the roles and `LLMError` of `d0-naive`. The $0.000069 after three calls in Experiment 1 is not printed by the cell and was not checked.

**The cost box.** "This whole lesson costs about $0.002" and "about 70 model calls" hold for running every cell once with its solution, and each experiment twice: 67 calls, counted again here. They leave out repeated runs and the Play box (11 calls and about $0.0004 for the four things to try). Suggested: "Running every cell once".

## `fit` counts a real model's messages at least twice

Found by reading `llm.py`, then checked with a made-up message. A real model's message also carries `original`, the provider's own blocks. `count` measures the JSON of the whole message, `original` included. A tool request that counts as 35 tokens becomes 74 with a plain copy of its content as `original`; encrypted thinking would add more. So with a key the budget drops turns much earlier than it needs to. This affects step 2, `code/_lib/tiny_assistant.py` and `assistant.py`. Nothing breaks.

Suggested fix in the supplied files: leave `original` out of what `fit` counts, for example `count([{k: v for k, v in m.items() if k != "original"} for m in messages[start:]])`. In the lesson, one sentence in "An estimate is not the bill" may be enough.

## `<tiny-assistant-play>`

Each send runs the supplied `Assistant` in the page's Python: it writes the state to a file, `load`, `send`, `save`. The harness only records what `fit`, `chat`, `run_tool`, `Ledger.over` and `Ledger.add` did.

All eight messages of the spec's table were sent at 1280 px, and the first seven again at 390 px. Calls, old turns not sent, turn cost, chat total and record size match in every row, and so do all the per-call estimates and token counts for messages 1 to 4.

Also checked at 1280 px:

- presets fill the box and send nothing; an empty message is refused; quotes, a backslash, `é`, an emoji and HTML tags come back as typed
- budget 10 or empty, and limit 9, are refused with the allowed range
- limit 0: no call, nothing appended
- budget 150: the bar overflows in the error colour and says the newest turn is sent anyway
- limit $0.00005: the turn stops after 2 calls, and the list ends with a tool result
- Save, New chat, Load: 8 messages and $0.000132 come back, and the chat goes on and still knows the name
- a failure on the second call (injected): the list is unchanged, and the first call stays on the bill
- a reply labelled as Claude (injected): the line about the stand-in disappears, and `original` stays in the saved file

The stand-in is named in the model line ("rules, not a neural network") and under the bill. No sideways scrolling at 390 px.

**Not tested:** a real reply or a real key, and a key being added while the box is open.

**Where it differs from the spec, and why**

- The spending limit accepts $0 to $0.05. The spec gave no maximum; this one protects a reader with a key.
- After Load, the status lines of old turns are gone, because the file does not hold them.
- After a failed send, the calls that were answered stay on the bill, because they would have been charged.
- A refused turn does not show "old turns not sent: 0", because nothing was sent.
- The list opens at the cut, so that the last row marked "not sent" is visible.

## Flow `assistant-turn`

- Before a send: "Send a message in the box above first.", in the quiet style.
- Message 2 of the table: 21 steps. All the numbers in the spec match: 3, 5 and 7 messages; 212, 290 and 358 of 420; 212/13, 290/16 and 357/12; $0.000028, $0.000037 and $0.000042; $0.000025 before and $0.000132 after.
- `hello`: the second question becomes "Which numbers set the price of this call?".
- Refused at the limit: 2 steps. Stopped in the middle of a turn: the last steps are the ledger's "Stop" and the end.
- Both questions accept the right answer. Wrong answers were not tried.
- No text overlaps or leaves the drawing in any of the 14 steps of a one-tool turn, at either width. The request opens on a click.
- The strip shows the newest 24 messages and says so when there are more. That case was not reached in a test.

## Cells

| Cell | Starter, both widths | Solution, both widths |
|---|---|---|
| `c1-turn`, `c2-budget`, `c3-ledger`, `c4-assistant`, `e1-pinned`, `e2-approve` | Fails: "Fill the ____ gap first", with the line number | Passes |
| `b1-cell`, `b2-cell` | Run cleanly; second runs checked at 1280 px | no check |
| `d0-naive` | Raises the `LLMError` the prose quotes | no check |
| `d1-estimate` | Runs cleanly | no check |

Wrong answers were not tried here; the author's 57 were not repeated. `test_assistant.py` was partly read and not run. The full script `code/0-start/project-tiny-assistant.py` was not run.

## Clean-up

The browser profile is shared. Everything this lesson had stored in it (cell code, passes, progress, the saved `tiny_assistant`) was removed, and so was the "last lesson opened" entry, whose earlier value is not known.
