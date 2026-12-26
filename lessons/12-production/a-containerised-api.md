---
id: 12-production/a-containerised-api
title: Ship 1: a containerised API
build: The parts of an AI service that a demo leaves out: a status for every failure, a health check that answers while the model thinks, a stop that finishes replies, and an image without your key in it.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["api-request", "api-key-safety"]
widget: a-containerised-api
sources:
  - FastAPI, FastAPI in Containers | https://fastapi.tiangolo.com/deployment/docker/ | opened 2026-12-26
  - FastAPI, Concurrency and async / await | https://fastapi.tiangolo.com/async/ | opened 2026-12-26
  - Starlette, Thread Pool | https://starlette.dev/threadpool/ | opened 2026-12-26
  - Docker, Build cache invalidation | https://docs.docker.com/build/cache/invalidation/ | opened 2026-12-26
  - Docker, Build secrets | https://docs.docker.com/build/building/secrets/ | opened 2026-12-26
  - Docker, docker container stop | https://docs.docker.com/reference/cli/docker/container/stop/ | opened 2026-12-26
  - Docker, Dockerfile reference | https://docs.docker.com/reference/dockerfile/ | opened 2026-12-26
  - Docker, Building best practices | https://docs.docker.com/build/building/best-practices/ | opened 2026-12-26
  - Kubernetes, Liveness, Readiness, and Startup Probes | https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/ | opened 2026-12-26
  - Kubernetes, Pod Lifecycle | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ | opened 2026-12-26
  - Uvicorn, Settings and Server Behavior | https://uvicorn.dev/settings/ | opened 2026-12-26
  - Open Container Initiative, Image layer specification | https://github.com/opencontainers/image-spec/blob/main/layer.md | opened 2026-12-26
---

Your assistant works in a terminal, for one person. To serve others it becomes an API in a container: your code, its packages and a start command, packed so that they run the same everywhere.

You have probably shipped a web service before. Two things are different here. One request can last many seconds, because a model is writing. And the process holds a key that spends money. This lesson is about what those two change.

### What runs on this page

- **The service code runs**, in plain Python. It speaks [[ASGI|asgi]], the interface between a Python web server and a framework. FastAPI apps speak it too.
- **The model is a stand-in**: it waits, then returns one fixed sentence, or fails on request.
- **No Docker runs here.** The layers are real archives, built in memory. Build times are assumptions.
- **The FastAPI service, the Dockerfile and the GitHub Actions workflow** are under Go deeper. We wrote them from the docs. **They have not been built or run yet.**

## Predict

Your service has one endpoint, written as `async def`. Inside, it calls the model with the vendor's ordinary, non-async client. One user asks a question and the model needs 8 seconds. One second later the platform asks `GET /live`: are you alive?

<predict-q id="p-block" kind="choice">

When does it get an answer?

- At once. The server is async
- <span data-correct>After about 7 seconds, when the model is done</span>
- Never. The two requests lock each other

<div slot="reveal">

**After about 7 seconds.** An async server handles many requests on one thread. It can switch to another request only where your code says `await`. The ordinary client does not say it. It stands still and waits, and the whole server stands still with it: other users, and the health check too.

If the platform gives up after a few seconds, it restarts a healthy server in the middle of somebody's reply. You will measure this in step 2.

</div>
</predict-q>

## Play

**First box: build.** Docker builds an [[image|container-image]] step by step and keeps each result. When something changes, it repeats the first step that reads it, and everything after.

1. Keep **the code first** and change **a line of code**. How long does the build take? Now switch to **the package list first**.
2. Change **the README** with each order.

**Second box: stop.** Every release stops the old container. It gets a signal, SIGTERM, then some time, then it is killed.

3. Three replies are in progress. Which one is lost with 10 seconds? Try 30.
4. Back to 10 seconds, switch to **the shell form** and look at the request that arrives at second 5.

<ship-lab id="lab"></ship-lab>

The player shows your last stop, second by second.

<flow-player flow="stop-the-container" input-from="#lab" title="From SIGTERM to gone"></flow-player>

## The idea

<catch-up id="api-request">

In this lesson: your service receives a request like that from your users, and sends one to the vendor. It is a server on one side and a client on the other.

</catch-up>

An image is a stack of [[layers|image-layer]]. Each layer is an archive of the files that one step added or changed. A container is a running copy of the image.

The container is a sealed box, so whoever runs it can only knock on its doors and send it signals. A service that behaves well agrees on four things with the outside:

| The outside says | Your service |
|---|---|
| Here is a request | Answers with a status that tells whose fault a failure is |
| `/live`: are you alive? | Says yes if this process can answer. If not, it is **restarted** |
| `/ready`: shall I send you users? | Says yes if it can serve now. If not, it gets **no traffic**, and is left alone |
| SIGTERM: please stop | Takes nothing new, finishes its replies, and leaves |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Two health checks. Live answers no: the container is restarted. Ready answers no: it gets no traffic. Never ask the model in the live check.">
  <text x="14" y="34" font-size="21">/live says no</text>
  <path class="ink" d="M40 46 L40 66 M33 58 L40 68 L47 58"/>
  <text x="14" y="94" font-size="21">restart me</text>
  <path class="ink hl" d="M12 102 Q60 108 118 101"/>
  <text x="14" y="146" font-size="21">/ready says no</text>
  <path class="ink" d="M40 158 L40 178 M33 170 L40 180 L47 170"/>
  <text x="14" y="206" font-size="21">no traffic for now</text>
  <text x="14" y="236" font-size="15" class="soft">a restart does not fix the vendor</text>
