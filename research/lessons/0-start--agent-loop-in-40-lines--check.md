# Claim and link check: "An agent in 40 lines"

Checked 2026-12-25. Every link was downloaded that day (docs pages in their `.md` form) and quotes were compared with the page text. Cells and token counts were not re-run.

All links open. `building-effective-agents` and `writing-tools-for-agents` redirect from `/engineering/` to `/research/`; the GitHub post redirects to `blog.github.com`. Titles, authors and dates are right. Prices, the 286-token figure, the request and response shapes, `tool_use` stop reason and both parallel-call quotes match today's pages.

## Must fix

1. **Vercel card puts a caveat in Vercel's mouth.** `content/wild.json`, `vercel-d0-one-tool`, `surprise`: "Vercel's own caveats: the test was 5 questions, and it "only worked because…"". The post states "5 representative queries" as method, not as a caveat. Its only caveat is the semantic layer one.
   Suggested: "The test was only 5 questions. Vercel adds its own caveat: it "only worked because our semantic layer was already good documentation"."
   The exam rubric has the same error (`exams/0-start/agent-loop-in-40-lines.md`, rubric 12: "Vercel's caveats (either): only 5 test questions…"). Reword the rubric so the 5-question limit is accepted as a caveat but not attributed to Vercel.
2. **"Codex only appends to the list"** (Go deeper, "What the growing list costs"). The post says Codex appends "when possible" for mid-conversation configuration changes, and also says that past a token threshold it compacts: "we replace the `input` with a new, smaller list of items".
   Suggested: "It is also why Codex, where it can, appends a new message instead of editing an earlier one. It rewrites the list only when it has to shorten it to fit the context window (compaction)."

## Should fix

1. **Prompt caching is not automatic on Anthropic.** "A request that starts with exactly the same tokens as an earlier one is charged less for that part." Anthropic's caching page: "Opt in with `cache_control`", and prompts below a per-model minimum are not cached. Suggested: "With prompt caching (automatic at OpenAI, switched on with `cache_control` at Anthropic), a long enough request that starts with…". Same nuance for the interview answer.
2. **Read-only tools.** "Read-only tools are safe to run at the same time. Tools that change things are usually better run one by one." The page says "Independent, read-only operations are **usually** safe to run in parallel" and side-effect tools "**might be** better run sequentially". Suggested: "Independent read-only tools are usually safe to run at the same time. Tools that change things may be better run one by one."
3. **Strict mode.** "Nothing forces them to, unless you turn on a strict mode, which both vendors document." In OpenAI's Responses API, omitting `strict` makes the API try strict mode by default ("Responses requests will attempt to normalize your schema into strict mode when possible"). `llm.py` sends `strict: False`, so it is true for this course's calls. Suggested: "Only a strict mode forces them to. Anthropic's is off unless you ask; OpenAI's Responses API tries to use it by default (`chat()` turns it off)."
4. **OpenAI "failed tool" cell can be Documented.** The function calling guide says: "The result you pass in the `function_call_output` message should typically be a string, where the format is up to you (JSON, error codes, plain text, etc.)." The API reference lists no error flag on that item. Suggested: cite that sentence and drop the "our reading / Inferred" note, or keep Inferred only for "there is no error flag".
5. **Calculator listing is not the supplied code.** "The supplied calculator parses the text…" The listing has four operators; `code/_lib/agent_tools.py` also allows `%`, `**` (exponent capped) and unary minus. Suggested: "The supplied calculator, cut down to four operations:".
6. **GitHub card, small overreaches.** (a) "Every tool description travels with every request" is not in the post; mark it as our note or move it out of `problem`. (b) The post says "benchmarks **like** SWE-Lancer and SWEbench-Verified". (c) "A cheap similarity lookup": the post does not call the selection cheap; drop "cheap". (d) The 94.5 / 87.5 / 69.0% figures are "in benchmarks"; say so.
7. **Vercel card.** "5 of 5 answered correctly" is the post's "Success rate 5/5". "Succeeded on 5 of 5" is closer.
8. **No source.** "Every agent product you have heard of has this loop inside" (soften to "The agent products in this lesson are built on this loop"). "A real coding agent starts from a base of many thousands of tokens" (no page opened gives a figure; soften to "much larger base").

## Could not open

Nothing failed to open. Claims that stay unconfirmed:

- No real-key run (none attempted). The lesson says so.
- What the real APIs answer to a result with no request before it (Experiment 3, line B only; bug table row "or a result has no request before it"). Anthropic documents the missing-result 400 (handle-tool-calls and the troubleshooting page), not the reverse case. The lesson quotes only the stand-in's status, which is acceptable.
- The stand-in's outputs and token counts (and so the 57-call, 17,000 / 900 total) were not re-measured; only the arithmetic was checked.

