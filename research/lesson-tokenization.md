# Verified claims sheet: "Tokenization: build BPE"

Compiled 25 December 2026. Every source below was opened on that date. "Page date" is the date the page itself shows; "undated" means the page shows none, so only the retrieval date (25 Dec 2026) applies.

**How the checks were done.** Pages and raw files were fetched with `curl` or a web fetch and read. Counts marked *(counted from file)* come from downloading the vendor's own vocabulary file and counting its entries with a short Python snippet. Nothing was installed, and no tokenizer library was run. Anything I could not open or confirm is in the last section.

**Labels.** *Documented*: the vendor or author states it. *Counted*: read from the vendor's own file. *Inferred*: follows from documented facts, but no one states it. *Not public*: no primary source found.

---

## 1. Where BPE came from

### 1.1 Gage (1994): the compression algorithm

- **Claim.** BPE started as a data compression method that repeatedly replaces the most frequent pair of adjacent bytes with a byte that is not in the data.
- **Quote.** "This article describes a simple general-purpose data compression algorithm, called Byte Pair Encoding (BPE), which provides almost as much compression as the popular Lempel, Ziv, and Welch (LZW) method." and "The algorithm compresses data by finding the most frequently occurring pairs of adjacent bytes in the data and replacing all instances of the pair with a byte that was not in the original data. The algorithm repeats this process until no further compression is possible, either because there are no more frequently occurring pairs or there are no more unused bytes to represent pairs."
- **URL.** https://jacobfilipp.com/DrDobbs/articles/CUJ/1994/9402/gage/gage.htm (a mirror of the Dr. Dobb's / C Users Journal archive)
- **Page date.** February 1994 (header: "February 1994/A New Algorithm for Data Compression").
- **Citation to use.** "Philip Gage. 1994. A New Algorithm for Data Compression. C Users J., 12(2):23–38, February." This is the reference exactly as Sennrich et al. print it.
- **Limit worth teaching.** Gage's version can only make as many merges as there are unused byte values, and it compresses each block separately with its own pair table. A tokenizer instead mints new ids above 255 and keeps one merge table for everything.

### 1.2 Sennrich, Haddow, Birch (2015/2016): BPE for subword units

