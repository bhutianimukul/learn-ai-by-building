# Stage 4 check: 8-building/prompting-examples

Checked 2026-12-25. Pages were read as text in the T3 preview browser (arXiv abstract pages, ar5iv for paper bodies, the vendor, company and price pages). Counts were recomputed from the raw replies with a throwaway script (`scratchpad/chk-pe/count.py`). No model was loaded. No project test was run.

## Must fix

### M1. The model already replied with one label word when it had no examples

**Text:**
- Predict reveal: "So the two examples did not work by teaching each label. They showed what kind of exchange this is: a subject comes in, one of the four words goes out. With that settled, the model used words it already knew."
- "In real models": "**Examples are the quickest way to fix the shape of a reply.** Two were enough here to stop one label swallowing the rest."
- Glossary `in-context-learning`, example: "Shown two solved commit subjects, a model starts answering with one label word. Send the next request without them and it has forgotten."
- Exam rubric 2(b): "They showed the shape of the exchange: a subject comes in and one of the four words goes out."

**Evidence:** with `k0`, all 40 DEV replies were one of the four words followed by end of turn (31 `feat`, 4 `fix`, 4 `Chore`, 1 `docs`). The 24 held-out `k0` replies were the same kind. None was "not a label". The first non-label reply on DEV appears **with** two examples (`base`). The instruction already names the four words. So the recording shows no change of reply shape, and the glossary example is false. What two examples did change is the lean: `feat` 31 to 14.

**Suggested wording:**
- Predict: "So the two examples did not work by teaching each label: there was no `docs` example. The model was already answering with one of the four words. What changed is how often it chose `feat`: 31 times before, 14 after. Why that freed `docs`, we cannot tell from this run."
- In real models: "**Examples can move the answers, not only their shape.** Here the replies were one label word even with no examples; two examples cut `feat` from 31 to 14 (40 main subjects only)."
- Glossary: "With no examples a small model answered `feat` for 31 of 40 commit subjects; with two solved ones in front, 14. Send the next request without them and it is back where it was."
- Rubric 2(b): "Not by teaching each label. The model already answered with one label word; the examples changed which one it picked." The three-things list may stay as a general statement (Min et al. support label space and format).

### M2. "Their own paper lists exceptions among its models" is attached to the wrong finding

**Text** (Go deeper, "Do the labels even matter?"): "... and ours is one model on 40 inputs. Their own paper lists exceptions among its models." Exam rubric 7(b): "notes the paper lists its own exceptions".

**Evidence:** the footnote with "There are some exceptions" (Min et al., section 4) is about demonstrations with **correct** labels not beating no demonstrations (Direct GPT-2, GPT-J and fairseq 6.7B near random; Channel fairseq 13B better with none). It does not list models where random labels hurt a lot. About random labels the paper says the trend "is consistent over nearly all models: models see performance drop in the range of 0–5% absolute", and that in Appendix C.2 "the trends may depend on the dataset".

**Suggested wording:** "Their paper reports a drop of 0 to 5 points for nearly all its models, and notes that the trend can depend on the dataset." Change the rubric to match, and fix the same sentence in the claims sheet ("The paper's own exceptions").

### M3. Honeycomb's first publication date is on the page

**Text:** card `honeycomb-fixed-examples`: "the first publication date is not on the page", `"date": "2024-08-26"`, `"as_of": "used in 2024 at the latest"`. Front matter: "| updated 2024-08-26". `resources.json` `honeycomb-hard-stuff-post`: `"date": "updated 2024-08-26"`.

**Evidence:** the page's own metadata gives `datePublished` 2023-05-26T09:00:00+00:00 (JSON-LD) and `article:published_time` 2023-05-26. Only "Updated: August 26, 2024" is visible. A search also shows Simon Willison linking the post on 27 May 2023, and Honeycomb announcing Query Assistant on 3 May 2023, which fits "Earlier this month".

**Suggested wording:** date `2023-05-26`; type "company blog (published 26 May 2023 per the page's metadata; shown as updated 26 August 2024)"; `as_of` "used in 2023"; front matter and resource date `2023-05-26`.

### M4. Dev-only and not-repeated statements are not marked where the core makes them

Only Go deeper ("Three of this lesson's experiments were not run on the 24...") says so.

