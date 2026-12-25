# Claims sheet: 8-building/prompting-examples

Stage 1, written 2026-12-25. Every source below was opened on that date. Vendor doc pages were read as Markdown by adding `.md` to the address. Papers: the arXiv abstract page for title, authors, dates and abstract; the ar5iv HTML rendering (`ar5iv.labs.arxiv.org/html/<id>`) for the body. ar5iv drops some mathematical symbols, so no quotation below crosses a formula.

## The measurement: what was fixed, when, and what had been seen

Times are IST on 25 December 2026. They are approximate: each is the `date` output of the nearest shell call before or after the step, and can be a few minutes off. The order of the steps is exact.

| Time | What happened |
|---|---|
| about 14:29 | **Plan written before any model was run** (scratch file `prereg.md`): task, sets by index, prompt, scoring rule, variants. Seen at that point: the texts and labels in `code/_lib/commit_notes.py`. No model output on this task |
| 14:30 to 14:37 | First look, on PROBE only: the two 135M models and the 1.7B model (see "Every variant tried") |
| 15:21 | **Amendment 1**, before any DEV or HELD run: fewer variants (the machine was short of disk and memory), and the prompt format to be chosen on PROBE, because the first format broke at eight examples. The amendment lists every PROBE result seen by then |
| 15:25 to 15:30 | Three format runs on PROBE at eight examples |
| 18:05 | **Format rule applied as written**, before any DEV run |
| about 18:39 | DEV started in the browser: k0 and k2 only, then stopped because free disk fell to 306 MB |
| about 19:02 | **Amendment 2**: all runs move to a GitHub Actions runner (CPU). It lists what had been seen: k0 15, k2 27 in the browser |
| 19:08 to 20:09 | DEV on the runner, 451 requests (file times of the output) |
| before 23:07 | DEV analysis fixed in writing (next section) |
| 23:07 to 23:34 | HELD on the runner, 168 requests, once |

**The sets**, by index in `code/_lib/commit_notes.py`, fixed at 14:29 and not changed:

- POOL = `TRAIN[0:120]`: examples come only from here.
- PROBE = `TRAIN[120:160]`, 40 subjects, ten per label: used to choose the model and the prompt format. Not in the lesson's library.
- DEV = `TRAIN[160:200]`, 40 subjects, ten per label: the set the lesson reports and the reader scores.
- HELD = `FREEFORM` (`TEST[16:40]`), 24 subjects, six per label: run once at the end for the variants named in amendment 1.

**The scoring rule**, fixed at 14:29: greedy decoding, at most 4 new tokens (the harness also stops once the first word is complete). The predicted label is the first run of letters in the lower-cased reply. It is right when it equals the label in the file. A first word that is not one of the four labels is wrong, and counted as "not a label".

**The format rule**, fixed at 15:21: of three formats at eight examples on PROBE, take the one with the fewest replies that are not labels; ties go to the higher score.

## DEV analysis, fixed on 25 December 2026, before 23:07 IST (the held-out run was started at 23:07)

Machine for every number below: a GitHub Actions runner, CPU (the output file says "AMD EPYC 9V74 80-Core Processor, 4 threads"), `@huggingface/transformers 4.3.2`, model revision `31b70e2e869a7173562077fd711b654946d38674`, dtype q4f16, greedy, at most 4 new tokens. 451 requests, all ended before the limit. Scored by `score()` in `code/_lib/example_runs.py`, with the rule fixed at 14:29.

| Variant | Right of 40 | Said fix / feat / docs / chore / other | Right per label (fix, feat, docs, chore) | Tokens, first request |
|---|---|---|---|---|
| k0 | 15 | 4 / 31 / 1 / 4 / 0 | 4, 10, 1, 0 | 60 |
| k2 | 25 | 6 / 14 / 13 / 6 / 1 | 6, 9, 9, 1 | 105 |
| k4 | 26 | 11 / 21 / 4 / 4 / 0 | 10, 10, 2, 4 | 156 |
| k8 | 25 | 11 / 24 / 5 / 0 / 0 | 10, 10, 5, 0 | 247 |
| fix_last | 30 | 13 / 17 / 5 / 5 / 0 | 10, 10, 5, 5 | 247 |
| chore_last | 33 | 9 / 14 / 9 / 8 / 0 | 8, 10, 8, 7 | 247 |
| fix8 | 19 | 23 / 14 / 3 / 0 / 0 | 10, 6, 3, 0 | 246 |
| varied | 30 | 12 / 17 / 9 / 2 / 0 | 10, 10, 8, 2 | 255 |
| policy | 16 | 3 / 34 / 3 / 0 / 0 | 3, 10, 3, 0 | 130 |
| policy_k8 | 36 | 10 / 14 / 10 / 6 / 0 | 10, 10, 10, 6 | 317 |
| rotated | 15 | 0 / 35 / 4 / 1 / 0 | 0, 10, 4, 1 | 247 |

The one reply that is not a label: k2 answered `base` to "bump base image to debian 12". In k0 four replies are `Chore` with a capital, which the rule lower-cases; none of the four is right.

**What the lesson will say from DEV**, written down before HELD:

1. Examples helped on this model and set: 15 with none, 25 or 26 with two, four or eight in the first order. More examples after the first two did not raise the score.
2. Two examples (one fix, one feat) took docs from 1 right to 9 right although no example was docs; four examples, which add a docs and a chore example, took docs back to 2. The lesson reports this and says it has no explanation.
3. Order alone, same eight examples: 25, 30, 33. A spread of 8 inputs of 40. In the first order the model never said chore; with the two chore examples last it said chore 8 times. Three orders only: the six shuffles of the first plan were cut for machine reasons, so the lesson does not claim a rule such as "the last label wins" from them. (fix_last said fix 13 times against 11 and 9: a small lean.)
4. Balance: eight fix examples gave 23 replies of fix where 10 are fix, and 19 right.
5. "varied" scored 30 against 25 for the plain eight. That difference is smaller than the spread from order (8), so the lesson does not claim that the varied set is better. This contradicts nothing in the plan, but it is not the clean win for variety that vendor advice would suggest.
6. Words against examples: policy alone 16 (no better than 15), examples alone 25, both 36. Neither change alone explains the 36.
7. Wrong labels: 15, the same count as no examples, and the model never said fix. On this model and set, correct labels mattered (25 against 15), which is not what Min et al. report for their models; the lesson says both.
8. The plan expected the first order (labels taking turns) to be the neutral one. It was the worst of the three. Stated in the lesson.

