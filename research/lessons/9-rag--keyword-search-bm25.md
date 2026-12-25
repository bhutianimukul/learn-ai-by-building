# Claims sheet: 9-rag/keyword-search-bm25

Written 2026-12-26. All pages opened that day.

## The document set

`code/_lib/handbook.py`: an invented company, 25 documents, 30 labelled questions (10 "words", 12 "meaning", 8 "version") and 4 questions with no answer. The questions and labels were written before any search was run on them. No label or question was changed after the first BM25 run (18 first, 25 in the first three). Later lessons of the module reuse the file. Widgets read its two JSON blocks, so do not change the `json.loads(r"""` form.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Scoring formula | equation (3.15): tf / (k1((1 − b) + b·dl/avdl) + tf) · w | Robertson and Zaragoza 2009, https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf |
| Word weight | equation (3.3): log((N − n + 0.5)/(n + 0.5)); "we assume for this estimate that the entire collection is non-relevant"; "equivalent to setting P(ti given rel) = 0.5" | same |
| Saturation | "any one term's contribution to the document score cannot exceed a saturation point" | same |
| b | "setting b = 1 will perform full document-length normalisation, while b = 0 will switch normalisation off" | same |
| Verbosity and scope | "Some authors are simply more verbose than others"; "Some authors have more to say" | same |
| Settings | "the model provides no guidance on how these should be set"; "0.5 < b < 0.8 and 1.2 < k1 < 2 are reasonably good in many circumstances" | same |
| (k1 + 1) | "This is the same for all terms, and therefore does not affect the ranking produced." | same |
| Lucene defaults and idf | "k1 = 1.2", "b = 0.75", "log(1 + (docCount - docFreq + 0.5)/(docFreq + 0.5))" | https://lucene.apache.org/core/10_3_0/core/org/apache/lucene/search/similarities/BM25Similarity.html |
| Elasticsearch defaults | "BM25 similarity (default)"; "The default value is `1.2`"; "The default value is `0.75`" | https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity |
| Shards | "By default, Elasticsearch makes each shard responsible for producing its own scores." | https://www.elastic.co/docs/solutions/search/full-text/search-relevance/consistent-scoring |
| SQLite | "hard-coded at 1.2 and 0.75 respectively"; "multiplies the result by -1 before returning it" | https://www.sqlite.org/fts5.html |
| PostgreSQL | "the ranking functions do not use any global information" | https://www.postgresql.org/docs/current/textsearch-controls.html (version 19) |
| BEIR | "BM25 heavily underperforms neural approaches by 7-18 points on in-domain MS MARCO"; "BEIR reveals it to be a strong baseline for generalization"; 18 datasets, 10 systems | https://arxiv.org/abs/2104.08663 |

## Computed here

Everything else is printed and asserted by `code/9-rag/keyword-search-bm25.py` (Python standard library). It also compares 281 scores with SQLite's own `bm25()`: largest difference 3.6e-15 on SQLite 3.51.3. The widget's JavaScript port was compared with `bm25.py` on 400 random queries and settings: no difference above 1e-9.

Reported although it is awkward: on our 30 questions, switching IDF off gives 20 right instead of 18, and so does b = 0. Both are in the lesson.

## Could not confirm

- How SQLite treats words in more than half of the rows: the page does not say in text (its formula is an image). The lesson only says such words were left out of the comparison.
- Whether Lucene releases after 10.3.0 changed the class. The lesson names the version read.

## Browser list

1. The box reads `code/_lib/handbook.py` over HTTP: check that the list appears, and that typing, the two sliders, the checkbox and Reset work.
2. Expected in the box: "What does error E41 mean?" 3.69; pickup code 2.93 against 2.81; refund 5.71 twice; "The doors are frozen shut" shows no freezing-weather article in the first five.
3. The flow at 390 px and at full width: long titles, the word box beside its numbers, the tie caption for the refund question.
4. The KaTeX formulas, and the first question's reveal.
5. Keyboard: tab order in the box, arrow keys on the sliders.
