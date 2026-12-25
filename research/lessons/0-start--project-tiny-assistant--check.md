# Claim and link check: 0-start/project-tiny-assistant

Stage 4, 25 December 2026. All 11 front-matter sources (the same pages as the resources) opened. Titles, the Codex post's date and author, and the addresses are right. No glossary entry names this lesson. Code was not run, so printed outputs were not re-checked (Stage 2's job). Line numbers are lines of `lessons/0-start/project-tiny-assistant.md`.

## Must fix

### 1. Trimming breaks Anthropic's thinking-block check with a real key
The program trims old turns and sends the kept assistant messages back with their `original` blocks, thinking included (`code/_lib/llm.py`, `_result` and `_original`). Anthropic says this fails on the default model:
- Prefix checks: "A prefix check fails if `system`, `tools`, or an earlier message changed after Claude produced a block." Claude Haiku 5.5: "Possible 400 error". Either the request is rejected, or the stale thinking reaches the model and is billed. Opus 5.6 and Sonnet 5.6: "400 error". https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks
- "If your own code writes the summary, or cuts older turns without one, remove the kept turns’ thinking or send `"drop_block"`". https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/change-tools-or-instructions

So "cut at a user message" is not enough, and line 449 ("No request was refused...") holds only for the stand-in. A terminal chat that hits this would likely keep failing, because the history is saved.

Fix (code): when `fit` drops anything, send the kept messages without `original` (llm.py then sends text and tool blocks only). This includes the current turn when the cut happens between its two calls. Apply it to the library, `assistant.py`, the script and the listing, or once in `llm.py`. Not tested with a key.
Suggested wording, Go deeper "Why the cut is at a user message": "A second rule applies to Claude 5.5 and later models. Their thinking blocks are tied to everything that came before them. If you cut older turns, remove the thinking from the turns you keep (Anthropic, 25 December 2026), or the request can be refused with status 400. The stand-in has no thinking, so it cannot show you this."

### 2. "The saved chat can always be continued" is false (line 152; also line 1348 and exam Q8's reasoning)
The turn ends on any stop reason except `tool_use`. A real reply cut off at `max_tokens` can contain a tool request. `send` then appends it and returns with no result, and the next request breaks the pairing rule. Anthropic: "If Claude's response is cut off because it hit the `max_tokens` limit, and the truncated response contains an incomplete tool use block, you'll need to retry the request with a higher `max_tokens` value". https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
Fix: in `send` (and `run_turn`), if the reply has tool calls but did not stop for `tool_use`, append an error result for each call, or do not keep the message. Or at least reword: "At that moment every tool request already has its result. One case is not covered: a reply cut off in the middle of a tool request. A production program retries it with a higher limit."

### 3. Claude Code's default is left out (line 919)
The row compares Codex's default with Claude Code's Manual mode, which is no longer the usual start. "Auto: a classifier reviews most actions in the background and blocks the risky ones instead of asking you. With Claude Code v2.1.283 or later, it's the built-in starting permission mode for interactive terminal and VS Code sessions." https://code.claude.com/docs/en/how-claude-code-works
The read rule also has a condition that was dropped: "No, within the working directory and additional directories". https://code.claude.com/docs/en/permissions
Suggested: "Interactive sessions now start in Auto mode, where a classifier reviews most actions instead of asking you (v2.1.283 and later). In Manual mode, reading files in the working directories needs no approval, and shell commands and file edits do, with listed exceptions. Rules \"are evaluated in order: deny, then ask, then allow.\""

### 4. `--max-budget-usd` works in print mode only (line 929)
"Stop the run once estimated spend on API calls reaches this amount (print mode only). ... Spend can pass the cap". https://code.claude.com/docs/en/cli-reference
Suggested: "Claude Code also has a spending limit of the kind you built, for scripted runs: `--max-budget-usd` works in print mode (`claude -p`), checks Claude Code's own cost estimate, and spend can pass it. This lesson did not test it." Add the CLI reference to the box's sources and front matter. <claim-tag documented>

### 5. "Either way, the model is not told what is missing" (line 906)
No source, and wrong or unknown for summaries: a model given a summary reads it in place of the old turns. Anthropic's default summary prompt says the raw history "may not be accessible and will be replaced with this summary" (https://platform.claude.com/docs/en/build-with-claude/compaction-threshold). What each product tells its model was not checked.
Suggested: "When your program drops turns, nothing tells the model. A summary stands in for them, but whatever it leaves out is gone from the request." In the same bullet, "shortened by a program, not by the model" clashes with "a summary written by a model". Use: "Your program, not the model, decides when a chat is shortened."

