# Claim and link check: `0-start/embeddings-map`

Checked 25 December 2026. Line numbers are those of `lessons/0-start/embeddings-map.md` today.

## Must fix

1. **Line 702, "One exception to 'never mix models'. Cohere says…" is wrong.** Voyage says the same about three models in the same table. https://docs.voyageai.com/docs/embeddings, rows for `voyage-4-large`, `voyage-4`, `voyage-4-lite`: "All embeddings created with the 4 series are compatible with each other." Suggested: "**The exception to 'never mix models'** is a family a vendor declares compatible. Cohere says its two Embed 5 models 'share an embedding space, …'. Voyage says 'All embeddings created with the 4 series are compatible with each other.'" Add the Voyage embeddings page to the sources.
2. **Line 597, "One open model of the same size" is wrong.** `paraphrase-multilingual-MiniLM-L12-v2` has 117.7 million parameters (Hugging Face API, `safetensors`), against 22.7 million for `all-MiniLM-L6-v2`: about five times bigger. Only the 384 dimensions match. Suggested: "One open model that also gives 384 numbers, and whose card lists Hindi among 49 language codes, is …".
3. **`content/wild.json`, `swiggy-small-embedding-models`, `surprise`: "the model was chosen by a time budget, not by a leaderboard" is contradicted by the post.** It says: "we started with the smallest available models having prior bench- mark performance over semantic search and are meeting the latency requirements." Suggested: "And the time budget narrowed the choice first: they took the smallest models with good published results that could answer in time."

## Should fix

1. **Lines 218 and 847, training is overstated.** The card says the model started from the pretrained `nreimers/MiniLM-L6-H384-uncased` and was then fine-tuned on the pairs. So it did not learn "all 384 from about a billion pairs" (218), and it was not "only ever told which texts belong together" (847). "Nobody showed it Hindi" (847) is not documented either: the card only says `language: en`. Suggested: "started from a pretrained model, then tuned on about a billion pairs" and "Its card lists only English".
2. **Line 701, "for example 256 or 768" with "Every vendor here".** Voyage does not offer 768 (256, 512, 1024, 2048). Use "256 or 512".
3. **Line 704, multilingual board.** The home page lists four size groups: `harrier-oss-v1-27b`, `Qwen3-Embedding-4B`, `harrier-oss-v1-0.6b`, `harrier-oss-v1-270m`. The lesson names two as "the top models by size group". Say "in the two largest size groups".
4. **Line 658, "it averages what it reads" is stated as true of all embedding models.** It is not: `Qwen3-Embedding-8B`, fourth on the English board, pools the last token (`1_Pooling/config.json`: `"pooling_mode_lasttoken": true`). Say "many, including this one, average". The interview answer "pooling over all tokens" is loose in the same way.
5. **Line 936, "OpenAI describes 'a technique…' without naming it".** The words "with a technique" on OpenAI's page link to https://arxiv.org/abs/2205.13147, the Matryoshka paper. Say "links to the Matryoshka paper without naming it in the text".
6. **Line 1004, "Leaving it out lowers quality".** The source says specifying it "can lead to better retrieval quality". Use "can lower".
7. **Gemini links have moved.** `ai.google.dev/gemini-api/docs/embeddings` and `…/pricing` now answer 301 to `aistudio.google.com/docs/embeddings` and `…/pricing`. They still open. Update the front matter and the box.
8. **Right now box, `gemini-embedding-001`.** Google's deprecations page (https://aistudio.google.com/docs/deprecations) gives it a shutdown date of 14 May 2028, replacement `gemini-embedding-2`. Worth a few words in its row.
9. **Yelp card, wording the post does not carry:**
   - "chatbot for business owners": the post says "Customer Success (CS) Chatbot" and "customer support", never business owners. Say "their customer support chatbot".
   - "There is no vector database": not stated. The post says a CSV is stored in S3 and the store is built in memory at start. Say that instead.
   - "the top five articles are handed … to a language model": the post says at most five, after a similarity threshold. Say "up to five".
   - "a question which did not fit got no answer": the post says the user "wouldn't be able to get the right answer".
10. **Claims with no source.** Soften each or mark it as a rule of thumb:
    - line 1003, "Production systems fetch the top 20 to 100";
    - line 944, PCA/classical scaling is "the oldest one";
    - line 961 onwards, short generic texts are "the usual hubs" and a hub appears "for every query" (the claims sheet says this is not in the paper);
    - lines 869 and 1021, vector length "mostly reflects" how much text went in;
    - the reason given for the negation result ("a film review and its opposite appear in the same kinds of places");
    - "a Python loop … is far too slow" (no timing in this lesson).
11. **Line 934, "every prefix has to be a usable embedding".** The paper trains the listed nested sizes (8, 16, 32 … full), not every prefix. Say "each of those prefixes".

## Could not open

Nothing stayed closed. Medium answers 403 to `curl`; the Swiggy post opened and was read in the preview browser. Cohere's embed prices needed the "Advanced retrieval models" tab, also in the browser. Not checked by eye: what the 3Blue1Brown video draws at its two timestamps (title, date, length of 27:14 and chapter names were checked).

## Table

