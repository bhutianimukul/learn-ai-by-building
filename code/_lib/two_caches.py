# Supplied for the lesson "Prompt caching and semantic caching" (12-production/prompt-and-semantic-caching).
#
# 1. A PROMPT CACHE, simulated: which part of a request is read from the cache, and what it costs. It follows
#    the rules on Anthropic's page of 2026-12-26, simplified: one breakpoint, a lifetime that restarts on
#    every read, a minimum length. No request is sent. Token counts are invented.
#
# 2. A SEMANTIC CACHE over real sentence vectors. The 57 texts are the headings and the test questions of the
#    invented handbook (handbook.py), embedded once with all-MiniLM-L6-v2 (handbook_vectors.py). Which page
#    answers a question is the handbook's own label. The "model" that answers a miss is a stand-in that always
#    names the right page, so every wrong answer below is the cache's own.
# Standard library only.
import re

if "VECTORS" not in globals():             # on the page, handbook.py and handbook_vectors.py have already run
    from handbook import DOCS, NO_ANSWER, OLD, QUESTIONS
    from handbook_vectors import VECTORS

# Dollars per million tokens, Claude Sonnet 5.6, read on 2026-12-26.
INPUT, READ = 2.00, 0.10
WRITE = {5: 2.50, 60: 4.00}                # by lifetime in minutes
MINIMUM = 512                              # tokens. A shorter start is not cached, and no error is returned

# One request is a list of (text, tokens). `changes` says how often a part differs: 0 = only when you release.
PARTS = [{"name": "clock", "tokens": 20, "changes": 3},          # different in every request
         {"name": "tools", "tokens": 1_200, "changes": 0},
         {"name": "rules", "tokens": 1_500, "changes": 0},
         {"name": "customer", "tokens": 320, "changes": 2},      # different for every customer
         {"name": "handbook", "tokens": 6_000, "changes": 1},    # different once a day
         {"name": "question", "tokens": 60, "changes": 3}]


def request(parts, i):
    """Request number i: each part's text, with a number in it when the part is not the same as last time.
    Here every request comes from another customer, and all of them on the same day."""
    return [(f"{p['name']} {i}" if p["changes"] >= 2 else p["name"], p["tokens"]) for p in parts]


# ---------- working versions of what the lesson builds ----------

def shared_start(old, new):
    """Tokens at the start of `new` that repeat `old` exactly, part by part."""
    total = 0
    for a, b in zip(old, new):
        if a != b:
            break
        total += b[1]
    return total


def bill(requests, breakpoint_at, gap_minutes=0.5, lifetime=5):
    """Input cost of a run. `breakpoint_at`: how many parts from the start are marked for caching.
    Requests are `gap_minutes` apart. Returns dollars and the tokens of each kind."""
    last_used, cost = {}, {"read": 0, "written": 0, "fresh": 0}
    for i, parts in enumerate(requests):
        now = i * gap_minutes
        start, size = tuple(parts[:breakpoint_at]), sum(t for _, t in parts[:breakpoint_at])
        cost["fresh"] += sum(t for _, t in parts[breakpoint_at:])
        if size < MINIMUM:
            cost["fresh"] += size
        elif start in last_used and now - last_used[start] < lifetime:
            cost["read"] += size
            last_used[start] = now                       # a read starts the lifetime again
        else:
            cost["written"] += size
            last_used[start] = now
    dollars = (cost["read"] * READ + cost["written"] * WRITE[lifetime] + cost["fresh"] * INPUT) / 1_000_000
    return {"dollars": dollars, **cost}


def similarity(a, b):
    """Cosine similarity of two recorded texts. The vectors have length 1, so it is the dot product."""
    if (a, b) not in _seen:
        _seen[a, b] = _seen[b, a] = sum(x * y for x, y in zip(VECTORS[a], VECTORS[b]))
    return _seen[a, b]


_seen = {}

# Text -> the page that answers it. The headings of the current pages first, then the staff's questions, in
# the handbook's own order. A question the handbook cannot answer has only itself.
PAGE = {doc["title"]: doc["id"] for doc in DOCS if doc["id"] not in OLD}
PAGE.update({q["text"]: q["answers"][0] for q in QUESTIONS})
PAGE.update({q["text"]: q["id"] for q in NO_ANSWER})
STREAM = list(PAGE)


def lookup(question, cache, threshold):
    """The stored question to answer from, or None. `cache` is a list of questions already answered."""
    best = max(cache, key=lambda stored: similarity(question, stored), default=None)
    if best is not None and similarity(question, best) >= threshold:
        return best
    return None


def codes(text):
    """The codes in a text: BX-210, E41, BT-7704, SEV2."""
    return set(re.findall(r"\b[A-Z]+-?\d+\b", text))


def run_cache(stream, threshold, find=lookup):
    """Send the stream through an empty cache. Returns one (question, stored, right) per hit."""
    cache, hits = [], []
    for question in stream:
        stored = find(question, cache, threshold)
        if stored is None:
            cache.append(question)                       # a miss: ask the model, keep the answer
        else:
            hits.append((question, stored, PAGE[stored] == PAGE[question]))
    return hits
