# Claims sheet: 8-building/is-this-worth-building

Stage 1, written 2026-12-25. Every source below was opened in the preview browser on that day.

The lesson's three product ideas (Reply drafts, Refund bot, Contract checker) and every number in them are **invented**. They live in `code/_lib/worth.py`. Every figure the prose quotes about them was produced by running `code/8-building/is-this-worth-building.py` or the cells (see "Numbers and outputs quoted in the prose"). No model was called for anything in this lesson.

## Claims, with their support

### A. The book named in the plan

| Claim in the lesson | Support | Source |
|---|---|---|
| Front matter cites chapters 1 and 4 of Chip Huyen, *AI Engineering* (2025) | The table of contents lists, under chapter 1, "Planning AI Applications" with "Use Case Evaluation", "Setting Expectations", "Milestone Planning", "Maintenance"; under chapter 4, "Model Selection" with "Model Build Versus Buy" | https://github.com/chiphuyen/aie-book/blob/main/ToC.md (read as raw file), opened 2026-12-25 |

Only the table of contents was opened. The book is paid and was not read. **The lesson attributes nothing to the book**: no quotation, no framework, no number. The calculator, its formulas and the scoring guide are this lesson's own.

### B. Anthropic documentation (In real models)

| Claim | Quote | Source |
|---|---|---|
| Anthropic's docs start from success criteria | "Building a successful LLM-based application starts with clearly defining your success criteria and then designing evaluations to measure performance against them." (the lesson quotes up to "success criteria") | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests (read as `.md`), opened 2026-12-25 |
| Criteria should be specific, measurable, achievable, relevant | Bullets "**Specific:**", "**Measurable:**", "**Achievable:**", "**Relevant:**" under "Good success criteria are:" | same |
| "Safe outputs" is the bad example, beside one with a rate and a number of trials | Table: Bad "Safe outputs"; Good "Less than 0.1% of outputs out of 10,000 trials flagged for toxicity by the content filter." | same |

### C. RAND report (In real models, "On failure rates you will see quoted")

Source: https://www.rand.org/pubs/research_reports/RRA2680-1.html. Title: "The Root Causes of Failure for Artificial Intelligence Projects and How They Can Succeed: Avoiding the Anti-Patterns of AI". Authors on the page: James Ryseff, Brandon F. De Bruhl, Sydne J. Newberry. "Published Aug 13, 2024". Only the summary page was read, not the PDF.

| Claim | Quote from the page |
|---|---|
| The 80% is not RAND's measurement | "By some estimates, more than 80 percent of AI projects fail—twice the rate of failure for information technology projects that do not involve AI.c" Footnote c: `Kahn, "Want Your Company's AI Project to Succeed?"` |
| Method | "we interviewed 65 experienced data scientists and engineers. Participants had at least five years of experience building AI/ML models in industry or academia." |
| First cause | "First, industry stakeholders often misunderstand—or miscommunicate—what problem needs to be solved using AI." |
| Scope limit | "Projects that simply used pretrained LLMs (sometimes known as prompt engineering) were not included in the scope of this work." |

The lesson says "a footnote to another author's article". The footnote gives an author surname and a title only; the publication was not opened or named.

### D. In the wild

**Zillow** (`zillow-offers-wind-down`). Source: Zillow Group press release, "Zillow Group Reports Third-Quarter 2021 Financial Results & Shares Plan to Wind Down Zillow Offers Operations", dated "November 2, 2021", https://investors.zillowgroup.com/news-and-events/news/news-details/2021/Zillow-Group-Reports-Third-Quarter-2021-Financial-Results--Shares-Plan-to-Wind-Down-Zillow-Offers-Operations/default.aspx. (The older `/investors/news-and-events/...` path redirects to the news list; the URL above opens the release.)

