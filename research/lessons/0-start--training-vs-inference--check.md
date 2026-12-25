# Claim and link check: "Training against inference"

Checked 25 December 2026 against `lessons/0-start/training-vs-inference.md`. Pages were fetched that day and read as text. Numbers in the lesson's own code outputs belong to the build stage and were not re-run here. Line numbers refer to the lesson file.

## Must fix

**1. A model name is not always a frozen file (lines 779, 1072, 830; also check 1118).**
The lesson says "A model name in an API points at one frozen file of weights. When a vendor improves a model, it trains or fine-tunes, saves a new file and gives it a new name", and "Under the same model name the weights are the same". All three vendors have names that move.

- OpenAI, https://developers.openai.com/api/docs/models/chat-latest : "`chat-latest` points to the latest Instant model currently used in ChatGPT. The underlying model snapshot will be regularly updated."
- Google, https://aistudio.google.com/docs/models (version name patterns): a `latest` alias such as `gemini-flash-latest` "will get hot-swapped with every new release of a specific model variation", with 2 weeks' notice by email.
- Anthropic's own page (already a source): the guarantee "covers model IDs, not the convenience aliases that the Claude API accepts for some earlier models".

Suggested wording: "A **pinned** model ID points at one fixed file of weights. Some names are aliases that the vendor moves to a newer file (`chat-latest`, `gemini-flash-latest`)." In line 1072: "Under the same pinned ID the weights are the same." In action 1 (line 830): "Treat a pinned model ID as a dependency. Do not use a moving alias in production." Add the two pages to the sources if they are named.

The same Anthropic page also says that with the same ID, "the serving infrastructure around the model can change" (request router, safety classifiers, sampling logic) and is "the most likely cause" of a surprise change. Line 779 lists only the reader's side (prompt, settings, application). Add the vendor's side.

**2. OpenAI's API has a stated exception that the lesson and claims sheet miss (line 808, API cell).**
The help article the lesson already cites says: "For a limited subset of API customers who do not have modified retention enabled and are not managed by our sales team, we may use API content to train safety classifiers and conduct safety evaluations that help detect and prevent abuse. This use is separate from foundation model training and does not require an opt-in to model training."
URL: https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance
The column asks "May your data be used to train future models?", and the cell quotes only "is not used to train or improve OpenAI models (unless you explicitly opt in…)". Add, for example: "OpenAI's help page adds one exception: for some API customers it may use API content to train safety classifiers, without an opt-in." (The developer page and the help article do not say the same thing here. Report both.)

**3. AI Studio is not always an unpaid service (line 809).**
The cell reads "Gemini API, **unpaid** quota and AI Studio: Google 'uses the content…'". The terms say: "Your access to Google AI Studio is a 'Paid Service' even when it is offered free of charge, as long as the account you are using to access Google AI Studio has access to a Cloud Project with an associated and active Cloud Billing account or is a Workspace enterprise account." They also apply the paid data rules to everyone in the EEA, Switzerland and the UK.
URL: https://aistudio.google.com/docs/terms
Suggested: "Unpaid quota, and AI Studio on an account with no active Cloud Billing: …", then "In the EEA, Switzerland and the UK the paid rules apply to unpaid use too."

## Should fix

1. **Line 808, temporary chats.** The lesson says "Temporary chats are not used." The page says "not used to improve OpenAI models **while they remain temporary**", and a saved temporary chat "becomes a regular chat and follows your account's personalization and model-improvement settings". Add "unless you save one".
2. **Line 773, trimmed quotation.** The page says "**By default,** the Messages API is stateless, so you send the full conversation history with each request." Restore "By default".
3. **Line 801, the Inferred step.** "Follows from the two statements above" does not hold as written. The pinned-ID statement is Anthropic's, about its API. The memory statement is OpenAI's, about ChatGPT, and says nothing about weights. The conclusion is sound and the Inferred tag is right. State the reason: "Saved memories are text that you can read, edit and delete, and product memory is applied by giving that text to the model. Nothing on the page describes changing weights for one user."
4. **Line 801, "saved memories" is now the older mode.** The same page says "Legacy saved memories use a more explicit list of individual memory items" and "Improved Memory continually updates a broader summary of relevant context". Say "ChatGPT's memory" and mention that it keeps a summary and saved items. The two quoted fragments are accurate. The page also says that for personal accounts "OpenAI may use chats and remembered information to improve models when Improve the model for everyone is on", which fits sense 4.
5. **Line 1003, PyTorch quotation trimmed in a way that changes its scope.** The full sentence starts "When saving a general checkpoint, **to be used for either inference or resuming training**, you must save more than just the model's state_dict." The lesson presents it as about resuming only. Either say "a general checkpoint", or quote only "It is important to also save the optimizer's state_dict". The next sentence of the lesson is supported by the same page's inference section: "it is only necessary to save the trained model's learned parameters".
6. **Line 813, "Only open models publish this."** A generalisation with no source. Line 822 supports only Claude, GPT and Gemini. Say "Among the models here, only the open ones publish this."
7. **Line 150, "It never stores the question, the answer, or anything else."** True of the arithmetic, but the services do log: OpenAI keeps abuse monitoring logs for up to 30 days by default, and Google's paid terms say it "logs prompts and responses for a limited period of time". Say "The arithmetic stores nothing." Sense 4 (line 775) covers keeping and training, not logging.
8. **Line 1098, makemore "reaches the same table by nudging numbers"** (also the resource `karpathy-makemore-1-count-table`). The video description and chapters do not say this, and the video was not watched. The notebook's stored losses (about 2.48) are close to the counting result, not shown to be equal. Say "reaches nearly the same table".
9. **SmolLM2 author name.** The first author is Loubna Ben Allal, so "Ben Allal et al.", not "Allal et al." (front matter line 34; resource `smollm2-paper` title).
10. **Glossary `checkpoint`:** "A published one is usually a .safetensors file of many gigabytes." No source, and this lesson's own example is 269 MB. Say "from megabytes to hundreds of gigabytes", as line 165 does.

