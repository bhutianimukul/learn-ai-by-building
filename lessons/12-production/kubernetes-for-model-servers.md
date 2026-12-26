---
id: 12-production/kubernetes-for-model-servers
title: Scale 3: Kubernetes basics for model servers
build: The files that put a model server on a cluster: a Deployment, a Service, a network rule and a GPU node pool. You write the four rules that decide whether they work, and a review that stops an open server before anybody applies it.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["api-key-safety", "model-size-and-memory"]
widget: kubernetes-for-model-servers
sources:
  - Kubernetes, Schedule GPUs | https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/ | opened 2026-12-26
  - Kubernetes, Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/ | opened 2026-12-26
  - Kubernetes, Liveness, Readiness, and Startup Probes | https://kubernetes.io/docs/concepts/workloads/pods/probes/ | opened 2026-12-26
  - Kubernetes, Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ | opened 2026-12-26
  - Kubernetes, Service | https://kubernetes.io/docs/concepts/services-networking/service/ | opened 2026-12-26
  - Kubernetes, Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/ | opened 2026-12-26
  - vLLM, Using Kubernetes | https://docs.vllm.ai/en/latest/deployment/k8s/ | opened 2026-12-26
  - vLLM, Security | https://docs.vllm.ai/en/latest/usage/security/ | opened 2026-12-26
  - vLLM v0.36.0, source code of the key check | https://github.com/vllm-project/vllm/blob/v0.36.0/vllm/entrypoints/serve/middleware/register.py | 2026-12-25
  - vLLM production stack, Helm chart values | https://github.com/vllm-project/production-stack/blob/main/helm/values.yaml | opened 2026-12-26
  - Google Cloud, Run GPUs in GKE Standard node pools | https://docs.cloud.google.com/kubernetes-engine/docs/how-to/gpus | opened 2026-12-26
  - Terraform, google_container_node_pool | https://github.com/hashicorp/terraform-provider-google/blob/main/website/docs/r/container_node_pool.html.markdown | opened 2026-12-26
---

You have a model server in a container. It must run on two GPU machines, come back after a crash, take a new version without an outage, and be reachable by your own services only.

**Kubernetes** does this from a description. You write files that say what you want. A program in the cluster compares them with what exists, and works until both agree. For a web app you may know this already. A model server breaks three habits: it needs a special machine, it starts slowly, and there is no spare GPU lying around.

### What runs on this page

- **No cluster.** We did not run these files, neither with `kubectl` nor with Terraform. They follow the documentation, and their syntax was read by a YAML parser.
- **The rules are real.** The cells hold the same files as Python dictionaries and apply Kubernetes' documented rules to them: small functions that you complete.
- **One rule is from source code.** What vLLM does with an empty key was read in its code, version 0.36.0. We did not start vLLM.

## Predict

You copied an example. It checks the server every 10 seconds, starting 60 seconds after the container starts. After three failed checks Kubernetes restarts it. Your model needs 4 minutes to load.

<predict-q id="p-loop" kind="choice">

What do you see after an hour?

- A server that was slow to start and now works
- <span data-correct>A server that is still loading, again</span>
- An error that the model is too large

<div slot="reveal">

**Still loading.** The check gets no answer while the model loads. After about 90 seconds Kubernetes decides that the server is dead and kills it. The new one starts to load from zero. This goes on for ever.

Nothing is broken. The file just does not know that a model needs time. Step 3 fixes it.

</div>
</predict-q>

## Play

The files are correct at the start. Break one thing at a time and press Reset in between. Before you read the hint, guess the file.

1. Set the time that the checks give to **90 s**.
2. Let the pod **not** tolerate the taint. Then compare with **0** GPU machines. What looks the same?
3. Make the typing mistake in the Service. Which line turns red, and which stays green?
4. Set **1** GPU machine. Is the service down?

<kube-lab id="lab"></kube-lab>

The player walks from the file to the first answer, with your settings.

<flow-player flow="apply-to-answer" input-from="#lab" title="From apply to the first answer"></flow-player>

## The idea

Five words are enough for a start.

| Word | What it is | You know it as |
|---|---|---|
| **[[Pod|kubernetes-pod]]** | One running copy: your container and its settings | A process |
| **[[Node|node-pool]]** | A machine. A *node pool* is a group of equal ones | A server |
| **Deployment** | "Keep 2 copies of this pod" | A supervisor |
| **Service** | One stable name for all ready copies | An internal load balancer |
| **Label** | A name tag. Everything finds everything by tags | A key to join on |

<figure class="hand-note">
<svg viewBox="0 0 460 216" role="img" aria-label="A Deployment makes pods. Pods land on GPU nodes. A Service finds the pods by their label. A gateway outside calls the Service. The label is marked: it is the only link between Service and pods.">
  <text x="14" y="36" font-size="19">Deployment</text>
  <path class="ink" d="M116 30 L160 30 M151 24 L162 30 L151 36"/>
  <text x="172" y="36" font-size="19">pod  pod</text>
  <path class="ink" d="M260 30 L304 30 M295 24 L306 30 L295 36"/>
  <text x="316" y="36" font-size="19">GPU nodes</text>
  <text x="172" y="66" font-size="16">app: chat-model</text>
  <path class="ink hl" d="M170 74 Q230 81 292 73"/>
  <path class="ink" d="M226 116 L226 86 M219 96 L226 84 L233 96"/>
  <text x="172" y="140" font-size="19">Service</text>
  <path class="ink" d="M110 134 L160 134 M151 128 L162 134 L151 140"/>
  <text x="14" y="140" font-size="19">gateway</text>
  <text x="14" y="182" font-size="16" class="soft">a Service and its pods are joined by the label,</text>
  <text x="14" y="204" font-size="16" class="soft">by nothing else. a typing mistake is not an error.</text>
