# Progress

A fresh session continues from **Next step**. Read `PROMPT.md` (local only, not committed), `AUTHORING.md`, `PLAN.md` and `DECISIONS.md` first.

## Next step

1. Collect the results of the seven background agents started on 2026-12-25 (four research files in `research/`, three shell builds). If a session restarted and they are gone, check which output files exist and re-run only what is missing.
2. Integrate the shell in the browser (`python3 -m http.server 8800`, T3 preview browser), fix what is broken, commit.
3. Step 1 wrap-up, remaining: verify plan sources by opening each (`research/plan-sources.md`, Sonnet agent); fill `content/curriculum.json` and `content/coverage.json` from `PLAN.md` and `PLAN-REVIEW.md` (after the core-shell agent has finished, it owns those files until then).
4. Step 3: finish the tokenization lesson `2-language-models/tokenization-bpe` (lesson, widget, script, summary note), walk through it in the browser as a beginner, fix.
5. Step 4: create the public repository under the personal GitHub account, enable Pages, verify the live link.
6. Step 5: build modules in order 0, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6, 7, 14, 15, 16. One lesson at a time through the six-step loop in `PROMPT.md`.

## How the work is organised

- Research and the hardest writing: strongest model. Code: Opus. Verification passes: Sonnet. Mechanical checks: Haiku.
- Per lesson: research claims → write → In the wild sources → run every cell in the browser → beginner re-read → separate claim and link check → commit → tick `PLAN.md` → update this file.

## Done

- 2026-12-25: `PROMPT.md` saved and git-ignored. Repository initialised with the GitHub noreply identity. `caffeinate -ims` running.
- 2026-12-25: `AUTHORING.md` (site contract), `DECISIONS.md`, `PLAN.md` first draft (17 modules, about 290 lessons).
- 2026-12-25: Course-outline gap check done (`research/course-outlines.md`). Plan reviewed as beginner, AI engineer and hiring manager (`PLAN-REVIEW.md`); plan now has 374 lessons.
- 2026-12-25: Progress tracker page (`#/progress`) requested by the owner mid-build; passed to the core-shell agent.
- 2026-12-25: One-time resume tasks scheduled on this thread for 08:32 and 13:32 IST (usage-limit refills). From 08:30 IST run at most 3 subagents at a time until the other session says its reset is done. Never press a usage reset button.
- 2026-12-25: `research/in-the-wild.md` holds 61 company cards (7 re-verified starters, 54 new), with pairs that chose differently in Part C and a topic map in Part D. **Rule for using one:** most were read through a fetch tool that returns a model-written extract, so open the source in the browser and re-check every quoted number before the card goes into `content/wild.json`. Thin spots: summarisation, cheap/strong routing with a measured result, an abandoned fine-tune, a customer-side outage story. Meesho, CRED and Freshworks have no usable primary source yet.
- 2026-12-25: `research/state-of-ai-2026-12.md` is the dated source for Right now boxes (MCP 2026-07-28 details with real JSON, current models and prices, coding agents, frameworks, inference, architectures, post-training, benchmarks, OWASP, regulation). **Rule:** long pricing tables came through a summarising fetch tool, so re-read the live page before publishing an exact number. Its own list of unverified items is at the end of the file.
- 2026-12-25: `research/tech-and-viewinter.md` holds pinned library versions (all URLs checked) and the review of the reference site.
- 2026-12-25: GitHub CLI is signed in to the personal account and it is the active account.

## Verified

- Nothing on the site yet.

## Could not do, or blocked

- Listing the account's existing repositories was denied by the permission check. Not worked around. `gh repo create` refuses an existing name by itself, so nothing existing can be changed.

## Still missing

- Everything in Next step.