- "its plan to wind down Zillow Offers, the company's iBuying service in which Zillow acts as the primary purchaser and seller of homes."
- "We've determined the unpredictability in forecasting home prices far exceeds what we anticipated and continuing to scale Zillow Offers would result in too much earnings and balance-sheet volatility," said the co-founder and CEO. "While we built and learned a tremendous amount operating Zillow Offers, it served only a small portion of our customers."
- "The wind-down is expected to take several quarters and will include a reduction of Zillow's workforce by approximately 25%."
- "Included in the company's third-quarter financial results is a write-down of inventory of approximately $304 million within the Homes segment as a result of purchasing homes in Q3 at higher prices than the company's current estimates of future selling prices. The company further expects an additional $240 million to $265 million of losses to be recognized in Q4 primarily on homes it expects to purchase in Q4."
- Table, in thousands: Zillow Offers revenue, three months ended 30 September: 2021 "$1,172,693", 2020 "$185,904". The card rounds to "about $1.17 billion" and "about $186 million".
- Limits stated in the card and the lesson: a press release; it does not describe how prices were forecast, gives no accuracy figure and no break-even. It was a price-forecasting business, not a language model. "Cost of a wrong answer times volume" is labelled "our reading".

**Honeycomb** (`honeycomb-query-assistant-measured`). Source: "So We Shipped an AI Product. Did it Work?", "By: Phillip Carter", page shows "Updated: October 2, 2023", https://www.honeycomb.io/blog/we-shipped-ai-product. The article body is not in the rendered page text for a script; it was read from the page's HTML.

- "About a month later, we released Query Assistant to all customers as an experimental feature. ... and ultimately took Query Assistant out of experimentation and turned it into a core product offering."
- "that value typically leads to teams upgrading to a paid pricing tier"; "that initial hump can be hard to get over."
- "Query Assistant did very well by some measures, but not all."
- "of active teams who ran manual queries: 82% of Enterprise and Pro Plus teams used the feature; 75% of teams in our Self Serve tier used the feature; 39% of Free tier teams used the feature. That's not bad, but it's not great either." "a lot of people didn't even notice Query Assistant existed"
- "For new teams that used Query Assistant, by week 6, 26.5% still ran manual queries. For new teams that did not use Query Assistant, by week 6, 4.5% still ran manual queries"
- "new users used Query Assistant a lot on their first day, but after a week, that usage dropped to almost nothing."
- "And so we can't really say if Query Assistant helped our business along this line in particular." (about Trigger creation)
- "The two models we use for Query Assistant are GPT-3.5-turbo and text-embedding-ada-002." "On average, our monthly OpenAI bill is… $30." "To summarize, Query Assistant only costs us a few hundred dollars per month."
- Limits stated in the card: correlations between teams that chose the feature and teams that did not; no figure for what the feature earned. "A wrong answer here was cheap" is labelled "our reading".
- The lesson's Go deeper applies the 39% to the invented Reply drafts idea ($1,685 a month, 17.8 months). That is this lesson's arithmetic, not Honeycomb's.

**Air Canada** (`air-canada-chatbot-tribunal`). Source: the tribunal's own site, Moffatt v. Air Canada, 2024 BCCRT 149, "Date Issued: February 14, 2024", https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do. A primary legal source, not a company post; the card says so. (CanLII's copy returned a blank page to the browser.)

- Para 2: "In November 2022, following the death of their grandmother, [the applicant] booked a flight with Air Canada. ... The chatbot suggested [the applicant] could apply for bereavement fares retroactively. [The applicant] later learned from Air Canada employees that Air Canada did not permit retroactive applications."
- Para 14: "While Air Canada did not provide any information about the nature of its chatbot, generally speaking, a chatbot is an automated system..."
- Para 15, the chatbot's words as quoted in the decision: "If you need to travel immediately or have already travelled and would like to submit your ticket for a reduced bereavement rate, kindly do so within 90 days of the date your ticket was issued by completing our Ticket Refund Application form."
- Para 27: "Air Canada argues it cannot be held liable for information provided by one of its agents, servants, or representatives – including a chatbot. ... It should be obvious to Air Canada that it is responsible for all the information on its website. It makes no difference whether the information comes from a static page or a chatbot."
- Para 28: "I find Air Canada did not take reasonable care to ensure its chatbot was accurate."
- Para 44: "I order Air Canada to pay [the applicant] a total of $812.02, broken down as follows: a. $650.88 in damages, b. $36.14 in pre-judgment interest under the Court Order Interest Act, and c. $125 in CRT fees."
- The applicant's name appears only in the case title, which is the public citation. The card and lesson say "a customer". The tribunal member is not named.

### E. Statistics used without an opened source

The "wobble" rule (standard error of a share `√(p(1−p)/n)`, about two standard errors covering 19 cases in 20, and `n = 4p(1−p)/gap²`) is standard textbook statistics. No page was opened for it. The lesson derives it in Go deeper, calls it a rule of thumb, and states its limits. A later stage may want to add a citation.

