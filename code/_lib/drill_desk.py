"""Supplied for the lesson "Break it on purpose" (12-production/incident-drill): a service that breaks in three ways.

SIMULATED. No model runs, and the clock is a number. The shop, the prices, the faults and every duration are invented:

    traffic     12 questions a minute from 10:00 to 14:00. Minutes count from midnight, so 600 is 10:00
    topics      orders 45 in 100, products 25, returns 20, invoices 10. Seven in ten arrive by chat, the rest by email
    a request   a search (4 passages of 250 tokens), then one model call. A question about an order needs two
                model calls, with the tool get_order between them
    a prompt    6,000 tokens of instructions that never change, so the vendor's cache holds them
    prices      per million tokens: $1 read, $0.10 read from the cache, $5 written
    deadline    a request that takes longer than 8 seconds is given up with a 504
    judge       every answer is graded good or bad, and the grade is always right. A real judge sees a sample, and errs

A trace is {"id", "minute", "spans"}. The spans have the shape of the lesson "Traces". Names that start with "app." are ours.
The same incident always gives the same traces. widgets/incident-drill.js holds a copy: change both together.
Standard library only.
"""

START, END = 600, 840                       # 10:00 to 14:00
PER_MINUTE = 12
PRICE = {"read": 1.0, "cached": 0.1, "written": 5.0}       # dollars per million tokens
DEADLINE_MS, TOOL_LIMIT_MS = 8000, 3000
TOPICS = (("orders", 0.45), ("products", 0.70), ("returns", 0.90), ("invoices", 1.0))      # running totals

INCIDENTS = {
    "A": {"signal": "cost", "says": "The cost page shows a jump.", "noticed": 760, "seed": 11,
          "changes": ["yesterday 16:00  app build 88", "10:30  new model version for half of the requests",
                      "11:10  new help pages in the index", "11:20  prompt v12, chat only"]},
    "B": {"signal": "good", "says": "A third customer complains about a wrong answer.", "noticed": 770, "seed": 16,
          "changes": ["yesterday 16:00  app build 88", "10:30  new model version for half of the requests",
                      "11:40  index rebuilt by the night job, late", "11:50  prompt v12, chat only"]},
    "C": {"signal": "errors", "says": "The pager: too many requests end in a 504.", "noticed": 726, "seed": 13,
          "changes": ["yesterday 16:00  app build 88", "10:30  new model version for half of the requests",
                      "11:10  new help pages in the index", "11:50  prompt v12, chat only"]},
}
FIXES = {"prompt": "back to prompt v11", "model": "back to the old model version", "index": "back to yesterday's index",
         "app": "back to app build 87"}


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


def clock(minute):
    return f"{minute // 60:02}:{minute % 60:02}"


def _versions(name, minute, fix, fix_at, channel, u):
    """Which versions serve this request: prompt, model, index, app build."""
    def live(part, since):
        return minute >= since and not (fix == part and minute >= fix_at)
    prompt = "v12" if channel == "chat" and live("prompt", 680 if name == "A" else 710) else "v11"
    model = "small-11" if u < 0.5 and live("model", 630) else "small-10"
    index = "today" if live("index", 700 if name == "B" else 670) else "yesterday"
    build = "87" if fix == "app" and minute >= fix_at else "88"
    return prompt, model, index, build


