# Claims sheet: 1-neural-networks/derivatives-by-nudging

Written 2026-12-26. Pages opened that day.

| Claim | Source and quote |
|---|---|
| What a derivative is for | https://www.deeplearningbook.org/contents/numerical.html, section 4.3: "it tells us how to change x in order to make a small improvement in y" (the HTML splits words; spaces repaired) |
| Nudge both ways | https://cs231n.github.io/neural-networks-3/: "Use the centered formula"; the first formula "has an error on order of O(h)", the second "only has error terms on order of O(h^2)" |
| How close is close enough | Same page: "relative error > 1e-2 usually means the gradient is probably wrong"; "1e-7 and less you should be happy" |
| Check a sample | Same page: "it is only practical to check some of the dimensions of the gradient and assume that the others are correct" |
| PyTorch's gradcheck | https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html: "Check gradients computed via small finite differences against analytical gradients"; `eps=1e-06`; "The default values are designed for input of double precision"; "not necessarily because either is incorrect" |
| micrograd's example and its printed slopes | https://github.com/karpathy/micrograd README: "prints 24.7041", "prints 138.8338, i.e. the numerical value of dg/da", "prints 645.5773, i.e. the numerical value of dg/db". Reproduced by nudging in our script to four decimals |
| Video chapters 8:08, 14:12, 1:22:28 | https://www.youtube.com/watch?v=VMj-3S1tku0, chapter list in the page: "derivative of a simple function with one input" (488 s), "derivative of a function with multiple inputs" (852 s), "fixing a backprop bug when one node is used multiple times" (4948 s). The video was not watched |
| SmolLM2-135M has 134,515,008 weights; float32 has about 6 reliable digits and is PyTorch's default | This site: the `weights` card and the `float32` glossary entry. Not checked again |

Our own arithmetic, asserted in `code/1-neural-networks/derivatives-by-nudging.py`: every slope, the training step, the chain rule, the spam filter, the cross-entropy slopes, the gradient check, 269,030,016 runs. "31 days" assumes a hundredth of a second for one run, and the lesson says so.

## Could not confirm, or not run

- PyTorch and micrograd were not run. The lesson compares with the numbers that the README prints.
- How long backpropagation takes compared with a forward run: not sourced, so the lesson gives no figure.

## Browser list

- `<nudge-bench>`: the curve and the line at `w` = 0 and 9 with a nudge of 1, slider by keyboard, "One step downhill" several times, 390 px.
- Flow `two-ratios` at 390 px: arrow labels beside the arrows, the last two lines of text.
- KaTeX formulas in Go deeper, the fractions in the notation table above all.
