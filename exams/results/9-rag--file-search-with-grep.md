# Exam result: RAG today 2: file search with grep

Date: 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 6).

1. Right. Three properties and the price.
2. Right. All three parts, with the 0, 1 and 4 counts.
3. Right. 3 calls and 410 tokens. "What did the tools return" was unclear, because the given numbers include the requests.
4. Right. The silent cut, the notice line, paths only and the extra file.
5. Partly right. It could not say whether `**/` fits no folder, so it missed `src/main.py`, and it had to guess what braces mean. The lesson was silent on both.
6. Right.
7. Right.
8. Right.
9. Right. Gave no percentage and said what to do instead.
10. Right.
11. Right.
12. Right. Second hop to the config file, growing conversation, two silent failures. Config file formats are not needed to answer it.

## What was changed

- Lesson, "What a glob means": `**/` stands for any number of folders, none included, and braces mean a choice.
- Exam, question 3 and its rubric: now asks how much the tool steps added, requests included. The pass conditions are the same.
- Lesson, "Go deeper", cut to bring the lesson from 7,256 to under 6,500 words:
  - the "lines before" exercise is now a cell to run, with no gaps and no check;
  - the cost table, which partly repeated the one in "The idea", is now a short paragraph;
  - three interview questions that repeated the lesson are gone;
  - the hints of the trigram exercise are gone and its check messages are shorter;
  - small wording cuts.
- The edited cells were not run.

## Claims checked against their pages

The pages were opened as raw text on 2026-12-26 and every quotation marked "(extract)" in the claims sheet was found on its own page: "Cursor is now Grok Build" (cursor.com), both Cursor blog posts and their numbers, both Anthropic quotes, and the Claude Code tools reference, including that Grep and Glob are absent by default on macOS, Linux and WSL. The arXiv abstract quotes, the ripgrep guide quote and the Codex instruction line also hold. Nothing had to be cut.
