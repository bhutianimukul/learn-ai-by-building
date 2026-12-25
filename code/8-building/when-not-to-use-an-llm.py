"""When a problem does not need an LLM: one task, three tools, each used where it wins.

Run:  python when-not-to-use-an-llm.py           no key needed, nothing is sent anywhere
      python when-not-to-use-an-llm.py --real    also sends at most 10 short requests to Claude or GPT,
                                                 if a key is set (ANTHROPIC_API_KEY or OPENAI_API_KEY)

Needs only the Python standard library, and code/_lib/commit_notes.py and code/_lib/llm.py
from this repository.

The task: turn commit subjects into release notes. Each commit needs three answers, and each
answer is a different kind of problem:

  ticket   "PAY-1432", or nothing      an exact value      -> a regular expression, with tests
  label    fix, feat, docs or chore    one of a few labels -> a rule when the team's prefix is there,
                                                              a small trained classifier when it is not
  note     a sentence for customers    new text            -> a language model, checked by code

The steps follow the lesson:

  1. parse: the rule, and the table of tests that pins it down
  2. train and classify: a classifier that learns by counting words in 200 labelled subjects
  3. route: rule first, classifier when it is sure enough, the rest passed on
  4. the bill (in the lesson's Go deeper): a model for every commit, against a model for the leftovers
  5. two ways it breaks: a rule that matches the wrong thing, a classifier with too few labels
  6. from Go deeper: the threshold, subjects outside the labels, patching keyword rules, a guard

No language model runs unless you pass --real. Every number printed without it is computed here.

One caution about the scores. The first 24 free-form test subjects gave the classifier 23 right, so 8 of
them were swapped for harder ones. The test set was changed after a score was seen: 20 of 24 shows how the
method behaves, and is not a clean estimate for another repository.
"""

import math
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from commit_notes import (FREEFORM, HOSTED_PRICE, KEYWORDS, LABEL_PROMPT, LABELS, NOTE_PROMPT, OUTSIDE, PREFIXED,
                          TEST, TRAIN, check_table, keyword_label, label_in, llm_cost, probabilities, tally, words)


# ----- 1. the rule ----------------------------------------------------------------------------

# "fix: ...", "feat(cart): ...", "docs(api)!: ...". The type, an optional scope in brackets,
# an optional "!", then a colon and a space. ^ means: only at the very start of the subject.
PREFIX = re.compile(r"^(fix|feat|docs|chore)(\([^)]*\))?!?: ")
# Two to five capital letters, a hyphen, digits: PAY-1432, WEB-907.
TICKET = re.compile(r"\b[A-Z]{2,5}-\d+\b")


def parse(subject):
    """What the fixed format says, and None where it says nothing. It never guesses."""
    m = PREFIX.match(subject)          # match: only at the start
    t = TICKET.search(subject)         # search: anywhere in the subject
    return {"label": m.group(1) if m else None, "ticket": t.group(0) if t else None}


# A deterministic function is tested with a table: an input, and the one answer that is right.
CASES = [
    ("fix(cart): crash when coupon is empty (PAY-1432)", {"label": "fix", "ticket": "PAY-1432"}),
    ("feat(api)!: orders endpoint returns cursor pagination API-77", {"label": "feat", "ticket": "API-77"}),
    ("docs: fix typo in refund guide (DOC-12)", {"label": "docs", "ticket": "DOC-12"}),
    ("Fix crash on empty wishlist (WEB-921)", {"label": None, "ticket": "WEB-921"}),
    ("fixed: the cart", {"label": None, "ticket": None}),
    ("chore: bump stripe sdk to 15.0", {"label": "chore", "ticket": None}),
]


def step_1():
    print("1. the rule, and its table of tests")
    failed = check_table(parse, CASES)
    assert failed == 0
    rule = tally(lambda s: parse(s)["label"], PREFIXED)
    free = tally(lambda s: parse(s)["label"], FREEFORM)
    tickets = sum(parse(ex["text"])["ticket"] == ex["ticket"] for ex in TEST)
    print(f"   label, 16 subjects with the prefix:  {rule['right']}/16 right")
    print(f"   label, 24 subjects without it:       answered {free['answered']}/24. It says None, it does not guess.")
    print(f"   ticket, all 40 subjects:             {tickets}/40 right\n")
    assert (rule["right"], free["answered"], tickets) == (16, 0, 40)


