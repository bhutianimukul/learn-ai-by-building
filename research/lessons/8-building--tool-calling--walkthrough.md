# Walk-through: 8-building/tool-calling

Stage 3, 2026-12-25. Done in the preview browser at 1280 and 390 px, as a senior engineer who knows no machine learning and skipped every earlier lesson. Files changed: the lesson, `widgets/tool-calling.js` (two captions and a comment), the exam rubric, `code/8-building/tool-calling.py` (step 3), one docstring in `code/_lib/tool_calls.py`, the shared card `content/catchups/tool-calling-basics.md` (two phrases), and through `tools/add.py` the two case cards and three resource entries. The summary note needed no change. No shared code in `js/` or `css/` was changed. No model was loaded. Nothing was committed.

## Core reading time

**About 19.5 minutes (19 to 20.5).** Before: about 21.5 by the same count (1,650 words and about 14 minutes of doing).

| Part | Words | Doing |
|---|---|---|
| Opening and "What runs on this page" | 215 | nothing |
| Predict | 147 | one answer, 0.5 min |
| Play | 123 | three tasks in the box, 1.5 min; the flow, 8 steps with two questions, 1.5 min |
| The idea | 337 | one question, 0.5 min |
| Code along | 460 | four cells: 2, 1.5, 1.5 and 1.5 min |
| Break it | 397 | two predictions and two runs, 1.5 min |

That is 1,679 words by a script that also counts table cells, answer choices and the reveal texts (7.3 minutes at 230 words a minute), and about 12 minutes of doing. Not counted: hints, the four catch-up cards, the code in the Predict block.

How it got there:

1. **Step 3 has two small gaps, not two whole dictionaries.** A given helper, `failed(call, text)`, holds the shape of an error result. The reader writes the test that stops a bad request (`if found:`) and the text a failed tool sends back. About a minute less, and the six raw errors of the old cell cannot happen.
2. The paragraph on strict mode left Step 2. Go deeper has it, with the two additions from the claim check.
3. Both "why" texts in Break it are shorter. The payment comparison moved to "The right idempotency key".

It is at the limit, not under it with room. The words went up by about 30 because the opening now says what a tool is and names the Responses API. If more margin is wanted, the next cut is Experiment 2 (about 200 words and a run): the same point is made in `0-start/agent-loop-in-40-lines`, and Go deeper already has the section on keys. That would bring the core to about 18. Recall 3, exam question 6 and the summary note use it, so I left it.

## The must-do items

