# Claims sheet: 8-building/prompt-optimisation

Stage 1. Started 2026-12-25.

## The plan, fixed before any model run

Written on Fri Dec 25 23:39 IST 2026 (`date`), a few minutes after the task file `code/_lib/optimiser_runs.py` was first saved. At this point no model has seen any alert of this lesson, on any machine. What had been seen: the claims sheet and job files of `8-building/prompting-examples` (another task, commit labels, the same model), which is why this plan expects the model to lean towards one label and to answer in sentences when not told otherwise.

### The task

An alert from the monitoring of a web shop, one or two sentences. The model answers with one word: `page`, `ticket` or `ignore`. 36 alerts, 12 per label, written for this course and labelled by the policy in `POLICY` (the owner of the task decides what the words mean; that is the point of the lesson). Three more alerts are the examples of the `examples` edit. No line is shared between the examples, DEV and HELD.

It does not reuse the commit-label task of `prompting-examples`, the bug-title task of `prompting-clear-instructions` and `prompt-versioning`, or the support messages of `structured-output`.

### The split

Per label, the 12 alerts are shuffled with `random.Random(2026)` (one generator, labels in the order page, ticket, ignore); the first six go to DEV and the last six to HELD. The alerts were written before the seed was chosen and the seed was not tried against another. Result (ids are the label's first letter and the position in `_ALERTS`):

- DEV (18): p0 p2 p3 p4 p6 p10 · t2 t4 t5 t6 t10 t11 · i0 i1 i7 i8 i9 i11
- HELD (18): p1 p5 p7 p8 p9 p11 · t0 t1 t3 t7 t8 t9 · i2 i3 i4 i5 i6 i10

### The search space

One base prompt and four edits, each on or off: 16 candidates, numbered by a mask (role 1, policy 2, format 4, examples 8). `prompt(mask, text)` in the library builds the exact messages. Every candidate is recorded on every alert, so the page can run any search over real replies.

- role: a system message with a job title (without it the model's template adds its own default system prompt).
- policy: three lines that define the words.
- format: "Answer with one word only: page, ticket or ignore."
- examples: three solved alerts (page, ticket, ignore, in that order) and `Answer:` after the new alert.

The plan's guess, to be compared with the result: policy and one of format or examples are needed; role changes a few replies in no direction.

### The model and settings

SmolLM2-1.7B-Instruct, revision `31b70e2e869a7173562077fd711b654946d38674`, dtype q4f16, greedy, at most 12 new tokens, `tools/record.mjs` on a GitHub Actions runner (CPU). No first-step scores are recorded.

### The jobs

1. `recordings/prompt-optimisation-dev.json`: 16 candidates × 18 DEV alerts = 288 replies. Ids `m<mask>-<alert id>`.
2. `recordings/prompt-optimisation-held.json`: written only after the DEV analysis below is fixed in this file. 16 candidates × 18 HELD alerts = 288 replies, plus one hand-written prompt on all 36 alerts (36 replies), plus the DEV winner on DEV once more (18 replies) to count how many replies differ between the two runs' machines. 342 replies. Total 630.

### The metrics (functions in the library, fixed now)

- `exact`: the reply, trimmed, lower-cased and without one final full stop, equals the label. This is the specification: the code after the model looks the word up in a table.
- `first_word`: the first run of letters equals the label.
- `contains`: the label appears anywhere in the lower-cased reply.
- `cost` (Go deeper): parse with `clean`; a missed page (label page, answer anything else, including a reply that is not a word of the three) costs 5; a false page (answer page, label not page) costs 2; any other wrong answer costs 1; right costs 0. Lower is better.

A score is "right of 18" under one metric.

### The two searches

- **All of them**: score all 16 on DEV, take the highest. Ties go to the candidate with fewer edits, then to the lower mask.
- **Hill climb** (the optimiser the reader writes): start from mask 0. Each round, propose every candidate that adds one edit to the current one, score each on DEV, take the best proposal by the same tie rule, keep it only if it scores strictly higher than the current one, else stop. Calls = candidates scored (each once) × alerts in the dev set.

### Rules for what the lesson may conclude

1. The DEV table of all 16 candidates under `exact`, `first_word` and `contains` is printed in full in Go deeper, whatever it shows.
2. "The optimiser improved the prompt on DEV" is said with the two numbers: base and winner, right of 18, `exact`.
3. **Held-out decides.** For winner against base, and for any other pair the lesson compares (winner against runner-up, winner against the hand prompt), count on HELD the alerts only the first gets right (w) and the alerts only the second gets right (l). The lesson calls a difference real only if the exact two-sided sign test on (w, l) gives p < 0.05: 2 × P(X ≥ max(w, l)) for X binomial with n = w + l and p = 0.5, capped at 1. Otherwise it is written as "within noise", with w and l shown. With 18 alerts that needs at least 6 to 0, so most differences will be within noise; the lesson says that this is the size of set the reader is likely to start with.
4. **Overfitting.** For dev sizes n = 6 and n = 12: 200 random subsets of DEV (`random.Random(7)`, `sample` without replacement, in that order of n), search "all of them" on each subset with `exact`, record the winner's score on the subset as a fraction and the same candidate's score on HELD as a fraction. For n = 18 there is one subset. Reported for each n: mean dev fraction of the winner, mean held fraction of the winner, the difference (optimism), and how many different candidates won. Because DEV and HELD may differ in difficulty, the same difference averaged over all 16 candidates (no selection) is printed beside it. The lesson says "the search overfitted" only where the winner's difference exceeds the all-candidates difference; where it does not, the lesson says it did not show here. Whatever comes out is reported.
5. **The metric is the specification.** Both searches are run again with `contains` and with `first_word`. The lesson reports each winner and that winner's `exact` score on DEV and HELD. If the winner does not change, the lesson says so and the Break it experiment uses the `cost` metric instead if that changes the winner; if nothing changes the winner, the experiment shows the candidate whose `contains` and `exact` scores differ most, and says that the search did not pick it.
6. **Hand edit.** After the DEV replies are in, the author reads the DEV failures of the DEV winner (DEV only) and writes one prompt by hand, one attempt, no second version. It is recorded in the held job on DEV and HELD. It is compared with the winner on HELD by rule 3, and reported whatever it scores. The time it took to write is noted.
7. **Machines.** DEV and HELD are recorded in two runs, possibly on different CPU models. Comparisons between candidates are made within one set. A dev-to-held difference crosses two runs; the 18 repeated replies say how much that matters, and the lesson says so.
8. Nothing is tuned after HELD is seen: no edit, alert, label, metric or tie rule changes. If a label turns out to be wrong by the policy, it stays, and the sheet says so.
9. Every number is this model's on these 36 alerts. No sentence says what a larger model would do.

## Amendment 1, written Fri Dec 25 23:47 IST 2026 (`date`), before any reply was seen

The DEV job had been started; none of its output had been read. The plan above is unchanged. Added:

1. **What 18 alerts can show comes before any winner.** The lesson states, before it shows a winning prompt, the smallest paired result that passes rule 3: with nothing going the other way, 6 to 0 (p = 0.031; 5 to 0 gives 0.0625); with one alert going the other way, 8 to 1 (p = 0.039; 7 to 1 gives 0.070). These are arithmetic, computed with `sign_p` in the library, not results.
2. The same count (w, l) and p are also shown for the winner against the base **on DEV**, labelled as optimistic, because the winner was chosen for its DEV score.
3. Reported from DEV as well: the hill climb's path and its calls; how many of the 16 candidates are not distinguishable from the DEV winner by rule 3 on DEV; the mean input tokens of each candidate (from the recorder), for the cost section.
4. DSPy's own budget formula (`GEPA.auto_budget`, read in the source today) is evaluated for this lesson's sizes in a cell. That is arithmetic on a documented formula, not a run of DSPy. DSPy itself is not run anywhere in this lesson (nothing may be installed), and the lesson says so.
5. The library also defines `score`, `search_all`, `hill_climb`, `flips` and `sign_p` exactly as the plan describes them, written and tested on simulated replies (a scratch file, not in the repository) before the real ones arrived.

## Amendment 2, written Fri Dec 25 23:57 IST 2026 (`date`), before any reply was seen

1. Rule 4 said "`random.Random(7)` … in that order of n". The cell the reader runs has one `N` and makes its own generator, so each n gets a fresh `random.Random(7)`: 200 draws of `rng.sample(DEV, n)`. The script does the same. This is a clarification of the procedure, made before any result existed.
2. The reader's hill climb breaks ties between proposals by the lower mask (all proposals of one round have the same number of edits). "All of them" breaks ties by fewer edits, then lower mask, as in the plan.
3. The simulation in Go deeper ("the best of k equally good prompts": true rate 0.6, 18 inputs, 2,000 repeats, `random.Random(3)`) is not a model result. Run in a terminal today it prints 60%, 72%, 80% and 85% for k = 1, 4, 16, 64.

## DEV analysis, fixed on Sat Dec 26 00:01 IST 2026 (`date`), before the held-out job existed on any machine

Run: GitHub Actions run 51827097217. The output file says: machine "GitHub Actions runner, CPU (AMD EPYC 9V74 80-Core Processor, 4 threads)", `@huggingface/transformers 4.3.2`, model revision `31b70e2e869a7173562077fd711b654946d38674`, dtype q4f16, greedy, date 2026-12-25. 288 replies.

**Replies cut at 12 tokens: 67 of 288.** All 67 belong to the four prompts with neither `format` nor `examples` (base 18, role 16, policy 18, role+policy 15); the other twelve prompts have none. **No rule for cut replies was fixed in the plan.** The plan's metrics are applied to the stored text as it is, cut or not. This sentence was written after the count was known and before any score was computed differently; no alternative treatment was tried. Consequence to state in the lesson: for those four prompts `contains` judges the first 12 tokens only, so a label that would have come later is not seen; `exact` is unaffected, since a reply that is still going after 12 tokens is not one word.

| Mask | Prompt | exact | first_word | contains | Said page / ticket / ignore / other (by `clean`) | Right per label (page, ticket, ignore) | Cost | Mean tokens in |
|---|---|---|---|---|---|---|---|---|
| 0 | base | 0 | 0 | 0 | 0 / 0 / 0 / 18 | 0, 0, 0 | 42 | 70 |
| 1 | role | 0 | 0 | 2 | 0 / 2 / 0 / 16 | 0, 0, 0 | 42 | 72 |
| 2 | policy | 0 | 1 | 8 | 0 / 0 / 0 / 18 | 0, 0, 0 | 42 | 130 |
| 3 | role+policy | 0 | 6 | 8 | 0 / 1 / 0 / 17 | 0, 0, 0 | 42 | 132 |
| 4 | format | 5 | 5 | 5 | 0 / 1 / 17 / 0 | 0, 0, 5 | 37 | 83 |
| 5 | role+format | 5 | 5 | 5 | 0 / 1 / 17 / 0 | 0, 0, 5 | 37 | 85 |
| 6 | policy+format | 5 | 5 | 5 | 2 / 3 / 13 / 0 | 0, 1, 4 | 39 | 143 |
| 7 | role+policy+format | 7 | 7 | 7 | 10 / 8 / 0 / 0 | 4, 3, 0 | 25 | 145 |
| 8 | examples | 6 | 6 | 7 | 0 / 15 / 0 / 3 | 0, 6, 0 | 36 | 128 |
| 9 | role+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 | 130 |
| 10 | policy+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 | 188 |
| 11 | role+policy+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 | 190 |
| 12 | format+examples | 6 | 6 | 6 | 0 / 3 / 15 / 0 | 0, 1, 5 | 36 | 141 |
| 13 | role+format+examples | 7 | 7 | 7 | 0 / 10 / 8 / 0 | 0, 3, 4 | 35 | 143 |
| 14 | policy+format+examples | 8 | 8 | 8 | 0 / 16 / 2 / 0 | 0, 6, 2 | 34 | 201 |
| 15 | role+policy+format+examples | 7 | 7 | 7 | 0 / 17 / 1 / 0 | 0, 6, 1 | 35 | 203 |

Tokens for the whole DEV grid: 39,296 in, 1,409 out.

**By the plan's rules, on DEV:**

- **All of them** (`exact`): winner mask 14, policy+format+examples, 8 of 18. 288 calls.
- **Hill climb** (`exact`): base 0 → examples 6 → stop (role+examples, policy+examples and format+examples all score 6, not higher). Winner mask 8, `examples`, 6 of 18. 8 prompts scored, 144 calls. So the two searches disagree: the climb stops two edits short of the best of 16.
- Winner against base on DEV (amendment 1.2, optimistic): mask 14: 8 to 0, p = 0.0078. Mask 8: 6 to 0, p = 0.031.
- Not distinguishable from mask 14 on DEV by rule 3: 12 of the 16 prompts (every prompt that has `format` or `examples`). The four that are distinguishable are the four that never produce a single word (8 to 0).
- `first_word`: same path and same winners as `exact` (climb: examples, 6; all: mask 14, 8).
- `contains`: climb base 0 → policy 8 → stop; all: mask 2, `policy`, 8 (tie with role+policy at 8, fewer edits wins). `policy` scores **0 of 18 by `exact`**: its replies are sentences such as "I would say:\n\nTicket: Something is broken". So rule 5's first branch applies: the winner changes with the metric, and Experiment 1 uses `contains`.
- `cost`: cheapest on DEV is mask 7, role+policy+format, cost 25 with 7 right; it is the only prompt that ever gets a page right (4 of 6) and it never says ignore. Mask 14 costs 34 and never says page.
- Small dev sets, DEV side only (HELD is needed for the other half): n = 6: the winner scores 54% on its own six on average; seven different prompts won (role+policy+format 61 times, examples 39, format 39, policy+format+examples 35, role+format+examples 10, format+examples 8, policy+format 8). n = 12: 48% on average; role+policy+format 73, policy+format+examples 71, role+format+examples 24, format+examples 19, format 7, examples 4, policy+format 2.

**What the plan guessed and what happened.** The plan guessed "policy and one of format or examples are needed; role changes a few replies in no direction". Wrong on the size of everything: no prompt is good. The best scores 8 of 18, and a prompt that answers `ticket` every time would score 6 of 18 on either set, because each has six alerts per label. Nine of the twelve one-word prompts say one word 15 times or more. `role` was not a no-op: with policy+format it is the difference between 13 `ignore` and 10 `page`.

**Added after seeing DEV, so it is exploration and the lesson says so** (the comparison is defined here, before HELD):

- A constant answer as a second baseline. "Always ticket" scores 6 of 18 on DEV and on HELD by construction, with no model. On HELD the lesson compares each search's winner with it by rule 3, as a pair: w = alerts the winner gets right that are not tickets, l = ticket alerts the winner gets wrong. On DEV, mask 14 against "always ticket" is 2 to 0 (p = 0.5): within noise.

**The hand prompt** (rule 6). Written at 00:00 IST on 26 December after reading the DEV replies of mask 14 (and, since all 288 DEV replies had been printed for the analysis, with the other prompts' DEV replies in view; no HELD text was consulted beyond having written the alerts on 25 December). Diagnosis: with examples the model says `ticket`; with role+policy+format and no examples it separates page from ticket somewhat and never says ignore. So: the role as system prompt, no examples, the format line, and the policy rewritten as an ordered check that names ignore first and lists the words that mark it. The text is `HAND` in the library. Time to write: about ten minutes, not measured with a clock. One attempt; it has never been run.

**Fixed now, and not to change after HELD:**

1. The winners: all-16 under `exact` = mask 14; hill climb under `exact` = mask 8; both searches under `contains` = mask 2; cheapest under `cost` = mask 7.
2. The comparisons the lesson reports on HELD, each by rule 3: mask 14 against base; mask 8 against base; mask 14 against "always ticket"; mask 8 against "always ticket"; the hand prompt against mask 14; the hand prompt against "always ticket". Plus, as plain numbers: `exact` on HELD for mask 2; cost and right on HELD for masks 7 and 14; rule 4's table for n = 6, 12, 18; all 16 HELD scores in Go deeper.
3. The core's Code along follows the hill climb (mask 8), because that is the search the reader writes; the best of 16 (mask 14) is shown beside it. Both go to HELD.
4. What the lesson will say whatever HELD shows: on DEV the search took the score from 0 to 6 or 8 of 18; all of that gain is the model starting to answer in one word; 6 is what one fixed word scores; so the search optimised the metric it was given and produced a prompt that never pages. HELD can confirm or contradict the sizes, and the lesson reports them as they come. If on HELD a winner is "real" against "always ticket" by rule 3, the lesson says so and says DEV did not show it.
5. The hand prompt's text, and that there is no second attempt.
6. The machine check: mask 14 on DEV again (18 replies, ids `again-<alert>`), compared reply by reply with the DEV run.

The held job file `recordings/prompt-optimisation-held.json` (342 items) was generated from the library at 00:00 IST, after items 1 to 6 were decided. A script confirmed that the 18 `again-` requests are identical to the DEV job's `m14-` requests and that the DEV job still matches `prompt()` in the library (so nothing in the library's prompt builder changed between the two jobs).

## Sources and claims

**Update, 26 December 2026.** The raw pages of DSPy (home, choosing an optimizer, BootstrapFewShot family, GEPA getting started, GEPA in depth, MIPROv2, GEPA API, `gepa.py` on main), arXiv (2310.03714, 2406.11695, 2507.19457, 2606.08867), Decagon and OpenAI's prompt optimizer guide were downloaded, and every quotation used in the lesson and in the two wild cards was compared with them by script, ignoring only markup, spacing, letter case and typographic quotes and dashes. **All of them are in the pages word for word.** Quotations below that the lesson does not use were not checked again. Not reopened that day: OpenAI's deprecations page and Anthropic's pricing page (the latter was read in full on 25 December).

Two readings changed after opening the pages. (1) `gepa` is a package of its own, but the API page says only that it "is not installed by default on Python 3.15 and later"; the lesson no longer says that it must be installed separately. (2) The GEPA walkthrough gives 78.1% and 90.1% without saying which inputs they were measured on; the lesson now says so.

Every source was first opened on 2026-12-25. WebFetch returns a model-written extract, and it refused long verbatim passages, so each quotation below was asked for as a short exact quote. The arXiv listing pages gave titles, authors and dates; the abstracts were not returned in full.

### DSPy

**Khattab, Singhvi, Maheshwari, Zhang, Santhanam, Vardhamanan, Haq, Sharma, Joshi, Moazam, Miller, Zaharia, Potts, "DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines"**, arXiv 2310.03714, v1 5 Oct 2023 (the only version listed). https://arxiv.org/abs/2310.03714 ; body read at https://arxiv.org/html/2310.03714v1 (first 100,000 characters).
- Abstract: "hard-coded “prompt templates”, i.e. lengthy strings discovered via trial and error."
- Abstract: "We design a compiler that will optimize any DSPy pipeline to maximize a given metric."
- Section 3: "Signatures abstract the input/output behavior of a module." · "teleprompters optimize all modules in the pipeline to maximize a metric." (teleprompter is the paper's 2023 word for what the docs now call an optimizer)
- Section 4: "This teleprompter will simulate a teacher program (or, if unset, the zero-shot version of the program being compiled) on some training inputs" · "using the good examples as potential demonstrations"
- Section 3.3: "In DSPy, training sets may be small, potentially a handful of examples" · "we typically assume labels only for (at most) the program’s final output, not the intermediate steps." · "Metrics can be simple notions like exact match (EM) or F1"

**DSPy documentation**, https://dspy.ai/ . The site says the current version is **DSPy 3.5.1** ("PythonInterpreter improvements, faster GEPA, and MCP v2 compatibility"); PyPI's JSON (`https://pypi.org/pypi/dspy/json`) gives `info.version` 3.5.1; the GitHub releases page lists 3.5.1 on "18 Dec" and 3.5.0 on "10 Nov" (the year is not shown on that page). The documentation pages live under `/current/`; the same paths without `/current/` return only a link "Continue to the documentation".

- Home page: "Give DSPy examples and a scoring function." · "It tunes your prompts automatically until quality converges." The home page also shows a panel "Cost $2.18 · 200 examples" with 62% and 89%; it reads as an illustration, the page does not say it is a recorded run, and the lesson does not quote it.
- **Choosing an optimizer**, https://dspy.ai/current/diving-deeper/choosing-an-optimizer/ . Optimizers named: LabeledFewShot, BootstrapFewShot, BootstrapFewShotWithRandomSearch, KNNFewShot, COPRO, GEPA, MIPROv2, SIMBA, InferRules, BootstrapFinetune, BetterTogether, Ensemble.
  - "All optimizers read a numeric score per example." · "GEPA additionally needs `Prediction(score, feedback)`"
  - BootstrapFewShot: "Runs the program (or a `teacher` you supply) on training examples" · "Almost always beats zero-shot when the metric is reliable; the safe first try."
  - LabeledFewShot: "Samples up to `k` examples from the trainset" · "Reach for it as the honest baseline"
  - BootstrapFewShotWithRandomSearch: "Runs `BootstrapFewShot` `num_candidate_programs` times with different random seeds"
  - KNNFewShot: "The demos are chosen at _inference_ time, not compile time."
  - COPRO: "uses `prompt_model` to generate `breadth` candidate instructions per predictor" · "Total LM cost is roughly `breadth × depth × num_predictors`."
  - GEPA: "Evolutionary instruction search guided by reflection." · "uses `reflection_lm` to propose edits informed by that feedback" · "Wins on prompt-only optimization when you have a strong reflection LM and a feedback-shaped metric"
  - MIPROv2: "Bayesian-optimization search over the joint instruction + demo space." · "The `prompt_model` (often a stronger LM) proposes instructions; the `task_model` (your student) runs the program."
  - SIMBA: "Mini-batch SGD-flavored search." · InferRules: "After bootstrapping demos, asks a teacher LM to read them and extract `num_rules` general rules"
  - BootstrapFinetune: "Requires an LM with a `.finetune()` method" · "Treat finetune as the last lever, not the first."
  - Cost: "`.compile()` is expensive — GEPA and MIPROv2 can spend hundreds of dollars in LM calls on a single run." · "Zero-config baselines (LabeledFewShot, BootstrapFewShot) cost almost nothing." · "Search-based optimizers (BootstrapRS, MIPROv2, GEPA) cost real money." · "The economics work only when you compile once per program version and serve the saved artifact many times."
  - Overfitting: "Demo-tuning tends to overfit; instruction-tuning tends to generalize" · "A demo set learned on 50 training examples describes that specific trainset." · "if your evaluation set is small or skewed, lean toward instruction optimization."
  - The cheat-sheet table: "Just starting; no idea what helps" → `BootstrapFewShot`; "Instructions look wrong; demos look fine" → `COPRO` or `GEPA`; "Both look weak; you have budget" → `MIPROv2` or `GEPA`; "Agent / tool-use task" → `GEPA`.
- **BootstrapFewShot family**, https://dspy.ai/current/diving-deeper/bootstrap-fewshot-family/ : "The teacher runs each training example; the metric judges each completion; passing traces become demos." · "Default `max_bootstrapped_demos=4, max_labeled_demos=16` gives 4 bootstrapped + up to 12 raw, per predictor." · BootstrapRS: "Each candidate gets evaluated on `valset` (defaults to trainset)."; the signature lists `num_candidate_programs=16`.
- **MIPROv2 API page**, https://dspy.ai/current/api/optimizers/MIPROv2/ : "bootstrapping few-shot example candidates, proposing instructions grounded in different dynamics of the task" · "finding an optimized combination of these options using Bayesian Optimization" · constructor default `auto: Literal['light', 'medium', 'heavy'] | None = 'light'`, `max_bootstrapped_demos: int = 4`, `max_labeled_demos: int = 4`; `compile(student, *, trainset, teacher=None, valset=None, num_trials=None, …, minibatch: bool = True, minibatch_size: int = 35, minibatch_full_eval_steps: int = 5, …)` · "only evaluated on a minibatch of size `minibatch_size` at each trial" · "The best averaging set of prompts is then evaluated on the full validation set every `minibatch_full_eval_steps`." The page's example: `teleprompter = MIPROv2(metric=gsm8k_metric, auto="medium")` then `teleprompter.compile(dspy.ChainOfThought("question -> answer"), trainset=gsm8k.train)` and `optimized_program.save(f"optimized.json")`.
- **GEPA, getting started**, https://dspy.ai/current/getting-started/gepa-optimization/ : "We give DSPy a training set and a metric." · "Instead of just returning a score, we can tell the instruction-writing LM _why_ a prediction failed or succeeded." · "The `trainset` supplies examples for reflective prompt updates" · "Keep a final test set separate so you can evaluate the optimized program on examples that influenced neither step." · "`auto="light"` evaluates around six candidate prompts before stopping." · "When optimizing smaller models, it’s worthwhile to use a larger model as the `reflection_lm`." · the page's own run: "we saw our score climb from 78.1% to 90.1% against our full haiku metric" (student `gpt-5.4-nano`, reflection `gpt-5.4`). Code on the page: `optimizer = dspy.GEPA(metric=haiku_metric, reflection_lm=reflection_lm, auto="light", num_threads=2)` and `optimized_haiku_bot = optimizer.compile(haiku_bot, trainset=train, valset=val)`.
- **GEPA in depth**, https://dspy.ai/current/diving-deeper/gepa-in-depth/ : "maintains a population of candidate programs, scores each on a validation set" · "it samples stochastically from the per-example Pareto frontier" · "`reflection_lm` is called once per mutation to read low-scoring traces and emit a new instruction." · "Maps to `num_candidates = 6 / 12 / 18` and derives the metric-call budget from your valset size." · "On a 2-predictor / 100-example task: light ≈ 1330 calls, medium ≈ 1740, heavy ≈ 2045." · "`valset` defaults to `trainset` when not provided." · "reflection is rare and benefits from a strong LM" · "evaluation is frequent and benefits from a cheap one" · reflection minibatch: "Default `3`."
- **GEPA API overview**, https://dspy.ai/current/api/optimizers/GEPA/overview/ : "the metric should return dspy.Prediction(score: float, feedback: str)" · `def metric(gold, pred, trace=None, pred_name=None, pred_trace=None):` · "gepa is required to use dspy.GEPA." (a separate package).
- **GEPA source**, https://raw.githubusercontent.com/stanfordnlp/dspy/main/dspy/teleprompt/gepa/gepa.py (the `main` branch today, which may be ahead of 3.5.1): `AUTO_RUN_SETTINGS = {"light": {"n": 6}, "medium": {"n": 12}, "heavy": {"n": 18}}` · "Exactly one of `auto`, `max_full_evals`, or `max_metric_calls` must be provided." · "If no valset is provided, GEPA will use the trainset for both." · "In order to ensure generalization and perform well on unseen tasks, please provide separate trainset and valset." · `auto_budget(self, num_preds, num_candidates, valset_size, minibatch_size=35, full_eval_steps=5)`: `N = int(max(2 * (num_preds * 2) * log2(num_candidates), 1.5 * num_candidates))`; `total = V + num_candidates * 5 + N * M`; then `total += ((N + 1) // m + 1 + (1 if N < m else 0)) * V`.
  - **Our check of the formula**: with 2 predictors and a valset of 100 it gives 1,330, 1,740 and 2,045 for light, medium and heavy, the three numbers on the "GEPA in depth" page (run in a terminal today). For this lesson's sizes (1 predictor, valset 18) it gives 452, 780 and 1,161: our arithmetic, printed by a cell. The formula's minibatch term uses 35 although GEPA's reflection minibatch is 3; the lesson says only that this is the budget the preset allows, not what a run uses.
- An older page still in the repository, https://raw.githubusercontent.com/stanfordnlp/dspy/main/docs/docs/learn/optimization/optimizers.md : "A typical simple optimization run costs on the order of $2 USD and takes around ten minutes" · "Optimizer runs can cost as little as a few cents or up to tens of dollars" · "If you have **very few examples** (around 10), start with `BootstrapFewShot`." · "have enough data (e.g. 200 examples or more to prevent overfitting)". The live site no longer serves this path, so the lesson quotes the live pages and mentions this file only in this sheet.

### Papers on the optimisers

**Opsahl-Ong, Ryan, Purtell, Broman, Potts, Zaharia, Khattab, "Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs"** (MIPRO), arXiv 2406.11695, v1 17 Jun 2024, v2 6 Oct 2024, EMNLP 2024. https://arxiv.org/abs/2406.11695
- Abstract: "without access to module-level labels or gradients" · "a stochastic mini-batch evaluation function for learning a surrogate model of our objective" · "MIPRO outperforms baseline optimizers on five of seven diverse multi-stage LM programs" · "by as high as 13% accuracy" · "using a best-in-class open-source model (Llama-3-8B)"

**Agrawal, Tan, Soylu, Ziems, Khare, Opsahl-Ong, Singhvi, Shandilya, Ryan, Jiang, Potts, Sen, Dimakis, Stoica, Klein, Zaharia, Khattab, "GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning"**, arXiv 2507.19457, v1 25 Jul 2025, v2 14 Feb 2026; comments: "Accepted to ICLR 2026 (Oral)." https://arxiv.org/abs/2507.19457 ; body at https://arxiv.org/html/2507.19457v2
- Abstract: "natural language reflection to learn high-level rules from trial and error" · "Across six tasks, GEPA outperforms GRPO by 6% on average and by up to 20%, while using up to 35x fewer rollouts." · "GEPA also outperforms the leading prompt optimizer, MIPROv2, by over 10%"
- Section 3 / 3.1: "first evaluating them on a minibatch, and if improved, evaluating on a larger dataset." · "For each training instance, GEPA records the highest score across all candidates, forming a Pareto frontier." · Algorithm 1: "Split 𝒟train into 𝒟feedback, 𝒟pareto"
- Section 4: "Experiments use Qwen3 8B" (and GPT-4.1 Mini); six benchmarks. · "The majority of GEPA’s rollout budget is spent on validation," · "reflectively evolved instructions now demonstrate a lower generalization gap" · Figure 1 caption: "The Test-set star markers demonstrate the performance gap in a held-out set of questions."
- Appendix E.1: "We use 150 examples for training, 300 for validation, and 300 for testing." (HotpotQA) · Appendix E.3: "It costs under $500 to run all experiments" · "GEPA costs a total of $86" (the extract did not say for which runs; the lesson does not use the $86).
- Table values (not sentences; the checker should read the table): total budgets such as 6,871 rollouts for HotpotQA against 24,000 for GRPO. Not used in the lesson.

### Vendor tools

- **OpenAI, Prompt optimizer**, https://developers.openai.com/api/docs/guides/prompt-optimizer : "The dashboard prompt optimizer shut down on November 30, 2026." The page now advises "Keep your prompts in code." and to "run an evaluation with Promptfoo". **OpenAI, Deprecations**, https://developers.openai.com/api/docs/deprecations : notice "Jun 3, 2026", shutdown "Nov 30, 2026", for "Evals API and dashboard, Datasets, prompt optimizer, and graders for eval workflows".
- **Anthropic, Pricing**, https://platform.claude.com/docs/en/about-claude/pricing (read in full as Markdown, not an extract): "Claude Haiku 5.5 (for prompts up to 100,000 tokens) | $0.10 / MTok | … | $0.50 / MTok"; "Claude Fable 5.2 | $8 / MTok | … | $40 / MTok"; "The Batch API allows asynchronous processing of large volumes of requests with a 50 percent discount on both input and output tokens."

### In the wild

**Decagon**, "Optimizing GEPA for production: A test-driven approach to prompt engineering", Roy Wang, "Posted on March 25, 2026". https://decagon.ai/blog/optimizing-gepa-for-production
- "The model performs binary classification where each prediction must be justified through a chain of reasoning." (a production supervisor classifier)
- "Dataset: 600+ labeled examples" · baseline "50 training + 50 validation examples" · "All configurations were evaluated on a fixed holdout set." (size not given)
- "We evaluated GEPA across 7 hyperparameter dimensions with a fixed baseline configuration." · "Each experiment modified exactly one parameter to isolate its effect." · "This post shares what we learned from 19+ ablation experiments"
- 500 samples: "Performance drops 2%, compute increases 10×, prompts balloon 75% longer" · 20 samples: "Peak performance, minimal compute (~60 LLM calls)"
- "GEPA has a tendency to overfit to training examples by encoding edge cases into increasingly verbose prompts." · "Length constraints act as regularization." · "Unconstrained GEPA can produce prompts exceeding 5,000 characters." · "4× prompt compression (5,000 → 1,000 chars)" · "Minimal performance impact (only 0.8% degradation)"
- Reflection model: GPT-4o-mini "No change (65 chars)"; "+5–6% improvement" for the frontier models · "the reflection model is only called ~10-20 times during optimization"
- Their caveat: "This is also unique to our problem where around 20 examples have sufficient diversity to lead improvement."

**Nubank**, Gupta, Rossell, Alcobaça, Lima Pacheco, Baptista de Lima, Tang, Rabachini, Moneda, Fei, Silva, Ramanath, "Building Customer Support AI Agents at 100M-User Scale: An Evaluation-Driven Framework", arXiv 2606.08867, v1 7 Jun 2026, v2 13 Jun 2026, accepted to KDD '26. https://arxiv.org/abs/2606.08867 ; body at https://arxiv.org/html/2606.08867v2
- Abstract: "at Nubank - a company with 100m+ users." · "rigorous LLM judge evaluation with measured inter-rater agreement and GEPA optimization for consistency" · "systematic human-in-the-loop prompt iteration"
- §4.4: "where domain experts iterate on individual modules, producing a sequence of candidate versions" · "the team traces the failure to the responsible prompt component, applies a targeted fix, and re-evaluates." · "Fixes are surgical: modifying one routine step does not require re-testing the entire prompt."
- §5.2: GEPA was used "to automatically refine the eval instructions." · "We ran GEPA with auto=light (approximately 500 iterations)" · data split "using a 40%/30%/30% ratio."
- §6.1: "raising accuracy from a manual baseline of 58.07 to 73.01" · "Final performance results reported were measured on the held-out test set."
- The paper does not say why the agents' own prompts were edited by people and not by an optimiser. The card says what they did and does not supply a reason.

The pair: Decagon ran an optimiser on a production classifier's prompt and found that more data and more rounds made the prompt longer and worse; Nubank kept people editing the agents' prompts and gave the optimiser one narrow job, the judge's instructions, scored on a held-out split.

### Statistics used

The sign test is standard arithmetic on a fair coin: for w and l disagreements, p = 2 × P(X ≥ max(w, l)) with X binomial(w + l, 0.5), capped at 1. No source is cited for it; the lesson derives it in Go deeper and a cell computes it.

## Widget and flow spec

File: `widgets/prompt-optimisation.js`. It defines the element `<prompt-optimiser>` and registers the flow `prompt-search`. No model is loaded. Everything shown is the recording and must be labelled so.

### Data

Load `code/_lib/optimiser_runs.py` the way `widgets/prompting-examples.js` loads its library (fetch the file, run it in Pyodide, read the values out as JSON), or copy the constants into the widget with identical strings. Needed: `BASE`, `ROLE`, `POLICY`, `FORMAT`, `SHOTS`, `EDITS`, `ABOUT`, `DEV`, `HELD` (18 items each: `id`, `text`, `label`), `RUNS` (16 masks × 36 alert ids: `reply`, `input`, `output`, `ended`), `MODEL`, `MACHINE`. Re-implement in JavaScript exactly, or call the Python:

- `editsOf(mask)`, `name(mask)` (`base`, or the edit names joined with `+`), `prompt(mask, text)` (the messages list).
- Metrics: `exact` (trim, lower-case, drop one final full stop, equal to the label), `first_word` (first run of letters a to z of the trimmed lower-cased reply equals the label; the Python uses `str.isalpha`, and the recorded replies are ASCII), `contains` (label is a substring of the lower-cased reply).
- `score(mask, alerts, metric)`, `hillClimb(alerts, metric)` and `searchAll(alerts, metric)` with the tie rules of the library, `flips(a, b, alerts, metric)`, `signP(w, l)`.

### `<prompt-optimiser id="opt">`

- A header line, always visible: "Recording: SmolLM2-1.7B-Instruct on a GitHub Actions machine (CPU), <date from MODEL>, greedy, at most 12 new tokens. Not Claude or GPT."
- **Controls**
  - **Counts as right**: three buttons, `the whole reply is the word` (exact, default), `the first word` (first_word), `the word appears` (contains).
  - **Dev alerts**: `6`, `12`, `18` (default 18). With 6 or 12 a button **Other 6** / **Other 12** draws another subset: subset number k (starting at 0) is `DEV` shuffled by a small seeded generator written in the widget (document it in a comment; it need not match Python's), first n taken. The subset in use is listed by id.
  - **Search**: `add one edit at a time` (hill climb, default), `score all 16`.
  - **Run the search** (primary button).
- **The base prompt and the four edits**, as text: the base line, then four rows with the edit's name, its text (`ROLE`, `POLICY`, `FORMAT`, and the three `SHOTS`) and its `ABOUT` line.
- **After Run**: a table of the prompts that were scored, in the order they were scored, each with its name, "right n of N" as a number and a bar, and for the hill climb the round it was proposed in and whether it was kept. The winner is marked with the accent colour and the word "winner". Under it: "prompts scored: k · model calls this stands for: k × N = …" and, for the hill climb, "all 16 would be 16 × N".
- **A fixed word, on every bar**: a thin mark at the score of the best fixed answer on the alerts in use (the largest count of one label among them: 6 for the full 18; compute it for a subset), labelled once "one fixed word: k of N". Under the table, for the winner: "**what it said**: page a · ticket b · ignore c · not one of the words d" (as `said()` in the library), and "against a fixed '<most common label>': w to l, p = …, real / within noise" (as `flips_fixed`; with a tie between labels use the first in the order page, ticket, ignore).
- **The winner's replies**: N rows (alert text, label, the reply as recorded in quotes, tick or cross with an accessible label). Clicking a prompt row in the table shows that prompt's replies instead.
- **Open the held-out set** (enabled after a run; before that it is disabled with the title "Run the search first"): shows, for the base prompt and the winner, right of 18 on HELD under `exact` whatever metric the search used (say so: "scored the way production reads the reply: the whole reply must be the word"), the counts "w to l" for winner against base on HELD, p from `signP`, and the verdict "real" (p < 0.05) or "within noise". Beside it the same line for the dev alerts in use, labelled "the search chose on these, so this is optimistic". Changing any control hides the held-out panel again and requires a new run.
- `value`: a JSON string `{"metric": "exact"|"first_word"|"contains", "n": 6|12|18, "subset": k, "search": "climb"|"all", "ran": true|false}`. Fires `input` (bubbling) on every control change and on Run. The first click counts as play.
- Narrow layout (under 560 px): controls wrap; table rows stack name above bar; reply rows stack alert, then "label · said", then the mark.

### Flow `prompt-search`

Input: the `value` of `#opt` (defaults: exact, 18, subset 0, climb, when there is no value). If `ran` is false: throw `Object.assign(new Error('Press "Run the search" above first.'), { notReady: true })`. For `search: "all"` the flow still shows the hill climb on the same alerts and metric, and its last step compares it with the best of all 16.

Layout, wide: the current prompt as a column of five chips on one side (base, role, policy, format, examples; the ones in the current prompt bright, the others dim), the proposals of the round as a row of boxes on the other side, each with its name and a bar "n of N", and a counter "calls: …" in a corner. Narrow: chips in one wrapped row on top, proposals stacked under it. Stable ids: `chip-<edit>`, `prop-<mask>`, `calls`, `best`.

Steps:

1. Caption "Start: the base prompt, scored on N alerts." Bar for mask 0. Calls N. `data`: `{prompt: name(0), right, calls}`.
2. For each round r of the hill climb:
   a. Caption "Round r: propose every prompt with one more edit." The proposal boxes appear without scores. `data`: `{proposals: [names]}`.
   b. Caption "Score each proposal on the same N alerts." Bars fill; the counter rises by proposals × N. `data`: `{scores: {name: right}, calls}`. **In round 1 only, ask before drawing**: "Four proposals, N alerts each. How many model calls does this round add?" kind number, accept 4 × N, reveal "4 × N = …: each proposal is run on every alert."
   c. If the best proposal is strictly better: caption "Keep <name>: <a> beats <b>." Its chip lights, the other proposal boxes fade. Else: caption "Stop: the best proposal scores <a>, no better than <b>." `why` on a stop: "An edit that adds nothing is not kept. The prompt stays short."
3. Caption "The search is over: <winner>, <a> of N on the alerts it was chosen on. Calls: …" `data`: `{winner, right, calls, all16: 16 × N}`.
4. **Ask before drawing**: "The winner scored <a> of N on the alerts the search used (<share>%). On 18 alerts the search never saw, is its share right higher, lower or the same?" choices `higher`, `lower`, `the same`; accept whichever is true for this input (compare a / N with the held-out share by `exact`); reveal "<h> of 18 (<share>%) on the held-out alerts, scored by the whole-reply rule." Then draw two bars, dev and held-out, for base and winner, with "w to l, p = …, real / within noise" from `flips` and `signP` on HELD. Caption "The held-out set decides." `data`: `{dev: {...}, held: {...}, w, l, p}`. Do not put the held-out numbers in the `data` of step 3.

Numbers to verify for the default input (exact, 18, hill climb) are listed under "Numbers and outputs quoted in the prose".

### Element names used in the lesson

`<prompt-optimiser id="opt"></prompt-optimiser>` and `<flow-player flow="prompt-search" input-from="#opt" …>`. Front matter: `widget: prompt-optimisation`.

### What was built, and where it differs from the spec (26 December 2026)

- The box reads the recording through Python and does the searching in JavaScript. The port was compared with the Python on 243 searches (three metrics, 81 dev sets each: 40 of six, 40 of twelve, all 18) and 190 sign tests: 0 differences.
- **Fixed word on a tie.** The spec takes the first label in the order page, ticket, ignore. The box takes the label the prompt itself says most, then that order. All labels tie on the full sets, and the lesson compares with `ticket`; the spec's rule would have shown 6 to 6 against `page` for a prompt that says `ticket` every time, and hidden that it is a fixed word.
- The held-out panel also shows winner against the fixed word. When the difference is real in the losing direction it says "real, and worse".
- Subsets come from the page's own generator (mulberry32), so they are not the subsets of Experiment 2.
- In the flow, the dev bars use the search's metric and the held-out bars use `exact`; both are labelled.

## Machine check, done first (26 December 2026)

18 of 18 `again-` replies are identical to the dev run's `m14-` replies, in text and token counts. Dev ran on an AMD EPYC 9V74, held-out on an AMD EPYC 7763. What it supports: setting mask 14's dev and held-out scores side by side. What it does not: it is one prompt of 16, and its replies are one word each (`ticket` 16, `ignore` 2), so it says nothing about the four prompts that answer in sentences. All comparisons between two prompts stay inside one set. The dev-to-held gap (rule 4 only) crosses the two runs, and the lesson says so.

**Embedded against recorded**: 612 replies (16 × 36, and the hand prompt on 36) compared by script with the two files, on text, tokens in, tokens out and ended: 0 differences.

**Cut at 12 tokens**: dev 67 of 288; held-out 70 of 288 (base 18, role 15, policy 18, role+policy 18, `examples` 1); hand prompt 0 of 36; repeats 0 of 18. In the grid of 576: 137.

## HELD analysis, by the rules fixed above

| Mask | Prompt | exact | first_word | contains | Said page / ticket / ignore / other | Right per label | Cost |
|---|---|---|---|---|---|---|---|
| 0 | base | 0 | 0 | 0 | 0 / 0 / 0 / 18 | 0, 0, 0 | 42 |
| 1 | role | 1 | 1 | 1 | 0 / 2 / 0 / 16 | 0, 1, 0 | 41 |
| 2 | policy | 0 | 0 | 5 | 0 / 0 / 0 / 18 | 0, 0, 0 | 42 |
| 3 | role+policy | 0 | 6 | 6 | 0 / 0 / 0 / 18 | 0, 0, 0 | 42 |
| 4 | format | 5 | 5 | 5 | 1 / 2 / 15 / 0 | 0, 1, 4 | 38 |
| 5 | role+format | 5 | 5 | 5 | 1 / 2 / 15 / 0 | 0, 1, 4 | 38 |
| 6 | policy+format | 4 | 4 | 4 | 2 / 2 / 14 / 0 | 0, 1, 3 | 40 |
| 7 | role+policy+format | 10 | 10 | 10 | 8 / 10 / 0 / 0 | 5, 5, 0 | 15 |
| 8 | examples | 6 | 6 | 6 | 0 / 17 / 0 / 1 | 0, 6, 0 | 36 |
| 9 | role+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 |
| 10 | policy+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 |
| 11 | role+policy+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 |
| 12 | format+examples | 9 | 9 | 9 | 0 / 3 / 15 / 0 | 0, 3, 6 | 33 |
| 13 | role+format+examples | 6 | 6 | 6 | 0 / 8 / 10 / 0 | 0, 3, 3 | 36 |
| 14 | policy+format+examples | 7 | 7 | 7 | 0 / 16 / 2 / 0 | 0, 6, 1 | 35 |
| 15 | role+policy+format+examples | 6 | 6 | 6 | 0 / 18 / 0 / 0 | 0, 6, 0 | 36 |

The comparisons fixed in item 2 of "Fixed now":

| On HELD, `exact` | w to l | p | By rule 3 |
|---|---|---|---|
| mask 14 against base | 7 to 0 | 0.016 | real |
| mask 8 against base | 6 to 0 | 0.031 | real |
| mask 14 against always `ticket` | 1 to 0 | 1 | within noise |
| mask 8 against always `ticket` | 0 to 0 | 1 | within noise |
| hand prompt against mask 14 | 0 to 1 | 1 | within noise |
| hand prompt against always `ticket` | 0 to 0 | 1 | within noise (it is a fixed `ticket`) |

Mask 2 by `exact` on HELD: 0 of 18. Masks 7 and 14 on HELD: 10 right at cost 15; 7 right at cost 35. The hand prompt answered `Ticket` to all 36: 6 of 18 on each set.

Rule 4 (winner's share on its own dev alerts, the same prompts on HELD): n = 6: 54% and 40%, 7 winners; n = 12: 48% and 45%, 7 winners; n = 18: 44% and 39%, 1 winner. Over all 16 prompts with no choosing, dev minus held is −1 point. The winner's gap is larger at each n, so by the rule the search overfitted; at n = 18 the gap is one alert.

**Conclusion.** Both searches beat the base prompt on alerts they never saw. Neither can be told from a program that prints one word. What held up is the format of the reply.

**Noticed afterwards, no rule fixed** (the lesson labels it so): mask 7 has the highest held-out score (10) and mask 12 the second (9), and neither search picked them; mask 7 against mask 14 on HELD is 5 to 2 (p = 0.45), against always `ticket` 5 to 1 (p = 0.22).

## Numbers and outputs quoted in the prose

All come from the tables above, from the cells, or from `code/8-building/prompt-optimisation.py`, which asserts the ones the core quotes. Others: 288 = 16 × 18; 144 = 8 × 18; 452 / 780 / 1,161 and 1,330 / 1,740 / 2,045 from the budget formula; 60 / 72 / 80 / 85% from the simulation; 39,296 tokens in and 1,409 out, $0.0046, $0.13 for 500 alerts, $8.05 for 1,000 prompts on 500 alerts at $0.10 and $0.50 per million. Default flow (exact, 18, climb): calls 18, 90, 144; question 1 answer 72; question 2 answer "the same" (6 of 18 on both).

## Could not confirm

- Which inputs DSPy's 78.1% and 90.1% were measured on. The page does not say; the lesson says so.
- The size of Decagon's holdout set. Not given in the post; the card says so.
- Why Nubank did not optimise the agents' prompts. Not stated; the card marks it as our reading.
- Whether the two processors would agree on the longer replies. Only one-word replies were repeated.
- That `gepa.py` on `main` equals the released 3.5.1. The formula gives the three numbers in the released documentation.
- The time the hand prompt took ("about ten minutes") was not measured with a clock.

## Notes for later stages

- Core prose was cut on 26 December to fit 15 to 20 minutes. The exam's question 6 was made specific to the best of 16.
- `content/curriculum.json` was not touched: `tools/index.py` still has to be run.

## Browser list

No page was opened in a browser. Check in a real page, at about 1,200 px and at 390 px:

1. The box: "Starting Python…" gives way to the settings; no sideways scroll at 390 px; rows stack name, count, bar, then round.
2. Run with the defaults: 8 rows, winner `examples`, 6 of 18, 144 calls, against a fixed "ticket" 0 to 0. Open the held-out set: 6 to 0 against base, 0 to 0 against "ticket". Focus moves to the panel's heading.
3. `score all 16`: winner `policy+format+examples`, 8 of 18; held-out 7, 7 to 0 and 1 to 0.
4. `the word appears`: winner `policy`, 8 of 18; held-out 0 of 18, and against the fixed word "real, and worse".
5. Dev alerts 6 and "Other 6": the button appears, the ids change, the winner changes, the held-out panel closes. Before a run its button is disabled.
6. Keyboard only: every control and every prompt row is reachable, focus is visible, choosing a row changes the list of replies and keeps focus on the row.
7. The flow before a run says to press "Run the search". After a run: both questions work, the chips and the proposal rows do not overlap, long names fit at 390 px, the numbers of the held-out step are not in the data of the step before, and reduced motion shows still frames.
8. Play ticks on the first click in the box, not when the recording loads.
9. The summary note and the three hand notes: no text runs out of its frame in the handwriting font.
10. The wide tables of "In real models" scroll inside their own frame on a phone. The formula of the sign test renders.
11. All 13 cells run in the page (7 have a check). They pass in terminal Python.