**Extra, not in the first plan, done after the DEV replies were seen** (so it is exploration, and the lesson says so): calibration with the "N/A" request. Taking the highest of the four first-step scores gives the same label as the reply for k4 onwards (k0 37 of 40, k2 39 of 40, because of `Chore` and `base`). Subtracting each variant's N/A scores before taking the highest changes right-of-40 as follows: k0 16 to 20, k2 26 to 29, k4 26 to 31, k8 25 to 31, fix_last 30 to 35, chore_last 33 to 33, fix8 19 to 27, varied 30 to 30, policy 16 to 27, policy_k8 36 to 34, rotated 15 to 21. The lesson's library carries the scores for four variants (k8, fix8, policy, policy_k8).

**HELD**, to be run once now, for k0, k4, k8, fix_last, chore_last, policy, policy_k8. Whatever it gives goes into Go deeper as a table beside DEV. The core of the lesson is not changed after it.

## Note added at 23:07 IST (`date` printed 23:07:53), after the section above was fixed

The last line of the section above says the core is not changed after HELD. That promise is withdrawn, on the orchestrator's instruction: DEV was used to choose, so its numbers are optimistic. If a statement in the core does not hold on HELD (a ranking flips or a gap disappears), the core says so at the place it makes the claim. If it holds, the core says in one sentence that it was repeated on unseen subjects. No DEV number changes. The held-out run is GitHub run 51823053160.

## Held-out results, written 25 December 2026, between 23:35 and 23:37 IST (from `date`)

One run, 168 requests, none cut off. Machine: GitHub Actions runner, CPU "AMD EPYC 7763 64-Core Processor, 4 threads", the same library, model revision and settings as DEV. DEV was made on an "AMD EPYC 9V74". So conditions are compared only within HELD, and that comparison is set beside the same one within DEV. No DEV count is subtracted from a HELD count.

| Variant | DEV, right of 40 | HELD, right of 24 | HELD said fix / feat / docs / chore / other | HELD right per label (of 6 each) |
|---|---|---|---|---|
| k0 | 15 | 8 | 2 / 20 / 1 / 1 / 0 | 1, 6, 1, 0 |
| k4 | 26 | 15 | 7 / 12 / 3 / 2 / 0 | 5, 6, 2, 2 |
| k8 | 25 | 15 | 6 / 14 / 4 / 0 / 0 | 5, 6, 4, 0 |
| fix_last | 30 | 15 | 9 / 8 / 4 / 2 / 1 | 5, 6, 3, 1 |
| chore_last | 33 | 18 | 6 / 10 / 5 / 3 / 0 | 5, 6, 4, 3 |
| policy | 16 | 10 | 2 / 19 / 2 / 1 / 0 | 1, 6, 2, 1 |
| policy_k8 | 36 | 19 | 6 / 8 / 7 / 3 / 0 | 5, 6, 5, 3 |

The one reply that is not a label: fix_last answered `lodash` to "Bump lodash to 4.17.22".

The fixed statements, one by one:

1. **Examples helped; more after the first few did not.** Held. Within HELD: 8 with none, 15 with four, 15 with eight (within DEV: 15, 26, 25). k2 was not run on HELD.
2. **Docs went 1, 9, 2 with zero, two and four examples.** Cannot be tested: k2 was not run on HELD. For what was run, docs right is 1 of 6 with none and 2 of 6 with four, which does not contradict it.
3. **Order alone moves the score.** Held in direction, smaller in size, and too few inputs to say how big. Within HELD the three orders give 15, 15, 18: a spread of 3 of 24 (within DEV 25, 30, 33: 8 of 40). chore_last is the best order in both sets. In the first order chore is never said in either set (0 of 40, 0 of 24); with chore last it is said 3 times in HELD, all 3 right (DEV: 8 times, 7 right). The fix_last lean (fix said 9 times against 6 and 6) is in the same direction as on DEV.
4. **Eight fix examples.** Not run on HELD.
5. **varied against the plain eight.** Not run on HELD.
6. **Words against examples.** The ranking held: within HELD none 8, words 10, examples 15, both 19 (within DEV 15, 16, 25, 36). "Words alone changed almost nothing" held roughly: 2 of 24. **What did not hold** is the stronger reading, that the words only worked once the examples were there. Within DEV the two gains were 1 and 10 and the joint gain 21, far more than their sum. Within HELD they are 2 and 7 and the joint gain 11, close to their sum of 9. So on HELD the two changes look roughly additive. The gap between both and examples alone is 11 within DEV and 4 within HELD; against each set's own order spread (8 and 3) both are just past it. The core says this where it makes the claim.
7. **Wrong labels.** Not run on HELD.
8. **The first order was the worst of the three.** Did not hold: within HELD it ties with fix_last at 15. chore_last is best in both. The core does not say "worst"; it gives the three numbers, and the HELD numbers beside them.

Changes made to the lesson because of HELD: one paragraph in the core after step 4 (the HELD numbers, and that the "only together" reading did not repeat), the wording of the fourth bullet after step 4, the fifth bullet under "In real models", the interview answer on two changes at once, and a Go deeper section with a checked cell. No DEV number changed.

## Sources and claims

### Papers

**Brown et al., "Language Models are Few-Shot Learners"**, arXiv 2005.14165, v1 28 May 2020, v4 22 July 2020. 31 authors, first Tom B. Brown, last Dario Amodei. https://arxiv.org/abs/2005.14165
- Abstract: "For all tasks, GPT-3 is applied without any gradient updates or fine-tuning, with tasks and few-shot demonstrations specified purely via text interaction with the model."
- Abstract: "we train GPT-3, an autoregressive language model with 175 billion parameters"
- Abstract, the limit: "we also identify some datasets where GPT-3's few-shot learning still struggles"
- Section 1: "(a) “few-shot learning”, or in-context learning where we allow as many demonstrations as will fit into the model’s context window (typically 10 to 100), (b) “one-shot learning”, where we allow only one demonstration, and (c) “zero-shot” learning, where no demonstrations are allowed and only an instruction in natural language is given to the model."
- Section 2: "Few-Shot (FS) is the term we will use in this work to refer to the setting where the model is given a few demonstrations of the task at inference time as conditioning [RWC+19], but no weight updates are allowed."
- Section 2, on zero-shot: "In some cases it may even be difficult for humans to understand the format of the task without prior examples, so this setting is in some cases “unfairly hard”."
- Section 1, the careful wording about "learning": "These terms are intended to remain agnostic on the question of whether the model learns new tasks from scratch at inference time or simply recognizes patterns seen during training"
- Figure 1.3 caption: "While zero-shot performance improves steadily with model size, few-shot performance increases more rapidly, demonstrating that larger models are more proficient at in-context learning."
- Section 3.4, a case with no gain: "On Winograd GPT-3 achieves 88.3%, 89.7%, and 88.6% in the zero-shot, one-shot, and few-shot settings, showing no clear in-context learning"

