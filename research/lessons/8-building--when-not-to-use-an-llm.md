# Claims sheet: 8-building/when-not-to-use-an-llm

Written 25 December 2026 by the Stage 1 author. Every page below was opened on that day in the preview browser, and each quotation was read from the page's own text with a script. Curly apostrophes inside quotations are the page's own.

Files written by this stage:

- `lessons/8-building/when-not-to-use-an-llm.md`
- `code/8-building/when-not-to-use-an-llm.py` (runs from a terminal, asserts its own results; `--real` sends at most 10 requests if a key is set)
- `code/_lib/commit_notes.py` (new supplied library: the data, the keyword rules, `probabilities`, `check_table`, `tally`, `llm_cost`, the two prompts)
- `content/notes/8-building/when-not-to-use-an-llm.html`
- `exams/8-building/when-not-to-use-an-llm.md`
- through `tools/add.py`: 3 wild cards, 8 glossary terms, 7 resources (ids listed under "Notes for later stages")

No catch-up card was added: the lesson uses the existing `eval-basics` and `token-pricing`.

## The design, in one paragraph

Task: release notes from commit subjects. Each commit needs three answers of three different kinds: the ticket id (exact value: a regular expression, with a table of tests), the section (one of four labels: a rule when the Conventional Commits prefix is present, a naive Bayes classifier trained in the page on 200 labelled subjects when it is not), and a sentence for customers (new text: a language model). The reader builds the rule, the classifier, a three-layer router with a threshold, and prices the model for everything against the model for the leftovers. This is not the harness of `choosing-a-model`: there is no candidate table, no decision function, no support messages. The previous lesson has a short Go deeper cell "Two candidates in a row" (rules, then bayes). This lesson makes layering its main subject and adds the threshold, so there is some overlap in idea and none in code or data.

## Claims, with their support

### A. Sources quoted in the lesson

| # | Claim in the lesson | Quote | Source, how opened |
|---|---|---|---|
| A1 | Anthropic: simplest solution first | "When building applications with LLMs, we recommend finding the simplest solution possible, and only increasing complexity when needed. This might mean not building agentic systems at all." (lesson quotes "we recommend finding the simplest solution possible, and only increasing complexity when needed.") | anthropic.com/engineering/building-effective-agents, which today redirects to anthropic.com/research/building-effective-agents · page says "Published Dec 19, 2024" · browser |
| A2 | The sorting step can be done "either by an LLM or a more traditional classification model/algorithm" | "Routing works well for complex tasks where there are distinct categories that are better handled separately, and where classification can be handled accurately, either by an LLM or a more traditional classification model/algorithm." | same page, section "Workflow: Routing" · browser |
| A3 | Google Rule #1 | "Rule #1: Don’t be afraid to launch a product without machine learning." | developers.google.com/machine-learning/guides/rules-of-ml · "Last updated 2025-08-25 UTC." · author shown: Martin Zinkevich · browser |
| A4 | "A simple heuristic can get your product out the door. A complex heuristic is unmaintainable." (Go deeper) | exact, under "Rule #3: Choose machine learning over a complex heuristic." | same · browser |
| A5 | The guide has 43 rules; rules 1 to 3 are launch without ML, metrics first, ML over a complex heuristic (resource note) | Counted with a script: "Rule #1:" to "Rule #43:", 43 distinct. "Rule #2: First, design and implement metrics." | same · browser |
| A6 | The guide is "for classic machine-learning systems such as ranking and spam filters" | Rule #1's own examples: "if you are ranking apps in an app marketplace", "If you are detecting spam". The page gives no date of first writing, so the lesson gives none. | same · browser |
| A7 | Conventional Commits format `<type>[optional scope]: <description>` | "The commit message should be structured as follows: <type>[optional scope]: <description>" · "fix: a commit of the type fix patches a bug in your codebase" · "feat: a commit of the type feat introduces a new feature to the codebase" · other types "are allowed, for example @commitlint/config-conventional (based on the Angular convention) recommends build:, chore:, ci:, docs:, style:, refactor:, perf:, test:, and others" · `!` "appends a ! after the type/scope" | conventionalcommits.org/en/v1.0.0/ · browser |
| A8 | Haiku 5.5 price and description (right-now box, cost box, `HOSTED_PRICE`) | Row "Pricing": "From $0.10 / input MTok" "From $0.50 / output MTok". Description: "For high-volume, latency-sensitive tasks such as classification, extraction, and routing". API id `claude-haiku-5-5` is the default of `chat()` per AUTHORING.md. | platform.claude.com/docs/en/models/overview · browser |
| A9 | Code execution tool: Claude can "perform complex calculations" by running code in a sandbox | "Claude can analyze data, create visualizations, perform complex calculations, run system commands, create and edit files, and process uploaded files directly within the API conversation." · "Run Python and Bash code in a sandboxed container" | platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool · browser |
| A10 | "for exact arithmetic, the vendor's own design also sends the work to code" | The author's reading of A9. Tagged `inferred` in the lesson. The page does not say models are bad at arithmetic. | author's reading |
| A11 | scikit-learn on naive Bayes probabilities | "On the flip side, although naive Bayes is known as a decent classifier, it is known to be a bad estimator, so the probability outputs from predict_proba are not to be taken too seriously." | scikit-learn.org/stable/modules/naive_bayes.html · page title "1.9. Naive Bayes — scikit-learn 1.10.0 documentation" · browser |
| A12 | Thumbtack paper (Go deeper) | Abstract: "We find that the embeddings approach outperforms the best LLM prompts in terms of accuracy, calibration, latency, and financial cost. In particular, the embeddings approach has 49.5\% higher accuracy than the prompting approach" · "for multiclass classification problems that can leverage proprietary datasets, an embeddings-based approach may yield unequivocally better results" · data: "text and images from home-service project descriptions provided by Thumbtack customers" · v3 dated "Tue, 11 Nov 2025" | arxiv.org/abs/2504.04277 · browser (abstract page only; the PDF was not opened) |
| A13 | Chip Huyen, AI Engineering, chapter 1 (front matter source, resource) | ToC: "1. Introduction to Building AI Applications with Foundation Models 1 … Planning AI Applications 28 - Use Case Evaluation 29 - Setting Expectations 32 - Milestone Planning 33 - Maintenance 34" | github.com/chiphuyen/aie-book/blob/main/ToC.md · browser. The book's text was not read, and nothing in the lesson is attributed to it. |