## Should fix

1. **Sampling (lines 178, 1318; exam rubric 9b).** "Current Claude models refuse a request that sets them" is true for API version 2026-10-21: "a request that sends `temperature`, `top_p`, or `top_k` returns a 400 error, even at the parameter’s default value" (https://platform.claude.com/docs/en/api/migration-2026-10-21). On 2023-06-01, Claude 4.7 and later accept temperature 1, and Haiku 4.5 accepts 0–1 (https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration). Say: "In Anthropic's current API version (2026-10-21), a request that sets any of them is refused."
2. **`count` includes `original` (llm.py plus `count`).** For a real reply, `count` measures the message's `content` and its `original` copy, signatures included. The estimate is then roughly double or more, so trimming starts far too early. Lines 1045–1047 say the real tokenizer makes *more* tokens than the estimate, which is not true of a history with real replies. Count `{role, content}` only, or say so. (From reading the code; not run.)
3. **"Turn" differs from the sibling lesson.** `agent-loop-in-40-lines` line 93: "A turn, in this lesson, is one trip round that loop". This lesson (line 115) calls that a step. Add: "The agent lesson called one trip round the loop a turn. Here that is a step."
4. **Codex row (line 918).** "this endpoint" has no antecedent. Write "[`/responses/compact`] ... (post of January 2026)". The box says "as their own pages describe them today", but the post is from 23 January 2026. Line 913 "so its side can be checked in the code": the summarising endpoint is on OpenAI's servers, and no source file was read. Say "the client's code is public; this lesson did not read it."
5. **Check message in step 3 (line 575) has wrong arithmetic and cannot fire.** Dividing only the output line gives $150.0001 for 1,000 in and 300 out (or $100.00015 the other way round), not $0.0001003. Both mistakes are stopped earlier by another assert. Move a bracket test to the first call that has both counts, or delete the line.
6. **"Costs look ten times too small" (line 1351).** "Ten" has no source, and see item 2. Say "Costs look too small".
7. **"priced as the cheapest real model" (lines 463, 474, 510 comments; README "What it costs").** Only these two vendors were checked. Say "priced as the default Claude model".
8. **openai-codex-repo resource.** "every part of your 120 lines has a counterpart in it": no source file was read. Say "Large. Look in it for the loop, compaction and approvals."
9. **"A cost shown by a client is computed from token counts..." (line 908).** One vendor was checked. Say "Claude Code computes its figure from token counts and list prices, like your ledger."
10. **"Not public" for Claude Code's summary words (line 928).** Only the pages opened were searched. Anthropic does publish default summary prompts for API compaction (link in Must fix 5). Say so, and keep the label for Claude Code's own prompt only.
11. **Experiments with a real key.** `b2-p` and both "why" texts (lines 847, 892–896) describe the stand-in's behaviour as fact. Add "With the stand-in". A real model may give up sooner or word the answer differently.
12. **README "every status line says so".** A turn refused at the limit prints "no call". Say "each status line that made a call names it".
13. **README "Python 3.9 or later".** No record of a test below 3.14. Drop the number or test it.
14. **Line 1349 bug row** ("ignores the system prompt"). The program sends its current prompt, not the saved one, and on Claude 5.5 models a changed prompt invalidates saved thinking (Must fix 1). Say "The first request after a reload behaves differently or is refused".

## Could not open

Nothing. Notes:
- RBI: the search form was run in the preview browser (USD, 18–25 December): 24/12/2026 = 92.8311. Correct, and it can come off "Could not confirm".
- The Codex developer commands, approvals and post quotations were checked in the browser. `/status` and `/usage` show tokens and no dollar figure, as line 927 says.
- The stop-reasons and compaction pages were read only in their first 100,000 characters.
- No real key was used. The lesson (line 194), the README and the key labels say so clearly, and the stand-in is described plainly (line 62).

## Checked and correct

- Prices: Haiku 5.5 $0.10/$0.50 (prompts up to 100,000 tokens), GPT-6 Luna $0.10/$0.50, 286 tool-use tokens on Haiku 5.5.
- Sums: $0.0016 + $0.00045 = $0.00205, ₹0.19; ten times is about two cents; 300/20 = $0.00004; 5 cents = ₹4.64; the step 3 totals ($0.000041, $0.60025); $0.15 limit gives 2 calls; exam questions 2, 3, 4 and 12.
- Verbatim: every quotation in the box's table, and Anthropic's "Tool result blocks must immediately follow..." sentence.
- The lesson links to `#/l/...` point to lessons listed in the curriculum.
