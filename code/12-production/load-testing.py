"""Measure 3, load testing: how much can this endpoint take, and what happens after that?

    python load-testing.py                      the lesson's simulated endpoint. Sends nothing
    python load-testing.py --local              a REAL test of a small endpoint this script starts on your machine
    python load-testing.py --url http://localhost:8000/v1/chat --body request.json --rates 1,2,4

Never send load to a service that is not yours. The script tests localhost without questions. For any other host you
must repeat its name with --own, which means: I run this, or its owner agreed in writing. It refuses the addresses of
the large model vendors whatever you type. A test of your own service that calls a paid model spends real money.

A header such as "Authorization: Bearer ..." goes in the environment variable LOAD_TEST_AUTH, not on the command line.
Needs only the Python standard library. The body is sent as JSON with POST; without --body it sends a GET.
"""
import argparse
import math
import os
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from load_desk import arrivals, capacity, closed_test, knee, measure, open_test, percentile, rng

HOME = {"localhost", "127.0.0.1", "::1"}
VENDORS = ("anthropic.com", "claude.com", "openai.com", "googleapis.com", "google.com", "amazonaws.com", "azure.com",
           "mistral.ai", "cohere.com", "x.ai", "deepseek.com", "openrouter.ai", "huggingface.co")
MOST_REQUESTS = 2000              # for the whole test, whatever the rates say


# ----- Go deeper ----------------------------------------------------------------------------------

def adds_up(row):
    """Little's law. In progress must be answers per second times seconds each."""
    return abs(row["per_second"] * row["mean"] - row["users"]) <= row["users"] / 10


def goodput(log, target, start=20, end=320):
    """Answers per second that arrived while somebody still wanted them."""
    return sum(r["status"] == 200 and start <= r["done"] < end and r["done"] - r["due"] <= target
               for r in log) / (end - start)


# ----- a real test --------------------------------------------------------------------------------

def may_test(url, own=None):
    """None when the test may run. Otherwise the reason why not."""
    host = (urlparse(url).hostname or "").lower()
    if not host:
        return "no host in this address"
    if any(host == v or host.endswith("." + v) for v in VENDORS):
        return f"{host} belongs to a vendor. Its limits are in its docs. Do not load test it"
    if host not in HOME and own != host:
        return f"if {host} is yours, say so: --own {host}"
    return None


def fire(url, body, due, started, log, lock):
    headers = {"Content-Type": "application/json"} if body else {}
    if ":" in os.environ.get("LOAD_TEST_AUTH", ""):
        name, value = os.environ["LOAD_TEST_AUTH"].split(":", 1)
        headers[name.strip()] = value.strip()
    sent, status = time.perf_counter() - started, 0
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=body, headers=headers), timeout=60) as reply:
            reply.read()                                   # the whole answer, not only its headers
            status = reply.status
    except urllib.error.HTTPError as error:
        status = error.code
    except OSError:
        status = 0                                         # no answer at all
    with lock:
        log.append({"due": due, "sent": sent, "done": time.perf_counter() - started, "status": status})


def real_level(url, body, rate, seconds, seed):
    """An open test: every request leaves at its due time, on its own thread."""
    due_times, log, lock, threads = arrivals(rate, rng(seed), end=seconds), [], threading.Lock(), []
    started = time.perf_counter()
    for due in due_times:
        time.sleep(max(0, due - (time.perf_counter() - started)))
        threads.append(threading.Thread(target=fire, args=(url, body, due, started, log, lock)))
        threads[-1].start()
    for t in threads:
        t.join()
    ok = [r for r in log if r["status"] == 200]
    took = max((r["done"] for r in log), default=seconds)
    return {"rate": rate, "sent": len(log), "per_second": len(ok) / max(took, seconds),
            "p95": percentile([r["done"] - r["due"] for r in ok], 95),
            "errors": 1 - len(ok) / len(log) if log else 0,
            "late": percentile([r["sent"] - r["due"] for r in log], 95) or 0}


def real_test(url, body, rates, seconds):
    total = sum(rates) * seconds
    if total > MOST_REQUESTS:
        sys.exit(f"about {total:.0f} requests. This script stops at {MOST_REQUESTS}. Lower the rates or the seconds")
    print(f"about {total:.0f} requests to {url}")
    print(" rate  sent  answered/s   p95 s  errors  left late by (p95)")
    for i, rate in enumerate(rates):
        row = real_level(url, body, rate, seconds, seed=1 + i)
        p95 = "   -  " if row["p95"] is None else f"{row['p95']:6.2f}"
        print(f"{rate:5g} {row['sent']:5}  {row['per_second']:9.2f}  {p95}  {row['errors']:6.1%}  {row['late']:.3f} s")
        if row["errors"] > 0.05:
            print("more than 5% errors: stopping here")
            break


class Small(BaseHTTPRequestHandler):
    """A small endpoint of our own: 8 at once, 0.1 s each, so 80 a second at most."""
    slots = threading.Semaphore(8)

    def do_GET(self):
        with self.slots:
            time.sleep(0.1)
        self.send_response(200)
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *args):
        pass


class SmallServer(ThreadingHTTPServer):
    daemon_threads, request_queue_size = True, 256


