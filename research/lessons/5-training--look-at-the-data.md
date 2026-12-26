# Claims sheet: 5-training/look-at-the-data

Written 2026-12-26. Pages were downloaded and read as text on that date.

## Where the data comes from

The 100 rows, the facts and the tags in `code/_lib/hundred_rows.py` were written for this lesson. The page says so before the first row. No customer, no company, no annotators. The faults were put in on purpose. The start of the "Mixed" order was chosen so that the first 12 rows hold 6 faulty ones, and the page says that too.

No model was trained. The model in Break it 2 counts word triples.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Karpathy's first step | "The first step to training a neural net is to not touch any neural net code at all and instead begin by thoroughly inspecting your data." / "I like to spend copious amount of time (measured in units of hours) scanning through thousands of examples" / "One time I discovered that the data contained duplicate examples. Another time I found corrupted images / labels." | https://karpathy.github.io/2019/04/25/recipe/ (2019-04-25) |
| 205 corpora, five datasets; non-speakers can see it | "We manually audit the quality of 205 language-specific corpora released with five major public datasets" / "easy to detect even for non-proficient speakers" | https://arxiv.org/abs/2103.12028, abstract (v4, 2022-02-21) |
| Sample of 100 lines | "For each language in each dataset, we took a random sample of 100 lines" | same paper, read at https://ar5iv.labs.arxiv.org/html/2103.12028, "Sample selection" |
| 15 with nothing correct, 87 below half | "15 of the 205 language specific samples (7.3%) contained not a single correct sentence" / "87 of them had under 50% usable data" | same |
| 100 sentences can be enough | "a quick scan of 100 sentences can be sufficient to detect major problems" | same, conclusion |
| Per language 24% to 87%, per sentence better | "the ratio of correct samples (C) ranges from 24% to 87%" (macro) / "the numbers paint a more optimistic picture (“micro” block in Table 3)" | same |
| C4's surprises | "a significant amount of text from unexpected sources like patents and US military websites" / "machine-generated text … and evaluation examples from other benchmark NLP datasets" | https://arxiv.org/abs/2104.08758, abstract |
| LIMA | "only 1,000 carefully curated prompts and responses"; 65B | https://arxiv.org/abs/2305.11206, abstract |

The numbers 0, 37, 56%, 5/1/8, 29/59/99/299, 41.1% and 37.0% are asserted in `code/5-training/look-at-the-data.py`.

## Could not confirm

- Chip Huyen's chapter 8 was not read, only the table of contents. The lesson takes nothing from it and lists it as a resource.
- Sorting rows by loss after a run is advice. The lesson says we did not do it.
- "About 3 divided by the share" is our arithmetic (0.95 certainty), not a quotation.

## Browser list

1. `<row-reader>`: tags, "Nothing wrong", our verdict, the table at 390 px, reload keeps the tags, "Forget my tags".
2. The flow `row-becomes-target` on r058 (cut-off), r086 (one word) and an unjudged row, narrow and wide. The question at step 3.
3. All cells are plain Python and ran here. None uses NumPy.
4. Hand notes and the summary note stay inside their pictures.