</svg>
</figure>

**No start command.** You apply the files, and the cluster does the starting. A server that crashes is started again. A pod that is lost leaves 1 where the file says 2, so the Deployment makes a new one.

**Placing.** A program called the scheduler looks for a node for each pod. For a GPU pod three things must fit: the node's labels, a free GPU, and the [[taint]]. A taint is a "keep off" sign on a machine. It keeps ordinary pods away from expensive nodes. Your pod carries the matching permission, a *toleration*.

**Whole GPUs only.** A pod that asks for a GPU gets all of it. Two pods need two GPUs, even if each uses a tenth.

**Three checks.** Kubernetes calls your server to learn its state. These calls are [[probes|probe]], and each answers another question.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Three probes. Startup: have you finished loading? If not in time, kill. Readiness: can you take requests now? If not, no traffic. Liveness: are you stuck? If yes, restart. The startup probe is marked, because it protects a slow model.">
  <text x="14" y="36" font-size="20">startup</text>
  <text x="124" y="36" font-size="17">finished loading?</text>
  <text x="290" y="36" font-size="16" class="soft">too late: kill it</text>
  <path class="ink hl" d="M12 45 Q180 53 420 44"/>
  <text x="14" y="92" font-size="20">readiness</text>
  <text x="124" y="92" font-size="17">can you take work?</text>
  <text x="290" y="92" font-size="16" class="soft">no: send nothing</text>
  <text x="14" y="138" font-size="20">liveness</text>
  <text x="124" y="138" font-size="17">are you stuck?</text>
  <text x="290" y="138" font-size="16" class="soft">yes: restart it</text>
  <text x="14" y="174" font-size="16" class="soft">the other two begin only when startup has passed</text>
</svg>
</figure>

<predict-q id="p-gpus" kind="number" answer="1">

Two GPU nodes with one GPU each, and one ordinary node. You ask for 3 copies. How many pods stay `Pending`, waiting for a node?

<div slot="reveal">

**1.** Two pods take the two GPUs. The third waits. The ordinary node has no GPU, so it does not help. The two that run keep working.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `DEPLOYMENT`, `SERVICE`, `POLICY` and `NODES`, the page's files as dictionaries. `pod_of(...)` gives the pod inside a Deployment and `box_of(...)` its container.

### Step 1: does the pod fit?

A pod that stays `Pending` has a reason on every node. Collect them.

<py-cell id="s1-fit" title="Step 1 · why does it not start?" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
def why_not(pod, node, used=0):
    """All reasons why this pod cannot run on this node. `used` GPUs are taken already."""
    spec, reasons = pod["spec"], []
    if not has_labels(node["labels"], spec.get("nodeSelector", {})):
        reasons.append("wrong labels")
    if any(____ for taint in node["taints"]):         # given: tolerated(taint, tolerations)
        reasons.append("taint not tolerated")
    if ____:                                          # given: gpus_wanted(pod)
        reasons.append("no free GPU")
    return reasons

pod = pod_of(DEPLOYMENT)
careless = pod_of(changed(DEPLOYMENT, lambda d: pod_of(d)["spec"].pop("tolerations")))
for node in NODES:
    print(f"{node['name']:<8} our pod: {why_not(pod, node) or 'fits'}   without a toleration: {why_not(careless, node)}")
print("gpu-1 when its GPU is taken:", why_not(pod, NODES[0], used=1))
</script>
<script type="text/x-python" data-part="solution">
def why_not(pod, node, used=0):
    """All reasons why this pod cannot run on this node. `used` GPUs are taken already."""
    spec, reasons = pod["spec"], []
    if not has_labels(node["labels"], spec.get("nodeSelector", {})):
        reasons.append("wrong labels")
    if any(not tolerated(taint, spec.get("tolerations", [])) for taint in node["taints"]):
        reasons.append("taint not tolerated")
    if gpus_wanted(pod) > node["gpus"] - used:
        reasons.append("no free GPU")
    return reasons

pod = pod_of(DEPLOYMENT)
careless = pod_of(changed(DEPLOYMENT, lambda d: pod_of(d)["spec"].pop("tolerations")))
for node in NODES:
    print(f"{node['name']:<8} our pod: {why_not(pod, node) or 'fits'}   without a toleration: {why_not(careless, node)}")
print("gpu-1 when its GPU is taken:", why_not(pod, NODES[0], used=1))
</script>
<script type="text/x-python" data-part="check">
_p = pod_of(DEPLOYMENT)
_r = why_not(_p, NODES[0])
assert "taint not tolerated" not in _r, "Our pod has the toleration, and you say the taint keeps it away. The reason applies when a taint is NOT tolerated: not tolerated(taint, spec.get('tolerations', []))."
assert _r == [], f"Our pod fits on gpu-1, so the list is empty. You returned {_r}. It wants 1 GPU, and 1 is free: wanted > free is the problem, not >=."
assert why_not(_p, NODES[0], used=1) == ["no free GPU"], "gpu-1 has one GPU. When it is taken, nothing is free: compare with node['gpus'] - used."
_c = pod_of(changed(DEPLOYMENT, lambda d: pod_of(d)["spec"].pop("tolerations")))
assert why_not(_c, NODES[0]) == ["taint not tolerated"], f"Without a toleration the GPU node refuses the pod. You returned {why_not(_c, NODES[0])}."
</script>
<div data-hint>The taint is a problem when it is not tolerated: <code>not tolerated(taint, spec.get("tolerations", []))</code>.</div>
<div data-hint>Free GPUs are <code>node["gpus"] - used</code>. The pod does not fit when it wants more than that.</div>
</py-cell>

