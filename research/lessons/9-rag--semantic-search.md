# Claims sheet: 9-rag/semantic-search

Written 2026-12-26. All pages opened that day unless noted.

**The embeddings are recorded** in `code/_lib/handbook_vectors.py` (model, commit and machine in its `RECORDING`), and the lesson quotes them. All six sentences listed below hold. Weak spots, all said in the lesson: 7 of 12 on questions in other words; the refund question is won by less than 0.001; titles alone score 26 against 23, but 5 of the 26 are exact ties, and without those questions it is 21 against 20.

## How to record it again

1. `python3 code/9-rag/semantic-search.py --texts` prints the 82 texts as a JSON list (25 documents, their distinct titles, 30 questions, 4 unanswerable questions). It needs no NumPy.
2. Embed each with `Xenova/all-MiniLM-L6-v2`, commit `751bff37182d3f1213fa05d7196b954e230abad9`, dtype q8, Transformers.js 4.3.2, one text per call, mean pooling, normalised. That is what `localModel.embed` does. In a page of this site: `await LA.model.load('embed'); const v = await LA.model.embed(texts); JSON.stringify(Object.fromEntries(texts.map((t, i) => [t, Array.from(v[i], (x) => +x.toFixed(5))])))`
3. Put that JSON object between the r-quotes, and the date and machine in `RECORDING`.
4. `python3 code/9-rag/semantic-search.py --values` (needs NumPy) prints the numbers the lesson, the note and the exam quote. A line that starts with `NOT TRUE` names a sentence that the recording does not support: rewrite that sentence.

Sentences that rest on the recording: the laptop article comes first; meaning beats 4 of 12; BM25 still wins some; another model's rows are about as good as guessing; the scores of answered and unanswerable questions overlap (prose, one hand note, the summary note, recall 3, exam 5); the two refund policies are close. `--values` tests all six.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| 65 hours to 5 seconds | "reduces the effort for finding the most similar pair from 65 hours with BERT / RoBERTa to about 5 seconds with SBERT" | https://arxiv.org/abs/1908.10084 (the 10,000 sentences are in the same abstract, as this site's resource list already says) |
| 384 numbers | "maps sentences & paragraphs to a 384 dimensional dense vector space" | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 |
| Truncation | "By default, input text longer than 256 word pieces is truncated." | same |
| Training pairs | "1,170,060,424" | same |
| Scan up to a million | "small corpora (up to about 1 million entries)" | https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html |
| Symmetric, asymmetric | "your query and the entries in your corpus are of about the same length"; "It is critical that you choose the right model for your type of task" | same |
| Voyage | "Represent the query for retrieving supporting documents:"; "Represent the document for retrieval:"; "Embeddings generated with and without the `input_type` argument are compatible." | https://docs.voyageai.com/docs/embeddings |
| Yelp card | already on the site, read again only in `content/wild.json` | https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html |

## Tested, and how

- NumPy is not installed on the author's machine. The cells and the script were run on the recorded vectors, with a small imitation of the NumPy calls they use, kept outside the project. Real NumPy still has to confirm them in CI.
- With them: every solution passes, every starter fails, and twelve planted wrong answers are caught.
- `widgets/semantic-search.js` has **not** been run, syntax-checked or compared with the Python: the command was denied.

## Could not confirm

- Whether OpenAI's default embeddings have length 1: the part of the guide we read does not say. The lesson does not mention it.
- How a second real model would behave. The lesson says it imitates one.

## Browser list

1. `node --check widgets/semantic-search.js`, then the box: first search from the recording without a download, all five buttons, a typed question (it must ask to load the model, then answer), an empty question.
2. The five example buttons answer from the recording, with the same scores as the cells.
3. The flow after each search, at 390 px and wide: the matrix step, the dots, the three best.
4. Cells with NumPy in Pyodide, step 4 first: it loads three libraries.