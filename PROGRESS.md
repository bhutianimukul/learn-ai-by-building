# Progress

A fresh session continues from **Next step**. Read `PROMPT.md` (local only, not committed), `AUTHORING.md`, `PLAN.md` and `DECISIONS.md` first.

## Next step

**Live site:** https://bhutianimukul.github.io/learn-ai-by-building/ · **Repository:** https://github.com/bhutianimukul/learn-ai-by-building (public, personal account, Pages from `main` root).

1. **Module 0 is finished (14 of 14 live). Module 8 is in progress.** Drafts are NOT committed until they pass every stage of `PIPELINE.md`; they sit untracked under `lessons/0-start/`, `code/0-start/`, `exams/0-start/`, `content/notes/0-start/`, `widgets/`, `research/lessons/`. A stage is finished when its file exists: claims sheet `research/lessons/0-start--<slug>.md` with a "Widget and flow spec" section at its end (Stage 1), `--build.md` (Stage 2), `--walkthrough.md` (Stage 3), `--check.md` (Stage 4), `exams/results/0-start--<slug>.md` (Stage 5). For each lesson, start whichever stage is missing; a stage with no file was interrupted and must be started again by a fresh agent (agent ids do not survive a new session). State on 2026-12-26 15:59 IST:
   - **Live: 242 lessons.** Module 2: `tokenization-bpe`. Module 8: `first-api-call`, `choosing-a-model`, `when-not-to-use-an-llm`, `is-this-worth-building`, `prompting-clear-instructions`, `prompt-versioning`, `prompting-reasoning`, `tool-calling`. Module 0: `project-tiny-assistant`, `sampling`, `tokens-and-cost`, `run-a-tiny-model`, `just-enough-python`, `just-enough-numpy`, `agent-loop-in-40-lines`, `what-an-llm-is`, `training-vs-inference`, `messages`, `embeddings-map`, `context-window-and-limits`, `follow-an-ai-conversation`, `kinds-of-models`. Exam scores are in `exams/results/`.
   - **Module 0 live check, 2026-12-25 14:00 IST:** all 14 pages loaded on the live site at 1280 and 390 px, no page error, no sideways scroll, no broken image. Cells were not re-run in that sweep (CI runs every solution; each lesson's widget and at least one cell were run live when it was published; the project's Play box was run live at 14:30 with the lesson's messages and gave its numbers). Not verified: anything with a real API key; keyboard-only use of a whole lesson.
   - `8-building/prompting-clear-instructions`: **live** (exam 12 of 12). Checked live at 1280 and 390 px, one cell run live. The large model's live run was tested locally only.
   - `8-building/prompt-versioning`: **live** (exam 12 of 12). Checked live at 1280 and 390 px, one cell run live. Its optional key cell was never run with a key.
   - `8-building/prompting-reasoning`: **live** (exam 12 of 12). Checked live at 1280 and 390 px, one cell run live.
   - `8-building/tool-calling`: **live** (exam 12 of 12). Checked live at 1280 and 390 px, one cell run live, box and flow started live. Its optional key cell was never run with a key.
   - `8-building/structured-output`: **live** (exam 13 of 13). On the live site every cell's starter and solution ran as expected; box, runs viewer and all flow steps work; no page error; 390 px clean.
   - `8-building/prompting-examples`: **live** (exam 11 of 12, 1 partly). Live: all 12 cells, all flow steps, 390 and 1280 px. One note line ran 5 px past its edge: fixed.
   - `8-building/prompting-long-documents`: **live** (exam 10 of 12, 2 partly). Live: all 12 cells, all flow steps, 390 and 1280 px. One hand note was cut at the foot by 2 px: fixed.
   - `8-building/streaming`: **live** (exam 13 of 13). Live: all 8 cells, box, all 12 flow steps, 390 and 1280 px.
   - `8-building/errors-and-retries`: **live** (exam 12 of 12). Live: all 10 cells, box, all 8 flow steps, 390 px.
   - `8-building/testing-code-that-calls-a-model`: **live** (exam 12 of 12). The owner allowed the widget file. Live: all 9 cells, box, all flow steps, 390 and 1280 px.
   - `8-building/prompt-optimisation`: **live** (exam 11 of 12, 1 partly). Live at 390 px: all 13 cells, box, all 9 flow steps.
   - `8-building/prompt-attacks`: **live** (exam 10 of 12, 2 partly). Live at 390 px: all 13 cells, box, all 5 flow steps. Its optional key cell was never run with a key.
   - `8-building/first-eval`: **live** (exam 12 of 12). Live at 390 px: all 9 cells, box, all 8 flow steps.
   - `8-building/images-and-files`: **live** (exam 12 of 12). Live at 390 px: all 10 cells, box, all 6 flow steps. Its key cell was never run with a key. The Alan case card was read once, in a browser; a second reading was refused by the site.
   - **Live and checked at 390 px on the live site on 2026-12-26 (every starter fails, every solution passes, boxes load, all flow steps run, no page error, no sideways scroll); exam scores (right + partly) in brackets:** `9-rag/keyword-search-bm25` (10+2), `9-rag/semantic-search` (10+2), `10-agents/the-loop` (10+2), `stopping-safely` (11+1), `tool-design-names-and-descriptions` (10+2), `tool-design-inputs-and-errors` (10+2), `mcp-1-why` (12), `mcp-2-messages-by-hand` (10+2), `11-evals/error-analysis-read-the-outputs` (11+1), `error-analysis-name-and-count` (12), `12-production/measuring-latency` (12), `cost-per-successful-task` (10+2). Not checked on them: desktop width by eye, questions by real click, keyboard only, optional cells with a real key.
   - The BM25 box went live broken for a few minutes (a syntax error a plain check does not see). Fixed; CI now checks every widget as a module.
   - Same live check, same day: `8-building/project-text-to-sql` (11+1), `project-document-extraction` (10+2), `9-rag/hybrid-search` (11+1), `retrieval-metrics` (12), `chunking` (10+2), `rag-from-scratch` (10+2), `10-agents/context-engineering-what-fills-the-window` (11+1), `compaction-build-it` (11+1), `permissions` (12), `human-approval` (11+1), `12-production/rate-limits-and-timeouts` (10+2), `fallbacks-and-outages` (10+2). Two boxes (context, compaction) went live broken for a few minutes: `this.title` is a built-in property. Fixed, and CI now looks for it.
   - 26 Dec, morning: 11 lessons published in modules 10, 11 and 12, each checked live at 390 px (cells, box, animation). Subagents passed on its second exam. Not checked: desktop width by eye, keyboard only.
   - 26 Dec, 06:00 IST: 13 more published and checked live at 390 px. access-control and agent-evals-path-and-tools passed on their second exam. The GitHub workflow in regression-gates-in-ci was checked against the docs and never run.
   - 26 Dec, 06:15 IST: 8 more published and checked live at 390 px. The SDK code in mcp-3-a-real-server was compared with the docs and never run. In injection-through-documents (not published yet) the small model obeyed 0 of 48 planted orders, so the lesson says no defence was shown to help.
   - 26 Dec, 09:15 IST: 8 more published and checked live at 390 px (pattern-reflection still to check). injection-through-documents and pattern-parallel-and-voting failed their first exam with 9 of 12; they were corrected and are being examined again.
   - 26 Dec morning: trimming, planning, feedback loop, quality drift, review interface, online evals, load testing, model gateway, tool poisoning and code as action published after passed exams; first four checked live at phone width.
   - 26 Dec, before 10:15: classification and summarising projects, metadata filtering, query rewriting, build or buy, agents system design, sandboxing, handoffs, MCP 4, 5, 6 and 9, containerised API, streaming and jobs, compaction 2 and 3 published after passed exams. Handoffs and MCP 6 failed their first exam and passed a second one with a new learner. Open: the Docker build of the containerised API was never run. The command that would add and start a GitHub workflow for it was denied, and the page says it is not run.
   - 26 Dec, 10:15 to 10:50: MCP 5 and 8, computer use, incident drill, bias and fairness, licences and regulation, GPU serving, arenas, benchmarks (2), reference metrics, agent SDKs, framework landscape, LangGraph 1 and 2, coding agents 1 and 2, RAG or not, long context, updates and deletes published after passed exams. RAG or not failed its first exam (9 of 12) and a new learner passed it. Blocked: contextual retrieval. Its four recordings are in recordings/, but the local command that reads them for scoring was denied, so no result was read and the lesson is not written.
   - 26 Dec, 14:05 IST: published and checked live at 390 px (cells, box, animation): `system-design-building`, `the-ai-engineer-interview`, `ux-showing-uncertainty`, `ux-correction-and-undo`, `project-assistant-in-production`, `capstone-coding-agent`, `project-assistant-gets-an-agent`, `one-prompt-end-to-end`, `how-context-is-assembled`, `langgraph-human-approval`, `system-design-production`. Published, live check still open: `project-voice-assistant`, `sandbox-and-approvals-compared`, `compaction-in-claude-code-and-codex`, `what-is-documented-and-what-is-not`, `tools-of-a-coding-agent`, `claude-code-against-codex`.
   - **A mistake:** `sandbox-and-approvals-compared` was live without its library from about 11:15 to 14:05 on 26 Dec, so its cells did not run; the check on GitHub failed on five pushes and nobody looked until 14:03. Fixed; the publish script now looks for a missing library.
   - Fixed on 26 Dec after a security check: the assistant servers accepted a negative Content-Length, which skipped the 10,000-byte limit. Both now refuse it.
   - Measured all 757 drawings in the 197 live lessons and their notes at phone width on 26 Dec: 20 labels ran past the edge, all made smaller.
   - Backpropagation 2, exercise "the order without recursion": running it twice stopped Python in the browser (a chain of 5,000 linked Values was freed in one go). Found in the live check, fixed on 26 Dec; 12 runs in a row, right and wrong code, then passed on the live page.
   - The 25 lessons published on 26 Dec from "Other harnesses" to "Getting data in 1: PDFs" were run on the live page at phone width: starters fail, solutions pass, no errors, no sideways scroll.
   - The pgvector lesson has no Colab notebook yet, although PLAN asks for one. A draft exists (notebooks/9-rag/pgvector.ipynb, not committed). It was never run, so it is not linked. To do: run it in Colab, then link it.
   - Also run on the live page at phone width on 26 Dec: overfitting, weight initialisation, when Postgres is enough, Qdrant, web pages, cleaning and metadata. All pass.
   - pgvector and RAG caching: first exams failed (9 of 12 and 7 of 12), lessons repaired, second learners passed. Linear and logistic regression: 12 of 12. All four run on the live page.
   - Dropout, tree retrieval, GraphRAG, precision and recall and learning-rate schedules published on 26 Dec. Learning-rate schedules failed its first exam (9 right, 3 partly) and passed the second (11 right, 1 partly) with a new learner. Dropout and GraphRAG ran on the live page at phone width.
   - Parent and child chunks, decision trees, gradient boosting, dimensionality reduction and multimodal documents published on 26 Dec. Parent and child chunks failed its first exam and passed the second. Each ran on the live page at phone width. Recommendations failed its first exam (9 right, 3 partly) and was repaired.
   - Recommendations, gradient clipping, LangSmith tracing, clustering, bigram model, time series, anomaly detection and embeddings from scratch published on 26 Dec; each ran on the live page at phone width. Recommendations and LangSmith tracing failed their first exam and passed the second with a new learner.
   - Digit classifier project, WordPiece and Unigram, attention the idea, self-attention, tokenizers in practice and baseline first published on 26 Dec; each ran on the live page at phone width, and the real-tokenizer widget was loaded there. Baseline first failed its first exam (9 right, 3 partly) and passed the second with a new learner (11 right, 1 partly).
   - **26 Dec, late afternoon:** embedding choice, RNNs, batch norm, positions, RoPE, MLP language model and perplexity published after a passed exam
   - **Fast lane since 2026-12-26 04:00 IST (the owner asked for speed; tokens end on Monday).** One Opus agent writes a lesson, its widget and note and checks its own claims and cells; then a learner exam and one checker; then publish and a check on the live site at both widths (every cell's starter and solution, every flow step, overflow). The separate builder, walk-through and claim-check agents are dropped. The local server is not used: unpublished lessons are checked right after publishing. Order: the most useful lessons of modules 8 to 12 first, not strictly `PLAN.md` order; nothing is dropped from the plan.
   - In work (two lessons per agent; drafts are untracked files, a lesson without `exams/results/` still needs its exam): Modules 2, 3, 5 and 6: masks and heads being graded; residuals, AdamW, LoRA, RL, dataset lessons, BERT and the name generator being written
   - Not checked on the five lessons published at 04:10: questions and recall by real click, popovers, the 390 px reading of long code lines, optional key cells with a real key.
   - **Disk and large models.** The Mac's disk fell to 215 MB free at 18:48 because swap grew to 17 GB while the 1.7B model was loaded. No model over 200 MB is loaded on this machine any more. Larger models are recorded with `gh workflow run record.yml -f job=<name>` from `recordings/<name>.json`, then `gh run download <run> -n <name>`. See the end of `DECISIONS.md` for how runner and browser replies compare.
   - Shared code: every local model now runs in its own web worker (`js/model-worker.js`); cells can name one vendor (`llm="anthropic"`). Checked locally on the tiny and embedding models and on the agent-loop cells.
   - Publish with `sh tools/publish.sh <id> "<Title>"`. It needs `.private-words`, a local uncommitted list of strings that must never be published.
   - **Pacing.** One lesson costs about 1.6 million subagent tokens. Fourteen agents at once used up a 5-hour window in 50 minutes; about six at a time has been safe.
   - The local server (port 8800) and `caffeinate` hit their two-hour limit at 20:02 and the harness says not to restart such commands. The owner was asked to start the server; browser checks of unpublished lessons wait for it.
2. Go on with module 8 in `PLAN.md` order.
3. Then modules 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6, 7, 14, 15, 16. After each module: push, check the live site at desktop and phone width, and record here what was verified and what was not.
4. Open small items: re-run the tokenization exam on a fresh learner now that its two gaps are fixed; a passing cell says only "Passed"; the tokenization core measured 22 to 27 minutes before one cell moved to Go deeper (re-time it); a full keyboard tab-through of a lesson has not been done.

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
- 2026-12-25: One-time resume tasks are scheduled on this thread for 11:12 and 16:12 IST (the usage-limit refill times, moved after the other session's reset at 06:18 IST; the 3-subagent cap is lifted). Never press a usage reset button.
- 2026-12-25: `research/in-the-wild.md` holds 61 company cards (7 re-verified starters, 54 new), with pairs that chose differently in Part C and a topic map in Part D. **Rule for using one:** most were read through a fetch tool that returns a model-written extract, so open the source in the browser and re-check every quoted number before the card goes into `content/wild.json`. Thin spots: summarisation, cheap/strong routing with a measured result, an abandoned fine-tune, a customer-side outage story. Meesho, CRED and Freshworks have no usable primary source yet.
- 2026-12-25: `research/state-of-ai-2026-12.md` is the dated source for Right now boxes (MCP 2026-07-28 details with real JSON, current models and prices, coding agents, frameworks, inference, architectures, post-training, benchmarks, OWASP, regulation). **Rule:** long pricing tables came through a summarising fetch tool, so re-read the live page before publishing an exact number. Its own list of unverified items is at the end of the file.
- 2026-12-25: `research/tech-and-viewinter.md` holds pinned library versions (all URLs checked) and the review of the reference site.
- 2026-12-25: GitHub CLI is signed in to the personal account and it is the active account.

## Verified

- 2026-12-25: `0-start/run-a-tiny-model` is live. On the live site at 1280 px the model loaded in 8.6 s and gave the quoted probabilities. The site now revalidates content on every load, because GitHub Pages lets browsers keep a file for 10 minutes and a returning reader saw an old map.

- 2026-12-25: `0-start/just-enough-python` and `0-start/just-enough-numpy` passed every stage; "Check lessons" is green; opened on the live site at 390 px (render, widgets, a NumPy run). Not opened live at desktop width.

- 2026-12-25: **`2-language-models/tokenization-bpe` is live and passed every stage.** Beginner walk-through by a fresh agent at 1280 and 390 px (all 11 cells: starters fail, solutions pass, the expect-error cell raises the right error; 7 blocking bugs fixed). Independent claim and link check (every link opened; 8 must-fix facts corrected). Learner exam 10 right, 2 partly, 0 wrong (`exams/results/`), both gaps fixed. "Check lessons" workflow green. Live page: 11 cells, 7 questions, flow, widget and cards render; Python ran on the live site; no sideways scroll at 390 px on the lesson and nine other routes (checked by script, not by eye).

- 2026-12-25: Shell at 1280 and 390 px by real interaction (integration agent's report): Python cells in a lesson (run, fail, pass, hints, solution, Stop, NumPy, Step through, autosave), questions, break-it, recall and review, progress page, settings export and import, flow player. Not verified: a full keyboard tab-through of a lesson, clipboard copy, browsers other than the built-in one, real phones.
- 2026-12-25: GitHub Pages build succeeded. The first "Check lessons" run failed correctly: it caught `train()` crashing on repetitive text in four cells.

## Could not do, or blocked

- Listing the account's existing repositories was denied by the permission check. Not worked around. `gh repo create` refuses an existing name by itself, so nothing existing can be changed.

## Still missing

- Everything in Next step.