**a. That sentence is wrong.** Four experiments were not run on the 24: two examples, eight `fix`, wrong labels **and the hand-picked set (`varied`)**, which Step 4 uses. `HELD_RUNS` has k0, k4, k8, fix_last, chore_last, policy, policy_k8. Suggested: "Four of this lesson's experiments were not run on the 24 at all: two examples, eight `fix` examples, the hand-picked set and the wrong labels."

**b. Add a mark at each core claim:**

| Where | Text now | Suggested addition |
|---|---|---|
| Predict reveal | "**9 of 10**, without having seen one `docs` example." | "(On the 40 main subjects; this run was not repeated on unseen ones.)" |
| The idea, under the table | "Two examples were worth ten more correct answers. Six more examples were worth nothing." | See S1. Add: "The two-example run exists for these 40 only." |
| Break it 1 | the whole experiment | "Run on the 40 only." |
| Break it 2 | "So on this model the labels mattered: correct ones gave 25, wrong ones 15." | "Run on the 40 only." |
| Step 4, second bullet | "**A hand-picked set, 30 against 25:** inside the noise." | "Run on the 40 only." |
| p-order reveal and option | "order alone is worth 8 inputs"; "One set of examples gave 25, 30 and 33." | "On 24 unseen subjects the same three orders gave 15, 15 and 18: order still mattered, but 8 is not its size in general." The option can read "order alone moves it by 8 here". |
| Summary note | "→ the noise is 8" | "→ 8 on these 40 (3 of 24 on unseen ones)", and one line "2 examples, all-fix and wrong labels: 40 only". |

### M5. "as most `feat` subjects do" is wrong

**Text:** "One of them begins with "add", as most `feat` subjects do."
**Evidence:** 5 of the 10 DEV `feat` subjects begin with "add". **Suggested:** "as half of the `feat` subjects do."

### M6. The 135M chat model sentence holds for one of the two layouts only

**Text:** "The 135 million weight chat model called every subject `fix` with four examples."
**Evidence** (claims sheet and `prereg.md`, amendment 1): 40 `fix` happened with the one-message layout. With earlier turns, the layout this lesson uses, four examples gave noise (0 of 40 right, replies such as "snd2"), and eight gave `chore` 35 times. The base model's "`chore` nearly every time" holds for balanced examples in turn (39 and 40 of 40), not for every list (eight `fix` gave 40 `fix`; the grouped lists were mixed).
**Suggested:** "With four examples the 135 million weight chat model called every subject `fix` in one layout and wrote noise in another. Its sibling without chat training ... with four or eight mixed examples, answered `chore` nearly every time."

### M7. The GPT-3 authors did not originate the name "few-shot"

**Text:** "The name few-shot comes from Brown and 30 co-authors, in the paper that introduced GPT-3." `resources.json` `gpt3-paper`: "The paper that named zero-shot, one-shot and few-shot prompting".
**Evidence:** the same section of the paper says "few-shot learning as described here for language models is related to few-shot learning as used in other contexts in ML" and cites earlier work. The term is older.
**Suggested:** "Few-shot is an older machine learning term. The meaning used for prompts was made familiar by Brown and 30 co-authors, in the paper that introduced GPT-3." Resource: "The paper that made the terms zero-shot, one-shot and few-shot prompting familiar ...".

## Should fix

**S1. "Six more examples were worth nothing."** True only for the first order: the same eight reordered scored 33. Suggested: "In this order, six more examples added nothing." (4 against 8 was also flat on the 24: 15 and 15.)

**S2. Calibration explanation is not carried.** "That prompt's lean was small, and subtracting a measured lean from an almost level prompt adds error." One case; `chore_last` and `varied` also lean little and were unchanged (33, 30). Suggested: "That prompt leaned less than most to begin with. We do not know why the correction cost it two answers."

**S3. `N/A` is not "the prompt alone".** "So whatever the model prefers for it comes from the prompt alone: from the instruction, the examples and their order." The model's own habits are in it too (Zhao's third bias, which the lesson quotes). Suggested: "comes from the model and the prompt, not from any commit".

**S4. Causal sentence from one run.** "The cause is a format that reads like a document to continue." Suggested: "We think the cause is ...". (The other one-message layout, under `Examples:`, gave no non-labels.)

**S5. `chore` never said under eight `fix` examples.** Break it 1: "The score fell from 25 to 19, and `chore` was never said." With the balanced eight `chore` was also never said, so this is not an effect of the lopsided list. Suggested: "`chore` was never said, as with the balanced eight." The same applies to recall `r3` and rubric 6(c).

