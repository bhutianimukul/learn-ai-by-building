"""Kubernetes basics for model servers: the lesson's rules, applied to its manifests.

Run:  python kubernetes-for-model-servers.py

This does not talk to a cluster. It needs no kubectl, no key and no GPU, only the Python standard library.
The manifests are in code/12-production/kubernetes-for-model-servers/ as files, and in code/_lib/cluster_desk.py
as Python dictionaries. The functions apply Kubernetes' documented rules to them.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. does the pod fit on the node?
  2. who gets the requests?
  3. how long does Kubernetes wait for a model?
  4. a review before anybody applies it
  5. a new version without a spare GPU
  6. a server with an empty key
  7. does the model fit on the GPU?
  8. the plan: wanted against actual
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from cluster_desk import (DEPLOYMENT, NODES, POLICY, SERVICE, box_of, changed, patience, pod_of, review, rollout, targets,
                          vllm_status, walk, why_not)


def conversations(gpu_gb, weights_gb, layers, kv_heads, head_size, tokens, share=0.92):
    """How many conversations of `tokens` tokens fit beside the weights."""
    per_token = 2 * layers * kv_heads * head_size * 2          # a key and a value, 2 bytes each number
    free = (gpu_gb * share - weights_gb) * 1e9
    return per_token, int(free // (per_token * tokens))


def plan(wanted, actual):
    """What must happen so that `actual` becomes `wanted`."""
    steps = [("create", n) for n in wanted if n not in actual]
    steps += [("change", n) for n in wanted if n in actual and wanted[n] != actual[n]]
    return steps + [("delete", n) for n in actual if n not in wanted]


def main():
    pod = pod_of(DEPLOYMENT)
    print("1. Where can the pod run?")
    for node in NODES:
        print(f"   {node['name']:<8} {why_not(pod, node) or 'fits'}")
    blind = changed(DEPLOYMENT, lambda d: pod_of(d)["spec"].pop("tolerations"))
    assert why_not(pod, NODES[0]) == [] and why_not(pod, NODES[0], used=1) == ["no free GPU"]
    assert why_not(pod, NODES[2]) == ["wrong labels", "no free GPU"]
    assert why_not(pod_of(blind), NODES[0]) == ["taint not tolerated"]

    pods = [{"name": "a", "labels": {"app": "chat-model"}, "ready": True},
            {"name": "b", "labels": {"app": "chat-model"}, "ready": False},
            {"name": "c", "labels": {"app": "chat"}, "ready": True}]
    print("2. The Service sends to:", targets(SERVICE, pods))
    assert targets(SERVICE, pods) == ["a"]

    docs = {"livenessProbe": {"initialDelaySeconds": 60, "periodSeconds": 10}}
    helm = {"startupProbe": {"initialDelaySeconds": 15, "periodSeconds": 10, "failureThreshold": 60}}
    print("3. Patience in seconds: ours", patience(box_of(DEPLOYMENT)), "- vLLM's docs example", patience(docs), "- its Helm chart", patience(helm))
    assert (patience(box_of(DEPLOYMENT)), patience(docs), patience(helm)) == (600, 90, 615)

    bad = changed(DEPLOYMENT, lambda d: box_of(d).update(args=["vllm serve my-model"], image="vllm/vllm-openai:latest"))
    public = changed(SERVICE, lambda s: s["spec"].update(type="LoadBalancer"))
    print("4. Our files:", review(DEPLOYMENT, SERVICE, POLICY), "- a quick demo:", review(bad, public, None))
    assert review(DEPLOYMENT, SERVICE, POLICY) == [] and len(review(bad, public, None)) == 4

    print("5. Rollouts (finished, new pods ready, fewest answering):")
    for args in ((2, 2), (2, 3), (2, 2, 0, 1), (4, 4)):
        print("  ", args, rollout(*args))
    assert rollout(2, 2) == (False, 0, 2) and rollout(2, 3) == (True, 2, 2) and rollout(2, 2, 0, 1) == (True, 2, 1)
    assert rollout(4, 4) == (True, 4, 3) and rollout(3, 3)[0] is False

    chat = "/v1/chat/completions"
    print("6. No bearer token: key empty", vllm_status({"VLLM_API_KEY": ""}, chat), "- key set", vllm_status({"VLLM_API_KEY": "k"}, chat),
          "- key set, /invocations", vllm_status({"VLLM_API_KEY": "k"}, "/invocations"))
    assert [vllm_status({"VLLM_API_KEY": ""}, chat), vllm_status({"VLLM_API_KEY": "k"}, chat)] == [200, 401]
    assert vllm_status({"VLLM_API_KEY": "k"}, chat, "k") == 200 and vllm_status({"VLLM_API_KEY": "k"}, "/invocations") == 200

    per_token, fit = conversations(24, 14.5, 32, 8, 128, 8192)
    print(f"7. {per_token} bytes a token, {fit} conversations of 8,192 tokens fit on 24 GB")
    assert (per_token, fit) == (131072, 7) and conversations(16, 14.5, 32, 8, 128, 8192)[1] == 0

    wanted = {"gpu-pool": {"max": 3}, "chat-model": {"replicas": 2}, "policy": {"from": "gateway"}}
    actual = {"gpu-pool": {"max": 3}, "chat-model": {"replicas": 5}, "test-server": {"public": True}}
    print("8. Plan:", plan(wanted, actual))
    assert plan(wanted, actual) == [("create", "policy"), ("change", "chat-model"), ("delete", "test-server")]

    assert walk() == {"states": ["Ready", "Ready"], "ready": 2, "answering": 2} and walk(budget=90)["ready"] == 0


if __name__ == "__main__":
    main()
