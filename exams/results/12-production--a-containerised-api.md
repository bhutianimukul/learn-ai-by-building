# Exam result: Ship 1: a containerised API

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5, 7).

| Q | Result | Note |
|---|---|---|
| 1 | right | The lesson did not say what "overloaded" raises. Fixed |
| 2 | right | The question said six users for a wait that fits five. Fixed |
| 3 | right | |
| 4 | right | `/live` during shutdown, and a check with no answer, were not stated. Fixed |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | The cost of a README change was not in the text. Added |
| 9 | right | |
| 10 | right | |
| 11 | right | The lesson gives no run time, as intended |
| 12 | right | How a new container gets users was thin. Fixed |

## Changes

Lesson: the points in the table. Also, after checking the unrun files against the docs:

- The client `timeout` limits each wait, not the whole reply: the call is now wrapped in `asyncio.wait_for(…, 25)`.
- A missing API key would not have stopped the start: the code now reads it from `os.environ`.
- `.dockerignore` covered `.env` and `__pycache__` only in the top folder: now `**/`.
- The service's `/ready` still says yes after SIGTERM. The lesson and a code comment now say so; it is not implemented.
- The smoke test's stop step does not catch a shell-form `CMD` or a short graceful time. Said in the lesson.
- `--limit-concurrency` also refuses `/live`. Said in the lesson.
- `$IMAGE` and `$ASK` in the workflow excerpt are now explained.

Exam: question 2 now says five users. Claims sheet: five rows added.

## Checked against sources

`--timeout-lame-duck` and `--timeout-graceful-shutdown` exist in Uvicorn 0.58.0. FastAPI 0.168.5, Uvicorn 0.58.0 and anthropic 2.25.0 are on PyPI. Exec form, `docker stop` default, cache and secrets rules, Kubernetes grace period and liveness warning, and the 40 threads match their docs.

The FastAPI service, Dockerfile and workflow have still not been built or run.
