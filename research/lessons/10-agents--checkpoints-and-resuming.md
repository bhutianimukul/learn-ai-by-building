# Claims sheet: 10-agents/checkpoints-and-resuming

Checked 2026-12-26. Every quote below was found in the page's text on that day.

## Our data

- `code/_lib/checkpoints.py` on top of `code/_lib/shop_world.py`. The model is a script of five replies that we wrote, and the page says so. File, shop, crashes and counts are computed.
- `widgets/checkpoints-and-resuming.js` was compared with the Python over all its inputs: 3 ways to save, 18 crash moments and no crash, 57 cases with 567 recorded moments. No difference.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Resume, not restart | "When errors occur, we can't just restart from the beginning: restarts are expensive and frustrating for users. Instead, we built systems that can resume from where the agent was when the errors occurred."; "regular checkpoints" | anthropic.com/engineering/multi-agent-research-system, 2025-06-13 |
| Runs again | "If an Activity fails to report to the server at all, it will be retried."; "Temporal recommends that Activities be idempotent." | docs.temporal.io/activity-definition, opened 2026-12-26 |
| Durability modes | "exit": "you cannot recover from system failures (like process crashes) mid-execution"; "async": "there is a small risk that LangGraph does not write checkpoints if the process crashes during execution"; "sync": "before the next step starts" | docs.langchain.com/oss/python/langgraph/checkpointers, opened 2026-12-26 |
| Unfinished tasks | "A task that started but did not finish may run again, so use idempotency keys or check existing results before writing." | docs.langchain.com/oss/python/langgraph/functional-api, opened 2026-12-26 |
| Read again after a pause | "After a long interrupt, re-read external state (price, inventory, policy) before the mutating side effect." | docs.langchain.com/oss/python/langgraph/interrupts, opened 2026-12-26 |
| Stripe keys | "Idempotency keys are up to 255 characters long."; "For API v1, Stripe automatically removes keys after they're at least 24 hours old. If you reuse a key after Stripe removes it, Stripe treats the request as new."; "Retries with the same key return the saved response" | docs.stripe.com/api/idempotent_requests, opened 2026-12-26 |
| Sessions | "Sessions persist the conversation, not the filesystem."; "Session files are local to the machine that created them."; stored as `*.jsonl` | code.claude.com/docs/en/agent-sdk/sessions, opened 2026-12-26 |

## Could not confirm

- How often real agent runs crash, or what checkpoints save. No number on the page.
- Whether a real model asked twice for the same step answers differently. The page says "may".
- `os.replace` in one step on Windows. Python's documentation promises it as a POSIX requirement: "If successful, the renaming will be an atomic operation (this is a POSIX requirement)."; "The operation may fail if src and dst are on different filesystems." (docs.python.org/3/library/os.html, opened 2026-12-26)

## Browser list

1. The cells write and swap a file in Pyodide's temporary folder, and the library calls `os.fsync`. Both must work in the worker.
2. The grid of 18 squares: one row on wide, three rows of six at 390 px. Red squares differ by the number too, not only by colour.
3. Settings and squares by keyboard. Reload keeps both choices.
4. Flow for moments 1, 11, 15 and 18 under all three settings, wide and narrow. File lines fit their box at 390 px.
5. The question in the flow stands before the new process starts.
6. Hand notes and summary note: no clipped line.
