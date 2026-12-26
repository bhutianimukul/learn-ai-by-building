# Claims sheet: 5-training/lora

Written 2026-12-26. Every page below was opened on that date and read as plain text. The LoRA paper was read in its ar5iv copy.

## Where the numbers come from

The layer, the tasks and the training are in `code/_lib/adapter_lab.py`. Every number of the lesson is asserted in `code/5-training/lora.py`. The tasks are invented, and the number of independent changes is our choice; the page says so. No large model, no PEFT and no PyTorch was run. No cell uses NumPy. The JavaScript copy in `widgets/lora.js` was compared with the Python on 320 rows (loss and two weights, 20 settings, every tenth step): no difference above 0.000000001.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| The bet | "We hypothesize that the change in weights during model adaptation also has a low "intrinsic rank"" | Hu et al., https://arxiv.org/abs/2106.09685, 1 |
| The start | "We use a random Gaussian initialization for A and zero for B, so ΔW=BA is zero at the beginning of training." | same, 4.1 |
| The scale | "We then scale ΔWx by α/r"; "we simply set α to the first r we try and do not tune it"; "When optimizing with Adam, tuning α is roughly the same as tuning the learning rate" | same |
| GPT-3 checkpoint | "With r=4 and only the query and value projection matrices being adapted, the checkpoint size is reduced by roughly 10,000× (from 350GB to 35MB)" | same, 4.2 |
| Training memory | "On GPT-3 175B, we reduce the VRAM consumption during training from 1.2TB to 350GB." | same |
| 100 models | "350GB + 35MB * 100 ≈ 354GB as opposed to 100 * 350GB ≈ 35TB" | same, footnote |
| The price of merging | "it is not straightforward to batch inputs to different tasks with different A and B in a single forward pass, if one chooses to absorb A and B into W" | same |
| Rank 1 was enough on two test sets | "To our surprise, a rank as small as one suffices for adapting both Wq and Wv on these datasets while training Wq alone needs a larger r." | same, table 6 |
| All layers | "Attention-only LoRA underperforms even when we match the number of trainable parameters" | https://thinkingmachines.ai/blog/lora/, Sep 29, 2025 |
| Large data sets | "For datasets that exceed LoRA capacity, LoRA underperforms FullFT." | same |
| Typical data sets | "We found this regime covers most post-training scenarios" (where LoRA performs similarly) | same |
| No clear floor on large data | "Rather than the loss reaching a distinct floor that it can’t go below, LoRA results in worse training efficiency" | same |
| Ten times the rate | "the optimal LR for LoRA is consistently 10x the one used for FullFT in the same application" | same |
| PEFT defaults | signature: "r: int = 8", "lora_alpha: int = 8"; "Kaiming-uniform for weight A and zeros for weight B" | https://huggingface.co/docs/peft/package_reference/lora |
| Another scale | "rsLoRA uses lora_alpha/math.sqrt(r)" | same |
| Merging in PEFT | "merge_and_unload() is not an in-place operation"; "you should use the merge_adapter() function instead" | same |

Agreement with neighbours: 12,288 of 589,824 (2.1%) is the number of `matrices`; the start with B at zero is as in `weight-initialisation`.

## Could not confirm

- The PEFT documentation page is the current one, without a version number in its address, so its defaults can change.
- The bug table for real libraries is described, not run.

## Browser list

1. `<lora-bench>` at 390 px and wide: the two upper grids side by side, the thin matrices below, rank 8, the slider by keyboard, both themes (plus and minus must differ in both).
2. The flow `lora-one-input` at rank 1 and 8, step 0 and 150, both widths; the question at stop 5.
3. Time of Experiment 1 in Pyodide (1,800 training steps, about 0.5 s in terminal Python).
4. Hand notes and the summary note stay inside their pictures.
