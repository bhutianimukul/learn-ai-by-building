# Claims sheet: 3-transformer/assembling-a-gpt

Written 2026-12-26. Source files were downloaded and read as text on that day. The GPT-2 paper was read as a page image (page 4).

## Where the numbers come from

`code/_lib/micro_gpt.py` holds the model, built from attention.py, residual_stack.py and feed_forward.py, unchanged. `code/3-transformer/assembling-a-gpt.py` asserts the lesson's numbers. Every cell was run in terminal Python: starter, solution and two or three wrong answers. `widgets/gpt-logic.js` is the JavaScript copy. It was compared with Python over a whole training run (see the sheet of training-microgpt), which includes the forward pass. The model is untrained on this page.

## Claims

| Claim | Quote | Source |
|---|---|---|
| The forward pass | `x = self.transformer.drop(tok_emb + pos_emb)`, the loop over `h`, `ln_f` | github.com/karpathy/nanoGPT, model.py |
| The block | `x = x + self.attn(self.ln_1(x))`; `x = x + self.mlp(self.ln_2(x))` | same |
| Only the last row when generating | "only forward the lm_head on the very last position"; `self.lm_head(x[:, [-1], :])` | same |
| nanoGPT's sizes | "gpt2 124M … gpt2-xl 1558M" | its README |
| GPT-2's sizes | vocab_size 50257, n_positions 1024, n_embd 768, n_layer 12, n_head 12 | huggingface.co/openai-community/gpt2, config.json |
| Tied tables | `logits = tf.matmul(h_flat, wte, transpose_b=True)` | github.com/openai/gpt-2, src/model.py |
| 117M in the paper | Table 2: 117M, 345M, 762M, 1542M; layers 12, 24, 36, 48; d 768, 1024, 1280, 1600 | GPT-2 paper, page 4 |
| The paper's count was wrong | "Note that our original parameter counts were wrong due to an error (in our previous blog posts and paper)." | github.com/openai/gpt-2, README |
| Start sizes | "We scale the weights of residual layers at initialization by a factor of 1/√N where N is the number of residual layers." | GPT-2 paper, 2.3 |
| microgpt | n_embd 16, n_head 4, n_layer 1, block_size 16; "Everything else is just efficiency."; 4,192 parameters | the gist; the count: karpathy.github.io/2026/02/12/microgpt |

The counts for GPT-2 are computed on the page: 124,439,808, 354,823,168, 774,030,080 and 1,557,611,200.

## Could not confirm

- Nothing from GPT-2's trained weights was loaded.
- No NumPy cell in this lesson.

## Browser list

- `<gpt-frame>` at 390 px and wide, both themes: the table with 4 blocks, 11 letters, a forbidden letter such as x.
- The flow `text-through-a-gpt` with 11 letters and 4 blocks at 390 px: do the middle boxes hold their numbers?
- With an empty text (only the dot).