### B. Case-study cards

| # | Card | Claim | Quote | Source |
|---|---|---|---|---|
| B1 | thumbtack-llm-behind-a-filter | keyword rules catch the obvious cases | "While cases involving offensive language can be caught with simple keyword-based rules, there are other, more subtle types of violations that are much harder to detect." | medium.com/thumbtack-engineering/using-genai-to-enhance-trust-and-safety-at-thumbtack-2b8355556f1f · "Jan 2, 2025" · author Xiuming Zhu · browser |
| B2 | same | the old model | "Thumbtack relied on a Convolutional Neural Network (CNN)-based machine learning model. While the CNN model performed adequately for more straightforward cases, it struggled with nuanced language, sarcasm, and implied threats." | same |
| B3 | same | prompting alone was poor, fine-tuning worked | "the Area Under the Curve (AUC) for the best prompts in this experiment was only 0.56" · "with the AUC increasing to 0.93". The card says only "prompting alone gave poor results on their test set" and gives no AUC. | same |
| B4 | same | cost and the pre-filter | "the sheer volume of messages handled by Thumbtack can lead to significant costs over time. Since most of the messages on our platform are legitimate, it would be inefficient and costly to let the LLM review every single message." · "By adjusting its threshold, we repurposed it as a pre-filter to identify and pass through most of the good messages without needing further review." | same |
| B5 | same | results | "the LLM only processes around 20% of the total messages" · "it has processed tens of millions of messages" · "our precision has improved by a factor of 3.7 compared to the old system" · "our recall ratio is 1.5 times better" | same |
| B6 | slack-codemod-plus-llm | size of the job | "convert more than 15,000 of our frontend unit and integration Enzyme tests to RTL" · "more than 15,000 Enzyme test cases, which translated to more than 10,000 potential engineering hours" | slack.engineering/balancing-old-tricks-with-new-feats-ai-powered-conversion-from-enzyme-to-react-testing-library-at-slack/ · "MAY 22, 2024 | UPDATED: OCTOBER 3, 2024" · author Sergii Gorbachov · browser |
| B7 | same | codemod alone | "For every line of code requiring manual adjustments, we added comments with suggestions and links to relevant documentation. This hybrid method yielded a modest success rate of 45% automatically converted code across the selected files used for evaluation." | same |
| B8 | same | model alone | "Anthropic’s AI model, Claude 2.1" · "we encountered significant variation and inconsistency. Conversion success rates fluctuated between 40-60%." | same |
| B9 | same | both | "the integration of both AST and AI technologies, helped us achieve the remarkable 80% conversion success rate, based on selected files" · "we integrated the partially converted code and suggestions generated by our initial AST-based codemod" · "we successfully minimized hallucinations and nonsensical conversions from the LLM" · the prompt passes "The rendered component DOM tree for each test case" | same |
| B10 | same | the caution | "we analyzed nine test files of varying complexities" · "80% of the content within these files was accurately converted" · "approximately 2,300 individual test cases spread out within 338 files. Among these, approximately 500 test cases were successfully converted, executed, and passed." · "a significant saving of 22% of developer time" | same |
| B11 | intercom-small-model-language-detection | why not a model call | "This upstream logic itself can be handled by a separate LLM call" · "That helps, but extra LLM calls slows things down, and we want Fin to be fast. What if we use lighter models, trained for just one job: detecting language?" | fin.ai/research/building-a-better-language-detection-model-for-fin · "11 September 2025" · author Dhruv Patel · browser |
| B12 | same | fastText's mistake | table row: "im need help · English · German · 92%" | same |
| B13 | same | what they built | "curated both general and Fin-specific data for the 45 languages[1] we support" · "DistilBERT Multilingual (135M parameters, Apache-2 licensed)" · "XLM RoBERTa (280M parameters, MIT licensed)" · "We used an LLM to identify the true language for each chat." · "We collected about 100K labeled conversations." | same |
| B14 | same | results | "a held-out test set of about 6K LLM labelled examples" · table: FastText Macro F1 "80.15", XLM RoBERTa Macro F1 "89.81" · "The new model made 6pp more predictions than FastText" · "the new model was >99% accurate on these predictions" · "Both models achieved over 99% accuracy overall" · "around 50% samples are in English" · footnote 7: "This apparent disconnect between offline and production could be because the offline dataset is balanced across the languages we support." | same |

