"""Supplied for the project "The assistant in production" (12-production/project-assistant-in-production).

A cell loads it with uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk", in that order.
A script imports it. Standard library only. Nothing here calls a model, and nothing was ever deployed.

  recording    the replies: SmolLM2-1.7B-Instruct, 36 questions about the invented handbook of Brindle Lockers
               (cited_runs.py). model() plays them back
  recording    TIMED: 30 other calls of the same model on a server without a GPU, each with its tokens and its
               milliseconds (the way "rag" in rag_or_not_runs.py, all on the first machine)
  estimated    tokens of the 36: characters / 4, rounded up. On the 30 timed calls this rule finds 14 in 100 too few
               tokens read, and 8 in 100 too few written
  computed     seconds of the 36: tokens read x READ_MS + tokens written x WRITE_MS. Both speeds come from TIMED
  SIMULATED    the working day, the releases and the incident: which question arrives when is drawn by a small
               random generator. No person used the service

widgets/project-assistant-in-production.js holds a copy of the simulation: change both together.
"""
import hmac
import json
import math

try:
    CASES, MUST_PASS, REFUSAL, TEXTS, cite_or_reject, failure, is_refusal, prompt_for, reply_of      # a cell loaded these
except NameError:
    from assistant_suite import CASES, MUST_PASS, REFUSAL, failure
    from cite_check import cite_or_reject
    from cited_runs import is_refusal, prompt_for, reply_of
    from handbook import TEXTS

# [tokens read, tokens written, milliseconds]
TIMED = [
    [343, 80, 17008], [341, 58, 14309], [352, 30, 11222], [321, 13, 8387], [319, 6, 7502], [327, 17, 8895],
    [349, 21, 9801], [321, 80, 16152], [321, 6, 7334], [346, 24, 10039], [340, 6, 7796], [316, 11, 7971],
    [326, 6, 7508], [338, 6, 7853], [326, 6, 7490], [340, 6, 7834], [353, 6, 8153], [344, 80, 16790],
    [320, 6, 7379], [351, 12, 8740], [326, 6, 7465], [336, 6, 7724], [345, 16, 9154], [347, 13, 8864],
    [345, 11, 8465], [351, 10, 8458], [361, 65, 15531], [366, 16, 9514], [362, 23, 10325], [361, 9, 8679],
]
PRICES = {                                   # dollars per million tokens: read, written. Vendors' pages, 2026-12-26
    "small": (0.10, 0.50),                   # Claude Haiku 5.5 (prompts up to 100,000 tokens) and GPT-6 Luna
    "large": (2.00, 10.00),                  # Claude Sonnet 5.6
}


def speeds(calls=TIMED):
    """(ms for one token read, ms for one token written): the pair with the smallest squared error on `calls`."""
    rr = sum(r * r for r, w, ms in calls)
    ww = sum(w * w for r, w, ms in calls)
    rw = sum(r * w for r, w, ms in calls)
    rt = sum(r * ms for r, w, ms in calls)
    wt = sum(w * ms for r, w, ms in calls)
    both = rr * ww - rw * rw
    return (rt * ww - wt * rw) / both, (wt * rr - rt * rw) / both


READ_MS, WRITE_MS = speeds()
BY_QUESTION = {c["question"]: c for c in CASES}
BY_CASE = {c["id"]: c for c in CASES}


def tokens(text):
    return math.ceil(len(text) / 4)


def model(question, way="norule"):
    """Plays the recorded reply to one of the 36 questions. Raises KeyError for any other question."""
    case = BY_QUESTION[question]
    prompt = prompt_for(question, [(d, TEXTS[d]) for d in case["docs"]], way)
    text = reply_of(way, case["id"])
    read, written = tokens("".join(m["content"] for m in prompt)), tokens(text)
    return {"text": text, "docs": case["docs"], "read": read, "written": written,
            "seconds": (read * READ_MS + written * WRITE_MS) / 1000}


def supported(text, docs):
    """The code check of version 3: do the words of the reply stand in the documents that the model was given?"""
    return cite_or_reject(text, {d: TEXTS[d] for d in docs}) is not None


# ---------- working versions of what the lesson builds ----------

GOOD_ENV = {"ASSISTANT_KEY": "k-9f27c1d04b6e8a35", "CHECK": "on", "RELEASE": "r1"}      # an example key, not a real one
BAD_ENV = {"ASSISTANT_KEY": "k-9f27c1d04b6e8a35", "ANSWER_CHECK": "on", "RELEASE": "r2"}     # somebody renamed a setting


def start(env):
    """Reads the settings. A service that cannot tell its callers apart must not start."""
    key = env.get("ASSISTANT_KEY", "")
    if len(key) < 16:
        raise SystemExit("ASSISTANT_KEY is missing or shorter than 16 characters. Not starting.")
    return {"key": key, "check": env.get("CHECK") == "on", "release": env.get("RELEASE", "?")}


def known_caller(app, headers):
    return hmac.compare_digest(headers.get("x-assistant-key", "").encode(), app["key"].encode())


LOG = []


def handle(app, headers, question):
    """One request. Returns (status, body) and always adds one line to LOG."""
    line = {"release": app["release"], "status": 401, "refused": None, "read": 0, "written": 0, "seconds": 0}
    if not known_caller(app, headers):
        LOG.append(line)
        return 401, {"error": "unknown caller"}
    reply = model(question)
    text = reply["text"]
    if app["check"] and not supported(text, reply["docs"]):
        text = REFUSAL
    LOG.append({**line, "status": 200, "refused": is_refusal(text),
                "read": reply["read"], "written": reply["written"], "seconds": reply["seconds"]})
    return 200, {"answer": text}


