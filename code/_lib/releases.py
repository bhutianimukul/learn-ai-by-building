# Supplied for the lesson "Versioning prompts and models" (12-production/versioning-prompts-and-models).
#
# Two things live here.
#
# 1. A SIMULATION of a help assistant over 20 days. No model runs. The "model" is a STAND-IN: a rule that
#    says whether an answer was right, with chances that we INVENTED. The names vendor-m-1 and vendor-m-2
#    are invented too. The assumptions:
#
#      questions     one every 10 minutes, from 1 December 00:00, for 20 days: 2,880
#      releases      r1 to r4, in CHANGES below. Each goes to 10 in 100 users at once, to 50 after 4 hours
#                    and to everybody after 24 hours
#      the vendor    from 15 December 00:00, requests for vendor-m-1 are answered by vendor-m-2, without
#                    an error. (Google documents this behaviour for some Gemini models. See the lesson.)
#      right         88 in 100. Minus 10 with replies capped at 150 tokens. Plus 6 with prompt p2.
#                    Minus 18 when vendor-m-2 answers
#
# 2. CALENDAR: real model ids with the dates on the vendors' own pages, read on 2026-12-26. Look them up again.
#
# Time is minutes since 1 December 00:00. Standard library only.
from datetime import date, timedelta

_M = 0xFFFFFFFF
HOUR, DAY = 60, 1440
REROUTE_AT = 14 * DAY                       # 15 December 00:00
STAGES = [(0, 10), (4 * HOUR, 50), (24 * HOUR, 100)]      # minutes after a release, users in 100 who have it

START = {"prompt": "p1", "model": "vendor-m-1", "max_tokens": 400}
CHANGES = [
    {"at": 7 * DAY + 10 * HOUR, "by": "cost team", "why": "shorter replies cost less", "change": {"max_tokens": 150}},
    {"at": 11 * DAY + 10 * HOUR, "by": "support team", "why": "ask for the order number first", "change": {"prompt": "p2"}},
    {"at": 16 * DAY + 10 * HOUR, "by": "support team", "why": "answers got worse, so undo the prompt", "change": {"prompt": "p1"}},
]


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    state = seed & _M

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _M)) & _M
        return ((t ^ (t >> 14)) & _M) / 4294967296
    return draw


def when(minutes):
    """865 -> '1 Dec 14:25'."""
    return f"{minutes // DAY + 1} Dec {minutes % DAY // 60:02}:{minutes % 60:02}"


# ---------- working versions of what the lesson builds ----------

def add_release(log, at, by, why, change):
    """Append one release. The whole configuration is written down, and what it was before."""
    before = log[-1]["config"] if log else {}
    if not why.strip():
        raise ValueError("a release needs a reason")
    changed = {field: [before.get(field), value] for field, value in change.items() if before.get(field) != value}
    if not changed:
        raise ValueError("nothing changed")
    log.append({"id": f"r{len(log) + 1}", "at": at, "by": by, "why": why,
                "changed": changed, "config": {**before, **change}})
    return log[-1]


def receipt(release, request, reply):
    """What is stored beside every answer. All of it comes from this one call, nothing is looked up later."""
    return {"release": release["id"], "prompt": release["config"]["prompt"],
            "asked": request["model"], "answered": reply["model"],
            "settings": {k: v for k, v in request.items() if k not in ("model", "messages")}}


def differences(good, bad):
    """{field: [value then, value now]} for every field of the two receipts that is not the same."""
    return {field: [good[field], bad[field]] for field in good if good[field] != bad[field]}


def earliest_end(entry, today):
    """The first day on which this model may stop. An announced date, or today plus the vendor's notice period."""
    if entry["ends"]:
        return entry["ends"]
    return max(entry["not_before"], today + timedelta(days=entry["notice_days"]))


def start_by(entry, today, lead_days):
    """The last day on which you can start moving away, if the move takes lead_days."""
    return earliest_end(entry, today) - timedelta(days=lead_days)


# ---------- the simulated 20 days ----------

def build_log():
    log = []
    add_release(log, -DAY, "launch", "first version", START)
    for c in CHANGES:
        add_release(log, c["at"], c["by"], c["why"], c["change"])
    return log


def share_with(release, now):
    """How many users in 100 have this release at this minute."""
    return max([0] + [share for after, share in STAGES if now >= release["at"] + after])


def release_for(log, user, now):
    """The newest release that has reached this user (a number from 0 to 99)."""
    for release in reversed(log):
        if user < share_with(release, now):
            return release
    return log[0]


def stand_in(request, prompt, now, luck):
    """STAND-IN for the vendor and its model. Right or wrong is a chance we invented."""
    answered = "vendor-m-2" if request["model"] == "vendor-m-1" and now >= REROUTE_AT else request["model"]
    chance = 88 - (10 if request["max_tokens"] <= 150 else 0) + (6 if prompt == "p2" else 0) - (18 if answered == "vendor-m-2" else 0)
    return {"status": 200, "model": answered, "right": luck * 100 < chance}


def twenty_days(seed=12):
    """(log, answers). One answer: at, user, right, status and its receipt."""
    log, draw, answers = build_log(), rng(seed), []
    for i in range(20 * DAY // 10):
        at, user = i * 10, int(draw() * 100)
        release = release_for(log, user, at)
        request = {"model": release["config"]["model"], "max_tokens": release["config"]["max_tokens"], "messages": ["…"]}
        reply = stand_in(request, release["config"]["prompt"], at, draw())
        answers.append({"at": at, "user": user, "right": reply["right"], "status": reply["status"],
                        "receipt": receipt(release, request, reply)})
    return log, answers


def by_time(log, now):
    """The guess you make without a receipt: the last release that started before this answer."""
    return [r for r in log if r["at"] <= now][-1]


def score(answers):
    """(right in 100, how many)."""
    return round(100 * sum(a["right"] for a in answers) / len(answers)), len(answers)


def table(answers, key):
    """Scores per group. `key` takes one answer and names its group."""
    groups = {}
    for a in answers:
        groups.setdefault(key(a), []).append(a)
    for name, members in groups.items():
        right, n = score(members)
        print(f"  {name:<34} {right:>3} in 100 right   of {n:>5,}")


# ---------- real dates, read on 2026-12-26 ----------
#
# ends         the announced day. None: nothing is announced
# not_before   the vendor's "not sooner than" date, where it gives one
# notice_days  the least notice the vendor promises. Anthropic: "at least 60 days". OpenAI: "at least 6 months",
#              which we write as 180 days, for generally available models

CALENDAR = {
    "claude-opus-4-5-20251101": {"ends": date(2027, 1, 22), "not_before": None, "notice_days": 60},
    "claude-haiku-4-5-20251001": {"ends": None, "not_before": date(2026, 10, 15), "notice_days": 60},
    "claude-haiku-5-5": {"ends": None, "not_before": date(2027, 10, 7), "notice_days": 60},
    "gpt-4.1-2025-04-14": {"ends": date(2027, 1, 14), "not_before": None, "notice_days": 180},
    "gpt-5.1-2025-11-13": {"ends": date(2027, 4, 1), "not_before": None, "notice_days": 180},
}
