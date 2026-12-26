# Supplied for the lesson "Ship 1: a containerised API" (12-production/a-containerised-api).
#
# What is real here and what is not
#   model        a STAND-IN. It waits, then returns one fixed sentence, or fails when we tell it to. Nothing is sent
#   app, call    real ASGI, the interface between a Python web server and a framework such as FastAPI. No network:
#                call() hands the app the messages a server would hand it
#   asyncio      real, with real (short) waiting
#   layers       real tar archives with real whiteout files, built in memory. No Docker runs
#   build times  assumptions we chose: 60 s to install the packages, 1 s for each COPY
#
# Standard library only.
import asyncio
import hashlib
import io
import json
import tarfile
import time

MAX_CHARS = 2000                  # the longest question we accept
MODEL_ID = "stand-in-1"


# ---------- the stand-in model ----------

class ModelError(Exception):
    """What a vendor's SDK raises. Its text is for us, not for our users."""


MODEL = {"seconds": 0.02, "fails": False, "calls": 0}


def set_model(seconds=0.02, fails=False):
    MODEL.update(seconds=seconds, fails=fails, calls=0)


def _stand_in_says():
    if MODEL["fails"]:
        raise ModelError("529 overloaded, organisation acme-prod, key ending in 7Qx")
    return "You can return it within 30 days."


async def ask_model(question):
    """Waits without holding anybody up."""
    MODEL["calls"] += 1
    await asyncio.sleep(MODEL["seconds"])
    return _stand_in_says()


def ask_model_blocking(question):
    """The same wait, but the whole thread stands still."""
    MODEL["calls"] += 1
    time.sleep(MODEL["seconds"])
    return _stand_in_says()


# ---------- a small ASGI app, and a client for it ----------

def make_app(answer, live=lambda: 200, ready=lambda: 200):
    """An ASGI app with three doors. FastAPI builds the same kind of object, with far more in it."""
    async def app(scope, receive, send):
        door = (scope["method"], scope["path"])
        if door == ("GET", "/live"):
            status, reply = live(), {}
        elif door == ("GET", "/ready"):
            status, reply = ready(), {}
        elif door == ("POST", "/v1/answer"):
            raw = (await receive())["body"]
            try:
                body = json.loads(raw)
            except ValueError:
                body = None
            status, reply = await answer(body)
        else:
            status, reply = 404, {"error": "no such page"}
        await send({"type": "http.response.start", "status": status, "headers": [(b"content-type", b"application/json")]})
        await send({"type": "http.response.body", "body": json.dumps(reply).encode()})
    return app


async def call(app, method, path, body=None):
    """Plays the server: hands the app one request and collects its reply. Returns (status, reply)."""
    sent = []

    async def receive():
        return {"type": "http.request", "body": json.dumps(body).encode(), "more_body": False}

    async def send(message):
        sent.append(message)

    await app({"type": "http", "method": method, "path": path, "headers": []}, receive, send)
    return sent[0]["status"], json.loads(sent[1]["body"])


# ---------- building an image ----------

# (instruction, the files it reads, seconds). The seconds are assumptions.
CODE_FIRST = [
    ("FROM python:3.14-slim", ["base image"], 8),
    ("COPY . .", ["app/main.py", "requirements.txt", "README.md"], 1),
    ("RUN pip install -r requirements.txt", [], 60),
]
BASE = ("FROM python:3.14-slim", ["base image"], 8)
LIST = ("COPY requirements.txt .", ["requirements.txt"], 1)
INSTALL = ("RUN pip install -r requirements.txt", [], 60)
CODE = ("COPY app ./app", ["app/main.py"], 1)
PACKAGES_FIRST = [BASE, LIST, INSTALL, CODE]


def make_layer(add=None, remove=()):
    """One layer as it is stored: a tar archive. A removed file is an empty file named .wh.<name>."""
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w") as tar:
        for name, text in [*(add or {}).items(), *((f".wh.{name}", "") for name in remove)]:
            info = tarfile.TarInfo(name)
            info.size = len(text.encode())
            tar.addfile(info, io.BytesIO(text.encode()))
    return buffer.getvalue()


