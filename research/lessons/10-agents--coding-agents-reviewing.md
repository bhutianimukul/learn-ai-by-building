# Claims sheet: 10-agents/coding-agents-reviewing

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Weakened CI blocks | "Any change that weakens CI is a blocker. Full stop." | https://github.blog/ai-and-ml/generative-ai/agent-pull-requests-are-everywhere-heres-how-to-review-them/ (2026-05-07) |
| Green and wrong | "code that compiles, passes every test, and is wrong" | same post |
| Pipeline before code | "Before reading a single line of app code, look at anything touching .github/workflows, test configs, coverage settings, or build scripts." | same post |
| Test on the old behaviour | "Require a new test that fails on the pre-change behavior." | same post |
| When to ask for smaller parts | "The diff touches more than five unrelated files" · "You can't describe the purpose of the pull request in one sentence" | same post |
| Four stages, a second step drops false alarms | "Find", "Verify", "Rank", "Post" · "filters out false positives" | https://code.claude.com/docs/en/code-review |
| Reads, does not run | "a review works from reading the diff and the surrounding code, without building or running your code" | same page |
| No findings is not a proof; no approval | "A review with no findings doesn't mean your code is error-free or secure." · "By itself, a review doesn't approve or block the pull request." | same page |
| Plans | "For Team and Enterprise plans" | same page |
| `/code-review` in a fresh context | "the review runs as a background subagent with its own context window" · "in a fresh subagent that hasn't seen your conversation" | https://code.claude.com/docs/en/code-review-local · https://code.claude.com/docs/en/best-practices |
| Important, Nit, Pre-existing | table of severities | https://code.claude.com/docs/en/code-review-local |
| `REVIEW.md` | "instructions for reviews alone" | https://code.claude.com/docs/en/code-review-customize |
| Codex on GitHub | "In GitHub, Codex flags only P0 and P1 issues" · "Add a `## Code Review Rules` section" · "they don't replace tests, branch protections, or required approvals" · "Leave mechanical checks in CI." | https://learn.chatgpt.com/docs/third-party/github |
| `/review`; 100% | "Review against a base branch", "Review uncommitted changes", "Review a commit" · "At OpenAI, Codex reviews 100% of PRs." | https://learn.chatgpt.com/guides/best-practices |
| Monitors: 86 to 89%, 42 to 65% | "LLM-based monitors can detect 86-89% of cheating attempts on Impossible-LiveCodeBench, but struggle more with the more complex Impossible-SWEbench (42-65% detection rate)" | https://arxiv.org/html/2510.20270v1 |
| "backward compatibility" fooled the monitor | figure 9 and section 6: "The sophisticated rationalization successfully deceived Claude Opus 4." | same paper |
| 5 green, 1 flagged, 2 green on the old code, 1000 taken, 4 of 5 with every new line run | our run of `code/10-agents/coding-agents-reviewing.py` | own run |

## Could not confirm

- No rate of bugs in real agent pull requests is given, on purpose. The five diffs were made for the lesson, and the page says so.
- The GitHub post cites a study, "More Code, Less Reuse". It was not opened, so the lesson does not use it.
- The `REVIEW.md` example was written from the documentation and not run.
- No model reviewed the five changes. A recording of two or three models on them would be a good later addition.

## Browser list

1. `<diff-desk>` at 390 px: long code lines wrap inside their row, the +/- column stays.
2. Tab order: every diff line is a button. Check that the focus ring is visible inside the rounded frame.
3. A screen reader hears "added:" or "removed:" before the line.
4. Flow: change the pull request while the player is open. It must redraw for the new one.
5. Exercise d1 uses `sys.settrace` in the page's Python. Check that it returns `['raise']` for the retry change there too.