def local_test():
    server = SmallServer(("127.0.0.1", 0), Small)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        real_test(f"http://127.0.0.1:{server.server_port}/", None, [20, 40, 60, 80, 100], 4)
    finally:
        server.shutdown()


# ----- the lesson's numbers -----------------------------------------------------------------------

def show(name, value, row):
    print(f"   {name} {value:3g}: {row['per_second']:5.2f}/s  p95 {row['p95']:5.2f} s  errors {row['errors']:.1%}")


def main():
    print("1. Users who wait (closed)")
    ramp = [{"users": u, **measure(closed_test(u))} for u in (1, 2, 4, 8, 16, 32, 64)]
    for row in ramp:
        show("users", row["users"], row)
    assert [round(r["per_second"], 1) for r in ramp] == [0.5, 1.0, 2.0, 4.0, 4.0, 4.0, 4.0]
    assert [round(r["p95"], 1) for r in ramp] == [2.5, 2.5, 2.5, 2.5, 4.6, 8.6, 8.7]
    assert round(100 * ramp[-1]["errors"]) == 89 and all(r["errors"] == 0 for r in ramp[:-1])

    print("2. The knee:", knee(ramp), "users")
    assert knee(ramp) == 8 and knee(ramp[:3]) is None

    print("3. Arrivals that do not wait (open)")
    rates = [{"rate": r, **measure(open_test(r))} for r in (2, 2.5, 3, 3.5, 4, 4.5, 5)]
    for row in rates:
        show("rate ", row["rate"], row)
    assert [round(r["p95"], 1) for r in rates] == [2.5, 2.6, 3.2, 4.3, 6.6, 8.0, 8.2]
    assert [round(100 * r["errors"]) for r in rates] == [0, 0, 0, 0, 0, 7, 17]

    print("4. Capacity at p95 <= 4 s:", capacity(rates, 4), "a second")
    assert capacity(rates, 4) == 3 and math.ceil(20 / 3) + 1 == 8
    many = [capacity([{"rate": r, **measure(open_test(r, seed=s))} for r in (2, 2.5, 3, 3.5, 4)], 4) for s in range(1, 21)]
    print("   twenty seeds:", {c: many.count(c) for c in sorted(set(many))})
    assert {c: many.count(c) for c in set(many)} == {3: 14, 3.5: 6}

    print("5. Break it: one tiny prompt")
    fake = [{"users": u, **measure(closed_test(u, one_prompt=True))} for u in (4, 8, 16)]
    for row in fake:
        show("users", row["users"], row)
    assert [round(r["per_second"], 1) for r in fake] == [10.0, 20.0, 20.0]

    print("6. Break it: a load generator with 4 connections")
    seen = []
    for rate in (1, 2, 3):
        log = open_test(rate, connections=4)
        row = measure(log)
        from_sent = percentile([r["done"] - r["sent"] for r in log if 20 <= r["done"] < 320], 95)
        busy = sum(r["done"] - r["start"] for r in log if 20 <= r["done"] < 320) / 300 / 8
        seen.append((round(row["per_second"], 1), round(from_sent, 1), round(row["p95"]), round(100 * busy)))
        print(f"   rate {rate}: {row['per_second']:.1f}/s  p95 from leaving {from_sent:.1f} s, from due {row['p95']:.0f} s,"
              f" endpoint {busy:.0%} busy")
    assert seen == [(1.0, 2.5, 3, 24), (2.0, 2.5, 10, 49), (2.0, 2.5, 99, 50)]

    print("7. Little's law")
    assert all(adds_up(r) for r in ramp[:6]) and not adds_up({"users": 32, "per_second": 2.0, "mean": 2.0})

    print("8. Goodput at 5 a second, target 4 s, by length of the line")
    good = {line: round(goodput(open_test(5, line=line), 4), 1) for line in (0, 4, 8, 16, 24)}
    print("  ", good)
    assert good == {0: 3.3, 4: 3.9, 8: 3.5, 16: 0.1, 24: 0.0}

    print("9. Who may be tested")
    assert may_test("http://localhost:8000/") is None and may_test("https://staging.example.com/x", "staging.example.com") is None
    assert "yours" in may_test("https://staging.example.com/x") and "vendor" in may_test("https://api.openai.com/v1", "api.openai.com")
    print("All checks passed.")


if __name__ == "__main__":
    ask = argparse.ArgumentParser(description="Load testing: the lesson's simulation, or a test of an endpoint of your own.")
    ask.add_argument("--local", action="store_true", help="test a small endpoint started on this machine")
    ask.add_argument("--url")
    ask.add_argument("--own", help="the host name again, when it is not localhost")
    ask.add_argument("--body", help="a file with the JSON to POST")
    ask.add_argument("--rates", default="1,2,4")
    ask.add_argument("--seconds", type=int, default=30)
    a = ask.parse_args()
    if a.local:
        local_test()
    elif a.url:
        no = may_test(a.url, a.own)
        if no:
            sys.exit("Not started: " + no)
        real_test(a.url, Path(a.body).read_bytes() if a.body else None, [float(r) for r in a.rates.split(",")], a.seconds)
    else:
        main()