# ----- 2. the small classifier ------------------------------------------------------------------

def train(lines):
    """Counting is all the training there is: how often each word appeared under each label."""
    counts = {label: {} for label in LABELS}       # label -> word -> how many times
    totals = {label: 0 for label in LABELS}        # label -> how many training lines
    for text, label in lines:
        totals[label] += 1
        for w in words(text):
            counts[label][w] = counts[label].get(w, 0) + 1
    vocab = {w for seen in counts.values() for w in seen}
    return {"counts": counts, "totals": totals, "vocab": vocab}


def classify(model, text):
    """(label, share): the label whose word counts fit the subject best, and how much of the total it took."""
    shares = probabilities(model, text)
    label = max(shares, key=shares.get)
    return label, shares[label]


def step_2(model):
    print("2. three ways to label the 24 subjects that have no prefix")
    rows = [("prefix rule", lambda s: parse(s)["label"]),
            ("keyword rules", keyword_label),
            ("classifier", lambda s: classify(model, s)[0])]
    got = {}
    for name, fn in rows:
        got[name] = tally(fn, FREEFORM)
        print(f"   {name:14} answered {got[name]['answered']:>2}/24   right {got[name]['right']:>2}/24")
    print(f"   The classifier learned from {len(TRAIN)} labelled subjects and knows {len(model['vocab'])} words.")
    on_prefixed = tally(lambda s: classify(model, s)[0], PREFIXED)["right"]
    print(f"   On the 16 subjects WITH the prefix it gets {on_prefixed}/16. The rule gets 16/16.\n")
    assert got["keyword rules"] == {"answered": 14, "right": 8}
    assert got["classifier"] == {"answered": 24, "right": 20}
    assert on_prefixed == 15 and len(model["vocab"]) == 505


# ----- 3. the layers ---------------------------------------------------------------------------

def route(subject, model, threshold=0.6):
    """Each layer answers only when it is entitled to. The ticket always comes from the rule."""
    parsed = parse(subject)
    if parsed["label"]:                                    # layer 1: the convention was followed
        return {"label": parsed["label"], "by": "rule", "ticket": parsed["ticket"]}
    label, share = classify(model, subject)
    if share >= threshold:                                 # layer 2: the classifier is sure enough
        return {"label": label, "by": "classifier", "ticket": parsed["ticket"]}
    return {"label": None, "by": "llm", "ticket": parsed["ticket"]}     # layer 3: pass it on


def by_layer(model, threshold):
    out = {"rule": [0, 0], "classifier": [0, 0], "llm": [0, 0]}         # layer -> [handled, right]
    for ex in TEST:
        r = route(ex["text"], model, threshold)
        out[r["by"]][0] += 1
        out[r["by"]][1] += r["label"] == ex["label"]
    return out


def step_3(model):
    print("3. the layers, threshold 0.6")
    layers = by_layer(model, 0.6)
    for name, (handled, right) in layers.items():
        tail = "passed on, no label yet" if name == "llm" else f"{right} right"
        print(f"   {name:11} handled {handled:>2}   {tail}")
    leftovers = [ex["text"] for ex in TEST if route(ex["text"], model)["by"] == "llm"]
    for s in leftovers:
        print("      ->", s)
    print()
    assert layers == {"rule": [16, 16], "classifier": [17, 15], "llm": [7, 0]}
    assert by_layer(model, 0.9) == {"rule": [16, 16], "classifier": [8, 8], "llm": [16, 0]}
    return leftovers


# ----- 4. the bill ------------------------------------------------------------------------------

