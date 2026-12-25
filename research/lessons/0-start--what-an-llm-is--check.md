# Claim and link check: "What an LLM is" (`lessons/0-start/what-an-llm-is.md`)

Checked 25 December 2026. Sources were fetched and read as text (PDFs through `pdftotext`; two pages of Shannon 1951 also viewed as images). Code outputs and browser-measured probabilities were not re-run; that belongs to the build and walk-through stages.

## Must fix

1. **DeepSeek parameter count (Right now table).** "about 763 billion" is Hugging Face's computed total of the weight files (`safetensors.total` 763,205,315,794; page shows "Model size 763B params"). DeepSeek does not state that number. The `-1214` card states no count, but the base card it links to ([DeepSeek-V4.1-Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash)) says "552B backbone parameters" and, separately, "Engram conditional memory (196B parameters, sparsely accessed via token-based lookup)". The lesson's one note ("stated in the model card, or computed by the site") does not say which applies to which row.
   Fix: name the model **DeepSeek-V4.1-Flash-1214** and write, for example, "about 763 billion in its files (Hugging Face's total); DeepSeek's card states 552 billion backbone plus 196 billion of lookup memory". Say which rows are the maker's number (Kimi 2.8T, SmolLM2 "135M") and which are the site's (DeepSeek 763B, SmolLM2 134,515,008). Add the base card to the sources.
2. **Go deeper, "Why a count divided by a total": misattributed description.** "the textbook describes your steps 1 and 2 in one sentence: 'getting counts from a corpus, and normalizing the counts so that they lie between 0 and 1'". The quote is exact, but it does not describe steps 1 and 2 (take the row; write the likelihood for a probability p). It describes counting and dividing, which is the result in step 4.
   Fix: "the textbook states the result in one sentence: …".

## Should fix

1. **Gboard card, "surprise": "right only about one time in six".** True only for logged text (16.5%, Table 3). On live traffic the paper reports top-1 impression recall of 5.76% for the server network (5.24% for the n-gram), about one in 17. Add "on logged text".
2. **Gboard card, "problem": the table is the English one.** The paper: "The primary (static) language model for the English language in Gboard is a … 5-gram LM containing 1.25 million n-grams". Say "for English". The same FST also handles decoding, corrections and completions, so keep the wording to next-word suggestions.
3. **"The training text is not inside it."** (In real models). The size argument shows it is not stored whole, but models can reproduce some training text, as the lesson's own interview answer says ("It can reproduce some training text"). Suggest "A copy of the training text is not inside it."
4. **"When a product cites a source, that came from the software around the model."** No source, no label, and too strong: a model can write a citation from memory, often a wrong one. It sits just after a *Documented* tag, so it reads as covered by it. Suggest "A citation you can trust comes from a search step around the model", labelled Inferred or left as advice.
5. **"Vendors of closed models do not publish the number."** (also the `parameters` catch-up and the interview answer). Only Anthropic's and OpenAI's pages were checked. Say "Anthropic and OpenAI publish no number for theirs".
6. **"The first published samples from a model of this kind are in … Shannon's 1948 paper"** and the resource line "It has the first published samples from count models". A priority claim with no source; nothing in Shannon or the textbook chapter as quoted says "first". Say "Early published samples", or drop "first".
7. **Resource `jurafsky-martin-ngram-chapter`: "About 20 pages."** The PDF is 26 pages.
8. **Right now box, SmolLM2 134,515,008.** The exact figure is in the page's metadata and API (`safetensors.total`); the visible page shows "0.1B params" and the card says "135M". A reader following the link will not see the number. Add "from the file metadata" or write "about 135 million".

## Could not open

None. Every link in the lesson, the front matter, the resources listing this lesson and the case study opened (HTTP 200).

## "Could not confirm" items from the claims sheet

| Item | Result |
|---|---|
| Zorblat sentence absent from the training file | **Resolved.** Hugging Face's dataset search for `Zorblat` in `roneneldan/TinyStories` returned 0 rows for train and for validation (`partial: false`). "A text it has certainly never seen" is supported. |
| Probabilities on WebGPU | Not measured here. `js/local-model.js` notes 67.5% and 66.7% across backends; the lesson says "about". |
| What the Karpathy videos say | Not watched. The lesson claims only titles, times and topic, which the descriptions support. |
| Open model larger than Kimi K3.1 Pro | Not surveyed. The lesson does not claim it. |
| Gemini parameter counts | Not checked. Relevant only to Should fix 5. |
| Shannon 1951 wording before "total of 129 letters" | **Resolved** from the page image: "Of a total of 129 letters, 89 or 69% were guessed correctly." |
| Journal copies of the Shannon papers | Not opened. The university-hosted copies contain the quoted words. |

