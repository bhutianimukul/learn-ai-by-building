# Claims sheet: 9-rag/file-search-with-grep

Written 2026-12-26. All pages opened on that day.

## Our own numbers

All computed by `code/9-rag/file-search-with-grep.py`, which asserts them, with `code/_lib/small_repo.py`: 20 invented files, 12 questions, a scripted stand-in and BM25 over 27 pieces of up to 12 lines. The guessed words are ours. The tokenizer of the index was improved once, in favour of the index, after a first run (it splits `snake_case` names); the library says so. Tokens are characters / 4. The widget is a port, compared with the Python on 1,233 calls and 12 whole runs: 0 differences.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Claude Code's Grep: engine, modes, `.gitignore` | "is built on ripgrep"; modes `files_with_matches` (default), `content`, `count` | https://code.claude.com/docs/en/tools-reference (page text) |
| Grep and Glob absent by default on macOS, Linux and WSL | "Claude searches with `find` and `grep` through the Bash tool instead" | same |
| Bad patterns come back as a readable error | "returns an error that includes ripgrep's diagnostic, so Claude can correct the input and search again" | same |
| Ignored files | "Claude passes its path directly" | same |
| LSP tool inactive until a plugin is installed | paraphrase | same |
| Codex reaches for `rg` | "When you search for text or files, you reach first for `rg` or `rg --files`" | models.json in the Codex source at commit f8cc658d4616a071489aa0d2d67a04b57cb20412 (raw text). All listed models have it except `gpt-6.3-astra`, so the lesson says "nearly every" |
| Cursor uses both | "Our agent makes heavy use of grep as well as semantic search, and the combination of these two leads to the best outcomes." | https://cursor.com/blog/semsearch (2025-11-06, extract) |
| Cursor's numbers | 12.5% higher accuracy on average (6.5% to 23.5%), code kept +0.3%, +2.6% at 1,000 files or more | same |
| ripgrep is slow in large repositories; trigram index; freshness | "We routinely see rg invocations that take more than 15 seconds."; "also needs to be very fresh" | https://cursor.com/blog/fast-regex-search (2026-03-23, extract) |
| Cursor's new name | "Cursor is now Grok Build" | cursor.com (extract) |
| No stale index | "effectively bypassing the issues of stale indexing" | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents (extract) |
| Start with agentic search | "usually faster than agentic search, but less accurate, more difficult to maintain, and less transparent" | https://claude.com/blog/building-agents-with-the-claude-agent-sdk (2025-09-29, extract) |
| grep against vectors on conversations | "grep generally yields higher accuracy than vector retrieval"; "still depend strongly on which harness and tool-calling style is used" | https://arxiv.org/abs/2605.15184 (abstract only) |
| ripgrep's filtering | "most important feature" | GUIDE.md of ripgrep (raw text) |

"(extract)" means that the page was read as a model-written extract with quotations, not as raw text. Check those quotes against the page before publishing.

## Could not confirm, or our own judgement

- Cursor's current documentation: it now redirects to docs.grok.com, which we could not reach. The lesson uses the two blog posts and dates them.
- The body of the arXiv paper (the PDF was unreadable). The lesson says that we read the abstract only.
- That Claude Code has no built-in index: the pages we read name none. The lesson says exactly that.
- The bug table, the advice list and "names in your code help both": our judgement.
- No timing of ours is claimed anywhere.

## Browser list

1. `<grep-desk>`: loads the repository. `MAX_OPEN_SECONDS`, Run, Read around the first hit: 157 returned, 286 read, index 206.
2. `money back` gives the "No matches" sentence. An invalid pattern such as `refund(` gives the error as a result, not a broken page.
3. `audit` with at most 5, then 20: the first ends with a line in brackets, the second does not.
4. 390 px, both themes, reduced motion: long code lines scroll inside their box and the page does not.
5. The flow `grep-or-index`, wide and narrow, for a "name", a "meaning" and an "every" question.
6. The wild card `cursor-semantic-search-ab` shows its question first and the rest on request.
