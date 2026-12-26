# Claims sheet: 6-post-training/rl-rewards-and-policies

Every page below was opened on 2026-12-26 and read as raw page text (the book as text extracted from the authors' PDF).

| Claim in the lesson | Quote | Source |
|---|---|---|
| Reward feedback differs from labels | "Purely evaluative feedback indicates how good the action taken was, but not whether it was the best or the worst action possible." | Sutton and Barto, second edition, 2018, chapter 2 opening, http://incompleteideas.net/book/RLbook2020.pdf |
| The word policy | "A policy defines the learning agent's way of behaving at a given time." | Same, section 1.3 |
| Bandit, the name | "so named by analogy to a slot machine, or 'one-armed bandit'" | Same, section 2.1 |
| Value of an action | "each of the k actions has an expected or mean reward given that that action is selected; let us call this the value of that action" | Same, section 2.1 |
| Running average, and new = old + step (target − old) | Equations 2.3 and 2.4 | Same, section 2.4 |
| Fixed step for changing problems | "this is actually desirable in a nonstationary environment" | Same, section 2.5 |
| UCB formula | Equation 2.10: estimate + c √(ln t ÷ N) | Same, section 2.7 |
| InstructGPT's reward | "We then collect a dataset of rankings of model outputs, which we use to further fine-tune this supervised model using reinforcement learning from human feedback." | https://arxiv.org/abs/2203.02155, abstract |
| DeepSeek-R1's reward | "the reasoning abilities of LLMs can be incentivized through pure reinforcement learning (RL)"; "superior performance on verifiable tasks such as mathematics, coding competitions, and STEM fields" | https://arxiv.org/abs/2501.12948, abstract, version 2 |
| Stitch Fix card | "Multi-armed bandits have become a popular alternative to traditional A/B testing for online experimentation at Stitch Fix."; "For multi-armed bandits, it can be much harder to estimate confidence intervals and control error rates."; "Data Scientists use an LTV model, which takes into account shorter-term features such as order value and fix feedback"; "a number of Data Scientists at Stitch Fix have instead preferred to use Thompson Sampling" | https://multithreaded.stitchfix.com/blog/2020/08/05/bandits/, 2020-08-05 |

All other numbers are ours: `code/6-post-training/rl-rewards-and-policies.py` prints and asserts them. The users and the follow-up rates are invented for the simulation, and the page says so.

## Could not confirm

- Nothing in the lesson claims how any current closed model is trained. We did not look for it.
- Netflix's post on artwork personalisation answered HTTP 403, so it is not used.
- Exploration by sampling in language models is stated as a mapping between the two settings, not as a quotation.

## Browser list

- `<bandit-desk>`: the three buttons, both rule buttons, the epsilon list, "Start again", "Show the hidden rates" (gold mark appears), 100 assistants (dots pile up, labels inside the picture at 390 px).
- Flow `bandit-steps` follows the desk's table and asks its question at user 2.
- Three hand notes and the summary note at 390 px.
- Step 4 and experiment 1 in Pyodide: time each. On this Mac they take 0.4 s and 0.2 s in plain Python.
