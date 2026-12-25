---
id: 8-building/when-not-to-use-an-llm
title: When a problem does not need an LLM
build: One release-notes task solved three ways (a regular expression, a small classifier trained in the page, a language model), then layered so that each tool does only the part it wins.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["eval-basics", "token-pricing"]
widget: when-not-to-use-an-llm
sources:
  - Chip Huyen, AI Engineering (O'Reilly Media, 2025), table of contents, chapter 1 | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | opened 2026-12-25
  - Martin Zinkevich, Rules of Machine Learning (Google for Developers) | https://developers.google.com/machine-learning/guides/rules-of-ml | page updated 2025-08-25
  - Anthropic, Building effective agents | https://www.anthropic.com/research/building-effective-agents | 2024-12-19
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Anthropic, Code execution tool | https://platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool | opened 2026-12-25
  - Conventional Commits 1.0.0 | https://www.conventionalcommits.org/en/v1.0.0/ | opened 2026-12-25
  - scikit-learn 1.10 user guide, Naive Bayes | https://scikit-learn.org/stable/modules/naive_bayes.html | opened 2026-12-25
  - Kokkodis, Demsyn-Jones, Raghavan, Beyond the Hype: Embeddings vs. Prompting for Multiclass Classification Tasks | https://arxiv.org/abs/2504.04277 | 2025-11-11 (v3)
  - Thumbtack, Using Gen AI to Enhance Trust and Safety at Thumbtack | https://medium.com/thumbtack-engineering/using-genai-to-enhance-trust-and-safety-at-thumbtack-2b8355556f1f | 2025-01-02
  - Slack, Balancing Old Tricks with New Feats: AI-Powered Conversion From Enzyme to React Testing Library at Slack | https://slack.engineering/balancing-old-tricks-with-new-feats-ai-powered-conversion-from-enzyme-to-react-testing-library-at-slack/ | 2024-05-22
  - Intercom, Building a Better Language Detection Model for Fin | https://fin.ai/research/building-a-better-language-detection-model-for-fin | 2025-09-11
---

Before you choose a model, ask whether the problem needs one. Most features that "use AI" are several small problems in a row, and only some of them need a large language model (an [[LLM|llm]]). In this lesson you take one everyday task, release notes from commit messages, and solve it three ways: a [[regular expression|regular-expression]], a small [[classifier]] that you train in this page, and a language model. Each wins one part.

## Predict

<predict-q id="p-which-part" kind="choice">

Your team wants release notes written automatically. The input is each commit's subject, its first line, such as:

`fix(cart): crash when coupon is empty (PAY-1432)`

For every commit the tool needs the **ticket id**, the **section** it belongs in (Fixes, New, Documentation or Maintenance), and **one sentence** a customer can read. A teammate proposes: "Send each commit to a large language model and ask for all three."

Which one should not come from the model, even if you keep the model for the others?

- The sentence for customers
- The section
- <span data-correct>The ticket id</span>
- None of them: one call for all three is simplest

<div slot="reveal">

**The ticket id.** It is written in the subject in a fixed shape. One line of code finds it exactly, or reports that there is none.

A large model would probably copy the id correctly most of the time. "Most" is the problem: a note that links the wrong ticket tells a customer their bug is fixed when it is not, and nothing marks which note is wrong.

The sentence is the opposite case: new text, which your rules cannot write. The section sits in between. You will build all three.

</div>
</predict-q>

## Play

This is what you will build. Type a commit subject, or press an example. Three tools read it at once: **rules** (two regular expressions), a small **classifier** that learned from 200 labelled commit subjects by counting words, here in your browser, and, only if you load it, a very small **language model**. Nothing in this box calls a hosted model.

<three-ways id="bench"></three-ways>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="A common mistake, crossed out: a new problem, so call the LLM. The right version: first ask what kind of answer you need: an exact value, one of a few labels, or new text.">
  <text x="12" y="34" font-size="20">new problem → call the LLM</text>
  <path class="ink no" d="M6 30 L258 22"/>
  <text x="266" y="34" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 48 L40 72 M33 64 L40 74 L47 64"/>
  <text x="12" y="102" font-size="20">what kind of ANSWER?</text>
  <path class="ink hl" d="M10 111 Q120 119 236 110"/>
  <text x="24" y="142" font-size="18">exact value → code</text>
  <text x="24" y="168" font-size="18">one of a few labels → classifier</text>
  <text x="24" y="194" font-size="18">new text → language model</text>
</svg>
</figure>

Three things to try, in order:

1. Press **No prefix**: `checkout no longer charges twice on retry`. The rules say **no answer**. The classifier says `fix`, with a share of about 0.93. The share is its score for that label, out of 1.
2. Press **Trap**: `add missing null check in refund handler`. A person reads a bug fix. The classifier says `docs`, with a share of about 0.58. Remember that low number.
3. Press **Run all 40**. The table scores each tool on the 40 test subjects: the 16 with a prefix, the 24 without, and the time each took on your machine.

Optional: press **Load the small model** (about 124 MB, once), then **Not a ticket here**: `npe in cart svc when coupon is null`. Asked for the ticket id, the small model answered in our run: "The ticket id in the commit message is 1." The subject has no ticket, and the rules say so. One run of one very small model shows what the mistake looks like, not how often Claude or GPT would make it.

Now follow one commit through the finished design. The flow uses the subject in the box. Press **Trap** first: for a subject with no prefix, the flow stops once to ask you something.

<flow-player flow="commit-layers" input-from="#bench" title="One commit through three layers"></flow-player>

## The idea

**Sort the answers before you choose the technology. Use the simplest tool that can give the kind of answer you need.**

The release-notes task needs three answers per commit, and they are three different kinds.

| The answer is | Here | The tool | When it is wrong |
|---|---|---|---|
| **An exact value**: an id, a sum, a lookup, a permission | the ticket id | plain code | the same way every time: add a test row and fix a line |
| **One of a few fixed labels**, read from messy text | the section | a small classifier trained on labelled examples | sometimes it warns you with a low share |
| **New text**, or a judgement nobody can write rules for | the sentence | a language model | it reads well and is wrong, so code must check it |

Code is **[[deterministic]]**: the same input always gives the same output, so a test written today still means something next year. A **classifier** is a model that picks one answer, a **label**, from a fixed list. It learns from **[[labelled examples|labelled-example]]**: inputs with the label a person chose.

**What a wrong answer costs decides how exact the tool must be.** A wrong ticket id misleads a customer, so it must be exact or absent. A commit in the wrong section is caught by a reviewer. An awkward sentence gets edited.

To compare tools on the section you need examples that no tool has seen.

<catch-up id="eval-basics">

In this lesson: the examples are 40 commit subjects. Each has the section a person chose and the ticket id, if it has one. The check is exact match. The classifier learns from 200 other subjects. The 40 are its **[[test set|test-set]]**: it never sees them while it learns.

</catch-up>

<figure class="hand-note">
<svg viewBox="0 0 460 250" role="img" aria-label="Forty commits fall through three sieves. The rule catches the 16 that follow the prefix convention. The classifier catches 17 more that it is sure about. Seven fall through to the language model. An arrow beside the sieves says: cheap and exact at the top, costly and flexible at the bottom.">
  <text x="20" y="28" font-size="20">40 commits</text>
  <path class="ink" d="M70 36 L70 52 M63 45 L70 55 L77 45"/>
  <path class="ink" d="M20 62 L300 62 L282 96 L38 96 Z"/>
  <text x="52" y="86" font-size="18">rule: follows the format?</text>
  <text x="312" y="84" font-size="18">16 caught</text>
  <path class="ink" d="M46 106 L274 106 L256 140 L64 140 Z"/>
  <text x="74" y="130" font-size="18">classifier: sure enough?</text>
  <text x="290" y="128" font-size="18">17 caught</text>
  <path class="ink hl" d="M72 150 L248 150 L230 184 L90 184 Z"/>
  <text x="98" y="174" font-size="18">language model</text>
  <text x="264" y="172" font-size="18">7 left</text>
  <path class="ink" d="M430 64 L430 180 M423 172 L430 182 L437 172"/>
  <text x="20" y="216" font-size="16" class="soft">top: cheap, exact, tested.  bottom: costly, flexible, checked.</text>
  <text x="20" y="238" font-size="16" class="soft">each layer answers only what it is sure of</text>
</svg>
</figure>

That picture is the design you are about to build: a **[[cascade]]**. The cheapest tool goes first and answers only when it is sure. Whatever it cannot answer falls to the next one.

It is the shape of a cache in front of a database. The comparison stops working in one place: a cache hit returns the same answer the database would have given, and a classifier returns a different, cheaper guess. So every layer needs its own measurement, and its own rule for when to step aside.

## Code along

Three cells: the rule, the classifier, the layers. Each has gaps marked `____`. Replace them and press **Run**. Supplied: `TRAIN` (200 labelled subjects) and `TEST` (40 subjects), which is `PREFIXED` (16) plus `FREEFORM` (24). Every subject was written for this course.

### Step 1: the rule, and its tests

Some of the team write subjects the way the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) convention asks: `<type>[optional scope]: <description>`. For those, the type is the section. Two patterns are given: `PREFIX` for the type at the start, and `TICKET` for an id such as `PAY-1432` anywhere.

