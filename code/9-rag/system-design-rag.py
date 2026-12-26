"""System design: search over a company's documents.

Run:  python system-design-rag.py
      python system-design-rag.py dollars=2200 right=89       your own limits (right, edit, closed, seconds, dollars)

No key needed, nothing is sent anywhere. Needs only the Python standard library.

Merrowdale, an engineering consultancy, is invented and so is every number about it. No model and no search runs. The
rates in code/_lib/search_plan.py are guesses of the kind you write down before anything is built.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. how large is the index                  5. the permission service gives no answer
  2. how late is the copy                    6. one average for three sources
  3. the cheapest design that keeps 5 limits 7. which stage to improve next
  4. ask the source, and fill the places     8. a list from the source that is too short
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from search_plan import (DOCUMENTS, DRAFT, GRID, HEARS, NEEDS, PIECES, QUESTION, RANKED, TOKENS, ask_source, average,
                         broken_limits, ceilings, cheapest, dollars, for_prompt, latest, month, right, size, to_delete)


def near(a, b):
    return abs(a - b) < 0.006


def lesson():
    print("1. SIZE")
    for n in (DOCUMENTS, 10 * DOCUMENTS, DOCUMENTS // 100):
        s = size(n)
        hours = n * PIECES * TOKENS / 1e6 / 60                    # at a million tokens a minute
        print(f"   {n:>9,} documents: {s['vectors']:>10,} vectors, {s['gigabytes']:6.2f} GB, ${s['dollars']:.2f}, {hours:.1f} hours")
    assert near(size(DOCUMENTS)["gigabytes"], 9.83) and near(size(DOCUMENTS)["dollars"], 19.2) and near(size(4000)["dollars"], 0.19)

    print("\n2. MINUTES, AT WORST")
    for sync in HEARS:
        for live in (False, True):
            d = {"sync": sync, "live": live}
            print(f"   {sync:7} {'ask the source' if live else 'trust the copy'}  ", {c: latest(c, d) for c in ("edit", "permission", "deletion")})
    assert latest("permission", {"sync": "poll", "live": False}) == 1440 and latest("deletion", {"sync": "poll", "live": True}) == 0

    print("\n3. FIVE LIMITS")
    best = cheapest(NEEDS)
    assert best == {"search": "hybrid", "rerank": 100, "pages": 5, "model": "large", "sync": "poll", "live": True}
    assert len(GRID) == 432 and sum(not broken_limits(d) for d in GRID) == 1
    for name, d, want in (("first draft", DRAFT, (71.25, 1320, ["right", "edit", "closed"])), ("best", best, (86.62, 1490, [])),
                          ("small model", {**best, "model": "small"}, (77.5, 521, ["right"])),
                          ("10 pieces", {**best, "pages": 10}, (89.39, 2090, ["dollars"])),
                          ("3 pieces", {**best, "pages": 3}, (82.94, 1250, ["right"])),
                          ("no reranker", {**best, "rerank": 0}, (76.95, 1340, ["right"])),
                          ("copy only", {**best, "live": False}, (86.62, 1490, ["closed"])),
                          ("events", {**best, "sync": "events"}, (86.62, 1530, ["dollars"]))):
        print(f"   {name:12} {right(d):.1f} right, ${dollars(d):>8,.2f}, {month(d)['seconds']:.2f} s   breaks: {', '.join(broken_limits(d)) or 'nothing'}")
        assert near(right(d), want[0]) and near(dollars(d), want[1]) and broken_limits(d) == want[2]
    assert near(dollars(best) - 300 - 150 - 20, 1020)
    assert cheapest({**NEEDS, "right": 89}) is None and dollars(cheapest({**NEEDS, "right": 89, "dollars": 9999})) == 2090

    print(f"\n4. {QUESTION}")
    cut_first = [p for p in RANKED[:5] if ask_source("iva", p)]
    calls = []
    walked = for_prompt("iva", RANKED, lambda who, page: calls.append(page) or ask_source(who, page))
    print("   cut, then ask:", ", ".join(cut_first))
    print("   ask, then cut:", ", ".join(walked), f"({len(calls)} questions to the source)")
    assert len(cut_first) == 3 and len(walked) == 5 and len(calls) == 7 and "offer-norvale" not in walked

    print("\n5. NO ANSWER FROM THE SOURCE")
    opened = for_prompt("iva", RANKED, lambda who, page: True)
    leaked = [p for p in opened if not ask_source("iva", p)]
    print("   as a no:", for_prompt("iva", RANKED, lambda who, page: None), "  as a yes, wrongly shown:", ", ".join(leaked))
    assert for_prompt("iva", RANKED, lambda who, page: None) == [] and leaked == ["offer-norvale", "norvale-minutes-2"]

    print("\n6. ONE AVERAGE")
    print(f"   over the questions {average('questions'):.1f}, over the documents {average('documents'):.2f}")
    assert near(average("questions"), 89.6) and near(average("documents"), 67.55)

    print("\n7. POINTS TO WIN")
    c = ceilings(best)
    print("   best design:", {k: round(v, 1) for k, v in c.items()})
    assert near(c["search"], 2.68) and near(c["reranker"], 5.53) and near(c["model"], 4.56)

    print("\n8. A SHORT LIST")
    index = {f"doc-{i}" for i in range(1000)}
    print("   two gone:", to_delete(index, index - {"doc-7", "doc-8"}), "  half gone:", to_delete(index, {f"doc-{i}" for i in range(500)}))
    assert to_delete(index, set()) is None and to_delete(index, index - {"doc-7"}) == ["doc-7"]
    print("\nAll checks passed.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        own = dict(a.partition("=")[::2] for a in sys.argv[1:])
        if not set(own) <= set(NEEDS):
            sys.exit(f"Limits are: {', '.join(NEEDS)}. For example: dollars=2200")
        design = cheapest({**NEEDS, **{k: float(v) for k, v in own.items()}})
        print(f"{design}\n{right(design):.1f} right, ${dollars(design):,.2f} a month" if design else "No design of the grid keeps all of these limits.")
    else:
        lesson()