**Zhao, Wallace, Feng, Klein, Singh, "Calibrate Before Use: Improving Few-Shot Performance of Language Models"**, arXiv 2102.09690, v1 19 Feb 2021, v2 10 June 2021, ICML 2021. https://arxiv.org/abs/2102.09690
- Abstract: "the choice of prompt format, training examples, and even the order of the training examples can cause accuracy to vary from near chance to near state-of-the-art."
- Abstract: "this instability arises from the bias of language models towards predicting certain answers, e.g., those that are placed near the end of the prompt or are common in the pre-training data."
- Section 4: "LMs are biased towards outputting answers that are (1) frequent in the prompt (majority label bias), (2) towards the end of the prompt (recency bias), and (3) common in the pre-training data (common token bias)."
- Section 4: "The majority label bias also explains why we frequently observe a drop in accuracy when moving from 0-shot to 1-shot—we found that the drop is due to the model frequently repeating the class of the one training example."
- Section 4: "Moreover, the recency bias can outweigh the majority label bias, e.g., the “P P P N” training set leads to nearly 90% of predictions being Negative"
- Section 3: "The variance remains high even when we use 16 training examples."
- Models: "We run our experiments on three sizes of GPT-3 (2.7B, 13B, and 175B parameters) as well as GPT-2 (1.5B parameters)."
- Abstract, the method: asking for a prediction on "a content-free test input such as "N/A"" and fitting "calibration parameters that cause the prediction for this input to be uniform across answers."

**Lu, Bartolo, Moore, Riedel, Stenetorp, "Fantastically Ordered Prompts and Where to Find Them: Overcoming Few-Shot Prompt Order Sensitivity"**, arXiv 2104.08786, v1 18 Apr 2021, v2 3 Mar 2022, ACL 2022. https://arxiv.org/abs/2104.08786
- Abstract: "the order in which the samples are provided can make the difference between near state-of-the-art and random guess performance"
- Abstract: "it is present across model sizes (even for the largest current models), it is not related to a specific subset of samples, and that a given good permutation for one model is not transferable to another."
- Section 3: "a specific permutation’s performance may drop from 88.7% to 51.6% by changing the underlying model from GPT2-XL (1.5B) to GPT2-Large (0.8B)."
- Models: "four different sizes of GPT-2 (0.1B–1.5B)" and GPT-3.

