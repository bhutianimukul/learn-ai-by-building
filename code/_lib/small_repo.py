"""Supplied for the lesson 9-rag/file-search-with-grep: a small repository held in memory, three search tools,
12 labelled questions, a scripted stand-in for the model that chooses the searches, and an index search to compare with.

The repository belongs to Brindle Lockers, the invented company of module 9. We wrote every file for this course on
2026-12-26. The code in it is text to be searched. It is never run. Standard library only.

FILES       {path: text}
IGNORED     folders that .gitignore names. grep and the index skip them, glob_files does not
glob_files(pattern)                         paths whose name fits, sorted
grep(pattern, glob, mode, limit)            lines that match a regular expression
read(path, offset, limit)                   part of one file, with line numbers
tokens(text)                                characters / 4, rounded up. An estimate, not a tokenizer
QUESTIONS   12 questions. `facts` are the pieces of text that answer it. All must be on the model's desk
stand_in(question, history, guesses)        rules, not a model: the next tool request, or None to answer
investigate(question, tools, guesses)       the loop: run what the stand-in asks for, until it stops
make_chunks(), code_words(text)             what the index is built from: pieces of 12 lines, and a tokenizer for code
index_search(question, chunks, index, search)   the other way: best 3 chunks by BM25, in one go
The widget of the page reads TREE and QUESTIONS from this file, so there is one copy of them.
"""
import json
import re

