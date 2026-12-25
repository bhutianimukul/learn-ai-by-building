# Claims sheet: "Embeddings" (`0-start/embeddings-map`)

Compiled 25 December 2026. Every source below was opened on that date. "Page date" is the date the page itself shows; "undated" means it shows none.

**How the checks were done.** Model cards, arXiv pages, vendor documentation and the two company posts were fetched with `curl` and read as raw text, or opened in the built-in preview browser where the page needs JavaScript (Cohere pricing, the MTEB leaderboard, the Swiggy post on Medium, the OpenAI pricing page; the Yelp post was read both ways). No fetch tool that summarises was used. Nothing was installed. Everything marked **Run** was executed on the site's own embedding model (`localModel.embed`, `Xenova/all-MiniLM-L6-v2`, q8 weights, WASM backend, Transformers.js 4.3.2) through the page at the local static server, or in Python 3.14 (local `python3` 3.14.3 and the site's Pyodide, Python 3.14.2, which printed the same numbers).

**Labels.** *Documented*: the source states it. *Run*: observed by running it. *Our arithmetic*: computed here from documented numbers. *General*: a standard definition.

---

## 1. The model on the page

| Claim | Evidence | URL | Date |
|---|---|---|---|
| 384 dimensions; for sentences and short paragraphs | "It maps sentences & paragraphs to a 384 dimensional dense vector space and can be used for tasks like clustering or semantic search." | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 | card last modified 2026-06-01 (API), repository created 2022-03-02 |
| English only | card front matter: `language: en` | same | |
| Trained with a contrastive objective on about a billion pairs | "We use a contrastive learning objective: given a sentence from the pair, the model should predict which out of a set of randomly sampled other sentences, was actually paired with it in our dataset." and "fine-tuned in on a 1B sentence pairs dataset" | same | |
| The training step | "we compute the cosine similarity from each possible sentence pairs from the batch. We then apply the cross entropy loss by comparing with true pairs." | same | |
| Batch 1,024, 100,000 steps | "We train the model during 100k steps using a batch size of 1024 (128 per TPU core)." | same | |
| Total pairs 1,170,060,424; largest source Reddit comments 726,484,430; smallest TriviaQA 73,346 | training-data table, row "**Total** … **1,170,060,424**" | same | |
| Input cut at 256 word pieces by default | "By default, input text longer than 256 word pieces is truncated." Also `sentence_bert_config.json`: `"max_seq_length": 256` | same | |
| 6 layers, hidden size 384, vocabulary 30,522 | `config.json`: `"num_hidden_layers": 6`, `"hidden_size": 384`, `"vocab_size": 30522`, `"max_position_embeddings": 512` | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/blob/main/config.json | |
| Mean pooling, then normalise | `1_Pooling/config.json`: `"pooling_mode_mean_tokens": true`; `modules.json` lists Transformer, Pooling, `sentence_transformers.models.Normalize` | same repository | |
| The browser build | Xenova card: "https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 with ONNX weights to be compatible with Transformers.js"; example `extractor(sentences, { pooling: 'mean', normalize: true })` | https://huggingface.co/Xenova/all-MiniLM-L6-v2 | last modified 2025-07-22 |
| Transformers.js options | "pooling ('none' \| 'mean' \| 'cls' \| 'first_token' \| 'eos' \| 'last_token') optional — defaults to "none"", "normalize (boolean) optional — defaults to false" | https://huggingface.co/docs/transformers.js/api/pipelines | undated |
| About 29 MB on a first visit | `js/local-model.js`, `embed` plan: `mb: 29` (measured by the shell's author on 2026-12-25) | site code | |
| **Run:** the site's model reproduces the card's example | `embed(['This is an example sentence'])` starts `0.04593, 0.07328, 0.05401`; the Xenova card prints `0.04592696577310562, 0.07328180968761444, 0.05400655046105385` | | |
| **Run:** vectors have length 1 | lengths of all 20 stored vectors between 0.99999 and 1.00001 after rounding to 5 decimals | | |
| **Run:** in this page's setup the input is cut at 512 tokens, not 256 | `tokenizer_config.json` of the Xenova repository: `"model_max_length": 512`. A filler sentence repeated n times followed by a target sentence: at 489 tokens the target still changes the vector (cosine with the filler-only text 0.974); at 609 tokens the two vectors are identical (cosine 1.0) | https://huggingface.co/Xenova/all-MiniLM-L6-v2/blob/main/tokenizer_config.json | |
| **Run:** how Hindi is tokenised | `tokenize('embed', 'मुझे यह फ़िल्म बहुत पसंद है।')` → `[CLS] [UNK] य ##ह [UNK] ब ##ह ##त प ##स ##द ह । [SEP]`; `'How do I reset my password?'` → `[CLS] how do i reset my password ? [SEP]` | | |

**A property of the shared code that the builder must know (Run).** With the q8 weights, the vector of a sentence depends slightly on what else is in the same batch: `embed([A])` and the first row of `embed([A, B])` have a cosine of 0.995, and `cosine(A, B)` reads 0.522 alone, 0.533 as a pair and 0.544 in a batch with a long text. A single-sentence call is exactly repeatable (cosine 1.0 with itself). All numbers in the lesson, in `code/_lib/real_embeddings.py` and in the widget spec come from **one sentence per call**.

## 2. Numbers from the model (all Run, one sentence per call, 25 Dec 2026)

Cosine similarities, rounded. The lesson always writes "about".

| Pair | Cosine |
|---|---|
| The bank approved my loan. / She asked a lender for money to buy a house. | 0.483 |
| We sat on the bank of the river. / The bank approved my loan. | 0.342 |
| We sat on the bank of the river. / We had a picnic beside the stream. | 0.526 |
| She asked a lender… / We had a picnic beside the stream. | 0.023 |
| How do I reset my password? / I forgot my login details. | 0.522 |
| How do I reset my password? / I can't sign in to the account. | 0.497 |
| I love this movie. / I do not love this movie. | 0.698 |
| I love this movie. / This film is wonderful. | 0.716 |
| I love this movie. / I hate this movie. | 0.73 |
| I love this movie. / The weather is lovely today. | 0.16 |
| Where can I borrow money? / The bank approved my loan. | 0.452 |
| Where can I borrow money? / We sat on the bank of the river. | 0.311 |
| Where can I borrow money? / How do I reset my password? | 0.130 |
| मुझे यह फ़िल्म बहुत पसंद है। / I like this film a lot. (its translation) | 0.05 |
| मुझे यह फ़िल्म बहुत पसंद है। / The weather is very nice today. | 0.11 |
| मुझे यह फ़िल्म बहुत पसंद है। / आज मौसम बहुत अच्छा है। (unrelated Hindi) | 0.86 |
| I like this film a lot. / I love this movie. | 0.69 |
| The bank approved my loan. / The weather is lovely today. | 0.039 |
| How do I reset my password? against NOTE_1, NOTE_2, NOTE_3, NOTE_5 (1, 2, 3, 5 sentences) | 0.52, 0.30, 0.16, 0.09 |

Over the 136 pairs among the 17 single sentences stored: minimum −0.066, median 0.087, maximum 0.893. The lesson's "unrelated sentences score about 0.05" is a rounded description of that lower half.

Experiment 3 (model B = the same vector reversed): question `I can't sign in to the account.` through B against A documents gives 0.04 weather, 0.02 river, −0.01 loan, −0.07 password, −0.08 movie. With both in B: 0.50 password first.

Truncation table (first n numbers; same meaning / shared word / unrelated): 384: 0.48 / 0.34 / −0.04; 128: 0.35 / 0.32 / −0.10; 64: 0.31 / 0.48 / −0.11; 16: 0.58 / 0.08 / −0.61; 8: 0.50 / 0.24 / −0.82.

The map (classical MDS on the cosine table of the ten default sentences): eigenvalues 2.032, 1.551, 1.212; trace 7.445; the first two hold 48.1% and the third 16.3%. With the two Hindi sentences added (12 points) the first two hold 40.4%, the two Hindi points are 0.04 apart and 0.70 from the nearest other point.

## 3. Definitions (General)

Dot product, length (Euclidean norm), cosine similarity = dot / (length × length), range −1 to 1; for unit vectors the dot product equals the cosine and squared Euclidean distance = 2 − 2 × cosine (derivation in the lesson; **Run** on real vectors: d² 1.0333 against 2 − 2 × 0.4834 = 1.0333). Hand examples: `[1,0]·[1,1]` → cosine 0.7071; `[3,4]`,`[4,3]` → 24/25 = 0.96; `[1,2]`,`[2,4]` → 1.

The toy vectors (two numbers "money, water"; three numbers "money, water, feelings") are made up by hand and labelled as toys every time they appear.

## 4. Papers

| Claim | Quote | Source |
|---|---|---|
| Sentence-BERT, Reimers and Gurevych, submitted 27 Aug 2019, EMNLP 2019 | arXiv listing: authors "Nils Reimers, Iryna Gurevych"; "[v1] Tue, 27 Aug 2019"; comments "Published at EMNLP 2019" | https://arxiv.org/abs/1908.10084 |
| What it showed | "Finding the most similar pair in a collection of 10,000 sentences requires about 50 million inference computations (~65 hours) with BERT." … "This reduces the effort for finding the most similar pair from 65 hours with BERT / RoBERTa to about 5 seconds with SBERT, while maintaining the accuracy from BERT." | abstract |
| Mean pooling is its default | "We experiment with three pooling strategies: Using the output of the CLS-token, computing the mean of all output vectors (MEAN-strategy), and computing a max-over-time of the output vectors (MAX-strategy). The default configuration is MEAN." | section 3 (read at ar5iv.labs.arxiv.org/html/1908.10084) |
| Its code is the sentence-transformers library | footnote: "Code available: https://github.com/UKPLab/sentence-transformers" | same |
| word2vec, Mikolov, Chen, Corrado, Dean, 16 Jan 2013 | arXiv listing; v3 7 Sep 2013 | https://arxiv.org/abs/1301.3781 |
| King − Man + Woman | "it was shown for example that vector("King") - vector("Man") + vector("Woman") results in a vector that is closest to the vector representation of the word Queen [20]." The paper cites earlier work for this; the lesson says the paper "points to" the property | section 1 (read at ar5iv) |
| Matryoshka Representation Learning, Kusupati et al., 26 May 2022 | abstract: "up to 14x smaller embedding size for ImageNet-1K classification at the same level of accuracy"; "across various modalities -- vision (ViT, ResNet), vision + language (ALIGN) and language (BERT)" | https://arxiv.org/abs/2205.13147 |
| Nested sizes | "We use ℳ = {8, 16, 32, 64, 128, 256, 512, 1024, 2048} and ℳ = {12, 24, 48, 96, 192, 384, 768}"; "MRL optimizes the multi-class classification loss for each of the nested dimension" | section 3 and 4 (ar5iv) |
| Anisotropy | "we find that the contextualized representations of all words are not isotropic in any layer of the contextualizing model" (Ethayarajh, 2 Sep 2019, "Accepted to EMNLP 2019"). About word vectors inside BERT, ELMo and GPT-2, which the lesson says | https://arxiv.org/abs/1909.00512 |
| Hubness | "we show that under commonly used assumptions this distribution becomes considerably skewed as dimensionality increases, causing the emergence of hubs, that is, points with very high k-occurrences which effectively represent "popular" nearest neighbors" and "it is an inherent property of data distributions in high-dimensional vector space". JMLR 11(86):2487−2531, 2010 | https://jmlr.org/papers/v11/radovanovic10a.html |
| MTEB paper | Muennighoff, Tazi, Magne, Reimers, 13 Oct 2022 (cited for the benchmark's name only) | https://arxiv.org/abs/2210.07316 |

The statements that very short generic texts are "the usual hubs", and that a hub shows up "in the results for every query", are our reading of the hubness result applied to search. They are not from the paper.

## 5. Vendors (the Right now box), all opened 25 December 2026

**Anthropic** — https://platform.claude.com/docs/en/build-with-claude/embeddings (undated; read as the `.md` version of the page)
- "Anthropic does not offer its own embedding model. One embeddings provider with a wide variety of models and capabilities is Voyage AI by MongoDB."
- "The rest of this guide is for Voyage AI, but you should assess a variety of embeddings vendors to find the best fit for your specific use case."
- Table: `voyage-4-large`, `voyage-4`, `voyage-4-lite`: context length 32,000; embedding dimension "1024 (default), 256, 512, 2048".
- "Voyage AI embeddings are normalized to length 1, which means that: Cosine similarity is equivalent to dot-product similarity, although the latter can be computed more quickly. Cosine similarity and Euclidean distance result in identical rankings."
- "For all retrieval tasks and use cases (for example, RAG), use the `input_type` parameter to specify whether the input text is a query or document." … "special prompts are prepended to the input text prior to embedding".
- "Voyage AI models that support multiple output dimensions, such as `voyage-code-4`, generate such Matryoshka embeddings. … To shorten vectors you already stored, truncate them by keeping the leading subset of dimensions, then normalize them again."

**Voyage AI** — https://docs.voyageai.com/docs/pricing (undated)
- "The first 200 million tokens for voyage-4-large, voyage-4, voyage-4-lite, voyage-context-4, and voyage-code-4 … are free for every account."
- Table, "Price per million tokens": voyage-4-large $0.12, voyage-4 $0.06, voyage-4-lite $0.02.

**OpenAI** — https://developers.openai.com/api/docs/guides/embeddings and https://developers.openai.com/api/docs/pricing (undated; `platform.openai.com/docs/guides/embeddings` redirects there)
- "By default, the length of the embedding vector is 1536 for text-embedding-3-small or 3072 for text-embedding-3-large."
- Table: max input 8192 for both; "~800 tokens per page".
- Pricing page, "Prices per 1M tokens", Embedding rows: `text-embedding-3-small` $0.02, `text-embedding-3-large` $0.13, `text-embedding-ada-002` $0.10.
- "We recommend cosine similarity. OpenAI embeddings have unit length, so you can compute cosine similarity with a dot product." "For example, a cosine similarity of 0.8 corresponds to a squared Euclidean distance of 0.4." "Neither score tells you the probability that a result is relevant. Choose a cutoff using labeled queries from your application, including queries with no relevant results."
- "Both of our new embedding models were trained with a technique that allows developers to trade-off performance and cost of using embeddings." … "a text-embedding-3-large embedding can be shortened to a size of 256 while still outperforming a full-length text-embedding-ada-002 embedding with a size of 1536." … "you need to be sure to normalize the dimensions of the embedding".

**Google** — https://ai.google.dev/gemini-api/docs/embeddings and https://ai.google.dev/gemini-api/docs/pricing (undated)
- "The latest model, `gemini-embedding-2`, is the first multimodal embedding model in the Gemini API. … For text-only use cases, `gemini-embedding-001` remains available."
- "Both `gemini-embedding-001` and `gemini-embedding-2` are trained using the Matryoshka Representation Learning (MRL) technique" … "By default, both models output a 3072-dimensional embedding" … "We recommend using 768, 1536, or 3072 output dimensions."
- Model tables: `gemini-embedding-2` input token limit 8,192, latest update April 2026; `gemini-embedding-001` input token limit 2,048, latest update June 2025.
- "The embedding spaces between `gemini-embedding-001` and `gemini-embedding-2` are **incompatible**. This means you cannot directly compare embeddings generated by one model with embeddings generated by the other. If you are upgrading to `gemini-embedding-2`, you must re-embed all of your existing data."
- Pricing, paid tier per 1M tokens: Gemini Embedding 2 text input $0.20 (batch $0.10), free tier "Free of charge"; Gemini Embedding (`gemini-embedding-001`) input $0.15, free tier "Free of charge".

**Cohere** — https://docs.cohere.com/docs/cohere-embed and https://cohere.com/pricing (undated)
- `embed-v5.0-pro`, `embed-v5.0-fast`: dimensions "One of '[256, 512, 768, 1024, 1536, 2048 (default)]'", max tokens "128k". "Output: Matryoshka embeddings with dimensions of [256, 512, 768, 1024, 1536, 2048 (default)]". "Languages: 100+".
- "Pro and Fast share an embedding space, so a corpus indexed with one model can be queried with the other."
- Pricing page, tab "Advanced retrieval models": "Embed 5 Fast … $0.08 / 1M tokens", "Embed 5 Pro … $0.12 / 1M tokens". The tab's content is only in the page after the tab is clicked.

**MTEB leaderboard** — https://huggingface.co/spaces/mteb/leaderboard (the app itself is at https://mteb-leaderboard.hf.space/ )
- Home page: "Multilingual v2.2 … 99 models · 120 tasks", top models by size group: `harrier-oss-v1-27b` (>5B), `Qwen3-Embedding-4B` (1B–5B), `harrier-oss-v1-0.6b` (500M–1B), `harrier-oss-v1-270m` (<500M). "English v2 … 208 models · 41 tasks".
- English v2 board (https://mteb-leaderboard.hf.space/benchmark/MTEB-eng-v2), default order ("Rank by Elo"): 1 `jcorners/ingot-8b-r3` 7.6B parameters, retrieval 70.00; 2 `infgrad/Jasper-Token-Compression-600M` 607M; 4 `Qwen/Qwen3-Embedding-8B`; 8 `Qwen/Qwen3-Embedding-4B`. Row "141 (113–157) sentence-transformers/all-MiniLM-L6-v2 23M … Retr. 42.92, STS 78.95".
- The lesson names models exactly as the page spells them and says nothing about who makes them.

**Multilingual example** — https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 : card front matter lists `multilingual` plus 49 language codes, `hi` among them; "It maps sentences & paragraphs to a 384 dimensional dense vector space". Not run here, and the lesson says so.

## 6. In the wild

**Yelp** — https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html , "Beyond the Menu Tree: How Yelp Built a Smarter Customer Success Chatbot with AI", Lina Lee and Nelson Lee, page date May 27, 2026. Read as raw HTML and re-checked in the browser (every string below was found on the page by script).
- "approximately 370 Support Center articles"; "we use whole articles for RAG, rather than splitting them into smaller chunks".
- "This metadata includes the title, summary, and top headers from each article, along with a subset of historical intents/responses from the legacy chatbot. Crucially, each of these components … is treated as a separate text input and individually embedded".
- "embedding large texts, such as entire articles or long paragraphs, can dilute the information signal"; "comparing a user's query "reset password" against a vector representing an entire 500-word article on account management (which only mentions "reset password" once) yields a poor match score because the signal is diluted"; "splitting the text into smaller chunks such as short paragraphs or sentences, which didn't perform well for our use case either since it may have resulted in too many false candidates".
- "We use Text-embedding-ada-002 … Each individual text segment derived from the metadata is converted into a 1536-dimension unit vector. The entire vectorstore is highly compact, measuring around 8 megabytes." "We utilize FAISS search". "converted into a vector with the same embedding model". "top five articles".
- "~94% recall@5 on our evaluation dataset"; "we doubled the chatbot resolution rate based on the A/B test result".
- *Our arithmetic* in Go deeper: 8,000,000 ÷ (1,536 × 4) ≈ 1,302 vectors, if they are 32-bit floats with no index overhead. The post gives neither the vector count nor the number type.

**Swiggy** — https://medium.com/swiggy-bytes/improving-search-relevance-in-hyperlocal-food-delivery-using-small-language-models-ecda2acc24e6 , by Adityakiran, "Co-authored with Jose Mathew, Srinivas N, Jairaj Sathyanarayana", page date Mar 13, 2024. Opened in the browser (the `bytes.swiggy.com` address did not load today; the Medium address is the same post).
- "(usually 5 kilometer radius)"; "we have a latency constraint for real time query embedding generation of up to 100 milliseconds. This can support our existing search infrastructure based on cpu instances".
- "we started with the smallest available models having prior bench- mark performance over semantic search and are meeting the latency requirements. We selected two models "all-mpnet-base-v2", "all-MiniLM-L6-v2" and further fine-tuned them with stage 1 followed by stage 2."
- "996,000 historical text documents"; "more than 300,000 Query-Item relevant pairs"; "Our test dataset contains 5000+ samples"; compared with "the classical BM25 relevance algorithm".
- "Among the experiments, "all-mpnet-base-v2" fine-tuned in two stages outperformed all the other variants in overall MAP and Precision@5. We also trained the models directly with stage 2 training data and observed that Precision@1 was significantly improving however overall MAP was still lower."
- "Currently this feature is in the experimental phase and is being tested with a small cohort." So the card says "tested in 2024", not "used".
- The metric tables are images and were not read. No score from them is quoted.

## 7. Optional viewing

3Blue1Brown, "Transformers, the tech behind LLMs | Deep Learning Chapter 5", https://www.youtube.com/watch?v=wjZofJX0v4M , uploaded 2024-04-01, 1,634 seconds. Chapter list from the video's own description: "12:27 - Word embeddings", "18:25 - Embeddings beyond words". Links use `t=747s` and `t=1105s`. No Karpathy video has a chapter on sentence embeddings and similarity search, so none is linked.

## 8. Could not confirm, or left out

- **Release dates of the vendor models** (for example when `text-embedding-3-small` or `voyage-4` came out) were not looked up and are not stated.
- **Whether `paraphrase-multilingual-MiniLM-L12-v2` handles the Hindi example well.** Its card lists Hindi. It is not one of the site's pinned models, so it was not run.
- **The claim that a Python loop over a million vectors is "far too slow" and that NumPy is "quick"** is stated without a measured time. `0-start/just-enough-numpy` has measured timings for loops against arrays.
- **Anisotropy in sentence embedding models specifically.** The source cited is about contextual word vectors. The lesson says so and draws only the practical point that score ranges differ between models.
- **Swiggy's score tables** (images) and whether the feature shipped after March 2024.
- **Cohere's embed prices** appear only after clicking the "Advanced retrieval models" tab on the pricing page. A link checker that reads the raw HTML will not find them.
- **MTEB ranks change daily.** The rank 141 of 208 and the names at the top are a snapshot of the default (Elo) order on 25 December 2026.
- **"About 48%" under the map** is what the specified projection gives on the stored vectors. The builder's widget must print its own number, and the prose must be compared with it.

## 9. Widget and flow spec (for the builder; also in the author's report)

See the author's report for the full spec of `<embed-map>` and the flow `embed-search`. Reference values for the default input, computed from single-sentence calls:

Cosine table for the ten default sentences, in order (row i, column j):

```
 1.000  0.497  0.522  0.040 -0.009  0.133  0.045  0.084 -0.001 -0.010
 0.497  1.000  0.479  0.165  0.058  0.202  0.063  0.089  0.090 -0.006
 0.522  0.479  1.000  0.053  0.082  0.222  0.062  0.088  0.042  0.039
 0.040  0.165  0.053  1.000  0.526  0.342  0.188  0.176  0.099  0.119
-0.009  0.058  0.082  0.526  1.000  0.084  0.023  0.105  0.053  0.086
 0.133  0.202  0.222  0.342  0.084  1.000  0.483  0.092  0.066  0.088
 0.045  0.063  0.062  0.188  0.023  0.483  1.000  0.128  0.094  0.074
 0.084  0.089  0.088  0.176  0.105  0.092  0.128  1.000  0.698  0.716
-0.001  0.090  0.042  0.099  0.053  0.066  0.094  0.698  1.000  0.505
-0.010 -0.006  0.039  0.119  0.086  0.088  0.074  0.716  0.505  1.000
```

Map coordinates (axis signs chosen so that sentence 1 is positive on both):

```
1 ( 0.541,  0.447)   2 ( 0.500,  0.320)   3 ( 0.510,  0.373)   4 ( 0.029, -0.599)   5 ( 0.003, -0.528)
6 ( 0.223, -0.375)   7 ( 0.069, -0.381)   8 (-0.633,  0.268)   9 (-0.601,  0.266)  10 (-0.641,  0.208)
```

Query `Where can I borrow money?`: first numbers of its vector 0.040, −0.033, −0.029, 0.017, −0.021, −0.054, 0.011, −0.002. Scores against sentences 1 to 10: 0.130, 0.140, 0.032, 0.311, −0.002, 0.452, 0.370, 0.059, 0.051, 0.011. Sorted: 6 (0.452), 7 (0.370), 4 (0.311), 2 (0.140), 1 (0.130), 8, 9, 3, 10, 5. Running dot product with sentence 1 after 96, 192, 288 and 384 terms: 0.020, 0.051, 0.115, 0.130.

---

# Appended from the author's final report (for the later stages)

## Widget and flow spec

File to write: `widgets/embeddings-map.js`.

### Element `<embed-map id="em" query="Where can I borrow money?">`

**Inputs**
- Child `<script type="application/json" data-part="sentences">`: array of default sentences (10 in the lesson).
- Child `<script type="application/json" data-part="extras">`: object of button label to array of sentences. The lesson has one: "Add two Hindi sentences".
- `query` attribute: default text of the search box.

**Labels the prose depends on (use exactly)**
- Button **Load the embedding model**, with the size from `localModel.info('embed').sizeMB` ("about 29 MB, first visit only") and a progress bar. Nothing downloads before the press.
- Button **Add a sentence**.
- Panel **Nearest to this sentence**.
- Button **Search**.
- Button **Add two Hindi sentences** (from `extras`).
- A **Reset** button that restores the defaults.

**Layout, top to bottom**
1. Numbered, editable single-line sentence rows, minimum 2, maximum 12, each with a remove button.
2. The map.
3. One line under the map: "This map keeps N% of the spread. Trust the table." (48% for the defaults).
4. The pair table.
5. The search box, **under the table**, with Search and a ranked result list.

**Computing**
- After load, embed every non-empty sentence, **one text per `embed` call**, cached by exact text.
- Recompute on edit (debounce about 400 ms), add, remove or extras.
- Vectors come back at length 1. Use `localModel.cosine`.

**Map**
- Classical MDS, which here equals PCA, in the browser:
  - `C` = n×n cosine matrix.
  - Double-centre it: `B[i][j] = C[i][j] − rowMean[i] − rowMean[j] + totalMean`.
  - Top two eigenvectors by power iteration with deflation: fixed start vector `v[i] = 1 + i/n`, about 300 to 500 iterations.
  - `coord_k[i] = v_k[i] × sqrt(λ_k)`.
  - Flip each axis so sentence 1 is positive.
  - Kept share = `(λ1 + λ2) / trace(B)`.
- SVG scatter with equal scale on both axes. Points are numbered 1..n with a short label, and are focusable buttons.
- Clicking a point or its row selects it, draws lines to its 3 nearest by cosine with the scores, and fills **Nearest to this sentence** with all the others sorted by cosine, with bars.

**Table**
- Every pair, 2 decimals, numbered headers, cells shaded by value.
- The strongest off-diagonal pair is outlined in the accent colour; each row's best is bold.
- At 390 px it goes inside a horizontally scrollable container or a `<details>` titled "All pairs".

**Search and the flow**
- Search embeds the query as a single call, lists sentences by score, and dispatches `flow:input` (bubbling) on the element with `detail = {query, queryVector, sentences, vectors}`.
- `el.value` returns the query string.
- If the flow gets a string instead of that object (model not loaded, or no search yet), the flow function throws `Error('Press Load the embedding model, then Search.')`.

**Other**
- Play ticks on first input (the shell does this).
- Honour reduced motion and keyboard use.
- Show the `localModel` plain error messages.

### Flow `embed-search`

`LA.flows.register('embed-search', fn)`; `fn` receives the `flow:input` detail.

**Code panel**
```python
def search(query, docs, k=3):
    q = embed(query)                         # text -> 384 numbers
    scored = []
    for d in docs:
        scored.append((dot(q, vec[d]), d))   # one number per document
    scored.sort(reverse=True)
    return scored[:k]
```

**Steps**
1. The question as text (line 1).
2. "The model turns it into 384 numbers": show the first 6 and "… 378 more" (line 2). Clickable data: the first 12 numbers and the length.
3. The stored sentences as rows, each with its first 3 numbers. Why line: "embedded earlier, by the same model".
4. **Ask before drawing**: "Which sentence will score highest?"
   - `choices` = the top 3 by score plus the lowest-scoring one, listed in original order.
   - `accept` = the text of the true top.
   - The reveal names it and its score.
   - Scores must not be in any earlier step's `data`.
5. One step per sentence (lines 4 to 5):
   - Highlight the row; its score and bar appear and stay, so the scoreboard fills up.
   - For the first sentence, also show `q[0]×d[0] + q[1]×d[1] + … (384 products)`.
   - Clickable data: the running sum after 96, 192, 288 and 384 products.
6. Sort (line 6): rows move to sorted order, so keep ids stable per sentence.
7. Top k highlighted (line 7). Why line: "0.45 is not high in any absolute sense. It is only the highest one here."

### Numbers to verify against (default input, single-sentence calls)

- **Query vector** starts 0.040, −0.033, −0.029, 0.017, −0.021, −0.054.
- **Scores for sentences 1 to 10**: 0.130, 0.140, 0.032, 0.311, −0.002, 0.452, 0.370, 0.059, 0.051, 0.011.
- **Sorted**: 6, 7, 4, 2, 1, 8, 9, 3, 10, 5.
- **Running sum against sentence 1**: 0.020, 0.051, 0.115, 0.130.
- **Map coordinates**: 1 (0.541, 0.447), 2 (0.500, 0.320), 3 (0.510, 0.373), 4 (0.029, −0.599), 5 (0.003, −0.528), 6 (0.223, −0.375), 7 (0.069, −0.381), 8 (−0.633, 0.268), 9 (−0.601, 0.266), 10 (−0.641, 0.208).
- **Eigenvalues** 2.032, 1.551, 1.212; trace 7.445; kept 48.1%.
- **With the two Hindi sentences added**: kept 40.4%, the Hindi points are 0.04 apart and 0.70 from the nearest other point.
- The full 10×10 cosine table is in section 9 above.

## Numbers and outputs quoted in the prose

All were measured on 25 December 2026 and are written as "about" in the lesson. Each must be checked against real output.

| Where | Numbers |
|---|---|
| Predict and Play | 0.48 (loan/lender), 0.34 (river bank/loan), 0.02 (lender/picnic), "about 48%" under the map, "unrelated about 0.05", "sentence 7 sits about as close to 5 as to 6" (this depends on the builder's projection matching) |
| Step 5 | 0.45, 0.31, 0.13; `REAL[...][:4]` prints `[0.01567, 0.06844, 0.01764, -0.02001]` |
| Experiment 1 | 0.70, 0.73, 0.72, 0.16 |
| Experiment 2 | 0.05, 0.11, 0.86, 0.69; token pieces `[UNK] य ##ह [UNK] ब ##ह ##त प ##स ##द ह ।` |
| Experiment 3 | first run 0.04 weather on top, password fourth of five; second run 0.50 password on top |
| Go deeper: long text | 0.52, 0.30, 0.16, 0.09 |
| Go deeper: mean pooling | `[0.25, 0.75]` and 0.32 |
| Go deeper: contrastive step | 0.997, 0.705, 1.000; average loss 0.117 |
| Go deeper: normalise | 0.96 three times |
| Go deeper: truncation | 384: 0.48/0.34/−0.04; 128: 0.35/0.32/−0.10; 64: 0.31/0.48/−0.11; 16: 0.58/0.08/−0.61; 8: 0.50/0.24/−0.82 |
| Go deeper: the map | 48% kept, third direction 16% |
| Go deeper: input limit | 512 tokens |
| Right now box | Prices: OpenAI $0.02 and $0.13; Google $0.20 and $0.15; Voyage $0.12, $0.06, $0.02; Cohere $0.12 and $0.08. Dimensions 1,536 / 3,072 / 3,072 / 1,024 / 2,048. Input limits 2,048 / 8,192 / 32,000 / "128k". MTEB English v2: 208 models, 41 tasks, `all-MiniLM-L6-v2` at rank 141, retrieval 42.92 against 70.00 at the top. |

## Notes for later stages

### Decisions that differ from the brief

- **Real vectors are already in the cells.** They were pulled from the site's own model in the browser, so the builder has nothing to paste. Cells load them with `uses="real_embeddings"`; the file's header says they were copied from the model on 2026-12-25.
- **Hindi is a Break it experiment, not a default sentence.** The model card says `language: en`. Measured: a Hindi sentence scores 0.05 with its English translation and 0.86 with an unrelated Hindi sentence, because the tokenizer turns Hindi into `[UNK]` and stripped consonants. The multilingual alternative named is `paraphrase-multilingual-MiniLM-L12-v2` (card lists Hindi; the lesson says it was not run).
- **Break it has three experiments**: negation, Hindi, two different models. "Long text against short text" is the first section of Go deeper, with its own question and cell, and also appears under "what lasts". It was moved to protect core time.
- **Shared words, different meaning** is the Predict question and Play item 1, not a Break it. The model mostly gets it right (0.48 for the paraphrase against 0.34 for the shared word), so it teaches the concept better than it breaks it.
- **"Two different models"** is simulated by reversing the 384 numbers, not a random rotation. It needs no `random`, so it gives the same output everywhere, and it is still an exact change of coordinates.
- **No Karpathy chapter matches**, so optional viewing is 3Blue1Brown, with timestamps taken from the video's own description.

### Shared-code findings (not fixed by the author)

1. **`localModel.embed(list)` is batch-dependent.** With the q8 weights, the same sentence embedded alone and in a batch has cosine 0.995 with itself, and one pair read 0.522 alone, 0.533 as a pair, 0.544 in a batch with a long text. Single-sentence calls repeat exactly. Either the widget calls `embed([one])` per text, or `embed` should loop internally.
2. **`LA.model` was undefined on the fixture page** until `js/local-model.js` was imported. The widget should import `localModel` directly.
3. **Input limit**: the card says 256 word pieces, but this pipeline cuts at 512 tokens (measured; the Xenova `tokenizer_config.json` has `model_max_length: 512`). The lesson states both.

### Core time

`minutes: 20` is optimistic. The author's estimate is **21 to 23 minutes**: the core is about 2,500 words with 8 cells and 8 questions, against about 1,700 words in the tokenization reference. If the Stage 3 walk-through measures over 20 minutes, move Experiment 2 (Hindi) to Go deeper first.

### Corrected at Stage 3

Two spec numbers were corrected to what the page shows (see the build report): the second number of the query vector is −0.033 (−0.033498; the earlier −0.034 came from rounding twice), and the Hindi points are 0.70, not 0.72, from the nearest other point. Neither is quoted in the lesson.
