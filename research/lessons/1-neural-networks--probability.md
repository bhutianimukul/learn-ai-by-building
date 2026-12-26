# Claims sheet: 1-neural-networks/probability

Written 2026-12-26. Every page below was opened on that date and read as plain text extracted from the page. The Deep Learning book's web version splits words with stray spaces; the quotes here have them joined again.

## Where the numbers come from

The twenty phrases, the five rating probabilities and the filter's rates (1%, 90%, 5%) were typed for the lesson. The lesson says so. Every number is asserted in `code/1-neural-networks/probability.py`. No model was run. "About 67%" for ` girl` is taken from the note in `code/_lib/little_logits.py`, recorded on 2026-12-25 for the sampling lesson.

## Claims and sources

| Claim in the lesson | Quote | Source |
|---|---|---|
| A distribution adds up to 1 | "We refer to this property as being normalized." | Deep Learning, 3.3.1, https://www.deeplearningbook.org/contents/prob.html |
| A condition must be possible | "The conditional probability is only defined when P(x = x) > 0. We cannot compute the conditional probability conditioned on an event that never happens." | same, 3.5 |
| "Given" is not "because of", with the German example | "The conditional probability that a person is from Germany given that they speak German is quite high, but if a randomly selected person is taught to speak German, their country of origin does not change." | same, 3.5 |
| Chain rule, or product rule | "This observation is known as the chain rule, or product rule, of probability." | same, 3.6 |
| Expected value is an average | "is the average, or mean value, that f takes on when x is drawn from P" | same, 3.8 |
| `random.choices` takes relative weights | "If a weights sequence is specified, selections are made according to the relative weights." | https://docs.python.org/3/library/random.html |
| nanoGPT makes a distribution and draws one | `probs = F.softmax(logits, dim=-1)` and `idx_next = torch.multinomial(probs, num_samples=1)` | https://github.com/karpathy/nanoGPT/blob/master/model.py |
| G-Eval's score is an expected value | "we propose using the probabilities of output tokens from LLMs to normalize the scores and take their weighted summation as the final results"; "This method obtains more fine-grained, continuous scores" | https://arxiv.org/abs/2303.16634 (text read in the ar5iv copy). Submitted 2023-03-29 |

## Could not confirm

- What TinyStories 3M gives after "Once upon a time, there was a big". Not run. The lesson says it is not recorded.
- "Tens of thousands of tokens and thousands back" is a general description. The one exact size on this site is 50,257 for TinyStories.

## Browser list

1. `<prob-table>`: change counts, all four questions, an empty question (set the row of `the` to 0), the r slider with the keyboard, Draw 1,000, at 390 px.
2. The flow `count-to-draw` for each question, at both widths, with both questions answered.
3. `P(cat \| the)` inside the notation table: the escaped bar must show as one bar, inside code.
4. The model box loads, and changing the prompt works.
5. Hand notes do not run past their pictures in the real handwriting font.
