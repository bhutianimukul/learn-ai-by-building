# Verified claims sheet: "Training against inference"

Compiled 25 December 2026. Every source below was opened on that date. "Page date" is the date the page itself shows. Where a page shows none, only the retrieval date applies.

**How the checks were done.** Pages were fetched with `curl` and read as text (HTML stripped with a small standard-library script; Markdown variants used where the site offers them: `platform.claude.com/docs/….md`, `aistudio.google.com/docs/….md`). Hugging Face file sizes come from `https://huggingface.co/api/models/HuggingFaceTB/SmolLM2-135M/tree/main`. The safetensors header was read from the first 200,000 bytes of the real file (an HTTP range request) and parsed with `struct` and `json`. Video chapter lists were read from the `shortDescription` field in the YouTube watch pages; the videos were not watched. Karpathy's slides are the PDF linked in the talk's description, converted with `pdftotext`. Every Python output quoted in the lesson was produced by running the cell or the script on a local Python 3.14.3. Nothing was installed. The site runs Pyodide (Python 3.14.2 per `research/tech-and-viewinter.md`), so the Builder must confirm outputs in the browser.

**Labels.** *Documented*: the source states it. *Ran*: output of code run locally. *Read from file*: read in the linked file. *Arithmetic*: computed here from documented numbers.

---

## 1. The split itself

- **Claim.** Training adjusts a model's parameters; a model is a file of parameters plus a small program that runs it. *Documented* (slides). Slide text: "140GB" · "~500 lines of C code" · "Training them is more involved. Think of it like compressing the internet." · "Chunk of the internet, ~10TB of text" · "6,000 GPUs for 12 days, ~$2M" · "~1e24 FLOPS" · "~140GB file" · "*numbers for Llama 2 70B" · "We know how to iteratively adjust them to make it better at prediction."
  URL: https://drive.google.com/file/d/1pxx_ZI7O-Nwl7ZLNk5hI3WzAsTLwvNU7/view?usp=share_link (linked from the description of https://www.youtube.com/watch?v=zjkBMFhNj_g). Slide deck dated "Nov 2023". The lesson presents these as "his rough numbers from 2023, for scale only", in Go deeper, not in the Right now box.
- **Claim.** Fine-tuning is continued training on a different dataset. *Documented* (slides). "Training the Assistant (Just swap the dataset, then continue training)" · "Summary: how to train your ChatGPT … Stage 1: Pretraining … every ~year … Stage 2: Finetuning … 3. Finetune base model on this data, wait ~1 day … every ~week". Same PDF.
- **Claim.** Video metadata. *Documented* (watch page). Title "[1hr Talk] Intro to Large Language Models", channel Andrej Karpathy, publish date 2023-11-22, length 3,588 s. Chapters in the description: "00:00:20 LLM Inference", "00:04:17 LLM Training", "00:08:58 LLM dreams", "00:11:22 How do they work?", "00:14:14 Finetuning into an Assistant", "00:17:52 Summary so far". Links used: t=20, t=257, t=854.
- **Claim.** makemore part 1 trains a count table and calls it training. *Documented* (watch page). Title "The spelled-out intro to language modeling: building makemore", publish date 2022-09-07, length 7,065 s (1 h 58 min). Description: "We implement a bigram character-level language model". Chapters: `00:12:45 counting bigrams in a 2D torch tensor ("training the model")`, `00:24:02 sampling from the model`, `00:50:14 loss function (the negative log likelihood of the data under our model)`, `01:02:57 PART 2: the neural network approach: intro`, `01:38:36 backward and update, in PyTorch`. Links used: t=765, t=1442, t=3777. URL: https://www.youtube.com/watch?v=PaCmpygFfXo
- **Claim.** A chat app sends the whole conversation with each request. *Documented.* "By default, the Messages API is stateless, so you send the full conversation history with each request." URL: https://platform.claude.com/docs/en/build-with-claude/working-with-messages (undated, live 2026-12-25). Also OpenAI: "each text generation request is independent and stateless" — https://developers.openai.com/api/docs/guides/conversation-state (not quoted in the lesson).

## 2. Knowledge cutoffs and pinned model names

