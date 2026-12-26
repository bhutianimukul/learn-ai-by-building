# Support API

The files of the lesson "Ship 1: a containerised API".

**Status on 2026-12-26: written from the docs, not built and not run.** The lesson's own script (`../a-containerised-api.py`) does run. It tests the same ideas without FastAPI and without Docker.

| File | What it is |
|---|---|
| `app/main.py` | The service: `/v1/answer`, `/live`, `/ready` |
| `Dockerfile`, `.dockerignore` | The recipe of the image, and what stays out of it |
| `requirements.txt` | Three pinned packages. Their own dependencies are not pinned: use a lock file for a real service |
| `ship.yml` | A GitHub Actions workflow that builds the image, starts it with a pretend model, asks two questions, and stops it in the middle of a reply |

To try it, put these files at the top of a repository of your own and copy `ship.yml` to `.github/workflows/`. The workflow needs no real key and spends nothing on a model.

With a real model, on a machine with Docker:

```
docker build -t support-api .
docker run -p 127.0.0.1:8000:8000 -e MODEL_ID=claude-haiku-5-5 -e ANTHROPIC_API_KEY -e SERVICE_KEY support-api
```

`-e ANTHROPIC_API_KEY` without a value passes the variable on from your shell, so the key is not in your shell history. `SERVICE_KEY` is a long random text that you choose; callers send it in the header `x-service-key`. `127.0.0.1` keeps the port on your own machine.