On a real cluster `kubectl describe pod` shows such reasons in its events. Read them first. "Pending" alone can mean a missing machine, a wrong label or a forgotten toleration.

### Step 2: who gets the requests?

A Service has no list of pods. It has a selector, and takes every pod that matches it **and** is ready.

<py-cell id="s2-service" title="Step 2 · behind the Service" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
def targets(service, pods):
    wanted = service["spec"]["selector"]
    return [p["name"] for p in pods if ____]        # given: has_labels(labels, wanted)

pods = [
    {"name": "chat-1", "labels": {"app": "chat-model", "version": "7"}, "ready": True},
    {"name": "chat-2", "labels": {"app": "chat-model", "version": "8"}, "ready": False},   # still loading
    {"name": "web-1",  "labels": {"app": "web"}, "ready": True},
]
print("our Service:      ", targets(SERVICE, pods))
typo = changed(SERVICE, lambda s: s["spec"].update(selector={"app": "chat-modle"}))
print("with a typing slip:", targets(typo, pods))
</script>
<script type="text/x-python" data-part="solution">
def targets(service, pods):
    wanted = service["spec"]["selector"]
    return [p["name"] for p in pods if has_labels(p["labels"], wanted) and p["ready"]]

pods = [
    {"name": "chat-1", "labels": {"app": "chat-model", "version": "7"}, "ready": True},
    {"name": "chat-2", "labels": {"app": "chat-model", "version": "8"}, "ready": False},   # still loading
    {"name": "web-1",  "labels": {"app": "web"}, "ready": True},
]
print("our Service:      ", targets(SERVICE, pods))
typo = changed(SERVICE, lambda s: s["spec"].update(selector={"app": "chat-modle"}))
print("with a typing slip:", targets(typo, pods))
</script>
<script type="text/x-python" data-part="check">
_pods = [{"name": "a", "labels": {"app": "chat-model", "x": "1"}, "ready": True}, {"name": "b", "labels": {"app": "chat-model"}, "ready": False}, {"name": "c", "labels": {"app": "web"}, "ready": True}]
_t = targets(SERVICE, _pods)
assert "b" not in _t, "Pod b is still loading and would get requests. Add the second condition: p['ready']."
assert "c" not in _t, "Pod c belongs to another app. Its labels must match the selector: has_labels(p['labels'], wanted)."
assert _t == ["a"], f"Only pod a matches and is ready. You returned {_t}. An extra label on the pod does no harm, so do not compare the dictionaries with ==."
</script>
<div data-hint>Two conditions, joined with <code>and</code>: the labels match, and <code>p["ready"]</code>.</div>
</py-cell>

The slip gives an empty list, not an error. If every pod is green and nobody answers, compare the selector with the labels.

### Step 3: how patient is Kubernetes?

A startup probe is asked every `periodSeconds`, after `initialDelaySeconds`. When it has failed `failureThreshold` times in a row, the container is killed. Without a startup probe the liveness probe does the killing.

<py-cell id="s3-patience" title="Step 3 · time to load" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
def patience(container):
    """Seconds from the start until a container that never answers is killed."""
    probe = container.get("startupProbe") or container["livenessProbe"]
    delay = probe.get("initialDelaySeconds", 0)       # the documented defaults: 0, 10 and 3
    period = probe.get("periodSeconds", 10)
    tries = probe.get("failureThreshold", 3)
    return ____

def tries_for(load_seconds, period=10):
    """The failureThreshold for a model: twice its loading time, as a reserve."""
    return ____

example = {"livenessProbe": {"initialDelaySeconds": 60, "periodSeconds": 10}}      # vLLM's documented example
print("vLLM's example:", patience(example), "s")
print("our file:      ", patience(box_of(DEPLOYMENT)), "s")
print("a model that loads in 240 s needs failureThreshold", tries_for(240))
</script>
<script type="text/x-python" data-part="solution">
import math

def patience(container):
    """Seconds from the start until a container that never answers is killed."""
    probe = container.get("startupProbe") or container["livenessProbe"]
    delay = probe.get("initialDelaySeconds", 0)       # the documented defaults: 0, 10 and 3
    period = probe.get("periodSeconds", 10)
    tries = probe.get("failureThreshold", 3)
    return delay + tries * period

def tries_for(load_seconds, period=10):
    """The failureThreshold for a model: twice its loading time, as a reserve."""
    return math.ceil(2 * load_seconds / period)