| Item | Source opened | Result |
|---|---|---|
| OpenAI: 1,536 / 3,072; 8,192 input; $0.02 / $0.13; ada-002 $0.10 | guide and pricing (`.md`) | All match |
| OpenAI quotes: unit length; 0.8 ↔ 0.4; "Neither score…"; 256 beats ada-002 at 1,536; ~800 tokens a page | guide | Match. See Should fix 5 |
| Google: 3,072; 8,192 / 2,048; $0.20 text, $0.15; free tier; MRL quote; "incompatible" quote; multimodal | embeddings, pricing | All match. Should fix 7, 8 |
| Voyage: 1,024; 32,000; $0.12 / $0.06 / $0.02; 200M free | Voyage pricing, Anthropic guide | All match |
| Cohere: 2,048; "128k"; shared-space quote; "Matryoshka embeddings"; $0.12 Pro / $0.08 Fast | Embed models; pricing tab in browser | All match. See Must fix 1 for "one exception" |
| Anthropic: "does not offer its own embedding model"; "assess a variety of embeddings vendors"; normalized to length 1; input_type; Matryoshka; normalize after truncating | `embeddings.md` | Match. The "normalized to length 1" quote credited to Voyage is on this Anthropic page. Should fix 6 |
| MTEB English v2: 208 models, 41 tasks, Elo default, ingot-8b-r3 7.6B, Jasper 607M, MiniLM 141st, 23M, retrieval 42.92 vs 70.00 | board in browser | All match today |
| MTEB multilingual top models | home page in browser | Should fix 3 |
| MiniLM card: 384, `language: en`, 256 word pieces, 1B pairs, batch 1,024, 100k steps, training quote, 1,170,060,424, Reddit 726,484,430, TriviaQA 73,346 | README | All match. Should fix 1 |
| 6 layers, hidden 384, mean pooling, Normalize; Xenova `model_max_length` 512 | config files | Match |
| Multilingual MiniLM: Hindi, 49 codes, 384 | README, API | Match, except "same size" (Must fix 2) |
| Sentence-BERT: title, authors, 27 Aug 2019, EMNLP 2019, 10,000 / 50 million / 65 h / 5 s, MEAN default, library link | arXiv 1908.10084, ar5iv | All match, quotes word for word |
| word2vec: authors, 16 Jan 2013, King − Man + Woman quote | arXiv 1301.3781, ar5iv | Match; the paper cites earlier work, and the lesson's "points to" is fair |
| Matryoshka: 26 May 2022, "up to 14x smaller… same level of accuracy", BERT covered | arXiv 2205.13147, ar5iv | Match. Should fix 11 |
| Ethayarajh: 2 Sep 2019, EMNLP, "not isotropic in any layer", BERT/ELMo/GPT-2 | arXiv 1909.00512 | Match |
| Hubness: authors, JMLR 11, 2010, quoted sentence | jmlr.org | Match |
| MTEB paper: authors, 13 Oct 2022 | arXiv 2210.07316 | Match |
| Transformers.js pipelines page; Xenova card | both | Open; support the pooling and normalise options |
| Yelp post: title, 27 May 2026, ~370 articles, ada-002, 1,536, "around 8 megabytes", FAISS, ~94% recall@5, doubled resolution rate, all lesson and card quotes | post | Numbers and quotes match. Should fix 9 |
| Swiggy post: title, 13 Mar 2024, 5 km radius, 100 ms on CPU, two models, 996,000, 300,000+, 5,000+, BM25, MAP and Precision@5, Precision@1 remark, experimental with a small cohort | Medium, in browser | Numbers match. Must fix 3 |
| 3Blue1Brown: title, 2024-04-01, chapters 12:27 and 18:25 | YouTube page data | Match |
| Resources: SBERT semantic search docs, Alammar (27 Mar 2019), Boykis, Google MLCC (45 min, updated 2025-08-25), HF Matryoshka (23 Feb 2024) | each page | Open; descriptions and dates match |
| Internal `#/l/…` links | `content/curriculum.json`, `content/coverage.json` | Every id exists; unwritten lessons were not opened in the site |
| Glossary entries (10) | against card and stored vectors | Correct. "hosted embedding models give 1,024 to 3,072" (`dimension`) is true of the lesson's box, not of all hosted models: say "the ones in this lesson" |
| Catch-ups `vectors`, `dot-product`, `cosine-similarity`, `embedding` | redone by hand | All arithmetic right (5, 3, 1; 32, 0, −2, 64, 11; 0.96, 1, 0). 0.48 and 0.04 match the stored vectors (0.483, 0.039) |
| Storage and cost arithmetic (1.5 GB, 12.3 GB, ~1,300 vectors, 40.96 GB, under one cent) | redone | Right |

### The claims sheet's "Could not confirm" list

| Item | Outcome |
|---|---|
| Vendor model release dates | Not stated in the lesson. Nothing to fix |
| Multilingual model on the Hindi example | Not run here either. The lesson says so |
| Python loop "far too slow" | Not timed. See Should fix 10 |
| Anisotropy in sentence embedding models | Still not covered by the source; the lesson says the paper is about word vectors |
| Swiggy score tables; whether it shipped | Not read; the card says so. "Tested in 2024" is right |
| Cohere prices behind a tab | Confirmed in the browser: $0.12, $0.08 |
| MTEB ranks change daily | Snapshot confirmed today; the box is dated |
| "About 48%" under the map | Recomputed from `code/_lib/real_embeddings.py`: 48.1% kept, third direction 16.3% |
