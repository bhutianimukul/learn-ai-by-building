"""Twelve weeks of one invented team, for the lesson "Working on an AI team".

A SIMULATION. The shop (it rents out bikes), the problems, their sizes, the days and the effects are made up.
No model runs and nobody was observed. It shows what a habit does IF the world works like this.
Standard library only. widgets/working-on-an-ai-team.js holds a copy: change both.
"""

# per_1000: replies in 1,000 that fail this way. removes: the share of them that the fix takes away.
# complaints: how many customers wrote in about it last month. unsafe: once is too many.
PROBLEMS = {
    "old prices":        {"per_1000": 110, "days": 6, "removes": 0.8, "needs": "domain expert", "complaints": 9, "unsafe": False},
    "wrong page found":  {"per_1000": 90, "days": 8, "removes": 0.7, "needs": "data engineer", "complaints": 4, "unsafe": False},
    "reply cut off":     {"per_1000": 60, "days": 2, "removes": 0.9, "needs": "AI engineer", "complaints": 7, "unsafe": False},
    "half answered":     {"per_1000": 50, "days": 5, "removes": 0.6, "needs": "AI engineer", "complaints": 2, "unsafe": False},
    "too slow":          {"per_1000": 30, "days": 6, "removes": 0.9, "needs": "platform engineer", "complaints": 14, "unsafe": False},
    "bad brake advice":  {"per_1000": 20, "days": 7, "removes": 0.9, "needs": "domain expert", "complaints": 0, "unsafe": True},
    "stiff tone":        {"per_1000": 10, "days": 3, "removes": 0.9, "needs": "AI engineer", "complaints": 21, "unsafe": False},
}
# Two problems nobody can know in week 1. One is made by a fix, one comes from outside.
LATER = {
    "reply too short":   {"per_1000": 45, "days": 2, "removes": 0.9, "needs": "AI engineer", "complaints": 1, "unsafe": False},
    "e-bike questions":  {"per_1000": 60, "days": 5, "removes": 0.8, "needs": "domain expert", "complaints": 3, "unsafe": False},
}
MADE_BY = {"reply cut off": "reply too short"}      # the fix asks for short replies, and overdoes it
E_BIKE_WEEK = 5                                     # the shop starts to rent out e-bikes
TEAM = ("AI engineer", "domain expert", "data engineer", "platform engineer")
WEEKS = 12
ABOUT = {**PROBLEMS, **LATER}

# The work that somebody has to own, whatever the titles are.
JOBS = ("say which problem, for whom", "say what a good reply is", "keep the facts right",
        "build prompts, search and tools", "build and run the evals", "keep it running", "decide: go on, change or stop")

# The life of a project. Each stage ends when its evidence exists, not when its date comes.
GATES = (
    ("frame", ("one user and one task", "a number that should move", "a rule to stop")),
    ("baseline", ("real examples", "what good means, from an expert", "the score of today's way")),
    ("prototype", ("the score on the same examples",)),
    ("pilot", ("a few real users", "traces are kept", "a person reads replies")),
    ("production", ("a tested way back", "somebody on call", "a weekly reading hour")),
)


def good(truth):
    """Good replies in 1,000. In this world a reply fails in one way at most."""
    return 1000 - sum(truth.values())


def by_gain(name, rate):
    """Unsafe first, then the most replies saved per day of work."""
    p = ABOUT[name]
    return p["unsafe"], rate * p["removes"] / p["days"]


def by_noise(name, rate):
    """What customers wrote in about most."""
    return ABOUT[name]["complaints"]


def start():
    truth = {name: p["per_1000"] for name, p in PROBLEMS.items()}
    return {"week": 0, "truth": truth, "known": dict(truth), "fixed": [], "doing": None, "left": 0}


def work(state, days, rule=by_gain, team=TEAM):
    """Spends the days: picks from what the team KNOWS, and changes what is TRUE. Returns the finished fixes."""
    finished = []
    while days > 0:
        if state["doing"] is None:
            open_ones = [n for n in state["known"] if n not in state["fixed"] and ABOUT[n]["needs"] in team]
            if not open_ones:
                break
            state["doing"] = max(open_ones, key=lambda n: rule(n, state["known"][n]))
            state["left"] = ABOUT[state["doing"]]["days"]
        used = min(days, state["left"])
        days -= used
        state["left"] -= used
        if state["left"] == 0:
            name = state["doing"]
            state["truth"][name] = round(state["truth"][name] * (1 - ABOUT[name]["removes"]))
            if name in MADE_BY:
                state["truth"][MADE_BY[name]] = LATER[MADE_BY[name]]["per_1000"]
            state["fixed"].append(name)
            finished.append(name)
            state["doing"] = None
    return finished


def new_week(state):
    """The calendar moves on, and so does the world."""
    state["week"] += 1
    if state["week"] == E_BIKE_WEEK:
        state["truth"]["e-bike questions"] = LATER["e-bike questions"]["per_1000"]


def simulate(reading=True, rule=by_gain, team=TEAM, weeks=WEEKS):
    """One row per week. Reading costs one of the five days, and keeps the list true."""
    state = start()
    rows = [{"week": 0, "good": good(state["truth"]), "finished": [], "unseen": 0}]
    for _ in range(weeks):
        new_week(state)
        if reading:
            state["known"] = dict(state["truth"])
        finished = work(state, 4 if reading else 5, rule, team)
        unseen = sum(rate for name, rate in state["truth"].items() if name not in state["known"])
        rows.append({"week": state["week"], "good": good(state["truth"]), "finished": finished, "unseen": unseen})
    return rows