def step_4(leftovers):
    # llm_cost (in commit_notes.py) adds up one request per subject: the prompt plus the subject in,
    # one word out. Its token counts are our estimate, characters / 4, and leave out thinking tokens.
    print("4. the bill for the labels, at $0.10 in and $0.50 out per million tokens (estimated tokens)")
    everything = llm_cost([ex["text"] for ex in TEST], HOSTED_PRICE) / len(TEST) * 1000
    layered = llm_cost(leftovers, HOSTED_PRICE) / len(TEST) * 1000
    for name, per_1000 in [("a model labels every commit", everything), ("a model labels the leftovers", layered)]:
        print(f"   {name:29} ${per_1000:.4f} per 1,000 commits   ${per_1000 * 50_000:,.0f} a day at 50 million items a day")
    print(f"   The layered design sends {len(leftovers)} of {len(TEST)} to the model.\n")
    assert (round(everything, 4), round(layered, 4)) == (0.0117, 0.0020)
    return everything, layered


# ----- 5. two ways it breaks -----------------------------------------------------------------

def step_5():
    global TICKET
    print("5a. a rule that matches the wrong thing")
    subjects = ["fix: decode UTF-8 names in shipping label",
                "chore: switch hashing to SHA-256 (OPS-311)",
                "docs: dates use ISO-8601"]
    before = [parse(s)["ticket"] for s in subjects]
    loose, TICKET = TICKET, re.compile(r"\b(?:PAY|SHOP|WEB|API|DOC|OPS)-\d+\b")   # a ticket starts with a project key
    after = [parse(s)["ticket"] for s in subjects]
    still_right = sum(parse(ex["text"])["ticket"] == ex["ticket"] for ex in TEST)
    TICKET = loose
    for s, b, a in zip(subjects, before, after):
        print(f"   {str(b):9} -> {str(a):9} {s}")
    print(f"   With the stricter pattern the 40 test subjects are still {still_right}/40.\n")
    assert before == ["UTF-8", "SHA-256", "ISO-8601"] and after == [None, "OPS-311", None] and still_right == 40

    print("5b. a classifier with too few labels (24 subjects without a prefix; keyword rules get 8)")
    curve = {}
    for n in [4, 8, 20, 40, 80, 120, 160, 200]:
        small = train(TRAIN[:n])                       # TRAIN is interleaved: n lines hold n/4 of each label
        curve[n] = tally(lambda s: classify(small, s)[0], FREEFORM)["right"]
        print(f"   {n:>3} labelled lines   {curve[n]:>2}/24")
    print()
    assert curve == {4: 8, 8: 10, 20: 15, 40: 18, 80: 17, 120: 19, 160: 19, 200: 20}


# ----- 6. from Go deeper ------------------------------------------------------------------------

def guard(note, subject):
    """May this model-written note be published? Not if it holds a ticket id (code adds those),
    and not if it holds a number that is not in the subject."""
    if re.search(r"\b[A-Z]{2,5}-\d+\b", note):
        return False
    allowed = set(re.findall(r"\d+", subject))
    return all(n in allowed for n in re.findall(r"\d+", note))