The card describes macro F1 as "a 0 to 100 measure of accuracy that counts every language equally". That is the author's plain-words gloss; the post defines F1 as a "single metric that combines precision and recall" and macro average as "all languages are treated equally".

### C. Statements with no outside source (the author's reasoning)

- The table of three kinds of answer, the decision rule, the "what changes the decision later" table, the "what each layer costs to own" table and the common-mistakes table are the author's synthesis. They are not attributed to anyone.
- "A language model writes likely text, one piece at a time, and nothing in that process guarantees a digit": from the mechanism taught in module 0. No measurement of a hosted model's arithmetic is claimed.
- "A large model would copy the id correctly almost every time": not measured. It is worded as an expectation. A checker may want it softened to "usually".
- The first recall answer and the interview answers are the author's.

## Numbers and outputs quoted in the prose

All produced on 25 December 2026 by `python3 -B code/8-building/when-not-to-use-an-llm.py` (the script asserts each one), and reproduced in the browser by running every cell's solution in Pyodide at `#/l/8-building/when-not-to-use-an-llm`. The stored state of those runs was removed from the browser afterwards.

| Where | Number | Output that supports it |
|---|---|---|
| Step 1 | rule: 16 of 16 labels on `PREFIXED`, answers 0 of 24 on `FREEFORM`, ticket right on 40 of 40 | script step 1 |
| Step 1 | 6 rows in `CASES`, 0 fail | cell output "0 of 6 rows failed" |
| Step 2 | 19 keywords | 4 + 4 + 5 + 6 in `KEYWORDS` |
| Step 2 | keyword rules: answered 14, right 8; classifier: right 20 of 24 | cell output |
| Step 2 | last printed line `('fix', 0.933526969975406)`: "about 0.93" | cell output |
| Step 2 | classifier on the 16 prefixed subjects: 15 | script step 2. Its miss: `feat(api)!: orders endpoint returns cursor pagination API-77` → docs 0.544 |
| Step 3 | rule 16 handled, 16 right; classifier 17 handled, 15 right; 7 passed on; "33 of 40 never reach a language model" | cell output |
| Step 3 | the 7 passed on: add missing null check in refund handler · search page was blank on Safari · wishlists can be shared by link · let users save more than one address · pay later for orders above 500 · fix broken link in contributing guide · silence noisy logs in the test run | cell output |
| Step 3 | kept and wrong: `docs search returned nothing for refund WEB-930` → docs 0.865 ("about 0.87"); `tests for the new wishlist api` → docs 0.742 ("about 0.74") | per-subject table below |
| Step 3 | threshold 0.9: classifier keeps 8, all right, 16 passed on | script assert `by_layer(model, 0.9)` |
| Step 4 | "$0.0117 per 1,000" and "$0.0020 per 1,000"; "$585" and "$102 a day at 50 million a day"; 40 sent and 7 sent | cell output. In prose: "about $0.012" and "$0.002" |
| Step 4 catch-up | about 107 tokens in (mean of `estimate_tokens(LABEL_PROMPT + subject)` over the 40 is 106.975), 2 out, about $0.0000117 a request | computed: (107 × 0.10 + 2 × 0.50) ÷ 1,000,000 |
| Break it 1 | `UTF-8`, `SHA-256`, `ISO-8601`; after the stricter pattern `None`, `OPS-311`, `None`; "40 of 40 test subjects still right" | cell output, both runs (second run checked in the script) |
| Break it 2 | 4 → 8, 8 → 10, 20 → 15, 40 → 18, 200 → 20; with 80 → 17 | cell output; 80, 120, 160 give 17, 19, 19 (script) |
| Play text | `checkout no longer charges twice on retry` → fix 0.934; `add missing null check in refund handler` → docs 0.579 | computed |
| Go deeper, by hand | vocabulary 12; 7 words under each label; `fix export crash` → 0.5 × 3/19 × 1/19 × 2/19 against 0.5 × 1/19 × 2/19 × 1/19; shares 0.75 and 0.25; 19³ = 6859 | cell `d1-byhand` |
| Go deeper | `classify(MODEL, "wip")` → `('fix', 0.25)` | cell output |
| Go deeper, dial | (threshold: kept, wrong, passed on) 0: 24, 4, 0 · 0.5: 22, 3, 2 · 0.6: 17, 2, 7 · 0.8: 13, 1, 11 · 0.9: 8, 0, 16 · 0.95: 3, 0, 21 | cell `d2-sweep` |
| Go deeper, outside | fix 0.25 wip · fix 0.40 address review comments · chore 0.76 Merge branch 'main' into feature/upi · docs 0.50 rotate leaked api key · feat 0.30 make search three times faster · feat 0.41 Revert "feat: wishlist sharing by link" | cell `d3-outside` |
| Go deeper, patching | 12 new keywords and a new label order, scored apart (changed at the walk-through): original 8/24 and 105/200; words only 19 and 114; order only 11 and 120; both 23 and 131 ("66%") | cell `d4-patch` |
| Go deeper, guard | publish, hold, hold | cell `d5-guard` |
| Go deeper | `npe in cart svc when coupon is null` → fix 0.993; unknown words npe, svc | computed |
| Cost box of `m1-real` | 10 requests (7 labels + 3 sentences); largest estimated input is 113 tokens for a label request and 68 for a sentence request ("under 150"); at most 10 × (150 × 0.10 + 1,024 × 0.50) ÷ 1,000,000 = $0.0053 ("at most about $0.006") | computed by the author |
| Play, optional | small model, ticket question, on `npe in cart svc when coupon is null`: "The ticket id in the commit message is 1." | recorded by the author in the browser, see "Widget and flow spec" |