You write the two lines that turn a match into an answer. A pattern that finds nothing returns `None`, and so must you: **a rule that has no answer says so**.

<py-cell id="s1-parse" title="Step 1 · parse, and a table of tests" uses="commit_notes">
<script type="text/x-python" data-part="starter">
import re

PREFIX = re.compile(r"^(fix|feat|docs|chore)(\([^)]*\))?!?: ")   # type, optional (scope), optional !, colon, space
TICKET = re.compile(r"\b[A-Z]{2,5}-\d+\b")                        # PAY-1432, WEB-907

def parse(subject):
    m = PREFIX.match(subject)        # match: only at the start. None when there is no prefix
    t = TICKET.search(subject)       # search: anywhere. None when there is no ticket id
    label = ____                     # the type the first brackets captured, or None
    ticket = ____                    # the whole id that was found, or None
    return {"label": label, "ticket": ticket}

CASES = [    # a table of tests: an input, and the one right answer
    ("fix(cart): crash when coupon is empty (PAY-1432)", {"label": "fix", "ticket": "PAY-1432"}),
    ("feat(api)!: orders endpoint returns cursor pagination API-77", {"label": "feat", "ticket": "API-77"}),
    ("docs: fix typo in refund guide (DOC-12)", {"label": "docs", "ticket": "DOC-12"}),
    ("Fix crash on empty wishlist (WEB-921)", {"label": None, "ticket": "WEB-921"}),
    ("fixed: the cart", {"label": None, "ticket": None}),
    ("chore: bump stripe sdk to 15.0", {"label": "chore", "ticket": None}),
]
failed = check_table(parse, CASES)
print(failed, "of", len(CASES), "rows failed")
</script>
<script type="text/x-python" data-part="solution">
import re

PREFIX = re.compile(r"^(fix|feat|docs|chore)(\([^)]*\))?!?: ")   # type, optional (scope), optional !, colon, space
TICKET = re.compile(r"\b[A-Z]{2,5}-\d+\b")                        # PAY-1432, WEB-907

def parse(subject):
    m = PREFIX.match(subject)        # match: only at the start. None when there is no prefix
    t = TICKET.search(subject)       # search: anywhere. None when there is no ticket id
    label = m.group(1) if m else None        # the type the first brackets captured, or None
    ticket = t.group(0) if t else None       # the whole id that was found, or None
    return {"label": label, "ticket": ticket}

CASES = [    # a table of tests: an input, and the one right answer
    ("fix(cart): crash when coupon is empty (PAY-1432)", {"label": "fix", "ticket": "PAY-1432"}),
    ("feat(api)!: orders endpoint returns cursor pagination API-77", {"label": "feat", "ticket": "API-77"}),
    ("docs: fix typo in refund guide (DOC-12)", {"label": "docs", "ticket": "DOC-12"}),
    ("Fix crash on empty wishlist (WEB-921)", {"label": None, "ticket": "WEB-921"}),
    ("fixed: the cart", {"label": None, "ticket": None}),
    ("chore: bump stripe sdk to 15.0", {"label": "chore", "ticket": None}),
]
failed = check_table(parse, CASES)
print(failed, "of", len(CASES), "rows failed")
</script>
<script type="text/x-python" data-part="check">
def _p(s):
    try:
        return parse(s)
    except AttributeError:
        raise AssertionError(f"parse({s!r}) stopped with an AttributeError. A pattern that finds nothing returns None, and None has no .group(). Guard both lines: m.group(1) if m else None, and t.group(0) if t else None.") from None
    except IndexError:
        raise AssertionError("One of your lines asks for a group that does not exist. PREFIX captures the type in group 1. TICKET has no brackets, so the whole id is t.group(0).") from None
_a = _p("fix(cart): crash when coupon is empty (PAY-1432)")
assert isinstance(_a, dict) and set(_a) == {"label", "ticket"}, "parse should return the dict with the keys label and ticket."
assert not hasattr(_a["label"], "group"), "label is the match object itself. Take the captured type out of it: m.group(1) if m else None."
assert _a["label"] != "fix(cart): ", "label came out as the whole prefix, 'fix(cart): '. group(0) is everything the pattern matched. The type alone is the first bracketed group: m.group(1)."
assert _a["label"] == "fix", f"For 'fix(cart): crash ...' the label should be 'fix'. You returned {_a['label']!r}. Use m.group(1) if m else None."
assert not hasattr(_a["ticket"], "group"), "ticket is the match object itself. Take the text out of it: t.group(0) if t else None."
assert _a["ticket"] == "PAY-1432", f"The ticket in that subject is 'PAY-1432'. You returned {_a['ticket']!r}. Use t.group(0) if t else None."
assert _p("feat: wishlist sharing by link")["label"] == "feat", f"'feat: wishlist sharing by link' should give the label 'feat'. You returned {_p('feat: wishlist sharing by link')['label']!r}. Return what the pattern captured, m.group(1), not a fixed word."
_b = _p("Fix crash on empty wishlist (WEB-921)")
assert _b["label"] is None, f"'Fix crash on empty wishlist (WEB-921)' has no prefix, so the label must be None. You returned {_b['label']!r}. The rule does not guess from the word Fix, and an empty string is not None."
assert _b["ticket"] == "WEB-921", f"That subject has no prefix but it does have a ticket, 'WEB-921'. You returned {_b['ticket']!r}."
_c = _p("fixed: the cart")
assert _c == {"label": None, "ticket": None}, f"'fixed: the cart' has no prefix and no ticket, so both should be None. You returned {_c!r}."
</script>
<div data-hint>A match object <code>m</code> keeps what the brackets in the pattern captured. <code>m.group(1)</code> is the first bracketed group, here the type. <code>t.group(0)</code> is everything the pattern matched.</div>
<div data-hint>When nothing matches, <code>m</code> is <code>None</code>, and <code>None.group(1)</code> is the <code>AttributeError</code> you may have seen in the rows. Python's one-line guard: <code>m.group(1) if m else None</code>.</div>
</py-cell>

Row 3, `docs: fix typo in refund guide`, contains the word "fix", and the rule still says `docs`: it reads the format, not the words. Row 4 has no prefix, so the rule says `None`.

`CASES` is how deterministic code is tested: an input and the one right answer, checked on every change. On the 40 test subjects this rule gets every ticket right, and the label on all 16 that have a prefix. On the other 24 it answers nothing.

### Step 2: train the classifier

Those 24 are the fuzzy part: `checkout no longer charges twice on retry`. People first reach for more rules. `keyword_label` is supplied: 19 keywords such as "fix", "add" and "readme", first match wins.