- **Claim.** The paper adapted BPE to split words into subword units for neural machine translation, and showed gains over a back-off dictionary on two language pairs.
- **Quote (abstract).** "...we introduce a simpler and more effective approach, making the NMT model capable of open-vocabulary translation by encoding rare and unknown words as sequences of subword units." and "...empirically show that subword models improve over a back-off dictionary baseline for the WMT 15 translation tasks English-German and English-Russian by 1.1 and 1.3 BLEU, respectively."
- **Quote (method, section 3.2).** "Byte Pair Encoding (BPE) (Gage, 1994) is a simple data compression technique that iteratively replaces the most frequent pair of bytes in a sequence with a single, unused byte. We adapt this algorithm for word segmentation. Instead of merging frequent pairs of bytes, we merge characters or character sequences."
- **Quote (vocabulary size).** "The final symbol vocabulary size is equal to the size of the initial vocabulary, plus the number of merge operations – the latter is the only hyperparameter of the algorithm."
- **URL.** https://arxiv.org/abs/1508.07909 (PDF read: https://arxiv.org/pdf/1508.07909v5)
- **Page date.** Submitted 31 Aug 2015; last revised 10 Jun 2016 (v5). Comment: "accepted at ACL 2016".
- **Limits (all from the paper's own text).**
  - It works on characters, not bytes: "we merge characters or character sequences".
  - It needs text already split into words, and never merges across them: "For efficiency, we do not consider pairs that cross word boundaries." Each word carries "a special end-of-word symbol".
  - The evidence is translation only, on two language pairs (English-German and English-Russian), with 59 500 merge operations, or 89 500 for joint BPE. It says nothing about language models.
  - The paper's Algorithm 1 already names a function `get_stats`; its merge function is `merge_vocab`.

### 1.3 GPT-2: byte-level BPE, vocabulary 50,257

- **Claim.** GPT-2 used a byte-level BPE with a vocabulary of 50,257. *Documented.*
- **Quote (GPT-2 paper, section 2.2 and 2.3).** "In contrast, a byte-level version of BPE only requires a base vocabulary of size 256." and "The vocabulary is expanded to 50,257."
- **Quote (same section, why a pre-split is needed).** "We observed BPE including many versions of common words like dog since they occur in many variations such as dog. dog! dog? ... To avoid this, we prevent BPE from merging across character categories for any byte sequence. We add an exception for spaces..."
- **URL.** https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf
- **Page date.** The PDF shows no date. Karpathy's `lecture.md` dates it "from OpenAI in 2019".

- **Claim.** 50,257 = 256 byte tokens + 50,000 merges + 1 special token. *Counted from OpenAI's own files; no single OpenAI sentence states the sum.*
- **Evidence.**
  - `vocab.bpe` for GPT-2 has a `#version: 0.2` header line followed by exactly 50,000 merge lines *(counted from file)*. URL: https://openaipublic.blob.core.windows.net/gpt-2/models/124M/vocab.bpe
  - `encoder.json` has exactly 50,257 entries, and `<|endoftext|>` has id 50256, the highest id *(counted from file)*. URL: https://openaipublic.blob.core.windows.net/gpt-2/models/124M/encoder.json
  - `hparams.json` says `"n_vocab": 50257`. URL: https://openaipublic.blob.core.windows.net/gpt-2/models/124M/hparams.json
  - `encoder.py` builds the 256-entry byte table with `for b in range(2**8)`, and reads merges with `bpe_data.split('\n')[1:-1]`. URL: https://github.com/openai/gpt-2/blob/master/src/encoder.py (last commit to this file: 16 May 2019).
  - tiktoken's registry agrees: `"explicit_n_vocab": 50257` and `"special_tokens": {ENDOFTEXT: 50256}` for `gpt2`. URL: https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py
- **GPT-2's pre-split regex, exactly as in `encoder.py`.**
  `'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+`
  The line above it carries OpenAI's own comment: "Should haved added re.IGNORECASE so BPE merges can happen for capitalized versions of contractions".

---

## 2. Karpathy: `minbpe` and "Let's build the GPT Tokenizer"

### 2.1 The repo

- **URL.** https://github.com/karpathy/minbpe
- **Dates.** Created 16 Feb 2024. Last commit on `master`: 22 Apr 2024 (merge of PR #67, "add gnp/minbpe-rs as community extensions in README.md"). The GitHub API reports the last push to the repo as 1 Jul 2024.
- **README, first lines.** "Minimal, clean code for the (byte-level) Byte Pair Encoding (BPE) algorithm commonly used in LLM tokenization. The BPE algorithm is "byte-level" because it runs on UTF-8 encoded strings."
- **README on history.** "This algorithm was popularized for LLMs by the GPT-2 paper and the associated GPT-2 code release from OpenAI. Sennrich et al. 2015 is cited as the original reference for the use of BPE in NLP applications. Today, all modern LLMs (e.g. GPT, Llama, Mistral) use this algorithm to train their tokenizers."
  - Caution for the lesson: that last sentence was written in early 2024 and is Karpathy's summary, not a survey.
- **Files the README lists.** `minbpe/base.py` (the `Tokenizer` base class), `minbpe/basic.py` (`BasicTokenizer`), `minbpe/regex.py` (`RegexTokenizer`), `minbpe/gpt4.py` (`GPT4Tokenizer`, which "exactly reproduces the tokenization of GPT-4 in the tiktoken library"), plus `train.py`, `exercise.md` and `lecture.md`.
- **Function names.** Confirmed in https://github.com/karpathy/minbpe/blob/master/minbpe/base.py :
  - `def get_stats(ids, counts=None):` with docstring "Given a list of integers, return a dictionary of counts of consecutive pairs. Example: [1, 2, 3, 1, 2] -> {(1, 2): 2, (2, 3): 1, (3, 1): 1}"
  - `def merge(ids, pair, idx):` with docstring "In the list of integers (ids), replace all consecutive occurrences of pair with the new integer token idx. Example: ids=[1, 2, 3, 1, 2], pair=(1, 2), idx=4 -> [4, 3, 4]"
- **Vocabulary = 256 + N merges.** Confirmed in https://github.com/karpathy/minbpe/blob/master/minbpe/basic.py : `assert vocab_size >= 256`, `num_merges = vocab_size - 256`, and inside the loop `idx = 256 + i`. The README quick start says the same: `tokenizer.train(text, 256 + 3) # 256 are the byte tokens, then do 3 merges`.
- **README on special tokens.** "if you train with vocab_size of 32768, then the first 256 tokens are raw byte tokens, the next 32768-256 are merge tokens, and after those you can add the special tokens."

### 2.2 The video

- **URL.** https://www.youtube.com/watch?v=zduSFxRajkE
- **Title, channel.** "Let's build the GPT Tokenizer", Andrej Karpathy.
- **Publish date.** 20 Feb 2024 (page metadata: `2024-02-20T09:11:35-08:00`). Length 8,014 seconds (2 h 13 min 34 s).
- **Chapter list, copied exactly from the video description** (read from the YouTube page's own data):

```
00:00:00 intro: Tokenization, GPT-2 paper, tokenization-related issues
00:05:50 tokenization by example in a Web UI (tiktokenizer)
00:14:56 strings in Python, Unicode code points
00:18:15 Unicode byte encodings, ASCII, UTF-8, UTF-16, UTF-32
00:22:47 daydreaming: deleting tokenization
00:23:50 Byte Pair Encoding (BPE) algorithm walkthrough
00:27:02 starting the implementation
00:28:35 counting consecutive pairs, finding most common pair
00:30:36 merging the most common pair
00:34:58 training the tokenizer: adding the while loop, compression ratio
00:39:20 tokenizer/LLM diagram: it is a completely separate stage
00:42:47 decoding tokens to strings
00:48:21 encoding strings to tokens
00:57:36 regex patterns to force splits across categories
01:11:38 tiktoken library intro, differences between GPT-2/GPT-4 regex
01:14:59 GPT-2 encoder.py released by OpenAI walkthrough
01:18:26 special tokens, tiktoken handling of, GPT-2/GPT-4 differences
01:25:28 minbpe exercise time! write your own GPT-4 tokenizer
01:28:42 sentencepiece library intro, used to train Llama 2 vocabulary
01:43:27 how to set vocabulary set? revisiting gpt.py transformer
01:48:11 training new tokens, example of prompt compression
01:49:58 multimodal [image, video, audio] tokenization with vector quantization
01:51:41 revisiting and explaining the quirks of LLM tokenization
02:10:20 final recommendations
02:12:50 ??? :)
```

- **Links in the description.** Colab: https://colab.research.google.com/drive/1y0KnCFZvGVf_odSfcNAws6kcDD7HsI0L?usp=sharing ; exercise: https://github.com/karpathy/minbpe/blob/master/exercise.md ; tiktokenizer: https://tiktokenizer.vercel.app
- **Description's own framing.** "In the process, we will see that a lot of weird behaviors and problems of LLMs actually trace back to tokenization."

---

## 3. OpenAI `tiktoken`

Sources: https://github.com/openai/tiktoken/blob/main/tiktoken/model.py (last changed 17 Aug 2026) and https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py . Latest release 0.14.0, 17 Aug 2026. Latest commit on `main`: 8 Nov 2026.

### 3.1 Encodings and the models mapped to each (*Documented* in `model.py`)

| Encoding | Models mapped to it in `model.py` |
|---|---|
| `o200k_base` | `gpt-4o`, `gpt-4.1`, `gpt-5`, `o1`, `o3`, `o4-mini`; prefixes `gpt-5`, `gpt-4.5-`, `gpt-4.1-`, `chatgpt-4o-`, `gpt-4o-`, `o1-`, `o3-`, `o4-mini-`, `ft:gpt-4o` |
| `o200k_harmony` | prefix `gpt-oss-` |
| `cl100k_base` | `gpt-4`, `gpt-3.5-turbo`, `text-embedding-ada-002`, `text-embedding-3-small`, `text-embedding-3-large`, `davinci-002`, `babbage-002` |
| `p50k_base` | `text-davinci-002`, `text-davinci-003`, Codex models (all marked DEPRECATED) |
| `p50k_edit` | `text-davinci-edit-001`, `code-davinci-edit-001` (DEPRECATED) |
| `r50k_base` | `davinci`, `curie`, `babbage`, `ada` and old embeddings (DEPRECATED) |
| `gpt2` | `gpt2`, `gpt-2` |

`ENCODING_CONSTRUCTORS` lists exactly seven encodings: `gpt2`, `r50k_base`, `p50k_base`, `p50k_edit`, `cl100k_base`, `o200k_base`, `o200k_harmony`. There is nothing newer than `o200k_harmony` in the repo.

### 3.2 Vocabulary sizes

tiktoken defines `n_vocab` as `self.max_token_value + 1` (in `tiktoken/core.py`). Only `gpt2`, `r50k_base` and `p50k_base` declare an explicit size.

| Encoding | Mergeable tokens *(counted from file)* | Special tokens (from `openai_public.py`) | `n_vocab` (highest id + 1) | Status |
|---|---|---|---|---|
| `gpt2` / `r50k_base` | 50,256 (256 single bytes + 50,000 merges) | `<|endoftext|>` = 50256 | 50,257 | *Documented* (`explicit_n_vocab`) |
| `p50k_base` | 50,280 | `<|endoftext|>` = 50256 | 50,281 | *Documented* (`explicit_n_vocab`) |
| `cl100k_base` | 100,256 (256 single bytes + 100,000 merges) | 5: ids 100257 to 100260, and 100276 | 100,277 | *Counted / Inferred*; the registry gives no explicit number |
| `o200k_base` | 199,998 (256 single bytes + 199,742 merges) | `<|endoftext|>` = 199999, `<|endofprompt|>` = 200018 | 200,019 | *Counted / Inferred* |
| `o200k_harmony` | same as `o200k_base` | adds ids 199998 and 200000 to 201087 | 201,088 | *Inferred* from the code |

Vocabulary files: `https://openaipublic.blob.core.windows.net/encodings/<name>.tiktoken`.

### 3.3 The regex pre-split (*Documented*, copied from `openai_public.py`)

- `cl100k_base`:
  `'(?i:[sdmt]|ll|ve|re)|[^\r\n\p{L}\p{N}]?+\p{L}++|\p{N}{1,3}+| ?[^\s\p{L}\p{N}]++[\r\n]*+|\s++$|\s*[\r\n]|\s+(?!\S)|\s`
- `o200k_base` is seven alternatives joined by `|`: two for letter runs (with case and contraction handling), then `\p{N}{1,3}`, ` ?[^\s\p{L}\p{N}]+[\r\n/]*`, `\s*[\r\n]+`, `\s+(?!\S)`, `\s+`.
- Both split digits into groups of at most three: `\p{N}{1,3}`.
- The code carries this OpenAI comment on `o200k_base`: "This regex could be made more efficient. If I was the one working on this encoding, I would have done a few other things differently too, e.g. I think you can allocate tokens more efficiently across languages."

### 3.4 Which encoding the current flagship uses (December 2026)

- **Claim.** OpenAI's flagship today is GPT-6.3 Astra. *Documented.*
  - Quote: "use GPT-6.3 Astra, our flagship model for complex reasoning and coding. Choose GPT-6.2 Sol to balance intelligence and cost, or GPT-6 Luna for cost-sensitive, high-volume workloads."
  - URL: https://developers.openai.com/api/docs/models (undated). The model page https://developers.openai.com/api/docs/models/gpt-6.3-astra says nothing about its tokenizer or encoding.
- **Claim.** tiktoken does not map any GPT-6 model name to an encoding. *Documented by absence.* `model.py` has no `gpt-6` entry, and an unknown name raises `KeyError`: "Could not automatically map {model_name} to a tokeniser."
  - Issue #608, "Update for gpt-6 models" (24 Sep 2026, closed): https://github.com/openai/tiktoken/issues/608
  - Issue #629, "Updated Base Encoding for Newer OAI models" (3 Nov 2026, open, no reply): https://github.com/openai/tiktoken/issues/629
  - PR #616, "fix(model): recognize GPT-6 family model names" (9 Oct 2026, still open): https://github.com/openai/tiktoken/pull/616
- **Claim.** GPT-5 family models map to `o200k_base`. *Documented.* The 17 Aug 2026 commit "Fail open for GPT-5 model tokenisers (#596)" changed the prefix from `"gpt-5-"` to `"gpt-5"`, so `gpt-5.5`, `gpt-5.6-sol` and similar names resolve to `o200k_base`.
- **Which encoding GPT-6 uses: Not public.** No OpenAI statement found. The only evidence is a third-party experiment quoted by a commenter in issue #608: "All seven GPT models (5.5, 5.6 Sol/Terra/Luna, 6 Astra/Sol/Luna) report 44,794 tokens and match each other on every one of the 31 fixtures." The author of PR #616 says of it: "This establishes a practical compatibility basis, not an authoritative guarantee of identical API token usage." Teach it as "probably still `o200k_base`, unconfirmed".
- **What OpenAI documents instead.** A free server-side counter. Quote: "Counting input tokens with the Responses input-token counting API (POST /v1/responses/input_tokens) is free and does not consume your model's normal inference quota." URL: https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them ("Updated: 23 days ago" when read, so early Dec 2026).

---

## 4. Anthropic

Docs URL: https://platform.claude.com/docs/en/build-with-claude/token-counting (undated; read 25 Dec 2026).

| Fact | Label | Quote and source |
|---|---|---|
| There is a token counting endpoint. | Documented | `POST https://api.anthropic.com/v1/messages/count_tokens`; "The token counting endpoint accepts the same structured list of inputs for creating a message, including support for system prompts, tools, images, and PDFs." (token counting page) |
| Counts are estimates. | Documented | "The token count is an **estimate**. In some cases, the actual number of input tokens used when creating a message might differ by a small amount." (same page) |
| Counts may include tokens Anthropic adds, which are not billed. | Documented | "Token counts might include tokens added automatically by Anthropic for system optimizations. **You are not billed for system-added tokens**." (same page) |
| It is free, with its own rate limits. | Documented | "Token counting is **free to use** but subject to requests per minute rate limits based on your usage tier." (same page) |
| Newer models use a newer tokenizer that produces more tokens. | Documented | "Claude 4.7 and later models and Claude Mythos Preview use a newer tokenizer. The same input text produces approximately 30 percent more tokens than on earlier models. The exact increase depends on the content and workload shape." (same page) |
| The count depends on the model id you pass. | Documented | "The token counting endpoint counts under the tokenizer of the `model` you pass." and "Usage and billing on these models reflect this tokenizer's counts." (same page) |
| The old tokenizer is still used by older models. | Documented | "Claude Sonnet 4.6 and earlier models use the previous tokenizer." (https://platform.claude.com/docs/en/about-claude/models/overview) |
| An official local tokenizer for current Claude models. | Not public | No such package appears in the docs. The docs point only to the API endpoint. |
| The old local tokenizer is not accurate for Claude 3 or later. | Documented | "This package can be used to count tokens for Anthropic's older models. As of the Claude 3 models, this algorithm is no longer accurate, but can be used as a very rough approximation. We suggest that you rely on `usage` in the response body wherever possible." Repo: https://github.com/anthropics/anthropic-tokenizer-typescript (archived; last push 4 Mar 2024) |
| The algorithm and vocabulary size of the current Claude tokenizer. | Not public | The glossary says only that tokens "can correspond to words, subwords, characters, or even bytes (in the case of Unicode)". No vocabulary file, size or algorithm is published. |
| Do not use tiktoken to count Claude tokens. | Inferred | Follows from the rows above: different vendor, different tokenizer, and Anthropic's own old package is already called inaccurate. No public doc page I opened says this in so many words. |

---

## 5. Open models

Vocabulary numbers below were read from each publisher's own `tokenizer.json`, tokenizer code or paper.

| Model | Type | Vocabulary | Source and date |
|---|---|---|---|
| **Llama 3.x** (3, 3.1, 3.3) | BPE, loaded through tiktoken | Paper: "We use a vocabulary with 128K tokens. Our token vocabulary combines 100K tokens from the tiktoken tokenizer with 28K additional tokens to better support non-English languages." File: 128,000 base tokens *(counted)*, plus 256 reserved special tokens in code = 128,256 *(inferred from code)* | Paper https://arxiv.org/abs/2407.21783 (31 Jul 2024, rev. 23 Nov 2024); code https://github.com/meta-llama/llama-models/blob/main/models/llama3/tokenizer.py |
| **Llama 4** | BPE, loaded through tiktoken, with the constant named `O200K_PATTERN` as its regex | 200,000 base tokens *(counted)*, plus 2,048 reserved special tokens in code = 202,048 *(inferred from code)* | https://github.com/meta-llama/llama-models/blob/main/models/llama4/tokenizer.py (last commit 2 Jun 2025). Hugging Face tokenizer files are gated. |
| **Qwen2.5** | Byte-level BPE | Paper: "byte-level byte-pair encoding (BBPE...) with a vocabulary of 151,643 regular tokens. We have expanded the set of control tokens from 3 to 22". File: 151,643 + 22 = 151,665 | https://arxiv.org/abs/2412.15115 (19 Dec 2024); https://huggingface.co/Qwen/Qwen2.5-7B-Instruct |
| **Qwen3** | Byte-level BPE | Paper: "a vocabulary size of 151,669". File: 151,643 + 26 added = 151,669 | https://arxiv.org/abs/2505.09388 (14 May 2025); https://huggingface.co/Qwen/Qwen3-8B |
| **Qwen3.8** | BPE (`tokenizer.json` model type "BPE") | 248,044 + 33 added = 248,077 *(counted)* | https://huggingface.co/Qwen/Qwen3.8-27B (created 5 Aug 2026) |
| **Qwen4** (newest; `Qwen4-35B-A3B`, 3 Dec 2026) | BPE, loaded through tiktoken | README-tokenizer.md: "Qwen4 uses the same BPE vocabulary as the Qwen3.5 series. The Qwen4 tokenizer loads the original vocabulary file through `tiktoken`". Compat file: 248,044 + 33 = 248,077 *(counted)* | https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/README-tokenizer.md |
| **DeepSeek-V3 / R1** | Byte-level BPE | Paper: "The tokenizer for DeepSeek-V3 employs Byte-level BPE (Shibata et al., 1999) with an extended vocabulary of 128K tokens." File: 128,000 + 818 added tokens; highest id + 1 = 128,815. R1's file is identical in these numbers. | https://arxiv.org/abs/2412.19437 (27 Dec 2024); https://huggingface.co/deepseek-ai/DeepSeek-V3 ; https://huggingface.co/deepseek-ai/DeepSeek-R1 |
| **DeepSeek-V4.1-Flash** (newest; 12 Dec 2026) | BPE | 128,000 + 1,283 added; highest id + 1 = 129,280 *(counted)* | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 |
| **Mistral, Tekken** (Mistral NeMo, Jul 2024) | BPE, "based on Tiktoken" | `tekken.json`: `default_vocab_size` 131072, `default_num_special_tokens` 1000. Mistral: "Mistral NeMo uses a new tokenizer, Tekken, based on Tiktoken, that was trained on over more than 100 languages". Docs: "V3-Tekken: Different version based on tiktoken, opposed to the other versions based on sentencepiece." | https://mistral.ai/news/mistral-nemo (18 Jul 2024); https://docs.mistral.ai/guides/tokenization/ ; https://huggingface.co/mistralai/Mistral-Nemo-Instruct-2407 |
| **Mistral Large 4** (30 Sep 2026) | BPE (Tekken) | `tekken.json`: `default_vocab_size` 204800, 1,000 special tokens | https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B |
| **Gemma 3** | SentencePiece, **BPE** model type, with byte fallback and split digits | Paper: "We use the same tokenizer as Gemini 2.0: a SentencePiece tokenizer with split digits, preserved whitespace, and byte-level encodings... The resulting vocabulary has 262k entries." The model file's own header says model type BPE, vocab size 262,144 *(read from file)*. The SentencePiece README lists "BPE Model: Gemma 3 (256k vocab)". | https://arxiv.org/abs/2503.19786 (25 Mar 2025); https://github.com/google/gemma_pytorch/tree/main/tokenizer ; https://github.com/google/sentencepiece |
| **Gemini** | Not stated in the Gemini API docs | The docs give a rule of thumb and a `count_tokens` method, and no algorithm or vocabulary size. The only primary statement is the Gemma 3 paper's "the same tokenizer as Gemini 2.0". | https://aistudio.google.com/docs/tokens (the old `ai.google.dev/gemini-api/docs/tokens` redirects here) |
| **BERT** (for contrast) | WordPiece | "We use WordPiece embeddings (Wu et al., 2016) with a 30,000 token vocabulary." `bert-base-uncased` file: 30,522 entries. | https://arxiv.org/abs/1810.04805 (11 Oct 2018); https://huggingface.co/google-bert/bert-base-uncased |

**Summary for the lesson.** Every current open LLM checked here uses BPE: Llama 3 and 4, Qwen 2.5 through 4, DeepSeek V3 through V4.1, Mistral Tekken, and Gemma 3. SentencePiece is a library, not an algorithm: it can train BPE or unigram, and Gemma 3 uses its BPE mode. WordPiece survives in BERT-style encoders. I did not find a current flagship open LLM that uses SentencePiece-unigram.

**How they differ, one line each** (Hugging Face LLM course, chapter 6, undated):
- **BPE** starts from a small alphabet and repeatedly merges the *most frequent* adjacent pair. https://huggingface.co/learn/llm-course/chapter6/5
- **WordPiece** also merges upward, but picks the pair with the best score: "score = (freq_of_pair) / (freq_of_first_element × freq_of_second_element)". The course warns: "Google never open-sourced its implementation of the training algorithm of WordPiece, so what follows is our best guess". https://huggingface.co/learn/llm-course/chapter6/6
- **Unigram** goes the other way: "it starts from a big vocabulary and removes tokens from it until it reaches the desired vocabulary size." https://huggingface.co/learn/llm-course/chapter6/7

---

## 6. Facts for teaching

### 6.1 UTF-8 byte lengths

- **Source.** RFC 3629, "UTF-8, a transformation format of ISO 10646", November 2003. https://www.rfc-editor.org/rfc/rfc3629.txt
- **The table, as printed in the RFC.**

```
Char. number range  |        UTF-8 octet sequence
0000 0000-0000 007F | 0xxxxxxx
0000 0080-0000 07FF | 110xxxxx 10xxxxxx
0000 0800-0000 FFFF | 1110xxxx 10xxxxxx 10xxxxxx
0001 0000-0010 FFFF | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
```

- **What follows from the table.**
  - ASCII (U+0000 to U+007F): 1 byte. `A` is 1 byte.
  - Latin letters with accents (U+0080 to U+07FF): 2 bytes. `é` (U+00E9) is 2 bytes.
  - Devanagari: 3 bytes per code point. The Unicode chart gives "Devanagari, Range: 0900–097F" (https://www.unicode.org/charts/PDF/U0900.pdf, Unicode 18.0). `न` is 3 bytes. `नमस्ते` is 6 code points and 18 bytes.
  - Most emoji sit above U+FFFF: 4 bytes. `😀` (U+1F600) is 4 bytes.
  - Not every emoji is 4 bytes. `❤` (U+2764) is 3 bytes, and with the variation selector U+FE0F it is 6.
- **ZWJ sequences.** Unicode UTS #51: "emoji ZWJ sequence — An emoji sequence with at least one joiner character", with `ZWJ := \x{200d}`, and "To the user of such a system, these behave like single emoji characters, even though internally they are sequences." https://www.unicode.org/reports/tr51/
  - The joiner U+200D is itself 3 bytes.
  - The family emoji 👨‍👩‍👧‍👦 is 7 code points (4 emoji and 3 joiners) and 25 bytes: 4×4 + 3×3.
  - A thumbs up with a skin tone, 👍🏽, is 2 code points and 8 bytes. A flag such as 🇮🇳 is 2 regional indicator code points and 8 bytes.
  - These byte counts are plain arithmetic on the RFC table, checked with Python's `str.encode("utf-8")`.

### 6.2 Non-English text costs more tokens

- **Primary source.** Petrov, La Malfa, Torr, Bibi, "Language Model Tokenizers Introduce Unfairness Between Languages", NeurIPS 2023. https://arxiv.org/abs/2305.15425 (17 May 2023, revised 20 Oct 2023).
  - Definition: "The ratio |t(sA)|/|t(sB)| is the premium for A relative to B."
  - "the tokenizer employed by ChatGPT (OpenAI, 2022) and GPT-4 (OpenAI, 2023) uses about 1.6 times more tokens to encode the same text in Italian as it does in English, 2.6 times for Bulgarian and 3 times for Arabic. For Shan —the native language of people from the Shan State in Myanmar— that difference can be as high as 15 times."
  - "Portuguese is closest to parity with English for the ChatGPT and GPT-4 tokenizer but still requires about 50% more tokens for the same content."
  - "these discrepancies lead to users of some languages paying at least 2.5 times more for the same task as users of English."
  - Scope: measured on FLORES-200 with `cl100k_base`, the 2023 tokenizer. Do not present these as current numbers.
- **Newer and India-specific.** Arimbur, Ghosh, Sam, "The Indic Token Tax in 2026". https://arxiv.org/abs/2611.13058 (9 Nov 2026, revised 15 Nov 2026). One preprint, not peer reviewed.
  - "On GPT-4o's tokenizer the same content needs between 1.57 times (Hindi) and 5.01 times (Odia) the tokens of English, and 13.7 times for Santali in Ol Chiki script; GPT-4's tokenizer needs up to 12.8 times."
  - "a support bot handling 100,000 chats a month on GPT-4o would cost about INR 56,640 in English and INR 102,829 in Marathi; these are estimates, not measured production costs."
- **Llama 3's own numbers (English).** "our new tokenizer improves compression rates on a sample of English data from 3.17 to 3.94 characters per token." https://arxiv.org/abs/2407.21783

### 6.3 "How many r's in strawberry"

Be careful here. The link to tokenization is widely asserted and only partly shown.

- **Asserted.** Karpathy's lecture notes list "Why can't LLM spell words? **Tokenization**." as a motivating claim, with no experiment. https://github.com/karpathy/minbpe/blob/master/lecture.md
- **Asserted in a peer-reviewed paper, then studied in synthetic tasks.** Cosma et al., "The Strawberry Problem" (EMNLP 2025): "Large Language Models (LLMs) consistently fail at simple character-level tasks, such as counting letters in words, due to a fundamental limitation: tokenization." What they *show*: "Using a suite of 19 synthetic tasks ... such capabilities emerge suddenly and only late in training." https://arxiv.org/abs/2505.14172 (20 May 2025)
- **Shown: changing the tokenization changes counting accuracy.** Zhang, Cao, You: "uncovering substantial performance variations based on input tokenization differences." https://arxiv.org/abs/2410.19730 (25 Oct 2024)
- **Shown: for counting, tokenization explains little.** Uzan and Pinter, CharBench (AAAI-26): "For counting tasks, we find that tokenization properties are weakly correlated with correctness, while the length of the queried word and the actual character count play a more significant part. In contrast, for tasks requiring intra-word positional understanding, performance is negatively correlated with the length of the token containing the queried character". The same abstract notes "recent studies offer conflicting conclusions about the role of tokenization". https://arxiv.org/abs/2508.02591 (4 Aug 2025, revised 6 Apr 2026)
- **Honest wording for the lesson.** "The model never sees letters, only token ids, so it has to learn spelling indirectly. That is a plausible reason for letter-counting errors. The research is mixed: tokenization clearly matters for *where* a letter sits in a word, and less clearly for *how many* there are."
- **Not found.** A statement from OpenAI, Anthropic or Google attributing the strawberry error to tokenization.

### 6.4 Glitch tokens and SolidGoldMagikarp

- **Original source.** Jessica Rumbelow and Matthew Watkins, "SolidGoldMagikarp (plus, prompt generation)", LessWrong, 5 Feb 2023. https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation
  - Observed: "We have found a set of anomalous tokens which result in a previously undocumented failure mode for GPT-2 and GPT-3 models." They were found by "carrying out k-means clustering over the embedding space of the GPT token set." Asked to repeat it, the model answers with something else: "' SolidGoldMagikarp' is repeated back as 'distribute'."
  - Hypothesis, in the authors' words: "The anomalous tokens may be those which had very little involvement in training."
- **Peer-reviewed follow-up.** Land and Bartolo, "Fishing for Magikarp: Automatically Detecting Under-trained Tokens in Large Language Models", EMNLP 2024. "'glitch tokens', tokens present in the tokenizer vocabulary but that are nearly or entirely absent during model training, have been observed across various models". https://arxiv.org/abs/2405.05417 (8 May 2024)
- **Teaching point.** The tokenizer is trained separately from the model. A token can exist in the vocabulary and almost never appear in the model's training data.

### 6.5 Numbers and arithmetic

- **Documented in code.** `cl100k_base` and `o200k_base` cut digit runs into pieces of at most three digits, left to right: `\p{N}{1,3}`. DeepSeek-V3 uses the same split (`\p{N}{1,3}` in its `tokenizer.json`). Qwen splits every digit on its own (`\p{N}`). Gemma 3 uses "split digits".
- **Measured effect.** Singh and Strouse, "Tokenization counts: the impact of tokenization on arithmetic in frontier LLMs". https://arxiv.org/abs/2402.14903 (22 Feb 2024)
  - "popular models like LLaMa and PaLM opting for single-digit tokenization while GPT-3.5 and GPT-4 have separate tokens for each 1-, 2-, and 3-digit numbers."
  - "right-to-left tokenization (enforced by comma separating numbers at inference time) leads to largely improved performance." and "model accuracy is up to 20% higher when using R2L tokenization". Figure 1: with normal left-to-right input GPT-3.5 scores 75.6% and GPT-4 84.4%; with right-to-left comma grouping GPT-3.5 scores 97.8% and GPT-4 98.9%. (Corrected 25 Dec 2026: 75.6% and 84.4% are the two models without commas, not before and after.)
  - Scope: GPT-3.5 and GPT-4 as of March 2023. The authors add that "larger models are better able to override the tokenization-induced effects".

### 6.6 Code and whitespace

- **Who added whitespace-run tokens.** It was Codex (`p50k_base`), not `cl100k_base`. *Documented.* "The largest source of inefficiency arises from encoding whitespace, so we add an additional set of tokens for representing whitespace runs of different lengths. This allows us to represent code using approximately 30% fewer tokens." https://arxiv.org/abs/2107.03374 (7 Jul 2021)
- **Counted from the vocabulary files.**
  - `r50k_base` (GPT-3): 0 tokens made only of two or more spaces.
  - `p50k_base` (Codex): 24 such tokens, ids 50257 to 50280, for runs of 2 to 25 spaces. They are exactly the 24 ids that `p50k_base` adds on top of `r50k_base`.
  - `cl100k_base`: 85 such tokens, the longest 128 spaces.
  - `o200k_base`: 83 such tokens, the longest 128 spaces.
- **So the accurate statement is:** Codex added 24 whitespace tokens by hand. `cl100k_base` and `o200k_base` contain many space-run tokens too. Whether OpenAI added those by hand or the training data produced them is *not public*.
- **Related.** DeepSeek-V3: "the new pretokenizer introduces tokens that combine punctuations and line breaks. However, this trick may introduce the token boundary bias". https://arxiv.org/abs/2412.19437

---

## 7. Rules of thumb that vendors document

| Vendor | Statement | URL and date |
|---|---|---|
| OpenAI | "1 token is approximately 4 characters. 1 token is approximately three-quarters of a word. 100 tokens are approximately 75 words. These are estimates, not exact counts. Sentence and paragraph lengths vary, and other languages can have different relationships between characters, words, and tokens." | https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them (title now "Understanding and counting tokens"; "Updated: 23 days ago" when read) |
| OpenAI (tiktoken README) | "On average, in practice, each token corresponds to about 4 bytes." | https://github.com/openai/tiktoken/blob/main/README.md |
| Anthropic, older models | "...earlier models, on which a token represents approximately 3.5 English characters." | https://platform.claude.com/docs/en/about-claude/glossary (undated) |
| Anthropic, current models | "1M tokens is roughly 555k words or 2.5M Unicode characters on the current tokenizer (introduced with Claude Opus 4.7); models before it fit about 750k words in 1M tokens. 200k tokens is roughly 150k words." | https://platform.claude.com/docs/en/about-claude/models/overview (undated) |
| Google Gemini | "For Gemini models, a token is equivalent to about 4 characters. 100 tokens is equal to about 60-80 English words." | https://aistudio.google.com/docs/tokens (undated) |

*Inferred from Anthropic's own figures:* 555k words per 1M tokens is about 0.56 words per token, and 2.5M characters per 1M tokens is about 2.5 characters per token on current Claude models. The "0.75 words per token" rule is therefore wrong for current Claude models by Anthropic's own numbers.

---

## 8. Beyond BPE (Go deeper)

| Idea | One line | Source | Solidity |
|---|---|---|---|
| Unigram LM (Kudo 2018) | Trains subwords with a unigram language model and samples different segmentations during training: "we propose a new subword segmentation algorithm based on a unigram language model." | https://arxiv.org/abs/1804.10959 (29 Apr 2018, ACL 2018) | Shipped. It is one of SentencePiece's two modes; the SentencePiece README's example is "Unigram Model: T5-base (32k vocab)". |
| SentencePiece | Trains subword models "directly from raw sentences", with no word splitting first. | https://arxiv.org/abs/1808.06226 (19 Aug 2018, EMNLP 2018 demo) | Shipped (Gemma 3, per section 5). |
| BPE-dropout | Randomly skips merges during training so the model sees several segmentations: "improves translation quality up to 3 BLEU compared to BPE". | https://arxiv.org/abs/1910.13267 (29 Oct 2019, ACL 2020) | Single paper, on translation. Supported in SentencePiece. No evidence found of use in a current LLM. |
| ByT5 | A standard Transformer run directly on UTF-8 bytes: "byte-level models are competitive with their token-level counterparts" and "significantly more robust to noise". | https://arxiv.org/abs/2105.13626 (28 May 2021, TACL 2022) | Research models released by Google. Not used in a flagship LLM. |
| Byte Latent Transformer (Meta) | Groups bytes into patches of varying size by next-byte entropy: "for the first time, matches tokenization-based LLM performance at scale", studied "up to 8B parameters and 4T training bytes". | https://arxiv.org/abs/2412.09871 (13 Dec 2024); code https://github.com/facebookresearch/blt | Single paper plus research weights: "We have released weights on HF for the BLT 1B Model and BLT 7B Model" (gated). Not in a production model. |
| H-Net, dynamic chunking | Learns where to cut the byte stream, jointly with the model: "an H-Net with one stage of hierarchy operating at the byte level outperforms a strong Transformer language model operating over BPE tokens" when compute- and data-matched. | https://arxiv.org/abs/2507.07955 (10 Jul 2025) | Single paper. |
| ByteFlow Net | "a new architecture that removes tokenizers entirely and instead enables models to learn their own segmentation of raw byte streams". | https://proceedings.iclr.cc/paper_files/paper/2026/hash/eaf5d2cdb582c058a078d4fdf52a20f9-Abstract-Conference.html (ICLR 2026) | Single paper. |

**Tokenizer-free or learned tokenization shipped in a real production model, 2025 to 2026: none found.** Every 2026 model whose files I opened (Qwen4, DeepSeek-V4.1-Flash, Mistral Large 4, and Llama 4 from 2025) ships a BPE vocabulary. What changed in shipped models is vocabulary size (about 128K to 262K) and the pre-split rules.

---

## 9. "In the wild" candidates

1. **Anthropic: a tokenizer change that moved every customer's token count.** Anthropic's own docs: "Claude 4.7 and later models and Claude Mythos Preview use a newer tokenizer. The same input text produces approximately 30 percent more tokens than on earlier models." and "When migrating from a model before Claude Opus 4.7, don't reuse token counts measured on the older model to estimate costs or context window fit." It also says the tokenizer "contributes to their improved performance on a wide range of tasks", so it is a cost-for-quality trade in the vendor's own words. URLs: https://platform.claude.com/docs/en/build-with-claude/token-counting and https://platform.claude.com/docs/en/about-claude/models/overview (undated). **Solid.**
2. **Sarvam AI (India): a tokenizer built for Indic languages.** "Existing multilingual models exhibit high token fertility (tokens needed per word) for Indic scripts, often requiring 4 to 8 tokens per word compared to 1.4 for English. Sarvam-1's tokenizer achieves significantly better efficiency, with fertility rates of 1.4-2.1 across all supported languages." Also: "a vocabulary size of 68,096 tokens, with 4,096 tokens reserved for future expansion." URL: https://www.sarvam.ai/blogs/sarvam-1 (24 Oct 2024). **Solid as the company's own claim.** The independent preprint in 6.2 reports that "Sarvam-30B/105B is the only third-party tokenizer that stays below 2.6 times on every language (median 1.53)".
3. **Mistral: Tekken.** "it is ~30% more efficient at compressing source code, Chinese, Italian, French, German, Spanish, and Russian. It is also 2x and 3x more efficient at compressing Korean and Arabic, respectively." URL: https://mistral.ai/news/mistral-nemo (18 Jul 2024). **Solid as the company's own claim**; the comparison is against Mistral's earlier SentencePiece tokenizer.
4. **Meta: Llama 3.** 3.17 to 3.94 characters per token on English (quote in 6.2). **Solid, from the paper.**

**JSON against a compact prompt format, with measured token counts, on a company's own blog: none found that meets the bar.** Search turned up posts about the TOON format on DEV, Medium and The New Stack. They are third-party write-ups with widely varying numbers, and I did not open them. Karpathy's notes ask "Why should I prefer to use YAML over JSON with LLMs? **Tokenization**." but give no measurement there.

---

## 10. Free resources on the same idea

| Resource | URL | What it adds |
|---|---|---|
| Hugging Face LLM course, chapter 6, "The 🤗 Tokenizers library" | https://huggingface.co/learn/llm-course/chapter6/1 (BPE: `/chapter6/5`, WordPiece: `/chapter6/6`, Unigram: `/chapter6/7`) | Explains and implements BPE, WordPiece and Unigram in three matching sections, so the three can be compared directly. Undated. |
| OpenAI cookbook, "How to count tokens with Tiktoken" | https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken (`cookbook.openai.com/examples/how_to_count_tokens_with_tiktoken` redirects here) | A runnable notebook: encode, decode, compare encodings, count chat messages. Dated 16 Dec 2022 and marked "This archived recipe is read-only. It may use outdated models or APIs." Its table stops at `o200k_base` for `gpt-4o`. |
| Tiktokenizer | https://tiktokenizer.vercel.app | Paste text and see the token boundaries and ids. Karpathy: "tokenization is running live in your web browser". OpenAI's own equivalent is https://platform.openai.com/tokenizer . |
| Stanford CS336, assignment 1 handout | https://github.com/stanford-cs336/assignment1-basics/blob/main/cs336_assignment1_basics.pdf | A graded build of a byte-level BPE tokenizer trained on TinyStories, with a test suite and a section on "Optimizing the merging step". "Version 26.0.3 ... Spring 2026"; last commit 7 Apr 2026. It notes that "Algorithm 1 of R. Sennrich et al. contains an inefficient implementation of BPE tokenizer training". |
| Karpathy `minbpe` exercise | https://github.com/karpathy/minbpe/blob/master/exercise.md | The step-by-step path the video follows. |
| tiktoken's educational module | https://github.com/openai/tiktoken (README: `from tiktoken._educational import *`) | OpenAI's own small BPE trainer and visualiser, in the same repo as the production library. |

---

## Could not confirm

- **Which encoding GPT-6 models use.** OpenAI has not said. tiktoken has no entry. Only a third-party count comparison exists (section 3.4).
- **The publication date printed on the GPT-2 paper.** The PDF has none. "2019" comes from Karpathy's notes.
- **Gage's article on Dr. Dobb's own site.** `drdobbs.com/a-new-algorithm-for-data-compression/184402829` and the `pennelynn.com` copy did not load. The text was read from the `jacobfilipp.com` mirror of the same archive.
- **The exact tokens for "strawberry" under `o200k_base`.** Not checked, because no tokenizer was run. Check it on Tiktokenizer before putting a split on a slide.
- **Whether `cl100k_base`'s and `o200k_base`'s space-run tokens were added by hand.** Not public.
- **Llama 3.x and Llama 4 `tokenizer.json` on Hugging Face, and Gemma 3's.** Gated (HTTP 401). Numbers come from Meta's and Google's GitHub repos and papers instead. Total vocabulary sizes for Llama (128,256 and 202,048) are computed from the code, not stated by Meta.
- **Gemma 4's tokenizer.** Gemma 4 repos exist on Hugging Face (June 2026). I did not open their tokenizer files.
- **Qwen3.5's tokenizer files.** Not opened. Qwen4's README says it uses "the same BPE vocabulary as the Qwen3.5 series", and Qwen3.8's file has the same counts as Qwen4's.
- **A Mistral statement of Tekken's vocabulary size in prose.** The docs page gives none. The numbers come from `tekken.json`.
- **Gemini's tokenizer algorithm and vocabulary size from Google's Gemini docs.** Not stated there. Whether current Gemini models still use the Gemini 2.0 tokenizer described in the Gemma 3 paper is not public.
- **Anthropic's tokenizer algorithm, vocabulary size, or any local tokenizer for Claude 3 and later.** Not public.
- **AI4Bharat writing on tokenizer efficiency.** Not searched to a result. The MUTANT paper (https://arxiv.org/abs/2511.03237, 5 Nov 2025) reports that its Indic tokenizer "improves the average fertility score by 39.5% over LLaMA4"; I did not confirm the authors' company.
- **Two papers found by search and not opened:** arXiv 2410.14166 and arXiv 2502.16705, both on letter counting. They are not used above.
- **Table 1 of Petrov et al.** The PDF text extraction scrambled the columns, so only the paper's prose numbers are quoted.
- **Page dates for the vendor docs** (platform.claude.com, developers.openai.com, aistudio.google.com, docs.mistral.ai, Hugging Face course). These pages show no date.