example = {"livenessProbe": {"initialDelaySeconds": 60, "periodSeconds": 10}}      # vLLM's documented example
print("vLLM's example:", patience(example), "s")
print("our file:      ", patience(box_of(DEPLOYMENT)), "s")
print("a model that loads in 240 s needs failureThreshold", tries_for(240))
</script>
<script type="text/x-python" data-part="check">
_e = patience({"livenessProbe": {"initialDelaySeconds": 60, "periodSeconds": 10}})
assert _e != 30, "You left out the delay. The first check comes after initialDelaySeconds."
assert _e == 90, f"60 s of delay and 3 tries, 10 s apart, make 90 s. You returned {_e}. It is delay + tries * period."
assert patience({"startupProbe": {"periodSeconds": 5, "failureThreshold": 12}, "livenessProbe": {}}) == 60, "12 tries, 5 s apart: 60 s."
assert tries_for(240) != 24, "24 tries of 10 s are exactly 240 s, with no reserve. A slow disk one morning, and the pod restarts for ever. Take twice the loading time."
assert tries_for(240) == 48, f"Twice 240 s is 480 s, and a try takes 10 s: 48. You returned {tries_for(240)}."
assert tries_for(241) == 49, "Round up, or the reserve is too short: math.ceil."
</script>
<div data-hint><code>delay + tries * period</code></div>
<div data-hint>Twice the loading time, divided by the period, rounded up: <code>math.ceil(2 * load_seconds / period)</code>, with <code>import math</code>.</div>
</py-cell>

**90 seconds against 600.** The example in vLLM's documentation has no startup probe. For a small model on a fast disk it is enough. For a model that needs 4 minutes it is the loop from the start of this page.

Why not just a long delay on the liveness probe? Because then a server that hangs next week is also noticed late. The startup probe is patient once.

### Step 4: a review before anybody applies

A manifest is a program with side effects. So test it. Three rules here are about who can reach the model, because an open model server is a free GPU for strangers.

<py-cell id="s4-review" title="Step 4 · a gate for the files" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
def review(deployment, service, policy):
    box, found = box_of(deployment), []
    if '-z "$VLLM_API_KEY"' not in " ".join(box["args"]):        # -z in a shell: "is it empty?"
        found.append("starts with an empty key")
    if ____:                                                     # only the type ClusterIP stays inside
        found.append("the Service is reachable from outside")
    labels = pod_of(deployment)["metadata"]["labels"]
    if policy is None or ____:                                   # the policy must select these pods
        found.append("no NetworkPolicy covers these pods")
    if ":" not in box["image"] or box["image"].endswith(":latest"):
        found.append("the image has no fixed version")
    return found

public = changed(SERVICE, lambda s: s["spec"].update(type="LoadBalancer"))
demo = changed(DEPLOYMENT, lambda d: box_of(d).update(args=["vllm serve my-model"], image="vllm/vllm-openai:latest"))
print("our files:   ", review(DEPLOYMENT, SERVICE, POLICY))
print("a quick demo:", review(demo, public, None))
</script>
<script type="text/x-python" data-part="solution">
def review(deployment, service, policy):
    box, found = box_of(deployment), []
    if '-z "$VLLM_API_KEY"' not in " ".join(box["args"]):        # -z in a shell: "is it empty?"
        found.append("starts with an empty key")
    if service["spec"].get("type", "ClusterIP") != "ClusterIP":
        found.append("the Service is reachable from outside")
    labels = pod_of(deployment)["metadata"]["labels"]
    if policy is None or not has_labels(labels, policy["spec"]["podSelector"]["matchLabels"]):
        found.append("no NetworkPolicy covers these pods")
    if ":" not in box["image"] or box["image"].endswith(":latest"):
        found.append("the image has no fixed version")
    return found

public = changed(SERVICE, lambda s: s["spec"].update(type="LoadBalancer"))
demo = changed(DEPLOYMENT, lambda d: box_of(d).update(args=["vllm serve my-model"], image="vllm/vllm-openai:latest"))
print("our files:   ", review(DEPLOYMENT, SERVICE, POLICY))
print("a quick demo:", review(demo, public, None))
</script>
<script type="text/x-python" data-part="check">
_ok = review(DEPLOYMENT, SERVICE, POLICY)
assert _ok == [], f"The page's files should pass. You found {_ok}. A ClusterIP Service is fine, and the policy selects app: chat-model, which our pods carry."
for _kind in ("LoadBalancer", "NodePort"):
    _s = changed(SERVICE, lambda s: s["spec"].update(type=_kind))
    assert "the Service is reachable from outside" in review(DEPLOYMENT, _s, POLICY), f"A Service of type {_kind} opens a door to the outside. Report everything that is not ClusterIP."
_none = changed(SERVICE, lambda s: s["spec"].pop("type"))
try:
    _quiet = review(DEPLOYMENT, _none, POLICY)
except KeyError:
    _quiet = "a KeyError"
assert _quiet == [], f"Without a type the Service is a ClusterIP: that is the documented default. For such a file you gave {_quiet}. Use .get('type', 'ClusterIP')."
_other = changed(POLICY, lambda p: p["spec"]["podSelector"].update(matchLabels={"app": "web"}))
assert "no NetworkPolicy covers these pods" in review(DEPLOYMENT, SERVICE, _other), "A policy for app: web does not protect our pods. Compare its podSelector with the labels: not has_labels(labels, policy['spec']['podSelector']['matchLabels'])."
</script>
<div data-hint><code>service["spec"].get("type", "ClusterIP") != "ClusterIP"</code></div>
<div data-hint>The policy selects by label, as the Service does: <code>not has_labels(labels, policy["spec"]["podSelector"]["matchLabels"])</code>.</div>
</py-cell>