| Item | What was done | Seen in the browser |
|---|---|---|
| `s3-run` fails code that runs before validating | The check sends `{"to": "bob@email.com", "body": 5}`: the schema refuses it and `send_email` itself would send it. It asserts that `OUTBOX` and `LOG` stay empty, first of all. | Function called before `problems`; `if not found:`; `if found == []:`; `if False:`. All fail with the message below. |
| The message says what could have happened | "An email went out: [{'to': 'bob@email.com', 'body': 5}]. The schema says body is a string, and this request had body 5. send_email ran before the arguments were checked, or the test let the request through. With a real mail server, Bob would now have an email nobody validated, and no error result can take it back. Ask problems() before FUNCTIONS[name] is called, and return when it found anything: if found:" | yes |
| `s3-run` fails content that is not text | `_shape` asserts `isinstance(content, str)` on all three kinds of result. | `error` (an exception), `found` (a list), `None`, and a list as the content for bad arguments: each fails with "the content is a LookupError / list / NoneType … Content travels to the model as JSON text, so it must be a string." |
| Helpful messages for the likely mistakes | `if True:` and `if problems:` give "A request whose arguments fit was not run … true only when the list `found` holds a problem". `"Error"` gives "Pass the tool's own message on". `str(error)` and `len(found) > 0` pass. | yes |
| Still raw | `error.message`: `AttributeError on line 15`. The second hint names that error and says why. The cell stops before the check runs, so the check cannot speak. | yes |
| The demo shows the order too | The third test request is now `body: 5`, not a missing body. The old one could not reach the function in any case, because Python refuses a call with a missing argument. Output: `error Error: 'body' must be a string, got 5`, `emails sent: 0`. The text after the cell says that `send_email` would have sent the 5. The script's step 3 uses the same request and asserts that only the two weather calls reached a function. | yes |
| `d1-lint` rejects `< 2` | New assert on `send_email`'s own two-sentence description: "…With < 2, a two-sentence description slips through." | yes |
| `d1-lint`, `len(text) < 3` | New first assert: "Count the list, not the characters of the text". | yes |
| Both mismatches | See the claim check table, S1, and the cost line: "under $0.004 (our arithmetic: 6 × (600 × $0.10 + 1,024 × $0.50) ÷ 1,000,000 = $0.0034)". | read on the page |
| Both unlabelled requests | Step 2: "`{"location": "Atlantis"}`, an example of ours, fits." The card: "A made-up example:" before `get_order`, and "Only then can the model use what the function returned" (no total was mentioned). `0-start/project-tiny-assistant` uses the card; nothing it relies on changed. | yes |
| The weak labels | Both experiments and `d4-together` now say "of OpenAI's example". The `d2-gate` check says "a second send_email request of ours, to eve@example.com". "What runs on this page" says a few test requests are ours. | yes |
| Hand note redrawn | The curved arrow is gone. A bracket spans steps 1 to 4 and the three soft lines stand to its right. Bounding boxes: bracket x 128 to 142, step texts end at x 97, note text starts at x 156. Nothing overlaps. | screenshot at 1280 |
| Empty area beside it | The figure now comes first in The idea and sits beside the catch-up card. The table follows its paragraph directly. | yes |

## Claim check: every Must fix and Should fix

All applied. Two with a note.

| Item | What was done |
|---|---|
| M1 | Suggested wording in "A gate for tools that change things". |
| M2 | Suggested wording in the Block card's `surprise`. Exam rubric 11(b) now gives the permission rule as the reason to split, says the card does not claim the rule shaped the Linear server, and marks an invented history as wrong. I also removed literal backticks from the card's `built`: the card shows plain text. |
| M3, S5 | Suggested wording. The heading says "most of the newest Claude models". The tag is the box's default, documented. Go deeper says "Anthropic's newest Fable, Mythos, Opus and Sonnet models refuse this". Exam rubric 8(a) follows. |
| M4 | The corrected entry is at the end of this file. Not added. |
| S1 | Table: "Anthropic's API rejects your next request". Bug table: "Anthropic's API answers 400". Interview answer: "Both vendors' docs ask for it, and Anthropic documents the error you get otherwise". Exam rubric 2(c): the rejection is Anthropic's, and an answer that says both reject is partly right. The flow's reveal already had the right sentence. |
| S2 | Added to the strict paragraph in Go deeper. Interview answer: "Anthropic documents rare cases". |
| S3 | Added in Go deeper and in the Right now table row. |
| S4 | In "What runs on this page", as suggested. |
| S6 | Both suggested wordings in the Anthropic card. Exam rubric 11(a) follows. |
| S7 | "The client is a model, and before its first request all it knows about your tool is what you wrote: the name, the description, the schema and anything in the system prompt." |
| S8 | "Payment APIs often accept such a key" (now in one sentence with the comparison). The queue sentence as suggested. |
| S9, S10 | Suggested wordings. S10 also in the comment of the widget and the docstring of `broken_rules`. |
| S11, S12 | The resource `anthropic-writing-tools-for-agents` has the neutral blurb and the current title. **This entry is shared**: `0-start/agent-loop-in-40-lines` lists it, and its old blurb ("What to do after Experiment 2") was written for that lesson. The new one fits both. This lesson was added to the `lessons` list of that entry, `anthropic-handle-tool-calls` and `openai-function-calling-guide`. The front matter has the current title. |
| S13 | Applied with care, and worth a second look. The row now says "The API reference lists no error field for this item, so the text has to say it", without the inferred tag, and the reference is in the box's sources and the front matter. The check read that page only through a fetch extract of its first part. If the orchestrator wants the stricter reading, put the inferred tag back. |

