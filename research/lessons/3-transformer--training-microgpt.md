# Claims sheet: 3-transformer/training-microgpt

Written 2026-12-26. Source files were downloaded and read as text on that day.

## Where the numbers come from

- **Long run**: `python code/3-transformer/training-microgpt.py --full`, plain Python, 2,000 steps, 62 seconds on our machine. It ends by asserting that it made exactly the stored model. HISTORY in `code/_lib/micro_gpt_weights.py` is its log.
- **Stored model**: 4,080 numbers, 62 levels per table, one character each. Held-out loss 1.640 before the rounding, 1.642 after.
- **Cells**: run in terminal Python, starter, solution and two to four wrong answers each. Longest: b1-cell 1.3 s, s3-loop 1.0 s, b2-cell 0.9 s.
- **Board**: `widgets/gpt-logic.js`, a copy of `code/_lib/micro_gpt.py`. A run of 1,000 steps was compared: the losses of the first 300 steps agree to 2e-13, the final losses to 13 digits. The numbers under the board (1.64; 0.58 and 4.82 with 40 names; 1.82 with rate 0.001; 1.83 with 0.1) come from Node.js, not from a browser.
- **The floor** (1.580 and 1.569) was computed in two ways: the formula on the page, and a list of all 348,480 names that the program can write.
- The older grades (2.996, 1.972, 1.778) come from the live lessons perplexity and mlp-language-model.

For the next lesson: `trained_gpt()`, `gpt(model, ids)`, `next_letter(model, text)`.

## Claims

| Claim | Quote | Source |
|---|---|---|
| microgpt's loop | one document per step, `num_steps = 1000`, `lr_t = learning_rate * (1 - step / num_steps)` | the gist |
| Its loss and time | "Over 1,000 steps the loss decreases from around 3.3 … down to around 2.37"; "The script takes about 1 minute to run on my macbook" | karpathy.github.io/2026/02/12/microgpt |
| Its data and size | "32,000 names, one per line"; "4,192 parameters" | same |
| Large batches | "production training uses large batches (millions of tokens per step), gradient accumulation, mixed precision (float16/bfloat16)" | same |
| nanoGPT on Shakespeare | "384 feature channels, and it is a 6-layer Transformer"; "On one A100 GPU this training run takes about 3 minutes and the best validation loss is 1.4697" | nanoGPT README |
| GPT-2 again | "at least an 8X A100 40GB node"; "about 4 days … go down to loss of ~2.85" | same |

## Could not confirm

- **The Colab notebook `notebooks/3-transformer/training-microgpt.ipynb` has not been run.** The page and the notebook say so.
- How long the board and the cells take in a browser.
- No NumPy cell in this lesson.

## Browser list

- `<gpt-trainer>`: Train, Stop, Go on, a change of rate while it runs, leaving the page while it runs. The time of 2,000 steps on a phone.
- The flow `one-training-step` before and after a training, at 390 px.
- The times of s3-loop, s4-grade, b1-cell and b2-cell in Pyodide.
- The Colab button.
