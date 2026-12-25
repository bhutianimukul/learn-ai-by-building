# Build report: 8-building/when-not-to-use-an-llm

Built 2026-12-25: `widgets/when-not-to-use-an-llm.js`, with the element `<three-ways>` and the flow `commit-layers`. No other file was changed. Tested in the preview browser at 1280 and 390 px, with no API key.

## Mismatches between the prose and the page

No number is wrong. Two phrases do not fit the widget:

1. **Play, the Classifier bullet: "in your browser, when the page loaded".** Training starts when the reader comes within 400 px of the box, so that Python is not downloaded for a reader who never gets there. Suggested: "by counting words, here in your browser".
2. **Play, item 3: "The table shows how many of 40 test subjects each tool gets right".** The table gives the section in two columns, 16 subjects with a prefix and 24 without (as the spec asks), and only the ticket out of 40. Suggested: "The table shows how many of the 40 test subjects each tool gets right, split into the 16 with a prefix and the 24 without, and the time each took on your machine."

## The recorded small-model output

Model `HuggingFaceTB/SmolLM2-135M-Instruct` (q4f16), temperature 0, chat template, at most 12 new tokens for a ticket and 40 for a sentence. WebAssembly was forced by hiding `navigator.gpu` before the load; `localModel.load` then reported `backend: "wasm"`. One machine and one browser.

**The quoted line is the same text on WebGPU and on WebAssembly**, through the widget on both: "The ticket id in the commit message is 1." The lesson can keep it as it is. "In our run" is still the right wording, because other hardware was not tried. An optional addition: "(the same with and without a graphics card)".

| Prompt | WebGPU against the author's record | WebAssembly |
|---|---|---|
| Ticket, `npe in cart svc when coupon is null` (quoted) | same | same |
| Ticket, `fix(cart): crash … (PAY-1432)` | same: "The ticket id is 1432." | same |
| Ticket, `customers can now pause a subscription` | same | same |
| Sentence, `fix(cart): …` | same | same |
| Sentence, `npe in cart svc …` | same | same |
| Sentence, `checkout no longer charges twice on retry` | same | same |
| Section, all 40 | same 40 labels: 8 of 16 and 9 of 24 | **differs on 3 subjects: 9 of 16 and 8 of 24** |

The three section labels that change (WebGPU, then WebAssembly):

- `feat(api)!: orders endpoint returns cursor pagination API-77`: fix, then feat
- `docs search returned nothing for refund WEB-930`: fix, then chore
- the 34th subject, `explain how gift cards expire`: fix, then feat

Both total 17 of 40. The lesson quotes no section score for the small model and should not start to: the reader's table may show 8 and 9 or 9 and 8.

The small model also answers "The ticket id in the commit message is 1." for **Trap**.

On WebAssembly the 40 section prompts took about 34 seconds here, against about 3 on WebGPU, while other cells were running. The table shows a progress count and a Stop button.

## Numbers compared

I ran the lesson's full script (without `--real`) in the page's Python, as well as every cell. All its asserts hold, and these agree with the prose:

| Where | Real value |
|---|---|
| Step 1 | 0 of 6 rows fail; labels 16 of 16; 0 answers on the other 24; tickets 40 of 40 |
| Step 2 | 19 keywords; keyword rules answer 14, right 8; classifier 20 of 24, and 15 of 16; share 0.9335 |
| Step 3 | 16/16, 17/15, 7 passed on; the two kept mistakes 0.865 and 0.742; at 0.9: 8 kept, 8 right, 16 passed on |
| Step 4 | $0.0117 and $0.0020 per 1,000; $585 and $102; mean 106.975 tokens in; $0.0000117 a request |
| Break it 1 | `UTF-8`, `SHA-256`, `ISO-8601`, then `None`, `OPS-311`, `None`; 40 of 40 both times |
| Break it 2 | 8, 10, 15, 18, 20 for 4, 8, 20, 40, 200 lines; 17 for 80 |
| Go deeper | by-hand example, the six threshold rows, the six outside subjects, 8 and 105 to 23 and 131, guard publish/hold/hold, `wip` fix 0.25, `npe …` 0.993 |
| Cost box | label requests at most 113 tokens, sentence requests at most 65; $0.00527 at the stated limits |

The claims sheet says 68 for the largest sentence request. I get 65. The lesson says "under 150", so nothing changes there.

Vendor quotes, prices and dates are for the claim check.

## Cells

Every cell was run at both widths. The runs were driven by a script that filled each editor and pressed the cell's own Run button.

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-parse`, `s2-train`, `s3-route`, `s4-bill`, `d2-sweep`, `d5-guard` | fails: "Fill the ____ gap first", with the line number | passes |
| `b1-cell`, `b2-cell`, `d1-byhand`, `d3-outside`, `d4-patch`, `d6-time` | runs cleanly | none |
| `m1-real` | runs cleanly without a key and says nothing was sent | none; **not tested with a key** |

The side experiments give what the prose says: the uncommented `TICKET` line, 80 added to the list, and 0.9 in the step 3 loop (the check still passes).

Fourteen likely wrong answers were tried at 1280 px. Twelve get the message written for them. Two give a raw Python error, which the hints decode, as the author noted: `counts[label][w] + 1` (KeyError) and `label >= threshold` (TypeError).

All four `predict-q` accept the marked answer or explain a wrong one, and both "why" texts open. No page is wider than the screen at 390 px.

## The widget

Checked by clicking and typing, unless marked:

- All 40 subjects: the JavaScript copy agrees with Python on prefix, ticket, keyword label, best label and every share to 6 decimals. The box refuses to start if it does not.
- **No prefix**: no answer, fix 0.93, kept. **Trap**: docs 0.58, passed on. These match Play.
- **Run all 40**: 16, 0, 40 · 9, 8 · 15, 20 · layers 15 right of 17 kept, 7 passed on. The thresholds 0.5, 0.8, 0.9 and 0.95 give the spec's figures (slider moved by script).
- Load, live answers, Stop part way through the 40.
- By script: an empty box, `wip`, Japanese text, a 120-letter subject, a ticket inside the scope, and `constructor` as a word.
- Flow: **Trap** 7 steps, ask answered right, 2 calls. **Not a ticket here** 7 steps, ask answered wrong, 1 call. **With prefix** 5 steps, 1 call. Play, step, "Show all steps" and clicking a piece for its data work. The share is not in the data of the step before the question.

Not tested: the "Try again" path when Python or the library cannot load, a failed model download, and a screen reader. The last edit shortened labels (the small model's three headings, and "threshold" in the narrow flow). It was loaded and ran without errors, but I took no phone screenshot after it.

## Where the widget differs from the spec

- **Times.** The first four rows time the lesson's own Python (the mean of 10 passes over the 40 subjects), not the JavaScript copy, so they describe the code the reader writes. The small model is timed once, by the clock.
- **Run all 40 runs Python again.** Only the threshold is applied in JavaScript when the slider moves.
- **The share gets more decimals** when two would put it on the wrong side of the threshold (0.598 would read "0.60 is below 0.6").
- **With a prefix**, the classifier panel adds "in the layers the rule answers first", because its own "kept" or "passed on" is then not used.
- **Flow, last step**: for a passed-on subject at 1280 px the line reads "2, if a model picks the section", since a person may do it.
- **Subject length** is limited to 120 characters.

## Shared code

No bug found in shared code. The console showed one "ResizeObserver loop completed with undelivered notifications" while the page was resized and scrolled by script. It had no visible effect, and I did not trace it.

## Housekeeping

The test runs' saved code, answers and progress for this lesson were removed from the browser profile. The tab was closed.