TREE = r'''
=== .gitignore
build/
*.log
=== README.md
# Brindle locker service

Runs the parcel lockers: doors, pickup codes, refunds and courier badges.

- `src/doors` talks to the hardware
- `src/codes` makes pickup codes and sends them
- `src/payments` moves money
- `docs` holds the runbooks

Run the tests with `make test`. Read `docs/deploy.md` before you release.
=== build/bundle.py
# Generated on 2026-05-06. Do not edit.
MAX_OPEN_SECONDS = 90
RESEND_AFTER = 30
def extend_code(code, hours=48): code.hours += hours; return code
def refund(parcel, euros, agent): return Payment(parcel.card, -euros)
=== config/limits.toml
# Read by src/common/settings.py when the service starts.
[refunds]
agent_max_euros = 40
lead_max_euros = 400

[codes]
valid_hours = 72
extension_hours = 24

[badges]
block_within_minutes = 5
=== docs/deploy.md
# Deploy the locker service

Merge to main. The pipeline deploys to 5 percent of lockers and waits 30 minutes.
If the error rate stays under 1 percent, it goes on to all of them.
Do not deploy after 15:00 on a Friday.

To undo a release, run `lockerctl rollback` with the last good version.
=== docs/hardware.md
# Hardware notes

The BX-200 and the BX-210 use the same backup battery, part BT-7704.
Replace it every 3 years, or when the console shows a charge below 60 percent.
The door sensor is a magnet and a reed switch. A strap in the latch keeps it open.
=== src/codes/pickup.py
"""Pickup codes: make, extend, expire."""
import secrets
from datetime import timedelta

from common.audit import audit
from common.errors import CodeError
from common.settings import LIMITS


def new_code(parcel):
    code = f"{secrets.randbelow(10**6):06d}"
    parcel.code = code
    parcel.expires = parcel.delivered + timedelta(hours=LIMITS["codes"]["valid_hours"])
    audit("code.new", parcel.id)
    return code


def extend_code(parcel, agent):
    """Give the customer one more day. Works once per parcel."""
    if parcel.extended:
        raise CodeError("a code can be extended once")
    parcel.expires += timedelta(hours=LIMITS["codes"]["extension_hours"])
    parcel.extended = True
    audit("code.extend", parcel.id, by=agent)


def check_code(parcel, typed, now):
    if now > parcel.expires:
        raise CodeError("this code has expired")
    if not secrets.compare_digest(parcel.code, typed):
        raise CodeError("wrong code")
    return True
=== src/codes/sms.py
"""Sends the pickup code to a phone."""
import time

from common.audit import audit
from common.errors import LockerError

RESEND_AFTER = 45      # seconds, so that two taps do not send two messages


def send_sms(gateway, phone, code, last_sent=0.0):
    if time.time() - last_sent < RESEND_AFTER:
        raise LockerError("E60", "too soon")
    gateway.post(to=phone, body=f"Your Brindle code is {code}")
    audit("sms.sent", phone[-4:])
=== src/common/audit.py
"""The audit log: who did what, and when."""
import json
import time


def audit(event, subject, by="system", sink=print):
    """Write one line. Never raises: a full disk must not stop a door from opening."""
    try:
        sink(json.dumps({"at": time.time(), "event": event, "subject": subject, "by": by}))
    except OSError:
        pass
=== src/common/errors.py
"""Every error the locker can show, with its number."""

MEANING = {
    "E17": "no mobile network",
    "E41": "door open for too long",
    "E52": "latch did not move",
    "E60": "message sent too recently",
}


class LockerError(Exception):
    def __init__(self, number, detail=""):
        super().__init__(f"{number}: {MEANING[number]} {detail}".strip())
        self.number = number


class CodeError(Exception):
    """A pickup code was refused."""
=== src/common/settings.py
"""Reads the limits once, when the service starts."""
import tomllib
from pathlib import Path

LIMITS = tomllib.loads(Path("config/limits.toml").read_text())
=== src/couriers/badges.py
"""Courier badges. The depot manager creates and blocks them."""
from common.audit import audit
from common.settings import LIMITS


def create_badge(depot, courier):
    badge = depot.printer.new(courier.id)
    audit("badge.new", courier.id, by=depot.manager)
    return badge


def block_badge(depot, courier):
    """Call this on the courier's last day. Every locker must know within a few minutes."""
    depot.publish("badge.blocked", courier.id, ttl=LIMITS["badges"]["block_within_minutes"] * 60)
    audit("badge.block", courier.id, by=depot.manager)
=== src/doors/latch.py
"""Opens and closes one compartment."""
from common.audit import audit
from common.errors import LockerError


def open_door(door, parcel):
    door.motor.pull(ms=300)
    if not door.moved():
        raise LockerError("E52", door.name)
    audit("door.open", parcel.id)


def heat_latch(door, outside):
    """Below minus 15 degrees the latch can stick."""
    if outside < -15:
        door.heater.on()
=== src/doors/sensor.py
"""Watches the door sensor."""
from common.errors import LockerError

MAX_OPEN_SECONDS = 60


def check_door(door, now):
    """Raise E41 when a door has been open for too long."""
    if door.is_open and now - door.opened_at > MAX_OPEN_SECONDS:
        door.compartment.in_service = False
        raise LockerError("E41", door.name)
=== src/jobs/nightly.py
"""Runs at 02:00."""
from common.audit import audit


def return_unclaimed(parcels, now, depot):
    """Parcels whose code has expired go back to the depot with the next courier."""
    for parcel in parcels:
        if now > parcel.expires and not parcel.collected:
            depot.pickup_list.append(parcel)
            audit("parcel.return", parcel.id)


def backup_database(db, store):
    store.put(db.dump(), keep_days=35)
    audit("db.backup", "parcels")
=== src/payments/invoice.py
"""Invoices for partner shops."""


def invoice_total(lines):
    return round(sum(line.price * line.count for line in lines), 2)


def invoice_text(shop, lines):
    return f"{shop.name}: {invoice_total(lines):.2f} EUR, due in 30 days"
=== src/payments/refunds.py
"""Refunds to a customer's card."""
from common.audit import audit
from common.settings import LIMITS


def refund(parcel, euros, agent):
    """Send the amount back. Agents up to a limit, larger sums need the support lead."""
    limit = LIMITS["refunds"]["lead_max_euros" if agent.is_lead else "agent_max_euros"]
    if euros > limit:
        raise PermissionError(f"{agent.name} may approve up to {limit} euros")
    parcel.card.credit(euros)
    audit("refund.sent", parcel.id, by=agent.name)
=== tests/test_doors.py
from doors.sensor import MAX_OPEN_SECONDS, check_door


def test_open_too_long(door):
    door.opened_at = 0
    with raises(LockerError, match="E41"):
        check_door(door, now=MAX_OPEN_SECONDS + 1)
=== tests/test_pickup.py
from codes.pickup import check_code, extend_code, new_code


def test_extend_adds_a_day(parcel):
    before = parcel.expires
    extend_code(parcel, agent="kit")
    assert (parcel.expires - before).total_seconds() == 24 * 3600


def test_extend_works_once(parcel):
    extend_code(parcel, agent="kit")
    with raises(CodeError):
        extend_code(parcel, agent="kit")


def test_wrong_code(parcel):
    new_code(parcel)
    with raises(CodeError):
        check_code(parcel, "000000", now=parcel.delivered)
=== tests/test_refunds.py
from payments.refunds import refund


def test_agent_limit(parcel, agent):
    with raises(PermissionError):
        refund(parcel, 41, agent)
'''