- **Claim.** Anthropic's current models and cutoffs. *Documented.* Table rows "Reliable knowledge cutoff": Claude Fable 5.2 Jun 2026, Claude Opus 5.6 Oct 2026, Claude Sonnet 5.6 Oct 2026, Claude Haiku 5.5 Jun 2026. Row "Training data cutoff": the same four values. Footnote: "Reliable knowledge cutoff: The date through which the model’s knowledge is most extensive and reliable. Training data cutoff (under Additional details) is the broader range of data used. See Anthropic’s Transparency Hub for details." URL: https://platform.claude.com/docs/en/about-claude/models/overview (redirects to /docs/en/models/overview; undated).
- **Claim.** A model ID is a fixed set of weights. *Documented.* "Anthropic does not update the weights or configuration of an existing model ID. When an updated version is available, it ships under a new model ID." Also: "Each Claude model ID identifies a pinned version of the model. When you use a model ID in an API request, the underlying model remains constant for the lifetime of that ID." URL: https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions (undated).
- **Claim.** Gap between cutoff and release, Claude Sonnet 5. *Documented.* "Release date June 2026" and "Claude Sonnet 5 has a knowledge cutoff date of January 2026. This means the models’ knowledge base is most extensive and reliable on information and events up to January 2026." URL: https://www.anthropic.com/transparency · page shows "Model Report October 2, 2026". (Same page: Claude Opus 5, release July 2026, cutoff May 2026.)
- **Claim.** OpenAI's current models and cutoffs. *Documented.* GPT-6.3 Astra "Knowledge cutoff May 18, 2026"; GPT-6.2 Sol "Jun 1, 2026"; GPT-6.1 Terra "Jun 1, 2026"; GPT-6 Luna "May 18, 2026". URL: https://developers.openai.com/api/docs/models (undated). The Astra page repeats "May 18, 2026 knowledge cutoff": https://developers.openai.com/api/docs/models/gpt-6.3-astra
- **Claim.** Gemini 4 Carbon cutoff. *Documented.* "The knowledge cutoff for Gemini 4 Carbon is March 2026, though in some domains the model’s knowledge may be less up to date." URL: https://deepmind.google/models/model-cards/gemini-4-carbon/ · "Published 10 November 2026". The API model page (https://aistudio.google.com/docs/models/gemini-4-carbon, read as `.md`) has rows for model code, data types, token limits, capabilities, versions and "Latest update: November 2026", and no knowledge-cutoff row. The pages for `gemini-4-neon`, `gemini-4-hydrogen` and `gemini-3.8-flash` also have none.
- **Claim.** Llama 3.1 cutoff and release. *Documented.* "**Model Release Date:** July 23, 2024." · "**Data Freshness:** The pretraining data has a cutoff of December 2023." URL: https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/MODEL_CARD.md (last commit to the file 2024-09-30).
- **Arithmetic.** Today is 25 December 2026: the newest cutoff in the table (Oct 2026) is about two months back, the oldest (March 2026) nine.

## 3. Is your data used for training? (each vendor's own page)