def percentile(values, p):
    """The smallest value that at least p in 100 of the values do not exceed."""
    ordered = sorted(values)
    return ordered[max(1, math.ceil(p * len(ordered) / 100)) - 1]


def report(rows, price):
    """rows: log lines with one more field, "right". Dollars are for 1,000 questions, or for 1,000 right answers."""
    dollars = sum(r["read"] * price[0] + r["written"] * price[1] for r in rows) / 1_000_000
    right = sum(r["right"] for r in rows)
    return {"p50": percentile([r["seconds"] for r in rows], 50), "p95": percentile([r["seconds"] for r in rows], 95),
            "per 1,000 questions": 1000 * dollars / len(rows), "per 1,000 right": 1000 * dollars / right,
            "right": right, "questions": len(rows)}


def ask_all(app, answer=handle):
    """Sends the 36 questions through the service. Returns the log lines, each with "right": would we send this reply?"""
    rows = []
    for case in CASES:
        _, body = answer(app, {"x-assistant-key": app["key"]}, case["question"])
        rows.append({**LOG[-1], "right": failure(case, body["answer"]) == ""})
    return rows


def signals(release):
    """What the usual charts show for the 36 questions: half of the answers come within, dollars for 1,000, refusals."""
    calls = [model(c["question"], "rule" if release == "r3" else "norule") for c in CASES]
    return {"errors": 0, "p50": percentile([c["seconds"] for c in calls], 50),
            "per 1,000": sum(c["read"] * 0.10 + c["written"] * 0.50 for c in calls) / 1000 / len(CASES),
            "refused": sum(is_refusal(says(release, c)) for c in CASES) / len(CASES)}


def alarm(rows, window=50, low=0.20, high=0.70):
    """The number of questions after which the share of refusals first leaves its band. None when it never does."""
    for n in range(window, len(rows) + 1):
        share = sum(r["refused"] for r in rows[n - window:n]) / window
        if share < low or share > high:
            return n
    return None


def ready_to_ship(answer_of):
    """The must-pass questions of version 3 that this release gets wrong. An empty list: it may take traffic."""
    return [i for i in MUST_PASS if failure(BY_CASE[i], answer_of(BY_CASE[i]["question"]))]


# ---------- the simulated day ----------

OPEN, RELEASE_AT, CLOSE = 9 * 60, 11 * 60, 17 * 60      # minutes from midnight
PER_MINUTE = 2


def clock(m):
    return f"{int(m) // 60:02}:{int(m) % 60:02}"


def random_stream(seed):
    """mulberry32: the same numbers in Python and in the page."""
    state = seed & 0xFFFFFFFF

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return draw


def says(release, case):
    """What the user reads. r1: the check is on. r2: the check is off. r3: the check is on, and a stricter prompt."""
    text = reply_of("rule" if release == "r3" else "norule", case["id"])
    return text if release == "r2" or supported(text, case["docs"]) else REFUSAL


def day(new="r2", back_at=None, seed=12):
    """A SIMULATED day, one row per question. `new` goes live at 11:00. At minute `back_at` r1 comes back."""
    draw, rows, known = random_stream(seed), [], {}
    for n in range((CLOSE - OPEN) * PER_MINUTE):
        minute = OPEN + n / PER_MINUTE
        case = CASES[int(draw() * len(CASES))]
        release = new if minute >= RELEASE_AT and (back_at is None or minute < back_at) else "r1"
        if (release, case["id"]) not in known:
            text = says(release, case)
            known[release, case["id"]] = is_refusal(text), failure(case, text)
        refused, wrong = known[release, case["id"]]
        rows.append({"minute": minute, "id": case["id"], "release": release, "status": 200, "refused": refused,
                     "failure": wrong})
    return rows


def damage(rows):
    """Of the questions that the new release answered: how many, made up, and made up where r1 would have refused."""
    hit = [r for r in rows if r["release"] != "r1"]
    made_up = [r for r in hit if r["failure"] == "makes up an answer"]
    extra = [r for r in made_up if failure(BY_CASE[r["id"]], says("r1", BY_CASE[r["id"]])) == ""]
    return {"questions": len(hit), "made up": len(made_up), "because of the release": len(extra)}


# ---------- a door for a real server ----------

def web(app, answer=handle):
    """A WSGI application, the interface between Python web servers and Python programs. Any WSGI server can run it."""
    def application(environ, start_response):
        path, method = environ.get("PATH_INFO", ""), environ.get("REQUEST_METHOD", "GET")
        if (method, path) == ("GET", "/live"):
            status, body = 200, {}
        elif (method, path) == ("POST", "/v1/answer"):
            try:
                size = int(environ.get("CONTENT_LENGTH") or 0)
                if not 0 <= size <= 10_000:   # a negative size would read without a limit
                    raise ValueError("body size")
                sent = json.loads(environ["wsgi.input"].read(size))
                question = sent["question"] if isinstance(sent, dict) else None
            except (ValueError, KeyError):
                question = None
            if not isinstance(question, str):
                status, body = 400, {"error": "send JSON with a question"}
            else:
                try:
                    status, body = answer(app, {"x-assistant-key": environ.get("HTTP_X_ASSISTANT_KEY", "")}, question)
                except KeyError:
                    status, body = 422, {"error": "this copy can only play back the 36 recorded questions"}
        else:
            status, body = 404, {"error": "no such page"}
        words = {200: "OK", 400: "Bad Request", 401: "Unauthorized", 404: "Not Found", 422: "Unprocessable Content"}
        start_response(f"{status} {words[status]}", [("Content-Type", "application/json")])
        return [json.dumps(body).encode()]
    return application
