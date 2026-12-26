# Claims sheet: 1-neural-networks/logarithms-and-exponents

Written 2026-12-26. Every page below was opened on that date and read as plain text extracted from the page. The Deep Learning book's web version splits words with stray spaces; the quotes here have them joined again.

## Where the numbers come from

- `LOGITS`: ten scores of TinyStories 3M, copied on 2026-12-25 for the sampling lesson (`code/_lib/little_logits.py`). The losses 0.361, 1.481 and 5.681 treat those ten as the whole vocabulary, and the lesson says so.
- `STORY`: nine probabilities from the hand-typed stand-in of "Run a tiny model".
- The edges of the number formats were computed with Python's `struct` (formats e, f, d). 16-bit means IEEE float16.
- Everything is asserted in `code/1-neural-networks/logarithms-and-exponents.py`. No model was run.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| Softmax must be stabilised, by subtracting the biggest score | "Subtracting max x_i results in the largest argument to exp being 0, which rules out the possibility of overflow." | Deep Learning, 4.1, https://www.deeplearningbook.org/contents/numerical.html |
| Softmax and then log can still fail | "if we implement log softmax(x) by first running the softmax subroutine then passing the result to the log function, we could erroneously obtain −∞. Instead, we must implement a separate function" | same |
| PyTorch's warning | "While mathematically equivalent to log(softmax(x)), doing these two operations separately is slower and numerically unstable." | https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.log_softmax.html |
| The loss takes raw scores | "The input is expected to contain the unnormalized logits for each class (which do not need to be positive or sum to 1, in general)." | https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html |
| bfloat16 has 8 exponent bits | "torch.bfloat16: 16-bit floating point, sometimes referred to as Brain floating point, S-E-M 1-8-7"; float16 is "S-E-M 1-5-10" | https://docs.pytorch.org/docs/2.16/tensor_attributes.html |
| PyTorch has logsumexp | "Returns the log of summed exponentials of each row of the input tensor in the given dimension dim. The computation is numerically stabilized." | https://docs.pytorch.org/docs/2.16/generated/torch.logsumexp.html |
| SciPy has logsumexp | "Compute the log of the sum of exponentials of input elements." | https://docs.scipy.org/doc/scipy/reference/generated/scipy.special.logsumexp.html |
| What a logprob is | "To simplify, a logprob is log(p)"; "0.0 corresponds to 100% probability" | https://developers.openai.com/cookbook/examples/using_logprobs |
| Perplexity | "Perplexity can be calculated by exponentiating the negative of the average of the logprobs." | same |
| The −9999 placeholder | "The log probability of this token, if it is within the top 20 most likely tokens. Otherwise, the value -9999.0 is used to signify that the token is very unlikely." | OpenAI API reference, create chat completion |
| First loss of a new model | "verify loss @ init. Verify that your loss starts at the correct loss value. E.g. if you initialize your final layer correctly you should measure -log(1/n_classes) on a softmax at initialization." | https://karpathy.github.io/2019/04/25/recipe/ |

## Could not confirm

- **The NumPy cell was not run.** NumPy is not installed on the machine used. The lesson says so above the cell and gives only an expectation. The check in CI will run it.
- That 32-bit "is common for models" and that array libraries "usually" return infinity are general statements without a quote.
- That a double softmax makes training slow: the lesson shows only the floor of the loss it causes (0.551), which is computed.

## Browser list

1. `<log-bench>`: both sliders, all three formats, the two preset buttons, Reset, at 390 px (cards one above the other).
2. The flow `scores-to-loss` for 2, 1, 0, for "Add 100" in 32-bit (three `nan`) and for "Confident and wrong", at both widths.
3. The NumPy cell: note what it prints and compare with "nan, perhaps with a warning".
4. Superscripts such as 10⁻⁶⁰² in the widget and the lesson.
5. Hand notes do not run past their pictures in the real handwriting font.