</svg>
</figure>

<predict-q id="i-which" kind="choice">

The vendor's API is down. Your process is fine. What should `/live` say?

- <span data-correct>Yes, alive</span>
- No, the service cannot answer questions

<div slot="reveal">

**Yes.** "No" means "restart me", and a restart does not repair the vendor. You will see in Break it what a `/live` that asks the model does during an outage.

</div>
</predict-q>

A check that gets no answer in time counts as "no". While a service is stopping, `/ready` says no. `/live`, if it can still be reached, says yes: the process is still working.

How long may "finish its replies" take? That is the [[grace period|grace-period]]. A normal web request takes milliseconds, so nobody looks at the default. `docker stop` waits 10 seconds. A model's reply can take longer.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="A line in time. SIGTERM at second 0: stop taking new requests and finish replies. SIGKILL at second 10. A reply that needs 14 seconds is cut.">
  <path class="ink" d="M20 56 L420 56"/>
  <path class="ink" d="M20 46 L20 66 M270 46 L270 66"/>
  <text x="12" y="36" font-size="18">SIGTERM</text>
  <text x="236" y="36" font-size="18">SIGKILL</text>
  <text x="256" y="88" font-size="17">10 s</text>
  <text x="50" y="88" font-size="16" class="soft">finish what you have</text>
  <path class="ink hl" d="M20 108 L268 108"/>
  <path class="ink no" d="M270 108 L370 108"/>
  <text x="300" y="100" font-size="16">needs 14 s</text>
</svg>
</figure>

Think of a shop at closing time: lock the door, serve the people inside, go home. The comparison stops at the end. At SIGKILL the lights go out, whoever is still being served.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: a status for every failure

The model can be slow, or fail. Your users should learn two things: whether it was their fault, and whether to try again. They should not learn what the vendor's error said.

| Status | Meaning | Who should act |
|---|---|---|
| 422 | This request can never work | The caller fixes it |
| 502 | The server behind us failed | Try again later |
| 504 | The server behind us took too long | Try again later |

`ModelError` stands for what a vendor's SDK raises when the call fails, for example because the vendor is overloaded.

Loaded for you: `ask_model`, `ModelError`, `MAX_CHARS` (2,000), and `call`, which hands your app a request as a web server would.

<py-cell id="s1-answer" title="Step 1 · one question in, one status out" uses="ship_desk">
<script type="text/x-python" data-part="starter">
import asyncio

async def answer(body, limit=0.1):
    question = body.get("question") if isinstance(body, dict) else None
    if not isinstance(question, str) or not 0 < len(question) <= MAX_CHARS:
        return ____, {"error": f"question must be text of 1 to {MAX_CHARS} characters"}
    try:
        text = await asyncio.wait_for(ask_model(question), ____)     # give up after `limit` seconds
    except TimeoutError:
        return ____, {"error": "The model took too long. Try again."}
    except ModelError as error:
        return 502, {"error": ____}              # what may the user read?
    return 200, {"answer": text, "model": MODEL_ID}

app = make_app(answer)
for name, settings, body in [("works", {}, {"question": "May I return it?"}),
                             ("empty", {}, {"question": ""}),
                             ("slow", {"seconds": 0.5}, {"question": "May I return it?"}),
                             ("fails", {"fails": True}, {"question": "May I return it?"})]:
    set_model(**settings)
    print(name, asyncio.run(call(app, "POST", "/v1/answer", body)))
</script>
<script type="text/x-python" data-part="solution">
import asyncio

async def answer(body, limit=0.1):
    question = body.get("question") if isinstance(body, dict) else None
    if not isinstance(question, str) or not 0 < len(question) <= MAX_CHARS:
        return 422, {"error": f"question must be text of 1 to {MAX_CHARS} characters"}
    try:
        text = await asyncio.wait_for(ask_model(question), limit)     # give up after `limit` seconds
    except TimeoutError:
        return 504, {"error": "The model took too long. Try again."}
    except ModelError as error:
        return 502, {"error": "The model could not answer. Try again."}
    return 200, {"answer": text, "model": MODEL_ID}

app = make_app(answer)
for name, settings, body in [("works", {}, {"question": "May I return it?"}),
                             ("empty", {}, {"question": ""}),
                             ("slow", {"seconds": 0.5}, {"question": "May I return it?"}),
                             ("fails", {"fails": True}, {"question": "May I return it?"})]:
    set_model(**settings)
    print(name, asyncio.run(call(app, "POST", "/v1/answer", body)))
</script>
<script type="text/x-python" data-part="check">
def _ask(body, **settings):
    set_model(**settings)
    return asyncio.run(answer(body))