Run a review like this in [CI](#/l/12-production/cicd-canary-and-rollback). It takes no cluster, and it finds the mistake while it is still a line in a pull request.

## Break it

<break-it id="b1">

**Experiment 1: a new version, and no spare GPU.** Two copies run on two GPU nodes. You change the image and apply. By default Kubernetes replaces 25% at a time: it may start 25% more pods, rounded **up**, and take away 25%, rounded **down**.

<predict-q id="b1-p" kind="number" answer="0">

How many pods of the new version answer after an hour?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a rollout with two GPUs" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
for label, args in (
    ("2 copies, 2 GPUs, default      ", (2, 2)),
    ("2 copies, 3 GPUs, default      ", (2, 3)),
    ("2 copies, 2 GPUs, one goes first", (2, 2, 0, 1)),          # maxSurge 0, maxUnavailable 1
    ("4 copies, 4 GPUs, default      ", (4, 4)),
):
    finished, new, fewest = rollout(*args)
    print(f"{label:<33} finished: {finished!s:<5}  new pods: {new}  fewest answering: {fewest}")
</script>
</py-cell>

<div slot="why">

**0.** 25% of 2 is half a pod. Rounded up, one extra pod may start. Rounded down, none may go. The new pod needs a GPU, both are taken by the old ones, and those wait for the new pod. The rollout is stuck. The old version keeps answering, so nobody notices, until somebody asks why the fix does not work.

Two ways out, and each has a price. A third GPU node: nothing is lost, and you pay for the machine while it exists. Or `maxSurge: 0, maxUnavailable: 1`, as in our file: one old pod goes first, and for the minutes of a cold start **one** pod carries everything. Do that in a quiet hour. With 4 copies the default works, because 25% of 4 is a whole pod: one old pod may go, and 3 keep answering.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the Secret is there, but empty.** A script created it from a variable that was not set. vLLM reads the key from `VLLM_API_KEY`. The file has no guard. A stranger inside the network sends a request without a key.

<predict-q id="b2-p" kind="choice">

What happens?

- The server does not start
- The server answers 401, not allowed
- <span data-correct>The server answers the question</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · an empty key" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
CHAT = "/v1/chat/completions"
print("key empty, no token:            ", vllm_status({"VLLM_API_KEY": ""}, CHAT))
print("key set, no token:              ", vllm_status({"VLLM_API_KEY": "k3y"}, CHAT))
print("key set, right token:           ", vllm_status({"VLLM_API_KEY": "k3y"}, CHAT, bearer="k3y"))
print("key set, no token, /invocations:", vllm_status({"VLLM_API_KEY": "k3y"}, "/invocations"))
</script>
</py-cell>

<div slot="why">

**200: it answers.** In version 0.36.0 the Python server builds a list of keys, drops the empty ones, and adds the check only if something is left. An empty key means no check at all, and no warning in this part of the code. (`vllm_status` copies this logic. We read the code and did not start the server.)

So our container tests the variable first and stops if it is empty. A pod that restarts is seen within minutes. An open one is seen on the bill.

Now the last line. The key is right, and `/invocations` answers without it. vLLM's security page says that the key protects only addresses under `/v1`, `/v2`, `/inference` and `/cohere`, and that others, `/invocations` among them, reach the same model unprotected. Its advice: "Do not rely exclusively on `--api-key`". That is why the review also wants a private Service and a network rule.

</div>
</break-it>

## In real models

What we expect to last:

- **You describe the end, not the steps.**
- **A GPU is a whole thing.** So every plan needs an answer to "where does the new pod go?"
- **Loading time belongs in the file.**
- **Labels join everything, and a wrong one is silent.**
- **Start closed.** No key, no start.

<right-now checked="2026-12-26">

**Kubernetes' documentation**, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- GPUs "are only supposed to be specified in the `limits` section". If you also write a request, both must be equal.
- By default a pod accepts connections from everywhere: "all inbound connections are allowed". A NetworkPolicy without a network plugin that enforces it "will have no effect".
- The startup probe should cover "the worst case startup time", as `failureThreshold × periodSeconds`.

**vLLM.** Version 0.36.0 came out on 25 December 2026. Docker Hub lists its image for ordinary PC processors with 10.2 GB, so the first start on a new machine is a long download. `/health` tells only that the processes live. `/health_generate` also tries the model, and the docs suggest it for readiness, not for liveness.

**vLLM's production stack** is a Helm chart, a package of templates for such files. It adds a router in front of several engines. Its values give a model 15 + 60 × 10 = 615 seconds to start, and use a private Service. The name of the Secret with the key is empty in the defaults. Set it.

**Google's GPU nodes.** Its Kubernetes service adds the taint `nvidia.com/gpu=present:NoSchedule` by itself if the cluster also has ordinary nodes, and gives pods that ask for a GPU the toleration. Elsewhere you may have to write both. You also need a quota for GPUs before the first one starts.

Sources: [Kubernetes: GPUs](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/) · [probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) · [network policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/) · [vLLM on Kubernetes](https://docs.vllm.ai/en/latest/deployment/k8s/) · [vLLM security](https://docs.vllm.ai/en/latest/usage/security/) · [production stack](https://github.com/vllm-project/production-stack/blob/main/helm/values.yaml) · [Google Cloud](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/gpus)

</right-now>

**What to do with this as an engineer**

1. Ask whether you need this at all. For one model and one GPU, a rented machine or a [serverless endpoint](#/l/12-production/queues-serverless-and-always-on) is less work. Kubernetes pays off when a team already runs it.
2. Measure the loading time on a fresh machine, then write the startup probe.
3. Decide where the new pod goes in a rollout, and try one before the first real release.
4. Put the server behind a [gateway](#/l/12-production/a-model-gateway) that knows your callers. Its own key is the second lock, not the first.
5. Test the files in CI.

## Go deeper

### The Deployment, line by line

The whole file is `code/12-production/kubernetes-for-model-servers/chat-model.yaml`. **We did not apply it to a cluster.** The model is the one from vLLM's own example.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: chat-model
spec:
  replicas: 2
  selector:
    matchLabels: {app: chat-model}
  strategy:
    rollingUpdate: {maxSurge: 0, maxUnavailable: 1}
  template:                          # from here on: the pod
    metadata:
      labels: {app: chat-model}
    spec:
      nodeSelector: {pool: gpu}
      tolerations:
        - {key: nvidia.com/gpu, operator: Exists, effect: NoSchedule}
      terminationGracePeriodSeconds: 120
      containers:
        - name: vllm
          image: vllm/vllm-openai:v0.36.0-x86_64
          command: ["/bin/sh", "-c"]
          args:
            - |
              if [ -z "$VLLM_API_KEY" ]; then echo "VLLM_API_KEY is empty, not starting" >&2; exit 1; fi
              exec vllm serve mistralai/Mistral-7B-Instruct-v0.3 --revision c170c708… --max-model-len 8192 --shutdown-timeout 90
          env:
            - name: VLLM_API_KEY
              valueFrom:
                secretKeyRef: {name: chat-model-key, key: api-key}
          ports:
            - {name: http, containerPort: 8000}
          resources:
            requests: {cpu: "4", memory: 20Gi}
            limits: {memory: 20Gi, nvidia.com/gpu: 1}
          startupProbe:
            httpGet: {path: /health, port: http}
            periodSeconds: 10
            failureThreshold: 60
          readinessProbe:
            httpGet: {path: /health, port: http}
            periodSeconds: 5
          livenessProbe:
            httpGet: {path: /health, port: http}
            periodSeconds: 10
            failureThreshold: 3
          # the /dev/shm volume: in the file
```

| Lines | Why |
|---|---|
| `name: chat-model` | Not `vllm`. Kubernetes gives every pod variables named after the services, and vLLM's docs warn that a service called `vllm` can collide with its own `VLLM_…` settings |
| `selector` and `labels` | The Deployment finds its own pods by label too. The two must match, and the selector cannot be changed later |
| `strategy` | Experiment 1 |
| `nodeSelector`, `tolerations` | The first pulls the pod to GPU nodes. The second only lets it in. You need both |
| `image: …v0.36.0` | `latest` is another program next month |
| `args`, first line | Refuse to start with an empty key. `exec` then replaces the shell, so that the stop signal reaches vLLM. A refused start is tried again; the container's log says why |
| `--revision` | The same for the model: one commit of its files, shortened here |
| `--shutdown-timeout 90` | vLLM's default is 0: it cuts off running answers when it is stopped. Now it waits up to 90 s |
| `terminationGracePeriodSeconds: 120` | Kubernetes' default is 30 s, then it kills. It must be longer than the 90 above. See [stop without cutting anyone off](#/l/12-production/a-containerised-api) |
| `secretKeyRef` | The key comes from the cluster. If the Secret is missing, the pod does not run |
| `limits: nvidia.com/gpu: 1` | One whole GPU |
| `requests: memory` | What the scheduler reserves in ordinary memory. Too little, and the pod is killed while it loads |

The Secret is not in the file on purpose. Create it with your secrets manager. Kubernetes stores Secrets **unencrypted** by default in its own database, and what you see in base64 is not encrypted either. Never put one in Git.

### The Service and the network rule

```yaml
kind: Service
spec:
  type: ClusterIP                    # reachable inside the cluster only
  selector: {app: chat-model}
  ports:
    - {port: 80, targetPort: http}   # http is the named port of the container
---
kind: NetworkPolicy
spec:
  podSelector:
    matchLabels: {app: chat-model}   # these pods are protected
  policyTypes: [Ingress]             # for connections that come in
  ingress:
    - from:
        - podSelector:
            matchLabels: {app: gateway}
      ports:
        - {port: 8000}
```

`type: LoadBalancer` would ask the cloud for a public address in one word. Our review refuses it. As soon as one policy selects a pod, everything it does not list is closed, if the cluster's network plugin enforces policies. Here only pods with the label `app: gateway` in the same namespace get in. If you collect metrics, their collector needs a second entry. The probes still work: the node of a pod is always allowed.

### Does the model fit on the GPU?

Kubernetes counts GPUs. It does not know what fits inside. That sum is yours, and it chooses the machine.

This model has 7.25 billion numbers of 2 bytes: **14.5 GB** of weights. While it answers, the server also keeps notes for every token of every open conversation, the [[KV cache|kv-cache]]. Per token and layer these are two lists (a *key* and a *value*), each with 8 heads × 128 numbers of 2 bytes. The model has 32 layers.

<py-cell id="d1-fit" title="Exercise · how many conversations fit?" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
def conversations(gpu_gb, weights_gb, tokens, layers=32, kv_heads=8, head_size=128, share=0.92):
    """Full conversations of `tokens` tokens beside the weights. The server may use `share` of the GPU."""
    per_token = ____                                    # bytes: key and value, layers, heads, size, 2 bytes each
    free = ____ * 1e9                                   # bytes left after the weights
    return per_token, max(0, int(free // (per_token * tokens)))

for gpu, name in ((16, "16 GB"), (24, "24 GB, one L4"), (80, "80 GB, one H100")):
    per_token, fit = conversations(gpu, 14.5, 8192)
    print(f"{name:<16} {fit:>3} conversations of 8,192 tokens")
print(per_token, "bytes a token")
</script>
<script type="text/x-python" data-part="solution">
def conversations(gpu_gb, weights_gb, tokens, layers=32, kv_heads=8, head_size=128, share=0.92):
    """Full conversations of `tokens` tokens beside the weights. The server may use `share` of the GPU."""
    per_token = 2 * layers * kv_heads * head_size * 2
    free = (gpu_gb * share - weights_gb) * 1e9
    return per_token, max(0, int(free // (per_token * tokens)))

for gpu, name in ((16, "16 GB"), (24, "24 GB, one L4"), (80, "80 GB, one H100")):
    per_token, fit = conversations(gpu, 14.5, 8192)
    print(f"{name:<16} {fit:>3} conversations of 8,192 tokens")
print(per_token, "bytes a token")
</script>
<script type="text/x-python" data-part="check">
_b, _f = conversations(24, 14.5, 8192)
assert _b != 65536, "You are off by a factor of 2: there is a key AND a value, and each number takes 2 bytes. So 2 appears twice."
assert _b == 131072, f"2 x 32 x 8 x 128 x 2 = 131,072 bytes per token. You returned {_b}."
assert _f != 9, "You used all 24 GB. The server gets only `share` of the GPU: gpu_gb * share - weights_gb."
assert _f == 7, f"24 x 0.92 - 14.5 = 7.58 GB are free, and one conversation takes 1.07 GB. That is 7. You returned {_f}."
</script>
<div data-hint><code>2 * layers * kv_heads * head_size * 2</code>: the first 2 is key and value, the last is bytes.</div>
<div data-hint><code>(gpu_gb * share - weights_gb)</code> is what remains, in GB.</div>
</py-cell>

**7** full conversations on 24 GB, and none on 16 GB although the weights fit. That is a floor, not the limit in practice: most conversations are shorter than 8,192 tokens, and the server shares space between them. The 92% is a value from vLLM's documentation. Newer versions can also size this space by measuring. The working parts of the engine need some memory too, so [measure](#/l/12-production/load-testing) before you promise.

### Infrastructure as code

The GPU machines are files as well. This is **Terraform**, a tool that describes cloud resources as text. The file is `gpu-pool.tf`, next to the other one. **We did not run it either.**

```hcl
resource "google_container_node_pool" "gpu" {
  name    = "gpu"
  cluster = google_container_cluster.main.id    # a cluster you have already

  autoscaling {
    total_min_node_count = 2                    # two always there
    total_max_node_count = 3                    # one more, and no more: this is the budget
    location_policy      = "ANY"                # take a GPU in whichever zone has one
  }

  node_config {
    machine_type = "g2-standard-8"              # 8 CPUs, 32 GB, one L4 with 24 GB
    labels       = { pool = "gpu" }             # what nodeSelector looks for

    guest_accelerator {
      type  = "nvidia-l4"
      count = 1
      gpu_driver_installation_config {
        gpu_driver_version = "DEFAULT"          # Google installs the driver
      }
    }

    taint {                                     # keep other pods away
      key    = "nvidia.com/gpu"
      value  = "present"
      effect = "NO_SCHEDULE"
    }
  }
}
```

Other clouds use other words for the same five decisions: which machine, how many, which label, which taint, who installs the driver.

There are now **two** autoscalers. One changes the number of pods from your traffic: [GPU serving and autoscaling](#/l/12-production/gpu-serving-and-autoscaling) builds it. This one adds a node when a pod finds no place. Both waits add up: machine, image, weights.

Tools like this work in the same way as Kubernetes itself. They compare what you want with what is there, and make a plan. Write the plan.

<py-cell id="d2-plan" title="Exercise · wanted against actual" uses="cluster_desk">
<script type="text/x-python" data-part="starter">
def plan(wanted, actual):
    steps = [("create", name) for name in wanted if ____]
    steps += [("change", name) for name in wanted if ____]
    steps += [("delete", name) for name in actual if ____]
    return steps

wanted = {"gpu-pool": {"max": 3}, "chat-model": {"replicas": 2}, "policy": {"from": "gateway"}}
actual = {"gpu-pool": {"max": 3}, "chat-model": {"replicas": 5}, "test-server": {"public": True}}
for step in plan(wanted, actual):
    print(*step)
print("a second time:", plan(wanted, wanted))
</script>
<script type="text/x-python" data-part="solution">
def plan(wanted, actual):
    steps = [("create", name) for name in wanted if name not in actual]
    steps += [("change", name) for name in wanted if name in actual and wanted[name] != actual[name]]
    steps += [("delete", name) for name in actual if name not in wanted]
    return steps

wanted = {"gpu-pool": {"max": 3}, "chat-model": {"replicas": 2}, "policy": {"from": "gateway"}}
actual = {"gpu-pool": {"max": 3}, "chat-model": {"replicas": 5}, "test-server": {"public": True}}
for step in plan(wanted, actual):
    print(*step)
print("a second time:", plan(wanted, wanted))
</script>
<script type="text/x-python" data-part="check">
def _try(w, a):
    try:
        return plan(w, a)
    except KeyError as e:
        raise AssertionError(f"KeyError {e}: you compared something that does not exist yet. Ask `name in actual` first, then compare the values.")
assert _try({"a": 1}, {}) == [("create", "a")], f"a is wanted and missing: create it, and nothing else. You returned {_try({'a': 1}, {})}."
assert _try({"a": 1}, {"a": 2}) == [("change", "a")], "a exists with another value: change it."
assert _try({}, {"b": 1}) == [("delete", "b")], "b exists and nobody wants it: delete it."
assert _try({"a": 1}, {"a": 1}) == [], "Everything is as wanted, so the plan is empty. That is why you can apply twice without harm."
</script>
<div data-hint>Create: <code>name not in actual</code>. Delete: <code>name not in wanted</code>.</div>
<div data-hint>Change: <code>name in actual and wanted[name] != actual[name]</code>.</div>
</py-cell>

Three lessons from ten lines.

- **Applying twice is safe.** The second plan is empty.
- **Changes by hand disappear.** Somebody set 5 copies during an incident. The next apply sets 2 again. This difference between file and reality is called *drift*. If an autoscaler owns a number, leave it out of the file.
- **Read the word "delete".** A forgotten entry is an order to remove. Real tools differ here: Terraform deletes what it created and no longer finds in the files, and leaves alone what it never knew. A plain `kubectl apply` does not delete. So let a person read the plan before it runs.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| One spare GPU node | Rollouts and a broken machine cost no capacity | A GPU that is idle most of the day |
| `maxSurge: 0` | No spare needed | Half the capacity during a release, with two copies |
| Weights in the image | One thing to version | A very large image, slow on new nodes |
| Weights from a shared disk or bucket | A small image | One more part that must be up at the start |
| Cheap machines that can be taken away | A lower price | A pod may vanish at short notice. Google documents 15 seconds. Use them for work from a queue |
| The Helm chart of the vLLM stack | Router, metrics, several models | Hundreds of settings that somebody must know |

### Common bugs

| Symptom | Usual cause | First look |
|---|---|---|
| `Pending` for ever | No free GPU, a missing toleration, a wrong label, no quota | The events in `kubectl describe pod` |
| The pod restarts every few minutes and never answers | The checks are less patient than the model is slow | `startupProbe`. The log ends in the middle of loading |
| All pods ready, and callers find nobody | The selector of the Service, or a NetworkPolicy that does not list the caller | The endpoints of the Service. If it lists pods, look at the policy |
| A release hangs, the old version still answers | No free GPU for the new pod | Experiment 1 |
| Answers are cut off at every release | The server does not wait, or the grace period is too short | The two timeouts, and which is longer |
| Restarts under heavy load | The liveness check is slow when the server is busy, and Kubernetes kills it | A cheap address for liveness, more tries |
| An unknown caller on the GPU | An empty key, an open address, a public Service | The review of step 4 on the files that really run |

### Harder exercises

1. Add a rule to `review`: the grace period must be longer than `--shutdown-timeout`. Which default do you use when one is missing?
2. Extend `why_not` with ordinary memory. Our pod asks for 20 GiB. How many of them fit on a machine with 32 GB and two GPUs?
3. Change `rollout` so that one GPU node breaks in the middle. Which strategy still finishes?
4. Write the NetworkPolicy entry that lets a metrics collector in, and nobody else.

### Interview questions

**A pod with a GPU request stays Pending. What do you check?**
The events. Then for each GPU node: do its labels match, is its taint tolerated, is a GPU free? If all are taken, can the node pool grow, and is there quota?

**Why three probes for a model server?**
They answer different questions. Startup gives the model time to load, once. Readiness decides whether requests come. Liveness restarts a server that hangs. With liveness alone you choose between a loop at the start and a slow reaction later.

**How do you release a new model version with two GPUs and two copies?**
Not with the default: it waits for a third GPU. Either add a node for the release, or let one old pod go first and accept half the capacity for one cold start. Then watch the metrics before the second pod changes.

**Is vLLM's API key enough?**
No. It covers some addresses only, and in the version we read an empty key switches it off. Keep the Service private, allow only the gateway by network rule, let the container refuse an empty key, and check users in the gateway.

**When would you not use Kubernetes?**
With one model, one GPU and no team that already runs it. A single machine or a hosted endpoint has fewer parts that can fail at night.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which three things must fit before a GPU pod gets a node?

<div slot="answer">

The node's labels match the `nodeSelector`, its taint is tolerated, and a whole GPU is free. Otherwise the pod stays Pending.

</div>
</recall-q>
<recall-q id="r2" answer="90 seconds">

A liveness probe starts after 60 seconds, asks every 10, and gives up after 3 failures. There is no startup probe. How long may the model load, and what is the fix?

<div slot="answer">

About 90 seconds. Then it is killed and starts again, for ever. Add a startup probe whose period × failureThreshold is about twice the loading time.

</div>
</recall-q>
<recall-q id="r3">

What did an empty `VLLM_API_KEY` do in vLLM 0.36.0, and what are the three locks?

<div slot="answer">

It switched the key check off, so the server answered everybody. The locks: a container that refuses to start without a key, a Service of type ClusterIP, and a NetworkPolicy that lets only the gateway in.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vllm-kubernetes,vllm-security,kubernetes-gpus,kubernetes-probes,kubernetes-network-policies,gke-gpu-node-pools,vllm-stack-helm-values"></res-list>