## Could not open

None. Every link in the lesson, the front matter and the resources opened. Limits:

- The two videos were not watched. Titles, dates, lengths, chapter names and times come from the watch pages.
- The OpenAI help pages show only "Updated: yesterday", so 2026-12-24 is derived.
- arXiv: `2606.19348v2` returns 404, so there is one version.

## The arXiv date of DeepSeek-V4 (resolved)

The abstract page and the arXiv export API both give v1 as **26 April 2026, 14:49 UTC**. The page lists it in the June 2026 listing ("recent 2026-06"), which matches the `2606` identifier. So the identifier's month and the submission date differ, probably because it was announced later than it was submitted (that reason is my inference). Cite "submitted 26 April 2026" if a full date is wanted. "2026" in the front matter is correct.

## Claims table

| Line(s) | Claim or quotation | Source | Verdict |
|---|---|---|---|
| 773 | "Messages API is stateless…" | Anthropic, Working with Messages | Trimmed: Should fix 2 |
| 795, 789–790 | Cutoffs: Opus 5.6 and Sonnet 5.6 Oct 2026; Fable 5.2 and Haiku 5.5 Jun 2026; both cutoff rows equal; both definitions | Anthropic models overview | Supported, word for word |
| 791–792 | GPT-6.2 Sol and 6.1 Terra Jun 1, 2026; 6.3 Astra and 6 Luna May 18, 2026 | OpenAI models page | Supported |
| 793, 796 | Gemini 4 Carbon March 2026 and its sentence; API page lists no cutoff | Carbon model card (10 Nov 2026); Carbon API page | Supported. The Argon card states March 2026 for Gemini 4 too |
| 785 | Newest cutoff about two months back, oldest nine | arithmetic | Supported |
| 797 | Sonnet 5: cutoff January 2026, released June 2026 | Transparency Hub | Supported |
| 797 | Llama 3.1: data cutoff December 2023, released July 23, 2024 | Llama 3.1 card | Supported |
| 799 | "Anthropic does not update the weights or configuration of an existing model ID…" | Model IDs and versioning | Supported, word for word |
| 779, 1072 | A model name is one frozen file | none for all vendors | **Must fix 1** |
| 801 | "that ChatGPT saves as useful context", "separately from chat history", can read and delete | Memory in ChatGPT | Quotes accurate; Should fix 3, 4 |
| 801 | Memory leaves weights alone (Inferred) | reasoning | Label right; Should fix 3 |
| 807 | Anthropic commercial: "By default, we will not use…"; feedback or opt-in excepted | Privacy Center, 18 Aug 2026 | Supported, word for word |
| 807 | Consumer: "We will use your chats and coding sessions…"; two more cases; Incognito not used | Privacy Center, 16 Mar 2026 | Supported (the page itself has a double space after "including"). No default is claimed, and the page states none |
| 808 | OpenAI API: "As of March 1, 2023…" | Data controls page | Quote exact; **Must fix 2** for the exception |
| 808 | ChatGPT Free, Plus, Pro: "we may use your content to train our models"; the setting turns it off; temporary chats | Help article | Supported; Should fix 1. No default is claimed |
| 809 | Gemini paid quotation | Gemini API terms, effective 23 Mar 2026 | Supported, word for word |
| 809 | Gemini unpaid quotations (use, and "Do not submit…") | same | Quotes exact; **Must fix 3** for "and AI Studio" |
| 809 | Gemini Apps: both on and off quotations; temporary chats | Privacy Hub, 14 Dec 2026 | Supported, word for word. No default is claimed for training. The Hub has a separate audio and Live video setting, covered by "exceptions not all listed" |
| 811 | Exceptions exist (feedback, safety review, regional) | pages above | Supported |
| 813–820 | DeepSeek-V3: 14.8 trillion tokens, 2,048 H800, "completed in less than two months", 2.788M GPU hours, "$5.576M" at $2 | arXiv 2412.19437 (27 Dec 2024) | Supported, numbers and units |
| 818 | Llama 3.1: ~15 trillion tokens; 39.3M GPU hours for three sizes, 30.84M for the largest | Llama 3.1 card | Supported (1.46 + 7.0 + 30.84 = 39.3) |
| 819 | SmolLM2 1.7B: ~11 trillion tokens, 256 H100, "around $250,000 USD of GPU compute" | arXiv 2502.02737 (4 Feb 2025) | Supported |
| 820 | DeepSeek-V4: 32T (Flash) and 33T (Pro) tokens; no GPU hours found | arXiv 2606.19348 | Supported; no "GPU hours" or "GPU-hours" in the HTML text |
| 822 | Closed models' figures not published (Not public) | overview, Hub, model cards | Fair for what was checked |
| 822 | "was pretrained on large, diverse datasets"; Argon TPU sentence with no count or duration; Carbon is based on Argon | Hub; Argon card (13 Oct 2026); Carbon card | Supported |
| 854 | Batch of 75.5M tokens for most of the smaller model's training | DeepSeek-V4 | Supported |
| 854 | 11T tokens, "approximately two epochs" | SmolLM2 paper | Supported |
| 988–997 | Ten file names and sizes | Hugging Face tree API | All ten match |
| 996 | 30 layers, hidden size 576, vocabulary 49,152 | config.json | Supported |
| 999 | Header 30,528 bytes, 272 arrays, all 2-byte (BF16), 134,515,008 numbers, 269,030,016 + 30,528 + 8 = 269,060,552 | first 200,000 bytes of the real file, parsed | All match |
| 999 | Format: 8-byte length, JSON header, raw numbers | safetensors README | Supported |
| 1001 | 135M trained on 2 trillion tokens | model card | Supported |
| 1003 | PyTorch quotations, "2~3 times larger", epoch and loss | PyTorch tutorial (26 Jun 2025) | Exact; Should fix 5 |
| 1010, 1045 | "on each trillion tokens requires only 180K H800 GPU hours"; 2,048 GPUs; "costs 2664K GPU hours" | DeepSeek-V3 | Supported |
| 1036–1039 | 14.8 × 180,000 = 2,664,000; / 2,048 / 24 = 54.2 days | arithmetic | Correct (54.199) |
| 1047 | 168 hours (2019); 1.65 hours, Mar 14 2026, 8×H100; "approximately $43,000"; about $48 for 2 hours | nanochat README (last commit 3 Jul 2026) | Supported |
| 1060 | Two stages; "just swap the dataset, then continue training" | slides, Nov 2023 | Supported |
| 1096 | Talk date; three chapter names and times (t=20, 257, 854) | watch page | Exact |
| 1096 | 140GB, ~500 lines of C, MacBook, ~10TB, 6,000 GPUs, 12 days, ~$2M, Llama 2 70B (2023) | slides PDF | Supported |
| 1098 | makemore date; chapter names and times (t=765, 1442, 3777) | watch page | Exact; Should fix 8 for "the same table" |

