# Claims sheet: 1-neural-networks/baseline-first

Opened on 2026-12-26. TabLLM, Dacrema and the text classification study: the arXiv PDFs, read as extracted text. Grinsztajn: quoted from the sheet of the gradient boosting lesson, checked there the same day. Google's rules: through a fetch tool that returns quoted extracts.

Every number about calls, messages and digits is printed by a cell or by `code/1-neural-networks/baseline-first.py`, which asserts the main ones. The language model's replies are the recording `recordings/classify-held-*.json` (SmolLM2-1.7B-Instruct, `code/_lib/ticket_runs.py`). No model was run for this lesson. All prices in step 4, the exercise and the widget are invented, and the page says so.

| Claim | Quote | Source |
|---|---|---|
| Trees on tables | "tree-based models remain state-of-the-art on medium-sized data (∼10K samples)"; 45 datasets | https://arxiv.org/abs/2207.08815, abstract |
| TabLLM, "Income" row | Table 1, test AUC. TabLLM 0.84 at 0, 4, 16 and 64 shots, 0.87 at 256, 0.92 with all. XGBoost 0.50 at 4, 0.77 at 16, 0.82 at 64, 0.87 at 256, 0.93 with all | https://arxiv.org/abs/2210.10723 (v2) |
| TabLLM, other datasets | same table, nine datasets. XGBoost is ahead at fewer than 256 shots on Bank, Blood, Calhousing, Diabetes, Heart and Jungle. Not on Car and Credit-g | same |
| How it works | "We prompt the large language model with a serialization of the tabular data to a natural-language string" | same, abstract |
| Weak baselines | "we considered 18 algorithms"; "Only 7 of them could be reproduced with reasonable effort"; "6 of them can often be outperformed with comparably simple heuristic methods, e.g., based on nearest-neighbor or graph-based techniques" | https://arxiv.org/abs/1907.06902 (v3), abstract |
| Text | "a large-scale evaluation study for 16 text classification datasets"; "fine-tuning smaller and more efficient language models can still outperform few-shot approaches of larger language models" | https://arxiv.org/abs/2403.17661 (v2), abstract. Tested: Flan-T5, LLaMA 1 and 2, T5, RoBERTa, fastText |
| Google rules | Rule 1: "Don't be afraid to launch a product without machine learning." Rule 4: "Keep the first model simple and get the infrastructure right." | https://developers.google.com/machine-learning/guides/rules-of-ml |

## Could not confirm

- How a current large model would do on the 90 messages: no key, not run. The page says so.
- Whether the network finds the call-time rule with far more data: not run. The page says so.

## Browser list

- Play at 390 px: three task buttons, four sliders, three rows with bars, both themes.
- Flow at 360 px: three boxes on a staircase with a bill under each.
- Times in the browser: step 3 (network, about 0.5 to 1 s in terminal Python) and Experiment 1 (about 1 s there).