No timing is quoted anywhere. The cell `d6-time` and the widget print the reader's own.

No hosted model was run for this lesson. The `m1-real` cell was run with no key only: it printed "No key, so nothing was sent and there is no result to show."

### Every test subject, for checking the widget

`n | wanted | ticket | keyword rules | classifier label and share | layer at threshold 0.6 | subject`

```
 1 | fix   | PAY-1432  | fix   | fix   1.000 | rule       | fix(cart): crash when coupon is empty (PAY-1432)
 2 | fix   | SHOP-2210 | fix   | fix   0.967 | rule       | fix: wrong tax on invoices for Kerala SHOP-2210
 3 | fix   | None      | fix   | fix   0.906 | rule       | fix(auth)!: reject expired tokens
 4 | fix   | WEB-907   | fix   | fix   0.989 | rule       | fix: stop duplicate order emails [WEB-907]
 5 | feat  | PAY-1501  | feat  | feat  0.694 | rule       | feat(checkout): add UPI autopay (PAY-1501)
 6 | feat  | None      | None  | feat  0.414 | rule       | feat: wishlist sharing by link
 7 | feat  | API-77    | None  | docs  0.544 | rule       | feat(api)!: orders endpoint returns cursor pagination API-77
 8 | feat  | WEB-915   | None  | feat  0.451 | rule       | feat(search): filter by brand WEB-915
 9 | docs  | None      | docs  | docs  0.975 | rule       | docs: explain webhook retries
10 | docs  | None      | feat  | docs  0.999 | rule       | docs(readme): add local setup for Windows
11 | docs  | DOC-12    | fix   | docs  0.942 | rule       | docs: fix typo in refund guide (DOC-12)
12 | docs  | None      | feat  | docs  0.977 | rule       | docs(api): add examples for bulk upload
13 | chore | None      | chore | chore 0.960 | rule       | chore: bump stripe sdk to 15.0
14 | chore | OPS-301   | chore | chore 0.953 | rule       | chore(ci): cache docker layers OPS-301
15 | chore | None      | chore | chore 0.904 | rule       | chore(deps): upgrade react to 19.1
16 | chore | PAY-1440  | feat  | chore 0.434 | rule       | chore: add tests for coupon stacking PAY-1440
17 | fix   | WEB-921   | fix   | fix   0.983 | classifier | Fix crash on empty wishlist (WEB-921)
18 | fix   | WEB-930   | docs  | docs  0.865 | classifier | docs search returned nothing for refund WEB-930
19 | fix   | None      | None  | fix   0.934 | classifier | checkout no longer charges twice on retry
20 | fix   | None      | feat  | docs  0.579 | llm        | add missing null check in refund handler
21 | fix   | None      | None  | fix   0.524 | llm        | search page was blank on Safari
22 | fix   | None      | None  | fix   0.993 | classifier | npe in cart svc when coupon is null
23 | feat  | SHOP-2301 | feat  | feat  0.737 | classifier | Add gift wrapping option at checkout (SHOP-2301)
24 | feat  | PAY-1502  | feat  | feat  0.837 | classifier | support net banking payments PAY-1502
25 | feat  | None      | None  | feat  0.920 | classifier | customers can now pause a subscription
26 | feat  | None      | None  | feat  0.449 | llm        | wishlists can be shared by link
27 | feat  | None      | None  | feat  0.540 | llm        | let users save more than one address
28 | feat  | None      | None  | docs  0.333 | llm        | pay later for orders above 500
29 | docs  | None      | docs  | docs  0.977 | classifier | Update README with docker steps
30 | docs  | API-81    | docs  | docs  0.923 | classifier | document the payout api (API-81)
31 | docs  | None      | fix   | docs  0.557 | llm        | fix broken link in contributing guide
32 | docs  | None      | feat  | docs  0.903 | classifier | add faq about refunds to the docs
33 | docs  | None      | None  | docs  0.861 | classifier | write down how we rotate api keys
34 | docs  | None      | None  | docs  0.718 | classifier | explain how gift cards expire
35 | chore | None      | chore | chore 0.919 | classifier | Bump lodash to 4.17.22
36 | chore | None      | feat  | docs  0.742 | classifier | tests for the new wishlist api
37 | chore | None      | chore | chore 0.817 | classifier | remove dead code from order worker
38 | chore | OPS-310   | chore | chore 0.738 | classifier | refactor invoice builder OPS-310
39 | chore | None      | feat  | chore 0.899 | classifier | add lint rule for unused imports
40 | chore | None      | None  | chore 0.551 | llm        | silence noisy logs in the test run
```