**S6. Order advice on the vendor pages.** "we found nothing on these pages about the order of examples or the balance of their labels" holds for order **among** examples and for balance. Google's page does say "Change the order of prompt content: The order of the content in the prompt can sometimes affect the response", with versions that move the examples block. Suggested: "...nothing about the order of the examples among themselves or the balance of their labels (Google's page does say the order of the parts of a prompt, examples block included, can affect the reply)".

**S7. Anthropic on examples with thinking models is left out.** The table gives only OpenAI's advice for reasoning models. The same Anthropic page says: "Multishot examples in your prompt shape how Claude approaches similar problems in its own thinking blocks." Consider a row: "Anthropic, same page, with thinking".

**S8. Two unsupported lines in the Swiggy card.** "No fixed handful of examples could cover every team's tables and metrics." and "The best examples already existed". The post says neither. Suggested: drop the first; "A large store of examples already existed, as the SQL queries people had run on Snowflake, but ...".

**S9. "20 solved cases"** in the nearest-neighbour cell. `POOL` has 20 entries but 19 different ones (one example is in both `k8` and `varied`), so `nearest` can return it twice. Suggested comment: "# 20 entries, one of them twice", or drop the duplicate.

**S10. Exam rubric 8** states "so the words only worked once the examples were there" as the answer, then says it was not a finding. Suggested: "... together gave twenty-one, far more than the two gains added. On these 40 only."

**S11. Smaller wording.** Glossary `in-context-learning`, "The paper that named it left that question open": say "The GPT-3 paper, which used the term, left that question open." Interview question "moved four points on 50 inputs ... is two inputs": write "four percentage points". "24 other and harder subjects": "written to be harder" (difficulty cannot be read from 8 against 15, the processors differ).

## Could not open or check

- Nothing failed to open. `ai.google.dev/gemini-api/docs/prompting-strategies` redirected to `aistudio.google.com/docs/prompting-strategies` in this browser; same content.
- Agarwal et al. and Cobbina and Zhou: abstracts only, as the lesson says.
- The first-look numbers for the 135M models and for the one-message layouts on the 1.7B model (39 `Commit:`) were checked against the claims sheet and `prereg.md` only. The three eight-example format results (24, 14, 30) match the scoring written in `prereg.md`; I did not rescore `probe-1.7b.json`.
- That no page anywhere gives a vendor measurement of order or balance on a current model: only the listed pages were searched.

## Checked and correct

**Counts.** All recorded replies match the raw files (451 DEV requests, 168 held-out; no variant differs; none cut off). Verified: right of 40 for all eleven variants; said counts; per-label table; lean for k8, fix_last, chore_last, fix8; 25/30/33 and `chore` 0/5/8 with 7 right; fix8 23 `fix`, 13 extra, 19 right, `feat` 14; wrong labels 15, `feat` 35, `fix` 0, all ten `feat` right; docs 1, 9, 2, 5 and the seven that turned `feat`; the four `policy_k8` misses; the `cache docker layers in ci` row; held-out 8, 15, 15, 15/18, 10, 19 and `chore` 0 then 3 of 3; calibration 16→27, 19→27, 25→31, 36→34; `N/A` scores match; tokens 60, 105, 156, 247, 130, 317; $6.00, $24.70, $0.011; exam rubric 3 arithmetic.

**Held-out.** The ranking none < words < examples < both holds. "Only together" and the size of the order noise did not hold and are stated after step 4. No sentence treats a DEV-to-HELD difference as an effect of the processor or anything else.

**Papers.** Every quotation from GPT-3, Zhao, Lu and Min, and the abstract quotations from Agarwal and Cobbina, match word for word. Author counts and first-version dates are right. GPT-3 supports what the lesson says it shows, including a no-gain case (Winograd 88.3, 89.7, 88.6); it says nothing about order or balance, and the lesson does not claim it does.

**Vendors.** Anthropic ("3–5 examples", Diverse, `<example>` tags), OpenAI (both pages, including o3, o4-mini, GPT-4.1 and the caching sentence) and Google (always include; too many may overfit) are quoted correctly.

**Other.** Swiggy quotations, date, authors, 54% to 93% on about 100 queries. Honeycomb quotations. Haiku 5.5 and GPT-6 Luna at $0.10 and $0.50 (the cheapest listed text models). SmolLM2 card.
