# Supplied for the lesson "System design: an eval pipeline" (11-evals/system-design-evals).
#
# Quillmere does not exist. We invented this company, its traffic and every number below. No model runs.
# The rates are GUESSES of the kind you write down before anything is built. A measurement replaces them later.
#
# NEEDS is what the product asks for:
#   answers         answers a day that the assistant gives
#   minutes         a pull request may wait this long for its eval
#   drop            points: a fall of this size must be seen before a release
#   days            a fall of 5 points in production must be noticed within this many days
#   dollars         a month, for all evals
#   people          hours a week that somebody can read and label
#   labelled_bad    wrong answers a month that a person has labelled, to check the judge on
#
# A DESIGN has five choices:
#   full     when the full eval set runs: "push", "merge" (once, before merging) or "night"
#   cases    how many examples the full set has
#   live     how many live answers a day the judge reads
#   judge    "large" or "small"
#   labels   how many answers a week a person labels
#
# widgets/system-design-evals.js holds a copy of the arithmetic. Change both. Standard library only.
import math

NEEDS = {"answers": 20000, "minutes": 10, "drop": 5, "days": 3, "dollars": 600, "people": 6, "labelled_bad": 30}

RIGHT = 90                              # of 100 answers, how many are right today
FLIP = 8                                # of 100 examples, how many change their grade between two runs by luck
MERGES, PUSHES, SMOKE = 60, 180, 50     # a month; and the small set of code checks that runs on every push
SECONDS, AT_ONCE = 15, 10               # one example takes 15 seconds, and 10 run at the same time
LABEL_MINUTES = 3                       # a person reads and labels one answer
ANSWER = 0.0075                         # dollars for one answer: 3,000 tokens in at $2 and 150 out at $10 per million

# catch: of 100 wrong answers, how many the judge fails. clear: of 100 right answers, how many it passes.
JUDGES = {"large": {"catch": 90, "clear": 96, "dollars": 0.0075},        # the same tokens at the same price
          "small": {"catch": 60, "clear": 90, "dollars": 0.000375}}      # at $0.10 and $0.50 per million

WISH = {"full": "push", "cases": 1000, "live": 20000, "judge": "large", "labels": 160}
CHEAP = {"full": "night", "cases": 200, "live": 100, "judge": "small", "labels": 20}

# The checks that were asked for. wanted: does it need the wanted answer, written down before?
CHECKS = [
    {"name": "reply is not empty", "wanted": False, "by": "code"},
    {"name": "price is in the booking data", "wanted": False, "by": "code"},
    {"name": "names the right check-in time", "wanted": True, "by": "code"},
    {"name": "refuses the ten known traps", "wanted": True, "by": "code"},
    {"name": "every claim is in the house rules", "wanted": False, "by": "judge"},
    {"name": "tone fits an upset guest", "wanted": False, "by": "judge"},
    {"name": "the judge agrees with us", "wanted": False, "by": "person"},
]


# ---------- working versions of what the lesson builds ----------

def place(check):
    """Where a check runs."""
    if check["by"] == "person":
        return "weekly sample"
    if check["wanted"]:
        return "before release"
    return "every answer" if check["by"] == "code" else "live sample"


def seen(right, judge):
    """The pass rate that the judge reports, 0 to 1, when `right` of 100 answers are right."""
    j = JUDGES[judge] if isinstance(judge, str) else judge
    return (right * j["clear"] + (100 - right) * (100 - j["catch"])) / 10000


def needed(judge, right=RIGHT, drop=5):
    """How many judged answers before, and as many after, show a fall of `drop` points 8 times in 10.
    None when the judge reports no fall at all."""
    before, after = seen(right, judge), seen(right - drop, judge)
    gap = before - after
    if gap <= 1e-9:
        return None
    return math.ceil((1.96 + 0.84) ** 2 * (before * (1 - before) + after * (1 - after)) / gap ** 2 - 1e-6)


def smallest_drop(design):
    """Points. The smallest fall that the full set shows 8 times in 10, both versions on the same examples."""
    j = JUDGES[design["judge"]]
    return 100 * (1.96 + 0.84) * math.sqrt(FLIP / 100 / design["cases"]) / ((j["catch"] + j["clear"] - 100) / 100)


def dollars(design):
    """A month: the full set, the small set on every push, and the judge on live answers."""
    judge = JUDGES[design["judge"]]["dollars"]
    runs = {"push": PUSHES, "merge": MERGES, "night": 30}[design["full"]]
    return runs * design["cases"] * (ANSWER + judge) + PUSHES * SMOKE * ANSWER + 30 * design["live"] * judge


def month(design):
    """Everything a design means, as numbers."""
    waits = 0 if design["full"] == "night" else design["cases"] * SECONDS / AT_ONCE / 60
    return {"minutes": waits, "drop": smallest_drop(design), "before": design["full"] != "night",
            "days": needed(design["judge"]) / design["live"] if design["live"] else math.inf,
            "dollars": dollars(design), "people": design["labels"] * LABEL_MINUTES / 60,
            "labelled_bad": design["labels"] * 4 * (100 - RIGHT) / 100}


def broken_limits(design, needs=NEEDS):
    m, broken = month(design), []
    if m["minutes"] > needs["minutes"]:
        broken.append("waiting")
    if m["drop"] > needs["drop"]:
        broken.append("small falls")
    if not m["before"]:
        broken.append("after the merge")
    if m["days"] > needs["days"]:
        broken.append("days")
    if m["dollars"] > needs["dollars"]:
        broken.append("dollars")
    if m["people"] > needs["people"]:
        broken.append("people")
    if m["labelled_bad"] < needs["labelled_bad"]:
        broken.append("labels")
    return broken


GRID = [{"full": f, "cases": c, "live": v, "judge": j, "labels": w}
        for f in ("night", "merge", "push") for c in (100, 200, 300, 400, 600, 1000)
        for v in (0, 100, 200, 400, 1000, 2000, 20000) for j in ("small", "large") for w in (0, 20, 40, 80, 120, 160)]


def cheapest(needs=NEEDS):
    """The design of GRID with the smallest bill that keeps every limit, and the fewest labels. None when none does."""
    fits = [d for d in GRID if not broken_limits(d, needs)]
    return min(fits, key=lambda d: (round(dollars(d), 2), d["labels"]), default=None)


SAME = ("cases", "judge", "rubric")      # what must be equal before two scores may be compared


def why_not(one, two):
    """The parts of the measuring that differ between two runs. An empty list: they may be compared."""
    return [part for part in SAME if one[part] != two[part]]