_s, _r = _ask({"question": "x" * 2001})
assert _s == 422, f"A question of 2,001 characters breaks our rule, so the caller must fix it: 422. You returned {_s}."
assert MODEL["calls"] == 0, "The model was called for a question that is too long. Check first: that call costs money."
_s, _r = _ask({"question": "hi"}, seconds=0.5)
assert _s == 504, f"The model needed 0.5 s and the limit is 0.1 s, so the answer is 504. You returned {_s}. Is `limit` the second argument of wait_for?"
_s, _r = _ask({"question": "hi"}, fails=True)
assert "acme" not in str(_r) and "7Qx" not in str(_r), f"You passed the vendor's error on to the user: {_r}. It names an organisation and part of a key. Write your own sentence, and send the original to your log."
assert _s == 502 and isinstance(_r["error"], str) and len(_r["error"]) > 5, "For a failed model return 502 and one sentence that the user can act on."
assert _ask({"question": "hi"})[0] == 200, "A normal question should still give 200."
</script>
<div data-hint>The table above has the numbers: a bad request is 422, too slow is 504.</div>
<div data-hint>The last gap is a sentence of your own, for example <code>"The model could not answer. Try again."</code> Do not use <code>str(error)</code>.</div>
</py-cell>

Checking first has a second use here: a 422 costs nothing. FastAPI does this check for you, from a class that describes the body.

### Step 2: do not stand still

Five questions arrive together and each takes the model 0.2 seconds. Then somebody asks `/live`. The first handler uses the ordinary client. Write the second with `ask_model`, which can be awaited.

<py-cell id="s2-loop" title="Step 2 · how long does /live wait?" uses="ship_desk">
<script type="text/x-python" data-part="starter">
import asyncio, time

async def standing(body):
    return 200, {"answer": ask_model_blocking(body["question"])}

async def waiting(body):
    return 200, {"answer": ____}                  # ask_model, and let others go first

async def live_waits(handler):
    app, start = make_app(handler), time.perf_counter()
    async def live():
        await call(app, "GET", "/live")
        return time.perf_counter() - start
    questions = [call(app, "POST", "/v1/answer", {"question": "hi"}) for _ in range(5)]
    return (await asyncio.gather(*questions, live()))[-1]

set_model(seconds=0.2)
for handler in (standing, waiting):
    print(f"{handler.__name__}: /live answered after {asyncio.run(live_waits(handler)):.1f} s")
</script>
<script type="text/x-python" data-part="solution">
import asyncio, time

async def standing(body):
    return 200, {"answer": ask_model_blocking(body["question"])}

async def waiting(body):
    return 200, {"answer": await ask_model(body["question"])}     # ask_model, and let others go first

async def live_waits(handler):
    app, start = make_app(handler), time.perf_counter()
    async def live():
        await call(app, "GET", "/live")
        return time.perf_counter() - start
    questions = [call(app, "POST", "/v1/answer", {"question": "hi"}) for _ in range(5)]
    return (await asyncio.gather(*questions, live()))[-1]

set_model(seconds=0.2)
for handler in (standing, waiting):
    print(f"{handler.__name__}: /live answered after {asyncio.run(live_waits(handler)):.1f} s")
</script>
<script type="text/x-python" data-part="check">
set_model(seconds=0.05)
_status, _reply = asyncio.run(waiting({"question": "hi"}))
assert isinstance(_reply["answer"], str), f"The answer is a {type(_reply['answer']).__name__}, not text. Without `await` you get a promise of a reply, not the reply."
_t = asyncio.run(live_waits(waiting))
assert _t < 0.15, f"/live still waited {_t:.2f} s behind five questions of 0.05 s. `ask_model_blocking` never hands over. Use `await ask_model(...)`."
</script>
<div data-hint><code>TypeError: Object of type coroutine is not JSON serializable</code> means that <code>await</code> is missing.</div>
<div data-hint><code>await ask_model(body["question"])</code></div>
</py-cell>

**1.0 seconds against 0.0.** The first server is not slow. It serves one user at a time, and nothing in its code says so. With real replies of 8 seconds, five users make a health check wait 40.

So: in `async def`, use the vendor's async client. If you only have an ordinary one, write the endpoint as plain `def`. FastAPI then runs it on a separate thread. Go deeper shows where that ends.

### Step 3: stop without cutting anyone off

SIGTERM has arrived. Say "not ready", so that no new users are sent, and give the replies in progress their time. `asyncio.wait` returns two sets: the tasks that are done, and the rest. One second of the story takes 0.02 seconds here.

<py-cell id="s3-stop" title="Step 3 · finish, then leave" uses="ship_desk">
<script type="text/x-python" data-part="starter">
import asyncio

class Service:
    def __init__(self):
        self.stopping, self.replies = False, set()

    def ready(self):
        return ____                               # 503 when stopping, else 200

    def start_reply(self, seconds):
        self.replies.add(asyncio.create_task(asyncio.sleep(seconds * SECOND)))

    async def stop(self, grace):
        ____                                      # from now on: not ready
        if not self.replies:
            return 0, 0
        done, cut = await asyncio.wait(self.replies, timeout=____)      # grace, in story seconds
        for task in cut:
            task.cancel()
        return len(done), len(cut)

async def release(grace):
    service = Service()
    for seconds in (3, 8, 14):
        service.start_reply(seconds)
    before = service.ready()
    finished, cut = await service.stop(grace)
    print(f"{grace} s: ready said {before}, then {service.ready()}. {finished} finished, {cut} cut off")