## Claims sheet "Could not confirm" items

| Item | Result |
|---|---|
| Real-key run | Still not done |
| Broken conversations on real APIs | Missing result: documented. Result without request: not found |
| OpenAI output has no error flag | Confirmed in the API reference field list; see Should fix 4 |
| Claude Code's loop is this loop | Docs describe phases and tools, no loop code. "Inferred" is right |
| Codex repository | `github.com/openai/codex` answers 200; code not read |
| Karpathy chapter | None cited |
| Vercel author, GitHub benchmark set | Author is Andrew Qu; GitHub says "benchmarks like SWE-Lancer and SWEbench-Verified" |

## Table

| Claim | Source | Result |
|---|---|---|
| Agents "are typically just LLMs using tools based on environmental feedback in a loop" | Building effective agents, Dec 19, 2024 | Exact |
| "it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control" | same | Exact |
| Workflows: "orchestrated through predefined code paths"; "finding the simplest solution possible" | same | Exact |
| "spent more time optimizing our tools than the overall prompt" (SWE-bench agent) | same | Exact |
| "The model never runs anything on its own…"; "a `while` loop keyed on `stop_reason`"; server tools run at Anthropic | How tool use works | Exact |
| `tool_use` (`id`, `name`, `input`) and `tool_result` (`tool_use_id`, `content`, `is_error`) shapes | Handle tool calls | Match |
| One result per request "even if the tool failed"; "limit how many retries your loop allows"; instructive errors; more-detailed `description` values | same | Exact |
| "By default, Claude may call multiple tools in a single response"; "The API doesn't prescribe an execution order" | Parallel tool use | Exact |
| Read-only safe, writes one by one | same | Qualifiers dropped (Should 2) |
| 286 tokens on Claude Haiku 5.5 (`auto`/`none`); "automatically includes a special system prompt…" | Tool use overview, Pricing | Exact |
| `claude-haiku-5-5` $0.10 / $0.50 (prompts up to 100k); `gpt-6-luna` $0.10 / $0.50 | Pricing pages; Luna model page | Match today |
| Opus 5.6 is $4 in, forty times Haiku | Anthropic pricing | Match |
| Thinking is billed as output | Anthropic thinking page; OpenAI reasoning guide | Supported |
| Cost: $0.0017 + $0.00045 ≈ $0.002; ten times ≈ two cents | arithmetic | Correct |
| Experiment 1: 1,653 and 6,619, four times; Go deeper 900, 100,775, 89%, 1 cent, 40 cents | arithmetic | Correct |
| OpenAI tool definition, `function_call` (`call_id`, `name`, string `arguments`), `function_call_output` | Function calling guide | Match |
| "count against the model's context limit and are billed as input tokens"; "injected into the system message…" | same | Exact |
| "Set a deadline and a maximum number of function calls for the whole task"; "Tell the caller why you stopped" | same | Exact |
| "The model may choose to call multiple functions in a single turn" | same | Exact |
| Strict mode | same; Anthropic strict tool use page | See Should 3 |
| Codex: "either (1)… or (2)…"; "This process repeats until…"; quadratic question and "And you would be right"; "When we get cache hits… linear rather than quadratic" | Unrolling the Codex agent loop, Jan 23, 2026, Michael Bolin | Exact |
| "Codex only appends to the list" | same | Overstated (Must 2) |
| Claude Code: "agentic loop", three phases, "layer around the model… agentic harness" | How Claude Code works | Exact |
| Labels: wire formats and both loop descriptions Documented; Claude Code mechanics Inferred; wrapper text Not public | above | Right (one cell: Should 4) |
| "non-deterministic systems… agents"; tool-description refinements | Writing effective tools for agents, Sep 11, 2025 | Supported |
| GitHub: 40 → 13 tools, four groups, +2–5 points, 190 ms and 400 ms, 94.5 / 87.5 / 69.0%, quoted behaviour sentence | GitHub blog, 2025-11-19 (company's own) | All numbers and the quote match; wording notes in Should 6 |
| Vercel: 17 tools listed, then `ExecuteCommand` and `ExecuteSQL`; 4/5 → 5/5; 274.8 → 77.4 s; ~102k → ~61k; ~12 → ~7 steps; 5 queries; both quotes | Vercel blog, 2025-12-22 (company's own) | All match; caveat attribution wrong (Must 1) |
| Module and lesson titles in "What the 40 lines leave out" and elsewhere | `PLAN.md` | Match |
| Glossary entries (11) listing this lesson | lesson and sources | No unsupported claim |
| Resources (7): titles, URLs, dates, "adds" lines | the pages | Supported |
| Catch-ups `agent-loop`, `tool-calling-basics` | lesson | Consistent: 3 calls, 1 → 6 messages, `tool_use` means nothing has run |
