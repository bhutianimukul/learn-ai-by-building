"""A simulated support assistant, 28 days of it, and the two monitors of the lesson "quality monitoring and drift".

SIMULATED: the shop, the traffic, the topic shares, the pass rates and the four events are invented. No model runs.
The judge is a stand-in that is always right, so that every wobble you see comes from sampling and not from the judge.
The same story always gives the same rows. widgets/quality-monitoring-and-drift.js holds a copy: change both together.
"""
import math

TOPICS = ["orders", "delivery", "returns", "advice", "invoices"]
USUAL = {"orders": 0.40, "delivery": 0.25, "returns": 0.15, "advice": 0.12, "invoices": 0.08}     # share of the traffic
MORNING = {"orders": 0.70, "delivery": 0.20, "returns": 0.05, "advice": 0.03, "invoices": 0.02}   # the first 300 of a day
GOOD = {"orders": 0.96, "delivery": 0.93, "returns": 0.90, "advice": 0.85, "invoices": 0.55}      # chance of a good answer
HARD = {"orders": 0.28, "delivery": 0.17, "returns": 0.10, "advice": 0.09, "invoices": 0.36}
EASY = {"orders": 0.70, "delivery": 0.15, "returns": 0.06, "advice": 0.05, "invoices": 0.04}

DAYS, PER_DAY, EARLY = 28, 1000, 300
BASE_DAYS = 7            # days 1 to 7 are the baseline
EVENT_DAY = 15           # the event starts here
STORIES = {
    "calm": "nothing happens",
    "hard": "from day 15, many more questions about invoices",
    "easy": "from day 15, many more questions about orders",
    "broken": "from day 15, answers about returns use an old policy",
    "slow": "from day 8, one more invoice question in 100 every day",
}
_MASK = 0xFFFFFFFF


def random_stream(seed):
    """Numbers from 0 to 1, the same in Python and in the page (the generator known as mulberry32)."""
    state = seed & _MASK

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return ((t ^ (t >> 14)) & _MASK) / 4294967296
    return draw


def stable_number(text):
    """A hash: the same text always gives the same whole number below 2**32, and similar texts give unrelated ones."""
    h = 2166136261
    for byte in text.encode():
        h = ((h ^ byte) * 16777619) & _MASK
    h = ((h ^ (h >> 16)) * 0x85EBCA6B) & _MASK
    h = ((h ^ (h >> 13)) * 0xC2B2AE35) & _MASK
    return h ^ (h >> 16)


def plan(story, day):
    """(topic shares, chance of a good answer) of one day."""
    share, good = dict(USUAL), dict(GOOD)
    if story == "slow" and day > BASE_DAYS:
        extra = 0.01 * (day - BASE_DAYS)
        share["invoices"] += extra
        share["orders"] -= extra / 2
        share["delivery"] -= extra / 2
    if day >= EVENT_DAY:
        if story == "hard":
            share = dict(HARD)
        if story == "easy":
            share = dict(EASY)
        if story == "broken":
            good["returns"] = 0.20
    return share, good


def _pick(shares, u):
    for topic in TOPICS:
        u -= shares[topic]
        if u < 0:
            return topic
    return TOPICS[-1]


def day_rows(story, day):
    """One day's requests in the order they arrived. `good` is the truth: in production nobody has it."""
    share, good = plan(story, day)
    early = EARLY / PER_DAY
    later = {t: (share[t] - early * MORNING[t]) / (1 - early) for t in TOPICS}
    draw = random_stream(1000 * (list(STORIES).index(story) + 1) + day)
    rows = []
    for i in range(PER_DAY):
        topic = _pick(MORNING if i < EARLY else later, draw())
        rows.append({"id": f"{story}-{day:02d}-{i:04d}", "day": day, "topic": topic, "good": draw() < good[topic]})
    return rows


def judge(row):
    """The stand-in judge. 1 is a pass, 0 a fail. A real one is a model call, costs money and is sometimes wrong."""
    return int(row["good"])


def wilson(passed, n, z=1.96):
    """The range of true pass rates that fit `passed` of `n`. Built in the lesson on sample size and confidence."""
    p = passed / n
    middle = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return middle - half, middle + half


def count_topics(rows):
    counts = dict.fromkeys(TOPICS, 0)
    for row in rows:
        counts[row["topic"]] += 1
    return counts


def baseline(story):
    """(topic counts, judged pass rate) of days 1 to 7, every answer judged once, before the daily sample began."""
    rows = [r for day in range(1, BASE_DAYS + 1) for r in day_rows(story, day)]
    return count_topics(rows), sum(map(judge, rows)) / len(rows)


# ---------- the lesson's own functions, as the full script and the later cells use them ----------

def pick(rows, n, salt="daily-judge"):
    """n requests of the day: the ones with the smallest hash."""
    return sorted(rows, key=lambda row: stable_number(salt + row["id"]))[:n]


def score(rows, target):
    """The judged pass rate with its range. `low_quality` only when the WHOLE range is under the target."""
    passed, n = sum(map(judge, rows)), len(rows)
    low, high = wilson(passed, n)
    return {"rate": passed / n, "low": low, "high": high, "low_quality": high < target}


def psi(before, now, floor=0.001):
    """Population stability index of two sets of counts. 0 means the same shares."""
    total = 0.0
    for name in before.keys() | now.keys():
        p = max(before.get(name, 0) / sum(before.values()), floor)
        q = max(now.get(name, 0) / sum(now.values()), floor)
        total += (q - p) * math.log(q / p)
    return total


def advice(low_quality, drifted):
    if low_quality and drifted:
        return "compare topics: new traffic, or something broke?"
    if low_quality:
        return "same questions, worse answers: what changed on our side?"
    if drifted:
        return "new traffic, answers hold: read some, update the baseline"
    return ""


def dashboard(story, judged=100, limit=0.1):
    """One line of numbers per day, from day 8."""
    base_counts, target = baseline(story)
    lines = []
    for day in range(BASE_DAYS + 1, DAYS + 1):
        rows = day_rows(story, day)
        line = {"day": day, **score(pick(rows, judged), target), "psi": psi(base_counts, count_topics(rows))}
        line["drifted"] = line["psi"] > limit
        line["advice"] = advice(line["low_quality"], line["drifted"])
        lines.append(line)
    return lines
