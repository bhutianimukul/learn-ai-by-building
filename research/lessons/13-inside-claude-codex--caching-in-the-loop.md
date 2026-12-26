# Claims sheet: 13-inside-claude-codex/caching-in-the-loop

Written 2026-12-26. All pages were opened on that day and the quotes were read in the page text. Neither Claude Code nor Codex was run, and no request was sent.

## Our own numbers

All computed by `code/13-inside-claude-codex/caching-in-the-loop.py`, which asserts them. The session is invented: front 18,000 tokens (tools 12,000, system 4,000, project 2,000), ten turns that add 600 to 7,800 tokens. `code/_lib/loop_cache.py` is a model of the documented rules. One request for each turn. Two marks (after the system prompt, at the end) are our choice.

- Calm $0.283, tool or system prompt at turn 6 $0.442 (+56%), project's rules $0.365, note $0.284, clock $1.659, no cache $1.327. Input only, Claude Opus 5.6.
- Break of ten minutes $0.442 (5 minutes) and $0.419 (1 hour). Calm with 1 hour $0.419.
- Turn 6 on Opus 5.6 $0.0216, Sonnet 5.6 $0.0900, Haiku 5.5 $0.0045.
- A note moved to the end on every turn: turn 7 reads 33,000 (the model in `loop_cache.py`; the check in step 4 reports it).
- Compaction pays after 20.4, 5.6 and 2.5 turns for 15,000, 100,000 and 300,000 tokens (summaries of 1,500, 3,000 and 3,000, and a request of 200 tokens: assumed).

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| An entry exists only at a mark | "Cache writes occur only at your breakpoint." | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| Twenty steps back, and the example with 15 and 35 blocks | "The system checks at most 20 positions for each breakpoint, counting the breakpoint itself as the first." and "The turn-2 entry at block 15 is one position outside the window, so there is no cache hit." | same |
| A run of tool calls is one position | "a run of consecutive `tool_use` blocks counts as one position, and so does a run of consecutive `tool_result` blocks" | same |
| Prices, multipliers, minimum of 512 tokens, four marks, first entry available after the first response begins, cache diagnostics, key order in Swift and Go | read in the tables and text of the same page | same |
| A normal turn | "On a normal turn, the prefix is the entire previous request and only the latest exchange is new. The match is exact, so a change anywhere in the prefix recomputes everything after it." | https://code.claude.com/docs/en/prompt-caching |
| Three layers, and what each action does to them | the layer table and the sections "Actions that invalidate the cache" and "Actions that keep the cache" | same |
| Compaction keeps the system layer only | "It's cached together with the conversation, so after `/compact` or automatic compaction its cache is rebuilt even if its files are unchanged." | same |
| Compaction after a break | "This is why `/compact` costs the most when you resume an old session" | same |
| Plan mode and skills | "append their instructions as conversation messages, so the cached prefix stays intact" | same |
| The usage line | "Prompt cache (main): 14 requests · 91% of input tokens from cache · …" (their example) | https://code.claude.com/docs/en/costs |
| Linear, not quadratic | "When we get cache hits, sampling the model is linear rather than quadratic." | https://openai.com/index/unrolling-the-codex-agent-loop/ (2026-01-23) |
| Codex appends changes | "When possible, we handle configuration changes that happen mid-conversation by appending a *new* message to `input` to reflect the change rather than modifying an earlier message" | same |
| Causes of misses in Codex, and the MCP order bug | "Changing the `tools` available to the model in the middle of the conversation." … "failed to enumerate the tools in a consistent order, causing cache misses" | same |
| OpenAI: 30 minutes, 1.25 times, 0.1 and 0.05 | read in the guide's tables | https://developers.openai.com/api/docs/guides/prompt-caching |
| Switching to Haiku was dearer in April | "if you're 100k tokens into a conversation with Opus … it would actually be more expensive to switch to Haiku than to have Opus answer" | https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything (2026-04-30) |
| Alerts and incidents | "we run alerts on our prompt cache hit rate and declare SEVs if they're too low" | same |
| Commands | `codex exec --json`, `codex exec resume --last`, `claude -p … --output-format json`, `--continue`, `/usage` | https://learn.chatgpt.com/docs/non-interactive-mode, https://code.claude.com/docs/en/headless, https://code.claude.com/docs/en/costs |

## Could not confirm, or our own judgement

- Where Claude Code sets its marks. Marked "inferred" on the page.
- The commands were not run. The place of `--json` after `resume --last` holds by Codex's source (`codex-rs/exec/src/cli.rs` on `main`, read 2026-12-26): the flag is global, and with `--last` the one positional argument is the prompt.
- That Haiku 5.5 is cheaper for one turn is our sum from December's prices, up to a prompt of 100,000 tokens. Above that its price list is five times higher.
- Whether Claude Code protects itself against the limit of 20 positions: not found in the docs.
- Every price can change. Review date: 2027-01-25.

## Browser list

- The ten bars at 390 px: numbers under the bars readable, no sideways scroll, focus ring visible.
- The flow at 360 units with 14 blocks (note, turn 10): letters inside the boxes.
- Slider disabled for "nothing changes" and for the clock.
- Both themes: the two bar colours differ clearly. The words "read" and "written" also stand in the text.
