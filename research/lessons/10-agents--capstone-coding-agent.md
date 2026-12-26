# Claims sheet: 10-agents/capstone-coding-agent

Pages opened 2026-12-26 through a fetch tool that returns extracts, not the raw page. Check a quote against the page before you reuse it elsewhere.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Three phases of a coding agent | "it works through three phases: gather context, take action, and verify results" | https://code.claude.com/docs/en/how-claude-code-works |
| What a summary keeps and may lose | "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost. Put persistent rules in CLAUDE.md." | same page |
| No endless compaction | "If a single file or tool output is so large that context refills immediately after each summary, Claude Code stops auto-compacting after a few attempts and shows an error instead of looping." | same page |
| A small harness | "The agent has a prompt, a Bash Tool for executing bash commands, and an Edit Tool." Published 2025-01-06 | https://www.anthropic.com/engineering/swe-bench-sonnet |
| The edit rule | "If the `old_str` parameter is not unique in the file, the replacement will not be performed." | same page |
| Absolute paths | "always require an absolute path"; the reason is the extract's paraphrase | same page |
| Hidden tests | heading "Hidden tests."; the rest is the extract's paraphrase | same page |
| SWE-bench: how it grades | "we apply the generated patch, using unix's patch program, to the codebase" · "For each task instance, there is at least one fail-to-pass test" · "to ensure that the revision does not break or violate any existing expected behavior" · "a median of 51 additional tests" | https://arxiv.org/html/2310.06770v3 |
| SWE-bench 2023: size and best score | 2,294 problems, 12 Python repositories, Claude 2 with 1.96% | https://arxiv.org/abs/2310.06770 |
| Prices in the optional cell | $0.10 in, $0.50 out per million tokens for both models. Taken from the live lesson 10-agents/the-loop, checked there on 2026-12-26. Not opened again | pricing pages linked in the lesson |

Computed by `code/10-agents/capstone-coding-agent.py`, which asserts them: 11 calls, 10,265 tokens, longest list 1,530; window 900: 6,774, or 14,788 with the friendly note; the table of five windows; 1 of 3 hidden tests for the special case.

## Could not confirm

- How often a real model repeats an edit after a compaction. Not claimed.
- Whether a real model fixes this repository. The optional cell was not run. The page says so.
- Nothing was run on SWE-bench. The page says so.

## Browser list

1. `<fix-desk>`: "Run the agent" loads Python and three files of `code/_lib`, then shows the run. The widget was checked with a stub of the page, not in a browser.
2. All eight combinations of window and note, the coloured counts, and the patch at the bottom.
3. At 390 px: the token count moves under each call, and the code lines wrap.
4. The flow with 24 calls: is the scrubber usable, and does the window marker stay readable at the right edge?
5. The hand notes and the summary note in the real handwriting font.
6. The optional cell with a key.
