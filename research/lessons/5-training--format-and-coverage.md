# Claims sheet: 5-training/format-and-coverage

Written 2026-12-26. Pages were downloaded and read as text on that date.

## Where the data comes from

The rows are the made-up rows of `code/_lib/hundred_rows.py`. The topics, the two weeks of questions with their labels and the twelve spare rows are in `code/_lib/coverage_desk.py`, made up for this lesson. The page says so. Two count models are trained in the page (naive Bayes for the topic, a two-word model that writes). All numbers are asserted in `code/5-training/format-and-coverage.py`. The JavaScript port was compared with the Python on 1,484 values: no difference.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Models stop near 2,000 words | "the maximum output length of all models is around 2k words" | https://arxiv.org/abs/2408.07055, read at https://ar5iv.labs.arxiv.org/html/2408.07055, section 2 |
| 500, 1,000, 2,000 words gave 600, 900, 1,800 | "we filter out data with output lengths exceeding 500, 1,000, and 2,000 words"; "reaching approximately 600, 900, and 1,800 words, respectively" | same. Model: GLM-4-9B |
| "One can only speak as long as one has read" | "that is, “one can only speak as long as one has read”" | same |
| 6,000 long rows, past 10,000 words | "a dataset containing 6,000 SFT data with output lengths ranging from 2k to 32k words"; "to over 10,000 words" | same, abstract |
| LIMA drew by group | "we divide the exchanges into 75 STEM exchanges … and 99 other"; "We then sample 200 questions and answers from each set"; "sampling a category first (out of 19) and then an article within it to ensure diversity" | https://arxiv.org/abs/2305.11206, read at ar5iv, section 2 |
| Variety and quality helped, amount alone might not | "scaling up input diversity and output quality have measurable positive effects, while scaling up quantity alone might not" | same, section 5 |
| Refusals | "If 60% of the assistant responses in the data says “I cannot answer this,” but at inference time only 5% of responses should say that, you will likely get an overabundance of refusals." | https://developers.openai.com/api/docs/guides/fine-tuning-best-practices |
| Shut down | "The self-serve fine-tuning API and dashboard shut down on December 15, 2026." | same page |
| JSONL, at least 10 lines | "Use JSONL format, with one complete JSON structure on every line"; "Your file must have at least 10 lines" | https://developers.openai.com/api/docs/guides/supervised-fine-tuning |
| TRL's shapes | "Conversational … {"messages": [{"role": "user", …"; "Prompt-completion {"prompt": "The sky is", "completion": " blue."}" | https://huggingface.co/docs/trl/dataset_formats |
| Quality, coverage, quantity | "dataset design across training phases shares the same three core criteria: quality, coverage, and quantity"; "having high-quality data with sufficient coverage is just as important" | https://github.com/chiphuyen/aie-book/blob/main/chapter-summaries.md |

## Could not confirm

- Chapter 8 of the book itself was not read, only the author's public summary.
- That a large model needs fewer rows for a cell than our count model is general knowledge, not measured here.
- "Many trainers cut off the rest of a long row" is general knowledge; OpenAI's page says "Examples longer than the default are truncated to the maximum context length".

## Browser list

1. `<coverage-table>` at 390 px: six columns, buttons 44 px high, the list under the table, both themes.
2. The flow `questions-against-rows` for "lost" (empty file, 14 to write), "ride" (0 to write) and with six rows added.
3. All cells are plain Python and ran here. None uses NumPy.
4. Hand note and summary note stay inside their pictures.
