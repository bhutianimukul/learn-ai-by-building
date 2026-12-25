# Build report: "Tokens and cost"

Stage 2, 25 December 2026. Built: `widgets/tokens-and-cost.js` (`<cost-play>`, flow `bill`). Tested in the preview browser at 1280 and 390 px, with no API key.

**Result: no number quoted in the prose differs from what the page prints. Nothing blocks Stage 3.**

## How it was tested

- **Real pointer and keyboard input:** at 390 px, loading the tokenizer, typing the JSON line, Use this count, the chat toggle, moving the turn slider with the keys, and the whole flow (step buttons, both questions, Enter, arrow key). At 1280 px, the flow's Play button up to the first question, that question, and selecting receipt lines.
- **Driven by script in the page** (`click()`, `input` events): the arithmetic table below (at 1280 px), all cells at both widths, all predictions and the "why" boxes (at 1280 px).
- After the arithmetic table was read, amounts below $1 were changed from 4 to 6 significant digits, so that per-day figures follow from the per-request figure on screen. The defaults were read again afterwards; the other rows were not. None of the expected values has more than 6 digits.
- **Not tested:** the real-key path of `m1-usage`, screen readers, browsers other than the preview browser. `code/0-start/tokens-and-cost.py` was not run in this stage.

## Counter against the spec

| Text | Characters | Words | Real count | characters ÷ 4 | words × 4/3 |
|---|---|---|---|---|---|
| English | 133 | 29 | 32 | 34, 6% too high | 39, 22% too high |
| Hindi | 146 | 32 | 48 | 37, 23% too low | 43, 10% too low |
| Code | 150 | 19 | 45 | 38, 16% too low | 26, 42% too low |
| JSON line of Break it 1 | 84 | 9 | 35 | 21, 40% too low | 12, 66% too low |
| `hello` / `strawberry` | 5 / 10 | 1 / 1 | 1 / 3 | 2 / 3 | 2 / 2 |

All match. The 35 JSON pieces match the list in the spec, including `A`, `-`, `102`, `93`. No tokenizer file was requested before the click. A forced load failure shows a plain message, and pressing the button again works.

## Calculator against the spec

| Setting | Page shows |
|---|---|
| Defaults | $0.0050 (₹0.46); day $50 (₹4,641.50); month $1,500 (₹1,39,245); output 60% |
| Batch | $0.0025, $25, $750 |
| Cached input 80% | $0.00348 (200 × $2, 800 × $0.10, 300 × $10); $34.80; $1,044 |
| Reasoning 2,000 | $0.0250, $250, $7,500 |
| Cached, reasoning and batch | $0.01174 |
| Turn 5 | 6,200 input tokens, $0.0154; history 4 × (1,000 + 300) = 5,200 |
| 100 in, 200 out, turn 5 | 1,300 input tokens, $0.0046; all 5 turns $0.0170 |
| 100 in, 200 out, turn 10 | 2,800 input tokens, $0.0076; all 10 turns $0.0490 |
| Opus 5.6, 2,000 in, 500 out, reasoning 3,000 | $0.0780, reasoning 77% |
| Haiku 5.5, 1,000 in, 300 out | $0.00025 |
| Haiku 5.5, 150,000 in, 300 out | $0.07575, and the page says the long price applies |
| English preset, Use this count | 32 input tokens, $0.003064 |

All match. Also checked: GPT-6 Luna at 272,001 tokens shows the long-context warning; an empty exchange rate shows dollars only; empty and negative fields become 0. `PRICING` equals the lesson's "Prices today" table on all ten rows, including the batch column and the 5-to-1 ratio.

## Flow `bill`

Seven steps, because the player attaches a question to the step it opens. The spec's nine points are all there.

- **Defaults:** $0.0020; question 1 "Output"; $0.0030; $0.0050 and ₹0.46; question 2 6,200; $0.0124 + $0.0030 = $0.0154; "3.1 times turn 1".
- **100 in, 200 out:** question 1 "Output" ($0.0020 against $0.0002), question 2 1,300, ratio 2.1.
- **Other answers to question 1:** "Input" at 10,000 in and 200 out. "The same" at 1,000 in and 200 out. The spec's own two cases (300 out) were not entered.
- **Also checked:** 20 turns, 2 turns, zero tokens, all toggles on. A wrong answer shows "Not quite" and the working. No answer appears in the previous step's data. With reduced motion there is no movement.
- **Fixed during testing:** receipt lines could be selected only on their letters; bar labels would have collided in chats longer than five turns; "24.7K" sat beside "25,700".

## Cells, at both widths

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-estimate` | fails, "Fill the ____ gap first", line 12 | passes: +6%, -23%, -16% |
| `s2-cost` | same, line 12 | passes: `$0.0050` |
| `s3-chat` | same, line 5 | passes: turn 10 sends 2800; `ten turns: $0.0490` |
| `s4-month` | same, line 5 | passes: 1,500.00 / 139,245; 1,875.00 / 174,056; 60%, True |
| `s5-success` | same, line 3 | passes: A $0.01125, B $0.01000 |
| `m1-usage` | same, line 5 | passes: stand-in, 15 in, 4 out, `$0.00000350` |
| `d1-full` | same, line 5 | passes: $0.00500, $0.00348, $0.02500, $0.00250 |
| `d2-breakeven` | same, line 4 | passes: 1, 2, 2 |
| `b2-cell` (no check) | runs: $0.018, $0.028, $0.078, $0.218; 0%, 36%, 77%, 92% | none |
| `b4-cell` (no check) | runs: $0.010 and $0.030 (3 requests) | none |

At 390 px the pass or fail result of every run was read, not every printed line. The eight predictions accept their right answers, and all four "why" boxes open.

## Prose against the page

**Mismatches: 0.** The numbers no cell prints were recomputed by hand and agree: the rupee table (5,980 and 6,970 input tokens, $0.01946 and $0.02519, ₹1,80,647 and ₹2,33,839), 59,000 tokens for 20 turns, the cache sums, and the two-model sums.

Three small points for the walk-through, none of them a wrong number:

1. **Play, item 2** asks the reader to set output tokens to 300 and requests per day to 10,000. Those are the starting values, as the spec asks, so the reader finds them already set.
2. **Rupee grouping.** Step 4 prints `Rs 139,245`; the prose and the widget write ₹1,39,245. The author noted this too.
3. **Break it 1** says "Where the rule is badly wrong, it is too low". That holds for the four texts in the lesson. A reader who types `hello` sees "100% too high" (2 against 1), because the estimate rounds up.

## Choices the spec left open

- `el.value` has one extra field, `inputFrom` (`typed`, `estimate` or `o200k_base`), so the flow can say where the count came from. Editing the text or the field resets it to `typed`.
- With the chat toggle on, the flow starts at turn 1 and ends at turn N. With N = 1 it uses turn 5, because turn 1 has no history to show.
- The flow draws the last four earlier turns as boxes and groups older ones into one box.
- In the flow, cached input and batch appear as deductions from the list price. In the calculator, cached input is its own line at the cache price.
- Whole-dollar amounts drop ".00" ($50, $1,500), as in the spec's table.

## Shared code

No bugs found. The tokenizer loader is copied from `widgets/tokenization.js`, as the spec asks, so a change to one must be made in both.

## Monthly refresh

Replace `PRICING` at the top of the widget. Its `checked` date and source links are what the page shows. Two sentences outside it state vendor facts: the note on cache writes ("1.25 times the input price at Anthropic and OpenAI") and the label naming the models that use `o200k_base`.
