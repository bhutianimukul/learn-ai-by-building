# Claims sheet: 6-post-training/rlhf

Pages opened on 2026-12-26 and read as raw page text.

**Made up, and called so on the page:** the writer, the raters, their taste and every comparison. No person compared anything and no language model is involved.

| Claim in the lesson | Quote | Source |
|---|---|---|
| The three steps | "Step 1: Collect demonstration data, and train a supervised policy. Step 2: Collect comparison data, and train a reward model. Step 3: Optimize a policy against the reward model using PPO." | Ouyang et al., 2022, https://arxiv.org/html/2203.02155 |
| Raters | "a team of about 40 contractors on Upwork and through ScaleAI"; "based on their performance on a screening test" | Same, sections 1 and 3.4 |
| Prompts per step | "about 13k training prompts", "33k training prompts", "31k training prompts" | Same, section 3.2 |
| 4 to 9 answers, ranked | "anywhere between K = 4 and K = 9 responses to rank" | Same, section 3.5 |
| Reward model of 6 billion parameters, one number | "output a scalar reward. In this paper we only use 6B RMs" | Same |
| The gap is the log odds, the loss | "the difference in rewards represents the log odds that one response will be preferred to the other by a human labeler", equation 1 | Same |
| Shuffled pairs overfit | "if we simply shuffle the comparisons into one dataset, a single pass over the dataset caused the reward model to overfit" | Same |
| The zero is arbitrary | "since the RM loss is invariant to shifts in reward, we normalize the reward model using a bias so that the labeler demonstrations achieve a mean score of 0" | Same |
| Agreement 72.6%; 72.4% and 69.6% | "training labelers agree with each-other 72.6 ± 1.5% of the time"; "69.6 ± 0.9% on predicting the preferences of labelers in the held-out group, a small decrease from their 72.4 ± 0.4%" | Same, sections 3.4 and 4.1 |
| 85% | "Outputs from our 175B InstructGPT are preferred to 175B GPT-3 outputs 85 ± 3% of the time" | Same, section 1 |
| The penalty and its reason | "we add a per-token KL penalty from the SFT model at each token to mitigate over-optimization of the reward model", equation 2 | Same, section 3.5 |
| Strength of the leash | "Both 0 and 2 for KL reward coefficient result in poor performance. The optimal value is around 0.01 and 0.02." | Same, appendix E.7 |
| Repeating steps 2 and 3 | "Steps 2 and 3 can be iterated continuously"; "In practice, most of our comparison data comes from our supervised policies" | Same, section 3.1 |
| Learning goals from comparisons | "goals defined in terms of (non-expert) human preferences between pairs of trajectory segments" | Christiano et al., abstract, 2017-06-12, https://arxiv.org/abs/1706.03741 (source list and resource only) |
| Too much optimisation | "optimizing its value too much can hinder ground truth performance"; "a fixed "gold-standard" reward model plays the role of humans" | Gao et al., abstract, 2022-10-19, https://arxiv.org/abs/2210.10760 |
| Thumbs as a reward signal | "the update introduced an additional reward signal based on user feedback—thumbs-up and thumbs-down data from ChatGPT"; "these changes weakened the influence of our primary reward signal, which had been holding sycophancy in check" | OpenAI, 2025-05-02, https://openai.com/index/expanding-on-sycophancy/ |

All other numbers are ours: `code/6-post-training/rlhf.py` prints and asserts them. The widget was compared with the Python on 4 sets of 300 comparisons and 12 tuning runs (largest difference 9e-16).

## Choices the reader should know about

- The settings were picked so that over-optimisation is easy to see (chance of a further closing 0.15). The lesson says so and reports the rate over 12 other data sets: 12 of 12, and 8 of 12 with a chance of 0.25.
- In experiment 2, that `--hard` ended above `--soft` is noise. The page says so.
- In the widget the reader's own choices use a step of 0.3, the made-up raters 0.05.

## Could not confirm

- Of Christiano et al. and Gao et al. only the abstracts were read.
- Checked in a second pass, 2026-12-26: `git reset --soft` leaves "your working tree files and the index unchanged", `--hard` overwrites them with the target commit (https://git-scm.com/docs/git-reset). The closed form of the best leashed policy, with Z, is equation 4 and appendix A.1 of Rafailov et al. (https://arxiv.org/html/2305.18290v3). The best value beta × log Z is not quoted there: it follows because average reward − beta × distance equals beta × log Z − beta × the KL divergence from that policy.
- "Answers get longer because raters like length" in the bug table: general knowledge.

## Not run

- No NumPy or PyTorch cell exists. Nothing was run in Pyodide.

## Browser list

- `<rater-desk>`: two answers side by side, stacked at 390 px; after a choice the focus stays on the same side's button; the list of seven pieces; tuning with each leash.
- The Play part must not be ticked when the page loads.
- Flow `one-comparison`: the quiet line before the first choice, the word columns at 390 px, the question at step 3.
- The cell chain s1 to b2 prints the earlier cells' output only if the page does so for other lessons.
- The card `openai-sycophancy-rollback` renders although its `lessons` list does not name this lesson.
