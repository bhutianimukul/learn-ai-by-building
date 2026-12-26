"""Project: the assistant in production.

Run:  python project-assistant-in-production.py
      python project-assistant-in-production.py serve        starts it on 127.0.0.1:8080. Needs ASSISTANT_KEY and CHECK

Nothing is deployed and no model runs. The replies are recordings of SmolLM2-1.7B-Instruct, tokens are estimated, seconds
are computed from two measured speeds, and the working day with its incident is SIMULATED. Needs only the Python standard
library.

`serve` takes its settings from the environment. It refuses to start without an ASSISTANT_KEY of at least 16 characters,
and without CHECK=on or CHECK=off. It can only play back the 36 recorded questions. We have not run `serve`, only the application behind it (step 8).

The steps. The lesson builds 1 to 4 in Code along, 5 in Break it, and 6 to 8 in Go deeper:
  1. a door that needs a key
  2. one request, one log line
  3. the cost and latency report
  4. an alarm on the share of refusals, and the simulated incident
  5. a release that is faster, cheaper and worse
  6. a strict start, and four questions before any traffic
  7. where the seconds come from, how long the window should be, and what a machine costs
  8. the web door, called without a network
"""
import io
import json
import os
import statistics
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from live_desk import (BAD_ENV, BY_QUESTION, CASES, GOOD_ENV, LOG, PRICES, TIMED, alarm, ask_all, clock, damage, day,
                       failure, handle, percentile, ready_to_ship, report, says, signals, speeds, start, tokens, web)
from rag_or_not_runs import RUNS


def strict_start(env):
    app = start(env)
    if env.get("CHECK") not in ("on", "off"):
        raise SystemExit("CHECK must be on or off. Not starting.")
    return app


def starts(env, how=start):
    try:
        how(env)
        return True
    except SystemExit:
        return False


def right_known(release):
    return sum(failure(c, says(release, c)) == "" for c in CASES if c["slice"] == "known")


def windows(size, days=20):
    """(days with a false alarm, median minutes until r2 is found), over `days` simulated days."""
    false = sum(alarm(day("r1", seed=s), size) is not None for s in range(1, days + 1))
    waits = []
    for s in range(1, days + 1):
        rows = day("r2", seed=s)
        live = next(i for i, r in enumerate(rows) if r["release"] == "r2")
        n = alarm(rows[live - size:], size)             # starts with the last `size` answers of r1
        waits.append(rows[live - size + n - 1]["minute"] - rows[live]["minute"])
    return false, statistics.median(waits)


def call(app, method, path, body=None, key=""):
    raw, status = json.dumps(body).encode(), []
    out = web(app)({"REQUEST_METHOD": method, "PATH_INFO": path, "HTTP_X_ASSISTANT_KEY": key,
                    "CONTENT_LENGTH": str(len(raw)), "wsgi.input": io.BytesIO(raw)}, lambda s, headers: status.append(s))
    return status[0], json.loads(out[0])


def serve():
    from wsgiref.simple_server import make_server
    app = strict_start(os.environ)
    print("http://127.0.0.1:8080/v1/answer    stop with Ctrl+C")
    make_server("127.0.0.1", 8080, web(app)).serve_forever()


