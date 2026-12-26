# Supplied for the lesson "System design: search over a company's documents" (9-rag/system-design-rag).
#
# Merrowdale, an engineering consultancy, does not exist. We invented the company, its pages, its people and every
# number below. No model runs, and nothing was searched. The rates are GUESSES of the kind you write down before
# anything is built. A measurement replaces them later. The three model prices and the embedding price are real
# list prices, read on 2026-12-26.
#
# A DESIGN has six choices:
#   search    "words", "meaning" or "hybrid"
#   rerank    how many candidates a reranker reads: 0 (no reranker), 20 or 100
#   pages     how many pieces go into the prompt: 3, 5, 10 or 20
#   model     "large" or "small"
#   sync      how the index hears about changes: "night", "poll" (every 10 minutes) or "events"
#   live      True: ask the source about each winner, right before the prompt
#
# widgets/system-design-rag.js holds a copy of month() and broken_limits(). Change both. Standard library only.

DOCUMENTS, PIECES, TOKENS, DIMS = 400_000, 6, 400, 1024     # pieces of a document, tokens of a piece, numbers of a vector
QUESTIONS = 150_000                                         # a month, 5,000 a day
EMBED_PRICE = 0.02                                          # dollars for a million tokens

NEEDS = {"right": 85, "edit": 15, "closed": 1, "seconds": 2.0, "dollars": 1500}

# Of 100 questions, for how many is the right piece among the first 3, 5, 10, 20, 100?
FOUND = {"words":   {3: 62, 5: 68, 10: 75, 20: 80, 100: 88},
         "meaning": {3: 68, 5: 75, 10: 82, 20: 87, 100: 94},
         "hybrid":  {3: 74, 5: 81, 10: 88, 20: 92, 100: 97}}
KEEP = {3: 90, 5: 94, 10: 97, 20: 99}                       # of 100 right candidates, how many a reranker puts among the best k
ANSWERS = {"large": 95, "small": 85}                        # of 100 questions with the right piece in the prompt, how many come out right
PRICE = {"large": (2, 10), "small": (0.10, 0.50)}           # dollars for a million tokens, in and out
RULES, OUT = 400, 200                                       # tokens: rules and question, and the answer

MACHINES = 300                                              # dollars a month: database, workers, embedding of changes
RERANK_PRICE = {0: 0, 20: 30, 100: 150}                     # dollars a month
SYNC_PRICE = {"night": 0, "poll": 20, "events": 60}         # dollars a month

SEARCH_MS = {"words": 40, "meaning": 90, "hybrid": 100}     # slow cases (p95), in thousandths of a second
RERANK_MS = {0: 0, 20: 150, 100: 600}
LIVE_MS = 100
FIRST_WORD_MS = {"large": 900, "small": 400}                # and 20 more for each piece in the prompt

# Minutes until the index knows, at worst. "poll" asks the source for pages changed since the last time. It sees edits.
# A new permission or a deletion is not an edit, so these wait for the full comparison at night.
HEARS = {"night":  {"edit": 1440, "permission": 1440, "deletion": 1440},
         "poll":   {"edit": 10,   "permission": 1440, "deletion": 1440},
         "events": {"edit": 2,    "permission": 2,    "deletion": 2}}

DRAFT = {"search": "meaning", "rerank": 0, "pages": 5, "model": "large", "sync": "night", "live": False}

GRID = [{"search": s, "rerank": r, "pages": k, "model": m, "sync": y, "live": v}
        for s in FOUND for r in (0, 20, 100) for k in (3, 5, 10, 20) for m in ANSWERS for y in HEARS for v in (False, True)]


# ---------- working versions of what the lesson builds ----------

def size(documents, pieces=PIECES, tokens=TOKENS, dims=DIMS):
    """What the index holds and what the first embedding costs."""
    vectors = documents * pieces
    return {"vectors": vectors, "gigabytes": vectors * dims * 4 / 1e9, "dollars": vectors * tokens / 1e6 * EMBED_PRICE}


def latest(change, design):
    """Minutes, at worst, until a change at the source counts for the person who asks."""
    if design["live"] and change != "edit":
        return 0
    return HEARS[design["sync"]][change]