- **Anthropic, commercial.** *Documented.* "This article is about our commercial products such as Claude for Work and the Anthropic API." · "By default, we will not use your inputs or outputs from our commercial products (e.g. Claude for Work, Anthropic API, Claude Gov, etc.) to train our models." · "If you explicitly report feedback or bugs to us (e.g. via our thumbs up/down feedback button), or otherwise choose to allow us to use your data, then we may use your chats and coding sessions to train our models." URL: https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training · page date August 18, 2026.
- **Anthropic, consumer.** *Documented.* "This article is about our consumer products such as Claude Free, Pro, Max and when accounts from those plans use Claude Code." · "We will use your chats and coding sessions (including to improve our models) if: You choose to allow us to use your chats and coding sessions to improve Claude, learn more here · Your conversations are flagged for safety review (…) · By otherwise explicitly opting in to training (e.g. joining our Trusted Tester Program)" · "Your Incognito chats are not used to improve Claude, even if you have enabled Model Improvement in your Privacy Settings." URL: https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training · page date March 16, 2026. The page does not say whether the setting starts on or off; the lesson does not claim either.
- **OpenAI API.** *Documented.* "Your data is your data. As of March 1, 2023, data sent to the OpenAI API is not used to train or improve OpenAI models (unless you explicitly opt in to share data with us)." URL: https://developers.openai.com/api/docs/guides/your-data (page title "Data controls in the OpenAI platform"; undated).
- **OpenAI consumer.** *Documented.* "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models. You can choose whether your conversations help improve our models. To opt out, turn off Improve the model for everyone under Settings > Data controls in ChatGPT, or select Do not train on my content in our Privacy Portal." · "Temporary chats are not used to improve OpenAI models while they remain temporary" · "By default, we don’t use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models." URL: https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance · page shows "Updated: yesterday" (so 2026-12-24).
- **OpenAI fine-tuning (supports "a new file that only you use"; not quoted).** *Documented.* "Your fine-tuned models are for your use alone and never served to or shared with other customers or used to train other models." URL: https://openai.com/enterprise-privacy/
- **Google Gemini API.** *Documented.* Terms "Effective March 23, 2026". Unpaid: "When you use Unpaid Services, including, for example, Google AI Studio and the unpaid quota on Gemini API, Google uses the content you submit to the Services and any generated responses to provide, improve, and develop Google products and services and machine learning technologies, including Google's enterprise features, products, and services" · "**Do not submit sensitive, confidential, or personal information to the Unpaid Services.**" Paid: "When you use Paid Services, including, for example, the paid quota of the Gemini API, Google doesn't use your prompts (including associated system instructions, cached content, and files such as images, videos, or documents) or responses to improve our products". Exceptions noted only as "regional terms" in the lesson: "If you're in the European Economic Area, Switzerland, or the United Kingdom, the terms under … Paid Services apply to all Services"; and AI Studio counts as a Paid Service when the account has an active Cloud Billing account. Tuning: "Tuning content may be retained in connection with your tuned models for purposes of re-tuning when supported models change." URL: https://aistudio.google.com/docs/terms (ai.google.dev/gemini-api/terms redirects there).
- **Google Gemini Apps (consumer).** *Documented.* "You can control whether Google uses your chat content, including text & attachments, to train generative AI models in Gemini History. If this setting is on: Google uses the content of your chats to train generative AI models." · "If this setting is off: Your future chats won’t be used to train generative AI models, unless you provide feedback." · "Temporary chats are not used to train Google’s AI models." URL: https://support.google.com/gemini/answer/13594961?hl=en · "Last updated: December 14, 2026".
- **Memory features add text to context (the lesson's general statement).** *Documented* for ChatGPT: "When Memory is enabled, ChatGPT can remember relevant preferences and details from your chats and other available sources." · "Saved memories are details that you explicitly ask ChatGPT to remember or that ChatGPT saves as useful context" · "Saved memories are stored separately from chat history." URL: https://help.openai.com/en/articles/8590148-memory-faq (redirects to …-memory-in-chatgpt; "Updated: yesterday"). The sentence "They do not change the weights" is *Inferred* from the pinned-ID statement in section 2 and from the pages describing memory as stored, editable, deletable text. No vendor page was found that says it in those words.
- **Training data may include opted-in user data (supports sense 4; not quoted).** *Documented.* "Claude Sonnet 5.5 was trained on a proprietary mix of publicly available information from the internet, public and private datasets, and other sources, such as synthetic data generated by other models. The mix may also include user data from feedback or bug reports, or data that users have explicitly permitted for training." URL: https://www.anthropic.com/transparency

## 4. The scale of training runs (primary sources only)

- **DeepSeek-V3.** *Documented.* Abstract: "We pre-train DeepSeek-V3 on 14.8 trillion diverse and high-quality tokens" · "DeepSeek-V3 requires only 2.788M H800 GPU hours for its full training." Body: "training DeepSeek-V3 on each trillion tokens requires only 180K H800 GPU hours, i.e., 3.7 days on our cluster with 2048 H800 GPUs. Consequently, our pre-training stage is completed in less than two months and costs 2664K GPU hours. Combined with 119K GPU hours for the context length extension and 5K GPU hours for post-training, DeepSeek-V3 costs only 2.788M GPU hours for its full training. Assuming the rental price of the H800 GPU is $2 per GPU hour, our total training costs amount to only $5.576M." URL: https://arxiv.org/abs/2412.19437 (HTML at /html/2412.19437) · submitted 27 Dec 2024, revised 18 Feb 2025.
- **Arithmetic (cell d3-bill).** 14.8 × 180,000 = 2,664,000 GPU hours, matching "2664K". 2,664,000 / 2,048 / 24 = 54.2 days, consistent with "less than two months".
- **Llama 3.1.** *Documented.* "Training utilized a cumulative of **39.3**M GPU hours of computation on H100-80GB (TDP of 700W) type hardware". Table: Llama 3.1 8B 1.46M, 70B 7.0M, 405B 30.84M, total 39.3M. "Llama 3.1 was pretrained on ~15 trillion tokens of data from publicly available sources." URL: https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/MODEL_CARD.md
- **SmolLM2 (1.7B).** *Documented.* "we overtrain SmolLM2 on ~11 trillion tokens of data" · "we trained on 11 trillion tokens (approximately two epochs on our collected datasets)" · "We trained the model on 256 H100s" · "the high cost of pretraining SmolLM2 (around $250,000 USD of GPU compute)". URL: https://arxiv.org/abs/2502.02737 · 4 Feb 2025.
- **SmolLM2-135M.** *Documented* (model card). "The 135M model was trained on 2 trillion tokens" · "Pretraining tokens: 2T" · "GPUs: 64 H100". URL: https://huggingface.co/HuggingFaceTB/SmolLM2-135M
- **DeepSeek-V4.** *Documented.* "During pre-training, we train DeepSeek-V4-Flash on 32T tokens and DeepSeek-V4-Pro on 33T tokens, respectively." · "increases the batch size (in tokens) from a small size to 75.5M and then keeps it at 75.5M during most of the training" (said of V4-Flash). No GPU-hours figure found: the text was searched for "GPU hours", "GPU-hours" and "GPUs". URL: https://arxiv.org/abs/2606.19348
- **Closed models.** *Not public.* The Anthropic models overview and Transparency Hub, OpenAI's models page and GPT-6.3 Astra page, and Google's Gemini 4 Carbon and Argon model cards give no training-token count, GPU hours or cost. What they say: Anthropic, "Claude Sonnet 5.5 was pretrained on large, diverse datasets to acquire language capabilities"; Google, "Gemini 4 Argon was trained using Google’s Tensor Processing Units (TPUs)" (https://deepmind.google/models/model-cards/gemini-4-argon/; the Carbon card says "Gemini 4 Carbon is based on Gemini 4 Argon").
- **nanochat.** *Documented* (README). Leaderboard row 0: "168 hours … Original OpenAI GPT-2 checkpoint … 2019"; row 6: "1.65 … autoresearch round 2 … Mar 14 2026". "the wall clock time needed to outperform the GPT-2 (1.6B) CORE metric on an 8XH100 GPU node" · "In 2019, the training of GPT-2 cost approximately $43,000 … at the current ~$3/GPU/hr, an 8XH100 node is ~$24/hr, so 2 hours is ~$48". URL: https://github.com/karpathy/nanochat · README last committed 2026-07-03.

## 5. What a checkpoint contains

- **Read from file / API.** SmolLM2-135M repository, all files and sizes in bytes: `.gitattributes` 1,519 · `README.md` 6,340 · `config.json` 704 · `generation_config.json` 111 · `merges.txt` 466,391 · `model.safetensors` 269,060,552 · `special_tokens_map.json` 831 · `tokenizer.json` 2,104,556 · `tokenizer_config.json` 3,658 · `vocab.json` 800,662. Repo created 2024-10-31, last modified 2025-02-06. API field `safetensors`: `{"parameters": {"BF16": 134515008}, "total": 134515008}`. URL: https://huggingface.co/HuggingFaceTB/SmolLM2-135M/tree/main
- **Read from file.** `config.json`: `"num_hidden_layers": 30`, `"hidden_size": 576`, `"vocab_size": 49152`, `"torch_dtype": "bfloat16"`.
- **Read from file.** Safetensors header of `model.safetensors`: header length 30,528 bytes; 272 named arrays, all `BF16`; first is `model.embed_tokens.weight`, shape `[49152, 576]`; shapes multiply out to 134,515,008 numbers; data 269,030,016 bytes. *Arithmetic:* 8 + 30,528 + 269,030,016 = 269,060,552, the file size.
- **Format.** *Documented.* "8 bytes: `N`, an unsigned little-endian 64-bit integer, containing the size of the header · N bytes: a JSON UTF-8 string representing the header." URL: https://github.com/huggingface/safetensors/blob/main/README.md
- **Resuming checkpoints.** *Documented.* "When saving a general checkpoint, to be used for either inference or resuming training, you must save more than just the model’s state_dict. It is important to also save the optimizer’s state_dict, as this contains buffers and parameters that are updated as the model trains. Other items that you may want to save are the epoch you left off on, the latest recorded training loss … As a result, such a checkpoint is often 2~3 times larger than the model alone." URL: https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html · "Created On: Aug 29, 2018 | Last Updated: Jun 26, 2025".

## 6. Outputs of the lesson's code (Ran, Python 3.14.3)

- Count model on the 22-word text: 9 rows, 16 numbers, counts sum to 21; row `the`: cat 2, mat 1, fish 1, dog 2, rug 1, bone 1 (total 8); `next_probs(model, ["the"])["cat"]` = 0.25. `len(TEXT)` = 91; `json.dump` file = 267 bytes.
- Step 3: seeds 0, 1, 2 give `the rug the dog sat on the`, `the cat ate the dog sat on`, `the bone`; 1,000 seeds give 166 different answers; 0 numbers changed. Model JSON for 5,000 / 10,000 / 20,000 copies: 343 / 354 / 355 bytes. Local timings (not quoted in the lesson): training about 35, 70, 140 ms; one `next_probs` call about 1.2 µs; ratio about 100,000 to 150,000.
- Step 4: `{}`, `[]`, 0, `{'sat': 1.0}`, 6, `{}`. With the fox sentence: 28 words, 11 rows, 20 numbers.
- Step 5 (step size 0.1): w after passes 1 to 3 = 2.8380, 2.9913, 2.9995; average error 6.0000, 0.3240, 0.0175, 0.0009; `round(w * 10, 2)` = 30.0; exact 29.99527608.
- Break it 1 (0.5): average error 6.00, 10.50, 18.38, 32.16, 56.27, 98.48, 172.34, 301.59, 527.78; w ends at −260.89. Step 0.3 converges (1.428, 0.340, 0.081 …). Step 0.45 diverges (8.05, 10.81, 14.50 …). Step 0.4 shrinks slowly (5.62, 5.26, 4.92 …). Step 0.25 lands exactly on 3 in the first pass (factor 0 for x = 2); the lesson avoids that value.
- Break it 2: seeds 0 to 3 give `the mat`, `the cat sat on the cat sat on the cat sat on the`, `the mat`, `the cat sat on the mat`; `after 'dog': {}`; with the second sentence `{'sat': 1.0}`.
- Break it 3: after `the`, cat 0.25 → 0.143 (2/8 → 2/14), 11 numbers changed; with `MORE * 20`, cat 0.016 (2/128), 12 numbers changed.
- Go deeper: `batch_step` gives 1.4000, 2.1467, 2.5449, 2.7573, 2.8705; slope by nudging −32.0; bill 2,664,000 GPU hours and 54.2 days.
- Factors `1 − step × x²`, product over x = 1, 2, 3: 0.054 (0.1), 0.238 (0.3), 1.342 (0.45), 1.75 (0.5).

## Could not confirm

- **The talk itself was not watched.** Chapter titles and times come from the description; slide text from the linked PDF. Nothing is attributed to what Karpathy says aloud. His slide numbers are labelled "numbers for Llama 2 70B" by him and were not checked against Meta.
- **The date of the DeepSeek-V4 paper.** The arXiv page reads "Submitted on 26 Apr 2026" while the identifier is 2606.19348. The lesson says only "2026".
- **Whether the consumer training settings are on or off by default** at Anthropic and Google. The pages opened state what happens when the setting is on or allowed, not the default. OpenAI's wording ("To opt out, turn off…") implies on by default; the lesson quotes it without saying "default".
- **"Memory features do not change the weights."** Inferred, see section 3.
- **Pyodide.** That `random.Random(seed).choices` gives the same picks in Pyodide 3.14.2 as in CPython 3.14.3 (so that "166 different answers" and "`the bone`" hold in the browser), and that the timing loops in step 3 finish in a few seconds there. The Builder must check both. The lesson quotes no timing.
- **In the wild.** `research/in-the-wild.md` has no primary-source case about the training/inference split or the knowledge cutoff as such. Its fine-tuning cases (Mercari, Thumbtack, Grab) belong to module 6. No card was written.
- **Gemini API model pages** list no knowledge cutoff. The March 2026 date is from the model card only.

---

## Widget and flow spec

For the Builder: `widgets/training-vs-inference.js`. One file. It defines two custom elements, `<two-lives>` and `<step-size>`, and registers the flow `training-step`. No shadow DOM.

### `<two-lives id="tl">` (Play)

Two panels: "Training" on the left, "Inference" on the right, stacked below 720 px.

**Word rule, same as `countlm.split_words`:** lower-case, split on whitespace, strip the characters `.,;:!?"'()[]` from both ends of each piece, drop empty pieces. The table maps previous word → next word → count.

**Left, Training**
- Textarea, default: `the cat sat on the mat. the cat ate the fish. the dog sat on the rug. the dog ate the bone.`
- **Train** button. It rebuilds the table from scratch from the current text.
- The table, one row per word in first-seen order: `the → cat 2 · mat 1 · fish 1 · dog 2 · rug 1 · bone 1`. On Train the rows fill as the words are read, and a cell flashes when it is incremented. Keep the whole animation to about 1.5 s. Above 200 words, or with reduced motion, show the final state at once.
- Status line: `words read: 22 · time: … ms · numbers changed: 16`.
  - "numbers changed" is the count of (word, next) cells whose value differs between the previous table and the new one. Count cells that disappeared too.
  - Time the pure computation with `performance.now()`. Repeat it until at least 20 ms have passed and show the mean, labelled "average of N runs".
- Before the first Train: the table is empty, with "The model has read nothing yet", and the right panel is disabled with "Train a model first".
- When the text was edited after the last Train, show: "Text edited since training. The model has not read your changes." It goes away on Train. This is the knowledge cutoff made visible.

**Right, Inference**
- Prompt input, default `the`. **Generate** button.
- Generate uses only the frozen table. It adds up to 8 words. Each is sampled by its probability from the row of the last word (`Math.random`, so every press differs). It stops early when the last word has no row.
- Output: prompt words muted, new words normal. When nothing can be added: "No row for `fox`. Nothing ever followed this word in the training text, so the model adds nothing."
- Status line: `calls: 5 · time for this call: … µs · numbers changed: 0`. Compute the 0 for real by comparing the table before and after the call. Time it as on the left (repeat and average).
- Nice to have: bars for the next-word probabilities of the last prompt word.
- Switch **Ask about something not in the text**. On: the prompt becomes `the X`, where X is the first of `fox, box, owl, yak, zebra, quokka` that is not a row in the frozen table. Hint below: "Add a sentence about the fox on the left. Press Generate, then Train, then Generate." Off: the prompt returns to `the`.

**Element contract:** `.value` is a JSON string `{text, trained, prompt}`. Fire a bubbling `input` event on every change so that Play ticks. Buttons and switch are keyboard usable, counters are `aria-live="polite"`.

**Numbers to verify with the default text**

| Action | Expected |
|---|---|
| First Train | 22 words read, 9 rows, 16 numbers, "numbers changed: 16" |
| Train again, no edits | "numbers changed: 0" |
| Probabilities after `the` | cat 25%, dog 25%, mat, fish, rug, bone 12.5% each |
| Prompt `bone`, or `the fox` | nothing added |
| Append ` the fox sat on the box.`, press Generate without Train | still nothing, and the "edited since training" line shows |
| Then Train | 28 words, 11 rows, 20 numbers, "numbers changed: 6" |
| Then Generate from `the fox` | continues `sat on the …` |

### `<step-size id="ts-step" value="0.1">`

A labelled range slider (min 0.02, max 0.6, step 0.01), a numeric readout, and three preset buttons `0.1`, `0.3`, `0.5`. `.value` is the number as a string. It fires a bubbling `input` event. It must not say which values are good.

### Flow `training-step` (`input-from="#ts-step"`)

Input: the step size, default 0.1. Outside 0.02 to 0.6, throw `Error('Pick a step size between 0.02 and 0.6.')`. Fixed data `[(1, 3), (2, 6), (3, 9)]`, start `w = 0`.

**Layout, wide.** Left 60%, "Training": `example x, y` → `model: w × x` (the big highlighted number, `data-id="w"`) → `prediction` → `compare with the truth: error`, and an arrow curving back from error to the model, labelled `adjust: step × error × x`. Right 40%, "Inference": `input x` → the same model box (dim until the last steps) → `prediction`. There is no arrow back, and a hand note says "nothing flows back". Narrow: training above inference.

**`code` panel:**
```
def train_step(w, x, y, step_size):
    prediction = w * x
    error = prediction - y
    return w - step_size * error * x
```

**Steps.** Compute every value from the input. The values shown are for step size 0.1.

| # | Caption | Ask |
|---|---|---|
| 0 | "The model is one number: w = 0. It predicts w × x." | |
| 1 | "Example 1 flows in: x = 1, right answer y = 3." | |
| 2 | "The model predicts 0 × 1 = 0." (line 2) | |
| 3 | "Compare: error = 0 − 3 = −3. Too low." (line 3) | |
| 4 | "Adjust: w = 0 − 0.1 × (−3) × 1 = 0.3. The number moved." (line 4) | Before it is drawn: "The prediction was too low. Which way will w move?" Choices `up`, `down`, `it stays`. Accept `up`. Reveal: "Up. The error is negative and the rule subtracts step × error × x." Do not put the new w in step 3's `data` |
| 5 | Example 2 (2, 6): prediction 0.6, error −5.4, w → 1.38 | |
| 6 | Example 3 (3, 9): prediction 4.14, error −4.86, w → 2.838. "End of pass 1. Average error 6 → 0.324." | |
| 7 | Pass 2: w 2.838 → 2.8542 → 2.91252 → 2.991252, average error 0.0175 | |
| 8 | Pass 3: w → 2.999527608, average error 0.0009 | |
| 9 | "Training is over. w is frozen. A new input arrives: x = 10." The right side lights up | |
| 10 | "Prediction: 2.9995 × 10 = 29.995. Nothing flows back. w is still 2.9995." | Before it is drawn: "During this inference call, by how much will w change?" Number, accept 0. Reveal: "By 0. Inference only reads w." |

- When a step makes the error larger in size than before, add the `why` line "The step was too big: w jumped past 3."
- When the average error after pass 3 is above 6, step 8 says the error grew on every pass, and step 10 says the model is useless.
- Clickable data: `w` → `{before, after}`, `error` → `{prediction, truth, error}`, `adjust` → `{step, error, x, adjustment}`.

**Values to verify**

| Step size | w after each example | Average error after 0, 1, 2, 3 passes | w × 10 |
|---|---|---|---|
| 0.1 | 0.3, 1.38, 2.838, 2.8542, 2.91252, 2.991252, 2.9921268, 2.99527608, 2.999527608 | 6, 0.324, 0.017496, 0.000944784 | 29.9953 |
| 0.5 | 1.5, 4.5, −2.25, 0.375, 5.625, −6.1875, −1.59375, 7.59375, −13.078125 | 6, 10.5, 18.375, 32.15625 | −130.78 |

Step size 0.25 lands exactly on w = 3 at the second example. The lesson avoids that value, and the slider may still reach it.

## Numbers and outputs quoted in the prose

These must be checked against real output in the browser.

- **Play:** 22 words, "numbers changed: 16", "numbers changed: 0", and the fox sequence above.
- **The idea:** 21 additions, 16 numbers that add up to 21, the row for `the` with total 8, probability 0.25, 267 bytes.
- **Step 1:** `numbers changed by training: 16`.
- **Step 2:** `training text: 91 bytes`, `model file: 267 bytes`, `same numbers as the trained model: True`.
- **Step 3:** "166 different answers", "0 numbers changed", and the third printed answer `the bone`. All three depend on `random.Random(seed).choices` behaving in Pyodide as in CPython 3.14.3. The prose also says the training time doubles from row to row, the time per call does not move, and the model file hardly grows (343, 354 and 355 bytes locally). No timing is quoted.
- **Step 4:** `{}`, `[]`, 0, `{'sat': 1.0}`, 6, `{}`.
- **Step 5:** average error `6.0000`, `0.3240`, `0.0175`, `0.0009`; w = 2.9995; "nine times"; `inference, x = 10: 30.0`; exact value 29.9953.
- **Break it 1:** 6.00, 10.50, 18.38, 32.16, then 527.78 after eight passes; "1.75 times worse"; 0.3 works; 0.45 fails.
- **Break it 2:** `the mat`, `the cat sat on the mat`, loops of `the cat sat on the cat sat on …`; `after 'dog': {}`; after removing the `#`, `{'sat': 1.0}`.
- **Break it 3:** 0.25 → 0.143, count still 2, row total 8 → 14; with `MORE * 20`, 0.016.
- **Go deeper:** `batch_step` 1.4, 2.1467, 2.5449; both slope lines `-32.0`; `2,664,000 GPU hours` and `54.2 days`; the factor table (0.054, 0.238, 1.342, 1.75).
- **Checkpoint table:** the ten file sizes; header 30,528 bytes; 272 arrays; 134,515,008 numbers; 269,030,016 + 30,528 + 8 = 269,060,552.

**Behaviour the Builder should also watch**
- Step 3 trains on 110,000, 220,000 and 440,000 words and makes 60,000 lookups. Locally that is about 0.4 s. Confirm it stays within a few seconds in Pyodide.
- Three wrong answers raise a raw Python error from the reader's own line before the check runs: `old_row[word]` in step 1 (`KeyError: 'cat'`), and `json.dumps(model)` or `f.write(str(model))` in step 2 (`JSONDecodeError`). The hints cover all three. Every other wrong answer tried (about 30) gets a named assert message.

## Notes for later stages

**Things you need to know**

- **`countlm.py` and the sibling lesson do not share code.** `what-an-llm-is` builds its own `tokenize` / `count_next` and a `generate(model, tokens, max_new, seed)`. It has no `saves="countlm"`, so there is no "use mine" toggle and this lesson's cells always run the supplied file. `countlm.py` defines `split_words`, `train(text, context=1)`, `next_probs(model, words)` and `generate(model, words, n, seed=0)`. A model is `{"context": 1, "table": {...}}`, which is JSON-ready. If someone later adds `saves="countlm"` elsewhere, that cell must define the same names and model shape.
- **The catch-up card `count-table-language-model` now exists** (the other author wrote it). It agrees with the in-lesson example.
- **No "In the wild" card.** `research/in-the-wild.md` has no primary-source case about this split or about a knowledge cutoff. Its fine-tuning cases belong to module 6. The lesson says so in one line.
- **Existing resource entries were not overwritten.** `karpathy-intro-to-llms` and `karpathy-makemore-1-video` have text written for other lessons, so `karpathy-intro-llms-talk` and `karpathy-makemore-1-count-table` were added with the same URLs.
- **Step 2's cell writes `model.json` into the system temp folder** (`tempfile.gettempdir()`), in the browser's virtual file system and in CI. It is 267 bytes.
- **The lesson page cannot be opened until `tools/index.py` runs**: it shows "not written yet". The Markdown was rendered through `LA.render` in the preview browser instead. Result: ten `h2` in order, 11 cells, 10 predict questions, 9 tables, every glossary term resolved, no console warnings, no KaTeX damage to dollar amounts.

**Honest time estimate for the core (Predict to Break it)**

The front matter says 20 minutes. For a beginner who does every activity it runs over: about 27 to 30 minutes. Nobody has walked through it in the browser yet, so this is an estimate from the content, not a measurement.

| Part | Contents | Estimate |
|---|---|---|
| Predict | 2 questions | 1 to 2 min |
| Play | widget, three things to try | 3 min |
| The idea | 4 questions (`p-adds`, `p-prob`, `p-cutoff`, `p-resend`), 2 catch-up cards, the flow with 11 steps and 2 asks | 7 to 8 min |
| Code along | 5 checked cells, 1 question (`p-double`) | 10 to 12 min |
| Break it | 3 experiments, each with a question, a cell and a second run | 5 to 6 min |

Of the 11 cells, 8 are in the core (5 Code along, 3 Break it) and 3 are in Go deeper. Of the 10 predict questions, all are in the core.

What to move to Go deeper first, in this order, to get back to about 20 minutes:

1. **The timing table in step 3** (the loop over 5,000, 10,000 and 20,000 copies, the `p-double` question and the three bullets that read the table). Keep the 1,000 calls and "numbers changed: 0" in the core. Saves about 3 minutes. It fits beside "Why the two bills scale differently".
2. **Break it 2** (ask outside the training data). The Play box and step 4 already show a model with no row for `fox`. Its one new point, that a neural model answers anyway, can be kept as two sentences after step 4. Saves about 2 minutes.
3. **Steps 7 and 8 of the flow** (passes 2 and 3). Step 5 of Code along prints the same numbers. Jump from the end of pass 1 to the inference steps. Saves about 1 minute.
4. **The `p-resend` question** in "Your chat is context". The messages lesson covers resending in full. Saves under a minute.

If more has to go, merge step 2 (save and load) into step 1 as given code and keep only its output. Do not move step 4, step 5, Break it 1 or Break it 3: they carry the concept and the exam depends on them (questions 1, 4, 5, 6 and 10).
