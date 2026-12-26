# Claims sheet: 9-rag/choosing-an-embedding-model

## Fixed before any run (2026-12-26)

Written before a vector of the two new models existed. The same rule stands in `code/_lib/embed_jobs.py`.

- **Data.** 82 pieces and 64 questions with an answer of `code/_lib/pieces.py` (32 practice, 32 held out). All ours. The questions are not new: the lesson on reranking has already reported all-MiniLM-L6-v2 on both splits. So only the two new models meet them for the first time.
- **Models.** all-MiniLM-L6-v2 (384 numbers), e5-small-v2 (384), nomic-embed-text-v1.5 (768, trained to be cut). All 8-bit ONNX builds, mean pooling. E5 and Nomic with the prefixes of their pages.
- **Place.** The place of the first piece that settles any need of the question. All 32 questions of a split count, the eight with two facts too.
- **Rule.** Start from the cheapest model (fewest numbers, then the smallest file): MiniLM. A challenger replaces it only if, on practice, the split of questions placed better and worse is one that a fair coin gives less than 5 times in 100, two-sided. If both pass, the higher MRR on practice wins. Then open held out.
- **Beside it, no decision.** Right piece first and in the first five; Nomic cut to 512, 256, 128 and 64; MiniLM and E5 cut, though not trained for it; the prefix left off the questions, and off both sides.

## Outside claims (all opened 2026-12-26)

| Claim | Quote or value | URL |
|---|---|---|
| MTEB, the paper | "MTEB spans 8 embedding tasks covering a total of 58 datasets and 112 languages." "We find that no particular text embedding method dominates across all tasks." 13 Oct 2022, v3 19 Mar 2023 | https://arxiv.org/abs/2210.07316 |
| MTEB English v2, retrieval score × 100 | all-MiniLM-L6-v2 42.92; e5-small-v2 48.46; nomic-embed-text-v1.5 47.97; first in the list, `jcorners/ingot-8b-r3` (7.6B parameters, 4,096 numbers) 70.00. 41 tasks, 7 kinds, 10 of them retrieval | https://mteb-leaderboard.hf.space/benchmark/MTEB-eng-v2 (rows read from the data service that page loads, `mteb-leaderboard-backend.hf.space/v1/benchmarks/MTEB(eng, v2)/scores`) |
| The same, by task: MiniLM / E5 / Nomic | ArguAna 50.2 / 41.8 / 52.0. CQADupstackUnix 41.3 / 36.0 / 36.8. CQADupstackGaming 56.9 / 55.7 / 57.5. SCIDOCS 21.6 / 17.7 / 17.6. TRECCOVID 47.2 / 74.4 / 63.4. HotpotQA hard negatives 49.9 / 66.9 / 60.6. FEVER hard negatives 54.8 / 81.7 / 71.2. ClimateFEVER hard negatives 20.7 / 23.2 / 29.2. FiQA2018 36.9 / 37.4 / 37.5. Touche2020 v3 49.7 / 49.8 / 53.9 | the same |
| Size and input limit on the board | MiniLM 0.023B parameters, 256 tokens. E5 0.033B, 512. Nomic 0.137B, 8,192 | the same |
| Matryoshka | "allows a single embedding to adapt to the computational constraints of downstream tasks"; "imposes no additional cost during inference and deployment"; "learns coarse-to-fine representations". 26 May 2022, v4 8 Feb 2024 | https://arxiv.org/abs/2205.13147 |
| Nomic: prefixes | "the text prompt *must* include a *task instruction prefix*"; `search_document: `, `search_query: ` | https://huggingface.co/nomic-ai/nomic-embed-text-v1.5 |
| Nomic: cutting | layer_norm, then the first numbers, then normalise. The page's MTEB scores: 768: 62.28; 512: 61.96; 256: 61.04; 128: 59.34; 64: 56.10 | the same |
| E5: prefixes | "Do I need to add the prefix …? Yes, this is how the model is trained, otherwise you will see a performance degradation." | https://huggingface.co/intfloat/e5-small-v2 |
| E5: high cosines | "Why does the cosine similarity scores distribute around 0.7 to 1.0? This is a known and expected behavior"; "what matters is the relative order of the scores" | the same |
| E5: limits | "This model only works for English texts. Long texts will be truncated to at most 512 tokens." | the same |
| OpenAI: shorter vectors | "developers can shorten embeddings (that is, remove some numbers from the end of the sequence)"; "you need to be sure to normalize the dimensions of the embedding"; 3-large at 256 "still outperforming" ada-002 at 1536 on MTEB. Default sizes 1536 and 3072 | https://developers.openai.com/api/docs/guides/embeddings |
| OpenAI: price | text-embedding-3-small $0.02 per million tokens. (3-large at $0.13 is in the lessons `0-start/embeddings-map` and `9-rag/rag-caching-and-cost`; not seen again in the page's raw text today) | https://developers.openai.com/api/docs/pricing |
| Voyage: price | voyage-4-large $0.12, voyage-4 $0.06, voyage-4-lite $0.02 per million tokens; first 200 million free | https://docs.voyageai.com/docs/pricing |
| Voyage: prefixes added for you | `input_type` query or document; "Voyage automatically prepends a prompt to your inputs"; the query prompt is "Represent the query for retrieving supporting documents: " | https://docs.voyageai.com/docs/embeddings |

Files and commits, from huggingface.co/api/models: Xenova/all-MiniLM-L6-v2 `751bff37…`, 22,972,370 bytes, apache-2.0. Xenova/e5-small-v2 `02af7998…`, 34,014,367 bytes (the original is mit; the copy states no licence). nomic-ai/nomic-embed-text-v1.5 `e9b67630…`, 137,296,292 bytes, apache-2.0.

## Could not confirm

- The leaderboard's rank column: the data service lists 379 models and the page showed 208 on 2026-12-25, so ranks differ between them. The lesson gives scores, not ranks.
- Speed and memory of the three models: the recorder does not time a job with `texts`.

## Results

Recorded 2026-12-26 on GitHub's runner (jobs `library-embeddings`, `library-embeddings-e5`, `library-embeddings-nomic`), packed into `code/_lib/three_models.py` at 8 bits a number. `code/9-rag/choosing-an-embedding-model.py` asserts the numbers.

- **Decision by the rule: keep MiniLM.** Practice: E5 6 better, 5 worse (coin 1.000); Nomic 6 and 2 (0.289). Held out, not used: E5 8 and 3 (0.227); Nomic 8 and 4 (0.388).
- MRR practice / held out: MiniLM 0.814 / 0.737, E5 0.830 / 0.859, Nomic 0.864 / 0.830.
- **With the unrounded vectors** the decision is the same: practice MiniLM 0.820, E5 6 and 5, Nomic 6 and 3 (0.508); held out E5 8 and 4, Nomic 8 and 4. At full size, with the right prefixes, rounding moves at most 2 of 32 places. This needs the raw recorder output, so the script does not assert it.
- **Seen, and not in the lesson's tables:** without the prefix on questions *and* pieces, Nomic had 0.855 on practice and 0.883 held out, the best held-out row of all. The page does not hold those piece vectors, so the reader could not check it.
- The bootstrap on E5's held-out gain is above zero (+0.023 to +0.231) where the sign test is not. The lesson says so, and does not change the rule.

## Browser list

- `<model-race>` at 390 px: 16 squares a row, radio rows wrap, three lists stack. Both themes.
- The data file is about 0.4 MB: the box shows its waiting line first, and an error line when the file is missing.
- The flow `shorten-a-vector` at 390 px for two questions, with 768 (falls back to 64) and with 128.
- Keyboard: radios, checkbox, select.