for grace in (10, 30):
    asyncio.run(release(grace))
</script>
<script type="text/x-python" data-part="solution">
import asyncio

class Service:
    def __init__(self):
        self.stopping, self.replies = False, set()

    def ready(self):
        return 503 if self.stopping else 200      # 503 when stopping, else 200

    def start_reply(self, seconds):
        self.replies.add(asyncio.create_task(asyncio.sleep(seconds * SECOND)))

    async def stop(self, grace):
        self.stopping = True                      # from now on: not ready
        if not self.replies:
            return 0, 0
        done, cut = await asyncio.wait(self.replies, timeout=grace * SECOND)      # grace, in story seconds
        for task in cut:
            task.cancel()
        return len(done), len(cut)

async def release(grace):
    service = Service()
    for seconds in (3, 8, 14):
        service.start_reply(seconds)
    before = service.ready()
    finished, cut = await service.stop(grace)
    print(f"{grace} s: ready said {before}, then {service.ready()}. {finished} finished, {cut} cut off")

for grace in (10, 30):
    asyncio.run(release(grace))
</script>
<script type="text/x-python" data-part="check">
async def _go(grace):
    s = Service()
    assert s.ready() == 200, "Before SIGTERM the service is ready: 200."
    for x in (3, 8, 14):
        s.start_reply(x)
    stop = asyncio.create_task(s.stop(grace))
    await asyncio.sleep(SECOND)
    assert s.ready() == 503, "One second after SIGTERM /ready must already say 503, while replies are still being finished. Set self.stopping = True before you wait."
    return await stop
_a = asyncio.run(_go(10))
assert _a == (2, 1), f"With 10 seconds, the replies of 3 and 8 finish and the one of 14 is cut: (2, 1). You got {_a}. The timeout is grace * SECOND."
assert asyncio.run(_go(30)) == (3, 0), "With 30 seconds all three should finish."
</script>
<div data-hint><code>503 if self.stopping else 200</code>. The second gap changes <code>self.stopping</code>.</div>
<div data-hint>The timeout is in real seconds: <code>grace * SECOND</code>. With <code>grace</code> alone, you wait far too long and nothing is cut.</div>
</py-cell>

With 10 seconds one reply is cut, and the vendor may still charge for it. The rule: **the grace period is longer than your longest reply**, and your model timeout is what limits that reply. A web server such as Uvicorn does this waiting for you. You have to give it the time.

### Step 4: a build you do not wait for

Docker reuses a step until something it reads has changed. From there on, it repeats everything. Write that rule, then put four instructions in the right order.

<py-cell id="s4-layers" title="Step 4 · which steps run again?" uses="ship_desk">
<script type="text/x-python" data-part="starter">
def rebuilt(steps, changed):
    """The steps that run again. A step is (instruction, files it reads, seconds)."""
    for i, (instruction, reads, seconds) in enumerate(steps):
        if changed in reads:
            return ____
    return []

# BASE, INSTALL, CODE and LIST are given. INSTALL reads the package list that LIST copied.
mine = [BASE, ____, ____, ____]

for changed in ("app/main.py", "requirements.txt"):
    for name, steps in (("code first", CODE_FIRST), ("mine", mine)):
        again = rebuilt(steps, changed)
        print(f"{changed:17} {name:11} {sum(s for _, _, s in again):3} s  {[i for i, _, _ in again]}")
</script>
<script type="text/x-python" data-part="solution">
def rebuilt(steps, changed):
    """The steps that run again. A step is (instruction, files it reads, seconds)."""
    for i, (instruction, reads, seconds) in enumerate(steps):
        if changed in reads:
            return steps[i:]
    return []

# BASE, INSTALL, CODE and LIST are given. INSTALL reads the package list that LIST copied.
mine = [BASE, LIST, INSTALL, CODE]

for changed in ("app/main.py", "requirements.txt"):
    for name, steps in (("code first", CODE_FIRST), ("mine", mine)):
        again = rebuilt(steps, changed)
        print(f"{changed:17} {name:11} {sum(s for _, _, s in again):3} s  {[i for i, _, _ in again]}")
</script>
<script type="text/x-python" data-part="check">
_got = rebuilt(CODE_FIRST, "app/main.py")
assert _got == CODE_FIRST[1:], f"In CODE_FIRST a changed main.py breaks step 2, and step 3 runs again after it, although it reads no changed file. You returned {_got}. The slice is steps[i:]."
assert rebuilt(CODE_FIRST, "nothing") == [], "When nothing changed, nothing runs again."
assert sorted(mine) == sorted([BASE, LIST, INSTALL, CODE]), "Use each of the four instructions once."
assert mine.index(LIST) < mine.index(INSTALL), "INSTALL reads requirements.txt, so LIST has to come before it. This build would fail."
assert mine[-1] == CODE, f"A changed line of code still costs {sum(s for _, _, s in rebuilt(mine, 'app/main.py'))} s. What changes most often goes last."
</script>
<div data-hint>The step itself and all later ones: <code>steps[i:]</code>.</div>
<div data-hint>First what changes rarely, last what changes daily: the list of packages, their installation, the code.</div>
</py-cell>

