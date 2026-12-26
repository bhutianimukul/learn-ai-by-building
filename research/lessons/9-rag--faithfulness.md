# Claims sheet: 9-rag/faithfulness

Written 2026-12-26. Every page below was opened on that day.

## Our own numbers

All computed and asserted by `code/9-rag/faithfulness.py`, on replies recorded on 25 December 2026 (`code/_lib/rag_runs.py`). No new recording was made and no model judged anything: the checker is a set of rules in `code/_lib/faithful.py`. The claims were labelled by one reader before any claim was scored; we had read the replies earlier. DEV (35 claims, 20 replies) chose the threshold 0.7: 12 of 13 unsupported caught, 22 of 22 supported passed. HELD (19 claims, 17 replies) had no say in it: 10 of 13 and 5 of 6. HELD was scored several times during writing; nothing was changed after its scores were seen.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Ragas splits with a model | "create one or more statements from each sentence in the given answer" | https://arxiv.org/abs/2309.15217 (2023-09-26, revised 2025-04-28) |
| Ragas verifies with a model: explanation, then Yes or No; score = supported divided by all | F = \|V\| / \|S\| | same |
| 95% agreement with people | Table 1: faithfulness 0.95, pairwise, on WikiEval (50 Wikipedia pages; a standard answer against one generated without the context) | same |
| The same definition in the documentation | "Number of claims in the response supported by the retrieved context / Total number of claims in the response" | https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/ |
| A small classifier as the second step | HHEM-2.1-Open, "free, small, and open-source" | same |
| FActScore: atomic facts, 58% | "ChatGPT only achieves 58%" | https://arxiv.org/abs/2305.14251 (2023-05-23, revised 2023-10-11) |

## Could not confirm, or our own judgement

- How well a current model judges these claims: not measured.
- That a judge may use its own knowledge instead of the passage: general experience, written with "may".
- The three rows of the verifier table and the suggestion to report the mean per reply: our judgement.
- "Label 50 claims" is a starting point, not a computed sample size.

## Browser list

1. `<claim-lab>`: opens on the E41 reply with 2 of 3 claims supported. Choosing a claim shows which words were found. Editing a number gives 0, editing an ordinary word lowers the score.
2. The flow `claim-check` follows the text in the box, also for a refusal (no claims) and for an empty box.
3. 390 px: text box, claim rows and flow without sideways scroll. Long claims wrap.
4. Keyboard only, both themes, reduced motion. Supported and not supported can be told apart without colour.
5. All cells run in Pyodide. `d1-agree` prints five thresholds and the errors on HELD.
6. The prompt in the text block scrolls inside its own box on a phone.
7. Three hand notes and the summary note: the signs ✓, ✗ and ÷ exist in the hand-written font or fall back cleanly.
