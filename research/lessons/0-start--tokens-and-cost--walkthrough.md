# Beginner walk-through: "Tokens and cost"

Stage 3, 25 December 2026. Done in the preview browser at 1280 and 390 px, with no API key. The reader: a senior software engineer in India, new to machine learning, who skipped every earlier lesson and wants to own the bill of a real product.

**Result.** Every item from the build report and the claim check is applied. The core now measures 19 to 20 minutes (it measured about 23.5 before). All cells behave. The real-key path of the usage cell is still untested.

## Time for the core

Measured as reading at 220 words a minute plus the time each activity took me.

| Part | Before | After |
|---|---|---|
| Opening and Predict | 1.4 | 1.3 |
| Play (box, four things to try, flow) | 4.9 | 4.5 |
| The idea | 3.6 | 4.0 |
| Code along | 8.8 (5 cells) | 5.9 (3 cells) |
| Break it | 4.8 (4 experiments) | 3.9 (3 experiments) |
| **Total** | **about 23.5** | **about 19.6** |

The author's estimate of 21 was low: moving only step 5 and Break it 3 left about 21.4. So one more cell moved.

Moved to Go deeper:

- **Old step 5, cost per successful task** (prediction and cell `s5-success`), now in "Price per token against price per task".
- **Old Break it 3, same price and a different tokenizer.** It is now a prediction (`b3-p`) with a reveal in the same section. It could not stay a `<break-it>`, because the Break it part ticks only when every `<break-it>` on the page is open.
- **Old step 1, estimate against count** (cell `s1-estimate`), now "Measure the rule of thumb", before "The rupee view". Play and Break it 1 already show the same measurement in the core. It now has one gap, `error_percent`.

Code along is three steps: one request, a ten-turn chat, a month with a margin. Cell ids did not change, so saved work survives. The core has 2,127 words. The longest stretches without something to do are about 150 words; two are near 175, and each of those is a "why" followed by the next experiment's setup.

## What I found as the reader, and what changed

**Used before explained**

- "Token" was not explained until The idea, and "tokenizer" was never explained. Each now has one sentence at first use (opening paragraph, first line of Play).
- "Eval" now has a short meaning where it is used.

**Instructions that did not match the screen**

- Play item 2 asked for values that were already set. It now says what the calculator starts with and asks the reader to type their own traffic.
- Break it 1 told the reader to paste the JSON before guessing, so the box showed 35 before the question. The guess now comes first.
- The static table in Play repeated the table the box draws. It is now one sentence.

**The reader's goal: which part to attack first**

- The lesson explained the dominant line but never made the reader choose. A new prediction, `p-attack`, in The idea: 4,000 tokens of fixed instructions and a 50-token answer on Claude Sonnet 5.6. Input is 94% of the bill, so the answer is to cache the instructions. Every number comes from the price table.
- The opening paragraph states the goal.

**Check messages** (each new message was fired on its mistake in the browser)

| Cell | Mistake | Before | Now |
|---|---|---|---|
| `s2-cost` | Brackets missing, so only output is divided | generic, "You returned 2000.003" | names operator order |
| `s3-chat` | `history + reply_tokens` | generic, "You returned 0.04" | says the user's messages are missing from the history |
| `s4-month` | `base * 1.25` | **passed** | fails, tested with `margin=0.10` |
| `s4-month` | `* 30` in place of `days` | **passed** | fails, tested with `days=7` |
| `s4-month` | share returned as 60 | generic | says it is a percentage |
| `s1-estimate` | `estimated / real * 100` | generic | says it is a share, not an error |

**Build report**

1. Play item 2: fixed, above.
2. Rupee grouping: the month cell and the script now print `Rs 1,39,245` and `Rs 1,74,056`, from a small `rupees()` helper (hidden setup in the cell, visible in the script). It prints "Rs" and not the rupee sign, because some Windows terminals cannot print the sign; the script says so.
3. "Where the rule is badly wrong, it is too low" is now limited to the four texts, with the `hello` case named.

**Claim check, Must fix**

1. Batch bullet: OpenAI's and Google's batch tables list cached input; Anthropic's has no cached column and says in words that the discounts combine.
2. Harder exercise 3: 2,000 tokens in, of which 1,500 are shared instructions, above GPT-6 Luna's 1,024 minimum.
3. Exam question 12 and its rubric: 2,000 tokens in with 1,600 of shared instructions. The rubric no longer says every vendor's table lists batch prices for cached input, and it accepts an answer that caching would not apply on Gemini 4.
4. Google token counting is Documented and free, with the quotation from the billing page. The billing page is in the front matter and in the source line.