def incident(name, fix=None, fix_at=None):
    """All traces of one incident. `fix` is a key of FIXES, applied from the minute `fix_at` on."""
    draw = random_stream(INCIDENTS[name]["seed"])
    traces = []
    for number in range((END - START) * PER_MINUTE):
        minute = START + number // PER_MINUTE
        u = [draw() for _ in range(9)]                      # always nine, so a fix changes nothing before it
        topic = next(t for t, upto in TOPICS if u[0] < upto)
        channel = "chat" if u[1] < 0.7 else "email"
        prompt, model, index, build = _versions(name, minute, fix, fix_at, channel, u[2])
        slow_orders = name == "C" and 720 <= minute < 810   # the order service is busy from 12:00 to 13:30
        passages = 0 if name == "B" and index == "today" and topic == "returns" else 4
        cached = 0 if name == "A" and prompt == "v12" else 6000

        spans, now = [], 5
        root = {"name": "POST /ask", "id": 0, "parent": None, "start_ms": 0, "status": "UNSET", "attributes": {
            "app.topic": topic, "app.channel": channel, "app.prompt": prompt, "app.index": index, "app.build": build}}
        spans.append(root)

        def step(title, ms, attributes, error=None):
            nonlocal now
            s = {"name": title, "id": len(spans), "parent": 0, "start_ms": now, "end_ms": now + ms,
                 "status": "ERROR" if error else "UNSET", "attributes": attributes}
            if error:
                s["attributes"]["error.type"] = error
            spans.append(s)
            now += ms + 5

        def model_call(read, written):
            step("chat small", 300 + written * 10, {
                "gen_ai.response.model": model, "gen_ai.usage.input_tokens": read,
                "gen_ai.usage.cache_read.input_tokens": cached, "gen_ai.usage.output_tokens": written})

        step("retrieval", 80 + int(u[3] * 40), {"app.documents.returned": passages})
        read, written = 6000 + 250 * passages, 120 + int(u[4] * 80)
        found = True
        if topic == "orders":
            model_call(read, 40)
            for attempt in range(1 if build == "87" else 3):
                if slow_orders:
                    step("execute_tool get_order", TOOL_LIMIT_MS, {"app.attempt": attempt + 1}, "TimeoutError")
                    found = False
                else:
                    step("execute_tool get_order", 150 + int(u[5] * 100), {"app.attempt": attempt + 1})
                    break
            read += 100
        if now <= DEADLINE_MS:
            model_call(read, written)
        root["end_ms"] = min(now, DEADLINE_MS)
        failed = now > DEADLINE_MS or u[6] < 0.004          # a few requests always fail
        root["attributes"]["http.response.status_code"] = 504 if failed else 200
        if failed:
            root["status"] = "ERROR"
            root["attributes"]["error.type"] = "DeadlineExceeded"
        else:
            chance = 0.20 if passages == 0 else 0.10 if not found else 0.95
            root["attributes"]["app.judge"] = "good" if u[7] < chance else "bad"
        traces.append({"id": f"{name}-{number:04}", "minute": minute, "spans": spans})
    return traces


# ----- working versions of what the lesson builds ---------------------------------------------------------------------

def row(trace):
    """One trace as one flat row."""
    root = trace["spans"][0]
    calls = [s["attributes"] for s in trace["spans"] if s["name"].startswith("chat")]
    read = sum(a["gen_ai.usage.input_tokens"] for a in calls)
    cached = sum(a["gen_ai.usage.cache_read.input_tokens"] for a in calls)
    written = sum(a["gen_ai.usage.output_tokens"] for a in calls)
    dollars = ((read - cached) * PRICE["read"] + cached * PRICE["cached"] + written * PRICE["written"]) / 1_000_000
    judged = root["attributes"].get("app.judge")
    return {
        "id": trace["id"], "minute": trace["minute"], "calls": len(calls), "read": read, "cached": cached, "written": written,
        "cost": dollars, "ms": root["end_ms"] - root["start_ms"],
        "errors": int(root["status"] == "ERROR"), "good": None if judged is None else int(judged == "good"),
        "model": calls[0]["gen_ai.response.model"], "passages": trace["spans"][1]["attributes"]["app.documents.returned"],
        "tool tries": sum(s["name"].startswith("execute_tool") for s in trace["spans"]),
        **{k: root["attributes"][f"app.{k}"] for k in ("topic", "channel", "prompt", "index", "build")},
    }


def average(rows, signal):
    """The mean of one signal. A row without a value (a request that failed has no answer to judge) is left out."""
    values = [r[signal] for r in rows if r[signal] is not None]
    return sum(values) / len(values) if values else None


def by_ten_minutes(rows, signal):
    """[(minute, mean)] for each ten minutes."""
    return [(m, average([r for r in rows if m <= r["minute"] < m + 10], signal)) for m in range(START, END, 10)]


def started(rows, signal):
    """The first ten minutes that leave the band of the first hour, and stay out for the next ten minutes too."""
    points = by_ten_minutes(rows, signal)
    first_hour = [v for _, v in points[:6]]
    middle = sum(first_hour) / 6
    band = 2 * max(abs(v - middle) for v in first_hour)
    outside = [abs(v - middle) > band for _, v in points]
    return next((points[i][0] for i in range(6, len(points) - 1) if outside[i] and outside[i + 1]), None)


def split(before, after, field, signal):
    """For every value of `field`: how much of the change belongs to it. The shares add up to 1."""
    parts = {}
    for value in sorted({r[field] for r in after}):
        now = [r[signal] for r in after if r[field] == value and r[signal] is not None]
        usual = average([r for r in before if r[field] == value], signal)
        if usual is None:                                   # this value did not exist before
            usual = average(before, signal)
        parts[value] = sum(now) - len(now) * usual
    total = sum(parts.values())
    return {value: part / total for value, part in parts.items()}
