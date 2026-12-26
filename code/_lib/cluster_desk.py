# Supplied for the lesson "Kubernetes basics for model servers" (12-production/kubernetes-for-model-servers).
#
# The lesson's manifests as Python dictionaries, and a few small functions that apply the DOCUMENTED rules of
# Kubernetes to them. This is not Kubernetes. No cluster is contacted and nothing is started.
# The same manifests as files: code/12-production/kubernetes-for-model-servers/. Standard library only.
import copy
import math

GUARD = 'if [ -z "$VLLM_API_KEY" ]; then echo "VLLM_API_KEY is empty, not starting" >&2; exit 1; fi'
SERVE = ("exec vllm serve mistralai/Mistral-7B-Instruct-v0.3"
         " --revision c170c708c41dac9275d15a8fff4eca08d52bab71"
         " --max-model-len 8192 --shutdown-timeout 90")

DEPLOYMENT = {
    "apiVersion": "apps/v1",
    "kind": "Deployment",
    "metadata": {"name": "chat-model"},
    "spec": {
        "replicas": 2,
        "selector": {"matchLabels": {"app": "chat-model"}},
        "strategy": {"rollingUpdate": {"maxSurge": 0, "maxUnavailable": 1}},
        "template": {
            "metadata": {"labels": {"app": "chat-model"}},
            "spec": {
                "nodeSelector": {"pool": "gpu"},
                "tolerations": [{"key": "nvidia.com/gpu", "operator": "Exists", "effect": "NoSchedule"}],
                "terminationGracePeriodSeconds": 120,
                "containers": [{
                    "name": "vllm",
                    "image": "vllm/vllm-openai:v0.36.0-x86_64",
                    "command": ["/bin/sh", "-c"],
                    "args": [GUARD + "\n" + SERVE + "\n"],
                    "env": [{"name": "VLLM_API_KEY",
                             "valueFrom": {"secretKeyRef": {"name": "chat-model-key", "key": "api-key"}}}],
                    "ports": [{"name": "http", "containerPort": 8000}],
                    "resources": {"requests": {"cpu": "4", "memory": "20Gi"},
                                  "limits": {"memory": "20Gi", "nvidia.com/gpu": 1}},
                    "startupProbe": {"httpGet": {"path": "/health", "port": "http"}, "periodSeconds": 10, "failureThreshold": 60},
                    "readinessProbe": {"httpGet": {"path": "/health", "port": "http"}, "periodSeconds": 5},
                    "livenessProbe": {"httpGet": {"path": "/health", "port": "http"}, "periodSeconds": 10, "failureThreshold": 3},
                    "volumeMounts": [{"name": "shm", "mountPath": "/dev/shm"}],
                }],
                "volumes": [{"name": "shm", "emptyDir": {"medium": "Memory", "sizeLimit": "2Gi"}}],
            },
        },
    },
}

SERVICE = {
    "apiVersion": "v1",
    "kind": "Service",
    "metadata": {"name": "chat-model"},
    "spec": {"type": "ClusterIP", "selector": {"app": "chat-model"}, "ports": [{"port": 80, "targetPort": "http"}]},
}

POLICY = {
    "apiVersion": "networking.k8s.io/v1",
    "kind": "NetworkPolicy",
    "metadata": {"name": "chat-model-only-from-gateway"},
    "spec": {
        "podSelector": {"matchLabels": {"app": "chat-model"}},
        "policyTypes": ["Ingress"],
        "ingress": [{"from": [{"podSelector": {"matchLabels": {"app": "gateway"}}}], "ports": [{"port": 8000}]}],
    },
}

# The nodes: two GPU machines from the pool, and one ordinary machine.
TAINT = {"key": "nvidia.com/gpu", "value": "present", "effect": "NoSchedule"}
NODES = [
    {"name": "gpu-1", "labels": {"pool": "gpu"}, "taints": [TAINT], "gpus": 1},
    {"name": "gpu-2", "labels": {"pool": "gpu"}, "taints": [TAINT], "gpus": 1},
    {"name": "plain-1", "labels": {"pool": "web"}, "taints": [], "gpus": 0},
]


# ---------- small readers, so that the cells stay short ----------

def pod_of(deployment):
    """The pod that a Deployment makes copies of."""
    return deployment["spec"]["template"]


def box_of(deployment):
    """Its (only) container."""
    return pod_of(deployment)["spec"]["containers"][0]


def gpus_wanted(pod):
    return sum(c.get("resources", {}).get("limits", {}).get("nvidia.com/gpu", 0) for c in pod["spec"]["containers"])


def has_labels(labels, wanted):
    """True when every wanted label is there with the same value."""
    return all(labels.get(key) == value for key, value in wanted.items())


