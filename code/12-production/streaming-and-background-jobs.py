"""Ship 2, streaming and background jobs: a stream that stops paying when the reader leaves, and a queue that survives
a dead worker.

    python streaming-and-background-jobs.py

Runs everything on the lesson's page and checks its numbers. The queue is a real SQLite table. The model is a stand-in
that writes fixed pieces, and the clock is a number. Standard library only, nothing is sent anywhere.
"""
import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from job_desk import (TEXT, Upstream, add_event, ben_waits, claim, claim_fair, deliver, events_after, finish, frame,
                      new_queue, read_events, relay, simulate, submit)


async def leaky(upstream):
    async for piece in upstream:
        yield frame("delta", {"text": piece})
    yield frame("done", {})


def tell(story):
    for second, worker, what in story["log"]:
        print(f"    {second:3} s  {worker} {what}")
    print(f"    {story['state']}, paid for {story['paid']}")
    return story["state"], story["paid"]


def main():
    print("Step 1: events")
    events = read_events(asyncio.run(deliver(relay(Upstream()))))
    broken = read_events(asyncio.run(deliver(relay(Upstream(breaks_after=4)))))
    print("  good:  ", events[-2:], "\n  broken:", broken[-2:])
    assert "".join(json.loads(d)["text"] for e, d in events if e == "delta") == "".join(TEXT)
    assert events[-1] == ("done", "{}") and broken[-1][0] == "failed" and len(broken) == 5 and "acme" not in str(broken)

    print("Step 2: the reader leaves after 3 of 200 pieces")
    written = {}
    for handler in (leaky, relay):
        upstream = Upstream(["word "] * 200)
        asyncio.run(deliver(handler(upstream), leaves_after=3))
        written[handler.__name__] = upstream.written
    print("  the model wrote:", written)
    assert written["relay"] == 3 and written["leaky"] > 90        # the exact number depends on the event loop

    print("Step 3: one row per intention")
    db = new_queue()
    got = [submit(db, key, "report") for key in ("click-1", "click-1", "click-2")]
    print(" ", got)
    assert got == [(202, 1), (202, 1), (202, 2)]

    print("Step 4: A dies at 15, the job needs 20 s")
    assert tell(simulate(20, dies_at=15, claim=claim, finish=finish)) == ("done", 2)

    print("Experiment 1: the job leaves the queue when it is claimed")
    assert tell(simulate(20, dies_at=15, early=True)) == ("lost", 1)

    print("Experiment 2: 45 s of work, a lease of 30 s, nobody dies")
    assert tell(simulate(45)) == ("failed", 3)
    print("  with a heartbeat every 10 s")
    assert tell(simulate(45, beat=10)) == ("done", 1)
    assert simulate(45, lease=60)["state"] == "done" and simulate(90, lease=60)["state"] == "failed"
    assert simulate(45, most=10**9)["paid"] == 20            # no limit on tries, 10 minutes

    print("Go deeper")
    for done in (10, 20, 30):
        add_event(db, 1, "progress", {"documents": done})
    add_event(db, 1, "done", {})
    print("  after event 2:", events_after(db, 1, "2"))
    assert [e.split("\n")[0] for e in events_after(db, 1, "2")] == ["id: 3", "id: 4"]
    waits = ben_waits(claim), ben_waits(claim_fair)
    print("  Ben waits, oldest first and fair:", waits)
    assert waits == (2990, 50)
    assert round(120 / 3600 * 90, 9) == 3
    print("Every number on the page is as printed there.")


if __name__ == "__main__":
    main()