**Claim check, Should fix**

1. GPT-6 counts: the lesson and the widget say its tokenizer is not published, so its count may differ. The `token` card says "can be".
2. "Google none for its Gemini 4 models".
3. "5 times" is tied to the models in the table.
4. Gemini 4's 4,096 minimum added, with the caching page as a source.
5. ProjectDiscovery: 84% is the last ten days and 59% the whole period; "both teams judged the result by the bill".
6. Vanta card: "Our reading: a smaller prefix, re-cached once, beat a large one cached well." Through `tools/add.py`.
7. Resource `vanta-cache-miss-post`: "a request made heavy by 280 tool descriptions". Through `tools/add.py`.
8. "It is an easy mistake, and an expensive one."
9. OpenAI's long-context rates are in the widget's `PRICING`. See below.

**Widget**

- Long rates for the four GPT-6 rows. The warning that the table did not hold them is gone; above the threshold the page says the higher prices apply to the whole request.
- Typed by hand: GPT-6.2 Sol, 300,000 input tokens, cached input and batch ticked. The page shows $4 in and $15 out, fresh 60,000 × $4 = $0.24, cached 240,000 × $0.20 = $0.048, output 300 × $15 = $0.0045, total $0.14625 after batch. Correct by hand.
- The flow wrote the output-to-input ratio with one decimal, which would have shown 3.75 as 3.8. It now uses two.

**Other**

- Glossary entry `cost-per-successful-task` pointed at the removed step 5 heading. It now points at `~price-per-token-against-price-per-task` (through `tools/add.py`).

## Tested by real interaction

- **1280 px, typed and clicked:** the wrong answer 100 to the first prediction; Load the real tokenizer; Hindi; Use this count (48 tokens, $0.003096); 1,200 and 150 typed into the token fields; the chat box, the turn slider moved with End (turn 20, 26,850 tokens in); cached input; the model menu; the JSON line typed into the box (35 tokens, 40% too low); the flow stepped with its buttons, a wrong answer to each of its two questions, and the last step (6,200 tokens, $0.0154, "3.1 times turn 1").
- **390 px:** no sideways scroll (page width 390), the calculator and receipt fit, the month cell passes.
- Cells were filled by script and run with their Run button.
- Console: no errors or warnings in any session.

## Cells, final state, from cleared storage

| Cell | Untouched starter | Solution |
|---|---|---|
| `s2-cost` (step 1) | fails, "Fill the ____ gap first" | passes, `$0.0050` |
| `s3-chat` (step 2) | fails, same | passes, turn 10 sends 2800, `$0.0490` |
| `s4-month` (step 3) | fails, same | passes, `Rs 1,39,245`, `Rs 1,74,056`, 60% |
| `b2-cell` | runs: 0%, 36%, 77%, 92% | none |
| `b4-cell` | runs: $0.010 and $0.030, 3 requests | none |
| `m1-usage` | fails, same | passes with the stand-in: 15 in, 4 out, `$0.00000350` |
| `d1-full` | fails, same | passes |
| `d2-breakeven` | fails, same | passes: 1, 2, 2 |
| `s5-success` (Go deeper) | fails, same | passes: $0.01125 and $0.01000 |
| `s1-estimate` (Go deeper) | fails, same | passes: +6%, -23%, -16% |

Parts tick: Play, the flow, Code along (three cells) and Break it (three experiments). `code/0-start/tokens-and-cost.py` runs to the end with local `python3` and no key; every assert holds.

## Exam against the lesson

Read again after the moves. Every rubric item is still taught: questions 7 and 9 are answered from Go deeper, which the learner reads. Question 12 changed as above. Rubric 13 says "on the models in the lesson's table". Rubric 6 gained one sentence about using the estimate as a first guess.

## Not done, and for the orchestrator

- **The real-key path of `m1-usage` is untested.** No key was used or looked for.
- The claims sheet's widget spec still describes the old behaviour for GPT long prompts (a warning only). The widget now uses the rates from the check file.
- "Tokens and cost" shows as "not written yet" in the side menu until `tools/index.py` runs. It was not run. Nothing is committed.
- `moving: true` and `review_after: 2027-01-24` were already set.
- Files changed: the lesson, the widget, the script, the exam, `content/catchups/token.md`, and one entry each in `content/glossary.json`, `content/wild.json` and `content/resources.json`. The summary note and `token-pricing.md` did not need changes.
