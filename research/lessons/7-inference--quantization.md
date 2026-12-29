# Claims sheet: 7-inference/quantization

Written 2026-12-26. Pages were downloaded and read as text on that day.

## Where the numbers come from

`code/7-inference/quantization.py` asserts the numbers of the lesson. The model is `trained_gpt()` of `code/_lib/micro_gpt_weights.py`: 4,080 weights, stored with 62 levels per table (its file says: loss 1.640 before that, 1.642 after). So it was rounded once before this lesson starts, and the page says so. `code/_lib/round_weights.py` is new. All cells were run in terminal Python: starters fail, solutions pass, 16 likely wrong answers fail. No cell needs NumPy. The JavaScript copy of quantize and restore was compared with the Python on 300 random inputs, and 17,920 flow steps were drawn with a stub: no text wider than its box or the picture.

## Claims

| Claim | Quote | Source |
|---|---|---|
| Speeds, bits and sizes of Llama 3.1 8B | Rows F16 (16.0005 bits, 14.96 GiB, 923.49, 29.17 t/s), Q8_0 (8.5008, 7.95, 865.09, 50.93), Q4_K_M (4.8944, 4.58, 821.81, 71.93), Q2_K (3.1593, 2.95, 784.45, 79.85) | llama.cpp, tools/quantize/README.md |
| Do not quantize twice | "Warning: This can severely reduce quality compared to quantizing from 16bit or 32bit" | same |
| Q4_0 block | struct block_q4_0: `ggml_half d; uint8_t qs[QK4_0 / 2]`, `#define QK4_0 32`. The scale is `max / -8` | llama.cpp, ggml/src/ggml-common.h and ggml-quants.c |
| K types | "Super-blocks with 8 blocks, each block has 32 weights. Weight formula: w = q * block_scale(6-bit) + block_min(6-bit)" | huggingface.co/docs/hub/gguf |
| Perplexity and size, LLaMA 7B | F16 5.9066, 13.0G. Q6_K 5.9110, 5.15G. Q4_K_M 5.9601, 3.80G. Q3_K_M 6.1503, 3.06G. Q2_K 6.7764, 2.67G. On wikitext | github.com/ggml-org/llama.cpp/pull/1684 |
| 13B at Q2_K | 5.8545, 5.13G | same |
| The mix behind M | "uses GGML_TYPE_Q6_K for half of the attention.wv and feed_forward.w2 tensors, else GGML_TYPE_Q4_K"; "all quantization variants use 6-bit quantization for the output.weight tensor" | same |
| r = S(q − Z), zero exact | "r = S(q − Z)"; "the real value r = 0 be exactly representable by a quantized value"; zero-padding of arrays as the reason | arXiv 1712.05877 (read as ar5iv HTML) |
| Integers on common hardware, training designed with it | "integer-only arithmetic, which can be implemented more efficiently than floating point inference on commonly available integer-only hardware. We also co-design a training procedure" | same, abstract |
| Outliers | "highly systematic emergent features in transformer language models that dominate attention and transformer predictive performance"; the outliers go "into a 16-bit matrix multiplication" | arXiv 2208.07339, abstract |
| GPTQ | "reducing the bitwidth down to 3 or 4 bits per weight, with negligible accuracy degradation", "175 billion parameters" | arXiv 2210.17323, abstract |

## Could not confirm

- The machine behind llama.cpp's speed table. The page says that it is not named.
- Whether "13.0G" in the pull request means GB or GiB. The page prints it as it stands there.
- How GPTQ works in detail (weights that are still free make up for the error) and how the importance matrix is used: general knowledge, only the abstract and the README were read.
- "In many programs the arithmetic is done with wider numbers": general knowledge, not from a source on this list.
- Any run of Mistral 7B or Llama. None was made.

## Browser list

- `<round-board>`: sliders with the keyboard, both buttons, the ruler at 8 bits (255 ticks) and at 2, both themes, 390 px.
- The flow `weight-to-code` with −14, 2 bits, one scale for each 4. The question before the first code.
- Cells `s3-model`, `b1-cell`, `b2-cell`, `d2-which`: each scores a few hundred short names. Under 1 second in a terminal. Check that they stay under 3 seconds in the page.
- Link to the planned lesson assembling-a-gpt.