## Labels

The Documented and Not public labels in the Right now box match the pages, apart from the three Must fix items. Documented on line 811 covers all data-use rows, so fix rows 808 and 809. The one Inferred label (memory and weights) is the right label.

## Front matter, resources, glossary, catch-ups

- Front-matter titles, dates and URLs check out apart from Should fix 9. Optional: the Argon card shows 13 October 2026 and Enterprise privacy shows "Updated: January 8, 2026", in place of "opened". The Transparency Hub is headed "October 2, 2026" but already lists an October 2026 release, so it has probably been edited since.
- The 13 resources for this lesson open, and their descriptions are supported apart from Should fix 8 and 9.
- Glossary: the figures for training, inference, GPU, weights, fine-tuning, learning rate, loss and batch agree with the sources and the lesson. See Should fix 10.
- Catch-ups `training-vs-inference.md`, `weights.md` and `knowledge-cutoff.md`: no errors (2/4 = 0.5; 134,515,008 × 2 bytes is about 269 MB).
- Internal links to `derivatives-by-nudging` and `gradient-descent` are ids in the curriculum.

## Claims with no source

General statements with no citation, acceptable as teaching text except where listed above: training and inference are usually run by different systems and teams; hundreds or thousands of GPUs for weeks or months; "hundreds of gigabytes" of weights (line 165); a neural model gives every token some probability (line 695); the pre-training, fine-tuning and in-context table (lines 1051–1058); "real training uses batches" and why.
