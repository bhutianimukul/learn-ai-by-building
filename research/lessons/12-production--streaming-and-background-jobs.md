# Claims sheet: 12-production/streaming-and-background-jobs

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

`code/_lib/job_desk.py`: a real SQLite queue, a stand-in for the model's stream, and a clock that is a number. `code/12-production/streaming-and-background-jobs.py` asserts every number. The count of pieces the leaky handler lets through (103 to 105 in our runs) depends on the event loop, so the lesson says "more than 100" and the script asserts more than 90. The FastAPI code on the page was not run. The limits in "Which way for which work" are our rules of thumb and are labelled so.

## Claims

| Claim | Quote | Source |
|---|---|---|
| FastAPI SSE | "Added in FastAPI 0.135.0"; "The data field is always encoded as JSON"; a "keep alive" ping comment "every 15 seconds when there hasn't been any message"; `Cache-Control: no-cache`; `X-Accel-Buffering: no` | fastapi.tiangolo.com, Server-Sent Events |
| Resume | "When a browser reconnects after a connection drop, it sends the last received id in the Last-Event-ID header." | same |
| The name `error` | A lost connection: "Fire an event named error at the EventSource object." | html.spec.whatwg.org, 9.2 |
| BackgroundTasks | "small background tasks (like sending an email notification)"; for heavy computation "you might benefit from using other bigger tools like Celery" | fastapi.tiangolo.com, Background Tasks |
| SQS | "The default visibility timeout for a queue is 30 seconds"; "maximum limit of 12 hours"; "Implement a heartbeat mechanism to periodically extend the visibility timeout"; dead-letter queue for repeated failures | docs.aws.amazon.com, Visibility timeout |
| Celery | "the default behavior is to acknowledge the message in advance, just before it's executed"; "If your task is idempotent you can set the acks_late option" | docs.celeryq.dev, Tasks |
| OpenAI background mode | "resume the stream by passing the last event's sequence_number as starting_after"; poll while `queued` or `in_progress` | developers.openai.com, Background mode |
| Anthropic SDK | "The SDK raises a ValueError if a non-streaming request is expected to take longer than approximately 10 minutes." "Passing stream=True or overriding the timeout option at the client or request level disables this error." | platform.claude.com, Python SDK |
| SKIP LOCKED | "can be used to avoid lock contention with multiple consumers accessing a queue-like table" | postgresql.org, SELECT |
| RETURNING | "supported by SQLite since version 3.35.0" | sqlite.org |

## Could not confirm

- What a given vendor does the moment a client disconnects. The lesson says "may keep writing" and links to the streaming lesson for the billing words.
- That the FastAPI code on the page works. It was written from the docs.
- That `EventSource` sends only GET is from the standard's constructor, which has no method option. No sentence says it.

## Browser list

- `<job-lab>`: ten buttons in five groups at 390 px; the two lanes and the log agree; a striped bar means "too late".
- Flow "two-workers": the question before worker B's start accepts the shown second (30, 40, 60 or 70).
- Cells with SQLite in Pyodide: `RETURNING`, `ON CONFLICT`. `d2-fair` steps 100 jobs, well under a second in terminal Python.