def _split(tree):
    files = {}
    for part in tree.split("\n=== ")[1:]:
        path, _, text = part.partition("\n")
        files[path] = text.rstrip("\n") + "\n"
    return files


FILES = _split(TREE)
IGNORED = ("build/",)

# kind "name": the question holds a name that is in the code. "meaning": it says it in other words.
# "every": the answer is a complete list. The questions, facts and guesses were written before any search was run, and
# not changed after. The tokenizer of the index was changed once after a first run, in the index's favour.
# "guess" is what we think a model might search for. It is our guess at a guess: no model was asked.
QUESTIONS = json.loads(r"""
[
{"id": "r01", "kind": "name", "text": "What does E41 mean?", "facts": ["door open for too long"]},
{"id": "r02", "kind": "name", "text": "What happens when extend_code is called twice?", "facts": ["a code can be extended once"]},
{"id": "r03", "kind": "name", "text": "What is MAX_OPEN_SECONDS set to?", "facts": ["MAX_OPEN_SECONDS = 60"]},
{"id": "r04", "kind": "name", "text": "What is agent_max_euros?", "facts": ["agent_max_euros = 40"]},
{"id": "r05", "kind": "meaning", "text": "Where do we give customers their money back?", "facts": ["def refund("], "guess": "refund"},
{"id": "r06", "kind": "meaning", "text": "A driver has left. How do we stop them from opening lockers?", "facts": ["def block_badge("], "guess": "badge"},
{"id": "r07", "kind": "meaning", "text": "How long until someone can get the text message again?", "facts": ["RESEND_AFTER = 45"], "guess": "resend"},
{"id": "r08", "kind": "meaning", "text": "What do we do with things nobody picked up?", "facts": ["def return_unclaimed("], "guess": "unclaimed"},
{"id": "r09", "kind": "every", "text": "Which files call audit()?", "facts": ["src/codes/pickup.py", "src/codes/sms.py", "src/couriers/badges.py", "src/doors/latch.py", "src/jobs/nightly.py", "src/payments/refunds.py"]},
{"id": "r10", "kind": "every", "text": "List every place that raises CodeError", "facts": ["a code can be extended once", "this code has expired", "wrong code"]},
{"id": "r11", "kind": "every", "text": "Which files import LIMITS?", "facts": ["src/codes/pickup.py", "src/couriers/badges.py", "src/payments/refunds.py"]},
{"id": "r12", "kind": "every", "text": "Which tests use check_door?", "facts": ["test_open_too_long"]}
]
""")


