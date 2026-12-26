# Claims sheet: 12-production/queues-serverless-and-always-on

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

`code/_lib/idle_desk.py`, a simulated day without random numbers. Chosen by us: 180 requests, 10 s of work, 16 answers at once, a cold start of 90 s that is billed. The script `code/12-production/queues-serverless-and-always-on.py` asserts the numbers of the lesson. The JavaScript copy gave the same results as the Python for 216 settings. No service was used or rented.

## Claims

| Claim | Quote | Source |
|---|---|---|
| H100 $4.39 on demand, $5.89 serverless | "H100 SXM … $4.39/hr"; Serverless, "H100 PRO … $5.89 /hr" | runpod.io/pricing |
| What is billed | "You're billed from when a worker starts until it fully stops, rounded up to the nearest second"; cold start: "Workers are billed during this time, including while the handler loads a model into GPU memory" | docs.runpod.io/serverless/pricing, modified 2026-12-11 |
| Pulling is not billed | "Pulling the container image and downloading a model through model caching normally happen before the worker starts running and are not billed" | same |
| Window and defaults at Runpod | "Console default: 5 seconds. REST v2 default: workers.idleTimeout is 10 seconds"; initialization timeout "default is 420 seconds" | docs.runpod.io, Endpoint settings |
| Scaling by request count | "Math.ceil((requestsInQueue + requestsInProgress) / scalerValue). Use scaler value of 1 for max responsiveness. Recommended for LLM workloads or frequent short requests." | same |
| Cloud Run, GPU start | "start in about 5 seconds"; "minimum instances are charged at the full rate even when idle" | docs.cloud.google.com, GPU support for services |
| Cloud Run, idle | "up to 15 minutes, or 10 minutes for GPUs"; pending "up to 3.5 times average startup time … or 10 seconds, whichever is greater"; then "429 error code" | About instance autoscaling |
| Cloud Run, billing | "charged for the entire lifecycle of each instance, even when there are no incoming requests" | Billing settings |
| Weights in the image | "best suited for smaller models less than 10 GB" | GPU best practices |
| Modal | "Containers boot in about one second"; ready "can range from seconds to minutes"; `scaledown_window` "defaults to 60 seconds and can be set anywhere between two seconds and sixty minutes"; "you will be billed for any resources used while the container is idle" | modal.com/docs/guide/cold-start |

The twice-the-best bound is derived in the lesson and checked for gaps from 1 to 3,600 s in the cell `d1-ratio`.

## Could not confirm

- A measured cold start for any model at any of the three providers. The lesson uses 90 s as an assumption and says so.
- How much each answer slows down when 16 share a GPU. The lesson says that its model leaves this out.
- That a client that gave up leaves its request running. The lesson says that it depends on the platform.

## Browser list

- `<idle-lab>`: buttons wrap at 390 px; the three bars show name, amount and then the bar on a phone; the awake stretches are visible in both themes.
- Flow "one-cold-request": four boxes in two rows on a phone, the two bars and three lines of text do not overlap.
- Cell `s3-cheapest` runs 30 simulated days: instant in terminal Python.
