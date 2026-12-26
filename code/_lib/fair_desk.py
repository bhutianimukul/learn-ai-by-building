"""Supplied for the lesson "bias and fairness" (12-production/bias-and-fairness): one classifier, two groups.

INVENTED. A shop refunds broken goods. A classifier gives every claim a score: the chance, in percent, that the claim is
false. Claims with a high score are held for a check by a person, and the customer waits five days. East and West are two
sales regions of a shop that does not exist. We chose the counts, so that you can check every result by hand:

    CLAIMS[region][score] = (claims, false claims)      1,000 claims in each region

The scores are honest in both regions: of the claims with score 30, exactly 30 in 100 are false, in East and in West.
Here everybody knows afterwards which claims were false. In real life that is the hardest part.
widgets/bias-and-fairness.js holds a copy of the counts: change both together. Standard library only.
"""

SCORES = (10, 30, 50, 70, 90)
CLAIMS = {
    "West": {10: (720, 72), 30: (140, 42), 50: (80, 40), 70: (40, 28), 90: (20, 18)},           # 200 of 1,000 are false
    "East": {10: (320, 32), 30: (230, 69), 50: (180, 90), 70: (170, 119), 90: (100, 90)},       # 400 of 1,000 are false
}
NOBODY = 100                                # a limit that no score reaches


def claims(region):
    """One row per claim: {"region", "score", "false"}."""
    return [{"region": region, "score": score, "false": i < false}
            for score, (n, false) in CLAIMS[region].items() for i in range(n)]


# ----- working versions of what the lesson builds ---------------------------------------------------------------------

def rates(rows, limit):
    """Four numbers about a flag that goes up when the score reaches the limit. None when there is nothing to divide by."""
    def share(part, whole):
        return part / whole if whole else None
    flagged = [r for r in rows if r["score"] >= limit]
    honest = [r for r in rows if not r["false"]]
    false = [r for r in rows if r["false"]]
    return {
        "flagged": share(len(flagged), len(rows)),
        "honest but flagged": share(sum(r["score"] >= limit for r in honest), len(honest)),
        "false but missed": share(sum(r["score"] < limit for r in false), len(false)),
        "right when flagged": share(sum(r["false"] for r in flagged), len(flagged)),
    }


def gaps(west_limit, east_limit):
    """The distance between the two regions, for each of the four numbers."""
    west, east = rates(claims("West"), west_limit), rates(claims("East"), east_limit)
    return {k: None if west[k] is None or east[k] is None else abs(west[k] - east[k]) for k in west}


# ----- experiment 1: a second, smaller world with a stand-in for the region -------------------------------------------

def world():
    """2,000 claims with three facts each. The depot is where the parcel came from. It nearly gives the region away."""
    rows = []
    for region, by_depot in {"West": {"north": 900, "south": 100}, "East": {"north": 100, "south": 900}}.items():
        for depot, n in by_depot.items():
            for photo, part, false_in_10 in (("photo", 0.6, 1 if region == "West" else 3), ("no photo", 0.4, 4 if region == "West" else 6)):
                many = round(n * part)
                rows += [{"region": region, "depot": depot, "photo": photo, "false": i < many * false_in_10 // 10} for i in range(many)]
    return rows


def learn(rows, facts):
    """The simplest classifier: the share of false claims among the rows with the same facts, in percent."""
    seen = {}
    for r in rows:
        key = tuple(r[f] for f in facts)
        n, false = seen.get(key, (0, 0))
        seen[key] = (n + 1, false + r["false"])
    return [{**r, "score": 100 * seen[tuple(r[f] for f in facts)][1] / seen[tuple(r[f] for f in facts)][0]} for r in rows]
