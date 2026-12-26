# Claims sheet: 6-post-training/policy-gradients

Pages opened on 2026-12-26 and read as raw page text. The book was read as text extracted from the authors' PDF.

| Claim in the lesson | Quote | Source |
|---|---|---|
| REINFORCE, Williams, 1992, follows the slope of the expected reward | "These algorithms, called REINFORCE algorithms, are shown to make weight adjustments in a direction that lies along the gradient of expected reinforcement" | Abstract, Machine Learning, 229-256, 1992, https://mlanthology.org/mlj/1992/williams1992mlj-simple |
| The return after each move, updates after the game | "REINFORCE uses the complete return from time t, which includes all future rewards up until the end of the episode"; "well defined only for the episodic case with all updates made in retrospect after the episode is completed" | Sutton and Barto, second edition, 2018, section 13.3, http://incompleteideas.net/book/RLbook2020.pdf |
| Condition for a baseline | "The baseline can be any function, even a random variable, as long as it does not vary with a" | Same, section 13.4 |
| Average unchanged, variance changed | "In general, the baseline leaves the expected value of the update unchanged, but it can have a large effect on its variance." | Same, section 13.4 |
| A baseline per state | "for MDPs the baseline should vary with state" | Same, section 13.4 |
| Noise as the price of waiting for the end | "as a Monte Carlo method REINFORCE may be of high variance and thus produce slow learning" | Same, section 13.3 |
| The extra factor gamma to the power t that we leave out | "the former includes a factor of γ^t" | Same, section 13.3 |
| InstructGPT used PPO against its reward model | "We fine-tune the supervised policy to optimize this reward using the PPO algorithm" | Ouyang et al., 2022, https://arxiv.org/html/2203.02155 |
| REINFORCE-style training of language models | "many components of PPO are unnecessary in an RLHF context and that far simpler REINFORCE-style optimization variants outperform both PPO and newly proposed "RL-free" methods such as DPO and RAFT" | Ahmadian et al., abstract, 2024-02-26 (v2), https://arxiv.org/abs/2402.14740 |

The name actor and critic was cut from the lesson: section 13.5 of the book does not count REINFORCE with a baseline as actor-critic.

All other numbers are ours: `code/6-post-training/policy-gradients.py` prints and asserts them. The widget was compared with the Python over 120 settings of 300 users each (largest difference 2e-16).

## Could not confirm

- Williams's paper itself: the free PDF has no readable text and the publisher's page did not answer. Only the abstract was read. The lesson takes nothing else from it.
- Of Ahmadian et al. only the abstract was read.
- "Usually the score of the whole answer, shared by all its tokens", and the averaging over several answers: general knowledge, no page opened for them today.
- Our explanation of the long route (stumbling early) is our reading of the runs. The head-start experiment supports it, it does not prove it.

## Not run

- No NumPy or PyTorch cell. The loss for a language model in "In real models" is a formula, not run code.
- Nothing was run in Pyodide.

## Browser list

- `<policy-nudge>`: three bars, all buttons, three lists. The gold bar is the last style shown. 390 px and both themes.
- Flow `policy-nudge`: the quiet line before the first user, then the reader's last user, the question at step 4, three boxes side by side at 390 px.
- Step 4 and "a small head start": the slowest cells, about 0.5 s and 0.8 s in plain Python on a laptop. Check that they stay under about 5 s in the page.
- The rule in "The idea" is a quote with line breaks. Formulas in Go deeper.
