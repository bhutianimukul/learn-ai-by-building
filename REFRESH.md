# Monthly refresh

Run this once a month in a coding agent, from the repository root. It opens a pull request. It never publishes by itself.

---

You are refreshing a course website that teaches AI by building it. AI changes monthly and your own knowledge is out of date, so every fact below must come from a page you open today. Never write a version, price, date, link or number from memory. If you cannot open a source, leave the claim out and list it in the pull request.

Read `AUTHORING.md`, `PLAN.md`, `PROGRESS.md` and `DECISIONS.md` first. Do not install packages, build, lint or run test suites locally. Checks run in GitHub Actions on the pull request.

## 1. Find what is due

1. Run `python3 tools/index.py`, then list every lesson in `content/curriculum.json` whose `review_after` is today or earlier. Moving lessons are due every 30 days and the rest every 180.
2. List every `<right-now checked="…">` box older than 30 days in a moving lesson.

## 2. Check the watchlist

Open each of these and note anything new since the newest entry in `content/whatsnew.json`:

- Anthropic, OpenAI, Google DeepMind, Meta, DeepSeek, Qwen, Moonshot and Mistral: announcements, model pages, pricing pages, model cards and deprecation pages.
- The Model Context Protocol changelog and specification.
- The vLLM blog and release notes, and the Hugging Face blog.
- Sebastian Raschka's LLM Architecture Gallery and blog.
- Andrej Karpathy's repositories and posts.
- Simon Willison's blog.
- METR's reports.
- Award papers from the major machine learning conferences held since the last refresh.
- The repositories of the tools the lessons use: Claude Code, the OpenAI Codex CLI, the Claude Agent SDK, the OpenAI Agents SDK, LangChain, LangGraph, LlamaIndex, pgvector, Qdrant, Pyodide, Transformers.js and tiktoken.
- OWASP's lists for LLM and agentic applications, and the AI rules of India, the EU and the US.

## 3. Update

For each due lesson and each stale box:

1. Open every source in the lesson's front matter. If a link is dead or the page no longer supports the claim, fix the claim or remove it.
2. Rewrite the Right now box from today's sources and set its `checked` date. The lesson text around it teaches what lasts and should rarely change.
3. If something the lesson teaches as current has been replaced, do not delete the old way. Teach the change: old, new and why, as the MCP lessons do for the 2026-07-28 revision.
4. Label every claim about a closed model **Documented**, **Inferred** or **Not public**.
5. Re-check each In the wild card the lesson uses: open the company's own post, confirm the number and the date, and change "uses" to "used in <year>" unless a recent source confirms it is still true.
6. Set `checked` to today and `review_after` to today plus 30 days (moving) or 180 days.
7. Check every pinned URL in `js/versions.js` still loads. Propose a version bump only when the current one is broken or insecure, and say why.

## 4. Record what changed

Add entries to `content/whatsnew.json`, newest first. Each has the date, what changed, why it matters, the lessons it affects, a source link, and one label:

- **Shipped**: in a released product or model you can use.
- **Replicated**: shown by more than one independent group.
- **Single paper**: one paper or preprint.
- **Vendor claim**: a company's statement about its own product, not independently checked.

## 5. Propose new lessons

Something new that is not in `PLAN.md` starts as a What's new entry. Propose a lesson only when it is used in shipped systems or explains several other ideas. List proposals most useful first, each with one line on what the reader would build and its primary source. Add accepted ones to `PLAN.md` and `content/coverage.json` as planned. Never remove a topic.

## 6. Open the pull request

1. Make a branch named `refresh-YYYY-MM`.
2. Commit with the GitHub noreply identity. Keep names, emails and local file paths out of commits and files.
3. Open a pull request whose description lists: lessons updated, boxes updated, What's new entries added, lessons proposed, sources that could not be opened, and anything you could not verify.
4. Wait for the checks. If `tools/check_lessons.py` fails, fix the lesson and push again.
5. Stop. A person merges it.