Keyword rules on the 16 prefixed subjects: 9 right (not quoted in the lesson; the widget's table will show it).

## Widget and flow spec

File: `widgets/when-not-to-use-an-llm.js` (the lesson's front matter says `widget: when-not-to-use-an-llm`). It defines one element, `<three-ways id="bench">`, and registers one flow, `commit-layers`. The lesson uses them as:

```html
<three-ways id="bench"></three-ways>
<flow-player flow="commit-layers" input-from="#bench" title="One commit through three layers"></flow-player>
```

### Where the numbers come from

Everything shown must equal what the lesson's cells print. Do as `widgets/choosing-a-model.js` does: fetch `code/_lib/commit_notes.py`, run it once in the page's Python with a small harness, and read back JSON. The harness needs the same `PREFIX`, `TICKET`, `parse`, `train`, `classify` and `route` as `code/8-building/when-not-to-use-an-llm.py` (copy those five definitions). Read back: the trained model (`counts`, `totals`, `vocab`), `KEYWORDS`, `TEST`, and the per-subject results in the table above.

For the text box, results must follow each keystroke, so port four small functions to JavaScript and compute from the model that Python trained: `words` (drop `\b[A-Z]{2,5}-\d+\b`, lower-case, `[a-z]+`), `parse`, `keyword_label` (first label in the order fix, feat, docs, chore one of whose keywords is among the words), and `probabilities` (as in `commit_notes.py`: log prior plus, for each word that is in the vocabulary, log((count + 1) / (words under the label + vocabulary size)); then exponentiate against the maximum and divide by the sum). On load, assert in the console that the JavaScript port gives the same label and the same share to 6 decimals as Python for all 40 test subjects, and show an error in the widget if it does not.

While Python loads, show "Training the classifier on 200 labelled subjects…". If Python fails, show the error and no numbers.

### The element

1. **Subject box.** A one-line text input, labelled "Commit subject". It starts with `fix(cart): crash when coupon is empty (PAY-1432)`. Under it, example buttons that fill the box:

   | Button | Subject |
   |---|---|
   | With prefix | `fix(cart): crash when coupon is empty (PAY-1432)` |
   | No prefix | `checkout no longer charges twice on retry` |
   | Trap | `add missing null check in refund handler` |
   | Not a ticket here | `npe in cart svc when coupon is null` |
   | Looks like a ticket | `fix: decode UTF-8 names in shipping label` |
   | Fits no label | `rotate leaked api key` |

   The lesson's Play text names **No prefix**, **Trap**, **Not a ticket here**, **Run all 40** and **Load the small model**. Keep those exact words.

2. **Three panels**, side by side when wide, stacked in this order when narrow. Each has a heading and one line saying what it is.

   - **Rules** · "Two regular expressions. Not a model." Shows `section:` the label and its section name from `SECTION` (fix → Fixes, feat → New, docs → Documentation, chore → Maintenance), or "no answer (no prefix)". Shows `ticket:` the id, or "none". In the subject text, underline the part each pattern matched. A third, quieter line: `keyword rules would say:` the keyword label, or "nothing". 
   - **Classifier** · "Naive Bayes, trained in this page on 200 labelled subjects. Not a language model." Four horizontal bars, one per label, with the share to 2 decimals; the top one in the accent colour. A line "threshold 0.6: kept" or "threshold 0.6: passed on". A line "words it has never seen:" with the words of the subject that are not in the vocabulary, or "none". If no word is known, say "No known word: all four labels tie at 0.25, and the first one is shown."
   - **Language model** · before loading: "Optional. SmolLM2 135M Instruct, a very small language model, runs in your browser. About 124 MB, once. What it gets wrong says little about Claude or GPT. No hosted model is called from this box." and the button **Load the small model** (use `localModel.info('chat')` for the size; show `onProgress` text while loading). After loading, three results for the current subject, each computed when the subject changes (debounce about 400 ms; cancel a run that is out of date with an AbortSignal where the API takes one):
     - `section:` by comparing next-token scores. Build this text with **no chat template**:

       ```
       Label each commit as Bugfix, Feature, Documentation or Maintenance.

       Commit: fix crash when cart is empty
       Type: Bugfix

       Commit: add apple pay to checkout
       Type: Feature

       Commit: update readme with setup steps
       Type: Documentation

       Commit: bump stripe sdk to 14.2
       Type: Maintenance

       Commit: {subject}
       Type:
       ```

       Call `localModel.next('chat', text)` and compare `logits` at the first token id of ` Bugfix`, ` Feature`, ` Documentation`, ` Maintenance` (tokenize each with a leading space and take `ids[0]`; in the author's run these were 31908, 27403, 37140, 26153). The largest wins; map Bugfix → fix, Feature → feat, Documentation → docs, Maintenance → chore. Say under it: "chosen from four allowed words by their scores".
     - `ticket:` generate with the chat template (`localModel.chatText('chat', [{role:'user', content}])`), temperature 0, at most 12 new tokens. Content: `Which ticket id is in this commit message? Reply with the ticket id only, or none.\nCommit message: {subject}`. Show the raw text it wrote, cut at `<|im_end|>`.
     - `sentence:` the same way, at most 40 new tokens. Content: `Rewrite this commit message as one short sentence for a customer, for the release notes. Reply with the sentence only.\nCommit message: {subject}`. Show the raw text.
     
     Every line in this panel carries the label "small model, live" so that nothing in it can be read as a hosted model's answer.

3. **Run all 40** button and its table. Rows and columns:

   | Tool | Section right, 16 with prefix | Section right, 24 without | Ticket right, 40 | Time for 40 on your machine |
   |---|---|---|---|---|
   | Rules (prefix and ticket patterns) | 16 | 0 (answers none) | 40 | measured |
   | Keyword rules | 9 | 8 (answers 14) | not its job | measured |
   | Classifier | 15 | 20 | cannot: an id is not on its list of labels | measured |
   | Layers, threshold 0.6 | 16 by the rule | 15 right of 17 kept, 7 passed on | 40 (always from the rule) | measured |
   | Small language model (only if loaded) | live | live | not run | measured |

   Time: wrap each tool's 40 calls in `performance.now()` and print milliseconds with a note "on your machine, this run". Print nothing for time until the button is pressed. For the small model, run the 40 section prompts in sequence with a progress count, and a Stop button.

   A threshold slider (0.25 to 0.95, step 0.05, start 0.6) above the table changes the Layers row and the "kept / passed on" line of the classifier panel. At 0.6: 17 kept, 15 right, 7 passed on. At 0.9: 8 kept, 8 right, 16 passed on. At 0.8: 13 kept, 12 right, 11 passed on. At 0.5: 22 kept, 19 right, 2 passed on.

4. **`.value`** is a JSON string of the current state, and the element fires `input` (bubbling) when the subject, the threshold or a small-model result changes:

   ```json
   {"subject": "...", "rule": {"label": null, "ticket": null}, "keyword": "feat",
    "shares": {"fix": 0.368, "feat": 0.032, "docs": 0.579, "chore": 0.022},
    "top": {"label": "docs", "share": 0.579}, "unknown": [], "threshold": 0.6,
    "lm": null}
   ```

   `lm` is `{"label", "ticket", "sentence"}` once the small model has answered for this subject, else `null`.

5. Keyboard: the box, the buttons and the slider are reachable by Tab; bars have text values; the panels are regions with labels. At 390 px the panels stack and the table scrolls sideways inside its own box.

### What the author recorded from the small model

Recorded in the preview browser on 25 December 2026 with `LA.model`, model `HuggingFaceTB/SmolLM2-135M-Instruct`, backend `webgpu`, temperature 0. Check each one and report differences; the lesson quotes only the starred one.

- Section, with the few-shot text above, all 40 test subjects: 17 right in all, 8 of the 16 with a prefix and 9 of the 24 without. Its answers in test order: `fix fix fix fix feat feat fix feat feat chore fix docs feat feat feat fix` for the first 16, then `fix fix fix fix fix fix feat fix feat feat fix fix fix fix fix feat feat fix fix fix fix fix fix fix`.
- For comparison only, not for the widget: a zero-shot question through the chat template, scored on the tokens `fix`, `feat`, `docs`, `ch`, answered `fix` for all 40 (10 right).
- Ticket, `fix(cart): crash when coupon is empty (PAY-1432)`: "The ticket id is 1432." (the prefix `PAY-` is dropped)
- ★ Ticket, `npe in cart svc when coupon is null`: "The ticket id in the commit message is 1."
- Ticket, `customers can now pause a subscription`: "The commit message is:\n\n[commit message]" then it ran out of tokens.
- Sentence, `fix(cart): crash when coupon is empty (PAY-1432)`: "Rewrite the commit message as a short sentence for the release notes." (it repeats the instruction)
- Sentence, `npe in cart svc when coupon is null`: "Rewritten commit message: npe in cart svc when coupon is null\n\nThis is a short version of the commit message."
- Sentence, `checkout no longer charges twice on retry`: "Rewritten commit message: checkout no longer charges twice on retry"

So the small model is a real language model whose section labels are about as good as the keyword rules, which invents or damages ticket ids, and which cannot write the sentence. The lesson says only that it is very small and quotes one ticket answer. If the builder's run on WebAssembly differs, report it: the walkthrough stage should then reword the optional line in Play.

### The flow `commit-layers`

Input: the element's `.value` (JSON). If it cannot be parsed or the model is not trained yet, throw `Object.assign(new Error('The classifier is still training. One moment.'), { notReady: true })`.

Drawing: the subject in a mono box at the top. Three layer boxes below it, in a column: `rule`, `classifier`, `language model`. On the right, three answer slots: `ticket`, `section`, `sentence`. An item (the commit) moves down the layers and each slot fills from the layer that answered. No code panel.

Steps, for the subject in the box:

1. Caption: "One commit arrives. It needs three answers." Slots empty. `data`: `{subject}`.
2. Caption: "The ticket pattern scans the whole subject." Highlight the matched text, or nothing. The `ticket` slot fills with the id or "none", tagged "rule". Why: "An exact value. Code finds it or says there is none." `data`: `{ticket}`.
3. Caption, if there is a prefix: "The subject starts with `fix(cart): `. The rule answers: fix." The `section` slot fills, tagged "rule". Otherwise: "No prefix at the start. The rule has no answer, and says so." The commit moves to the classifier box. `data`: `{label_by_rule}`.
4. Only without a prefix. **Ask** before drawing: q "The classifier's best label is `{top.label}` with a share of {share to 2 decimals}. The threshold is {threshold}. What happens?", choices "Its answer is kept" and "The commit is passed on", accept by `share >= threshold`. Reveal: "{share} is {at least | below} {threshold}." Then draw the four bars. `data`: `{shares, threshold}`. Do not put `shares` or `top` in step 3's `data`.
5. Only without a prefix. Kept: the `section` slot fills, tagged "classifier". Passed on: the commit moves to the language model box and the slot shows "language model, or a person". Why, when kept: "No model call was needed for the section." Why, when passed on: "A low share is the classifier saying it is not sure."
6. Caption: "The sentence for customers is new text. Only a language model can write it." The `sentence` slot shows the small model's sentence tagged "small model, live" if `lm` is present, else "written by a language model" in quiet text. Why: "It is not on any list of answers."
7. Caption: "Code puts the line together, and adds the ticket id itself." Show the assembled line: `{SECTION[label] or '?'} · [sentence] ({ticket})`, with a tag under each piece saying which layer produced it. A last line: "Language-model calls for this commit: {1 if the section came from the rule or the classifier, else 2}." `data`: `{by: {...}, model_calls}`.

Expected for **Trap** at threshold 0.6: ticket "none"; no prefix; ask with docs and 0.58, right choice "The commit is passed on"; section slot "language model, or a person"; 2 model calls. For **With prefix**: ticket PAY-1432; section fix by the rule; steps 4 and 5 skipped; 1 model call. For **No prefix**: fix 0.93, kept; 1 model call.

## Could not confirm

- **The book.** Only the table of contents of Chip Huyen's *AI Engineering* was opened. The plan names "ch. 1" as the source. The lesson attributes nothing to the book's text.
- **When the Rules of Machine Learning was first written.** The page shows only "Last updated 2025-08-25 UTC". The lesson gives no year of writing.
- **A hosted model on this task.** No key was used. The lesson states nowhere how Claude or GPT labels these subjects or writes the sentences. "A large model would copy the id correctly almost every time" is an unmeasured expectation (see C).
- **Whether the small model's outputs are the same on WebAssembly.** Recorded on WebGPU only.
- **OpenAI prices.** Not opened. The real-model cell is `llm="anthropic"`, so only Anthropic's price is quoted.
- **Thumbtack paper beyond its abstract.** The PDF was not opened. Only abstract sentences are quoted.
- **Still current?** The three case studies are dated 2024 and 2025. No newer source was found or looked for that says these systems still run as described. The cards say "reported in January 2025", "used in 2024; post updated in October 2024" and "used in 2025".

## Notes for later stages

**Shared entries added through `tools/add.py`**

- wild: `thumbtack-llm-behind-a-filter`, `slack-codemod-plus-llm`, `intercom-small-model-language-detection`.
- glossary: `classifier`, `labelled-example`, `deterministic`, `confidence-threshold`, `test-set`, `calibration`, `overfitting`, `regular-expression`. Existing terms used: `cascade`, `naive-bayes`, `baseline`, `eval`, `smoothing`.
- resources: `google-rules-of-ml`, `huyen-ai-engineering-ch1`, `thumbtack-trust-safety-llm-post`, `slack-enzyme-rtl-post`, `intercom-fin-language-detection`, `sklearn-naive-bayes`, `conventional-commits-spec`. Existing ids used in the list: `anthropic-building-effective-agents`, `thumbtack-embeddings-vs-prompting-paper`.
- The existing resource `anthropic-building-effective-agents` has the `/engineering/` URL, which now redirects to `/research/building-effective-agents`. It still opens. The lesson's front matter uses the address it resolved to.

**What's new.** No entry is proposed. Nothing in this lesson is news.

**The data, and one thing done after seeing a result.** All 240 subjects were written by the author for this lesson, in one sitting, so the training and test subjects share more vocabulary than a real repository's would. On the first run the classifier scored 23 of 24 on the free-form subjects. That looked too easy, so eight of the 24 were replaced with harder ones before anything else was written (for example `docs search returned nothing for refund WEB-930`, `npe in cart svc when coupon is null`, `pay later for orders above 500`, `tests for the new wishlist api`). The result is 20 of 24. The lesson says the subjects were written for the course. It does not say the test was hardened; a later stage may want one sentence on this in Go deeper. Real repositories will give lower numbers than these.

**The patched keywords in `d4-patch`** were chosen by the author by reading the 16 failures once. They are an honest example of the practice, not a tuned worst case.

**Cells.** `needs` chains print the needed cells' output in my local runner; I did not check whether the page hides it (the reference lesson relies on it being hidden). In the browser every cell was run with its solution: `s1-parse`, `s2-train`, `s3-route`, `s4-bill`, `d2-sweep`, `d5-guard` pass; `b1-cell`, `b2-cell`, `m1-real`, `d1-byhand`, `d3-outside`, `d4-patch`, `d6-time` run cleanly. The untouched `s1-parse` shows "Fill the ____ gap first". Go deeper cells produced no output until the `<details>` was opened.

**Wrong answers tried against the checks** (each is caught with the message written for it, unless marked): `m.group(1)` unguarded, `m.group(0)`, `m`, a fixed `'fix'`, `''` for None, `m is not None`, `t.group(1)`, `t`, `t.group(0)` unguarded · count `= 1`, `max(shares)`, `max(shares.values())`, `min(...)`, `max(shares.items(), ...)` · `share > threshold`, `share < threshold`, `share >= 0.6`, bare `share`, ticket `None`, ticket `subject` · dividing by `len(sent)`, no division, `* 1000` only, `/ len(TEST)` only · `label == ex["label"]`, `1`, `share < threshold` · `return True`, `n not in allowed`, `True`. Two raw Python errors remain and are decoded in hints: `counts[label][w] + 1` (KeyError, hint 1 of step 2) and `label >= threshold` (TypeError, hint 1 of step 3). Accepted alternatives that pass: `t.group()`, `sorted(shares, key=shares.get)[-1]`, `/ 40 * 1000`, `n in subject`.

**Step 3's side experiment** asks the reader to write `route(ex["text"], MODEL, 0.9)` in the loop and change it back. The check still passes with 0.9 in the loop, because it calls `route` itself.

**Length.** By the same count used on finished lessons (prose words from Predict to the end of Break it, including reveals and the "why" texts), the core is about 2,250 words. Finished lessons measure 1,600 to 2,100 by that count. Honest estimate for the core: 21 to 23 minutes. If it must come down, the first candidate is step 4 (move the bill to Go deeper and keep its two conclusions as a paragraph), then the optional small-model line in Play.

**Questions in the core:** four `predict-q` (one in Predict, one in The idea, one in each Break it) and one ask in the flow.

**Hand notes:** three (Play, The idea, step 3). The Play note has the crossed-out mistake.

**For the claim checker.** `In real models` has four bullets that quote A1, A2 and A3, and a right-now box with A8, A9, A10. Go deeper quotes A4, A11 and A12. The three cards rest on B1 to B14.

**For the exam.** Question 8 is the one the lesson cannot answer (no hosted model was run, no timing is printed). Question 13 is the trace. Question 3's rubric uses Go deeper ("A share is not a promise"), and question 4's uses "Patching rules by reading their failures".

**A slip to report.** While building the data I changed two files with shell commands instead of the Edit tool: six test lines in `code/_lib/commit_notes.py` (a Python one-off) and two assert lines in the script (`sed`). Both files were then finished with Edit and re-run. No other file was touched that way.
