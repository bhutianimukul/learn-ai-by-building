# Claims sheet: 1-neural-networks/entropy-and-cross-entropy

Written 2026-12-26. Pages opened that day.

| Claim | Source and quote |
|---|---|
| Shannon's measure and its three properties | https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf, section 6, pages 10 and 11 (read as page images): "of how uncertain we are of the outcome?"; "If a choice be broken down into two successive choices, the original H should be the weighted sum of the individual values of H."; Theorem 2: "The only H satisfying the three above assumptions is of the form" H = −K Σ p log p |
| The word "bits" | Same paper, introduction: "binary digits, or more briefly bits, a word suggested by J. W. Tukey" |
| Minimising cross-entropy is minimising KL | https://www.deeplearningbook.org/contents/prob.html, section 3.13: "Minimizing the cross-entropy with respect to Q is equivalent to minimizing the KL divergence, because Q does not participate in the omitted term." (The HTML splits words; spaces repaired.) |
| KL is not negative and not symmetric | Same section: "most notably being non-negative"; "not a true distance measure because it is not symmetric" |
| PyTorch expects logits, mean by default, softmax included | https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html: "The input is expected to contain the unnormalized logits for each class"; "default 'mean'"; "equivalent to applying LogSoftmax on an input, followed by NLLLoss" |
| Perplexity and the GPT-2 Large numbers | https://huggingface.co/docs/transformers/perplexity: "Perplexity is defined as the exponentiated average negative log-likelihood of a sequence"; `stride = 1024` gives `19.44`, `stride = 512` gives `16.44`; "the tokenization procedure has a direct impact on a model's perplexity" |
| nanoGPT's loss line and GPT-2's vocabulary | https://github.com/karpathy/nanoGPT/blob/master/model.py, line 187: `loss = F.cross_entropy(logits.view(-1, logits.size(-1)), targets.view(-1), ignore_index=-1)`; line 111: "GPT-2 vocab_size of 50257" |
| 0.22 and 8.3 bits for two prompts | This site, `lessons/0-start/sampling.md`, "How spread out: entropy". Not measured again |

Our own arithmetic, asserted in `code/1-neural-networks/entropy-and-cross-entropy.py`: every number for the four-word world, the count model, bold and careful, the losses from scores, the code lengths, log(50257), log(19.44), log(16.44), 1.443.

## Could not confirm, or not run

- No neural network was run for this lesson. The `<model-play>` box is quoted only through the sampling lesson.
- The claim that a first loss far above log(vocabulary) points to the setup follows from the arithmetic. No training run was made to show it.
- The wording of Python's error for `log(0)` differs between versions, so the lesson does not quote it.

## Browser list

- `<surprise-table>`: sliders by keyboard, rows at 390 px, a slider at 0, all sliders at 0.
- Flow `average-surprise` at 390 px: the header row (five columns), the last step with three boxes, the infinite case.
- KaTeX formulas in Go deeper; `<model-play>` loads.
