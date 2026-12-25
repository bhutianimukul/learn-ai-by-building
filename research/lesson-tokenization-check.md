# Fact-check: "Tokenization: build BPE"

Checked 25 December 2026 against `lessons/2-language-models/tokenization-bpe.md` as read that morning (another agent was editing it; line numbers are from that read), `content/wild.json` and `content/resources.json`. Pages were fetched with `curl` and read; PDFs were converted with `pdftotext`; vocabulary files were downloaded and counted. The lesson's Python cells were **not** run.

## Must fix

1. **Singh and Strouse numbers are wrong (line 782).** 75.6% and 84.4% are GPT-3.5 and GPT-4 with normal (left-to-right) input. They are not before and after commas. Figure 1: GPT-3.5 75.6% → 97.8% with commas; GPT-4 84.4% → 98.9%. Suggested text: "raised GPT-4's accuracy on their addition test from 84.4% to 98.9% (GPT-3.5: 75.6% to 97.8%)". `research/lesson-tokenization.md` §6.5 has the same misreading.
2. **"the eleven characters `<|endoftext|>`" (line 701).** It is **13** characters.
3. **Mistral Large 4 vocabulary (line 554).** The table says "base vocabulary, before special tokens", but 204,800 *includes* 1,000 special tokens. `tekken.json` has 203,800 vocabulary entries and 1,000 special tokens. Use **203,800**.
4. **"2026 open models" (line 713).** The 128,000 to 262,144 range includes Llama 3 (2024), Llama 4 (2025) and Gemma 3 (2025). Say "in the open models listed above".
5. **Mistral Large 4 date (line 26).** 2026-09-30 is only when the Hugging Face repo was created. Mistral's announcement is dated **6 October 2026** (https://mistral.ai/news/mistral-large-4/), and the repo's "Initial release" commit is **29 October 2026**. Use 2026-10-29.
6. **DeepSeek-V4.1-Flash-1214 date (line 25).** 2026-12-12 is repo creation. The release commit ("Release DeepSeek-V4.1-Flash-1214") is **2026-12-14**.
7. **Anthropic wild card: a claim is not on the cited page.** "the tokenizer contributes to the newer models' improved performance" is not on the token-counting page. It is on the pricing page: "use a newer tokenizer that contributes to their improved performance on a wide range of tasks" (https://platform.claude.com/docs/en/about-claude/pricing). Add that source or drop the clause.
8. **"what every current large model uses" (line 533).** Unsupported, and it contradicts the lesson's own "not published" for Claude and GPT-6. Say "what every current open model checked here uses".

## Should fix

- **Sarvam card, "2.6 times English".** The preprint's ratios are against **GPT-4o's** English token count ("Tokens per FLORES sentence divided by GPT-4o's English count"), not Sarvam's own English. Say "under 2.6 times GPT-4o's English count".
- **Sarvam card, editorial claims presented as fact.** "Every Hindi or Tamil sentence cost several times more" (Sarvam reports tokens per word, not sentence cost) and "The gain came from what the tokenizer was trained on, not from making it bigger" (Sarvam says only "optimized specifically for Indic languages"). The `turn` "about 1.6 times" is the preprint's GPT-4o Hindi figure (1.57); name it or cite it.
- **"GPT-2 introduced this" (line 537)** and the `gpt2-paper` resource "byte-level BPE and the split-first rule are introduced". Sennrich 2015 already split into words first, and byte-level BPE predates GPT-2. Say "GPT-2 used".
- **Sennrich resource: "Algorithm 1 is ten lines of Python".** It is about 25 lines. Say "a short Python program".
- **Codex "24 tokens for runs of 2 to 25 spaces" (line 784).** The paper gives only "an additional set of tokens" and "approximately 30% fewer tokens". 24 and 2–25 are correct but come from counting `p50k_base.tiktoken` (ids 50257–50280). Cite the file, or drop the numbers.
- **Digit rule (line 624).** "always `123`, `456`, `7`" is true for OpenAI's `cl100k_base`/`o200k_base`. It is not true for all newer tokenizers: Mistral Large 4's pattern groups from the right. Say "OpenAI's newer encodings".
- **GPT-6 sentences (line 542) have no source.** Add https://developers.openai.com/api/docs/models and https://github.com/openai/tiktoken/issues/608. The third-party test compared GPT-6 Astra/Sol/Luna with GPT-5.5/5.6, not the current 6.3, so say "the first GPT-6 models". OpenAI's help page does not use the word "exact" for the count endpoint.
- **"There is no official local tokenizer" (line 544)** is an inference from absence, but sits under the "documented" tag. Tag it "inferred" or write "the docs offer none".
- **o200k size (line 699).** "which is why its size is 200,019" does not explain the gap. Size is highest id + 1; only 200,000 ids are used (199,998 ordinary + 2 special).
- **Gemma 3 262,144** includes a few control/special pieces (3 control, 1 unknown, 6,410 user-defined, 256 byte pieces in the file), so "before special tokens" is slightly off. The paper says "262k".
- **H-Net title (line 39).** The paper is "Dynamic Chunking for End-to-End Hierarchical Sequence Modeling" (H-Net is the model's name).
- **Attention cost (line 591).** "4 times longer costs far more than 4 times" overstates it: only the attention part grows quadratically. Say "more than 4 times".
- **"No model vendor has published a statement" (line 786).** Say "we found none".
- **Anthropic models overview URL** now redirects to https://platform.claude.com/docs/en/models/overview. The help-center URL redirects to `.../4936856-understanding-and-counting-tokens` (title matches the lesson).

## Could not open / could not verify

- Every URL returned HTTP 200. Nothing was dead.
- **tiktokenizer.vercel.app** and **platform.openai.com/tokenizer** return a JavaScript shell. They open, but "several OpenAI encodings" and "the same thing" could not be read from the page.
- **Lesson code outputs** (22 chars → 4 tokens, 19 → 51, 18 tokens, `[257]` / `[32, 257]`, `258`, the `. dog` merges) were not run.

## Links and sources

All opened with HTTP 200. "Cite" is the check of authors, title and date in `sources:`.

| Source | Page title / authors / date seen | Cite | Fix |
|---|---|---|---|
| Gage (jacobfilipp.com) | "A New Algorithm for Data Compression", Philip Gage, February 1994 (page has no `<title>`) | OK | none |
| arXiv 1508.07909 | Neural Machine Translation of Rare Words with Subword Units; Sennrich, Haddow, Birch; 31 Aug 2015 (v5 10 Jun 2016), ACL 2016 | OK | none |
| GPT-2 PDF | Language Models are Unsupervised Multitask Learners; Radford, Wu, Child, Luan, Amodei, Sutskever; no date in PDF | OK (2019 is conventional) | none |
| gpt-2 `encoder.py` | last commit to file 16 May 2019 | OK | none |
| karpathy/minbpe | "Minimal, clean code for the Byte Pair Encoding (BPE) algorithm…"; last commit 22 Apr 2024 | OK | none |
| YouTube zduSFxRajkE | "Let's build the GPT Tokenizer", Andrej Karpathy, 20 Feb 2024, 8,014 s | OK | none |
| tiktoken `model.py` | last commit 17 Aug 2026 | OK | none |
| OpenAI help 4936856 | "Understanding and counting tokens", "Updated: 23 days ago" | OK (2026-12) | none |
| Anthropic token counting | "Token counting - Claude Platform Docs", undated | OK | none |
| Anthropic models overview | "Models overview", undated; redirects | OK | update URL |
| arXiv 2407.21783 | The Llama 3 Herd of Models; Grattafiori et al. (Meta); 31 Jul 2024 | OK | none |
| llama4 `tokenizer.py` | last commit 2 Jun 2025 | OK | none |
| Qwen4 README-tokenizer | file committed 3 Dec 2026 | OK | none |
| DeepSeek-V4.1-Flash-1214 | repo created 12 Dec, released 14 Dec 2026 | **Date wrong** | Must fix 6 |
| Mistral-Large-4-1T-A52B | repo created 30 Sep, released 29 Oct 2026 | **Date wrong** | Must fix 5 |
| arXiv 2503.19786 | Gemma 3 Technical Report; Gemma Team; 25 Mar 2025 | OK | none |
| arXiv 2305.15425 | …Introduce Unfairness Between Languages; Petrov, La Malfa, Torr, Bibi; 17 May 2023, NeurIPS 2023 | OK | none |
| arXiv 2611.13058 | The Indic Token Tax in 2026: …; Arimbur, Ghosh, Sam; 9 Nov 2026 (v2 15 Nov) | OK | none |
| arXiv 2402.14903 | Tokenization counts: …; Aaditya K. Singh, DJ Strouse; 22 Feb 2024 | OK | numbers: Must fix 1 |
| arXiv 2107.03374 | Evaluating Large Language Models Trained on Code; Mark Chen et al.; 7 Jul 2021 | OK | none |
| arXiv 2410.19730 | Counting Ability of LLMs and Impact of Tokenization; Xiang Zhang, Juntai Cao, Chenyu You; 25 Oct 2024 | OK | none |
| arXiv 2508.02591 | CharBench: …; Omri Uzan, Yuval Pinter; 4 Aug 2025, AAAI-26 | OK | none |
| LessWrong SolidGoldMagikarp | Jessica Rumbelow, mwatkins; 5 Feb 2023 | OK | none |
| arXiv 2405.05417 | Fishing for Magikarp: …; Land, Bartolo; 8 May 2024, EMNLP 2024 | OK | none |
| arXiv 1804.10959 | Subword Regularization: …; Taku Kudo; 29 Apr 2018 | OK | none |
| arXiv 2105.13626 | ByT5: …; Linting Xue et al.; 28 May 2021 | OK | none |
| arXiv 2412.09871 | Byte Latent Transformer: Patches Scale Better Than Tokens; Pagnoni et al.; 13 Dec 2024 | OK | none |
| arXiv 2507.07955 | Dynamic Chunking for End-to-End Hierarchical Sequence Modeling; Hwang, Wang, Gu; 10 Jul 2025 | Title loose | see Should fix |
| CS336 handout | "Version 26.0.3 … Spring 2026"; last commit 7 Apr 2026 | OK | none |
| HF LLM course ch. 6 (/1, and /6 in body) | "Introduction", "WordPiece tokenization"; undated | OK | none |
| Sarvam-1 blog | "Sarvam 1: the first Indian language LLM", 24 Oct 2024 (appendix updated 8 Nov) | OK | none |

## Claims

| Claim (lesson) | Status | Evidence | Fix |
|---|---|---|---|
| Gage: "the most frequently occurring pairs of adjacent bytes in the data"; "with a byte that was not in the original data"; unused-byte limit | SUPPORTED, verbatim | "…or there are no more unused bytes to represent pairs." | none |
| "Instead of merging frequent pairs of bytes, we merge characters or character sequences"; ACL 2016 | SUPPORTED, verbatim | same sentence in §3.2 | none |
| Two language pairs, 1.1 and 1.3 BLEU over a dictionary baseline | SUPPORTED | "improve over a back-off dictionary baseline … English-German and English-Russian by 1.1 and 1.3 BLEU" | none |
| Characters inside words, never across; nothing about LLMs | SUPPORTED | "we do not consider pairs that cross word boundaries"; language models appear only in related work | none |
| Number of merges "is the only hyperparameter of the algorithm" | SUPPORTED, verbatim | "the number of merge operations – the latter is the only hyperparameter of the algorithm" | none |
| GPT-2: "A byte-level version of BPE only requires a base vocabulary of size 256"; "the vocabulary is expanded to 50,257" | SUPPORTED | "In contrast, a byte-level version of BPE only requires…"; "The vocabulary is expanded to 50,257." | none |
| GPT-2: "We observed BPE … dog. dog! dog?", "we prevent BPE from merging across character categories", "an exception for spaces" | SUPPORTED, verbatim | §2.2 | none |
| GPT-2 regex | SUPPORTED, exact | `encoder.py` line `self.pat = re.compile(...)` | none |
| 256 + 50,000 merges + `<\|endoftext\|>` = 50256 | SUPPORTED (counted) | `vocab.bpe` 50,000 merge lines; `encoder.json` 50,257 entries | none |
| Chapter times 23:50, 28:35, 30:36, 34:58, 42:47, 48:21 and `&t=` 1430, 1715, 1836, 2098, 2567, 2901 | SUPPORTED | all six in the description; arithmetic correct | none |
| `get_stats` and `merge` | SUPPORTED | `minbpe/base.py` | none |
| Seven encodings; `o200k_base` → GPT-4o, 4.1, o-series, GPT-5 | SUPPORTED | `ENCODING_CONSTRUCTORS`, `MODEL_TO_ENCODING` | none |
| `o200k_base` 200,019; 199,998 ordinary; specials 199999 and 200018 | SUPPORTED (counted) | file has 199,998 lines; `special_tokens = {ENDOFTEXT: 199999, ENDOFPROMPT: 200018}` | wording, see Should fix |
| GPT-6.3 Astra is the flagship | SUPPORTED, **not sourced in lesson** | "use GPT-6.3 Astra, our flagship model" | add source |
| No GPT-6 entry; raises an error | SUPPORTED | no `gpt-6` in `model.py`; `raise KeyError` | none |
| Third-party comparison, identical to GPT-5 | PARTLY, **not sourced** | issue #608: "All seven GPT models (5.5, 5.6 …, 6 Astra/Sol/Luna) report 44,794 tokens" | add source; not 6.3 |
| `POST /v1/responses/input_tokens`, free | SUPPORTED | "…is free and does not consume your model's normal inference quota." | drop "exact" |
| Anthropic `count_tokens`, free, "an estimate" | SUPPORTED | "The token count is an **estimate**."; "Token counting is **free to use**" | none |
| "The same input text produces approximately 30 percent more tokens than on earlier models." (4.7 and later) | SUPPORTED, verbatim | also covers Claude Mythos Preview | none |
| Anthropic algorithm and size not published; don't use `tiktoken` | NOT FOUND on page (correctly tagged not-public / inferred) | no statement either way | none |
| "1M tokens is roughly 555k words" | SUPPORTED, verbatim | models overview | none |
| "1 token is approximately 4 characters", "three-quarters of a word" | SUPPORTED, verbatim | help page | none |
| Llama 3: BPE via tiktoken, 128,000 | SUPPORTED | paper: "128K tokens … 100K tokens from the tiktoken tokenizer with 28K additional"; `tokenizer.model` 128,000 lines | none |
| Llama 4: 200,000 | SUPPORTED (counted) | file 200,000 lines; code `import tiktoken` (number is not in the cited `.py`) | none |
| Qwen4: BPE via tiktoken, 248,044 | SUPPORTED | README: "loads the original vocabulary file through `tiktoken`"; `tokenizer-compat/tokenizer.json` 248,044 + 33 added (number not in README) | none |
| DeepSeek-V4.1-Flash: byte-level BPE, 128,000 | SUPPORTED (counted) | `tokenizer.json`: type BPE, `ByteLevel`, 128,000 + 1,283 added (not stated on model card) | none |
| Mistral Large 4: BPE ("Tekken"), 204,800 | PARTLY | `tekken.json`: 203,800 + 1,000 special = 204,800. The model card says neither "BPE" nor "Tekken" | Must fix 3 |
| Gemma 3: SentencePiece in BPE mode, 262,144 | SUPPORTED (from model file; paper says only "SentencePiece", "262k") | `gemma3_cleaned_262144_v2.spiece.model`: model_type BPE, 262,144 pieces | see Should fix |
| Gemma paper: "the same tokenizer as Gemini 2.0" | SUPPORTED, verbatim | §"Tokenizer" | none |
| Gemini docs name no algorithm | SUPPORTED, not linked | https://aistudio.google.com/docs/tokens names none | optionally link |
| Petrov: "about 1.6 times … 3 times for Arabic"; Shan up to 15 times; GPT-4 tokenizer; `cl100k_base`; NeurIPS 2023 | SUPPORTED, verbatim | introduction | none |
| Indic preprint: 1.57× Hindi, 5.01× Odia on GPT-4o | SUPPORTED | abstract | none |
| GPT-3.5/4 group digits from the left | SUPPORTED | "right-to-left tokenization (enforced by comma separating numbers…)" against standard L2R | none |
| 75.6% → 84.4% | **WRONG** | Figure 1, see Must fix 1 | fix |
| Larger models override the effect better | SUPPORTED | "larger models are better able to override the tokenization-induced effects but … unable to eliminate them" | none |
| Codex: "represent code using approximately 30% fewer tokens" | SUPPORTED, verbatim | §on tokenization | none |
| Codex: 24 tokens, 2 to 25 spaces | NOT FOUND in paper; true by file count | `p50k_base`: 24 space-only tokens, lengths 2–25 | see Should fix |
| `strawberry` = `st`·`raw`·`berry` (302, 1618, 19772); ` strawberry` = 1 token | SUPPORTED (no source in lesson; the claims sheet says it was not checked) | re-computed from `o200k_base.tiktoken` with a byte-level BPE merge: [302, 1618, 19772]; [101830] | none |
| Zhang: accuracy changes with tokenization | SUPPORTED | "substantial performance variations based on input tokenization differences" (the method varies string formatting) | none |
| CharBench: "weakly correlated with correctness"; position tasks hurt by long tokens | SUPPORTED, verbatim | abstract | none |
| Rumbelow & Watkins: tokens "which had very little involvement in training"; GPT-2/3 could not repeat them | SUPPORTED, verbatim | "may be those which had very little involvement in training" | none |
| Land & Bartolo quote | SUPPORTED, verbatim | "present in the tokenizer vocabulary but that are nearly or entirely absent during model training" | none |
| CS336: "contains an inefficient implementation" | SUPPORTED, verbatim | "Algorithm 1 of R. Sennrich et al. [3] contains an inefficient implementation…" | none |
| WordPiece score; Google never released training code | SUPPORTED | "Google never open-sourced its implementation…"; `freq_of_pair / (first × second)` | none |
| Unigram removes tokens from a big vocabulary | SUPPORTED | "Heuristically make a reasonably big seed vocabulary… until \|V\| reaches a desired vocabulary size" | none |
| ByT5 on raw bytes, 2021 | SUPPORTED | title and abstract | none |
| BLT: "matches tokenization-based LLM performance at scale" | SUPPORTED, verbatim | abstract ("Meta" is not on the abs page) | none |
| H-Net learns where to cut | SUPPORTED | replaces the tokenization pipeline "with a single model learned fully end-to-end" | none |

## Wild cards

| Claim | Status | Evidence | Fix |
|---|---|---|---|
| Sarvam: "4 to 8 tokens per word", "1.4 for English" | SUPPORTED | "often requiring 4 to 8 tokens per word compared to 1.4 for English" | none |
| 68,096 tokens, 4,096 reserved | SUPPORTED | "68,096 tokens, with 4,096 tokens reserved for future expansion" | none |
| 1.4 to 2.1, October 2024 | SUPPORTED | "fertility rates of 1.4-2.1 across all supported languages"; 24 Oct 2024 | none |
| "about a third the size of GPT-4o's" | SUPPORTED (arithmetic) | 68,096 / 200,019 = 0.34 | none |
| Later Sarvam tokenizer under 2.6× on every language | PARTLY | "Sarvam-30B/105B … the only third-party tokenizer under 2.6 everywhere", relative to GPT-4o's English | see Should fix |
| Anthropic: tokenizer for Opus 4.7 and later; older keep previous | SUPPORTED | "introduced with Claude Opus 4.7" | none |
| "approximately 30 percent more tokens" | SUPPORTED, verbatim | token counting page | none |
| Don't reuse old token counts | SUPPORTED | "don't reuse token counts measured on the older model to estimate costs or context window fit" | none |
| Contributes to improved performance | NOT FOUND on cited page | found on the pricing page | Must fix 7 |

## Resources

All 13 URLs return 200. Dates and descriptions hold for: the video (2 h 13 min; chapters 23:50–57:36), minbpe (GPT-4 reproduction, `exercise.md`), CS336, the cookbook (16 Dec 2022, "archived recipe is read-only"), the tiktoken repo (last commit 8 Nov 2026; `_educational.py` has a BPE trainer), HF chapter 6, Anthropic token counting, Petrov and BLT. The two problems (Sennrich "ten lines", GPT-2 "introduced") are in Should fix. The two tool pages are noted under "Could not verify".

## Claims in the lesson with no source attached

| Claim | In `research/lesson-tokenization.md`? |
|---|---|
| `strawberry` split (lines 55–57, 787) | No (sheet says unchecked). Verified here. |
| GPT-6.3 Astra; third-party GPT-6 comparison | Yes, §3.4 |
| Gemini docs name no algorithm | Yes, §5 |
| Vocabulary growth 50,257 / 100,277 / 200,019 | Yes, §3.2 |
| `o200k_base` special ids; GPT-2's only special token | Yes, §1.3, §3.2 |
| Digits in groups of three | Yes, §3.3, §6.5 (OpenAI only) |
| Gemma 3 BPE mode; SentencePiece trains BPE or Unigram | Yes, §5 |
| "chosen: 30,000 to 260,000" (table, line 586) | Partly (30,000 is BERT WordPiece, not BPE; top is 262,144) |
| "about 4 to 5 times more steps for English" | Partly (follows from 4 characters per token) |
| Attention cost grows faster than length | No (standard background; see Should fix) |
| Streaming `�` when a character is split | No (follows from UTF-8) |
| A word at the start of a prompt can cost more | No |
| Prompt caching matches a prefix of token ids | No |
| Vocabulary size fixed in the first and last layers | No (standard background) |
| `usage` field; vendors add tokens around messages | Yes, §3.4, §4 |
| "No vendor attributes the strawberry error to tokenization" | Yes, §6.3 "Not found" |
| "every released model opened ships BPE"; nothing tokenizer-free in production | Yes, §8 |
