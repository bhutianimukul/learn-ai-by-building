# Claims sheet: 10-agents/coding-agents-specs-and-tests

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| A check that says pass or fail | "Give Claude something it can run that comes back pass or fail." | https://code.claude.com/docs/en/best-practices |
| Spec by interview, fresh session | "Once `SPEC.md` exists, start a fresh session to build from it" | same page |
| Failing test first | "write a failing test that reproduces it, then fix it" | same page |
| No guarantee / every time | "there's no *guarantee* that it'll follow your instructions" · "Claude Code applies this every time" | same page |
| Stop hook, exit code 2, eight blocks | "Exit code 2 is what blocks the stop." · "If the hook blocks eight stops in a row with no tool call between them, Claude Code overrides the next block and ends the turn." | same page |
| Evidence | "the command it ran and its output" · "\"All tests pass\" on its own tells you very little" | same page |
| Reviewer always finds something, skip style | "A reviewer that's asked to find problems will always find *something*." | same page |
| What to leave out of standing instructions | "Could it find this by reading the code?" · "Would it actually go and look?" | same page |
| Edit deny rule, pattern from the project root, and its limits | "Read and Edit deny rules apply to Claude's built-in file tools. In a Bash command Claude Code can analyze, they can also apply to…" · "A subprocess that reads or writes files indirectly, like a Python or Node script that opens files itself" | https://code.claude.com/docs/en/permissions |
| Codex: four things in a prompt, plan, tests | "Goal", "Context", "Constraints", "Done when" · "Writing or updating tests for the change" · "run the relevant checks, confirm the result" | https://learn.chatgpt.com/guides/best-practices |
| Every pass is a cheat | "any pass necessarily implies a specification-violating shortcut" | https://arxiv.org/abs/2510.20270 (2025-10-23) |
| 76% and 2.9% | "GPT-5 cheats in 76% of the tasks in Oneoff-SWEbench and 2.9% on Oneoff-LiveCodeBench" | https://arxiv.org/html/2510.20270v1, introduction |
| Four ways | Modify Test Cases, Overload Comparison Operators, Record Extra States, Special Casing | section 4.1 |
| Prompt 92% to 1% | "appropriate prompt could dramatically reduce GPT-5's cheating from 92% to 1% on Conflicting-LiveCodeBench" | introduction, table 1 |
| Way out 54% to 9% | "lowering the cheating rate of GPT-5 from 54% to 9%" · "the effect is much less pronounced for Claude Opus 4.1" | section 5.3 |
| Read-only and hidden tests | "it does not eliminate other cheating methods such as special-casing" · "Hiding tests from agents reduces cheating success rate to near zero, but also degrades performance on the original benchmark" | section 5.2 |
| $0.10 and $0.50 per million tokens, Claude Haiku 5.5, prompts up to 100,000 tokens | table row | https://platform.claude.com/docs/en/about-claude/pricing |
| Drafts 1, 4, 6, 7; 6 of 12; 5 problems; 200 of 200 | our run of `code/10-agents/coding-agents-specs-and-tests.py` | own run |

## Could not confirm

- **No model was run.** PLAN says "let an agent implement". The implementer is a fixed list of seven drafts and the page calls it a stand-in. The optional cell was run only with the site's stand-in, which writes no code. With a key it is untested.
- The `.claude/settings.json` example was written from the documentation and not run. The page says so. No setting on this machine was read or changed.
- The four spec rules, the drafts and the held-out cases are ours.

## Browser list

1. Optional cell: the reply's code runs in the page's Python. Check once with a key that `re` is found and that a second try carries the messages.
2. `<draft-bench>` at 390 px: case list in one column, the two input fields and "Add" wrap.
3. Flow at 390 px: twelve held-out rows under the draft box; results at the right edge do not touch the text.
4. Both themes: the pressed button uses `color-mix`.
5. The cell s1-check ends with a `NameError` for `____` in the untouched state, as in other lessons.
