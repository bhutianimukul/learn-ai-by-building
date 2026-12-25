# Claims sheet: 9-rag/rag-from-scratch

Written 2026-12-26. The scoring below was fixed before the model answered anything.

## The recording

`recordings/rag-answers.json`: 83 prompts, greedy, at most 80 new tokens. The prompts are built by `code/_lib/rag.py`. Each item's `found` lists the chunks in its prompt.

| Items | Prompt | Question it answers |
|---|---|---|
| `rag/` q01 to q30 | the 3 nearest documents by the recorded embeddings | how often is the whole pipeline right? |
| `rag/` n1 to n4 | the same, for questions no document answers | does it say so? |
| `alone/` 12 questions | no documents, no rule about them | what does the model say without the handbook? |
| `wrong/` the same 12 | only the nearest document that does not answer (old versions of the answer are skipped too) | what does a failed search do to the answer? |
| `norule/` n1 to n4 | as `rag/`, without the "Not in the documents" rule | what does that rule do? |
| `nodate/` q23 q24 q25 q26 q30 | as `rag/`, without the dates | do the dates settle old against new? |
| `chunk-*/` c01 c05 c09 c13 | used by the lesson on chunking | see its sheet |

The 12 questions were picked because each has one short fact that cannot be guessed from the question. The pick was made before the run.

## How a reply is marked, fixed before the run

`mark()` in `code/_lib/rag.py`, with the patterns `FACTS`, `OLD_FACTS`, `LONG_FACTS` and `NOT_FOUND`. Rules in this order:

1. **old**: the reply contains the fact of the old version, even next to the new one.
2. **right**: it contains the fact.
3. **not found**: it says that it does not know.
4. **other**: anything else.

- In `rag/` q01 to q30 the wanted label is "right". The three questions whose document is not among the 3 found (q17, q18, q20) are counted apart: there "not found" is the good reply, and the failure belongs to the search.
- In n1 to n4 and in `wrong/` the wanted label is "not found".
- In `alone/` no label is good or bad. We count how often the reply is "right" and how often it is "other", an invented answer.
- After the run we read all 83 replies. A pattern is not changed to improve a result. Where a mark is plainly wrong, the table keeps the mark and the lesson reports the number of wrong marks and the corrected count next to it.
- Only counts are reported, with their totals. The sets are small, so no percentages and no claim about other models.

## Known before the run

- For 27 of 30 questions the right document is in the first 3.
- No `wrong/` document contains the fact of its question (checked with `mark`).
- No question contains its own fact, so repeating the question is never "right" (checked).

## Result of the run, and the wrong marks found by reading all 83 replies

Recorded 2026-12-25, SmolLM2-1.7B-Instruct q4f16, GitHub runner, AMD EPYC 9V45. `code/9-rag/rag-from-scratch.py` asserts every count.

- 27 with the right document: 12 right, 11 not found, 2 old, 2 other. 3 without: 1 not found, 2 other.
- `rag/q08` is marked right and is false (invented steps, key by email). The lesson says so and gives 11 next to 12. The pattern was not changed.
- `rag/q29` is marked "not found" and also states a wrong time. Not counted as right either way.
- `alone/q06` and `alone/q10` are marked right and add false details. The lesson calls all three right marks in `alone` lucky and shows the first.
- `rag/q03` names the lockers and not the backup battery: "other", kept.
- The lesson does not claim that the rule caused the 11 refusals: they were not recorded without it.

## Outside claims (all opened 2026-12-26)

| Claim | Quote | Source |
|---|---|---|
| RAG paper, 22 May 2020 | title and date on the page | https://arxiv.org/abs/2005.11401 |
| Wikipedia in 100-word chunks, about 21M | "disjoint 100-word chunks" | https://ar5iv.labs.arxiv.org/html/2005.11401 |
| Documents fixed, the rest trained | "keep the document encoder (and index) fixed" | same |
| Knowledge changed by swapping the index | "simply replacing its non-parametric memory" | same |
| Right without the answer retrieved | "11.8% accuracy in such cases for NQ" | same |
| "I don't know" | "This technique can drastically reduce false information." | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations |
| Not a full cure | "they don't eliminate them entirely" | same |
| Small collections | "If your knowledge base is smaller than 200,000 tokens (about 500 pages of material)" | https://www.anthropic.com/engineering/contextual-retrieval (opened through /news/contextual-retrieval) |
| 5, 10, 20 chunks | "found using 20 to be the most performant of these options" | same |
| Model card | "the generated content may not always be factually accurate" ; Apache 2.0 | https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct |

## Tested, and how

- Every starter fails, every solution passes, 13 planted wrong answers are caught. NumPy was imitated by a small stand-in: real NumPy must confirm in CI.
- The JavaScript port of `mark` agrees with Python on 2,905 pairs of reply and question. Both widget files pass the module syntax check.

## Could not confirm

- What a larger model would answer. The lesson says that none was tested.
- No case-study card: the one company page we tried refused automated reading.

## Browser list

1. `<rag-lab>`: all 34 questions, switched-off ways, the exact prompt, 390 px, both themes, keyboard.
2. The flow after each change, with the question "Which part failed?", for each of the five ways.
3. `recordings/rag-answers.json` is served by the site (the widget reads it).
4. Step 4 in Pyodide: it loads six libraries and NumPy.
