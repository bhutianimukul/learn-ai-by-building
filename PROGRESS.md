# Progress

A fresh session continues from **Next step**. Read `PROMPT.md` (local only, not committed), `AUTHORING.md`, `PLAN.md` and `DECISIONS.md` first.

## Next step

**Live site:** https://bhutianimukul.github.io/learn-ai-by-building/ · **Repository:** https://github.com/bhutianimukul/learn-ai-by-building (public, personal account, Pages from `main` root).

1. Finish Step 3 for `2-language-models/tokenization-bpe`: apply the beginner walk-through fixes (agent running; it also fixes the `train` stop condition that CI caught), apply `research/lesson-tokenization-check.md` (claim and link check), run the learner exam `exams/2-language-models/tokenization-bpe.md` on a fresh zero-knowledge learner (Haiku; may read only the lesson and its two catch-up cards), fix every miss, re-run until it passes. Tick the lesson in `PLAN.md`, push, confirm the "Check lessons" workflow is green and the live page works at desktop and phone width.
2. Apply `research/plan-sources.md` (Sonnet agent running) to `PLAN.md`: correct every source marked wrong; then `python3 tools/plan_to_curriculum.py && python3 tools/index.py`.
3. Step 5: build modules in order 0, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6, 7, 14, 15, 16. Start with `0-start/run-a-tiny-model`. Module 0 needs the shared `<model-play>` component (`js/components/model-play.js`, not built yet; Transformers.js URL and model ids are in `js/versions.js`, tested patterns in `research/tech-and-viewinter.md`).
4. After each module: push, check the live site, record in this file what was verified and what was not.

## How the work is organised

- Research and the hardest writing: strongest model. Code: Opus. Verification passes: Sonnet. Mechanical checks: Haiku.
- Per lesson: research claims (strongest model) → write lesson, script, note, catch-ups (strongest model) → widget and browser run of every cell (Opus) → In the wild sources re-opened → beginner walk-through by a fresh agent → separate claim and link check (Sonnet) → learner exam on a zero-knowledge learner (Haiku), fix, re-run → commit → tick `PLAN.md` → push → check CI → update this file.
- Shared content files are written only through `python3 tools/add.py`, so several lesson writers can run at once.
- A local static server runs on port 8800 (`python3 -m http.server 8800 --bind 127.0.0.1`). Subagents cannot start servers (denied by the permission check), so give them this URL.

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

- 2026-12-25: Shell at 1280 and 390 px by real interaction (integration agent's report): Python cells in a lesson (run, fail, pass, hints, solution, Stop, NumPy, Step through, autosave), questions, break-it, recall and review, progress page, settings export and import, flow player. Not verified: a full keyboard tab-through of a lesson, clipboard copy, browsers other than the built-in one, real phones.
- 2026-12-25: GitHub Pages build succeeded. The first "Check lessons" run failed correctly: it caught `train()` crashing on repetitive text in four cells.

## Could not do, or blocked

- Listing the account's existing repositories was denied by the permission check. Not worked around. `gh repo create` refuses an existing name by itself, so nothing existing can be changed.

## Still missing

- Everything in Next step.