61 seconds become 1. A changed README costs 61 seconds with the code first and nothing in your order, because no step reads it. With packages changed, both take about a minute, and that is right: they have to be installed again.

## Break it

<break-it id="b1">

**Experiment 1: the deleted key.** During the build somebody needs an API key. They copy `.env` into the image, use it, and delete it in the next step. We build the three layers as real archives. A deletion is stored as an empty file with a special name.

<catch-up id="api-key-safety">

In this lesson: an image is copied to a registry and to every machine that runs it. A key in it goes to all of them.

</catch-up>

<predict-q id="b1-p" kind="choice">

The running container shows no `.env`. Can somebody who downloads the image read the key?

- No, it was deleted before the image was finished
- <span data-correct>Yes, in the second layer</span>
- Only with root access on the machine that built it

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · look inside the layers" uses="ship_desk">
<script type="text/x-python" data-part="starter">
key = "sk-demo-4417"                              # invented
image = [make_layer(add={"main.py": "print('hello')"}),
         make_layer(add={".env": f"API_KEY={key}"}),
         make_layer(remove=[".env"])]

print("in the container:", list(inside_container(image)))
for number, layer in enumerate(image, 1):
    print(f"layer {number}: {list(read_layer(layer))}, key inside: {key.encode() in layer}")
</script>
</py-cell>

<div slot="why">

**Yes, for ever.** A layer is never changed afterwards. The third layer only says "do not show `.env`". The second still holds it, and everyone who can pull the image has all three.

Setting the key with `ENV` or `ARG` is no better. Docker's docs: build arguments and environment variables "are inappropriate for passing secrets to your build, because they persist in the final image".

<figure class="hand-note">
<svg viewBox="0 0 430 130" role="img" aria-label="Wrong, crossed out: COPY .env, then RUN rm .env. Right: give the key when the container starts.">
  <text x="12" y="34" font-size="20">COPY .env … RUN rm .env</text>
  <path class="ink no" d="M8 29 L262 22"/>
  <text x="12" y="80" font-size="20">docker run -e ANTHROPIC_API_KEY</text>
  <path class="ink hl" d="M10 88 Q170 95 322 87"/>
  <text x="12" y="114" font-size="16" class="soft">the key meets the image when it starts, not before</text>
</svg>
</figure>

The model key is needed when the service runs, so give it then, from the platform's store of secrets. A key that the build itself needs, for a private package index, goes in with `RUN --mount=type=secret`. And if a key was ever in an image, replace the key. Deleting the image is not enough.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the helpful health check.** Somebody makes `/live` more thorough: it asks the model a tiny question. The vendor then has an outage of 120 seconds. You run 3 containers. Each is checked every 10 seconds, and restarted after 3 bad answers in a row, which takes 20 seconds. Meanwhile one user a second opens a **saved** answer, which needs no model.

<predict-q id="b2-p" kind="choice">

How many of those 120 users see an error, when `/live` asks the model?

- None. Saved answers need no model
- About 20
- <span data-correct>About 50</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · an outage that spreads" uses="ship_desk">
<script type="text/x-python" data-part="starter">
print("/live asks the model:   ", outage(live_calls_model=True))
print("/live asks nobody:      ", outage(live_calls_model=False))
</script>
</py-cell>

<div slot="why">

**51 of 120, and 9 restarts.** With the plain check: none and none. All three containers fail their checks at the same moments, so all three restart together, again and again. The vendor's outage has become yours, including the parts that never needed the vendor.

Kubernetes warns of this in its docs: "Incorrect implementation of liveness probes can lead to cascading failures." `/ready` has a similar trap. If it asks the model, all containers leave the traffic at once, and users get the platform's bare error page in place of your own message.

