# Claims sheet: 5-training/distillation

Written 2026-12-26. Every page below was opened on that date and read as plain text. The Hinton, DistilBERT and DeepSeek-R1 papers were read in their ar5iv copies.

## Where the numbers come from

The pumps are invented; the page says so. Nets, training and the stored teacher are in `code/_lib/teacher_student.py`. `code/5-training/distillation.py` trains the teacher again, compares it with the stored numbers, and asserts every number of the lesson. No language model was run. No cell uses NumPy. The JavaScript copy in `widgets/distillation.js` was compared with the Python on 108 settings (1,188 numbers): largest difference 0.0000000000001.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| The T² | "Since the magnitudes of the gradients produced by the soft targets scale as 1/T² it is important to multiply them by T² when using both hard and soft targets." | Hinton et al., https://arxiv.org/abs/1503.02531, 2 |
| Lower weight on labels | "the best results were generally obtained by using a condiderably lower weight on the second objective function" (the labels) | same |
| Digits | "This net achieved 67 test errors whereas a smaller net… and no regularization achieved 146 errors… at a temperature of 20, it achieved 74 test errors" | same, 3 |
| Small nets and T | "30 units per layer, temperatures in the range 2.5 to 4 worked significantly better than higher or lower temperatures" | same, 3 |
| The missing 3 | "only makes 206 test errors of which 133 are on the 1010 threes"; "with the right bias, the distilled model gets 98.6% of the test 3s correct" | same, 3 |
| Speech | "Baseline 58.9% … 10xEnsemble 61.1% … Distilled Single model 60.8%" | same, table 1 |
| High temperature | "in the high temperature limit, distillation is equivalent to minimizing 1/2(zi − vi)², provided the logits are zero-meaned" | same, 2.1 |
| DistilBERT | "reduce the size of a BERT model by 40%, while retaining 97% of its language understanding capabilities and being 60% faster" | https://arxiv.org/abs/1910.01108 |
| T = 1 in use | "The same temperature T is applied to the student and the teacher at training time, while at inference, T is set to 1" | same |
| Two kinds for text | "standard knowledge distillation applied to word-level prediction… two novel sequence-level versions"; "runs 10 times faster than its state-of-the-art teacher with little loss in performance" | https://arxiv.org/abs/1606.07947 (abstract) |
| Imperfect copies | "there often remains a surprisingly large discrepancy between the predictive distributions of the teacher and the student, even in cases when the student has the capacity to perfectly match the teacher" | https://arxiv.org/abs/2106.05945 (abstract) |
| DeepSeek | "we directly fine-tuned open-source models like Qwen… and Llama… using the 800k samples curated with DeepSeek-R1"; base models from Qwen2.5-Math-1.5B to Llama-3.3-70B-Instruct; "we apply only SFT" | https://arxiv.org/abs/2501.12948, 2.4 |
| OpenAI terms | "Use Output to develop models that compete with OpenAI." (in the list of what you may not do), effective January 1, 2026 | https://openai.com/policies/row-terms-of-use/ |
| Anthropic terms | "to build a competing product or service, including to train competing AI models", effective Jun 17, 2025 | https://www.anthropic.com/legal/commercial-terms, D.4 |

## Could not confirm

- The OpenAI page is the consumer Terms of Use for users outside Europe. The business agreement was not opened.
- The full text of Kim and Rush and of Stanton et al. was not read, only the abstracts.
- That whole-text distillation is "common" for language models is our judgement, with DeepSeek-R1 as the one named case.

## Browser list

1. `<pump-school>` at 390 px and wide: three maps side by side, the marks (circle, square, triangle), colours in both themes, the button by keyboard.
2. The flow `distil-one-reading` at T 1 and 20, both widths; the row names beside the boxes at 390 px ("student, trained").
3. Time of Step 3 (0.35 s in terminal Python), Experiment 1 (0.8 s) and Harder 1 (0.7 s) in Pyodide. Target under 3 seconds.
4. The one KaTeX formula in "Very high temperature".
5. Hand notes and summary note stay inside their pictures.
