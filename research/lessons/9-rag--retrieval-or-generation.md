# Claims sheet: 9-rag/retrieval-or-generation

Written 2026-12-26. Every page below was opened on that day.

## Our own numbers

All computed and asserted by `code/9-rag/retrieval-or-generation.py`, over 34 cases (30 labelled questions, 4 without an answer), with recorded embeddings and the replies recorded on 25 December 2026 (`code/_lib/rag_runs.py`). No new recording was made. k = 3, depth = 5: 15 right, 16 generation errors, 1 ranking miss, 2 retrieval misses. By our own reading the API key reply (q08) is false although its mark says right, so 14 and 17. The 16 long-document replies: by document 12 generation errors and 4 right; by text 9, 3 not in the prompt, 3 lucky, 1 right.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Seven failure points, three case studies, January 2024 | FP2 "did not rank highly enough to be returned to the user"; FP3 "did not make it into the context for generating an answer"; FP4 "the large language model failed to extract out the correct answer" | https://arxiv.org/abs/2401.05856 (submitted 2024-01-11) |
| Larger models answer wrongly when the context is not sufficient | "often output incorrect answers instead of abstaining when the context is not" | https://arxiv.org/abs/2411.06037 (2024-11-09, revised 2025-04-23, ICLR 2025) |
| Smaller models | "hallucinate or abstain often, even with sufficient context" | same |
| Right answers without sufficient context | "SOTA LLMs output correct responses 35–62% of the time with insufficient context" | same |
| Rater of sufficient context: 93% accuracy | reported by the authors, on their own labelled set | same |
| Retrieval first, then generation | "debug retrieval first using IR metrics, then tackle generation quality using properly validated LLM judges." | https://hamel.dev/blog/posts/evals-faq/ |

## Could not confirm, or our own judgement

- The mapping of the seven failure points to our labels is ours. The paper does not use the words ranking miss, retrieval miss and generation error in our sense.
- "Many teams log which document was found": experience, no source.
- Repairs in the tables are advice. None of them was measured in this lesson.
- No replies are recorded for the swap test, for another k or for a stronger model. The lesson says so.

## Browser list

1. `<triage-lab>`: loads the data, opens on the Friday question (q20). Choosing a label compares it with the script. The depth slider turns the retrieval miss into a ranking miss at 8.
2. The flow `triage-gates` follows the chosen case, and does not reset when the slider has not moved.
3. 390 px: strip of 25 places, buttons and slider, no sideways scroll. Flow boxes and long questions stay inside.
4. Keyboard only, both themes, reduced motion.
5. All cells run in Pyodide with `handbook_vectors`; note the time of the first one.
6. Glossary links with `\|` inside the table of labels render as links.
7. Three hand notes and the summary note: no text touches a line in the hand-written font.