Watch the vendor with an [alert](#/l/12-production/alerts-worth-waking-for), and route around it with a [fallback](#/l/12-production/fallbacks-and-outages). Do not use a restart.

</div>
</break-it>

## In real models

What we expect to last:

- **Long requests change the defaults.** Every timeout between your user and the model was chosen for short requests. Read each one.
- **The same image everywhere.** Test, staging and production differ in settings, not in images. The model's name is a setting, and so is the [prompt version](#/l/12-production/versioning-prompts-and-models).
- **A container forgets.** It can be replaced at any moment, so a conversation kept in a Python list is gone at the next release. Keep it in a database.

<right-now checked="2026-12-26">

**The defaults that matter for long replies.** <claim-tag kind="documented"></claim-tag>

| | Default |
|---|---|
| `docker stop` | SIGKILL after 10 seconds (Linux containers). Change it with `-t` |
| Kubernetes, ending a Pod | 30 seconds |
| Uvicorn, `--timeout-graceful-shutdown` | How long it waits for replies in progress. Set it below the platform's time |
| Uvicorn, `--timeout-lame-duck` | 0 seconds. The time it still accepts requests after SIGTERM, because "a load balancer takes a few seconds to notice" |
| Docker `HEALTHCHECK` | Every 30 seconds, unhealthy after 3 failures |
| Starlette's threads for plain `def` endpoints | 40 at a time |

**The CMD line.** FastAPI's docs: "**always** use the **exec form**", the one with square brackets, "so FastAPI can shut down gracefully". The other form starts a shell first. About that form of `ENTRYPOINT`, Docker's reference says it "does not pass signals", so your program "doesn't receive a `SIGTERM`".

Versions on that day: FastAPI 0.168.5, Uvicorn 0.58.0, `python:3.14-slim` (about 44 MB to download for amd64).

Sources: [docker stop](https://docs.docker.com/reference/cli/docker/container/stop/) · [Dockerfile](https://docs.docker.com/reference/dockerfile/) · [Kubernetes](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [Uvicorn](https://uvicorn.dev/settings/) · [Starlette](https://starlette.dev/threadpool/) · [FastAPI](https://fastapi.tiangolo.com/deployment/docker/)

</right-now>

**What to do with this as an engineer**

1. Find the longest reply you allow. Set the grace period above it, in the platform **and** in the server.
2. Ask `/live` while ten slow requests are running. It should answer at once.
3. Stop a container in the middle of a reply, on purpose, before a release does it.
4. Search your image for your key.

## Go deeper

### The whole service

This is the FastAPI version of steps 1 and 2. **We have not run it.** It follows the docs of the versions above.

```python
MODEL_ID = os.environ["MODEL_ID"]             # no default: a missing setting stops the start, not a request
SERVICE_KEY = os.environ["SERVICE_KEY"]       # what our own callers send. Not the key of the model
if len(SERVICE_KEY) < 16:                      # an empty key would let in every caller who sends none
    raise SystemExit("SERVICE_KEY is too short.")
FAKE = os.environ.get("FAKE_MODEL") == "yes"  # for the smoke test. No key, no bill
client = None if FAKE else AsyncAnthropic(api_key=os.environ["ANTHROPIC_API_KEY"], timeout=25, max_retries=0)

app = FastAPI()

class Question(BaseModel):
    question: str = Field(min_length=1, max_length=2000)

def known_caller(x_service_key: str = Header("")):
    if not secrets.compare_digest(x_service_key.encode(), SERVICE_KEY.encode()):
        raise HTTPException(401, "Unknown caller.")

@app.get("/live")
async def live():
    return {}

@app.post("/v1/answer", dependencies=[Depends(known_caller)])
async def answer(body: Question):             # FastAPI answers 422 by itself when the body does not fit
    try:
        text = await ask_model(body.question)
    except (APITimeoutError, TimeoutError):   # APITimeoutError is a kind of APIError, so this comes first
        raise HTTPException(504, "The model took too long. Try again.")
    except APIError:                          # its text goes to our log, never to the user
        raise HTTPException(502, "The model could not answer. Try again.")
    return {"answer": text, "model": MODEL_ID}
```

**`known_caller` is there because every answer costs you money.** An open address on the internet is found and used by strangers. One shared key is the minimum, for calls from your own backend; never put it in a web page. Keys per team and spending limits are in [Survive 3](#/l/12-production/a-model-gateway).

Three choices to notice. The client is the **async** one, made once, so connections are reused. `timeout=25` matters because the SDK's default for an ordinary request is 10 minutes. And `max_retries=0`, because the SDK retries twice by default, and three tries of 25 seconds are 75. Where retries belong is the subject of [Survive 1](#/l/12-production/rate-limits-and-timeouts).

Two more things. The client's `timeout` limits each wait for data, not the whole reply. So `ask_model` also wraps the call in `asyncio.wait_for(…, 25)`, as step 1 did. And a missing key stops the start only because the code reads it from `os.environ`: the client alone would complain at the first question.

**One thing is missing.** This service's `/ready` always says yes, also after SIGTERM. Step 3 showed what it should do, and Uvicorn's docs advise the same: make the readiness check fail once the shutdown starts.

### The Dockerfile, line by line

```dockerfile
FROM python:3.14-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
USER 1000
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000",
     "--timeout-lame-duck", "5", "--timeout-graceful-shutdown", "30"]
```

In a real file the `CMD` stands on one line.

- **`COPY app`, not `COPY . .`** Only what is named goes in. A `.dockerignore` file with `**/.env` and `.git` in it is the second lock. Without `**/`, it would skip only a `.env` in the top folder.
- **`USER 1000`**: not root. Docker's advice: "If a service can run without privileges, use `USER`".
- **`0.0.0.0`**: listen to the outside. On `127.0.0.1` the server would hear only its own container.
- **The two times** add up to 35 seconds, and the longest reply is 25. So the platform must allow more than 35: `docker stop -t 40`, or 40 in Kubernetes, where the default is 30.

One process per container is FastAPI's advice when a platform runs several copies. The platform then counts, restarts and replaces them one by one.

### Built and tested by GitHub Actions

The build runs on a clean machine, for every push. A pretend model makes the test free and lets it run without a key.

```yaml
steps:
  - uses: actions/checkout@v7
  - name: Build
    run: docker build -t "$IMAGE" .
  - name: Start it with the pretend model
    run: |
      docker run -d --name api -p 127.0.0.1:8000:8000 -e MODEL_ID=pretend -e FAKE_MODEL=yes -e SERVICE_KEY=only-for-this-test "$IMAGE"
      for i in $(seq 30); do curl -fs localhost:8000/ready && exit 0; sleep 1; done
      docker logs api; exit 1
  - name: One good question, one bad, one stranger
    run: |
      test "$($ASK -H x-service-key:wrong -o /dev/null -w '%{http_code}' -d '{"question":"Hello?"}')" = 401
      test "$($ASK -H x-service-key:only-for-this-test -o /dev/null -w '%{http_code}' -d '{"question":"May I return it?"}')" = 200
      test "$($ASK -H x-service-key:only-for-this-test -o /dev/null -w '%{http_code}' -d '{"question":""}')" = 422
  - name: Stop it in the middle of a reply
    run: |
      $ASK -H x-service-key:only-for-this-test -d '{"question":"May I return it?"}' > reply.json &
      sleep 1
      docker stop -t 40 api
      wait
      grep '"answer"' reply.json
```

`$IMAGE` (the image's name with the commit) and `$ASK` (a `curl` command for `/v1/answer`) are set above these steps.

The last step is the one people leave out. The pretend reply takes 3 seconds and the stop comes after 1. It ends inside the 5 seconds of lame duck, so it shows that the server does not drop a reply at once. It would not catch a shell-form `CMD`, or a graceful time that is too short. The workflow stops after the test: it does not push or deploy the image. **This workflow has not run yet**, so expect to fix something. The full files are in `code/12-production/a-containerised-api/`.

This proves that the box works. Whether the **answers** are good is the job of the [eval gate and the canary](#/l/12-production/cicd-canary-and-rollback).

### Plain `def`: a good door with 40 seats

Starlette, the library under FastAPI, runs plain `def` endpoints on threads: "only 40 threads can run at the same time". For a database call of 5 ms that is plenty. For a model it is a line at the door.

<py-cell id="d1-threads" title="Exercise · request number 101" uses="ship_desk">
<script type="text/x-python" data-part="starter">
def last_start(requests, seconds, threads=40):
    """`requests` arrive together and each holds a thread for `seconds`. When does one more get a thread?"""
    return ____

for requests in (30, 40, 100):
    print(f"{requests} requests of 6 s: the next one starts after {last_start(requests, 6)} s")
</script>
<script type="text/x-python" data-part="solution">
def last_start(requests, seconds, threads=40):
    """`requests` arrive together and each holds a thread for `seconds`. When does one more get a thread?"""
    return requests // threads * seconds

for requests in (30, 40, 100):
    print(f"{requests} requests of 6 s: the next one starts after {last_start(requests, 6)} s")
</script>
<script type="text/x-python" data-part="check">
assert last_start(39, 6) == 0, f"With 39 of 40 threads busy, one is free: 0 seconds. You returned {last_start(39, 6)}. Do not round up."
assert last_start(40, 6) == 6, f"With all 40 busy, the next waits one round: 6. You returned {last_start(40, 6)}."
assert last_start(100, 6) == 12, f"100 requests fill two rounds of 40 and leave 20 in the third, so number 101 starts in the third, after 12 seconds. You returned {last_start(100, 6)}."
assert last_start(10, 6, threads=4) == 12, "Use the argument `threads`, not the number 40."
</script>
<div data-hint>How many full rounds of 40 are ahead of you? Each takes <code>seconds</code>.</div>
<div data-hint>Whole division: <code>requests // threads * seconds</code>.</div>
</py-cell>

After 100 requests, number 101 waits 12 seconds, and if `/live` is a plain `def` too, number 101 can be the health check. So: `async def` with the async client for model calls, and always `async def` for `/live`. An `async` server has no such limit, so set one yourself. Uvicorn's `--limit-concurrency` answers 503 once a number that you choose is reached, best from a [load test](#/l/12-production/load-testing). It refuses `/live` then too, so leave room for the checks.

### A tag moves. A digest does not

`support-api:latest` is a name. Tomorrow it can point to other bytes. A [[digest|image-digest]] is a fingerprint of the bytes themselves, so it can only ever mean one image.

<py-cell id="d2-digest" title="Exercise · pull, and check what you got" uses="ship_desk">
<script type="text/x-python" data-part="starter">
import hashlib

def digest(blob):
    return "sha256:" + hashlib.sha256(blob).hexdigest()

def pull(registry, tags, ref):
    """`registry` maps digest -> bytes, `tags` maps tag -> digest. `ref` is a tag or a digest."""
    name = tags.get(ref, ____)                    # a tag is looked up, a digest is itself
    blob = registry[name]
    if ____:                                      # are these the bytes we asked for?
        raise ValueError("the bytes do not match the digest")
    return blob

monday, friday = b"image built on Monday", b"image built on Friday"
registry = {digest(monday): monday, digest(friday): friday}
tags = {"api:1.4": digest(monday)}
pinned = digest(monday)
print(pull(registry, tags, "api:1.4"), pull(registry, tags, pinned))
tags["api:1.4"] = digest(friday)                  # somebody pushes again, under the same tag
print(pull(registry, tags, "api:1.4"), pull(registry, tags, pinned))
</script>
<script type="text/x-python" data-part="solution">
import hashlib

def digest(blob):
    return "sha256:" + hashlib.sha256(blob).hexdigest()

def pull(registry, tags, ref):
    """`registry` maps digest -> bytes, `tags` maps tag -> digest. `ref` is a tag or a digest."""
    name = tags.get(ref, ref)                     # a tag is looked up, a digest is itself
    blob = registry[name]
    if digest(blob) != name:                      # are these the bytes we asked for?
        raise ValueError("the bytes do not match the digest")
    return blob

monday, friday = b"image built on Monday", b"image built on Friday"
registry = {digest(monday): monday, digest(friday): friday}
tags = {"api:1.4": digest(monday)}
pinned = digest(monday)
print(pull(registry, tags, "api:1.4"), pull(registry, tags, pinned))
tags["api:1.4"] = digest(friday)                  # somebody pushes again, under the same tag
print(pull(registry, tags, "api:1.4"), pull(registry, tags, pinned))
</script>
<script type="text/x-python" data-part="check">
_a = digest(b"a")
assert pull({_a: b"a"}, {}, _a) == b"a", "A digest that is no tag stands for itself: tags.get(ref, ref)."
assert pull({_a: b"a"}, {"x": _a}, "x") == b"a", "A tag is looked up in `tags`."
try:
    pull({_a: b"something else"}, {}, _a)
except ValueError:
    pass
else:
    raise AssertionError("The registry sent other bytes under this digest and pull accepted them. Compare digest(blob) with name.")
</script>
<div data-hint><code>dict.get(key, default)</code>: when <code>ref</code> is not a tag, the name is <code>ref</code> itself.</div>
<div data-hint>Compute the fingerprint again: <code>digest(blob) != name</code>.</div>
</py-cell>

Deploy by digest, or by a tag that is never used twice, such as the commit. Then "roll back to yesterday's image" is a sentence with one meaning. It matters for the base image too: `python:3.14-slim` is a tag. Docker's docs give the price of pinning it: "you're opting out of automated security fixes". Pin, and let a bot propose the updates.

### What stays the same, what changes

| Belongs in the image | Given at the start |
|---|---|
| Code, packages, prompts if they are files in your repository | Keys |
| The default port | Model name, prompt version |
| Nothing secret, nothing per customer | Limits: timeouts, budgets, how many at once |

Fail at the start when a setting is missing. `os.environ["MODEL_ID"]` stops a bad release before it gets a user. A default would let it run with a model nobody chose.

### Common bugs

| Symptom | Cause | Fix |
|---|---|---|
| Healthy containers restart under load | An ordinary client inside `async def` blocks `/live` | Async client, or plain `def` |
| Every release breaks a few long replies | Grace period shorter than a reply | Raise it in the platform and in the server |
| Stopping always takes the full 10 seconds | The shell form of `CMD`: no SIGTERM arrives | Square brackets |
| Works on the laptop, no connection to the container | The server listens on `127.0.0.1` | `0.0.0.0` |
| Each small change takes minutes to build | The code is copied before the packages are installed | Package list first |
| Conversations vanish at random | Kept in memory, and there is more than one container | A database |
| All containers restart during a vendor outage | `/live` asks the model | Ask only this process |

### Harder exercises

1. Add a limit to `Service`: at most 20 replies in progress, then 503. Which door should show it, `/live` or `/ready`?
2. Give `outage` a `/live` that asks the model, but let the three containers be checked at different moments. How many users see an error now?
3. Run the workflow in a repository of your own and write down everything that you had to fix.

### Interview questions

**Your async service becomes unresponsive with ten users, and the processor is idle. What do you suspect?** A blocking call inside `async def`, such as an ordinary HTTP or model client. One thread serves everybody, and it stands still. Use the async client, or a plain `def` endpoint, which runs on a thread.

**What is the difference between liveness and readiness?** A failed liveness check restarts the container. A failed readiness check only stops traffic to it. So liveness asks about the process alone, and never about a vendor or a database.

**How do you release a new version without cutting replies?** Start the new containers first, from the image that was tested. The platform sends users to each one once its `/ready` says yes. Then the old ones get SIGTERM, stop taking new requests, finish what they have and exit. The grace period must exceed the longest reply, and the program must really receive the signal.

**A key was copied into an image and removed in a later step. What do you do?** Replace the key now. Layers keep it, and copies of the image exist. Then move it to a secret given at run time, or a secret mount if the build needs it.

**Why test the container with a pretend model?** It is free, needs no key and gives the same result every time, so it can run on each push. It tests the box: start, status codes, stop. Evals test the answers.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

`/live` answers late whenever somebody waits for the model. What is wrong in the code?

<div slot="answer">

A blocking model call inside `async def`. The one thread stands still. Use the async client with `await`, or a plain `def` endpoint.

</div>
</recall-q>
<recall-q id="r2">

The vendor is down. What do `/live` and `/ready` say?

<div slot="answer">

Both say yes. The process works and can still show saved answers and a clear message. A restart does not repair the vendor.

</div>
</recall-q>
<recall-q id="r3">

A key was deleted in the last step of a Dockerfile. Why is it still in the image?

<div slot="answer">

Each step is a layer, and layers are never changed. The last one only hides the file. Replace the key, and pass the new one when the container starts.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="fastapi-docker,docker-build-secrets,kubernetes-probes,uvicorn-server-behavior"></res-list>