**Min, Lyu, Holtzman, Artetxe, Lewis, Hajishirzi, Zettlemoyer, "Rethinking the Role of Demonstrations: What Makes In-Context Learning Work?"**, arXiv 2202.12837, v1 25 Feb 2022, v2 20 Oct 2022, EMNLP 2022. https://arxiv.org/abs/2202.12837
- Abstract: "ground truth demonstrations are in fact not required -- randomly replacing labels in the demonstrations barely hurts performance on a range of classification and multi-choce tasks, consistently over 12 different models including GPT-3." (the spelling "multi-choce" is the abstract's)
- Abstract: the demonstrations "provide a few examples of (1) the label space, (2) the distribution of the input text, and (3) the overall format of the sequence."
- Section 4: "We then find that replacing gold labels with random labels only marginally hurts performance."
- A footnote in section 4, which is about demonstrations with CORRECT labels not beating no demonstrations (it is not a list of models where random labels hurt): "in the classification tasks, Direct GPT-2, Direct GPT-J and Direct fairseq 6.7B models are not significantly better than random guessing on many datasets"
- About random labels (quoted by the claim check from the paper): the trend "is consistent over nearly all models: models see performance drop in the range of 0–5% absolute"; and in Appendix C.2 "the trends may depend on the dataset". The lesson now says this instead of "lists exceptions among its models".

**Agarwal et al., "Many-Shot In-Context Learning"**, arXiv 2404.11018, v1 17 Apr 2024, last version 17 Oct 2024, NeurIPS (Spotlight). 15 authors, first Rishabh Agarwal, last Hugo Larochelle. https://arxiv.org/abs/2404.11018
- Abstract: "Newly expanded context windows allow us to investigate ICL with hundreds or thousands of examples -- the many-shot regime. Going from few-shot to many-shot, we observe significant performance gains across a wide variety of generative and discriminative tasks."
- Abstract: "We also find that inference cost increases linearly in the many-shot regime, and frontier LLMs benefit from many-shot ICL to varying degrees."

**Cobbina and Zhou, "Where to show Demos in Your Prompt: A Positional Bias of In-Context Learning"**, arXiv 2507.22887, 30 July 2025. https://arxiv.org/abs/2507.22887
- Abstract: "the predictions and accuracy can drift drastically when the positions of demos, the system prompt, and the user message in LLM input are varied."
- Abstract: "Extensive experiments on ten LLMs from four open-source model families (QWEN, LLAMA3, MISTRAL, COHERE)"
- Abstract: "Smaller models are most affected by this sensitivity, though even large models remain marginally affected on complex tasks."
- Only the abstract was read. The lesson cites it for those three sentences and nothing else.

### Vendor guidance, read today

**Anthropic, Prompting best practices**, https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices. The older address `/prompt-engineering/multishot-prompting` now returns this same page (same 87,778 bytes). Section "Use examples effectively":
- "Examples are one of the most reliable ways to steer Claude’s output format, tone, and structure. A few well-crafted examples (known as few-shot or multishot prompting) improve accuracy and consistency."
- "**Relevant:** Mirror your actual use case closely."
- "**Diverse:** Cover edge cases and vary enough that Claude doesn’t pick up unintended patterns."
- "**Structured:** Wrap examples in `<example>` tags (multiple examples in `<examples>` tags) so Claude can distinguish them from instructions."
- "Include 3–5 examples for best results. You can also ask Claude to evaluate your examples for relevance and diversity, or to generate additional ones based on your initial set."
- Under thinking: "**Show worked examples.** Multishot examples in your prompt shape how Claude approaches similar problems in its own thinking blocks."
- Same page, under format control: "Your prompt’s formatting might influence Claude’s."
- The page gives no number for how much examples help, and says nothing about the order or the label balance of examples. (Searched the page for "order", "balance", "few-shot", "multishot".)

**Anthropic, Prompting Claude Opus 5**, https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5: "Positive examples of the communication style you want tend to be more effective than instructions about what not to do."

**OpenAI, Prompt engineering**, https://developers.openai.com/api/docs/guides/prompt-engineering, section "Few-shot learning":
- "Few-shot learning lets you steer a large language model toward a new task by including a handful of input/output examples in the prompt, rather than fine-tuning the model. The model implicitly "picks up" the pattern from those examples and applies it to a prompt. When providing examples, try to show a diverse range of possible inputs with the desired outputs."
- "Typically, you will provide examples as part of a `developer` message in your API request."
- On caching: "Put examples and reference material you reuse before the user’s changing input. This keeps the shared prefix eligible for prompt caching."
- "Even different snapshots of models within the same family could produce different results."

**OpenAI, Reasoning best practices**, https://developers.openai.com/api/docs/guides/reasoning-best-practices:
- "**Try zero shot first, then few shot if needed**: Reasoning models often don't need few-shot examples to produce good results, so try to write prompts without examples first. If you have more complex requirements for your desired output, it may help to include a few examples of inputs and desired outputs in your prompt. Ensure that the examples align closely with your prompt instructions, as discrepancies between the two may produce poor results."
- The page names o3, o4-mini and GPT-4.1 as its examples of the two kinds of model, so it predates the current models. The lesson says so.

**Google, Prompt design strategies (Gemini API)**, https://ai.google.dev/gemini-api/docs/prompting-strategies:
- "We recommend to always include few-shot examples in your prompts. Prompts without few-shot examples are likely to be less effective. In fact, you can remove instructions from your prompt if your examples are clear enough in showing the task at hand."
- "Use specific and varied examples to help the model narrow its focus and generate more accurate results."
- "Models like Gemini can often pick up on patterns using a few examples, though you may need to experiment with the number of examples to provide in the prompt for the best results. At the same time, if you include too many examples, the model may start to overfit the response to the examples."
- "Make sure that the structure and formatting of few-shot examples are the same to avoid responses with undesired formats."

So on 25 December 2026 the three vendors do not say the same thing: Google says always, OpenAI says for reasoning models try without first, Anthropic says 3 to 5. The lesson shows the three side by side and does not merge them.

### In the wild

**Honeycomb**, "All the Hard Stuff Nobody Talks About when Building Products with LLMs", Phillip Carter, https://www.honeycomb.io/blog/hard-stuff-nobody-talks-about-llm. The page shows "Updated: August 26, 2024". It opens "Earlier this month, we released the first version of our new natural language querying interface, Query Assistant", and gives no first publication date. Quotations used in the card, all found on the page today:
- the prompt's parts include "Several examples, similar to a few-shot prompt"
- "Zero-shot prompting: didn’t work", "Single-shot prompting: worked, but poorly", "Few-shot prompting with examples: seems to work well"
- "experimenting with prompting is a time consuming process. It’s hard to evaluate the effectiveness of a prompt for us because we have an interesting constraint to be correct and useful for broad inputs."
- "gpt-3.5-turbo"; "we take output from an LLM, parse it and correct it (if it’s correctable), and then execute the query against our query engine."

**Swiggy**, "Hermes V3: Building Swiggy’s Conversational AI Analyst", Amaresh Marripudi, "co-authored with Meghana Negi and Rutvik Reddy", Swiggy Bytes on Medium, 3 Sep 2025 (`article:published_time` 2025-09-03). Opened in the preview browser at https://medium.com/swiggy-bytes/hermes-v3-building-swiggys-conversational-ai-analyst-a41057a2279d (the canonical address of the page; `bytes.swiggy.com` timed out from the shell). Quotations used:
- "1. Few-Shot Learning Through Historical Query Embeddings" and "One of the biggest leaps came from building a vector-based prompt retrieval system."
- "really nobody adds a comment or docstring about what a query is for"
- "LLMs are a lot better at understanding SQL queries than writing them."
- "We leveraged large context Claude models to run SQL2Text, this pipeline takes into input the SQL query and the context of the business line to create a prompt."
- "Searches for similar prompts using vector similarity." "Injects the top results as few-shot examples." "Uses these to guide the LLM to generate more accurate SQL."
- "This drastically improved accuracy from 54% to 93% on a benchmark of ~100 manually tagged queries" and "Old pipeline: 54% correct, 20% fully incorrect." "New pipeline: 93% correct, 7% fully incorrect."
- Our caution in the card: the post does not say that nothing else changed between the two pipelines.

The pair: Honeycomb used the same few examples for every request and judged by eye; Swiggy chose examples for each request by similarity and reports a number on a small benchmark.

### The model

SmolLM2-1.7B-Instruct, https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct, model card read today: "It was trained on 11 trillion tokens". The site pins revision `31b70e2e869a7173562077fd711b654946d38674` and the file `onnx/model_q4f16.onnx` in `js/local-model.js` (kind `large`).

### Prices (the cost box)

- Anthropic pricing page, https://platform.claude.com/docs/en/about-claude/pricing, read today: the row "Claude Haiku 5.5 (for prompts up to 100,000 tokens)" lists "$0.10 / MTok" base input and "$0.50 / MTok" output.
- OpenAI, https://developers.openai.com/api/docs/models/gpt-6-luna, read today: "Input | $0.1 | 1M tokens", "Output | $0.5 | 1M tokens".
- Our arithmetic, said to be ours in the lesson: 20 requests × 500 input tokens × $0.10 per million = $0.001; 20 × 1,024 output tokens × $0.50 per million = $0.01024; together about $0.011. And 60 and 247 input tokens × $0.10 per million × one million requests = $6.00 and $24.70.

### Statements labelled Not public or Inferred

- "We found nothing on these pages about the order of examples or the balance of their labels, and no number for how much examples help": from searching the four vendor pages listed above. A checker should search them again; the sibling lesson made a similar claim that turned out too broad.
- "We found no vendor measurement of order or balance effects on a current hosted model": the same search, plus the three Anthropic per-model pages (Fable 5.2, Haiku 5.5, Opus 5).

## Every variant tried, including the ones not in the lesson

**First look, on PROBE (40 other subjects), in a desktop browser with WebGPU, Transformers.js 4.3.2, q4f16.** These numbers are not comparable with the runner's and the lesson says so where it mentions them.

| Model | Format | Examples | Right of 40 | Notes |
|---|---|---|---|---|
| SmolLM2-135M (base) | plain text, no chat template | 0 | 7 | 26 replies not labels |
| same | same | 4 | 10 | 39 chore |
| same | same | 8 | 10 | 40 chore |
| same | same | the 8 grouped, fix / feat / docs / chore last | 14 / 14 / 13 / 10 | fix-last: 25 chore, 10 fix; feat-last: 21 feat, 19 chore; docs-last: 37 chore; chore-last: 40 chore |
| same | same | 8, all fix | 10 | 40 fix |
| SmolLM2-135M-Instruct | one user message ending in "Label:" | 0 | 9 | 12 not labels; replies like "1. Fix:" |
| same | same | 4 | 10 | 40 fix |
| same | turns | 4 | 0 | noise such as "snd2" |
| same | turns | 8 | 13 | 35 chore |
| same | plain text | 8 | 11 | 8 not labels |
| SmolLM2-1.7B-Instruct | one user message ending in "Label:" | 0 | 15 | 33 feat |
| same | same | 4 | 18 | 22 fix, 18 feat |
| same | same | 8 | 1 | 39 replies "Commit:" |
| same | same, policy in words | 0 | stopped after 9 replies | 8 feat, 1 fix |
| same | turns | 8 | 24 | 0 not labels: **chosen by the rule** |
| same | one message, examples under "Examples:" | 8 | 14 | 0 not labels; 36 feat |
| same | plain text, no chat template | 8 | 30 | 1 not a label ("refactor") |

The plain-text format scored highest and lost on the rule (one reply that was not a label). The lesson says this in Go deeper.

**DEV in the browser, before the run was stopped for lack of disk:** k0 15 of 40 and k2 27 of 40. The runner gave 15 and 25. The orchestrator compared the two machines: 77 of 80 labels the same. Only the runner's numbers are in the lesson.

**DEV on the runner:** the eleven variants in the fixed section above. All eleven are in the library. `varied` and `rotated` are in the lesson; nothing was dropped.

**Planned and never run** (cut in amendment 1 for machine reasons): k1, k16, the feat-last and docs-last groupings, six shuffles, fix5, nodocs, samey, examples-only. Because the shuffles were cut, the lesson's "order noise" rests on three orders, and says so.

**Not tried:** any model other than the three SmolLM2 sizes; examples in the system prompt; examples in `<example>` tags; any hosted model.

## What's new candidate

None. Nothing in this lesson is news of the month.

## Widget and flow spec

File: `widgets/prompting-examples.js`. It defines the element `<shot-lab>` and registers the flow `shots`. No model is loaded. Everything shown is the recording and must be labelled so.

### Data

Copy from `code/_lib/example_runs.py` into the widget as constants, with identical strings: `LABELS`, `INSTRUCTION`, `POLICY`, `EXAMPLES` (all eleven variants, in order), `ABOUT`, `DEV` (40 items: text and label), `RUNS` (eleven lists of 40 replies), `TOKENS_IN`. Re-implement in JavaScript exactly:

- `readLabel(reply)`: first match of `/[a-z]+/` in the lower-cased reply, or `''`.
- `score(replies, items)`: `right`, `total`, `wrong`, and `said` with the keys fix, feat, docs, chore, other.
- `messages(variant, text)`: as `recorded_messages`: for each example a user message `Commit: <subject>\nLabel:` and an assistant message with the label; then the user message for `text`; the variant's instruction (`POLICY` for `policy` and `policy_k8`, else `INSTRUCTION`), then an empty line, at the start of the first message.

### `<shot-lab id="lab">`

- A header line, always visible: "Recording: SmolLM2-1.7B-Instruct, run on a GitHub Actions machine (CPU) on 25 December 2026, greedy, at most 4 new tokens. Not Claude or GPT."
- Three groups of buttons, one selected at a time across all groups (11 variants). Arrow keys move within the element.
  - **Examples:** `0` (k0), `2` (k2), `4` (k4), `8` (k8). Default `0`.
  - **Same 8, other orders:** `fix last` (fix_last), `chore last` (chore_last).
  - **Other lists:** `8, all fix` (fix8), `8, hand-picked` (varied), `rules in words` (policy), `rules + 8` (policy_k8), `8, labels wrong` (rotated).
- **The examples of the chosen variant**, as a numbered list: the subject, and its label as a small chip. One colour per label is not required; if colour is used, the label word must still be shown. For `rotated` add the note "every label here is wrong, on purpose". For k0 and policy: "no examples". For the two policy variants show the four policy lines above the list.
- **right n of 40**, large, and under it the **said bar**: five counts (fix, feat, docs, chore, other) drawn as bars on one scale of 0 to 40, each with its number, and a thin mark at 10 on the first four labelled "true count: 10 each". `other` is shown only when it is above 0.
- **The 40 inputs** as rows in the order of `DEV`: the subject, the true label, the reply as recorded, and a tick or a cross (with an accessible label "right" or "wrong"). Clicking or focusing a row selects it; the element's `value` becomes the subject text.
- `value`: the selected subject, default `cache docker layers in ci`. Fires `input` (bubbling) when the selected row or the variant changes. The first click or key press counts as play.
- Narrow layout (under 560 px): buttons wrap; each input row stacks as subject, then "true: x · said: y" and the mark.

Numbers to verify: right per variant 15, 25, 26, 25 (k0, k2, k4, k8), 30 (fix_last), 33 (chore_last), 19 (fix8), 30 (varied), 16 (policy), 36 (policy_k8), 15 (rotated). Said for fix8: fix 23, feat 14, docs 3, chore 0. Said for k0: fix 4, feat 31, docs 1, chore 4. k2 has other 1 (the reply `base`). The row `cache docker layers in ci` (true label chore) reads feat, feat, chore, feat for 0, 2, 4, 8 examples; chore for both other orders; fix for `8, all fix`; feat for hand-picked; feat for rules in words; chore for rules + 8; feat for labels wrong.

### Flow `shots`

Input: the selected subject from `#lab` (default `cache docker layers in ci` when there is no value). A subject that is not one of the 40: throw `new Error('Pick one of the 40 subjects in the box above.')`.

Layout, wide: the request as a column of message boxes on one side, each a small box with its role and one line of content (`user  Commit: … Label:` / `assistant  fix`); the example pairs are drawn dim and compact, the real input bright; the reply box under the last message; and a bar "right n of 40" for the whole set. Narrow: the same, stacked, with the example pairs collapsed to one line each ("fix crash when cart is empty → fix"). Stable ids: `m-<index>` for messages (index counted from the END of the list for the real input, so that it stays put: use `m-input`), `ex-<n>` for the n-th example pair, `reply`, `bar`.

Steps (seven drawn, two questions):

1. Caption "No examples: one message." Draw the single user message (instruction + subject). No reply yet. `data`: `{messages}`.
2. Caption "The model's reply." Draw the reply for k0 with a right or wrong mark against the true label. Bar at 15 of 40. `data`: `{reply, label, right: 15}`.
3. **Ask before drawing**: "Two solved examples are put in front, as earlier turns. How many messages does the request carry now?" kind number, accept 5, reveal "5: two for each example, and the real input. You wrote four of them, two in the model's name." Then draw k2: `ex-1`, `ex-2` appear above the input, the reply updates. Bar at 25. Caption "+ 2 examples: a fix and a feat."
4. k4. Caption "+ 2 more: a docs and a chore. One of each label." Bar at 26. `why`: "The total moved by 1. Underneath, docs fell from 9 right to 2."
5. k8. Caption "+ 4 more: two of each label." Bar at 25. `why`: "Chore was not said once in 40 replies."
6. **Ask before drawing**: "Same eight examples, new order: grouped by label, the two chore examples last. The whole set scored 25. What now?" choices `lower`, `about the same`, `higher`; accept `higher`; reveal "33. Order alone moved 8 answers of 40." Then draw chore_last: the example boxes move to their new places (keep each example's id so they animate), reply updates. Bar at 33. Caption "The same eight, reordered."
7. policy_k8, back in the first order with the four policy lines added to the first message. Caption "+ the rules in words, with the eight examples." Bar at 36. `why`: "Rules alone scored 16. Examples alone 25. Together 36."

Never put a later step's score or reply in an earlier step's `data`. For the default subject the replies are, in order of the steps: feat (wrong), feat (wrong), chore (right), feat (wrong), chore (right), chore (right).

### Not in the spec, on purpose

No live local model. The two models the site can load could not do this task in the first look (table above), and the 1.7B model may not be loaded on a reader's machine by default. A later stage that wants a live box could offer the 124 MB base model with the plain-text format and label bars from `localModel.next`, labelled "too small for this task: in our first look it answered chore to nearly everything once it had examples". That was not designed here.

## Numbers and outputs quoted in the prose

All from `code/_lib/example_runs.py`, scored by `score()`. `code/8-building/prompting-examples.py` asserts the main ones. Every cell was run from a terminal in the page's order (library, needed solutions, code, check) with a scratch script.

- Intro and Predict: no examples, feat said 31 times; docs right 1 of 10; with two examples 9 of 10; with four 2 of 10.
- The idea: 15, 25, 26, 25. Orders: 25 (labels taking turns), 30 (fix last), 33 (chore last). Chore said 0, 5 and 8 times in those three; with chore last 7 of the 8 are right.
- Step 2 output: `said` for k0 fix 4, feat 31, docs 1, chore 4; k2 fix 6, feat 14, docs 13, chore 6, other 1; k4 fix 11, feat 21, docs 4, chore 4; k8 fix 11, feat 24, docs 5, chore 0.
- Step 3 output: lean k8 fix +1, feat +14, docs −5, chore −10; fix_last +3, +7, −5, −5; chore_last −1, +4, −1, −2; fix8 +13, +4, −7, −10.
- Step 4 output: order noise 8; k0/k8 True; k8/varied False; k0/policy False; k8/policy_k8 True. Scores 30 (varied), 16 (policy), 36 (policy_k8).
- Break it 1: 23 replies of fix, 13 too many; score 19; feat said 14 times; chore 0. The 13 include `tidy imports in payment module` and `add audit log for admin actions`.
- Break it 2: 15; feat said 35 times, fix 0; all ten feat subjects labelled feat.
- Optional cell without a key: 0 of 20, all 20 under `other`.
- Go deeper, per label (fix, feat, docs, chore right): k0 4, 10, 1, 0; k2 6, 9, 9, 1; k4 10, 10, 2, 4; k8 10, 10, 5, 0; fix_last 10, 10, 5, 5; chore_last 8, 10, 8, 7; varied 10, 10, 8, 2; policy 3, 10, 3, 0; policy_k8 10, 10, 10, 6. The four misses of policy_k8 are chore subjects called feat.
- Calibration: policy 16 to 27, fix8 19 to 27, k8 25 to 31, policy_k8 36 to 34.
- Nearest: for `fix typo in the readme` the first is (`fix typo in contributing guide`, docs).
- Tokens in, first request: k0 60, k2 105, k4 156, k8 247, policy 130, policy_k8 317.

## Could not confirm

- **Anything about Claude or GPT on this task.** No key was used. The optional cell was run with the stand-in only.
- **That the recording reproduces elsewhere.** One runner, CPU. The browser gave 27 instead of 25 for k2 on the same model file.
- **Why docs fell from 9 to 2 between two and four examples, and why the first order never says chore.** Unknown. The lesson says so.
- **That 8 is the real size of the order noise.** Three orders only.
- **Honeycomb's first publication date.** Resolved by the claim check: the page shows only "Updated: August 26, 2024", but its metadata gives `datePublished` 2023-05-26. The card, the front matter and the resource now say 2023-05-26.
- **The body of Agarwal et al. and of Cobbina and Zhou.** Abstracts only; the lesson says so.
- **Section numbers** for the quotations from Zhao et al. and Lu et al. were read from the ar5iv text, where headings are not numbered reliably; the lesson gives no section numbers. Figure 1.3 and the Winograd numbers in Brown et al. were read in the ar5iv text.
- **No Karpathy video chapter** matches this lesson, so none is linked.

## Notes for later stages

- **Builder.** The widget is a viewer of a recording. A shared file was added: `code/_lib/example_runs.py`; cells load it with `uses="example_runs"`. It defines working `build_messages`, `read_label` and `score`, which the reader redefines; the private copies `_build_messages`, `_read_label`, `_score` let `recorded_messages` and the checks stay independent of the reader's code. `s3-lean` and `s4-noise` need `s2-score`. With `needs`, the output of step 2 is printed again above the step's own output when run from a terminal; check how that looks in the page. No cell was run in the browser: the site server was not running and I was told not to start it. Please run them all there.
- **Builder, the `llm` cell.** `m1-real` has `uses="example_runs"` and `llm`, no check. It sends 20 requests whose messages include assistant messages with plain string content, which `chat()` accepts (tried with the stand-in). With no key the output ends in "right 0 of 20".
- **Walk-through.** The core is about 1,900 words counting tables, hints and questions, so it may run a little over 20 minutes. First cuts: the paragraph on test tables at the end of The idea, and the fourth bullet list after step 4 could lose its second bullet. The Predict answer relies on the reader not having pressed the Play buttons yet.
- **Walk-through.** Edits to the lesson: a handful of replacements early on were made with a script instead of the Edit tool (six sentence replacements and two check lines); the file was run through the cell script afterwards. The two job files in `recordings/` were generated by a script from the library, at the orchestrator's request, because they are 550 KB of JSON.
- **Claim check.** The weakest claims are the two "we found nothing" statements (see above), the reading of Min et al. against experiment 2, and the sentence in Break it 1 that attributes "majority label bias" to researchers measuring GPT-3 in 2021 (Zhao et al.). The wild card for Honeycomb overlaps in company with `honeycomb-query-assistant-measured`, which cites a different post.
- **Exam.** Question 9 is the trap (half of it is answerable from the vendor table, on purpose). Question 12 is the cumulative trace. Question 3 needs lower-casing, `other`, and the sign of the lean.
- **Orchestrator.** Added through `tools/add.py`: two wild cards (`honeycomb-fixed-examples`, `swiggy-hermes-retrieved-examples`), four glossary entries (`few-shot-prompting`, `zero-shot`, `in-context-learning`, `label-bias`) and nine new resources. Three existing resources got this lesson added to their `lessons` list. One mistake, repaired: my first add replaced the entry `openai-reasoning-best-practices`, which the lesson on reasoning had created; I restored its text from that author's scratch file and added one sentence and this lesson to it. Please have that author confirm the entry. `research/in-the-wild.md` lists Swiggy as A7 and Honeycomb as B28.

## Addendum, 25 December 2026, 23:37 IST (from `date`): after the held-out run

- **Numbers quoted in the prose from HELD** (core, after step 4; Go deeper "On subjects the prompt had never been scored on"; summary note; exam 5 and 8): right of 24: no examples 8, four examples 15, eight examples 15, fix last 15, chore last 18, rules alone 10, rules and eight 19. Gains over no examples: words 2, examples 7, both 11 (on the 40: 1, 10, 21). Order spread 3 of 24. Chore said 0 times in the first order and 3 times with chore last. Cell `d3-held` checks the two sets of gains. The script asserts all seven HELD scores.
- **Machines.** DEV: AMD EPYC 9V74. HELD: AMD EPYC 7763. Both named in the lesson's "What runs on this page" and in Go deeper. The lesson compares variants inside one set and never subtracts across sets. The script prints the two columns side by side and does not subtract either.
- **Core length.** About 1,830 words counting tables, hints, questions and catch-up lines, after cuts. My honest estimate is 20 to 22 minutes. First cuts for the walk-through: the hand-picked bullet after step 4, the second paragraph of each Break it "why", and the catch-up line for next-token prediction.
- **How files were written.** The lesson, library, script, note and exam were created with the Write tool. Later changes were made partly with Edit and partly with short Python replacements or a shell append (the sentence trims in the core, two check lines, the script's `held_checks`, three exam sentences, and the tail of this sheet from "Prices" onward). Each scripted replacement asserted that its target occurred exactly once, and the cells and the script were run afterwards. The replies and scores in the library were pasted with Edit and compared with the runner's files by script; that comparison caught one mistyped score, which was corrected.
- **No cell was run in a browser** and no page was opened: the site server was off. The flow and widget are specified only.
- **The widget spec above stands.** Optional addition for the builder: a small toggle "40 inputs / 24 held-out" is NOT wanted; the held-out set appears only in Go deeper.

## Stage 3 walk-through, part A (no browser), 26 December 2026

Nothing in "DEV analysis, fixed" or in the held-out results was changed, and no recorded reply was changed. What the lesson concludes from them was changed, after the claim check. Details are in `8-building--prompting-examples--walkthrough.md`.

**Conclusions withdrawn or reworded**

- "Two examples showed the shape of the exchange" is withdrawn. With no examples all 40 DEV replies and all 24 HELD replies were already one of the four label words (DEV: 31 `feat`, 4 `fix`, 4 `Chore`, 1 `docs`). What two examples changed on DEV is which word: `feat` 31 to 14, `docs` said 1 to 13 (9 right), and one reply that is not a label (`base`) appeared. The lesson now says that no run tested why, in Predict, in "In real models", in the glossary entry `in-context-learning`, in recall 1 and in exam rubrics 2(b) and 12. The list of three things examples can carry stays as a statement from the research (Min et al.), with the sentence that the first was not needed here.
- "Subtracting a lean from an almost level prompt adds error" is withdrawn. The `N/A` scores of `policy_k8` span 3.95, against 2.64 for `policy` and 3.64 for `k8` (highest minus lowest of the four scores in `NA_SCORES`). The lesson says we do not know why calibration cost that prompt two answers.
- "`N/A` shows what the prompt alone prefers" now reads "the model and the prompt, not any commit".
- The small base model answering `chore` "nearly every time" is now limited to four or eight examples whose labels take turns (39 and 40 of 40); the 135M chat model's 40 `fix` is limited to the one-message layout. Both from the first-look table above.
- "The rules only worked once the examples were there" is no longer stated in the core at all. The core gives the four scores inside each set and points to Go deeper, which tells the story and its failure on HELD.

**The two machines.** DEV and HELD ran on different processors and hold different subjects in different numbers. The lesson, the script, the library's comments, the note and the widget now compare variants inside one set only. No sentence says a number "became" another across sets. Where both spreads of the three orders appear (8 inside the 40, 3 inside the 24), the text says they are not to be compared and that the size of the order noise is unknown. Cell `d3-held` and the script print one block per set. This replaces the line in the addendum above that says the script prints the two columns side by side.

**Dev-only results are marked in the core** where they appear: two examples (Predict, The idea), eight `fix` (Break it 1), the hand-picked set (Step 3 of Code along), wrong labels (Break it 2). Go deeper lists four experiments not run on HELD, not three.

**Structure.** Code along has three steps. The lean cell (`s3-lean`, same id) moved to Go deeper as "Measure the lean"; the lean is defined in the core in Break it 1. The Predict question in The idea is now `p-held` (did order still matter on the 24?), because the old `p-order` was answered by the player in Play. The optional key cell sends `DEV[:20]`, which is five of each label (`DEV[::2]` was ten `fix` and ten `docs`).

**Numbers newly quoted, all recomputed from `example_runs.py`:** `k2` said `feat` 14 and `docs` 13; `k8` said `fix` 11; lean of `policy_k8` is `feat` +4 and `chore` −4; the `N/A` spans above; `fix_last` lean fix +3, feat +7, docs −5, chore −5; the pool in the nearest-example cell has 19 different examples (one was listed twice); held-out `k4` and `k8` both 15. With no key the optional cell still gives 0 of 20 with all 20 under `other` on `DEV[:20]` (run with the stand-in).

**Quotations newly used, both from the claim check's reading of the pages:** Google, prompt design strategies: the order of the content in a prompt "can sometimes affect the response". Anthropic, prompting best practices: "Multishot examples in your prompt shape how Claude approaches similar problems in its own thinking blocks." (also in "Vendor guidance" above).

**Dates.** Honeycomb's post: published 2023-05-26 per the page's metadata (claim check M3).

## Appendix: the plan file (prereg.md), copied as it stood at the end

    # Written before any model was run for this lesson. 25 Dec 2026, 14:35 IST
    
    Seen so far: the texts and labels of code/_lib/commit_notes.py (TRAIN and TEST). No model output on this task.
    
    ## Task
    Label a commit subject with one of: fix, feat, docs, chore (the policy in commit_notes.py).
    
    ## Sets (by index, fixed now)
    - POOL = TRAIN[0:120]: examples may come only from here.
    - PROBE = TRAIN[120:160] (40, ten per label): used only to choose the model and to debug the harness.
    - DEV = TRAIN[160:200] (40, ten per label): the set the lesson reports and the reader scores. I will see its scores between variants.
    - HELD = FREEFORM (TEST[16:40], 24, six per label): run once, at the end, for: k0, k4, k8, the order variants, policy, policy+k8. No variant is chosen or changed after seeing it.
    
    ## Prompt (one user message, the model's chat template and default system prompt)
        Label each commit subject with one word: fix, feat, docs or chore.
        <blank line>
        Commit: <example>
        Label: <label>
        <blank line>           (repeated per example)
        Commit: <query>
        Label:
    
    ## Scoring rule
    Greedy decoding, at most 4 new tokens. Predicted label = the first run of letters in the lower-cased reply. Right when it equals the gold label. Anything else is wrong (counted as "invalid" when it is not one of the four labels).
    Also stored for display, not for scoring: the probabilities of the first token of each label at the first step, renormalised over the four.
    
    ## Variants
    A count: k0, k1, k2, k4, k8 = TRAIN[0:k] in order (interleaved fix, feat, docs, chore). k16 = TRAIN[0:16] if the harness allows the length.
    B order, same eight examples as k8: grouped with label L last, for each of the 4 labels (other labels in LABELS order); shuffles with random.Random(seed).shuffle, seeds 1..6.
    C balance, eight examples: fix8 (first 8 fix of POOL); fix5 (first 5 fix + first 1 of each other label, fix first); nodocs (first 3 fix, 3 feat, 2 chore, interleaved).
    D variety, eight examples, two per label, interleaved:
      samey  = fix crash when cart is empty / add apple pay to checkout / update readme with setup steps / bump stripe sdk to 14.2 / fix null pointer in coupon validation / add export orders as csv / clarify env variables in readme / bump lodash from 4.17.20 to 4.17.21
      varied = fix crash when cart is empty / add apple pay to checkout / fix typo in contributing guide / bump stripe sdk to 14.2 / login no longer fails for emails with a plus sign / let users download invoices as pdf / add examples to webhook docs / add unit tests for coupon validation
    E words against examples: policy (the four definitions from LABEL_PROMPT, no examples); policy+k8; examples only (k8, no instruction line).
    F wrong labels, k8: rotated (fix->feat->docs->chore->fix); 
    G examples as earlier user/assistant turns (k8).
    
    ## Amendment 1, 25 Dec 2026, 15:21 IST. Written before any DEV or HELD run.
    
    Reason: the machine is short of disk and memory, so the 1.7B model may only run in short chunks. The plan is cut for that reason, and one change (the format) is made because of what PROBE showed.
    
    Seen so far, all on PROBE (TRAIN[120:160]) only. Nothing has been run on DEV or HELD.
    - small (135M base), no chat template: k0 7/40 right with 26 replies that are not labels; k4 10/40 (39 chore); k8 10/40 (40 chore); the same eight grouped with one label last: fix-last 14/40 (25 chore, 10 fix), feat-last 14/40 (21 feat, 19 chore), docs-last 13/40 (37 chore), chore-last 10/40 (40 chore); eight fix examples 10/40 (40 fix).
    - chat (135M Instruct): one message k0 9/40, k4 10/40 (40 fix); as turns k4 0/40 (noise such as "snd2"), k8 13/40 (35 chore); no template k8 11/40. Not usable: failed the rule "gives valid labels and k8 differs from k0 for the better".
    - large (1.7B Instruct), one user message that ends in "Label:" : k0 15/40 (33 feat); k4 18/40 (22 fix, 18 feat); k8 1/40: 39 replies were "Commit:", the model wrote the start of a ninth example. The "policy" run was stopped after 9 replies (8 feat, 1 fix).
    
    Changes:
    1. Format. The one-message format above breaks at k8 on the 1.7B model, so the format is chosen on PROBE before DEV: three runs at k8 with the 1.7B model, (a) turns: each example is an earlier user message "Commit: x\nLabel:" and an assistant message with the label, instruction at the top of the first user message; (b) one message with the examples under "Examples:" and then "Now label this commit. Reply with the label only." and the query; (c) no chat template. Rule: fewest replies that are not labels; ties go to the higher score; then to (a).
    2. Fewer variants, all in the chosen format, on all 40 DEV inputs:
       count: k0, k2, k4, k8 (k1 and k16 dropped)
       order: the k8 examples grouped with fix last, and grouped with chore last (the other two groupings and the six shuffles dropped)
       balance: fix8 (fix5 and nodocs dropped)
       variety: varied (samey dropped; k8 itself is the plain set)
       words against examples: policy, policy+k8 (examples-only dropped)
       wrong labels: rotated, run last and only if the machine allows
       G is now part of the format choice.
    3. HELD, once, at the end: k0, k4, k8, fix-last, chore-last, policy, policy+k8.
    4. The small model's PROBE results above may be reported in the lesson as what a 135M model did, labelled as a first look on 40 other inputs.
    
    ## Format choice, 25 Dec 2026, 18:05 IST. Still nothing run on DEV or HELD.
    
    The three PROBE runs at k8 on the 1.7B model (saved by the orchestrator in probe-1.7b.json, scored by me):
    - (a) turns: 24/40 right, 0 replies that are not labels (24 feat, 11 fix, 4 docs, 1 chore), 246 tokens for the first request
    - (b) one message with "Examples:": 14/40 right, 0 not labels (36 feat, 2 fix, 2 chore), 187 tokens
    - (c) no chat template: 30/40 right, 1 not a label ("refactor"; 13 feat, 12 fix, 8 chore, 6 docs), 142 tokens
    Rule as written: fewest replies that are not labels (a and b tie at 0, c is out with 1), then the higher score: (a) turns. The rule is followed. Format (c) scored highest and loses by one reply; the lesson's notes say so.
    
    ## Amendment 2, 25 Dec 2026, 19:02 IST. Change of machine.
    
    Reason: disk. While the 1.7B model was loaded in the browser the free disk fell to 306 MB, so the run was stopped after two variants and the model may not be loaded on this machine again. All DEV and HELD runs move to a GitHub Actions runner: the same model file (same pinned revision, onnx/model_q4f16.onnx) and Transformers.js version, on CPU instead of WebGPU, with tools/record.mjs. Greedy, at most 4 new tokens; the recorder does not stop early after the first word, which the scoring rule does not need.
    
    Seen by now on DEV, from the browser (WebGPU) only: k0 15 of 40 right (32 feat, 4 fix, 3 chore, 1 docs), k2 27 of 40 right (13 feat, 13 docs, 8 chore, 6 fix). Nothing else on DEV. Nothing on HELD.
    
    Unchanged: the sets, the scoring rule, the format (turns), and the variants of amendment 1. k0 and k2 are run again on the runner so that every row in the lesson comes from one machine; the browser's two rows are reported in the notes beside the runner's.
    
    Added, and marked as an extra that was not in the first plan: for each variant one more request whose commit subject is the text "N/A", with the first-step scores of the four label tokens, for a Go deeper exercise on calibration (Zhao et al. 2021). The four scores are also recorded for every DEV request. Scores are never used for the lesson's main numbers, which come from the replies.
    
    HELD is sent to the runner only after the DEV analysis and the lesson's core are fixed.
    
    ## Model choice
    Try on PROBE, smallest first: small (SmolLM2 135M base, completion format without chat template), chat (135M Instruct), large (1.7B Instruct). Use the smallest that gives valid labels and where k8 differs from k0.