def tokens(text):
    """Characters / 4, rounded up. An estimate, not a tokenizer."""
    return -(-len(text) // 4)


# ---------- the three tools ----------

def glob_to_regex(glob):
    """`*` stays inside one folder, `**/` crosses folders, `{py,md}` is a choice."""
    out, i = "", 0
    while i < len(glob):
        if glob.startswith("**/", i):
            out, i = out + r"(?:[^/]+/)*", i + 3
        elif glob.startswith("**", i):
            out, i = out + ".*", i + 2
        elif glob[i] == "*":
            out, i = out + "[^/]*", i + 1
        elif glob[i] == "?":
            out, i = out + "[^/]", i + 1
        elif glob[i] == "{" and "}" in glob[i:]:
            end = glob.index("}", i)
            out, i = out + "(?:" + "|".join(re.escape(p) for p in glob[i + 1:end].split(",")) + ")", end + 1
        else:
            out, i = out + re.escape(glob[i]), i + 1
    return re.compile(out)


def glob_files(pattern="**/*"):
    fits = glob_to_regex(pattern)
    return "\n".join(sorted(p for p in FILES if fits.fullmatch(p))) or f"No file fits {pattern}"


def visible(glob="**/*"):
    """The files grep looks at: those that fit the glob and are not ignored."""
    fits = glob_to_regex(glob)
    return [p for p in sorted(FILES) if fits.fullmatch(p) and not p.startswith(IGNORED)]


def grep(pattern, glob="**/*", mode="content", limit=20):
    """mode "content": path:line:text. mode "files": only the paths. Says so when it cuts the list."""
    try:
        wanted = re.compile(pattern)
    except re.error as error:
        return f"Error: not a valid pattern: {error}. To search for this text as it is, use {re.escape(pattern)}"
    found = []
    for path in visible(glob):
        for number, line in enumerate(FILES[path].splitlines(), 1):
            if wanted.search(line):
                found.append(path if mode == "files" else f"{path}:{number}:{line.strip()}")
                if mode == "files":
                    break
    if not found:
        return f"No matches for {pattern}"
    shown = "\n".join(found[:limit])
    if len(found) > limit:
        shown += f"\n[cut: {limit} of {len(found)} shown. Narrow the pattern or the glob]"
    return shown


def read(path, offset=1, limit=40):
    if path not in FILES:
        near = [p for p in FILES if p.split("/")[-1] == path.split("/")[-1]]
        return f"Error: no file {path}." + (f' Did you mean "{near[0]}"?' if near else "")
    lines = FILES[path].splitlines()
    shown = [f"{n}\t{line}" for n, line in enumerate(lines, 1) if offset <= n < offset + limit]
    if not shown:
        return f"{path} has {len(lines)} lines. Nothing at line {offset}"
    left = len(lines) - (offset + limit - 1)
    return "\n".join(shown) + (f"\n[{left} more lines. Read on with offset={offset + limit}]" if left > 0 else "")


TOOLS = {"glob_files": glob_files, "grep": grep, "read": read}

# ---------- the scripted stand-in ----------

COMMON = set("a again an and are as at be by call called calls can do does every file files for from get give happens has have how in "
             "is it left like list long mean of on or our place raises set tests that the their them things this to twice until use "
             "we what when where which who with".split())
NAME = re.compile(r"\b(?:[A-Z]+-?\d[\d-]*|\w+_\w+|[A-Z]+[a-z]+[A-Z]\w*|[A-Z]{3,}|\w+\(\))")
DEFINES = r"^(?:def |class |\")?%s\w*\"?\s*(?:\(|=|:)"


def words_to_try(question, guesses=True):
    """Names first, then our guess, then the other words of the question, in order."""
    names = [n.removesuffix("()") for n in NAME.findall(question["text"])]
    plain = [w for w in re.findall(r"[a-z]+", question["text"].lower()) if w not in COMMON]
    guess = [question["guess"]] if guesses and "guess" in question else []
    return names or guess + plain


def stand_in(question, history, guesses=True):
    """The next request as (tool, arguments), or None: answer now. Rules written by us. This is not a model.

    history is [(tool, arguments, result), ...]. It greps one word at a time until something matches. A question for a
    complete list ends there. For any other question it reads 14 lines around the best match and stops.
    """
    words = words_to_try(question, guesses)
    if history and history[-1][0] == "read":
        return None
    if history:
        result = history[-1][2]
        hits = re.findall(r"^([^:\n]+):(\d+):(.*)$", result, re.M)
        if hits:
            if question["kind"] == "every":
                return None
            word = words[len(history) - 1]
            define = re.compile(DEFINES % re.escape(word), re.I)
            path, line, _ = next((h for h in hits if define.search(h[2])), None) or \
                next((h for h in hits if h[0].startswith("src/")), hits[0])
            return "read", {"path": path, "offset": max(1, int(line) - 3), "limit": 14}
    if len(history) < len(words):
        word = words[len(history)]
        return "grep", {"pattern": word if word != word.lower() or "_" in word or question["kind"] == "every" else f"(?i){word}"}
    return None


def investigate(question, tools=None, guesses=True, max_calls=8):
    """Runs the loop. `returned` is what the tools gave back. `sent` counts what the model reads over all its calls,
    because each call sends the question and every earlier request and result again."""
    tools = tools or TOOLS
    history, conversation, sent = [], question["text"], 0
    while True:
        sent += tokens(conversation)
        request = stand_in(question, history, guesses) if len(history) < max_calls else None
        if request is None:
            break
        name, arguments = request
        result = tools[name](**arguments)
        history.append((name, arguments, result))
        conversation += "\n" + json.dumps({name: arguments}) + "\n" + result
    seen = "\n".join(result for _, _, result in history)
    return {"history": history, "seen": seen, "found": has_facts(question, seen), "calls": len(history),
            "returned": sum(tokens(r) for _, _, r in history), "sent": sent}


def has_facts(question, text):
    """Is every piece of the answer in the text the model was given? It says nothing about what a model would write."""
    return all(fact in text for fact in question["facts"])


# ---------- the other way: an index of chunks ----------

def code_words(text):
    """A tokenizer for code: extend_code gives extend_code, extend and code. Common words are left out."""
    out = []
    for word in re.findall(r"[a-z0-9_]+(?:-[a-z0-9]+)*", text.lower()):
        out += [w for w in dict.fromkeys([word, *word.split("_")]) if w and w not in COMMON]
    return out


def make_chunks(size=12):
    """Every visible file, cut into pieces of 12 lines. The path is part of the text, so it can be found too."""
    chunks = {}
    for path in visible():
        lines = FILES[path].splitlines()
        for start in range(0, len(lines), size):
            chunks[f"{path}:{start + 1}"] = f"{path}\n" + "\n".join(lines[start:start + size])
    return chunks


def index_search(question, chunks, index, search, guesses=True, k=3):
    """`search` is the one in bm25.py. `index` is bm25.build_index(chunks, code_words). One search, the best k chunks.
    With `guesses` it gets the same extra word as the stand-in, so that both sides know the same."""
    query = question["text"] + (" " + question.get("guess", "") if guesses else "")
    seen = "\n\n".join(chunks[chunk_id] for chunk_id, _ in search(query, index)[:k])
    return {"seen": seen, "found": has_facts(question, seen), "calls": 1, "returned": tokens(seen),
            "sent": tokens(question["text"] + "\n" + seen)}


def board(run):
    """{kind: [found, questions]} plus the totals of tokens, for a function question -> result."""
    rows, totals = {}, {"calls": 0, "returned": 0, "sent": 0}
    for question in QUESTIONS:
        result = run(question)
        for kind in (question["kind"], "all"):
            row = rows.setdefault(kind, [0, 0])
            row[0] += result["found"]
            row[1] += 1
        for key in totals:
            totals[key] += result[key]
    return rows, totals
