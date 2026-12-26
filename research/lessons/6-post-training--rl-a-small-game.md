# Claims sheet: 6-post-training/rl-a-small-game

Every page below was opened on 2026-12-26 and read as raw page text (the book as text extracted from the authors' PDF).

| Claim in the lesson | Quote | Source |
|---|---|---|
| Q-learning, Watkins 1989, and the update | "One of the early breakthroughs in reinforcement learning was the development of an off-policy TD control algorithm known as Q-learning (Watkins, 1989)", equation 6.8 | Sutton and Barto, second edition, 2018, section 6.5, http://incompleteideas.net/book/RLbook2020.pdf |
| What convergence needs | "all that is required for correct convergence is that all pairs continue to be updated" | Same, section 6.5 |
| Discounting | "a reward received k time steps in the future is worth only γ^(k−1) times what it would be worth if it were received immediately"; with gamma 0 "the agent is 'myopic'" | Same, section 3.3 |
| Sarsa against Q-learning near a danger | Example 6.6, cliff walking, "highlighting the difference between on-policy (Sarsa) and off-policy (Q-learning) methods" | Same, section 6.5. Our map and numbers are our own. |
| Maximisation bias | "The maximum of the true values is zero, but the maximum of the estimates is positive, a positive bias. We call this maximization bias." | Same, section 6.7 |
| Gymnasium's two methods and two endings | "Run one timestep of the environment's dynamics using the agent actions."; terminated: "Whether the agent reaches the terminal state"; truncated: "Typically, this is a timelimit" | https://gymnasium.farama.org/api/env/, undated page |
| Boat race card | "the reinforcement learning agent could gain a high score without having to finish the course"; "Our agent achieves a score on average 20 percent higher than that achieved by human players." | https://openai.com/index/faulty-reward-functions/, 2016-12-21 |
| PPO is on-policy | "PPO is an on-policy algorithm." | OpenAI, Spinning Up, https://spinningup.openai.com/en/latest/algorithms/ppo.html |
| GRPO samples online (the paper does not use the word "on-policy", so the lesson does not either for GRPO) | "RFT and DPO follow the offline style, while Online RFT and GRPO follow the online style."; "Online sampling denotes that the training data is from the exploration results of the real-time training policy model" | Shao and others, DeepSeekMath, https://arxiv.org/html/2402.03300 |

All other numbers are ours: `code/6-post-training/rl-a-small-game.py` prints and asserts them.

## Could not confirm

- "Gymnasium is a widely used library": our wording. We did not look for usage figures.
- The horizon rule 1 ÷ (1 − gamma) is arithmetic (the sum of the discount weights), not a quotation.

## Browser list

- `<grid-game>`: the four move buttons and the arrow keys while one of them has focus, both learner buttons, "Show its route" (dashed gold line), gamma list, "Start again". Map and numbers readable at 390 px.
- Flow `route-again`: the quiet line before any win, then the reader's own route, the question at walk 2, five boxes inside the picture at 390 px, and gamma 0.
- Formula in Go deeper, hand note, summary note at 390 px.
- Step 4 in Pyodide: it takes 0.8 s in plain Python on this Mac, the slowest cell of the lesson.