def tolerated(taint, tolerations):
    """The documented rule: same key and same effect, and the operator is Exists or the values are equal."""
    return any(t.get("key") == taint["key"] and t.get("effect") in (None, taint["effect"])
               and (t.get("operator", "Equal") == "Exists" or t.get("value") == taint["value"]) for t in tolerations)


def changed(manifest, edit):
    """A copy with one edit, so that an experiment never changes the original."""
    new = copy.deepcopy(manifest)
    edit(new)
    return new


# ---------- working versions of what the lesson builds ----------

def why_not(pod, node, used=0):
    """The reasons why this pod cannot run on this node. An empty list means that it fits."""
    spec, reasons = pod["spec"], []
    if not has_labels(node["labels"], spec.get("nodeSelector", {})):
        reasons.append("wrong labels")
    if any(not tolerated(t, spec.get("tolerations", [])) for t in node["taints"]):
        reasons.append("taint not tolerated")
    if gpus_wanted(pod) > node["gpus"] - used:
        reasons.append("no free GPU")
    return reasons


def targets(service, pods):
    """The pods that get requests: the labels match the Service's selector, and the pod is ready."""
    return [p["name"] for p in pods if has_labels(p["labels"], service["spec"]["selector"]) and p["ready"]]


def patience(container):
    """Seconds after the start until Kubernetes kills a container that never answers its first checks."""
    probe = container.get("startupProbe") or container.get("livenessProbe")
    if probe is None:
        return math.inf
    return probe.get("initialDelaySeconds", 0) + probe.get("failureThreshold", 3) * probe.get("periodSeconds", 10)


def review(deployment, service, policy):
    """What must be fixed before anybody applies these files."""
    box, found = box_of(deployment), []
    keys = [e for e in box.get("env", []) if e["name"] == "VLLM_API_KEY"]
    if not keys or "valueFrom" not in keys[0]:
        found.append("the key does not come from a Secret")
    if '-z "$VLLM_API_KEY"' not in " ".join(box.get("args", [])):
        found.append("starts with an empty key")
    if service["spec"].get("type", "ClusterIP") != "ClusterIP":
        found.append("the Service is reachable from outside")
    if policy is None or not has_labels(pod_of(deployment)["metadata"]["labels"], policy["spec"]["podSelector"].get("matchLabels", {})):
        found.append("no NetworkPolicy covers these pods")
    if ":" not in box["image"] or box["image"].endswith(":latest"):
        found.append("the image has no fixed version")
    return found


def percent(value, total, up):
    """'25%' of 2 pods, rounded up for maxSurge and down for maxUnavailable. A number stays a number."""
    if isinstance(value, str):
        exact = int(value.rstrip("%")) * total / 100
        return math.ceil(exact) if up else math.floor(exact)
    return value


def rollout(replicas, gpus, surge="25%", unavailable="25%"):
    """A new version with one GPU per pod. Returns (finished, new pods ready, fewest pods answering at any time)."""
    surge, unavailable = percent(surge, replicas, True), percent(unavailable, replicas, False)
    old, new, fewest = replicas, 0, replicas
    while old or new < replicas:
        stop = min(old, old + new - (replicas - unavailable))              # may go: enough others answer
        if stop > 0:
            old -= stop
            fewest = min(fewest, old + new)
        start = min(replicas - new, replicas + surge - old - new, gpus - old - new)    # may come, and has a GPU
        if start <= 0 and stop <= 0:
            return False, new, fewest
        new += max(0, start)
    return True, new, fewest


# ---------- vLLM's key check, copied in its logic from v0.36.0 (register.py and authenticate.py) ----------

GUARDED = ("/v1", "/v2", "/inference", "/cohere")


def vllm_status(env, path, bearer=None):
    """The status a request gets from vLLM's Python server, as far as the key check is concerned."""
    tokens = [key for key in [env.get("VLLM_API_KEY")] if key]        # an empty key is dropped here
    if tokens and path.startswith(GUARDED) and bearer not in tokens:
        return 401
    return 200


# ---------- the widget's little cluster ----------

def walk(gpu_nodes=2, tolerates=True, labels_match=True, budget=600, load=240, key="set"):
    """Two wanted pods, from `kubectl apply` to the first answer. Returns a state for each pod and who answers."""
    states = []
    for i in range(2):
        if not tolerates or i >= gpu_nodes:
            states.append("Pending")
        elif key == "empty":
            states.append("stops: no key")
        elif load > budget:
            states.append("killed while loading")
        else:
            states.append("Ready")
    ready = states.count("Ready")
    return {"states": states, "ready": ready, "answering": ready if labels_match else 0}