The builder found three quotations that are on Anthropic's pages and not in the claims sheet ("Strict tool use guarantees…", "return `is_error: true` for any call you didn't run", "Use the tools to investigate before responding."). I do not own the sheet, so they are still missing there. The claim check's "all other quotations" covers them.

## Other things found as the reader, and fixed

- **"Tool" was never said in plain words before Predict.** The first sentence now does it.
- **"Schema" appeared in the duty table before the card that explains it.** The row adds "the names and types you declared".
- **The question in The idea repeated the flow's second question** ("How many results go back?", answer 3, a minute after the flow asked the same). It now asks how many of the three are marked as errors (2), which makes the reader think about the refused request.
- **Two steps of the flow had the same caption**, "get_weather: arguments fit, the function ran." They now start "Request 1, get_weather" and "Request 2, get_weather". Seen at both widths.
- **Step 2 of the flow said "The reply is a request" for three requests.** Now "The reply holds 3 requests. It is text." This edit was made after the last OpenAI run, so only the one-request wording ("The reply is a request", Anthropic) was seen on screen.
- **The box's two switches (finished first, match by) are never mentioned in Play.** Experiment 1's explanation now points back to them.
- **Oslo in the live cell**: "The error names no value to try" was not what the output shows. It lists the known places. Now: "has no "did you mean", so the stand-in's rule does not fire".
- **`s2-validate`, second gap left `False`**: the message now says what the gap must test.
- **`d2-gate`, `gate(call) or run_call(call)`** gave the message about a second request. New assert: "The request call_99999def was approved and still was not sent. handle must pass its `approved` on to the gate".
- **Raw errors on less likely answers** are now named in a hint, with the cause: `s1-parse` (KeyError, ValueError), `s2-validate` (KeyError: 'location'), `s4-answer` (KeyError on a vendor's field name), `d1-lint` (TypeError on `sentences < 3`), `d2-gate` (unhashable dict; NoneType not subscriptable), `d3-choice` (str does not support item assignment).
- **Solutions that scrolled sideways at 1280**: `s3-run` was 432 px too wide and is now 0 to 44. `d2-gate`'s long comment is on its own line; the cell still scrolls 86 px because of the given `content` line.

## Checked, as asked

- **The flow's Play stops at an unanswered question.** Pressed Play and logged once a second: it reached step 3, showed the question and stopped (`playing: false`) for as long as I waited. After a wrong answer typed with real keys and Enter, it showed "You said "3". Not quite. None…", went on by itself and stopped again at the second question.
- **Keyboard only.** The answer field takes focus, Enter submits, focus returns to the player, and the left arrow steps back and pauses. The box is made of native buttons, selects and text areas. Not tried: Tab order through the whole page, and a screen reader.
- **Recall.** Three answers typed, two marked missed and one had. "You missed it · back tomorrow", two entries due the next day in the store, and the part ticked.
- **Case cards.** The first asks before it shows: the button stays disabled until something is typed. Both show the corrected text and link to their sources.
- **Links.** The lesson has 14 outside links and 3 inside ones (the catch-up cards' lessons). They were listed and compared with the front matter. I did not open them again: the claim check opened every one today.
- **The full script, once**: `python3 code/8-building/tool-calling.py` ends with "All checks passed." Its output matches the lesson: 188, 47, 155, 474, $47.40, Paris 3 model calls, Oslo 2, the email 2 with 0 sent.

## Cells

At 1280, code put in by script. One real Run at 390 (`s3-run`, with `len(found) > 0` and `"Error: " + str(error)`: passed).

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-parse` | "Fill the ____ gap first", line 5 | passes | `item["id"]`, arguments left as a string: own messages. `block["args"]`: raw KeyError, named in hint 2 |
| `s2-validate` | same, line 6 | passes | second gap `False`, first test inverted, `not args.get(name)`: own messages. `args[name] is None`: raw KeyError, named in hint 1 |
| `s3-run` | same, line 10 | passes | 13, listed above: 10 own messages, 2 pass rightly, 1 raw and named in a hint |
| `s4-answer` | same, line 4 | passes | a list returned, role assistant: own messages. `r["tool_use_id"]`: raw KeyError, named in hint 1 |
| `d1-lint` | same, line 5 | passes | `< 2`, `len(text) < 3`, `<= 3`, `"description" not in spec`: own messages. `spec["description"]`: raw KeyError, named in hint 2 |
| `d2-gate` | same, line 3 | passes | no gate, `gate(call)` without `approved`: own messages. The gate alone: raw TypeError, named in hint 2 |
| `d3-choice` | same, line 7 | passes | words swapped, Anthropic's switch at top level: own messages |
| `b1-cell`, `b2-cell`, `d4-together`, `d5-cost` | run cleanly, output as quoted | | |
| `m1-live` | Paris 3 calls, Oslo 2, the email 2 with 0 sent, without a key | | |

Predict, the question in The idea and both experiments were answered wrong and right. Both "why" texts opened, and the five core parts were ticked.

## Layout

- 1280: no sideways scroll of the page. The hand note sits beside the catch-up card.
- 390: no sideways scroll of the page (375 wide in a 390 window). No text leaves a hand note or the summary note. The flow's eight steps keep their text inside the drawing. The hand note comes first under the heading, before the card.
- Left as they are: code cells scroll sideways on a phone; the JSON in Predict scrolls 83 px at 390 because of the `arguments` line, which is the vendor's and was not reflowed; the one-line JSON in the catch-up card scrolls a little at 1280; the `stop-reason` card's table breaks two words in the middle (shared CSS or card, as the builder said).

## Still open or untested

- `m1-live` and the script's `--real` with a real key. We had none.
- Whether either API rejects a missing result, or accepts results in another order: no real call was made.
- The exam was not taken again. Its questions did not change. Rubrics 2, 8 and 11 did.
- S13, as said above.
- The block card's `problem` ends "A tool that sometimes reads and sometimes writes is hard to give one of those to." That sentence is ours, not the post's. The claim check did not flag it, and it is a fair reading of the rule, so it stays. Say if it should be marked.
- Reduced motion, print, a screen reader, a real phone, another browser.
- CI: no test was run here. The starters still hold `____`, each checked cell's solution passed in the browser, and the script passed in a terminal.

## State left in the browser

All of this lesson's stored keys, its entries in `la:progress` and `la:recall`, `la:last` and the case card's stored answer were removed. The tab was closed.

## What's new entry, corrected (for the orchestrator to add)

The date is that of the first change, from Anthropic's release notes as the claim check read them. The text says when the docs were read.

```json
{
  "date": "2026-09-01",
  "title": "Forcing a tool call is refused on most of the newest Claude models",
  "what": "Since September 2026, starting with Claude Fable 5.1, Anthropic's newer Fable, Mythos, Opus and Sonnet models return a 400 error for tool_choice of type any or tool: Fable 5.1 and 5.2, Mythos 5.1 and 5.2, Opus 5.5 and 5.6, Sonnet 5.5 and 5.6. Anthropic's docs, read on 25 December 2026, say other models accept it, though not together with manual extended thinking, which also returns an error. The documented alternative is to leave tool_choice on auto, ask for the tool in the message, and check the reply for a tool request.",
  "why": "Code that forces a tool to get structured output breaks when the model is upgraded. Use strict tool use or structured outputs for the shape, and check for a tool request in code.",
  "solidity": "Shipped",
  "lessons": ["8-building/tool-calling"],
  "source": {"title": "Anthropic: Define tools, and the release notes", "url": "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools", "date": "opened 2026-12-25"}
}
```
