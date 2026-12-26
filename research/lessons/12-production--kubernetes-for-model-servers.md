# Claims sheet: 12-production/kubernetes-for-model-servers

Written 2026-12-26. All pages opened that day.

## What was and was not run

No cluster, no kubectl, no Terraform, no container. `chat-model.yaml` was read by a YAML parser, and its three documents are equal to the dictionaries in `code/_lib/cluster_desk.py`. `gpu-pool.tf` was compared with the provider's documentation by eye, not parsed. The functions in `cluster_desk.py` apply documented rules in a simplified form. The script asserts the lesson's numbers. The JavaScript copy of `walk` gave the same result as the Python for 288 settings.

## Claims

| Claim | Quote | Source |
|---|---|---|
| GPUs in limits | "GPUs are only supposed to be specified in the limits section"; "these two values must be equal" | kubernetes.io, Schedule GPUs |
| Taint rule | "A toleration "matches" a taint if the keys are the same and the effects are the same"; GPUs named as special hardware | Taints and Tolerations |
| Startup probe | "Kubernetes does not execute liveness or readiness probes until the startup probe succeeds"; "failureThreshold * periodSeconds long enough to cover the worst case startup time" | probes; Configure probes |
| Defaults 3, 10 s, 30 s | "Defaults to 3"; "The default for periodSeconds is 10s"; termination "defaults to 30 seconds" | Pod reference; probes; Pod lifecycle |
| 25% rounding | "calculated from percentage by rounding down" (maxUnavailable), "by rounding up" (maxSurge), both 25% | Deployments |
| Selector | "A Deployment's label selector is immutable after creation" | Deployments |
| ClusterIP | "only reachable from within the cluster. This is the default" | Service |
| Network policy | "By default, a pod is non-isolated for ingress; all inbound connections are allowed"; "without a controller that implements it will have no effect"; traffic from the pod's node is allowed | Network Policies |
| Secrets | "by default, stored unencrypted in the API server's underlying data store" | Secrets |
| vLLM's example | liveness: `initialDelaySeconds: 60`, `periodSeconds: 10`, no startup probe; restart loop described under Troubleshooting | docs.vllm.ai, Using Kubernetes |
| Empty key | `if tokens := [key for key in (args.api_key or [envs.VLLM_API_KEY]) if key]:` then the middleware is added | vLLM v0.36.0, serve/middleware/register.py |
| Unprotected addresses | "only for endpoints under the /v1, /v2, /inference, and /cohere path prefixes"; "Do not rely exclusively on --api-key" | docs.vllm.ai, Security |
| Service name | "please do not name the service as vllm" | docs.vllm.ai, Environment variables |
| Shutdown | `--shutdown-timeout`: "0 = abort in-flight requests … Default: 0" | docs.vllm.ai, vllm serve |
| 0.92 | "1.0 with the extensible KV cache (sized from measured memory) and 0.92 otherwise" | same |
| Version and image size | v0.36.0 published 2026-12-25; tag v0.36.0-x86_64, 10.2 GB | GitHub releases; Docker Hub |
| Model | 7,248,023,552 numbers in BF16, 14.5 GB; 32 layers, 8 key-value heads, 4,096 ÷ 32 = 128 per head; Apache 2.0 | huggingface.co, model page and config.json |
| Helm chart | startupProbe 15, 10, 60; `serviceType: ClusterIP`; `vllmApiKey.secretName: ""` | production-stack, helm/values.yaml |
| GKE | taint added "if there is at least one non-GPU node pool"; toleration added automatically; quota needed; Spot pods "only have 15 seconds to terminate" | Google Cloud, GPUs; Cluster autoscaler |
| g2-standard-8 | 8 vCPU, 32 GB, 1 L4 with 24 GB | Google Cloud, GPU machine types |
| Terraform | fields of `google_container_node_pool`, `guest_accelerator`, `taint` (`NO_SCHEDULE`); a resource removed from the configuration is destroyed | provider docs; Terraform, resource block |
| kubectl apply | deleting needs `kubectl delete` or `--prune` | kubernetes.io, Declarative config |

## Could not confirm

- vLLM also ships a front end in Rust that reads the same variable. Its handling of an empty key was not traced. The lesson speaks of "the Python server".
- That the container starts as written on a cluster. The memory request of 20 GiB is our estimate.
- The loading time of this model. The 4 minutes are an example.

## Browser list

- `<kube-lab>`: six groups of buttons in one column at 390 px, long state texts wrap in the result rows.
- Flow "apply-to-answer": five boxes in a row on wide screens, in a column on a phone, with two lines under them. Try it with a missing toleration, an empty key and 90 s: it stops at the broken stage.
- The YAML and HCL blocks scroll sideways on a phone and do not widen the page.