def step_6(model):
    print("6a. the threshold: what the classifier keeps, and how many of those are wrong")
    sweep = {}
    for threshold in [0.0, 0.5, 0.6, 0.8, 0.9, 0.95]:
        kept = [(classify(model, ex["text"]), ex["label"]) for ex in FREEFORM]
        kept = [(got, want) for (got, share), want in kept if share >= threshold]
        wrong = sum(got != want for got, want in kept)
        sweep[threshold] = (len(kept), wrong)
        print(f"   threshold {threshold:<4}  keeps {len(kept):>2} of 24   wrong among them {wrong}   passed on {24 - len(kept)}")
    print()
    assert sweep == {0.0: (24, 4), 0.5: (22, 3), 0.6: (17, 2), 0.8: (13, 1), 0.9: (8, 0), 0.95: (3, 0)}

    print("6b. subjects that fit none of the four labels: it still picks one")
    for s in OUTSIDE:
        label, share = classify(model, s)
        print(f"   {label:5} {share:.2f}  {s}")
    assert classify(model, "wip") == ("fix", 0.25)
    print()

    # Two patches, each made by reading failing subjects: 12 more keywords, and a new order for the
    # labels (the first match wins, so the order is a rule too). Scored apart, so that each gets its own credit.
    print("6c. patching the keyword rules by reading their failures")
    more = {"fix": ["null", "blank", "longer", "twice"], "feat": ["can", "let", "pay"],
            "docs": ["faq", "explain", "write"], "chore": ["tests", "logs"]}
    order = ["docs", "fix", "chore", "feat"]               # KEYWORDS has fix, feat, docs, chore
    rules = {"original rules": KEYWORDS,
             "12 more words": {label: KEYWORDS[label] + more[label] for label in KEYWORDS},
             "new order": {label: KEYWORDS[label] for label in order},
             "both": {label: KEYWORDS[label] + more[label] for label in order}}
    others = [{"text": t, "label": l} for t, l in TRAIN]   # 200 subjects that played no part in the patching
    rows = {}
    for name, keywords in rules.items():
        fn = lambda s: keyword_label(s, keywords)
        rows[name] = (tally(fn, FREEFORM)["right"], tally(fn, others)["right"])
        print(f"   {name:14} the 24 that were read: {rows[name][0]:>2}/24   the other 200: {rows[name][1]:>3}/200")
    print()
    assert rows == {"original rules": (8, 105), "12 more words": (19, 114), "new order": (11, 120), "both": (23, 131)}

    print("6d. a guard on text a model wrote (these three notes were written by hand, as examples)")
    subject = "fix(cart): crash when coupon is empty (PAY-1432)"
    notes = ["Fixed a crash in the cart when a coupon was empty.",
             "Fixed a crash in the cart when a coupon was empty (PAY-1423).",
             "Fixed a crash that hit 40% of carts with an empty coupon."]
    verdicts = [guard(n, subject) for n in notes]
    for n, ok in zip(notes, verdicts):
        print(f"   {'publish' if ok else 'hold   '}  {n}")
    print()
    assert verdicts == [True, False, False]
    return rows


def timing(model):
    print("7. time on this machine, for all 40 subjects (your numbers will differ)")
    for name, fn in [("rule", parse), ("classifier", lambda s: classify(model, s))]:
        start = time.perf_counter()
        for _ in range(100):
            for ex in TEST:
                fn(ex["text"])
        print(f"   {name:11} {(time.perf_counter() - start) / 100 * 1000:.3f} ms for 40 subjects")
    print()


def real(leftovers):
    """Sends the leftovers for a label, and three subjects for a note, to a real model."""
    from llm import LLMError, chat
    try:
        first = chat([{"role": "user", "content": LABEL_PROMPT + leftovers[0]}])
    except LLMError as e:
        print("The request failed:", e.kind, e.message)
        return
    if first["provider"] == "standin":
        print("No key is set, so nothing was sent. The stand-in is not a language model and is not used here.")
        return
    print(f"8. the leftovers, labelled by {first['model']}")
    wanted = {ex["text"]: ex["label"] for ex in TEST}
    replies = [first] + [chat([{"role": "user", "content": LABEL_PROMPT + s}]) for s in leftovers[1:]]
    right = 0
    for s, reply in zip(leftovers, replies):
        got = label_in(reply["text"])
        right += got == wanted[s]
        print(f"   wanted {wanted[s]:5} got {str(got):5} {s}")
    print(f"   {right}/{len(leftovers)} right\n")
    for s in ["fix(cart): crash when coupon is empty (PAY-1432)", "npe in cart svc when coupon is null",
              "customers can now pause a subscription"]:
        note = chat([{"role": "user", "content": NOTE_PROMPT + s}])["text"].strip()
        ticket = parse(s)["ticket"]                       # the id comes from the rule, never from the model
        line = note + (f" ({ticket})" if ticket else "")
        print(f"   {'publish' if guard(note, s) else 'hold   '}  {line}")


if __name__ == "__main__":
    step_1()
    MODEL = train(TRAIN)
    step_2(MODEL)
    LEFTOVERS = step_3(MODEL)
    step_4(LEFTOVERS)
    step_5()
    step_6(MODEL)
    timing(MODEL)
    if "--real" in sys.argv:
        real(LEFTOVERS)
