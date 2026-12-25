# Claim and link check: "Follow an AI conversation"

Checked 25 December 2026. Pages were fetched and read as text; Artificial Analysis (AA) was also read in the preview browser; the benchmark chart image was viewed; arithmetic was redone with `python3`.

## Must fix

**Already public (glossary and catch-up card): fix these first**

1. **Glossary `benchmark`**: "A score is the share marked correct." This is not true of every score. The card's chart has an Elo rating, and AA's AutomationBench-AA v1.5 gives partial credit. Suggested: "A score is often, but not always, the share of tasks passed. Read how that benchmark marks."
2. **Catch-up `reading-a-benchmark-claim`**: "A score such as "57.9" is the percentage marked correct." Same error, on the very number that is not one. AA says of v1.5: it "scores each task as the share of its objectives the model completes, or zero if the model triggers any guardrail violation". Say "often the percentage of tasks passed; check how it is marked". In the same card, "flawed tests" should be "flawed tests or descriptions".

**Lesson**

3. **The cited tester now shows a different score, a different version and the opposite ranking.** The author's suspicion is confirmed. Read today:

| AutomationBench-AA | Card chart (no version) | AA today (v1.5) |
|---|---|---|
| Qwen4-35B-A3B | 57.9 | 49.1% (xhigh effort) |
| Qwen3.8-Flash-Next | 55.9 | 54.8% |

   On the card the new model leads by 2. On AA today it trails by about 5.7. AA: "AutomationBench-AA v1.0.6 → v1.5: now runs 100 private tasks three times each, instead of 657 tasks once, and no longer reports Tasks Completed." AA's version history puts v1.5 in December 2026. That the card's 57.9 comes from v1.0.6 is **inferred**. The Right now box says "All rows are what the pages say today" and gives 57.9 with nothing else. Add a row, for example: "Artificial Analysis, the tester the card cites, shows 49.1 for this model and 54.8 for Flash-Next today, on version 1.5 of the benchmark. The card gives no version." Sources: https://artificialanalysis.ai/models/qwen4-35b-a3b · https://artificialanalysis.ai/models/qwen3-8-flash-next · https://artificialanalysis.ai/evaluations/automationbench-aa (add them to `sources`).
   - Other AA-cited panels today: Terminal-Bench 4.1 **21.7%** at xhigh (card 21.2; high 11.1, low 11.6, off 0.5). Flash-Next 24.2 (card 24.2). FrontierCode-AA 2.0 16.1 and 27.1 (match). AA-Briefcase v1.1 Elo 1489 (card 1486).

