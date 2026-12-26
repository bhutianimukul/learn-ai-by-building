# Claims sheet: 12-production/gpu-serving-and-autoscaling

Written 2026-12-26. All pages opened that day.

## Where the numbers come from

`code/_lib/scale_desk.py`, a simulation without random numbers. Settings we chose: 16 places per GPU, 20 s and 500 tokens per answer, 0.6 and 3 requests a second, 80% target, one GPU per 5 waiting, a look every 15 s, a 5-minute window. `code/12-production/gpu-serving-and-autoscaling.py` asserts the numbers of the lesson. The start times 921 s and 350 s are Feedly's. The JavaScript copy gave the same result as the Python for 240 settings (5 policies, 6 floors, 8 start times).

## Claims

| Claim | Quote | Source |
|---|---|---|
| vLLM metric names | "Number of requests waiting to be processed."; `vllm:kv_cache_usage_perc`, "1 means 100 percent usage"; "Number of generation tokens processed." | docs.vllm.ai, Production metrics |
| Tutorial scales on the queue | "Scale up when the queue exceeds 5 pending requests"; min 1, max 3; "Wait 360 seconds before scaling down after scaling up" | docs.vllm.ai/projects/production-stack, Autoscaling with KEDA |
| KEDA cooldown | "the KEDA cooldownPeriod only applies when scaling to 0; scaling from 1 to N replicas is handled by the Kubernetes Horizontal Pod Autoscaler" | keda.sh, ScaledObject specification |
| One value per query | "Note: query must return a vector/scalar single element response" | keda.sh, Prometheus scaler |
| A cron trigger is a moving floor | "the value set for desiredReplicas technically acts as a “dynamic” minimum replicas" | keda.sh, Cron scaler |
| Kubernetes defaults | "the default interval is 15 seconds"; tolerance "0.1 by default"; downscale stabilization "defaults to 5 minutes"; "For scaling up there is no stabilization window"; "the largest of the desired replica counts is chosen" | kubernetes.io, Horizontal Pod Autoscaling |
| Google on queue size | "Use queue size to maximize throughput and minimize cost within a certain target latency threshold"; "start with a value between 3-5" | cloud.google.com, updated 2026-12-16 |
| Google on utilisation | "Does not measure how much work is being done while the GPU is active." GPU memory "won't scale down when traffic decreases" for servers that reserve it | same |
| vLLM memory | "there are times when KV cache space is insufficient to handle all batched requests"; "preemption and recomputation can adversely affect end-to-end latency" | docs.vllm.ai, Optimization and tuning |
| Feedly | "Cold start went from 15m 21s to 5m 50s"; "Image pull alone was 10 of the 15 minutes" | feedly.com/engineering, 2026-09-02 |
| $4.39 for an H100 hour | read for the lesson build-or-buy | runpod.io/pricing, 2026-12-26 |

## Could not confirm

- That the metric `vllm:num_incoming_requests_total` exists in every version of the stack. It appears in the tutorial's scale-to-zero example, not in vLLM's own metrics page. The lesson tells the reader to check names.
- That the tutorial's `cooldownPeriod` has no effect in practice. The lesson says "going by KEDA's own page".
- Behaviour of the YAML on a cluster. Not run, and the page says so.

## Browser list

- `<scale-lab>`: buttons wrap at 390 px, both charts fill the width, axis labels do not overlap ("40: calm" and "60" on a phone), dashed line visible in both themes.
- Flow "one-rush": eight GPU boxes fit in the narrow layout, the "paid" line sits under the second row, the question at step 2 accepts the shown number.
- Cells `s4-floor` (about 15 simulated hours) and `d2-schedule` (about 20) in Pyodide: under half a second in terminal Python, a few seconds expected in the browser.
