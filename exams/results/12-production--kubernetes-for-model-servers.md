# Exam result: Kubernetes basics for model servers

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up cards).

**Score: 10 right, 2 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 3, 5 and 9).

1. Partly. Described the wanted state and the comparing program. What happens after a crash was not taught.
2. Right.
3. Right.
4. Right.
5. Right.
6. Right. Part (e) left out that 3 copies keep answering, which only the cell's output showed.
7. Right.
8. Right.
9. Right. Gave no time, and said the files were never run.
10. Right. All four findings.
11. Right.
12. Partly. The readiness and liveness settings were not shown, the failure of a refused start was vague, and "vLLM was not started" was missing from what was not tested.

## Changed

- Lesson: added that no command starts the servers, and what happens after a crash or a lost pod.
- Lesson: showed the readiness and liveness probes in the YAML.
- Lesson: said near the top that vLLM was not started.
- Lesson: said a refused start is tried again and the log gives the reason.
- Lesson: said that with 4 copies on 4 GPUs, 3 keep answering.
- Lesson: said the network rule only works if the cluster's network plugin enforces policies.
- Exam rubric, question 1: separated a crashed server (started again) from a lost pod (replaced). Not easier.

## Checks

- The page says that no manifest was applied and that vLLM was not started.
- The example manifest refuses an empty key, uses a private Service and has a network rule. The open variant appears only as input to the review exercise, in Python.
- Confirmed against their sources: the empty-key check in vLLM 0.36.0; the addresses the key does not protect; the shutdown timeout default; the two health addresses; the GKE taint, toleration and GPU quota. The image size and release date also match.
