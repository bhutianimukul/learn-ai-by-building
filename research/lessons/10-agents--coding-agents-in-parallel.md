# Claims sheet: 10-agents/coding-agents-in-parallel

Checked 2026-12-26. The quotes were found in the pages' text on that day.

## Our data

- `code/_lib/split_shop.py`: the shop, the five tasks, their results and the four logs were written for the lesson. No coding agent ran. The clash between euros and shipping was built in on purpose. The page says so.
- `code/10-agents/coding-agents-in-parallel.py` asserts the page's numbers: the rounds, 1 red test after a clean merge, the receipt "Total: 50.0 cents" with all tests green, the flags, 480 / 250 / 180 / 150 / 150 minutes and 600 / 320 / 270 / 270 / 270.
- The same script repeats the merges with real `git worktree` and `git merge` in a temporary folder (git 2.50.1): euros + shipping merges without a conflict and turns `test_shipping` red; thanks conflicts in the same two files; an ignored `.env` is not in a new worktree; a branch that is open in one worktree is refused in a second.
- `widgets/coding-agents-in-parallel.js` was compared with the Python on every order of every subset of the five tasks, in both places: 652 inputs, no difference.
- 30 minutes of work and 10 of review are our assumption, and the page says so.

## Outside claims: products

| Claim | Quote | Source |
|---|---|---|
| Isolation | "They isolate file edits." | code.claude.com/docs/en/worktrees, opened 2026-12-26 |
| Fresh checkout | "A worktree is a fresh checkout, so initialize your development environment there"; `.worktreeinclude` copies ignored files | same page |
| Shared | "it shares the following with the main checkout: The repository's `.git` directory" | same page |
| Lost files | "Your gitignored files, such as `.env`, don't count, so you can lose them at exit." | same page |
| /batch | "split one large change into 5 to 30 worktree-isolated subagents" | code.claude.com/docs/en/agents |
| Teams, no worktrees | "Agent teams don't isolate teammates in worktrees, so partition the work" | same page |
| Overwrites | "Two teammates editing the same file leads to overwrites." | code.claude.com/docs/en/agent-teams |
| Size | "Start with 3-5 teammates for most workflows."; "Three focused teammates often outperform five scattered ones." | same page |
| Not for chains | "For sequential tasks, same-file edits, or work with many dependencies, a single session or subagents are more effective." | same page |
| Lagging status | "teammates sometimes fail to mark tasks as completed, which blocks dependent tasks" | same page |
| Cost | "Agent teams use approximately 7x more tokens than standard sessions when teammates run in plan mode" | code.claude.com/docs/en/costs |
| Codex | "Worktrees let Codex run multiple independent chats in the same project without interfering with each other." | learn.chatgpt.com/docs/environments/git-worktrees |

## Outside claims: METR (each study was read on metr.org)

| Study | What it measured | Result |
|---|---|---|
| 2025-07-10, blog/2025-07-10-early-2025-ai-experienced-os-dev-study | Randomised. 16 experienced open-source developers, 246 real issues in their own projects, AI allowed or not. Tools of early 2025 | "they take 19% longer than without". Expected 24% faster, believed 20% faster afterwards. Banner today: "These results are out of date." |
| 2026-02-24, blog/2026-02-24-uplift-update | Same design from August 2025. 57 developers (10 returning, 47 new), 800+ tasks | Returning: "speedup of -18% with a confidence interval between -38% and +9%". New: "-4%, with a confidence interval between -15% and +9%". "an unreliable signal". Time is unreliable "for the fraction of developers who use multiple AI agents concurrently" |
| 2026-02-17, notes/2026-02-17-exploratory-transcript-analysis-for-estimating-time-savings-from-coding-agents | A model judged 5,305 Claude Code transcripts of 7 METR staff, January 2026. Not randomised. Judge checked on 34 labels | "between ~1.5x and ~13x", "a soft upper bound". Top person "averages at least 2.32 main agents", the others 1.05 to 1.52 |
| 2026-03-10, notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main | 4 maintainers of 3 projects, 296 AI pull requests | "roughly half of test-passing SWE-bench Verified PRs written by mid-2024 to mid/late-2025 agents would not be merged". The agents could not iterate on feedback |

Newer METR work, read and left out of the page: the survey of 2026-05-11 (349 technical workers, self-reported, median speed change 3x, METR is sceptical of the size) and the pilot of 2026-11-30 (17 developers, one model against another, not AI against none; 1.8x with 95% CI 0.98 to 3.7, not significant). METR's notes have had less review than its research posts, by its own words.

## Could not confirm

- That no METR study compares one agent with several by random assignment. Only the titles in METR's lists and the studies above were checked. The page says "we found no".
- How often real agents cause semantic conflicts or show the patterns of the watch list. No number on the page.
- Claude Code and Codex were not run. Their behaviour is from their documentation.
- The row "Silent wait" and "a longer wait rarely helps" are our advice, not a measured result. The same holds for the merge queue sentence in the interview part, which is general knowledge.

## Browser list

1. `<split-desk>`: task and place buttons by keyboard, `aria-pressed` follows. The order is the order of pressing. With no task chosen there is a sentence and the first receipt.
2. At 390 px the outcome goes under the description, and the receipt wraps.
3. Flow `one-by-one` with worktrees and with one folder, with one task and with five. On phones the task rows stand above the box of main.
4. The flow's question comes before the step that shows the answer.
5. Three hand notes and the summary note: no clipped line.
6. The two wide tables in "Go deeper" on a phone.