def right(design):
    """Of 100 questions, how many get a right answer."""
    k, depth = design["pages"], design["rerank"]
    found = FOUND[design["search"]][depth] * KEEP[k] / 100 if depth else FOUND[design["search"]][k]
    return found * ANSWERS[design["model"]] / 100


def dollars(design):
    """The bill for a month."""
    price_in, price_out = PRICE[design["model"]]
    tokens_in = RULES + design["pages"] * TOKENS
    models = QUESTIONS * (tokens_in * price_in + OUT * price_out) / 1e6
    return models + MACHINES + RERANK_PRICE[design["rerank"]] + SYNC_PRICE[design["sync"]]


def seconds(design):
    """Until the first word, in a slow case. The slow cases of the parts are added, which is a rough upper guess."""
    return (SEARCH_MS[design["search"]] + RERANK_MS[design["rerank"]] + (LIVE_MS if design["live"] else 0)
            + FIRST_WORD_MS[design["model"]] + 20 * design["pages"]) / 1000


def month(design):
    return {"right": right(design), "edit": latest("edit", design),
            "closed": max(latest("permission", design), latest("deletion", design)),
            "seconds": seconds(design), "dollars": dollars(design)}


def broken_limits(design, needs=NEEDS):
    m = month(design)
    return ([] if m["right"] >= needs["right"] - 1e-9 else ["right"]) + [
        name for name in ("edit", "closed", "seconds", "dollars") if m[name] > needs[name] + 1e-9]


def cheapest(needs=NEEDS):
    """The design of GRID with the smallest bill that keeps every limit. None when none does."""
    return min((d for d in GRID if not broken_limits(d, needs)), key=lambda d: (round(dollars(d), 2), d["pages"]), default=None)


# ---------- step 4: one question, and who may read what ----------

# The best 8 pages for "What day rate did we offer Norvale?", best first. The index chose them with its own copy of the
# permissions, from last night. The source is what the wiki says now, at 10:05. "offer-norvale" was closed at 10:00.
QUESTION = "What day rate did we offer Norvale?"
RANKED = ["offer-norvale", "norvale-kickoff", "norvale-minutes-3", "day-rates-2026", "norvale-minutes-2",
          "offers-how-to", "norvale-contacts", "travel-costs"]
SOURCE = {"offer-norvale": {"board"}, "norvale-kickoff": {"bridges"}, "norvale-minutes-3": {"bridges"},
          "day-rates-2026": {"staff"}, "norvale-minutes-2": None, "offers-how-to": {"staff"},
          "norvale-contacts": {"bridges"}, "travel-costs": {"staff"}}               # None: the page was deleted
PEOPLE = {"iva": {"staff", "bridges"}, "tom": {"staff", "board"}}


def ask_source(person, page):
    """True or False, from the source itself. A page that is gone gives False."""
    readers = SOURCE.get(page)
    return bool(readers and readers & PEOPLE[person])


def for_prompt(person, ranked, may_read, k=5):
    """Walks down the ranking until k pages are confirmed. No clear yes, no page."""
    out = []
    for page in ranked:
        if len(out) == k:
            break
        if may_read(person, page) is True:
            out.append(page)
    return out


# ---------- the experiments and exercises ----------

# Per source: its share of the questions, its share of the documents, and for how many of 100 questions the search finds the page.
SOURCES = {"wiki": {"questions": 60, "documents": 25, "found": 95},
           "tickets": {"questions": 30, "documents": 15, "found": 92},
           "files": {"questions": 10, "documents": 60, "found": 50}}


def average(weight):
    return sum(s[weight] * s["found"] for s in SOURCES.values()) / 100


def ceilings(design):
    """Points of right answers to win if one stage were perfect."""
    a, b, c = FOUND[design["search"]][design["rerank"]] / 100, KEEP[design["pages"]] / 100, ANSWERS[design["model"]] / 100
    now = a * b * c
    return {"search": 100 * (b * c - now), "reranker": 100 * (a * c - now), "model": 100 * (a * b - now)}


def to_delete(indexed, listed, limit=0.02):
    """Pages of the index that the source no longer lists. None when that is too many to believe."""
    lost = set(indexed) - set(listed)
    return None if len(lost) > limit * len(indexed) else sorted(lost)
