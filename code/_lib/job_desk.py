# Supplied for the lesson "Ship 2: streaming and background jobs" (12-production/streaming-and-background-jobs).
#
# What is real here and what is not
#   Upstream     a STAND-IN for a model's stream. It writes fixed pieces, one per turn of the event loop. Its `written`
#                counter plays the bill. No model runs and nothing is sent anywhere
#   read_events  a small reader for server-sent events, by the rules of the web standard
#   the queue    a real SQLite table with real UPDATE statements
#   the clock    a number. simulate() steps it second by second, so nobody waits
#
# Standard library only. sqlite3 is part of Python, and of the Python that runs in the page.
import asyncio
import json
import sqlite3

TEXT = ["Your", " order", " left", " on", " Monday", ".\n\n", "It", " arrives", " on", " Thursday", "."]


# ---------- a stream from the model ----------

class Broken(Exception):
    """The vendor's stream ended with an error. The text is for us, not for our users."""


class Upstream:
    """The connection to the vendor. The model writes whether or not anybody reads, until close() or the end."""

    def __init__(self, pieces=TEXT, breaks_after=None):
        self.pieces, self.breaks_after = list(pieces), breaks_after
        self.written, self.closed, self.line, self.task = 0, False, asyncio.Queue(), None

    async def _write(self):
        for i, piece in enumerate(self.pieces):
            await asyncio.sleep(0)
            if i == self.breaks_after:
                self.line.put_nowait(Broken("529 overloaded, organisation acme-prod"))
                return
            self.written += 1
            self.line.put_nowait(piece)
        self.line.put_nowait(None)

    def __aiter__(self):
        self.task = asyncio.create_task(self._write())
        return self

    async def __anext__(self):
        item = await self.line.get()
        if item is None:
            raise StopAsyncIteration
        if isinstance(item, Exception):
            raise item
        return item

    async def close(self):
        self.closed = True
        if self.task:
            self.task.cancel()


def read_events(text):
    """What a browser makes of the bytes: [(event, data)]. Unknown fields are ignored, as the standard says."""
    events, name, data = [], "message", []
    for line in text.split("\n"):
        if line == "":
            if data:
                events.append((name, "\n".join(data)))
            name, data = "message", []
            continue
        field, _, value = line.partition(":")
        value = value.removeprefix(" ")
        if field == "event":
            name = value
        elif field == "data":
            data.append(value)
    return events


async def deliver(frames, leaves_after=None):
    """Plays the web server. Sends frames until the end, or until the reader has gone, and then closes the generator.
    After that it lets the event loop turn 100 times, so work that was left running shows. Returns the text sent."""
    sent = []
    async for frame in frames:
        sent.append(frame)
        if len(sent) == leaves_after:
            break
    await frames.aclose()
    for _ in range(100):
        await asyncio.sleep(0)
    return "".join(sent)


# ---------- the queue ----------

def new_queue():
    db = sqlite3.connect(":memory:", isolation_level=None)        # every statement is saved at once
    db.execute("""CREATE TABLE jobs (
        id INTEGER PRIMARY KEY, key TEXT UNIQUE, owner TEXT, work TEXT, state TEXT DEFAULT 'queued',
        worker TEXT, lease_until REAL, tries INTEGER DEFAULT 0, result TEXT)""")
    db.execute("CREATE TABLE events (job INTEGER, n INTEGER, name TEXT, data TEXT, PRIMARY KEY (job, n))")
    return db


def state(db, job):
    return db.execute("SELECT state FROM jobs WHERE id = ?", (job,)).fetchone()[0]


def renew(db, job, worker, now, lease=30):
    """The heartbeat: still working, give me `lease` more seconds. False when the job is no longer ours."""
    return db.execute("UPDATE jobs SET lease_until = ? WHERE id = ? AND worker = ? AND state = 'running'",
                      (now + lease, job, worker)).rowcount == 1


def bury(db, now, most=3):
    """A job whose lease ran out on its last allowed try is failed. A person looks at it."""
    db.execute("UPDATE jobs SET state = 'failed' WHERE state = 'running' AND lease_until <= ? AND tries >= ?", (now, most))


# ---------- working versions of what the lesson builds ----------

