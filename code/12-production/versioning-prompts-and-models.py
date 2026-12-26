"""Versioning prompts and models in production: a release log, a receipt per answer, and a retirement calendar.

Run:  python versioning-prompts-and-models.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/releases.py from this repository.

The 20 days of answers are a SIMULATION with a stand-in for the model, and its chances are invented. The
retirement dates are real, read on 2026-12-26. The assumptions are at the top of releases.py.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. a log with one row per change
  2. a receipt with every answer
  3. from an answer back to the releases, and the vendor, that could have caused it
  4. the day on which you have to start moving away from a model
  5. the clock against the receipt
  6. the wrong rollback
  7. every model id in a configuration
  8. the first time another model answers
"""

import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from releases import (CALENDAR, build_log, by_time, earliest_end, receipt, score, stand_in, start_by, table,
                      twenty_days, when)


def step_1():
    log = build_log()
    print("1. the release log")
    for r in log:
        print("  ", r["id"], f"{r['by']:<13}", r["changed"], "·", r["why"])
    assert log[3]["config"] == log[1]["config"] and log[3]["id"] != log[1]["id"]      # an undo is a new release
    assert log[0]["config"]["max_tokens"] == 400                                     # old rows never change


def step_2():
    request = {"model": "vendor-m-1", "max_tokens": 300, "messages": ["…"]}
    before, after = (receipt(build_log()[2], request, stand_in(request, "p2", now=now, luck=0.5)) for now in (17_000, 21_000))
    print("\n2. the same request, two days\n  ", before, "\n  ", after)
    assert {k for k in before if before[k] != after[k]} == {"answered"}
    assert before["settings"] == {"max_tokens": 300}


def number(release_id):
    return int(release_id[1:])


def suspects(log, good, bad):
    ours = [r for r in log if number(good["release"]) < number(r["id"]) <= number(bad["release"])]
    return ours, good["asked"] == bad["asked"] and good["answered"] != bad["answered"]


def step_3(log, answers):
    print("\n3. who could have done it")
    found = []
    for i in (720, 1652, 2214, 2646):
        ours, vendor = suspects(log, answers[0]["receipt"], answers[i]["receipt"])
        found.append(([r["id"] for r in ours], vendor))
        print("  ", when(answers[i]["at"]), *found[-1])
    assert found == [([], False), (["r2"], False), (["r2", "r3"], True), (["r2", "r3", "r4"], True)]


def step_4():
    today = date(2026, 12, 26)
    left = {model: (start_by(entry, today, 30) - today).days for model, entry in CALENDAR.items()}
    print("\n4. days until you must start, if a move takes 30 days")
    for model, days in sorted(left.items(), key=lambda item: item[1]):
        print(f"   {model:<27} ends {earliest_end(CALENDAR[model], today)}   {days:>4}")
    assert left == {"claude-opus-4-5-20251101": -3, "claude-haiku-4-5-20251001": 30, "claude-haiku-5-5": 255,
                    "gpt-4.1-2025-04-14": -11, "gpt-5.1-2025-11-13": 66}


def step_5(log, answers):
    rolling = [a for a in answers if any(0 <= a["at"] - r["at"] < 24 * 60 for r in log[1:])]
    wrong = [a for a in rolling if by_time(log, a["at"])["id"] != a["receipt"]["release"]]
    print(f"\n5. {len(wrong)} of {len(rolling)} answers filed under the wrong release by the clock")
    assert (len(rolling), len(wrong)) == (432, 233)
    r2 = [score([a for a in answers if name(a) == "r2"])[0]
          for name in (lambda a: by_time(log, a["at"])["id"], lambda a: a["receipt"]["release"])]
    assert r2 == [81, 79]


def step_6(answers):
    print("\n6. the wrong rollback")
    table(answers, lambda a: a["receipt"]["release"])
    table(answers, lambda a: a["receipt"]["release"] + ", answered by " + a["receipt"]["answered"])
    group = lambda rel, model: score([a for a in answers if a["receipt"]["release"] == rel and a["receipt"]["answered"] == model])
    assert score([a for a in answers if a["receipt"]["release"] == "r3"]) == (73, 718)
    assert group("r3", "vendor-m-1") == (85, 293) and group("r3", "vendor-m-2") == (64, 425)
    assert group("r4", "vendor-m-2") == (59, 439)
    assert all(a["status"] == 200 for a in answers)


def pins(node, path=""):
    found = {}
    children = node.items() if isinstance(node, dict) else enumerate(node) if isinstance(node, list) else ()
    for key, value in children:
        if key == "model":
            found[f"{path}/{key}"] = value
        else:
            found.update(pins(value, f"{path}/{key}"))
    return found


def step_7():
    config = {"chat": {"model": "claude-haiku-5-5", "fallback": {"model": "gpt-5.1-2025-11-13"}},
              "evals": {"judges": [{"model": "claude-opus-4-5-20251101"}, {"model": "gpt-4.1-2025-04-14"}]}}
    got = pins(config)
    print("\n7. every pin in a configuration")
    for path, model in got.items():
        print(f"   {path:<24} {model}")
    assert list(got) == ["/chat/model", "/chat/fallback/model", "/evals/judges/0/model", "/evals/judges/1/model"]


def step_8(answers):
    seen, news = {}, []
    for a in answers:
        asked, answered = a["receipt"]["asked"], a["receipt"]["answered"]
        if asked in seen and answered not in seen[asked]:
            news.append((when(a["at"]), asked, answered))
        seen.setdefault(asked, set()).add(answered)
    print("\n8. first time:", news)
    assert news == [("15 Dec 00:00", "vendor-m-1", "vendor-m-2")]


if __name__ == "__main__":
    LOG, ANSWERS = twenty_days()
    step_1()
    step_2()
    step_3(LOG, ANSWERS)
    step_4()
    step_5(LOG, ANSWERS)
    step_6(ANSWERS)
    step_7()
    step_8(ANSWERS)
    print("\nAll checks passed.")
