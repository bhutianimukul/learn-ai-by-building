# Claims sheet: 9-rag/cleaning-and-metadata

Written 2026-12-26. All pages were downloaded on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/cleaning-and-metadata.py`, which asserts them, on six documents we wrote. We wrote the PDF text and the old wiki page so that they show the effect: the copy is reworded, the old version differs in two numbers. That an old version *can* be more similar than a copy is shown. How often it happens is not.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Huyen's book has these sections | "Data Processing", "Inspect Data", "Deduplicate Data", "Clean and Filter Data", under chapter 8 | https://github.com/chiphuyen/aie-book/blob/main/ToC.md. The chapter itself was not read, and the lesson says so. |
| NFKC folds special signs | "Normalization Form KC additionally folds the differences between compatibility-equivalent characters" | https://unicode.org/reports/tr15/ |
| The warning | "Normalization Forms KC and KD must not be blindly applied to arbitrary text." | same |
| 61 words, 60,000 times | "a single 61 word English sentence that is repeated over 60,000 times" | https://arxiv.org/abs/2107.06499 |
| Less memorized text | "Deduplication allows us to train models that emit memorized text ten times less frequently" | same |
| MinHash, then a slower measure | "we identify two documents as duplicates if they are matched by the MinHash algorithm and their edit similarity is greater than 0.8" | the paper's text, read at https://ar5iv.labs.arxiv.org/html/2107.06499 |
| Trafilatura's two tests | "identical segment detection, which works on exact same text parts, and near-duplicate removal, which uses locality-sensitive hashing"; "This option is not activated by default" | https://trafilatura.readthedocs.io/en/latest/deduplication.html |
| Trafilatura's fields | title, author, url, date, sitename, fingerprint, ... with `with_metadata=True` | https://trafilatura.readthedocs.io/en/latest/usage-python.html |
| Canonicalization | "the process of selecting the representative –canonical– URL of a piece of content"; "indicating a canonical preference is a hint, not a rule" | https://developers.google.com/search/docs/crawling-indexing/canonicalization |

## Could not confirm, or our own judgement

- "Tools offer this" (a model that fills metadata): LlamaIndex documents "Metadata Extractor modules" at https://developers.llamaindex.ai/python/framework/module_guides/loading/documents_and_nodes/usage_metadata_extractor/. Not run, not named in the lesson.
- Copies within one audience, two texts per chunk, the table of fields and "never let a model fill date or audience" are our judgement.

## Browser list

1. `<twin-lab>`: web page and newsletter link show "As they came: no. After cleaning: yes." and red marks for the no-break and zero-width spaces. PDF 62%, wiki 83%.
2. A limit that separates the PDF from the wiki page the right way does not exist. At 65% to 80% only the wiki page is called a near-duplicate.
3. 390 px: selects and texts stack, no sideways scroll. The word boxes of the flow stand 4 in a row.
4. The cell d1-minhash (256 hash functions, 5 texts, 3 sizes) finishes within some seconds in Pyodide.
5. The formula with powers renders with KaTeX.