## Claim table

| # | Claim | Source | Verdict |
|---|---|---|---|
| 1 | TinyStories-3M has 8,278,400 parameters, "by our count from its published config" | [config.json](https://huggingface.co/roneneldan/TinyStories-3M) | OK. Recomputed: 6,432,896 + 262,144 + 8 × 197,888 + 256 = 8,278,400 (tied output table). |
| 2 | Its name says 3M; its card states no number | model card | OK. The card is one line plus a usage example. |
| 3 | Vocabulary 50,257; the page feeds up to 256 tokens | config.json; `AUTHORING.md` | OK. |
| 4 | SmolLM2-135M: 134,515,008, open | [HF page and API](https://huggingface.co/HuggingFaceTB/SmolLM2-135M) | OK as metadata. See Should fix 8. apache-2.0. |
| 5 | DeepSeek "about 763 billion", open | [-1214 files](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214), base card | Number is the site's. See Must fix 1. MIT. Front-matter date 2026-12-14 OK. |
| 6 | Kimi K3.1 Pro "about 2.8 trillion", open | [card](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) | OK. Card: "Total Parameters 2.8T" (maker's claim), "open-weight". Site total 2,780,110,363,392 agrees. Date 2026-12-17 OK. |
| 7 | "About 340,000 times" the in-page network | computed | OK (338,000 from 2.8T; 336,000 from the file total). |
| 8 | Claude Fable 5.2 and GPT-6.3 Astra counts not public | [Anthropic](https://platform.claude.com/docs/en/models/overview), [OpenAI](https://developers.openai.com/api/docs/models) | OK, label *Not public* correct. Neither page gives a count; both give prices, context and cutoffs. |
| 9 | Fable 5.2 reads up to 1 million tokens (*Documented*) | Anthropic | OK: "1M tokens". |
| 10 | Anthropic's API lists web search as a tool a model can be given (*Documented*) | Anthropic | OK: `server_tools` reports "web search and code execution tools". |
| 11 | 50,257³ is about 127 trillion | computed | OK (126,937,424,324,593). |
| 12 | Training text 1.92 GB; network file 17 MB; under a hundredth | [dataset files](https://huggingface.co/datasets/roneneldan/TinyStories), [ONNX files](https://huggingface.co/onnx-community/TinyStories-3M-ONNX) | OK: 1,924,281,556 and 17,016,545 bytes. Card says the paper's models were trained on that file. |
| 13 | "about 23 MB" first load | `AUTHORING.md` (internal) | Consistent with it. No external source needed. |
| 14 | "language is creative; new sentences are invented all the time" | [J&M ch. 3](https://web.stanford.edu/~jurafsky/slp3/3.pdf), draft of 19 August 2026 | OK, word for word. |
| 15 | Markov assumption quote; n-gram, bigram, trigram definitions | J&M | OK. |
| 16 | "getting counts from a corpus, and normalizing…" (MLE) | J&M | Quote OK. See Must fix 2. |
| 17 | ruby slippers; "too much probability mass is moved to all the zeros" | J&M | OK. |
| 18 | Shakespeare: 884,647 words, 29,066 different | J&M | OK: "his oeuvre is not very large as corpora go (N = 884, 647,V = 29, 066), and our n-gram probability matrices are ridiculously sparse. There are V² = 844, 000, 000 possible bigrams alone, and the number of possible 4-grams is V⁴ = 7 × 10¹⁷." |
| 19 | About 845 million, 24.6 trillion, 0.1%, 0.000004% | computed from row 18 | OK: 844,832,356; 24,555,897,259,496; 0.105%; 0.0000036%. The textbook does not print 845 million or 24.6 trillion; the lesson presents them as derived. |
| 20 | The two problems quote "(1) … (2) …"; "project words into a continuous space…" | J&M, Historical Notes | OK, word for word. |
| 21 | "are built just by training them to predict words"; "learn an enormous amount about language solely from being trained to predict upcoming words" | J&M, introduction | OK. |
| 22 | Google's 5-gram corpus from 1 trillion words (2006); "only 4-8 bits"; pruning | J&M | OK. The bits and pruning are said of large n-gram models in general, which the lesson's "Such tables" allows. |
| 23 | n-grams in speech recognition from the 1970s | J&M (Baker 1975, Jelinek 1975) | OK. |
| 24 | Count-model maths: 0.0156, 0.0138, 0.0007; 5/44, 4/44, 1/44, 29 words hold 66% | arithmetic | OK. |
| 25 | Shannon 1948: "Second-order word approximation", "word transition probabilities are correct but no further structure is included", the THE HEAD AND… sample | [Harvard copy](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf) | OK, word for word. Title and July/October 1948 OK. |
| 26 | Book method quote; "but the labor involved becomes enormous at the next stage"; same process for words | Harvard copy | OK. "A similar process was used for (4), (5) and (6)", and 5 and 6 are word approximations. |
| 27 | "first published samples" | none | Unsourced. Should fix 6. |
| 28 | Shannon 1951, January; 129 letters, "89 or 69% were guessed correctly"; "anyone speaking a language possesses, implicitly, an enormous knowledge of the statistics of the language" | [Princeton copy](https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf) | OK, confirmed on the page images (pp. 54–55). |
| 29 | Resource: 1948 Section 3 is two pages; 1951 Section 3 describes the experiment | the two PDFs | OK. |
| 30 | Infini-gram: Liu and others, COLM 2024, 5 trillion tokens, index not a table, longest context, 47% on human-written text, helps a neural LLM | [arXiv 2401.17377](https://arxiv.org/abs/2401.17377) | OK. Abstract: "5 trillion tokens", "fairly high accuracy for next-token prediction (47%)", "greatly reduce their perplexity"; suffix arrays; back-off to the longest suffix with a non-zero count. v1 2024-01-30. |
| 31 | vLLM: "n-gram" among "lookup methods", "lightweight and easy to enable", 12 December 2026 | [vLLM docs](https://docs.vllm.ai/en/latest/features/speculative_decoding/) | OK. |
| 32 | Gboard: title, authors (all Google LLC), v1 2018-11-08, v2 2019-02-28, "company paper", Mountain View | [arXiv 1811.03604](https://arxiv.org/abs/1811.03604) | OK. It is a research paper by Google authors, not a blog post. |
| 33 | Over 1 billion installs as of 2019; 20 ms; tens of megabytes; low and high-end devices | paper §1 | OK. |
| 34 | 5-gram, 1.25 million n-grams, "order of magnitude larger vocabulary", user history and contacts | paper §1, §6 | OK. "For English": Should fix 2. 164,000 unigrams against 10,000 words. |
| 35 | 10,000-word vocabulary; 1.4 million parameters; 1.4 MB shipped | paper §3 | OK. |
| 36 | The neural model took the n-gram model's place | paper §1: "Prior to this work, predictions were generated with a word n-gram finite state transducer (FST)"; §3: "the model shipped to Gboard devices" | Supported for next-word prediction, as of the 2018–2019 paper. The paper does not use the word "replace", and the FST stays for decoding and corrections. "Built … to take its place" is acceptable. Nothing says what Gboard uses today; the card's `as_of` handles that. |
| 37 | Top-1 13.0 → 16.5, top-3 22.1 → 27.1 on logged text | Table 3 | OK. These are the server-trained model; the paper's headline is the federated one (16.4, 27.0). |
| 38 | Beat the table on live traffic; 10% more likely to be clicked | §6, Tables 5 and 6 | OK: 5.24 → 5.76; CTR 2.13 → 2.36 (+11%); text says "10% more likely to be clicked". |
| 39 | "about one time in six" | Table 3 | Logged text only. Should fix 1. |
| 40 | Karpathy makemore: 7 September 2022, characters, PyTorch; 9:24, 24:02, 1:02:57 (t=564, 1442, 3777) | [video description](https://www.youtube.com/watch?v=PaCmpygFfXo) | OK: titles and times match exactly. |
| 41 | Karpathy talk: 22 November 2023, general audience, one hour; "How do they work?" 11:22 (t=682); resource's 0:20 and 8:58 | [video description](https://www.youtube.com/watch?v=zjkBMFhNj_g) | OK: 3,588 s; chapters match. |
| 42 | TinyStories paper: Eldan and Li, 2023-05-12; under 10 million parameters, fluent English | [arXiv 2305.07759](https://arxiv.org/abs/2305.07759) | OK: "below 10 million total parameters". |
| 43 | 3Blue1Brown, 20 November 2024, "assign a probability to all possible next words" | [lesson page](https://www.3blue1brown.com/lessons/mini-llm) | OK. |
| 44 | "When a product cites a source…" | none | Should fix 4. |
| 45 | "The training text is not inside it" | size comparison | Should fix 3. |
| 46 | Catch-ups `count-table-language-model`, `parameters` | arithmetic; rows 4–8 | OK (2 ÷ 3 = 67%; 41, 46, 51; "about 8 million"; "hundreds of billions or more"). Closed-vendor sentence: Should fix 5. `next-token-prediction` has no external claim. |
| 47 | Glossary entries for this lesson | lesson and code | No external claim beyond those above ("about 62%" is the sheet's measured value). |

Labels: the three *Documented* / *Not public* tags in "In real models" are correct. The lesson uses no *Inferred* tag; Should fix 4 is the one sentence about products that needs one or a rewording.
