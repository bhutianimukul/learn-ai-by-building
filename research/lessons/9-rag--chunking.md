# Claims sheet: 9-rag/chunking

Written 2026-12-26. The documents, questions, labels and scoring below were fixed before any embedding was made or any reply recorded.

## The recordings

- `recordings/handbook-chunks.json`: 331 texts, one embedding each. All chunks of the two long documents (2,000 words, invented) from four chunkers at 60, 120 and 240 words, fixed chunks also with overlap (12 at 60, 24 at 120), and the 14 questions.
- `recordings/rag-answers.json`, items `chunk-<chunker>/`: four questions, one of each kind (c01 plain, c05 cut, c09 table, c13 heading), 60-word chunks, best 3 by BM25. BM25, because the embeddings of the chunks did not exist yet. The four were chosen before the run.

## Scoring, fixed before the run

- `holds(chunks, question)` in `code/_lib/handbook_long.py`: every piece of the evidence is there, whole. For kinds "table" and "heading" all pieces must be in one chunk.
- Main number: of 14 questions, for how many do the best 3 chunks hold the evidence? Both long documents are searched together. Reported for each chunker and size, by embeddings and by BM25.
- Next to it: how many words those 3 chunks have, because larger chunks hold more by being larger. Compare also at an equal budget: the best chunks that fit in 360 words together.
- Replies are marked with `mark()` and `LONG_FACTS` of `code/_lib/rag.py` (rules in the sheet of rag-from-scratch).

## Bias to say on the page

- Our labels ask for the heading and the header row. The structure-aware chunker is the one that adds them. Its lead on those two kinds is by design, so results are shown by kind.
- A sentence cut in two counts as missing even when both halves are found. That is strict on the fixed chunker.
- 14 questions, two documents, one author.

## Known before the run, from the text alone

Questions whose evidence is unreachable even if every chunk were returned:

| Words | fixed | sentence | recursive | structure |
|---|---|---|---|---|
| 60 | 11 | 5 | 3 | 0 |
| 120 | 8 | 2 | 3 | 0 |
| 240 | 2 | 2 | 2 | 0 |

With BM25 at 60 words, the best 3 chunks hold the evidence for: fixed none of the four recorded questions, sentence and recursive three (not c13), structure all four.

## Result of the run

Embeddings: Intel Xeon 6975P-C. Replies: AMD EPYC 9V45. Both GitHub runners, 2026-12-25. `code/9-rag/chunking.py` asserts every count.

- By BM25 at 60, 120, 240 words: fixed 2, 6, 12; sentence 5, 10, 11; recursive 9, 10, 12; structure 11, 12, 13. By meaning: 3, 6, 12; 8, 9, 12; 10, 10, 12; 11, 14, 13.
- The replies do **not** show that better chunks give better answers: evidence in the prompt 10 times, 1 right; missing 6 times, 3 right. The lesson says this in Go deeper.
- At an equal budget large fixed chunks still win (3, 6, 11). We expected the opposite, and the lesson says what came out.
- The page keeps the ranking (the first 3 chunks per question) in `code/_lib/chunk_runs.py`, not the 331 vectors, which would be over 1 MB. All 196 rows were compared with the vectors.

## Outside claims (all opened 2026-12-26)

| Claim | Quote | Source |
|---|---|---|
| Chroma, 3 July 2024 | "some strategies outperforming others by up to 9% in recall" | https://www.trychroma.com/research/evaluating-chunking |
| Recursive at 200 | "with chunk size 200 and no overlap performs well" | same |
| 800 with 400 | "suggesting particularly poor recall-efficiency tradeoffs" | same |
| Five sets, small | "We selected five diverse corpora"; "its relatively small size, and limited diversity" | same |
| LangChain | "It tries to split on them in order until the chunks are small enough."; default `["\n\n", "\n", " ", ""]` | https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter |
| OpenAI defaults | "max_chunk_size_tokens is set to 800 and chunk_overlap_tokens is set to 400"; "between 100 and 4096 inclusive"; "should not exceed max_chunk_size_tokens / 2" | https://developers.openai.com/api/docs/guides/retrieval |
| Anthropic | "The choice of chunk size, chunk boundary, and chunk overlap can affect retrieval performance." A few hundred tokens: paraphrased | https://www.anthropic.com/engineering/contextual-retrieval |
| 256 word pieces | see the sheet of semantic-search | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 |
| 512 in the converted files | `"model_max_length": 512` | https://huggingface.co/Xenova/all-MiniLM-L6-v2/raw/main/tokenizer_config.json |

## Tested, and how

- Every starter fails, every solution passes, 15 planted wrong answers are caught.
- The JavaScript chunkers, BM25 and `holds` agree with Python in 2,100 comparisons: five ways, 28 sizes, 14 questions.

## Could not confirm

- Whether any 240-word chunk was longer than 512 tokens. Unlikely, not counted. The lesson makes no claim about it.
- The limit of 512 was read from the main branch, not from the pinned commit.

## Browser list

1. `<chunk-lab>`: five ways, the slider by keyboard and touch, the list scrolls to the evidence, green lines and red waves, 390 px, both themes.
2. The flow at 30 words by structure (the most chunks) and at 300, narrow and wide: do all cells fit?
3. Step 4 and the budget cell in Pyodide: time to finish.