4. **"57.9" means 57.9% were marked correct** (The idea, Score). Wrong or at least unsupported for AutomationBench-AA, for the reason in item 2. This also undercuts "a score becomes a count of questions" when it uses 57.9 (step 3, the flow's first ask, exam line 38, the widget's "Read as a percentage of tasks marked correct"). Suggested fix: run step 3 and the decoder default on **Terminal-Bench 4.1**, which is pass/fail: 66 tasks, three repeats each (AA). Card: 21.2 against 24.2 for Flash-Next, so the new model is **behind** by 3 points, about 2 of 66 tasks. (21.2% = 42 of 198 attempts and 21.7% = 43 of 198: my arithmetic, so the card and today's AA differ by one attempt. Label it inferred.) If AutomationBench stays, say the score includes partial credit on v1.5 and that the card does not say which version it used.
5. **"Who measured | Said for one row only"** (closed-release table) is false. Anthropic's table labels rows "HealthBench Professional (AA, raw)" and "AA Intelligence Index v5.1" (AA = Artificial Analysis). It has a row "Internal benchmark", says CVE Rediscovery is "An internal evaluation", and RoboDojo "from our own runs". Suggested: "Said for some rows (AA, internal, own runs). Not said for Terminal-Bench 4.1."
6. **"Those two scores came from different testers"** (Read the two together) is unsupported, and contradicts "The other does not say who ran it" a few paragraphs up. Anthropic's post does not say who ran Terminal-Bench 4.1. Say "We cannot tell whether one tester, one harness and one setting produced both". Better: AA shows both today, Opus 5.6 (max) 74% and Qwen4-35B-A3B (xhigh) 22%, with the same mini-swe-agent harness. That gives the reader the "one source that ran both" the lesson asks for.

## Should fix

1. **Task counts are public.** The "Not stated" row is true of the card, but readers will think the number cannot be found. AA states: Terminal-Bench 4.1 **66** tasks ×3; FrontierCode-AA 2.0 **132** ×3; AA-Briefcase v1.1 **91**; AutomationBench-AA v1.5 **100** ×3 (v1.0.6: 657 ×1). This is a strong ending for step 3: "how many tasks?" has an answer one click past the card. It also fits the closed table's "Number of tasks: Not in the post".
2. **"Max Output 128K"**: the same Qwen Cloud list also shows "Max Output (Thinking) 256K" and "Max Input (Thinking) 983K". The card says thinking is on by default. Add "(256K when thinking)".
3. **"Three pages state the size three ways: 35B, about 56B, "a total of 35 billion""**: the first and third are the same way. The card's full line adds to 57B. Suggested: "Three pages, three wordings: 35B plus 22B more (card), about 56B (launch post), 35 billion with no mention of the rest (price page)."
4. **"a few thousand numbers read per token"**: 16 rows × 128 values = 2,048 (row width from the unsloth note; 16 rows from the launch post). Say "about two thousand".
5. **Q4_K_M 32.1 predicted against 32.9 real is not like for like.** The three files leave out the 2B MTP part (separate `mtp-*.gguf` files) and the vision encoder (`mmproj`), and the n-gram table inside them is IQ4_NL (ggml-org README). Add one sentence: "the three files leave out the MTP part, so the close match is partly luck".
6. **"nine times less arithmetic"** uses the card's 3B. The launch post says ~3.8B, which gives about 7 times. Say "7 to 9 times".
7. **"A closed model gives you a price and the vendor's own scores. Its size is not published at all."** An absolute claim about vendors, and Anthropic's table includes AA-labelled scores. Say "Anthropic's post for Opus 5.6 gives a price and scores, and no size".
8. **"Vendors know this"**: name them ("Both posts say something like it").
9. **"Fine-tuned" often means "we added documents to the prompt"** (The meeting; Go deeper says "Often means"): no source. Say "is sometimes used for".
10. **"Terminal-Bench 4.1" given as the quoted name for both releases**: the card writes "Terminal Bench 4.1" (no hyphen). Drop the quotation marks or say "the same benchmark".
11. **Glossary `state-of-the-art`** (public): add the date, "in the six months to February 2026".
12. **Glossary `gguf`** (public): "labels… say how many bits each weight is stored in". The lesson itself shows they name the main format only. Say "roughly how many bits most weights use".
13. **Resource `hf-gguf-quantization-types`** (public): "bits per weight for each". The table gives a bits-per-weight figure for the K and IQ types, not for every row. Say "for many".
14. **Anthropic URL** redirects to https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6 (lesson, resource, sources). The models overview redirects to https://platform.claude.com/docs/en/models/overview. Both open.

## Could not open

- `https://qwen.ai/blog?id=qwen4-35b-a3b`: still an empty shell in the browser ("0 words"). Not cited, which is right.
- Anthropic's system card for Opus 5.6: not opened (the lesson says it did not read it).

## The claims sheet's "Could not confirm" items

| Item | Result |
|---|---|
| Vendor's own launch post | Still empty. Confirmed. |
| Task counts for AutomationBench-AA and Terminal-Bench 4.1 | **Found**: 100 (v1.5; 657 in v1.0.6) and 66, on AA's evaluation and methodology pages. |
| AA's numbers for this model | **Confirmed** as different: see Must fix 3. |
| `_M` in `Q4_K_M` | Confirmed not defined in llama.cpp's quantize README. |
| GPQA Diamond 198 | Not checked further. The lesson's "198 questions" example is unnamed: fine. |
| "Inkling2 Mini" | Not identified. The lesson claims nothing about it. |
| Opus 5.6 system card | Not opened. |
| "Dense" for Qwen3.8-27B | **Confirmed**: its `config.json`, opened today, has no expert fields; card says 27B. |
| Effective bits of the Q4_K_M files | Still unknown exactly. "Above 4.5" is fine. |

## Claims table

| Claim | Result | Source read today |
|---|---|---|
| "35B with 3B activated, plus 20B n-gram embedding and 2B MTP"; "Context Length: 1,048,576 natively."; `license: apache-2.0` | Verbatim | model card README |
| Apache 2.0 allows commercial use | Inferred (grant has no use limit) | LICENSE |
| Lower-effort warning, both quotes | Verbatim | model card |
| Chart: 12 panels; AutomationBench-AA 57.9/55.9/48.2/41.8; Terminal Bench 4.1 21.2/24.2/5.6/5.6; Briefcase 1486 (Elo); no Claude, GPT or Gemini | Matches the image | score.png |
| Footnotes: four AA, one Mercor, one Work360 | Verbatim. A fourth note sets `min_pixels` for ChartoGraphy | card |
| No task counts or effort setting on the card | True | card, chart |
| 56,823,261,843; 113,646,872,640 bytes; 33 weight files | Matches | HF API, file tree |
| FP8 60,173,121,247; 53.5B at 8, 3.3B at 16; 8.47 and 16.00 bits | Matches | HF API, python |
| Q4_K_M: three files, 32.9 GB; Q4_K same sizes | 32,897,838,496 bytes; identical | ggml-org tree |
| ggml-org quotes (lazy-loaded, not resident, Q8_0, BF16) | Verbatim | ggml-org README |
| unsloth: keeps-table-in-RAM quote; 0.0053 / 0.0377 / 0.0758 | Verbatim | engram README |
| Qwen3.8-27B: 27,781,427,952; 55.6 GB; dense | Matches | API, card, config |
| Launch post: 4 December; ~35B/~3.8B/~20.5B/~56B; 16 rows; second layer; "OMLX" in checkpoints | Verbatim | huggingface.co/blog/qwen4 |
| Qwen Cloud: 35 billion / 3 billion; $0.06 / $0.36; 991K, 128K, 1M | Verbatim (see Should fix 2) | qwencloud page |
| GGUF table: 6.5625, 4.5, 2.625; Q8_0 legacy; llama.cpp description | Matches | HF docs |
| OpenAI 23 Feb: 74.9→80.9; 138; o3, 64 runs; 59.4%; 35.5%; 18.8%; 1,699; 500; 12 repos; both long quotes; recommends Pro | All verbatim | OpenAI post |
| OpenAI 8 Jul: 27.4%, 34.1%, ~30%, retraction | Verbatim | OpenAI post |
| 82 flawed, 83.6%, about 13 problems | Recomputed; the lesson's own rough sum, labelled | python |
| Opus 5.6: $4/$20; Terminal-Bench 73.0 / 67.3 / 65.2; effort footnote; "cost per task" | Verbatim. Date 21 Dec | Anthropic post |
| Opus 5.6: 1M context, 128K output | Matches | models overview |
| Labels: parameters, file, training data "Not public"; context, price, scores, setting "Documented"; licence "Inferred" | Correct under the box's stated meaning. "Who measured" text wrong (Must fix 5) | post, page |
| 67 times, 56 times | 66.7, 55.6 | python |
| 70 / 35 / 19.7; 114 / 57 / 32.1; 54; 2.25 bits; 5.3%; 105.8 GiB; $0.0192, $1.20, $0.06, $1.33, $11.73, $1.89; recall and interview sums | All correct | python |

## Glossary and resources

- Glossary, 14 entries: `benchmark` must change; `state-of-the-art` and `gguf` should. The other 11 agree with the sources (active-parameters, bits-per-weight, contamination, dense-model, distillation, grounding, mixture-of-experts, model-card, percentage-point, quantization, rag). Definitions with no source are general ones.
- Resources, 6: all open; titles and dates match. Notes: GGUF wording and the Anthropic redirect (Should fix 13, 14).
- Catch-up `model-size-and-memory`: correct.
- Catch-up `reading-a-benchmark-claim`: Must fix 2.

## What's new suggestions

- **2026-12-03, Qwen4-35B-A3B name against file**: date (repository created), numbers and source confirmed. A different Qwen4 entry with the same date and source already exists (linear and sparse attention), so consider whether two are wanted. If added, note that the price was read on 25 December.
- **2026-12-21, Opus 5.6 and Sonnet 5.6**: confirmed: "Published Dec 21, 2026"; $4/$20 and $2/$10, "priced the same as their predecessors"; highest effort setting "Unless otherwise noted… where reported". Not yet in `whatsnew.json` (the 25 December family entry is a different item). Use the redirected URL. Solidity: Shipped, scores Vendor claim.
- **2026-07-08, SWE-Bench Pro**: already listed (and 2026-02-23). Do not add. The sheet's "30% to 60% broken" would be wrong: 59.4% was of 138 often-failed problems, not of the whole benchmark.
