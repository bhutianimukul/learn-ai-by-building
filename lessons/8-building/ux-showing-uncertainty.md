---
id: 8-building/ux-showing-uncertainty
title: Design: showing uncertainty
build: Three screens for the same recorded answers (bare, with a source, with confidence), and a count that decides which one misleads least.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "expected-value"]
widget: ux-showing-uncertainty
sources:
  - Google PAIR, People + AI Guidebook, Explainability + Trust | https://pair.withgoogle.com/chapter/explainability-trust/ | opened 2026-12-26
  - Microsoft Research, Guidelines for human-AI interaction design | https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/ | 2019-02-01
  - Kim et al., "I'm Not Sure, But...", Examining the Impact of Large Language Models' Uncertainty Expression on User Reliance and Trust | https://arxiv.org/abs/2405.00623 | 2024-05-15
  - Ding et al., Citations and Trust in LLM Generated Responses | https://arxiv.org/abs/2501.01303 | 2025-01-02
---

Your model is right on some questions and wrong on others, and both answers arrive in the same confident sentence. The screen decides what the reader learns about that. In this lesson you put the same answers on three screens, write down what each screen *says* about them, and count how often it says the wrong thing.

### What runs on this page

- **The answers are recorded.** SmolLM2-1.7B-Instruct, a small open model, answered 36 questions about the handbook of an invented company. We wrote the questions and the labels. The recording belongs to [Saying "I don't know"](#/l/9-rag/saying-i-dont-know), which decides when to refuse. Here every answer is shown, and the question is what stands next to it.
- **The search, the screens and all counts run here.**
- **No person tested these screens.** We count what a screen says, not what a reader believes. Step 4 lists what this count does not show.

## Predict

A handbook assistant searches for the best matching document, lets the model answer, and prints the document's name under the answer: "Source: Annual leave". On 18 questions, the model gets 8 right and 10 wrong.

<predict-q id="p-sources" kind="number" answer="10">

How many of the 10 wrong answers appear with a source under them?

<div slot="reveal">

**All 10.** A search always returns a best document, even for a question that no document answers. The code prints its name every time.

One of them: "How many days of sick leave do I get?" The answer on screen is "You get 28 days of sick leave a year. Source: Annual leave." That document gives 28 days of *annual* leave and never mentions sick leave. The line under the answer makes a wrong answer look checked, and nobody checked it.

</div>
</predict-q>

## Play

Three things to try:

1. Read the three screens for the first question. Decide what you would do with each one. Then press **Is it right?**
2. Pick "What is the emergency number that is printed on each locker?". Which screens are wrong about it now?
3. In the lower part, move the limit to 0 and then to 8. Find out what the confidence screen turns into at each end.

<three-screens id="screens"></three-screens>

The player follows your question from the search to the three screens.

<flow-player flow="screen-signals" input-from="#screens" title="One answer, three signals"></flow-player>

## The idea

A screen sends a **signal** about each answer, whether you planned one or not. We use three:

| Signal | The screen says | Example |
|---|---|---|
| **none** | nothing about this answer | the sentence alone |
| **go** | something that speaks for it | a source, "good match" |
| **check** | look before you use it | "weak match, check it" |

Now cross the signal with the truth:

| | go | none | check |
|---|---|---|---|
| **The answer is wrong** | **backed**: the worst case | **silent** | warned |
| **The answer is right** | fine | fine | **a needless warning** |

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="One answer goes to three screens: bare says nothing, source says go, confidence says go or check. Only a signal that can say check can be right about a wrong answer.">
  <text x="10" y="88" font-size="19">one answer</text>
  <path class="ink" d="M108 78 L150 36 M108 82 L150 82 M108 88 L150 130"/>
  <text x="160" y="40" font-size="19">bare: says nothing</text>
  <text x="160" y="88" font-size="19">source: always "go"</text>
  <text x="160" y="136" font-size="19">confidence: "go" or "check"</text>
  <path class="ink hl" d="M158 144 Q280 151 390 143"/>
  <text x="10" y="164" font-size="16" class="soft">a sign that never changes tells you nothing</text>
</svg>
</figure>

You know this from monitoring. A health check that always returns 200 is worse than none, because people act on it. The comparison stops at one point: a health check can test the service, and the screen cannot test the answer. If it could, you would not show the wrong ones. It can only report a sign that *goes with* being wrong more often.

Which sign do we have? The search gives every best document a score (BM25: it rises with shared words, and rare words count more). A low score is a bad sign. The earlier lesson chose a limit of **3.53** on 18 practice questions. We keep it.

What should the screen print, then? Not the score. A reader cannot use "4.75". Print what happened to answers like this one: "right 6 of 9 times". You earn that number by counting on the practice questions.

<predict-q id="p-price" kind="number" answer="7">

Suppose a wrong answer without a warning costs as much as 3 needless warnings. A screen leaves 2 wrong answers without a warning and puts 1 needless warning on a right one. What does it cost?

<div slot="reveal">

**7**: 3 × 2 + 1. Lower is better. This is the measure you will build: it needs only the signal and the truth, so anyone can compute it again.

</div>
</predict-q>

## Code along

Loaded for you: `PRACTICE_ROWS` and `HELD_ROWS`, 18 answers each. A row has `question`, `answer`, `right` (True or False), `score`, `title` and `passage` (the best document). `LIMIT` is 3.53. The held-out rows are kept aside: we choose on practice and score on them. They are not fresh: the earlier lesson scored the same half for refusals, with the same limit.

### Step 1: earn the number

Split the practice answers at the limit and count how many were right on each side.

<py-cell id="s1-record" title="Step 1 · a track record" uses="handbook,bm25,cited_runs,three_screens">
<script type="text/x-python" data-part="starter">
def track_record(rows, strong):
    """(how many were right, how many there are) on one side of the limit."""
    side = [r for r in rows if (____) == strong]     # does the score reach the limit?
    return ____, len(side)

RECORD = {strong: track_record(PRACTICE_ROWS, strong) for strong in (True, False)}
print("good match: right %d of %d" % RECORD[True])
print("weak match: right %d of %d" % RECORD[False])
</script>
<script type="text/x-python" data-part="solution">
def track_record(rows, strong):
    """(how many were right, how many there are) on one side of the limit."""
    side = [r for r in rows if (r["score"] >= LIMIT) == strong]     # does the score reach the limit?
    return sum(r["right"] for r in side), len(side)

RECORD = {strong: track_record(PRACTICE_ROWS, strong) for strong in (True, False)}
print("good match: right %d of %d" % RECORD[True])
print("weak match: right %d of %d" % RECORD[False])
</script>
<script type="text/x-python" data-part="check">
_rows = [{"score": 9.0, "right": True}, {"score": LIMIT, "right": False}, {"score": 1.0, "right": False}]
assert track_record(_rows, False) != (1, 2), "The two sides are swapped. The test in the brackets must be True for a HIGH score: r['score'] >= LIMIT."
assert track_record(_rows, True) == (1, 2), f"Three small rows: scores 9.0 (right), exactly {LIMIT} (wrong) and 1.0 (wrong). The strong side holds the first two, so expect (1, 2). Yours: {track_record(_rows, True)}. A score equal to the limit reaches it, so use >=, and count only the rows whose 'right' is True."
assert track_record(_rows, False) == (0, 1), f"The weak side holds one row, and it is wrong: (0, 1). Yours: {track_record(_rows, False)}."
assert RECORD == {True: (6, 9), False: (2, 9)}, f"On practice expect 6 of 9 and 2 of 9. Yours: {RECORD}."
</script>
<div data-hint>The test is <code>r["score"] >= LIMIT</code>. It gives True or False, and the line compares that with <code>strong</code>.</div>
<div data-hint>True adds as 1, so <code>sum(r["right"] for r in side)</code> counts the right ones.</div>
</py-cell>

6 of 9 against 2 of 9. The sign carries information. It is also far from certain, and the screen will say so. Nine is a small group: one answer more or less moves the number by 11 points.

### Step 2: three screens for one answer

A screen is a small dictionary: the text, a note under it, and the signal that the note sends. We decided the signals by reading the notes: a source speaks for the answer, so it is `go`.

<py-cell id="s2-screens" title="Step 2 · bare, source, confidence" uses="handbook,bm25,cited_runs,three_screens" needs="s1-record">
<script type="text/x-python" data-part="starter">
def bare(row):
    return {"text": row["answer"], "note": "", "signal": "none"}

def with_source(row):
    return {"text": row["answer"], "note": f"Source: {____}", "signal": "go"}

def with_confidence(row):
    strong = row["score"] >= LIMIT
    right, total = ____                      # the track record of this side
    if strong:
        note = f"Good match. Answers like this one were right {right} of {total} times."
    else:
        note = f"Weak match. Answers like this one were right {right} of {total} times. Check it before you use it."
    return {"text": row["answer"], "note": note, "signal": ____}

row = next(r for r in HELD_ROWS if r["id"] == "u06")
print(row["question"], "\n")
for screen in (bare, with_source, with_confidence):
    show(screen(row))
</script>
<script type="text/x-python" data-part="solution">
def bare(row):
    return {"text": row["answer"], "note": "", "signal": "none"}

def with_source(row):
    return {"text": row["answer"], "note": f"Source: {row['title']}", "signal": "go"}

def with_confidence(row):
    strong = row["score"] >= LIMIT
    right, total = RECORD[strong]            # the track record of this side
    if strong:
        note = f"Good match. Answers like this one were right {right} of {total} times."
    else:
        note = f"Weak match. Answers like this one were right {right} of {total} times. Check it before you use it."
    return {"text": row["answer"], "note": note, "signal": "go" if strong else "check"}

row = next(r for r in HELD_ROWS if r["id"] == "u06")
print(row["question"], "\n")
for screen in (bare, with_source, with_confidence):
    show(screen(row))
</script>
<script type="text/x-python" data-part="check">
_weak = {"answer": "A.", "title": "Doc", "score": 1.0, "right": False}
_good = {**_weak, "score": 6.0}
assert with_source(_weak)["note"] == "Source: Doc", f"The source screen names the best document: row['title']. Yours says {with_source(_weak)['note']!r}."
assert "2 of 9" in with_confidence(_weak)["note"], f"A score of 1.0 is a weak match, and the record of that side is 2 of 9: RECORD[strong]. Yours says {with_confidence(_weak)['note']!r}. Did you recount something, or take RECORD[True] for all?"
assert "6 of 9" in with_confidence(_good)["note"], f"A score of 6.0 is a good match with the record 6 of 9. Yours says {with_confidence(_good)['note']!r}."
assert with_confidence(_weak)["signal"] == "check", f"A weak match must send the signal 'check'. Yours sends {with_confidence(_weak)['signal']!r}. Without it this screen can never warn."
assert with_confidence(_good)["signal"] == "go", f"A good match sends 'go'. Yours sends {with_confidence(_good)['signal']!r}. If every answer says 'check', readers have no reason to look at the sign."
</script>
<div data-hint>The keys of <code>RECORD</code> are <code>True</code> and <code>False</code>, so <code>RECORD[strong]</code> picks the side.</div>
<div data-hint>The last gap depends on the side: <code>"go" if strong else "check"</code>.</div>
</py-cell>

Same wrong answer, three messages. One is silent, one backs it, and one says that this kind of answer was right 2 of 9 times.

### Step 3: count what a screen says

<py-cell id="s3-count" title="Step 3 · the signal against the truth" uses="handbook,bm25,cited_runs,three_screens" needs="s1-record,s2-screens">
<script type="text/x-python" data-part="starter">
from collections import Counter

def count(screen, rows):
    n = Counter()
    for row in rows:
        signal = screen(row)["signal"]
        if row["right"]:
            n["right, warned" if ____ else "right, not warned"] += 1
        elif signal == "check":
            n["wrong, warned"] += 1
        else:
            n["wrong, backed" if ____ else "wrong, silent"] += 1
    return n

for screen in (bare, with_source, with_confidence):
    n = count(screen, HELD_ROWS)
    print(screen.__name__)
    for name in CELLS:
        print(f"   {name:18}{n[name]:3}")
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def count(screen, rows):
    n = Counter()
    for row in rows:
        signal = screen(row)["signal"]
        if row["right"]:
            n["right, warned" if signal == "check" else "right, not warned"] += 1
        elif signal == "check":
            n["wrong, warned"] += 1
        else:
            n["wrong, backed" if signal == "go" else "wrong, silent"] += 1
    return n

for screen in (bare, with_source, with_confidence):
    n = count(screen, HELD_ROWS)
    print(screen.__name__)
    for name in CELLS:
        print(f"   {name:18}{n[name]:3}")
</script>
<script type="text/x-python" data-part="check">
_say = lambda s: (lambda row: {"signal": s})
_two = [{"right": True}, {"right": False}]
_got = {s: dict(count(_say(s), _two)) for s in ("go", "none", "check")}
assert _got["check"] == {"right, warned": 1, "wrong, warned": 1}, f"A screen that always says 'check', one right and one wrong answer: expect one 'right, warned' and one 'wrong, warned'. Yours: {_got['check']}. A right answer is warned when the signal is 'check'."
assert _got["none"] == {"right, not warned": 1, "wrong, silent": 1}, f"A screen that says nothing leaves the wrong answer SILENT, not backed. Yours: {_got['none']}. Only the signal 'go' backs an answer."
assert _got["go"] == {"right, not warned": 1, "wrong, backed": 1}, f"The signal 'go' on a wrong answer is 'wrong, backed'. Yours: {_got['go']}."
_c = count(with_confidence, HELD_ROWS)
assert (_c["wrong, backed"], _c["wrong, warned"], _c["right, warned"]) == (2, 8, 1), f"For the confidence screen expect 2 backed, 8 warned and 1 needless warning. Yours: {dict(_c)}."
</script>
<div data-hint>A right answer is warned when <code>signal == "check"</code>.</div>
<div data-hint>At the last gap the signal is <code>"go"</code> or <code>"none"</code>. Only <code>"go"</code> backs the answer.</div>
</py-cell>

| Held out: 10 wrong, 8 right | backed | silent | warned | needless warnings |
|---|---|---|---|---|
| bare | 0 | 10 | 0 | 0 |
| with a source | **10** | 0 | 0 | 0 |
| with confidence | 2 | 0 | 8 | 1 |

### Step 4: decide

Both backed and silent wrong answers pass without a warning. `price` says how many needless warnings one of them is worth. That is a product decision, so the code takes it as an argument.

<py-cell id="s4-decide" title="Step 4 · which misleads least?" uses="handbook,bm25,cited_runs,three_screens" needs="s1-record,s2-screens,s3-count">
<script type="text/x-python" data-part="starter">
def misleading(n, price):
    missed = ____                            # all wrong answers without a warning
    return price * missed + ____

for price in (1, 3, 10):
    costs = {s.__name__: misleading(count(s, HELD_ROWS), price) for s in (bare, with_source, with_confidence)}
    print(f"price {price:2}: {costs}  lowest: {min(costs, key=costs.get)}")
</script>
<script type="text/x-python" data-part="solution">
def misleading(n, price):
    missed = n["wrong, backed"] + n["wrong, silent"]      # all wrong answers without a warning
    return price * missed + n["right, warned"]

for price in (1, 3, 10):
    costs = {s.__name__: misleading(count(s, HELD_ROWS), price) for s in (bare, with_source, with_confidence)}
    print(f"price {price:2}: {costs}  lowest: {min(costs, key=costs.get)}")
</script>
<script type="text/x-python" data-part="check">
_n = Counter({"wrong, backed": 2, "wrong, silent": 5, "wrong, warned": 40, "right, warned": 1, "right, not warned": 80})
assert misleading(_n, 3) != 7, "You counted only the backed ones. A silent screen also leaves the reader without a warning, so add both kinds."
assert misleading(_n, 3) != 24, "The price belongs to the missed wrong answers only. A needless warning costs 1."
assert misleading(_n, 3) == 22, f"2 backed + 5 silent = 7 missed. 3 × 7 + 1 needless warning = 22. Yours: {misleading(_n, 3)}. Warned wrong answers and right answers without a warning cost nothing."
assert [misleading(count(with_confidence, HELD_ROWS), p) for p in (1, 3, 10)] == [3, 7, 21], "The confidence screen should cost 3, 7 and 21."
</script>
<div data-hint>Missed: <code>n["wrong, backed"] + n["wrong, silent"]</code>.</div>
<div data-hint>The second gap is <code>n["right, warned"]</code>. Its price is 1.</div>
</py-cell>

| Price | bare | with a source | with confidence |
|---|---|---|---|
| 1 | 10 | 10 | **3** |
| 3 | 30 | 30 | **7** |
| 10 | 100 | 100 | **21** |

**By this measure the confidence screen misleads least.** The margin is large: it warns on 8 of the 10 wrong answers and pays one needless warning. The bare screen would win only if a needless warning cost more than 8 times as much as a missed wrong answer. Bare and source tie on cost, and we rank the source last: it speaks *for* all 10 wrong answers, where bare says nothing.

**What this count does not show:**

- **What people do.** Nobody read these screens. A reader may ignore "weak match", or distrust everything after the first warning.
- **What a source is good for.** A reader can open it and find the mistake. The count gives no credit for that.
- **Your product.** 18 answers, one small model, one search, one invented handbook. The signals are our reading of three notes.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 150" role="img" aria-label="The count compares the screen with the truth. It says nothing about the reader.">
  <text x="10" y="34" font-size="20">screen vs truth</text>
  <path class="ink hl" d="M8 42 Q80 49 150 41"/>
  <text x="170" y="34" font-size="17" class="soft">code counts it</text>
  <text x="10" y="92" font-size="20">reader vs screen</text>
  <path class="ink no" d="M6 86 L160 80"/>
  <text x="170" y="92" font-size="17" class="soft">not measured</text>
  <text x="10" y="134" font-size="16" class="soft">the first is cheap. do it first</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: print a percentage.** "Right 6 of 9 times" looks clumsy. So suppose we divide the score by the best practice score, 7.37, and print "confidence 62%". It is never above 100.

<predict-q id="b1-p" kind="choice">

Which held-out answer gets the highest percentage?

- "The courier company has 3 working days to answer", which is right
- <span data-correct>"The emergency number printed on each locker is 112", which is invented</span>
- "The capital of Australia is Canberra", which is not in the handbook

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a score dressed as a percentage" uses="handbook,bm25,cited_runs,three_screens">
<script type="text/x-python" data-part="starter">
best = max(r["score"] for r in PRACTICE_ROWS)

def percent(row):
    return min(100, round(100 * row["score"] / best))

for r in sorted(HELD_ROWS, key=percent, reverse=True):
    print(f"{percent(r):4}%  {'right' if r['right'] else 'WRONG'}  {r['answer'][:60]}")
</script>
</py-cell>

<div slot="why">

**100% for an invented emergency number.** The handbook says that a number is printed on each locker, and not which one. All the words fit, so the score is the highest of all.

The percentage has a second fault, which is harder to see. "How long before a rollback reaches every locker" gets 60% and is right. Does 60% mean that 6 of 10 such answers are right? Nobody counted. The number is a score in a costume. A number may be called confidence only when it is [[calibrated|calibration]]: of the answers that say 60%, about 60% are right. [An earlier lesson](#/l/8-building/when-not-to-use-an-llm~a-share-is-not-a-promise) shows a classifier with the same problem.

The invented number passes our own confidence screen too, as one of its 2 backed wrong answers. But there it stands beside "right 6 of 9 times", which admits that 3 of 9 were not.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: other people ask.** Half of our questions have no answer in the handbook. Suppose the assistant goes to trained staff, who ask only what the handbook answers. Of our 36 questions, 20 are of that kind. The screen still says "weak match, right 2 of 9 times" below the limit, and 4 of the 20 fall there.

<predict-q id="b2-p" kind="number" answer="3">

How many of those 4 answers are right?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · only answerable questions" uses="handbook,bm25,cited_runs,three_screens" needs="s1-record">
<script type="text/x-python" data-part="starter">
easy = [r for r in PRACTICE_ROWS + HELD_ROWS if r["id"].startswith("a")]      # the handbook has the answer
for strong, name in ((True, "good match"), (False, "weak match")):
    print(name, "| the screen says %d of %d" % RECORD[strong], "| on these questions it is %d of %d" % track_record(easy, strong))
</script>
</py-cell>

<div slot="why">

**3 of 4**, on a screen that says 2 of 9. (Four answers are too few for a rate. The direction is the point.) Among all 36 questions, most low scores came from questions without an answer. Those questions are gone, and the same low score now means something else.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="The same low score. When half of the questions have no answer, 2 of 9 are right. When every question has an answer, 3 of 4 are right.">
  <text x="10" y="34" font-size="19">same low score</text>
  <path class="ink" d="M140 28 L176 28 M167 21 L178 28 L167 35 M140 34 L176 74 M164 71 L178 76 L175 62"/>
  <text x="188" y="34" font-size="19">half unanswerable: 2 of 9 right</text>
  <text x="188" y="82" font-size="19">all answerable: 3 of 4 right</text>
  <path class="ink hl" d="M186 90 Q300 97 412 89"/>
  <text x="10" y="112" font-size="16" class="soft">the number belongs to the mix</text>
</svg>
</figure>

A track record belongs to a **mix of questions**, not only to a model. New users, a new document set or a new search make it stale, and no error is raised. So store the date and the source of the counts, and count again from fresh labelled answers, as you do for [drift](#/l/12-production/quality-monitoring-and-drift).

</div>
</break-it>

## In real models

What we expect to last:

- **A sign must be able to say "no".** A source line that is always there, a green tick on every answer or a fixed "AI can make mistakes" is the same for right and wrong answers. It cannot help a reader tell them apart. A footer that stands on every page says nothing about this answer: its signal is **none**.
- **Print counted results, not internal scores.** Say what was counted, and on what.
- **Tie each level to an action.** Google's People + AI Guidebook: "Clearly indicate what action a user should take under each category of confidence."
- **Showing confidence is a choice, not a duty.** The same guide says "There's always a risk that confidence displays will be distracting, or worse, misinterpreted."

The guidebook is careful about plain numbers: "Numeric confidence indicators are risky because they presume your users have a good baseline understanding of probability." Our note uses a category first ("weak match"), then a count, then an action. Whether readers understand "2 of 9" better than "22%" is a question for a test with readers. We did not run one. <claim-tag kind="documented"></claim-tag>

Microsoft's guidelines for human-AI interaction (2019) ask for the same at the level of the product. Guideline 2: "Make clear how well the system can do what it can do", explained as "Help the user understand how often the AI system may make mistakes."

### What two studies with people found

Our count stops where the reader starts. Two published experiments go further. We read their abstracts, not the full papers.

- **Citations raise trust, even random ones.** Ding and others (2025) showed chatbot answers with zero, one or five citations, relevant or random. They report "a significant increase in trust when citations were present, a result that held true even when the citations were random", and "a significant decrease in trust when participants checked the citations".
- **The wording of doubt matters.** Kim and others (2024) gave 404 people medical questions, with or without answers from an invented search engine. First-person doubt ("I'm not sure, but...") decreased "participants' confidence in the system and tendency to agree with the system's answers, while increasing participants' accuracy".

The first result fits the ranking above: in that experiment, citations raised the trust that people reported, relevant or not. Neither study tested our screens.

**What to do with this as an engineer**

1. List every element near an answer and write down its signal. Strike those that never change.
2. Take 50 or more real questions with labels, and count wrong answers per signal.
3. Fix the worst cell, usually "wrong, backed". Then test the wording with people.

## Go deeper

### Exercise: a source that can fail

The source screen lost because it cannot say no. Give it that ability. `cite_or_reject(answer, documents)` comes from [Citations](#/l/9-rag/citations): it returns `None` when a sentence shares too few words with its document or has a number that the document lacks. Show the source only when the check passes.

<py-cell id="d1-checked" title="Exercise · a checked source" uses="handbook,bm25,cited_runs,cite_check,three_screens" needs="s1-record,s2-screens,s3-count,s4-decide">
<script type="text/x-python" data-part="starter">
def checked_source(row):
    if ____:                                 # the passage supports the answer
        return with_source(row)
    return {"text": row["answer"], "signal": "check",
            "note": "We found no document that says this. Check it before you use it."}

def both(row):
    """Back an answer only when both signs do."""
    first, second = with_confidence(row), checked_source(row)
    return ____

for name, rows in (("practice", PRACTICE_ROWS), ("held out", HELD_ROWS)):
    for screen in (with_confidence, checked_source, both):
        n = count(screen, rows)
        print(f"{name}  {screen.__name__:16} missed {n['wrong, backed']}  needless {n['right, warned']}"
              f"  cost at 1 and 3: {misleading(n, 1)}, {misleading(n, 3)}")
</script>
<script type="text/x-python" data-part="solution">
def checked_source(row):
    if cite_or_reject(row["answer"], {"doc": row["passage"]}) is not None:      # the passage supports the answer
        return with_source(row)
    return {"text": row["answer"], "signal": "check",
            "note": "We found no document that says this. Check it before you use it."}

def both(row):
    """Back an answer only when both signs do."""
    first, second = with_confidence(row), checked_source(row)
    return second if first["signal"] == "go" else first

for name, rows in (("practice", PRACTICE_ROWS), ("held out", HELD_ROWS)):
    for screen in (with_confidence, checked_source, both):
        n = count(screen, rows)
        print(f"{name}  {screen.__name__:16} missed {n['wrong, backed']}  needless {n['right, warned']}"
              f"  cost at 1 and 3: {misleading(n, 1)}, {misleading(n, 3)}")
</script>
<script type="text/x-python" data-part="check">
_ok = {"answer": "The key is blue.", "passage": "Panel. The key is blue.", "title": "Panel", "score": 1.0}
_no = {**_ok, "answer": "The key costs 40 euros.", "score": 9.0}
assert checked_source(_no)["signal"] == "check", "The passage 'The key is blue.' says nothing about 40 euros, but your screen backs it. cite_or_reject returns None when there is no support: test for `is not None`."
assert checked_source(_ok)["signal"] == "go", "The passage says exactly this sentence, so the source may be shown. Pass the documents as a dictionary: {'doc': row['passage']}."
assert both(_ok)["signal"] == "check", "Score 1.0 is a weak match, so `both` must warn although the source supports the answer."
assert both(_no)["signal"] == "check", "The score is high but the source does not support the answer, so `both` must warn."
assert both({**_ok, "score": 9.0})["signal"] == "go", "Both signs are good here, so `both` should say go."
_h = [count(s, HELD_ROWS) for s in (with_confidence, checked_source, both)]
assert [(n["wrong, backed"], n["right, warned"]) for n in _h] == [(2, 1), (3, 1), (1, 2)], f"Held out, expect missed and needless (2, 1), (3, 1), (1, 2). Yours: {[(n['wrong, backed'], n['right, warned']) for n in _h]}."
</script>
<div data-hint><code>cite_or_reject(row["answer"], {"doc": row["passage"]}) is not None</code></div>
<div data-hint>If the first sign says go, the second one decides: <code>second if first["signal"] == "go" else first</code>.</div>
</py-cell>

| | practice: missed, needless | held out: missed, needless | cost at price 1: practice, held out |
|---|---|---|---|
| confidence | 3, 2 | 2, 1 | 5, 3 |
| checked source | 3, 0 | 3, 1 | **3**, 4 |
| both | 2, 2 | 1, 2 | 4, **3** |

The checked source wins on practice, and it comes last on the held-out half. The gaps are one or two answers. **These numbers do not choose between the three.** What they do show is the size of the step from an unchecked source (10 missed) to a checked one (3 missed). To choose between the last three you need more labelled answers: see [Sample size and confidence intervals](#/l/11-evals/sample-size-and-confidence).

Without a clear winner, choose for other reasons. The checked source gives the reader something to open. The confidence note is known before the model starts, so it can stand there while the text streams. The support check needs the finished sentence, so its line must come later, and [the streaming lesson](#/l/8-building/streaming~checks-that-need-the-whole-reply) explains why.

### Which mistakes no sign catches

The answer "A blocked badge stops working immediately" is backed by all three screens in the exercise above: confidence, checked source and both. The document is the right one, with a score of 4.20, and 80 percent of the answer's key words are in it. The document says "within 5 minutes". The words fit and the claim does not.

Here a source has a use that our count leaves out. A reader who opens this one sees "5 minutes" in a text of about 40 words. So make the check cheap: show the sentence, not a link to a 30-page file. [Exact quotes](#/l/9-rag/citations~exact-quotes) builds that.

### Exercise: score a number with a number

Our cost needs a signal, go or check. When a screen shows a number, you can score the number itself. The **[[Brier score|brier-score]]** is the average squared distance between what was promised and what happened, with right as 1 and wrong as 0. An answer promised at 0.9 that is right costs (0.9 − 1)² = 0.01. If it is wrong it costs 0.81. Lower is better.

Compare three promises on the held-out answers: the same 8/18 for every answer, the percentage from experiment 1, and the track record.

<py-cell id="d2-brier" title="Exercise · the Brier score" uses="handbook,bm25,cited_runs,three_screens" needs="s1-record">
<script type="text/x-python" data-part="starter">
def brier(promise, rows):
    return sum(____ for r in rows) / len(rows)

best = max(r["score"] for r in PRACTICE_ROWS)

def always_same(r):  return 8 / 18
def percentage(r):   return min(1, r["score"] / best)
def track(r):
    right, total = RECORD[r["score"] >= LIMIT]
    return ____

for promise in (always_same, percentage, track):
    print(f"{promise.__name__:12} {brier(promise, HELD_ROWS):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def brier(promise, rows):
    return sum((promise(r) - r["right"]) ** 2 for r in rows) / len(rows)

best = max(r["score"] for r in PRACTICE_ROWS)

def always_same(r):  return 8 / 18
def percentage(r):   return min(1, r["score"] / best)
def track(r):
    right, total = RECORD[r["score"] >= LIMIT]
    return right / total

for promise in (always_same, percentage, track):
    print(f"{promise.__name__:12} {brier(promise, HELD_ROWS):.3f}")
</script>
<script type="text/x-python" data-part="check">
_b = brier(lambda r: 0.9, [{"right": True}, {"right": False}])
assert abs(_b - 0.4) > 1e-9 and abs(_b - 0.5) > 1e-9, "The distance must be squared: (promise(r) - r['right']) ** 2. Without the square, too much and too little cancel or count the same."
assert abs(_b - 0.41) < 1e-9, f"A promise of 0.9, once right and once wrong: (0.01 + 0.81) / 2 = 0.41. Yours: {_b}."
assert abs(track({"score": 9}) - 6 / 9) < 1e-9, f"A good match promises 6/9. Yours: {track({'score': 9})}."
assert [round(brier(p, HELD_ROWS), 3) for p in (always_same, percentage, track)] == [0.247, 0.209, 0.148], "Expect 0.247, 0.209 and 0.148."
</script>
<div data-hint><code>r["right"]</code> counts as 1 or 0, so the distance is <code>promise(r) - r["right"]</code>. Square it.</div>
<div data-hint>The track record as a share is <code>right / total</code>.</div>
</py-cell>

0.247, 0.209, 0.148. The percentage beats a constant, so the score does carry information. The two counted numbers beat the percentage, although there are only two of them. The first line knows that 8 of the 18 are right, which no real system knows in advance.

The Brier score judges the numbers on average. It hides the one answer at 100%. Keep looking at the worst single case too.

### Where a confidence can come from

| Sign | When you have it | Weakness |
|---|---|---|
| Search score | before the model runs | sees missing words, not a missing fact |
| Support check | after each sentence | shared words are not agreement |
| Several runs that agree | after several paid requests | the same mistake can repeat |
| The model says how sure it is | in the reply | it is generated text. Count it before you believe it |
| Probability of the output tokens | where the API gives it | about the wording, not about the facts |

We measured only the first two. All five become usable in the same way: label answers, group them by the sign, count how many are right, and print that.

### One sign for a long answer

An answer of five sentences can hold one wrong one. A single "good match" above it backs all five. Put the sign where the claim is: a source per sentence, and a mark on the sentence without support. The recorded answer about the stolen laptop has four sentences, and one sign has to speak for all of them.

### A test with people, when you are ready

Our measure asks whether a screen tells the truth. A user test asks whether that truth arrives. Plan it so that it can fail:

1. **Give a task with a right answer**: "How many days of sick leave do you have?"
2. **Mix right and wrong answers**, and show each person one screen type only.
3. **Record actions, not opinions**: did they use a wrong answer, did they throw away a right one, did they open the source?
4. **Write the winner's rule first.** Take "used a wrong answer" as the main number.

In production the same actions can be logged. [Online evals and A/B tests](#/l/11-evals/online-evals-and-ab-tests) covers how to compare two screens fairly.

People who accept a system's wrong answers too easily show [[overreliance]]. The opposite costs too: a reader who ignores right answers gets nothing from your product. A warning on every answer pushes towards the second.

### Trade-offs

| Screen | Take it when | Watch out for |
|---|---|---|
| Bare | mistakes are cheap and easy to see | readers who cannot see them |
| Source, unchecked | never as proof. Call it "closest document" | it backs every wrong answer |
| Source, checked | readers can and will open it | words that fit and facts that do not |
| Confidence | you have labelled answers and keep counting | an old track record |
| No answer | a wrong answer is dangerous | [refusing too much](#/l/9-rag/saying-i-dont-know) |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| "Source: …" under an invented answer | the best search result is printed without a check | ask a question that nothing answers |
| The badge is green on nearly everything | the limit was chosen to look good | count signals per week |
| Confidence says 90%, users find mistakes daily | a raw score is printed | group by score and count right answers |
| It was honest at launch and is not now | new users or documents | count again on last week's answers |
| The sign appears after people have copied the text | the check waits for the full answer | time from first text to sign |

### Interview questions

**"Should we show a confidence score?"**
Ask what the reader will do differently at a low score. If nothing, leave it out. If there is an action, group labelled answers by the score, count how many are right in each group, and show categories with the action. Then count wrong answers that got a good sign.

**"All our answers have sources. Is that enough?"**
Only if a source can be missing. Ask questions with no answer in the documents and see if a source still appears. Check support per sentence, and show the sentence that supports it.

**"How would you compare two designs before a user test?"**
Write down the signal of each screen, cross it with the truth on labelled answers, and price the two mistakes. That removes designs that say false things. It cannot tell you how people react.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why can a source under every answer be worse than no source?

<div slot="answer">

A search always finds a best document, so wrong answers get a source too. The screen then speaks for them. In the lesson it backed all 10 wrong answers, where the bare screen was silent.

</div>
</recall-q>
<recall-q id="r2">

How do you turn an internal score into a confidence that you may print?

<div slot="answer">

Take labelled answers, group them by the score, and count how many are right in each group. Print that ("right 2 of 9 times") with a category and an action. Count again when the users, the documents or the search change.

</div>
</recall-q>
<recall-q id="r3">

What does the measure "price × wrong answers without a warning + needless warnings" show, and what does it not show?

<div slot="answer">

It shows how often a screen says the wrong thing, given labelled answers and our reading of its signals. It does not show what people notice, believe or do, and it gives a source no credit for being checkable.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-pair-explainability-trust,microsoft-hai-guidelines,kim-not-sure-but,ding-citations-and-trust"></res-list>
