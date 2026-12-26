# Claims sheet: 11-evals/arenas-and-elo

Written 2026-12-26. Pages were fetched and their text searched on that date, unless a line says otherwise.

Ours, and labelled so on the page: all 24 votes, the six simulated models, their strengths and lengths, the taste of 60 points per doubling, `best_of` (a normal approximation of the win rate). Every printed number is asserted in `code/11-evals/arenas-and-elo.py`.

| Claim | Quote or evidence | Source |
|---|---|---|
| Top five scores, 436 models, 9,587,327 votes, page date 24 Dec 2026, leader's range 1 to 1 | Read twice through a fetch tool that returns a model-written extract. Direct download gave HTTP 403. Same values both times | https://arena.ai/leaderboard/text |
| Rank spread rule | "best rank a model M can have is 1 + #{models whose lower CI endpoint is greater than model M's upper CI endpoint}"; worst: "1 + #{models whose upper CI endpoint is greater than model M's lower CI endpoint}" | https://arena.ai/blog/ranking-method (2025-11-14, updated 2026-02-28) |
| Old display favoured uncertain models | "This methodology naturally assigned high ranks to models whose scores have high uncertainty" | same |
| Listed after 1,000 votes | "at least 1,000; typically more" | https://arena.ai/blog/policy (updated 2026-09-01) |
| Several variants allowed | "Model providers are allowed to test multiple variants of their models before making them public, subject to our system's constraints." | same |
| Preliminary scores | "we mark its score as preliminary until enough fresh votes have been collected after the model's public release" | same |
| Elo to Bradley-Terry, December 2023 | "the assumption that player's performance does not change (i.e., game order does not matter)" | https://www.lmsys.org/blog/2023-12-07-leaderboard |
| Scale 400, base 10, start 1000 | defaults in the class: `scale: float = 400.0`, `base: float = 10.0`, `init_rating: float = 1000.0` | arena_rank/models/bradley_terry.py, main branch |
| Style control, 29 Aug 2024 | "length was the dominant style factor. All other markdown effects are second order"; "indeed, the ranking changed" | https://arena.ai/blog/style-control |
| Voters | "primarily consist of LLM hobbyists and researchers" | https://arxiv.org/abs/2403.04132, section 8 |
| Agreement with experts | "72% to 83%"; between two experts "79.4% and 89.8%" | same, section on vote quality |
| Two identical copies | "1052 (±21/22) and 1069 (±19/23). As a result, 4 models are positioned between our two identical checkpoints", March 2025 | https://arxiv.org/abs/2504.20879 |
| 27 variants | "we identify 27 private LLM variants tested by Meta in the lead-up to the Llama-4 release" | same, abstract |
| Two votes change the leader | "dropping just two (0.003% of) evaluations is enough to change the top-ranked model on Chatbot Arena" | https://arxiv.org/abs/2508.11847 |

The authors of "The Leaderboard Illusion" include people from a lab that submits models to the arena. They say so in the paper. The lesson does not repeat their estimate of data shares.

## Could not confirm

- The ranges, rank spreads and vote counts of the models at ranks 2 to 5. The page says so.
- Whether the overall board of 24 December uses style control by default. Not claimed.
- How many variants Arena's "system's constraints" allow today. Not claimed.

## Checks made

- `tools/check_lessons.py` on the lesson: every solution passes, every starter fails.
- Widget port against the Python on 300 vote lists (Elo at three K values, and the fit; 8 had no finite fit): no mismatch.
- Flow drawn at both widths with a recording stub, for three orders and for a single vote: no box outside the frame.

## Browser list

- `<vote-ring>` at 390 px: the scale moves under each row, no sideways scroll. Both themes.
- Cast, undo, reset, order, K by keyboard. Undo eleven votes: the hollow circles vanish and the sentence explains why.
- Flow `one-vote`: after a new vote the player follows it. The first question has three choices.
- Hand notes: the ratings table and the margin note at phone width.
