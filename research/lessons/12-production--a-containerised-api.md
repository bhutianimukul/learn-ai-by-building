# Claims sheet: 12-production/a-containerised-api

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

`code/_lib/ship_desk.py`: a stand-in model, a small real ASGI app, real tar layers, and settings we chose (60 s to install, 1 s per COPY, checks every 10 s, 3 failures, 20 s to restart, an outage of 120 s). `code/12-production/a-containerised-api.py` asserts every number. No Docker, FastAPI or GitHub Actions was run. The folder `code/12-production/a-containerised-api/` holds the unrun service, and its README says so.

## Claims

| Claim | Quote | Source |
|---|---|---|
| ASGI is a callable with scope, receive, send | "ASGI applications should be a single async callable: coroutine application(scope, receive, send)" | asgi.readthedocs.io, specification |
| FastAPI runs plain `def` on threads | "it is run in an external threadpool that is then awaited, instead of being called directly (as it would block the server)" | fastapi.tiangolo.com/async |
| 40 threads | "The default thread pool size is only 40 tokens. This means that only 40 threads can run at the same time." | starlette.dev/threadpool |
| Exec form | "Make sure to always use the exec form of the CMD instruction"; "so FastAPI can shut down gracefully" | fastapi.tiangolo.com/deployment/docker |
| Shell form and signals | About ENTRYPOINT: "which does not pass signals ... your executable doesn't receive a SIGTERM from docker stop" | docs.docker.com, Dockerfile reference |
| docker stop | "The main process inside the container will receive SIGTERM, and after a grace period, SIGKILL"; "10 seconds for Linux containers" | docs.docker.com, docker container stop |
| Kubernetes grace period | "A Pod is granted a term to terminate gracefully, which defaults to 30 seconds" | kubernetes.io, Pod Lifecycle |
| Live and ready | "If a container fails its liveness probe more times than the configured tolerance, the kubelet restarts that container"; a failed readiness probe removes the Pod's IP address from Services | kubernetes.io, probes; Pod Lifecycle |
| Cascade | "Incorrect implementation of liveness probes can lead to cascading failures." | kubernetes.io, probes |
| Cache rule | "Once the cache is invalidated, all subsequent Dockerfile commands generate new images and the cache isn't used." | docs.docker.com, Build cache invalidation |
| Secrets | "Build arguments and environment variables are inappropriate for passing secrets to your build, because they persist in the final image." | docs.docker.com, Build secrets |
| Whiteout files | "A whiteout filename consists of the prefix .wh. plus the basename of the path to be deleted." | OCI image spec, layer.md |
| Digest | "And you're opting out of automated security fixes" | docs.docker.com, Building best practices |
| USER | "If a service can run without privileges, use USER to change to a non-root user." | same |
| HEALTHCHECK | interval 30s, retries 3 | Dockerfile reference |
| Uvicorn | `--timeout-graceful-shutdown`, `--timeout-lame-duck` default 0, `--limit-concurrency` answers 503; "A load balancer takes a few seconds to notice that a server is stopping." | uvicorn.dev, Settings; Server Behavior |
| One process per container | "you probably would want to have a single (Uvicorn) process per container" when replication is at the cluster level | fastapi.tiangolo.com/deployment/docker |
| Anthropic SDK | "By default, non-streaming requests time out after 10 minutes"; `max_retries` default 2 | platform.claude.com, Python SDK |
| Versions | FastAPI 0.168.5 (2026-12-25), Uvicorn 0.58.0 (2026-12-16), anthropic 2.25.0 (2026-12-22); python:3.14-slim amd64 43,807,302 bytes compressed | PyPI and Docker Hub APIs |
| actions/checkout v7 | v7.0.1 is the latest release | GitHub API |
| Client timeout is per wait, not a total | "The read timeout specifies the maximum duration to wait for a chunk of data to be received" | python-httpx.org, Timeouts (the SDK uses httpx2, its successor) |
| A missing key does not stop the client being made | "Could not resolve authentication method" is raised when a request is prepared | anthropic-sdk-python v2.25.0, `_client.py` |
| `.dockerignore` patterns start at the root | "`**` that matches any number of directories (including zero)"; `temp?` excludes only in the root | docs.docker.com, Build context |
| Readiness during lame duck | "Make it return an error once shutdown starts" | Uvicorn 0.58.0 docs, Server Behavior |
| `--limit-concurrency` refuses every path | the check does not look at the path | Uvicorn 0.58.0, `h11_impl.py` |

## Could not confirm

- That the FastAPI service, the image and the workflow work. They were written from the docs and never run.
- The default period and failure count of Kubernetes probes. The page did not show them clearly, so the lesson does not give them.
- That the shell form of `CMD` (not `ENTRYPOINT`) loses the signal with every base image. The lesson quotes Docker on ENTRYPOINT and FastAPI on CMD.

## Browser list

- `<ship-lab>`: both boxes at 390 px; buttons by keyboard; the two status lines are read out; both themes.
- Flow "stop-the-container": labels SIGTERM and SIGKILL do not overlap in the narrow layout with 10 s of 47; "another container" fits its dashed bar.
- Cells `s1-answer`, `s2-loop`, `s3-stop` in Pyodide: real asyncio waits and `time.sleep`. Expect 1.0 s and 0.0 s.
