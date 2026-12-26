# Claims sheet: 9-rag/citations

Written 2026-12-26. It shares the recording with 9-rag/saying-i-dont-know; the recording is described here.

## The recording

`recordings/rag-citations-abstain.json` holds the 108 prompts, `code/_lib/cited_runs.py` the replies. 36 questions, each with the best 2 documents of handbook.py by BM25, asked in three ways: `norule`, `rule` (adds "Not in the documents") and `cite` (adds the request for the id).

- SmolLM2-1.7B-Instruct, revision 31b70e2e869a7173562077fd711b654946d38674, q4f16, greedy, at most 80 new tokens. Transformers.js 4.3.2, GitHub Actions runner, AMD EPYC 7763, 4 threads, 2026-12-25. All 108 replies ended by themselves.
- Fixed before any search or model run: questions, labels, the facts a right reply must contain, and the split (odd numbers practice, even numbers held out).
- a18 stays in although BM25 misses its document. A refusal is right there.
- All replies in the library were compared with the raw file, and all prompts with the job file: equal.

## What was chosen when

- The support limit 0.65 was set from the practice half, before the check was run on the held-out half. All replies of both halves had been read before the checker was written. The lesson says so.
- 0.7 would do better on both halves (3 of 20 wrong replies pass, 15 of 16 right). Found afterwards, reported as a hint and not as the result.

## Counts

| | practice | held out |
|---|---|---|
| right replies that pass | 8 of 8 | 7 of 8 |
| wrong replies that pass | 3 of 10 | 3 of 10 |
| wrong ones without the number rule | 4 of 10 | 5 of 10 |
| window of 2 sentences, right / wrong | 7 / 3 | 5 / 3 |

Replies to `cite`: 36, of which 7 answers, 0 with a square bracket.

## Outside claims

| Claim | Quote | Source, opened 2026-12-26 |
|---|---|---|
| Valid pointers | "citations are guaranteed to contain valid pointers to the provided documents" | https://platform.claude.com/docs/en/build-with-claude/citations |
| cited_text is free as output | "does not count toward your output tokens" | same |
| Input grows | "a slight increase in input tokens" | same |
| Not with structured outputs | "the API returns a 400 error" | same |
| Chunks as documents | "you should put each RAG chunk into a plain text document" ; "custom content document(s)" | same |
| 2023 audit | "a mere 51.5% of generated sentences are fully supported by citations and only 74.5% of citations support their associated sentence" | https://arxiv.org/abs/2304.09848 |
| ALCE | "on the ELI5 dataset, even the best models lack complete citation support 50% of the time" | https://arxiv.org/abs/2305.14627 |
| Endex card | existing card, not changed apart from the lesson list | content/wild.json |

## Could not confirm

- How often a larger model follows the request to cite. The lesson gives no number. "Far more often" is our expectation.
- Whether the window helps on long documents. Marked as an expectation.

## Tested, and how

- Every starter fails, every solution passes, 15 planted wrong answers are caught.
- The JavaScript port agrees with Python on 500 generated answers (sentences, ids, verdicts, attached ids). The flow was built and drawn for all of them without a page.

## Browser list

1. `<cite-lab>`: all 7 examples, typing, an empty box, "Let code add the ids", 390 px, both themes, keyboard.
2. The flow `cite-check` after each change: the question before each verdict, narrow layout with four sentences.
3. The Endex card with `ask`.