def main():
    app = start(GOOD_ENV)
    print("1. Starts with a key:", starts(GOOD_ENV), "  without:", starts({}), "  with an empty one:", starts({"ASSISTANT_KEY": ""}))
    empty = {"key": "", "check": True, "release": "r1"}
    print("   A service that started with an empty key answers a stranger with", handle(empty, {}, CASES[0]["question"])[0])

    print("2. The same question to two releases")
    ask = "What is the emergency number that is printed on each locker?"
    for name, env in (("r1", GOOD_ENV), ("r2", BAD_ENV)):
        status, body = handle(start(env), {"x-assistant-key": env["ASSISTANT_KEY"]}, ask)
        print(f"   {name} {status} {body['answer']}")
    two = LOG[-2:]

    rows = ask_all(app)
    read, written = sum(r["read"] for r in rows), sum(r["written"] for r in rows)
    print(f"3. {sum(r['right'] for r in rows)} of {len(rows)} right, {read:,} tokens read, {written} written")
    got = {name: report(rows, price) for name, price in PRICES.items()}
    for name, r in got.items():
        print(f"   {name}: p50 {r['p50']:.1f} s, p95 {r['p95']:.1f} s, ${r['per 1,000 questions']:.3f} for 1,000 questions,",
              f"${r['per 1,000 right']:.3f} for 1,000 right")

    print("4. SIMULATED incident: r2 goes live at 11:00")
    bad = day("r2")
    n = alarm(bad)
    rang = bad[n - 1]["minute"]
    short, long = damage(day("r2", back_at=rang + 5)), damage(bad)
    print(f"   rings at {clock(rang)}, after question {n}. r1 is back at {clock(rang + 5)}")
    print("   with the alarm:   ", short)
    print("   without, to 17:00:", long)

    print("5. The usual charts")
    seen = {r: signals(r) for r in ("r1", "r2", "r3")}
    for r, s in seen.items():
        print(f"   {r}: errors {s['errors']}, p50 {s['p50']:.1f} s, ${s['per 1,000']:.3f} for 1,000, refusals {s['refused']:.0%}, known questions right {right_known(r)} of 20")
    careful = day("r3")
    low_only, both = alarm(careful, high=1.0), alarm(careful)
    print("   r3, only a floor:", low_only, "  floor and ceiling:", clock(careful[both - 1]["minute"]))

    gate = {r: ready_to_ship(lambda q, r=r: says(r, BY_QUESTION[q])) for r in seen}
    print("6. r2 passes the strict start:", starts(BAD_ENV, strict_start), "  must-pass questions that fail:", gate)

    first = speeds(TIMED[:15])
    off = max(abs(r * first[0] + w * first[1] - ms) / ms for r, w, ms in TIMED[15:])
    print(f"7. One token read {first[0]:.0f} ms, written {first[1]:.0f} ms. Worst error on 15 other calls {off:.1%}")
    found = {size: windows(size) for size in (25, 50, 100)}
    for size, (false, wait) in found.items():
        print(f"   window {size:3}: a false alarm on {false} of 20 days, r2 is found after {wait:g} minutes")
    each = sum(r["seconds"] for r in rows) / len(rows)
    print(f"   {each:.2f} s each, so at most {int(3600 / each)} an hour. At $0.20 an hour: ${0.20 / 120 * 1000:.2f} for 1,000 at 120 an hour,",
          f"${0.20 * each / 3600 * 1000:.2f} at full use")

    print("8. Through the web door")
    good = {"question": "May I read a pickup code to a customer on the phone?"}
    answers = [call(app, "GET", "/live"), call(app, "POST", "/v1/answer", good), call(app, "POST", "/v1/answer", good, app["key"]),
               call(app, "POST", "/v1/answer", {"question": "Something new"}, app["key"])]
    for a in answers:
        print("  ", *a)

    # the numbers that the lesson prints
    assert starts(GOOD_ENV) and not starts({}) and not starts({"ASSISTANT_KEY": ""})
    assert [r["refused"] for r in two] == [True, False] and two[0]["seconds"] == two[1]["seconds"]
    assert (sum(r["right"] for r in rows), read, written) == (28, 5960, 584)
    small, large = got["small"], got["large"]
    assert (round(small["p50"], 1), round(small["p95"], 1)) == (5.0, 10.5)
    assert (round(small["per 1,000 questions"], 3), round(small["per 1,000 right"], 3)) == (0.025, 0.032)
    assert (round(large["per 1,000 questions"], 3), round(large["per 1,000 right"], 3)) == (0.493, 0.634)
    assert alarm(day("r1")) is None and (n, clock(rang)) == (265, "11:12")
    assert short == {"questions": 34, "made up": 17, "because of the release": 14}
    assert long == {"questions": 720, "made up": 307, "because of the release": 243}
    assert [round(s["refused"] * 100) for s in seen.values()] == [42, 0, 86] and [right_known(r) for r in seen] == [15, 16, 5]
    assert low_only is None and clock(careful[both - 1]["minute"]) == "11:17"
    assert not starts(BAD_ENV, strict_start) and gate == {"r1": [], "r2": ["u04", "u15"], "r3": ["a19"]}
    assert [round(s) for s in first] == [21, 121] and round(off * 100, 1) == 1.3
    assert [round(found[s][0]) for s in found] == [14, 1, 0]
    assert int(3600 / each) == 663 and round(1.6667 / small["per 1,000 questions"], -1) == 70
    assert [a[0][:3] for a in answers] == ["200", "401", "200", "422"]
    recorded = sorted([c[1:] for q in RUNS.values() for c in q["rag"]["calls"]])
    assert sorted(TIMED) == recorded, "TIMED is no longer a copy of the way 'rag' in rag_or_not_runs.py"
    assert percentile([ms for r, w, ms in TIMED], 50) == 8465 and tokens("abcde") == 2


if __name__ == "__main__":
    serve() if sys.argv[1:] == ["serve"] else main()