def frame(event, data):
    """One server-sent event. JSON turns a line break inside the text into the two characters \\n."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


async def relay(upstream):
    """The model's stream as our own stream. It always ends with done or failed, and it always closes the vendor's."""
    try:
        async for piece in upstream:
            yield frame("delta", {"text": piece})
        yield frame("done", {})
    except Broken:
        yield frame("failed", {"message": "The answer stopped early. Try again."})
    finally:
        await upstream.close()


def submit(db, key, work, owner="ana"):
    """Returns (status, job id). The same key gives the same job."""
    db.execute("INSERT INTO jobs (key, work, owner) VALUES (?, ?, ?) ON CONFLICT (key) DO NOTHING", (key, work, owner))
    return 202, db.execute("SELECT id FROM jobs WHERE key = ?", (key,)).fetchone()[0]


def claim(db, worker, now, lease=30):
    """Take the oldest job that is waiting, or whose worker went silent. Returns (id, work) or None."""
    return db.execute("""
        UPDATE jobs SET state = 'running', worker = ?, lease_until = ?, tries = tries + 1
        WHERE id = (SELECT id FROM jobs
                    WHERE state = 'queued' OR (state = 'running' AND lease_until <= ?)
                    ORDER BY id LIMIT 1)
        RETURNING id, work""", (worker, now + lease, now)).fetchone()


def finish(db, job, worker, result):
    """Save the result, if the job is still ours. Returns True when it was saved."""
    return db.execute("UPDATE jobs SET state = 'done', result = ? WHERE id = ? AND worker = ? AND state = 'running'",
                      (result, job, worker)).rowcount == 1


def simulate(seconds, lease=30, beat=None, dies_at=None, early=False, most=3, end=600, claim=claim, finish=finish):
    """One job and two workers, A and B. The job needs `seconds` of work each time somebody starts it.
    `beat`: renew the lease every so many seconds. `dies_at`: worker A is killed at that second.
    `early`: the job leaves the queue when it is claimed, not when it is finished.
    Returns {"log": [(second, worker, what)], "paid": times started, "state": the end}."""
    db, log, busy, dead = new_queue(), [], {}, set()
    submit(db, "k1", "report")
    for now in range(end):
        if now == dies_at:
            dead.add("A")
            if busy.pop("A", None) is not None:
                log.append((now, "A", "killed"))
        for worker in sorted(busy):
            begun = busy[worker]
            if now - begun == seconds:
                del busy[worker]
                saved = True if early else finish(db, 1, worker, "the report")
                if early:
                    db.execute("UPDATE jobs SET result = 'the report' WHERE id = 1")
                log.append((now, worker, "saved" if saved else "too late"))
            elif beat and (now - begun) % beat == 0:
                renew(db, 1, worker, now, lease)
        before = state(db, 1)
        bury(db, now, most)
        if state(db, 1) == "failed" != before:
            log.append((now, "-", "given up"))
        for worker in ("A", "B"):
            if worker not in dead and worker not in busy and claim(db, worker, now, lease):
                busy[worker] = now
                log.append((now, worker, "started"))
                if early:
                    db.execute("UPDATE jobs SET state = 'done' WHERE id = 1")
    result = db.execute("SELECT result FROM jobs WHERE id = 1").fetchone()[0]
    ended = state(db, 1)
    return {"log": log, "paid": sum(what == "started" for _, _, what in log),
            "state": "lost" if ended == "done" and not result else ended}


def ben_waits(claim, workers=2, seconds=60):
    """Ana sends 100 jobs at second 0. Ben sends one at second 10. Seconds until somebody starts Ben's."""
    db = new_queue()
    for i in range(100):
        submit(db, f"ana-{i}", "report", "ana")
    for now in range(0, 100 * seconds, 10):
        if now == 10:
            ben = submit(db, "ben-1", "report", "ben")[1]
        for name, job in db.execute("SELECT worker, id FROM jobs WHERE state = 'running' AND lease_until <= ?", (now,)).fetchall():
            finish(db, job, name, "the report")           # here the lease is as long as the job, so it ends on time
        free = workers - db.execute("SELECT COUNT(*) FROM jobs WHERE state = 'running'").fetchone()[0]
        for i in range(free):
            taken = claim(db, f"worker {now}-{i}", now, seconds)
            if taken and now >= 10 and taken[0] == ben:
                return now - 10


def add_event(db, job, name, data):
    """Append to the job's own log, with the next number. Returns the number."""
    return db.execute("""INSERT INTO events (job, n, name, data)
        SELECT ?, COALESCE(MAX(n), 0) + 1, ?, ? FROM events WHERE job = ? RETURNING n""",
        (job, name, json.dumps(data), job)).fetchone()[0]


def events_after(db, job, last_id=None):
    """The frames a reader has not seen yet. `last_id` is the text of the Last-Event-ID header, or None."""
    rows = db.execute("SELECT n, name, data FROM events WHERE job = ? AND n > ? ORDER BY n", (job, int(last_id or 0)))
    return [f"id: {n}\nevent: {name}\ndata: {data}\n\n" for n, name, data in rows]


def claim_fair(db, worker, now, lease=30):
    """Like claim, but the owner with the fewest running jobs goes first. Then the oldest job."""
    return db.execute("""
        UPDATE jobs SET state = 'running', worker = ?, lease_until = ?, tries = tries + 1
        WHERE id = (SELECT id FROM jobs AS j
                    WHERE state = 'queued' OR (state = 'running' AND lease_until <= ?)
                    ORDER BY (SELECT COUNT(*) FROM jobs AS r WHERE r.owner = j.owner AND r.state = 'running'
                              AND r.lease_until > ?), id LIMIT 1)
        RETURNING id, work""", (worker, now + lease, now, now)).fetchone()