The other way is to learn from examples. A [[naive Bayes|naive-bayes]] classifier trains by counting, for every label, how often each word appeared under it. A new subject gets the label whose counts fit its words best. The supplied `probabilities` turns the counts into one **share** per label, adding up to 1. Its arithmetic is in [Go deeper](#/l/8-building/when-not-to-use-an-llm~how-the-classifier-decides).

You write the counting line, and the line that picks the winner.

<py-cell id="s2-train" title="Step 2 · train and classify" uses="commit_notes" needs="s1-parse">
<script type="text/x-python" data-part="starter">
def train(lines):
    counts = {label: {} for label in LABELS}       # label -> word -> how many times
    totals = {label: 0 for label in LABELS}        # label -> how many training lines
    for text, label in lines:
        totals[label] += 1
        for w in words(text):
            counts[label][w] = ____                # one more than before. The first time, w is not in the dict yet
    vocab = {w for seen in counts.values() for w in seen}
    return {"counts": counts, "totals": totals, "vocab": vocab}

def classify(model, text):
    shares = probabilities(model, text)            # such as {"fix": 0.75, "feat": 0.25}
    label = ____                                   # the label with the largest share
    return label, shares.get(label)

MODEL = train(TRAIN)                               # 200 labelled subjects
for name, fn in [("prefix rule", lambda s: parse(s)["label"]),
                 ("keyword rules", keyword_label),
                 ("classifier", lambda s: classify(MODEL, s)[0])]:
    t = tally(fn, FREEFORM)                        # the 24 test subjects with no prefix
    print(f"{name:14} answered {t['answered']:>2}/24   right {t['right']:>2}/24")
print(classify(MODEL, "checkout no longer charges twice on retry"))
</script>
<script type="text/x-python" data-part="solution">
def train(lines):
    counts = {label: {} for label in LABELS}       # label -> word -> how many times
    totals = {label: 0 for label in LABELS}        # label -> how many training lines
    for text, label in lines:
        totals[label] += 1
        for w in words(text):
            counts[label][w] = counts[label].get(w, 0) + 1     # one more than before. The first time, w is not in the dict yet
    vocab = {w for seen in counts.values() for w in seen}
    return {"counts": counts, "totals": totals, "vocab": vocab}

def classify(model, text):
    shares = probabilities(model, text)            # such as {"fix": 0.75, "feat": 0.25}
    label = max(shares, key=shares.get)            # the label with the largest share
    return label, shares.get(label)

MODEL = train(TRAIN)                               # 200 labelled subjects
for name, fn in [("prefix rule", lambda s: parse(s)["label"]),
                 ("keyword rules", keyword_label),
                 ("classifier", lambda s: classify(MODEL, s)[0])]:
    t = tally(fn, FREEFORM)                        # the 24 test subjects with no prefix
    print(f"{name:14} answered {t['answered']:>2}/24   right {t['right']:>2}/24")
print(classify(MODEL, "checkout no longer charges twice on retry"))
</script>
<script type="text/x-python" data-part="check">
_lines = [("fix crash in cart", "fix"), ("fix login error", "fix"), ("add dark mode", "feat"), ("add export to csv", "feat")]
_m = train(_lines)
assert isinstance(_m, dict) and "counts" in _m, "train should return the dict with counts, totals and vocab."
_f = _m["counts"]["fix"].get("fix")
assert _f != 1, "The word 'fix' is in two of the fix lines, and your count is 1. You stored 1 each time. Add 1 to the old count: counts[label].get(w, 0) + 1."
assert _f == 2, f"The word 'fix' is in two of the fix lines, so its count under the label fix should be 2. Yours is {_f!r}. Use counts[label].get(w, 0) + 1."
assert _m["counts"]["fix"].get("crash") == 1 and _m["counts"]["feat"].get("add") == 2, f"After four lines, 'crash' should be counted once under fix and 'add' twice under feat. Your counts: {_m['counts']!r}."
_r = classify(_m, "add dark csv")
assert isinstance(_r, tuple) and len(_r) == 2, "classify should return two things: the label and its share."
assert not isinstance(_r[0], (int, float)), f"label came out as the number {_r[0]!r}. max(shares.values()) is the largest share. You want the label that has it: max(shares, key=shares.get)."
assert not isinstance(_r[0], tuple), f"label came out as the pair {_r[0]!r}. You want only the label: max(shares, key=shares.get)."
assert _r[0] != "fix", "For 'add dark csv' you chose fix. Every known word in it was seen under feat. max(shares) alone compares the label NAMES by alphabet, and min picks the worst label. Compare the shares: max(shares, key=shares.get)."
assert _r[0] == "feat", f"'add dark csv' should be labelled feat. You returned {_r[0]!r}."
_s = classify(_m, "fix export crash")
assert _s[0] == "fix" and abs(_s[1] - 0.75) < 1e-9, f"'fix export crash' should be fix with a share of 0.75. You returned {_s!r}."
</script>
<div data-hint>The old count is <code>counts[label].get(w, 0)</code>: 0 when the word has not been seen under this label. If you see <code>KeyError</code>, you wrote <code>counts[label][w] + 1</code>, which fails the first time a word appears.</div>
<div data-hint><code>max(shares, key=shares.get)</code> returns the key whose value is largest.</div>
</py-cell>

- **prefix rule**: answered 0. It knows that it does not know.
- **keyword rules**: answered 14, right on 8. Six of its answers are wrong and look exactly like the right ones.
- **classifier**: right on 20 of 24, from 200 labelled lines. No prompt, no network, no bill.

**That 20 is worth less than it looks.** Our first 24 free-form subjects gave the classifier 23 right. That looked too easy, so we swapped 8 of them for harder ones, and now it gets 20. The classifier never saw the test subjects. We did, and we changed them after seeing a score. That is how a test set stops being one. 20 of 24 shows how the method behaves on subjects we picked. It is no longer a clean estimate for your repository, and neither is the gap to the keyword rules' 8.

The last line is the classifier's answer for one subject: `fix`, with a share of about 0.93. The next step uses that share.

Neither tool replaces the other. On the 16 subjects with a prefix the classifier gets 15, and the rule gets 16.

### Step 3: the layers

Now put them in a row. The rule answers when the prefix is there. Otherwise the classifier answers, but only when its share reaches a **[[threshold|confidence-threshold]]**, a cut-off you choose. Below it, the commit is passed on to a language model, or to a person.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 180" role="img" aria-label="A line for the classifier's share, from 0.25 to 1. A mark at 0.6 is the threshold. Left of it: pass on. Right of it: keep the answer. Moving the mark right means fewer wrong answers kept and more work for the model.">
  <path class="ink" d="M20 70 L280 70"/>
  <path class="ink" d="M20 62 L20 78 M280 62 L280 78"/>
  <text x="8" y="98" font-size="15" class="soft">0.25</text>
  <text x="270" y="98" font-size="15" class="soft">1</text>
  <path class="ink hl" d="M142 44 L142 96"/>
  <text x="126" y="36" font-size="18">0.6</text>
  <text x="36" y="58" font-size="17">pass on</text>
  <text x="170" y="58" font-size="17">keep</text>
  <text x="12" y="132" font-size="16" class="soft">move it right: fewer wrong answers</text>
  <text x="12" y="154" font-size="16" class="soft">kept, more sent to the model</text>
</svg>
</figure>

<py-cell id="s3-route" title="Step 3 · route" uses="commit_notes" needs="s1-parse,s2-train">
<script type="text/x-python" data-part="starter">
def route(subject, model, threshold=0.6):
    parsed = parse(subject)
    if parsed["label"]:                                    # layer 1: the convention was followed
        return {"label": parsed["label"], "by": "rule", "ticket": parsed["ticket"]}
    label, share = classify(model, subject)
    if ____:                                               # layer 2: the share is at least the threshold
        return {"label": label, "by": "classifier", "ticket": parsed["ticket"]}
    return {"label": None, "by": "llm", "ticket": ____}    # layer 3: pass it on. Is the ticket still known?

layers = {"rule": [0, 0], "classifier": [0, 0], "llm": [0, 0]}       # layer -> [handled, right]
for ex in TEST:
    r = route(ex["text"], MODEL)
    layers[r["by"]][0] += 1
    layers[r["by"]][1] += r["label"] == ex["label"]
    if r["by"] == "llm":
        print("passed on:", ex["text"])
for name, (handled, right) in layers.items():
    print(f"{name:11} handled {handled:>2}   " + ("no label yet" if name == "llm" else f"right {right:>2}"))
</script>
<script type="text/x-python" data-part="solution">
def route(subject, model, threshold=0.6):
    parsed = parse(subject)
    if parsed["label"]:                                    # layer 1: the convention was followed
        return {"label": parsed["label"], "by": "rule", "ticket": parsed["ticket"]}
    label, share = classify(model, subject)
    if share >= threshold:                                 # layer 2: the share is at least the threshold
        return {"label": label, "by": "classifier", "ticket": parsed["ticket"]}
    return {"label": None, "by": "llm", "ticket": parsed["ticket"]}    # layer 3: pass it on. Is the ticket still known?

layers = {"rule": [0, 0], "classifier": [0, 0], "llm": [0, 0]}       # layer -> [handled, right]
for ex in TEST:
    r = route(ex["text"], MODEL)
    layers[r["by"]][0] += 1
    layers[r["by"]][1] += r["label"] == ex["label"]
    if r["by"] == "llm":
        print("passed on:", ex["text"])
for name, (handled, right) in layers.items():
    print(f"{name:11} handled {handled:>2}   " + ("no label yet" if name == "llm" else f"right {right:>2}"))
</script>
<script type="text/x-python" data-part="check">
_real = classify
def _go(subject, share, threshold=0.6):
    global classify
    classify = lambda model, text: ("docs", model)        # a fake classifier: always docs, with the share we choose
    try:
        return route(subject, share, threshold)
    except TypeError:
        raise AssertionError("route stopped with a TypeError. Compare two numbers: share >= threshold. label is text and cannot be compared with a number.") from None
    finally:
        classify = _real
_a = _go("fix: wrong tax PAY-1", 0.99)
assert _a.get("by") == "rule" and _a.get("label") == "fix", f"A subject with the prefix 'fix: ' belongs to the rule, whatever the classifier thinks. You returned {_a!r}."
_b = _go("update the thing WEB-5", 0.2)
assert _b.get("by") != "classifier", "A share of 0.2 is below the threshold 0.6, and your route kept the classifier's answer. Keep it only when share >= threshold. If you wrote share < threshold, it is the wrong way round."
assert _b.get("by") == "llm" and _b.get("label") is None, f"A share of 0.2 is below 0.6, so the commit is passed on: by 'llm', label None. You returned {_b!r}."
assert _b.get("ticket") is not None, "The commit was passed on with ticket None, but its subject holds WEB-5. The rule found the ticket before any model was asked: use parsed['ticket']."
assert _b.get("ticket") == "WEB-5", f"The ticket should be 'WEB-5', from parsed['ticket']. You returned {_b.get('ticket')!r}."
_c = _go("update the thing", 0.9)
assert _c.get("by") == "classifier" and _c.get("label") == "docs", f"A share of 0.9 is above 0.6, so the classifier's answer is kept. You returned {_c!r}."
_d = _go("update the thing", 0.6)
assert _d.get("by") == "classifier", "A share of exactly 0.6 with a threshold of 0.6 should be kept: 'at least the threshold' is >=, not >."
_e = _go("update the thing", 0.7, threshold=0.8)
assert _e.get("by") == "llm", "With threshold=0.8 a share of 0.7 should be passed on. Compare with the threshold argument, not with the number 0.6."
_n = {"rule": 0, "classifier": 0, "llm": 0}
for _ex in TEST:
    _n[route(_ex["text"], MODEL)["by"]] += 1
assert _n == {"rule": 16, "classifier": 17, "llm": 7}, f"On the 40 test subjects the layers should handle 16, 17 and 7. Yours handle {_n!r}."
</script>
<div data-hint>The classifier's answer is kept when its share is at least the threshold: <code>share &gt;= threshold</code>. If you see <code>TypeError: '&gt;=' not supported between instances of 'str' and 'float'</code>, you compared <code>label</code>, which is text. Compare <code>share</code>.</div>
<div data-hint>The ticket was found by <code>parse</code> at the top of the function, before any model was involved. It is in <code>parsed["ticket"]</code> on every path.</div>
</py-cell>

The rule handles 16 and gets 16 right. The classifier keeps 17 and gets 15 right. Seven are passed on. So on this test, 33 of 40 commits never reach a language model.

The two mistakes that were kept had high shares. One is `docs search returned nothing for refund`, labelled `docs` at about 0.87. It is a bug in the search box. A threshold removes doubtful answers, not confident wrong ones.

The threshold is a dial between mistakes and model calls. At 0.9 the classifier keeps 8, all right, and passes on 16. (To see it, write `route(ex["text"], MODEL, 0.9)` in the loop, run, and change it back.)

**For this team the saving is not money.** By our estimate a model that labels every commit costs about $0.012 per 1,000 commits at Claude Haiku 5.5's list price, a cent a month. ([The bill, both ways](#/l/8-building/when-not-to-use-an-llm~the-bill-both-ways) shows when volume changes that.) The reasons are an id that must be exact, tests that mean something, and no network call inside a commit hook.

That leaves the sentence for customers. Neither your rules nor your classifier can write it: it is new text. A person or a language model has to, and a real model is [further down](#/l/8-building/when-not-to-use-an-llm~send-the-leftovers-to-a-real-model).

## Break it

<break-it id="b1">

**Experiment 1: a rule that matches the wrong thing.** The `TICKET` pattern looks for capital letters, a hyphen and digits. Run `parse` on `fix: decode UTF-8 names in shipping label`.

<predict-q id="b1-p" kind="choice">

Which ticket does it report?

- `None`: the subject has no ticket
- <span data-correct>`UTF-8`</span>
- An error
- `PAY-8`

</predict-q>

<py-cell id="b1-cell" uses="commit_notes" needs="s1-parse">
<script type="text/x-python" data-part="starter">
subjects = ["fix: decode UTF-8 names in shipping label",
            "chore: switch hashing to SHA-256 (OPS-311)",
            "docs: dates use ISO-8601"]

# Second run: remove the # from the next line. A ticket must start with one of our project keys.
# TICKET = re.compile(r"\b(?:PAY|SHOP|WEB|API|DOC|OPS)-\d+\b")

for s in subjects:
    print(f"{str(parse(s)['ticket']):9} {s}")
print(sum(parse(ex["text"])["ticket"] == ex["ticket"] for ex in TEST), "of 40 test subjects still right")
</script>
</py-cell>

<div slot="why">

`UTF-8`, `SHA-256` and `ISO-8601`. The pattern matches a shape, and all three have it. In the second subject the real ticket, `OPS-311`, is lost too, because the search stops at the first match. This is where rules stop working: the world has more shapes than their author pictured.

Now the repair. Remove the `#` from the `TICKET` line and run again: `None`, `OPS-311`, `None`, and the 40 test subjects are still all right. The fix is a lookup: a ticket starts with one of your own project keys. Add the three subjects to `CASES`, and this bug cannot come back unnoticed.

That is the difference between the tools. A wrong rule fails the same way every time, one line repairs it, and one test row keeps it repaired. When a model gets an input wrong there is no line to edit. You change the prompt or the training data, then run every example again to see what else moved.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: take the labels away.** The classifier learned from 200 labelled subjects. The keyword rules needed none and got 8 of 24. Train the classifier on only the first 8 lines, two for each label.

<predict-q id="b2-p" kind="choice">

How many of the 24 does it get right with 8 labelled lines?

- About 2: nearly everything wrong
- <span data-correct>About as many as the keyword rules</span>
- Still about 20

</predict-q>

<py-cell id="b2-cell" uses="commit_notes" needs="s1-parse,s2-train">
<script type="text/x-python" data-part="starter">
for n in [4, 8, 20, 40, 200]:
    small = train(TRAIN[:n])                 # the first n lines hold n/4 of each label
    right = tally(lambda s: classify(small, s)[0], FREEFORM)["right"]
    print(f"{n:>3} labelled lines   {right:>2}/24")
</script>
</py-cell>

<div slot="why">

**10 of 24**, two more than the keyword rules. With 4 lines it gets 8. This is where a classifier stops working: with few labelled examples it has almost nothing to count.

Read on down the column: 15 with 20 lines, 18 with 40, 20 with 200. On this test, most of the gain came from the first ten examples of each label, and the last 160 lines bought two more subjects. So "a few hundred labels" is not a magic number. Print this curve for your own task. While it climbs, more labels are the cheapest improvement you can buy. When it goes flat, pass the remaining misses on.

Add 80 to the list and run again: 17, one fewer than with 40. With 24 test subjects, a difference of one means nothing.

</div>
</break-it>

## In real models

What lasts:

- **Three kinds of answer, three tools.** Exact values come from code. A label from a short fixed list, on fuzzy text, can come from a small trained classifier. New text and open-ended judgement need a language model. One feature usually holds all three.
- **Layer them.** The cheapest layer answers only what it is sure of and passes the rest down. Each layer has its own test: a table of cases for code, a held-out test set for a classifier, an [[eval]] and code checks for a language model.
- **Keep exact values out of the model's hands.** Counts, ids, totals, prices and permissions are computed by code. The model may be given them. It is not asked to produce them. Try it on one more value:

<predict-q id="p-count" kind="choice">

The notes begin with a line such as "12 fixes, 7 new features". Where should the two numbers come from?

- Ask the language model to count the commits it was shown
- <span data-correct>`len()` of the two lists the code already holds</span>
- Train a classifier to predict the count

<div slot="reveal">

**From code.** A count is an exact value, and you already have the lists. A language model writes likely text, one piece at a time, and nothing in that process guarantees a digit.

The same goes for a price total, a row looked up by id, and "may this user see this page?". Compute them in code. If a model needs the result to write its sentence, hand it the result.

</div>
</predict-q>

- **Two guides from companies that build models point the same way.** On building with language models, Anthropic writes: "we recommend finding the simplest solution possible, and only increasing complexity when needed." That is said about how complex to make a system, such as whether to build an agent. The same guide says the sorting step in a pipeline can be done "either by an LLM or a more traditional classification model/algorithm". Google's *Rules of Machine Learning* is a guide for classic machine-learning systems such as ranking and spam filters. Its first rule is "Rule #1: Don’t be afraid to launch a product without machine learning."

**What changes the decision later.** The split you just built is right for one team at one moment. Run the measurements again when one of these moves:

| What changes | Which way the work moves |
|---|---|
| The format gets enforced (a commit hook rejects subjects without a prefix) | down to the rule |
| Volume grows a thousand times | down: every model call is multiplied |
| Labels pile up (each corrected label is a new training line) | from the model to the classifier |
| A new label appears, or labels change every month | up to the model: it needs a sentence added to its prompt, and the classifier needs new labelled examples |
| The text gets fuzzier (other languages, other teams' habits) | up to the model |
| A wrong answer becomes expensive | towards code and towards a person checking |
| Model prices fall | up: the middle layer has less to save |

<right-now checked="2026-12-25">

- Anthropic lists Claude Haiku 5.5 at "From $0.10 / input MTok" and "From $0.50 / output MTok", and describes it as "For high-volume, latency-sensitive tasks such as classification, extraction, and routing". <claim-tag kind="documented"></claim-tag> Those are the middle layer's jobs. A small hosted model is the nearest rival to a classifier you train yourself.
- Anthropic's API has a code execution tool with which Claude can "perform complex calculations" by running code in a sandbox. <claim-tag kind="documented"></claim-tag> Our reading: for exact arithmetic, the vendor's own design also sends the work to code. <claim-tag kind="inferred"></claim-tag>
- The dollar figures in this lesson use the Haiku 5.5 price above with token counts estimated as characters divided by 4, computed by this course. They are not Anthropic's figures, and no hosted model was run to produce any number in this lesson.

Sources: [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [Anthropic: code execution tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool)

</right-now>

### Send the leftovers to a real model

Everything so far ran without a language model. This cell uses one, if you give it a key. It sends the seven leftover subjects for a label, then asks for a customer sentence for three commits. Code adds the ticket id afterwards. The model is told not to write one.

<right-now checked="2026-12-25">

**What this cell costs with a key.** Ten requests to `claude-haiku-5-5`, listed at $0.10 per million input tokens and $0.50 per million output tokens. Each request is under 150 input tokens by our estimate and may write at most 1,024 output tokens, thinking included. That is at most about $0.006 for one run, and usually far less. It is the only cell in this lesson that can spend money.

Source: [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="The leftovers, and three sentences, through chat()" uses="commit_notes" needs="s1-parse,s2-train,s3-route" llm="anthropic">
<script type="text/x-python" data-part="starter">
leftovers = [ex for ex in TEST if route(ex["text"], MODEL)["by"] == "llm"]

def ask(prompt, subject):
    return chat([{"role": "user", "content": prompt + subject}])

try:
    first = ask(LABEL_PROMPT, leftovers[0]["text"])
    if first["provider"] == "standin":
        print("No key, so nothing was sent and there is no result to show.")
        print("The stand-in is a set of rules, not a language model. Its answer here would tell you nothing.")
    else:
        print("Labels from", first["model"])
        replies = [first] + [ask(LABEL_PROMPT, ex["text"]) for ex in leftovers[1:]]
        right = 0
        for ex, reply in zip(leftovers, replies):
            got = label_in(reply["text"])
            right += got == ex["label"]
            print(f"  wanted {ex['label']:5} got {str(got):5} {ex['text']}")
        print(f"  {right} of {len(leftovers)} right")
        print("Sentences")
        for subject in ["fix(cart): crash when coupon is empty (PAY-1432)",
                        "npe in cart svc when coupon is null",
                        "customers can now pause a subscription"]:
            note = ask(NOTE_PROMPT, subject)["text"].strip()
            ticket = parse(subject)["ticket"]                 # the id comes from the rule, never from the model
            print("  " + note + (f" ({ticket})" if ticket else ""))
except LLMError as e:
    print("The request failed:", e.kind, "-", e.message)
</script>
</py-cell>

With a key, compare the model's seven labels with the classifier's kept 17. With no key the cell says so and stops. It does not show the stand-in's output as if a model had answered.

### Three teams that gave the model a smaller job

Read the problem in the first card and decide what you would build before you open the answer.

<wild-card id="thumbtack-llm-behind-a-filter" ask></wild-card>

<wild-card id="slack-codemod-plus-llm"></wild-card>

<wild-card id="intercom-small-model-language-detection"></wild-card>

All three teams use language models. Each gave part of the job to a cheaper or more predictable tool.

### What to do with this as an engineer

1. List the answers your feature must produce. Mark each one: exact value, one of a few labels, or new text.
2. For each, write down what a wrong answer costs, and who would notice.
3. Build the code path first, with its table of tests. It is also your [[baseline]].
4. Count your labelled examples. A few dozen per label is enough to draw the curve from Break it.
5. Send the model only what is left, and put code checks around what it writes.
6. Write down what would change the split, and a date to measure again.

## Go deeper

### The bill, both ways

What does layering save in money? Price the labels both ways: a model labels every commit, or only the seven that were passed on. `llm_cost` is supplied. It adds up one request per subject. You write the line that turns a bill into dollars per 1,000 commits.

<catch-up id="token-pricing">

In this lesson: one request is a short instruction plus the subject, about 107 tokens in and 2 out by our estimate (characters divided by 4). At $0.10 per million tokens in and $0.50 out, that is about $0.0000117 a request.

</catch-up>

<py-cell id="s4-bill" title="Exercise · the bill, both ways" uses="commit_notes" needs="s1-parse,s2-train,s3-route">
<script type="text/x-python" data-part="starter">
everything = [ex["text"] for ex in TEST]
leftovers = [s for s in everything if route(s, MODEL)["by"] == "llm"]

for name, sent in [("a model labels every commit", everything), ("a model labels the leftovers", leftovers)]:
    bill = llm_cost(sent, HOSTED_PRICE)        # dollars for one request per subject in `sent`
    per_1000 = ____                            # dollars per 1,000 commits. All 40 arrive, whoever labels them
    print(f"{name:29} {len(sent):>2} sent   ${per_1000:.4f} per 1,000   ${per_1000 * 50_000:,.0f} a day at 50 million a day")
</script>
<script type="text/x-python" data-part="solution">
everything = [ex["text"] for ex in TEST]
leftovers = [s for s in everything if route(s, MODEL)["by"] == "llm"]

for name, sent in [("a model labels every commit", everything), ("a model labels the leftovers", leftovers)]:
    bill = llm_cost(sent, HOSTED_PRICE)        # dollars for one request per subject in `sent`
    per_1000 = bill / len(TEST) * 1000         # dollars per 1,000 commits. All 40 arrive, whoever labels them
    print(f"{name:29} {len(sent):>2} sent   ${per_1000:.4f} per 1,000   ${per_1000 * 50_000:,.0f} a day at 50 million a day")
</script>
<script type="text/x-python" data-part="check">
_near = lambda a, b: abs(a - b) < 1e-12
_bill = llm_cost(leftovers, HOSTED_PRICE)
assert isinstance(per_1000, (int, float)), f"per_1000 should be a number of dollars. Yours is {per_1000!r}."
assert not _near(per_1000, _bill / len(leftovers) * 1000), "You divided by the number of subjects SENT to the model. 40 commits arrived and only 7 were sent. The cost per 1,000 commits that arrive is bill / len(TEST) * 1000."
assert not _near(per_1000, _bill), "per_1000 is the bill for these few requests. Divide by len(TEST) for one commit, then multiply by 1000."
assert not _near(per_1000, _bill * 1000), "You multiplied the bill for all 40 commits by 1000. Divide by len(TEST) first, to get one commit."
assert not _near(per_1000, _bill / len(TEST)), "That is the cost of one commit. Multiply by 1000."
assert _near(per_1000, _bill / len(TEST) * 1000), f"For the leftovers, per_1000 should be {_bill / len(TEST) * 1000:.6f}. Yours is {per_1000!r}. Use bill / len(TEST) * 1000."
</script>
<div data-hint><code>bill</code> pays for the subjects that were sent. Forty commits arrived, so one commit costs <code>bill / len(TEST)</code>, and a thousand cost 1000 times as much.</div>
</py-cell>

About $0.012 per 1,000 commits for a model on everything, and $0.002 with the layers. These are our estimates, at Claude Haiku 5.5's list price, counting a one-word answer and no thinking tokens. A model that thinks first costs more. A team that makes 1,000 commits a month would pay a cent. **For this team, cost is not a reason to avoid the model.**

The last column is the same design at an invented volume, 50 million items a day, such as log lines: $585 against $102 a day, if the same share reached the model. Volume changes the answer. The share itself, 7 of 40, comes from the test we reshaped in step 2, so read $102 as the size of the saving and not as a forecast.

### How the classifier decides

The classifier in this lesson is naive Bayes. It needs only counting and one formula, and you can follow one decision by hand.

Train it on four lines:

```
fix crash in cart      fix
fix login error        fix
add dark mode          feat
add export to csv      feat
```

The two `fix` lines hold 7 words in total: `fix` twice, and `crash`, `in`, `cart`, `login`, `error` once each. The two `feat` lines also hold 7. There are 12 different words overall. That set of 12 is the **vocabulary**.

Now score the new subject `fix export crash` for each label.

1. **Start with how common the label is.** Two of the four training lines are `fix`, so the start is 2 ÷ 4 = 0.5. For `feat` it is also 0.5.
2. **Multiply by one number per word**: how large a part of that label's words this word is. Under `fix`, the word `fix` was counted 2 times out of 7.
3. **Add 1 to every count first.** `export` was never seen under `fix`. A count of 0 would turn the whole product into 0, and one unseen word would veto the label. So every count gets 1 added, and the bottom gets the vocabulary size added to keep things fair: (count + 1) ÷ (7 + 12). This is called [[smoothing]].

| | start | `fix` | `export` | `crash` | product |
|---|---|---|---|---|---|
| `fix` | 0.5 | 3 ÷ 19 | 1 ÷ 19 | 2 ÷ 19 | 0.5 × 6 ÷ 6859 |
| `feat` | 0.5 | 1 ÷ 19 | 2 ÷ 19 | 1 ÷ 19 | 0.5 × 2 ÷ 6859 |

4. **Turn the products into shares.** The two products are in the ratio 6 to 2. Divide each by their sum: 6 ÷ 8 = **0.75** for `fix`, and 0.25 for `feat`. That 0.75 is what `classify` returned in the check of step 2.

Three details of the real code:

- It adds logarithms instead of multiplying, because a product of many small numbers becomes too small for a computer to hold. The winner is the same.
- A word that is in no training line, such as `charges`, is skipped. It tells you nothing about any label. A subject made only of unknown words, such as `wip`, gets the starting numbers and nothing else: 0.25 for each of four labels.
- It is called "naive" because it treats every word as independent of the others. `null` and `pointer` arriving together count as two separate pieces of evidence. That is false, and it is why the shares come out too sure of themselves, as the next section shows.

This cell prints the same decision from the supplied code.

<py-cell id="d1-byhand" title="One decision, step by step" uses="commit_notes" needs="s1-parse,s2-train">
<script type="text/x-python" data-part="starter">
tiny = train([("fix crash in cart", "fix"), ("fix login error", "fix"),
              ("add dark mode", "feat"), ("add export to csv", "feat")])
print("vocabulary:", len(tiny["vocab"]), "words")
for label in ["fix", "feat"]:
    seen = tiny["counts"][label]
    n = sum(seen.values())
    product = tiny["totals"][label] / 4
    parts = []
    for w in words("fix export crash"):
        product *= (seen.get(w, 0) + 1) / (n + len(tiny["vocab"]))
        parts.append(f"{seen.get(w, 0) + 1}/{n + len(tiny['vocab'])}")
    print(f"{label:5} 0.5 x " + " x ".join(parts) + f" = {product:.6f}")
print(probabilities(tiny, "fix export crash"))
print(classify(MODEL, "wip"))
</script>
</py-cell>

### The threshold is a dial

In step 3 you tried two thresholds. Here is the whole dial. For each threshold: how many of the 24 free-form subjects the classifier keeps, and how many of those kept answers are wrong.

<py-cell id="d2-sweep" title="Exercise · sweep the threshold" uses="commit_notes" needs="s1-parse,s2-train">
<script type="text/x-python" data-part="starter">
def sweep(model, examples, threshold):
    kept, wrong = 0, 0
    for ex in examples:
        label, share = classify(model, ex["text"])
        if share >= threshold:
            kept += 1
            wrong += ____              # 1 when this kept answer is not the true label
    return kept, wrong

for threshold in [0.0, 0.5, 0.6, 0.8, 0.9, 0.95]:
    kept, wrong = sweep(MODEL, FREEFORM, threshold)
    print(f"threshold {threshold:<4}  keeps {kept:>2} of 24   wrong among them {wrong}   passed on {24 - kept}")
</script>
<script type="text/x-python" data-part="solution">
def sweep(model, examples, threshold):
    kept, wrong = 0, 0
    for ex in examples:
        label, share = classify(model, ex["text"])
        if share >= threshold:
            kept += 1
            wrong += label != ex["label"]      # 1 when this kept answer is not the true label
    return kept, wrong

for threshold in [0.0, 0.5, 0.6, 0.8, 0.9, 0.95]:
    kept, wrong = sweep(MODEL, FREEFORM, threshold)
    print(f"threshold {threshold:<4}  keeps {kept:>2} of 24   wrong among them {wrong}   passed on {24 - kept}")
</script>
<script type="text/x-python" data-part="check">
_k, _w = sweep(MODEL, FREEFORM, 0.0)
assert _k == 24, f"With a threshold of 0 every answer is kept, so kept should be 24. Yours is {_k}."
assert _w != 20, "wrong came out as 20, which is the number the classifier gets RIGHT. Count the misses: label != ex['label']."
assert _w != 24, "Every kept answer was counted as wrong. Add 1 only when the answer differs from the true label: label != ex['label']."
assert _w == 4, f"The classifier gets 20 of 24 right, so with everything kept there are 4 wrong. Yours says {_w!r}. Use wrong += label != ex['label']."
assert sweep(MODEL, FREEFORM, 0.6) == (17, 2), f"At 0.6 it should keep 17 with 2 wrong. Yours: {sweep(MODEL, FREEFORM, 0.6)!r}."
</script>
<div data-hint>In Python, <code>True</code> adds as 1 and <code>False</code> as 0. So <code>wrong += label != ex["label"]</code> counts the misses.</div>
</py-cell>

| Threshold | Kept | Wrong among kept | Passed on |
|---|---|---|---|
| 0 | 24 | 4 | 0 |
| 0.5 | 22 | 3 | 2 |
| 0.6 | 17 | 2 | 7 |
| 0.8 | 13 | 1 | 11 |
| 0.9 | 8 | 0 | 16 |
| 0.95 | 3 | 0 | 21 |

Choosing the threshold is a cost calculation. Suppose a wrong section costs a reviewer two minutes, and a model call costs a fraction of a cent. Then a low threshold wastes people's time and a very high one wastes little. Suppose instead that each passed-on item goes to a person. Then every step to the right costs minutes. Price both sides and take the cheaper total. With 24 examples these counts are rough. Choose the dial on a few hundred.

### A share is not a promise

At a threshold of 0.6 two kept answers were wrong, with shares of about 0.87 and 0.74. The scikit-learn user guide says of this kind of classifier: "although naive Bayes is known as a decent classifier, it is known to be a bad estimator, so the probability outputs from `predict_proba` are not to be taken too seriously."

A model whose "0.9" is right nine times in ten is called **[[calibrated|calibration]]**. This one is not. Its shares rank answers usefully: low ones are wrong more often than high ones. They are not percentages you can quote.

A worse case is a subject that fits none of the labels. A classifier can only answer from its list.

<py-cell id="d3-outside" title="Subjects that fit no label" uses="commit_notes" needs="s1-parse,s2-train">
<script type="text/x-python" data-part="starter">
for s in OUTSIDE:
    label, share = classify(MODEL, s)
    print(f"{label:5} {share:.2f}  {s}")
</script>
</py-cell>

`wip` is `fix` at 0.25: no word was known, so all four labels tie and the first one wins. `Merge branch 'main' into feature/upi` is `chore` at 0.76, above the threshold. `rotate leaked api key` is a security change, a section this team does not have yet. The classifier files it under `docs`.

Three defences, in the order to add them:

1. A rule in front: merge commits and reverts have fixed formats, so layer 1 can take them out before any model sees them.
2. A count of unknown words: if most of a subject's words are outside the vocabulary, pass it on whatever the share says.
3. A regular look at the passed-on pile. A new kind of commit shows up there first.

### Patching rules by reading their failures

The keyword rules got 8 of 24. The obvious response is to read the 16 failures and patch the rules. We did, in two ways. We added 12 keywords, each chosen by looking at a failing subject. And we changed the order of the labels to docs, fix, chore, feat. The first match wins, so the order is a rule too: with docs first, `fix broken link in contributing guide` is filed under docs. This cell scores each change alone, then both.

<py-cell id="d4-patch" title="Twelve more keywords, and a new order" uses="commit_notes" needs="s1-parse">
<script type="text/x-python" data-part="starter">
MORE = {"fix": ["null", "blank", "longer", "twice"], "feat": ["can", "let", "pay"],
        "docs": ["faq", "explain", "write"], "chore": ["tests", "logs"]}
ORDER = ["docs", "fix", "chore", "feat"]                  # KEYWORDS has fix, feat, docs, chore

rules = {"original rules": KEYWORDS,
         "12 more words": {label: KEYWORDS[label] + MORE[label] for label in KEYWORDS},     # the old order
         "new order": {label: KEYWORDS[label] for label in ORDER},                           # the old words
         "both": {label: KEYWORDS[label] + MORE[label] for label in ORDER}}
others = [{"text": t, "label": l} for t, l in TRAIN]      # 200 subjects that played no part in the patching

for name, keywords in rules.items():
    fn = lambda s: keyword_label(s, keywords)
    print(f"{name:14} the 24 that were read: {tally(fn, FREEFORM)['right']:>2}/24   the other 200: {tally(fn, others)['right']:>3}/200")
</script>
</py-cell>

| | The 24 that were read | The other 200 |
|---|---|---|
| original rules | 8 | 105 |
| 12 more words | 19 | 114 |
| new order | 11 | 120 |
| both | 23 | 131 |

With both changes the rules get 23 of the 24 that were read, and 131 of the other 200, which is 66%. The first number is not a measurement of anything. The rules were patched to pass those 24, and they pass them. Fitting your examples and not the task is called **[[overfitting]]**, and it happens to hand-written rules just as it happens to models.

Three lessons.

1. A score counts only on examples that played no part in building the tool, whether a program or a person did the building. By that rule the classifier's 20 of 24 is marked too: we changed 8 test subjects after seeing a score, as step 2 said.
2. Give each change its own credit. The 12 words bought 11 of the 24 they were chosen from, and 9 of the other 200. The new order bought 3 of the 24 and 15 of the 200. A word picked to rescue one subject mostly rescues that subject. The order was one decision about every subject, and it travelled better. Had the cell printed only the last row, the words would have taken the credit for all 26.
3. Each further keyword buys less and risks more, because a word such as `add` appears under every label. Google's guide puts the turning point this way: "A simple heuristic can get your product out the door. A complex heuristic is unmaintainable." When your rules for fuzzy text need a second page, count your labelled examples.

### Guard what the model writes

In this design the sentence for customers comes from a language model. That does not mean it goes out unchecked. Code can enforce the exact parts, even of free text: the model must not write a ticket id (code adds it), and must not write a number that is not in the subject.

<py-cell id="d5-guard" title="Exercise · a guard for model-written notes" uses="commit_notes">
<script type="text/x-python" data-part="starter">
import re

def guard(note, subject):
    """True when the note may be published."""
    if re.search(r"\b[A-Z]{2,5}-\d+\b", note):
        return ____                                  # a ticket id in the note: code adds those, never the model
    allowed = set(re.findall(r"\d+", subject))       # the numbers that are in the subject
    return all(____ for n in re.findall(r"\d+", note))    # every number in the note must be one of them

subject = "fix(cart): crash when coupon is empty (PAY-1432)"
notes = ["Fixed a crash in the cart when a coupon was empty.",                  # written by hand, as examples
         "Fixed a crash in the cart when a coupon was empty (PAY-1423).",
         "Fixed a crash that hit 40% of carts with an empty coupon."]
for n in notes:
    print("publish" if guard(n, subject) else "hold   ", n)
</script>
<script type="text/x-python" data-part="solution">
import re

def guard(note, subject):
    """True when the note may be published."""
    if re.search(r"\b[A-Z]{2,5}-\d+\b", note):
        return False                                 # a ticket id in the note: code adds those, never the model
    allowed = set(re.findall(r"\d+", subject))       # the numbers that are in the subject
    return all(n in allowed for n in re.findall(r"\d+", note))    # every number in the note must be one of them

subject = "fix(cart): crash when coupon is empty (PAY-1432)"
notes = ["Fixed a crash in the cart when a coupon was empty.",                  # written by hand, as examples
         "Fixed a crash in the cart when a coupon was empty (PAY-1423).",
         "Fixed a crash that hit 40% of carts with an empty coupon."]
for n in notes:
    print("publish" if guard(n, subject) else "hold   ", n)
</script>
<script type="text/x-python" data-part="check">
_s = "fix(cart): crash when coupon is empty (PAY-1432)"
assert guard("Fixed a crash in the cart.", _s) is True, "A note with no id and no number should be published: guard should return True for it."
assert guard("Fixed a crash (PAY-1423).", _s) is False, "The note holds a ticket id, PAY-1423, and it is not even the right one. A note with any ticket id must be held: return False."
assert guard("Fixed a crash that hit 40% of carts.", _s) is False, "The note says 40%, and no 40 is in the subject. The model made it up. Every number in the note must be in allowed: n in allowed."
assert guard("Upgraded to version 15.", "chore: bump stripe sdk to 15.0") is True, "The number 15 is in the subject, so a note that repeats it may be published."
</script>
<div data-hint>A note that contains a ticket id is never publishable, so that branch returns <code>False</code>.</div>
<div data-hint>For each number <code>n</code> found in the note, ask whether it is one of the subject's numbers: <code>n in allowed</code>.</div>
</py-cell>

The second note is the dangerous one: `PAY-1423` for `PAY-1432`, two digits swapped. A person skimming would not see it. The guard does not need to know which id is right. It refuses any id, because ids are not the model's job. A held note goes back to the model once, or to a person.

A guard like this is a deterministic check on a non-deterministic step. You will use the pattern everywhere: validate the shape of a model's output with a schema, compare its numbers with the source, check that a link it wrote exists. It catches the exact mistakes. It cannot tell you whether the sentence is true or kind, and for that you need the evals of module 11.

### Time on your machine

Run this. It prints how long the rule and the classifier take for all 40 subjects, here, now.

<py-cell id="d6-time" title="Time for 40 subjects" uses="commit_notes" needs="s1-parse,s2-train">
<script type="text/x-python" data-part="starter">
import time

for name, fn in [("rule", parse), ("classifier", lambda s: classify(MODEL, s))]:
    start = time.perf_counter()
    for _ in range(100):
        for ex in TEST:
            fn(ex["text"])
    print(f"{name:11} {(time.perf_counter() - start) / 100 * 1000:.3f} milliseconds for all 40")
</script>
</py-cell>

We do not print our numbers, because yours will differ and both will change from run to run. Compare what you see with what you know about a network round trip to another company's servers, followed by a model writing its answer one token at a time. For a nightly release job that difference does not matter. Inside a commit hook, a keystroke handler, or a loop over fifty million log lines, it decides the design.

Latency is also a matter of dependence. Code and a small classifier run inside your process. A hosted model adds a network, a rate limit, an outage page and a deprecation date to the list of things that can stop your feature.

### Where the labels come from

"A few hundred labelled examples" sounds like a labelling project. Often they already exist.

- **From the rule.** In this lesson part of the team writes the prefix. Every prefixed commit in the history is a labelled example: strip the prefix, keep the type as the label. The cheap layer produces the training data for the next one. Check one thing before you trust it: people who follow the convention may write differently from people who do not.
- **From corrections.** Every time a reviewer moves a commit to another section, that is a label. Store it.
- **From a language model.** Label a few thousand examples with a large model, check a sample by hand, and train a small model on the result. The large model works offline, and the small model serves the traffic. The Intercom card above labelled about 100,000 conversations this way, and checked a sample with a second language model, not by hand.

The third path is why the choice is not "classifier or language model" for long. A common order is: start with a language model because you have no labels, log its answers and the corrections, then move the high-volume middle of the task to a small model trained on that log.

### When the language model should take a lower layer

This lesson pushes work down. Sometimes the right move is up, and you should recognise it.

- **You have no labels and no time to make them.** A prompt with the label definitions works today. A classifier needs examples first.
- **The labels change often.** Adding a `security` section means one more line in a prompt. For the classifier it means new labelled examples and a retraining.
- **The rules have rotted.** Break it showed a pattern matching `UTF-8`. Real rule sets grow hundreds of such patches. When nobody dares to edit them, a model with a short prompt can be simpler and cheaper to own.
- **The inputs are long, multilingual or need knowledge of the world.** Counting words cannot know that `npe` means a null pointer error. The classifier labels `npe in cart svc when coupon is null` correctly only because the other words are familiar.
- **Volume is low.** "The bill, both ways" showed about a cent per thousand commits. An afternoon of your time costs more than years of that.

And one published result that goes the other way, so that you do not over-learn this list. A team at Thumbtack sorted customer requests into 95 categories two ways: a classifier built on embeddings (lists of numbers that stand for what a text means), trained on 37,634 labelled requests, and prompts with no examples to GPT-4o mini. The classifier's top answer was right 44.1% of the time, against 29.5% for the prompts. They report that it "outperforms the best LLM prompts in terms of accuracy, calibration, latency, and financial cost". Their own condition is that this is for problems "that can leverage proprietary datasets", where it "may yield" better results. They did not try prompts with examples. Neither result is yours until you run it.

### What each layer costs to own

| | Code and rules | Small classifier | Language model |
|---|---|---|---|
| To build | minutes to hours | labelled examples, then minutes | a prompt, then an eval |
| To run | close to nothing | close to nothing | per token, per call |
| Same input, same output | yes | yes | not guaranteed |
| Tested with | a table of cases | a held-out test set | an eval, plus code checks on the output |
| Fails by | matching the wrong shape, or matching nothing | answering from its list when nothing fits; trusting word counts | fluent text that is wrong |
| Says "I do not know" | yes, if you write it to | only roughly, through a low share | rarely, unless asked, and not reliably |
| Rots when | formats change | vocabulary and habits change | the vendor retires or changes the model |
| Fixed by | editing a line and adding a test row | more labels and retraining | changing the prompt and rerunning the eval |

The row to remember is "Same input, same output". A deterministic layer can be tested once and trusted until the code changes. A language model has to be measured again and again, because the model, the prompt and the traffic all move.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| An id, total or date in the output is slightly wrong, now and then | An exact value was left to the model | Search the prompt for requests to copy, count or add. Move each to code and pass the result in |
| The rules score 95% in the design document and 65% in production | They were tuned and scored on the same examples | Score on examples nobody read while writing the rules |
| The classifier is "97% accurate" and users complain | The test set does not look like real traffic, or one label dominates it | Draw the test set from real traffic. Report each label on its own |
| High-share answers are wrong | The classifier is not calibrated, or the input fits no label | List kept answers that were wrong. Count unknown words. Add an "outside" path |
| The model bill grew ten times with traffic | Everything goes to the model | Log which layer answered each request. Look at what share reaches the model |
| A fix for one input broke three others | A prompt change with no eval, or a keyword with no test table | Keep the table and the eval in the repository. Run both on every change |
| The feature stops when a vendor has an outage | The model sits on the path of every request | Let lower layers answer what they can. Queue or degrade the rest |
| Nobody dares to touch the rules | A complex heuristic grew where a classifier should be | Count the rules and the labelled examples you now have |

### Harder exercises

1. Write `harvest(history)`: given commit subjects from a repository's history, return training lines made from the prefixed ones, with the prefix removed and the type as the label. Train on the 16 prefixed test subjects alone and score the 24 free-form ones. Compare with the curve in Break it at 16 lines, and explain any difference.
2. Add a layer 0 that removes merge commits and reverts with two regular expressions, and add their rows to `CASES`. Which subjects in `OUTSIDE` does it catch?
3. Add an "unknown words" rule to `route`: pass a subject on when more than half of its words are outside the vocabulary. How many of the 24 does it pass on that the threshold kept? Were they right?
4. Price the threshold. A wrong section costs a reviewer two minutes at $60 an hour. A passed-on commit costs one model call at the price in "The bill, both ways". Using the table in "The threshold is a dial", which threshold is cheapest? Do it again when a passed-on commit goes to a person for one minute.
5. Replace the words with pairs of neighbouring words as well ("null check", "no longer"). Does the score on the 24 rise? How many more distinct features does the model now hold, and what does that do to the need for labels?
6. With a key: run the model on all 24 free-form subjects. Find the subjects where the model and the classifier disagree. For each, decide who is right by the labelling policy at the top of `commit_notes.py`. What would you change: the classifier, the prompt, or the policy?

### Interview questions

**When would you not use a language model for a text problem?**
When the answer is an exact value that code can compute or look up. When the input has a fixed format that a parser handles. When the answer is one of a few labels and I have labelled examples, so that a small classifier is cheaper, faster and easier to test. When a wrong answer is costly and I need behaviour I can prove with tests. When volume or latency rules out a network call per item. I would still measure a language model as one candidate.

**You are asked to add "AI" to a feature that extracts invoice totals. What do you do first?**
List the outputs and sort them: totals and ids are exact values, so they come from parsing, and from code that adds up line items. I would use a model only where the layout is too varied to parse, and then check its numbers against the arithmetic of the document. I would write down what a wrong total costs before choosing anything.

**What is a cascade, and how do you choose the threshold?**
A row of tools from cheapest to dearest, in which each answers only when it is confident and passes the rest on. The threshold on the middle layer trades wrong kept answers against passed-on volume. I would sweep it on held-out examples, price a wrong answer and a passed-on item, and take the cheapest total. I would not read the classifier's score as a probability unless I had checked its calibration.

**A classifier with 300 labelled examples or a prompt to a large model: how do you decide?**
Run both on the same held-out examples and compare accuracy, cost per thousand, latency and the failures. Then look at the conditions: how often the labels change, how much traffic there is, whether data may leave our servers, and who will maintain it. A learning curve tells me whether more labels would help the classifier.

**Why should a model not compute a sum in its answer?**
It produces likely text one token at a time, and nothing in that process guarantees arithmetic. The result is usually right, and the wrong ones look the same. Compute the sum in code and give it to the model, or give the model a tool that runs code.

**How do you test a system that has both deterministic and model parts?**
Unit tests with fixed cases for the deterministic parts. A held-out labelled set for a classifier. An eval for the model's outputs. Deterministic guards on the model's output for everything that can be checked exactly: schema, ids, numbers, links. And a log of which layer answered, so that I can see the mix change.

**Your regex-based extractor has grown to 400 patterns. What now?**
That is a complex heuristic, and it is probably fitted to the cases people happened to read. I would collect a labelled sample from real traffic, measure the rules on it honestly, and compare a small classifier and a model prompt on the same sample. I would keep the rules that encode true exact formats and replace the ones that are guessing at meaning.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="exact value → code; one of a few labels → small classifier; new text → language model">

A feature must produce three answers: an order id copied from an email, one of five department names for the email, and a short reply. Which tool would you try first for each, and why?

<div slot="answer">

The order id is an exact value in a fixed shape: code, with a regular expression and a table of tests. The department is one of a few fixed labels read from fuzzy text: a small classifier, if labelled emails exist, with a threshold below which it passes the email on. The reply is new text: a language model, with code checks on anything exact that appears in it.

</div>
</recall-q>
<recall-q id="r2">

In a cascade, what does the threshold on the classifier trade against what? What does it not protect you from?

<div slot="answer">

A higher threshold keeps fewer of the classifier's answers, so fewer wrong ones are kept, and more items are passed on to the language model or a person. It does not protect you from confident wrong answers: an input that fits none of the labels, or misleading words, can get a high share. The share ranks answers. It is not a probability you can trust.

</div>
</recall-q>
<recall-q id="r3">

Your keyword rules score 23 of 24 on the examples you used while writing them. Why is that number worthless, and what do you do instead?

<div slot="answer">

The rules were written to pass those examples, so the score measures your editing and not the rules. Score them on examples that played no part in writing them. In the lesson, rules patched this way got 23 of 24 on the subjects that were read and 131 of 200 on others. The same holds for a classifier and its training lines, for a prompt and the examples you tuned it on, and for a test set you changed after seeing a score.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-building-effective-agents,google-rules-of-ml,huyen-ai-engineering-ch1,thumbtack-embeddings-vs-prompting-paper,thumbtack-trust-safety-llm-post,slack-enzyme-rtl-post,intercom-fin-language-detection,sklearn-naive-bayes,conventional-commits-spec"></res-list>