## Widget and flow spec

Widget file: `widgets/is-this-worth-building.js`. One custom element and one flow. No model, no network. Everything recomputes from the reader's inputs. **Show the words "Invented numbers" in the widget itself**, near the idea names.

### `<worth-calc id="calc">`

Data: the three presets, copied exactly from `IDEAS` in `code/_lib/worth.py` (keys `volume, p_right, value_right, cost_wrong, checked, review_cost, catch_rate, run_cost, build_cost, examples, known`). Formulas, identical to the Python:

```
wrong   = (1 - p_right) * (checked ? 1 - catch_rate : 1)
review  = checked ? review_cost : 0
per     = p_right*value_right - wrong*cost_wrong - review - run_cost
month   = volume * per
payback = month > 0 ? build_cost / month : "never"
loss    = checked ? (1 - catch_rate)*cost_wrong : cost_wrong
fixed   = (checked ? review_cost : 0) + run_cost
breakEven = (loss + fixed) / (value_right + loss)
needed  = ceil(round(4*p*(1-p) / (p - breakEven)^2, 6))     // "more than 1,000,000" when the gap is under 0.001
```

Layout, top to bottom (it must also work stacked at 390 px; the lesson's prose never says left or right):

1. **A table of all three ideas**, always visible, computed from each preset's current values: idea name; **On the slide** (`volume * value_right`); **In the ledger** (`month`); payback; share right; break-even. Each row has a button that selects the idea (`aria-pressed`). Column headings must be exactly "On the slide" and "In the ledger": Play step 1 names them.
2. **The selected idea**: its one-line description (`what`), then one control per assumption, each a labelled number input plus a range slider where sensible. Labels the prose relies on are in bold:
   - Requests a month (`volume`)
   - **Share right** (`p_right`), shown as a percentage, whole-point steps, 50% to 100%
   - Value of a right answer, $ (`value_right`)
   - Cost of a wrong answer, $ (`cost_wrong`)
   - Checkbox **A person checks every answer** (`checked`). When unticked, the next two controls are disabled.
   - Cost of one check, $ (`review_cost`)
   - Share of wrong answers the person stops (`catch_rate`), percentage
   - Running cost per request, $ (`run_cost`)
   - Build cost, $ (`build_cost`)
   - Beside each control, a quiet tag "measured" or "guess" from `known`.
3. **The result**, recomputed on every input:
   - The ledger for one month, four lines with signs: right answers earn, wrong answers that get through cost, checking costs, running costs. Then the month in large type, in the ok colour if positive and the bad colour if negative.
   - Payback: "6.9 months" or "never".
   - A horizontal bar from 50% to 100% with two markers, "assumed" and "break-even", and the text "needs N examples to tell these apart; M exist".
4. A **Reset** button restores all three presets.

`el.value` returns a JSON string of the selected idea's current values plus its key (`{"key":"refunds", ...}`), and the element fires a bubbling `input` event on every change, so `<flow-player input-from="#calc">` can read it. The first interaction ticks Play (the shell does that on the first input or click).

Numbers the widget must show, to verify against the Python:

| State | On the slide | In the ledger | Payback | Break-even |
|---|---|---|---|---|
| Reply drafts, untouched | $9,000 | $4,320 | 6.9 months | 27.6% |
| Refund bot, untouched | $60,000 | −$9,800 | never | 93.1% |
| Contract checker, untouched | $4,800 | $2,560 | 31.2 months (the prose says "31 months") | 47.4% |
| Refund bot, share right dragged to 94% (Play step 2) | $60,000 | +$7,400 | 8.1 months | 93.1% |
| Reply drafts, checkbox unticked (Play step 3) | $9,000 | −$1,020 | never | 73.1% |
| Refund bot, checkbox ticked | $60,000 | −$2,200 | never | 93.6% |

Examples line: Reply drafts "needs 5; 5,000 exist", Refund bot "needs 2,268; 400 exist", Contract checker "needs 4; 0 exist". Refund bot at 94%: needs 3,048.

### Flow `worth-ledger`

`LA.flows.register('worth-ledger', fn)`. `fn(input)` parses the widget's JSON value; with no input it uses the Refund bot preset. One month of the selected idea, drawn as boxes of requests flowing down a column into a ledger. Steps (numbers for the untouched Refund bot, then for the untouched Reply drafts):

| # | Caption | Refund bot | Reply drafts |
|---|---|---|---|
| 1 | The month's requests arrive. | 20,000 | 6,000 |
| 2 | **Ask** (number): "N% are right. How many of the M requests are wrong?" Reveal shows the split. | 1,600 wrong, 18,400 right | 1,800 wrong, 4,200 right |
| 3 | Right answers earn: right × value. | 18,400 × $3 = +$55,200 | 4,200 × $1.50 = +$6,300 |
| 4 | If `checked`: a person reads every answer and stops catch_rate of the wrong ones. Else: "Nobody checks. Every wrong answer reaches a user." | all 1,600 get through | 1,710 stopped, 90 get through |
| 5 | Wrong answers that get through cost: count × cost. | 1,600 × $40 = −$64,000 | 90 × $4 = −$360 |
| 6 | Checking costs (skipped when not checked): requests × review cost. | (skipped) | 6,000 × $0.25 = −$1,500 |
| 7 | Running costs: requests × run cost. | 20,000 × $0.05 = −$1,000 | 6,000 × $0.02 = −$120 |
| 8 | **Ask** (number, tolerance 1): "Add it up. What does the month come to, in dollars?" The ledger lines are on screen; the total is not in any earlier step's `data`. | −9,800 | 4,320 |
| 9 | Break-even: the bar with "assumed" and "break-even". Caption says which side the idea is on. | 92% assumed, 93.1% needed | 70% assumed, 27.6% needed |
| 10 | Payback: build cost ÷ month, or "never". | never ($60,000 to build) | 6.9 months ($30,000) |

Step 8 must accept a negative number typed as `-9800` or `−9800`. Clickable items: each ledger line's `data` holds its factors (for example `{right: 18400, value: 3, earns: 55200}`). `code` beside the flow: the eight-line body of `per_request` and `monthly_net` from the lesson, with `line` pointing at the matching line for steps 3 to 8. On narrow screens the column simply gets shorter boxes.

## Numbers and outputs quoted in the prose

All from `python3 code/8-building/is-this-worth-building.py` (which asserts them) or from running the cells' solutions. Later stages should compare with the browser.

| Where | Number | Produced by |
|---|---|---|
| Predict | 90 × $2 = $180, 10 × $18 = $180, total $0 | `per_request(TOY)` = 0 |
| Play, step 1 | Refund bot $60,000 on the slide, −$9,800 in the ledger | `volume * value_right`, `monthly_net` |
| Play, step 2 | 92% → 94%: −$9,800 → +$7,400 | script section 6 |
| Play, step 3 | Reply drafts unchecked: $4,320 → −$1,020 | script section 6 |
| The idea, ledger note | 92 × $3 = $276; 8 × $40 = $320; 100 × $0.05 = $5; −$49 | per 100 requests of `per_request(REFUNDS)` = −0.49 |
| The idea, predicts | 70%; 1.5 wrong drafts in 100; 100 checks cost $25 | 7 ÷ 10; 30 × 0.05; 100 × 0.25 |
| Step 1 output | slide $9,000 / $60,000 / $4,800; ledger $4,320 / −$9,800 / $2,560 | cell `s1-ledger` |
| Step 1 check | drafts $0.72 a request = 0.70 × 1.50 − 0.015 × 4 − 0.25 − 0.02 | `per_request(DRAFTS)` |
| Step 2 output | break-even 27.6% / 93.1% / 47.4% | cell `s2-break-even` |
| Step 3 output | drafts rest on `value_right` ($540; others $2,280, $2,820, $3,240); refunds on `p_right` (−$44,200; −$41,800; −$10,800); contracts on `volume` ($960; $1,540; $1,960) | cell `s3-rests-on` |
| Step 4 | hand check 64; "between 70% and 90%" for p = 0.8, n = 64; needs 5 / 2,268 / 4; has 5,000 / 400 / 0 | cell `s4-examples`; 2 × √(0.16 ÷ 64) = 0.1 |
| Step 4 note | ±2.7 points for 400 examples at 92% | 2 × √(0.92 × 0.08 ÷ 400) = 0.0271 |
| Scorecard | $4,320, 6.9 mo; −$9,800, never; $2,560, 31.2 mo; milestones $1,500 / $2,000 / $1,200 | cell `s5-scorecard` (run in the browser by the author: output matched) |
| Scorecard bullets | "more than thirteen right ones": 40 ÷ 3 = 13.3; "31 months to pay back $80,000" | arithmetic; 31.25 |
| Break it 1 | −$1,020; break-even 27.6% → 73.1%; "$120 of harm per 100 where there was $6"; Refund bot checked −$2,200, break-even 93.6%; checking $1,500 a month | cell `b1-cell`; 30 × 4, 1.5 × 4; 6,000 × 0.25 |
| Break it 2 | 90% −$27,000 (366 examples); 92% −$9,800 (2,268); 94% +$7,400 (3,048); 96% +$24,600 (188); swing $17,200; "200 decisions" per point; small refunds +$22,920, 77.3%, 14 | cell `b2-cell` |
| Sample paragraphs | "about $4,300", "seven months"; "about 2,300", "93%", "382" | rounded from the above |
| Go deeper, checking table | $1.14 vs $0.25; $2.88 vs $2.50; $67.50 vs $30.00; k = $2.55 | (1 − p) × catch × cost |
| Go deeper, targeted | 0%: −$9,800; 100%: −$2,200; a fifth holding 70%: $1.026 a request, +$20,520 | cell `d1-targeted` |
| Go deeper, flip points | $0.47; $33.88; `None` | cell `d2-flip` |
| Go deeper, ranges | 85%, 27%, 100% of 2,000 draws, seed 0 | cell `d3-ranges`. **Verify in Pyodide**: it depends on `random.Random(0).uniform` giving the same stream as CPython 3 on the author's machine |
| Go deeper, wobble | 2,268 at 92%; 133,745 at 93%; 373 of 400 is break-even; 382 is the smallest count whose score minus two standard errors clears 93.1% | script; scratch check (381 → 0.9312, 382 → 0.9343, break-even 0.9314) |
| Go deeper, milestone value | 0.5 × $60,000 = $30,000; minus $2,000 = $28,000 | arithmetic |
| Go deeper, adoption | 39% of volume: $1,685 a month, 17.8 months | `monthly_net({**DRAFTS, "volume": 2340})` = 1684.8 |
| Go deeper, build or prompt | $5,000 ÷ $2,560 = 2.0 months (1.95) | arithmetic |
| Interview answer | 50 examples at 96%: about five points either way | 2 × √(0.96 × 0.04 ÷ 50) = 0.055 |
| Recall | 20 ÷ 25 = 80%; $1.14 vs $0.25; $2.88 vs $2.50 | arithmetic |

Checks were tried against likely wrong answers with a scratch harness (lib + needs chain + code + check). Each of these gets its own message: forgetting `p` in gain, forgetting `wrong` in harm, using `(1 - p)` for harm, returning one request for the month, returning the slide, subtracting the build cost; break-even upside down, divided by value alone, without the fixed cost; mutating the idea, not changing it, a quoted `"name"` key, all assumptions at once; gap not squared, the 4 missing, `p(1 − p)` missing. Two likely mistakes raise a raw Python error before the check runs and are decoded only by a hint: a `trial` that lost the other keys (`KeyError: 'volume'`) and `^` for a power (`TypeError`).

## Could not confirm

- **Anything the Huyen book says.** Only its table of contents was opened. The lesson quotes and attributes nothing from it.
- **Any measured rate of AI project failure.** None was found with a checkable method, so the lesson gives none and says so.
- **Which publication RAND's footnote c points to.** Only "Kahn" and the article title are on the page.
- **How Zillow's price forecasts were made**, and whether machine learning was involved. The release does not say. The card calls it "a price-forecasting system, not a language model" and says the release does not describe it.
- **Honeycomb's original publication date.** The page shows only "Updated: October 2, 2023". Whether Query Assistant still exists in this form in 2026 was not checked; the card says "used in 2023".
- **The currency in the tribunal decision.** It writes "$" throughout. The card says so and does not write "CAD".
- **What kind of system the airline's chatbot was, and whether it was updated afterwards.** The decision (paragraph 22) records only that an airline representative said the issue had been noted so the chatbot could be updated. Not claimed beyond that.
- **Klarna bringing human agents back**: still only press coverage; not used.
- **"A reviewer who sees a hundred right answers in a row may stop reading closely."** Written as a possibility and as a reason to measure the catch rate. No source was opened for it. Remove or source it if the claim check objects.
- **The statistics rule** (section E above): standard, but no page was opened.

## What's new entries to consider (not added)

None. The lesson is not about a moving topic, and its newest source is from 2024.

## Notes for later stages

- **A rule was broken once.** One batch of seven small text replacements in the lesson file was made with a Python script instead of the Edit tool (answer attributes on two `predict-q` elements, the `unit-economics` link, one sentence in the Break it 2 "why", the scorecard intro, moving the tribunal card out of the "why" slot, and the RAND footnote wording). Everything after that used Edit. The result was read back through the cell harness and the browser, but please read those seven places once.
- **Core length.** Honest estimate: 21 to 23 minutes, mostly because the core ends with writing a paragraph. Core prose is over the 1,500-word aim (about 2,600 words counting hints, reveals, the key table, the scoring guide and both sample paragraphs). If the walk-through measures over 20 minutes, the cleanest cut is to turn Step 4 into a run-only cell (formula filled in) and move its hand note and the "wobble" paragraph to Go deeper, keeping the scorecard column.
- **`<design-canvas>` and `<scoring-guide>` wording.** The shared components say "Your design", "Sketch" and "I have finished my design. Show the guide". Here the reader writes a paragraph. It works, and the prompt says the sketch is optional, but the button text is slightly off. A shared-component change (a `noun="paragraph"` attribute, or hiding the canvas) would be the builder's or orchestrator's call.
- **`uses="worth"` loads working versions of all four functions** before the reader's code, as other lessons' supplied libraries do. The starter still fails ("Fill the ____ gap first"), and a half-filled cell overrides the supplied function, so checks fire. A reader who deletes their whole `def` passes; that is accepted.
- **Cells.** With a check: `s1-ledger`, `s2-break-even`, `s3-rests-on`, `s4-examples`, `d1-targeted`, `d2-flip`. Without: `s5-scorecard`, `b1-cell`, `b2-cell`, `d3-ranges`. In the author's harness every solution passes and every starter fails on the gap. Only `s5-scorecard` was run in the real page (Pyodide), and it matched.
- **The page was loaded once** at 1280 px without the widget: ten parts, ten cells, five predicts, three wild cards, two catch-ups and the resource list rendered, with no stray `[[…]]` and no accidental KaTeX from the dollar signs. Nothing was checked at 390 px.
- **Hand notes:** four (the crossed-out "90% right = good enough", the ledger for 100 refund requests, the person stopping 28.5 of 30, the number line with what 400 examples can tell apart). The number line is 460 units wide; check it at 390 px.
- **The neighbours.** The lesson links to `choosing-a-model` and `when-not-to-use-an-llm` in one bullet and repeats neither. It also links to `11-evals/sample-size-and-confidence`, which is planned and not written, as `choosing-a-model` already does.
- **Glossary entries added** (public with the next publish): `expected-value`, `break-even-quality`, `human-in-the-loop`, `catch-rate`, `sensitivity-analysis`, `kill-criterion`, `payback-period`, `unit-economics`, `standard-error`. Their `lesson` anchors point into this lesson, which is not published yet. `sensitivity-analysis` and `payback-period` point at `~step-3-which-assumption-does-the-case-rest-on` and `~the-scorecard`: check the anchors the shell really generates.
- **Resources added:** `honeycomb-shipped-ai-product`, `zillow-offers-wind-down-release`, `moffatt-v-air-canada`, `rand-ai-project-failure`. `huyen-ai-engineering-toc` and `anthropic-develop-tests` already existed and were left untouched, so their `lessons` lists do not name this lesson and the first one's "adds" line talks about chapter 4 only.
- **Wild cards added:** `zillow-offers-wind-down` (shown with `ask`), `honeycomb-query-assistant-measured`, `air-canada-chatbot-tribunal`. The third sits between the two Break it experiments, outside the "why" slot.
- **New catch-up:** `content/catchups/expected-value.md`. Its `lesson` pointer is this lesson's `~the-idea`, because the probability lesson that will teach expected value properly (`1-neural-networks` or wherever `probability` lands) is not written. Repoint it then.
- **Exam:** 12 questions. Question 1 is the cumulative trace, question 11 is the one the lesson cannot answer (a measured failure rate). Question 12 leans on the Contract checker numbers in the scorecard and in "Build, buy, or a prompt" (Go deeper).
- **Not done:** `tools/index.py`, `tools/plan_to_curriculum.py`, any commit, any JavaScript.