def read_layer(layer):
    with tarfile.open(fileobj=io.BytesIO(layer)) as tar:
        return {m.name: tar.extractfile(m).read().decode() for m in tar.getmembers()}


def inside_container(image):
    """The files a program in the container sees: every layer applied in order."""
    files = {}
    for layer in image:
        for name, text in read_layer(layer).items():
            if name.startswith(".wh."):
                files.pop(name[4:], None)
            else:
                files[name] = text
    return files


# ---------- an outage at the vendor ----------

def outage(live_calls_model, seconds=120, replicas=3):
    """The vendor is down for `seconds`. Every 10 s each container is asked whether it is alive. After 3 bad answers
    in a row it is restarted, which takes 20 s. Each second one user opens a saved answer, which needs no model."""
    failures, down_until, restarts, lost = [0] * replicas, [0] * replicas, 0, 0
    for now in range(1, seconds + 1):
        for i in range(replicas):
            if now % 10 == 0 and now >= down_until[i]:
                failures[i] = failures[i] + 1 if live_calls_model else 0
                if failures[i] == 3:
                    failures[i], down_until[i], restarts = 0, now + 20, restarts + 1
        if all(now < d for d in down_until):
            lost += 1
    return {"restarts": restarts, "saved answers not shown": lost}


def stop_story(hears_term, grace, longest):
    """SIGTERM is sent at second 0, SIGKILL after `grace` seconds. Replies in progress need 3, 8 and `longest` more
    seconds. At second 5 one more request arrives, and it needs 8 seconds. A process that heard the signal no longer
    takes it, so another container does. A process that did not hear it takes it, and works until it is killed."""
    replies = [3, 8, longest]
    ended = min(grace, max(replies)) if hears_term else grace
    return {"finished": sum(r <= grace for r in replies), "cut": sum(r > grace for r in replies),
            "late one": "sent elsewhere" if hears_term else "finished" if 5 + 8 <= grace else "cut", "gone at": ended}


# ---------- working versions of what the lesson builds ----------

async def answer(body, limit=0.1):
    """One question in, (status, reply) out. Never raises."""
    question = body.get("question") if isinstance(body, dict) else None
    if not isinstance(question, str) or not 0 < len(question) <= MAX_CHARS:
        return 422, {"error": f"question must be text of 1 to {MAX_CHARS} characters"}
    try:
        text = await asyncio.wait_for(ask_model(question), limit)
    except TimeoutError:
        return 504, {"error": "The model took too long. Try again."}
    except ModelError:
        return 502, {"error": "The model could not answer. Try again."}
    return 200, {"answer": text, "model": MODEL_ID}


SECOND = 0.02                     # one second of the shutdown story, in real seconds


class Service:
    """Counts the replies in progress, so that it can finish them before it stops."""

    def __init__(self):
        self.stopping, self.replies = False, set()

    def ready(self):
        return 503 if self.stopping else 200

    def start_reply(self, seconds):
        self.replies.add(asyncio.create_task(asyncio.sleep(seconds * SECOND)))

    async def stop(self, grace):
        """SIGTERM arrived. Returns (replies finished, replies cut off)."""
        self.stopping = True
        if not self.replies:
            return 0, 0
        done, cut = await asyncio.wait(self.replies, timeout=grace * SECOND)
        for task in cut:
            task.cancel()
        return len(done), len(cut)


def rebuilt(steps, changed):
    """The instructions that run again after `changed` changed."""
    for i, (_, reads, _) in enumerate(steps):
        if changed in reads:
            return steps[i:]
    return []


def last_start(requests, seconds, threads=40):
    """`requests` arrive together and each holds a thread for `seconds`. When does one more request get a thread?"""
    return requests // threads * seconds


def digest(blob):
    return "sha256:" + hashlib.sha256(blob).hexdigest()


def pull(registry, tags, ref):
    """`registry` maps digest -> bytes, `tags` maps tag -> digest. Checks what it received."""
    name = tags.get(ref, ref)
    blob = registry[name]
    if digest(blob) != name:
        raise ValueError("the bytes do not match the digest")
    return blob
