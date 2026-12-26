---
id: 9-rag/stale-documents
title: Production 2: stale documents
build: Dates and a status for every page, a ranking that takes age into account, and a nightly job that takes dead pages out of the search and refuses to take out too many.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "python-comprehensions"]
widget: stale-documents
sources:
  - Elastic, Function score query, decay functions | https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-function-score-query | opened 2026-12-26
  - Microsoft, Add scoring profiles (freshness function) | https://learn.microsoft.com/en-us/azure/search/index-add-scoring-profiles | opened 2026-12-26
  - Qdrant, Search relevance, time-based score boosting | https://qdrant.tech/documentation/concepts/search-relevance/ | opened 2026-12-26
  - Notion, Two years of vector search at Notion | https://www.notion.com/blog/two-years-of-vector-search-at-notion | 2026-02-19
---

An assistant tells a support agent that refunds of up to 20 euros need no approval. The limit has been 40 for three months. No part of the system failed. The search found a page that matches the question, and the model repeated it faithfully. The page is simply no longer true. A page like that is a [[stale document|stale-document]], and it is hard to notice, because a wrong answer from an old page reads just like a right one.

In this lesson you give every page the dates that say whether it still holds. You let age count in the ranking and see what that costs. Then you write the job that takes dead pages out.

### What runs on this page

- **The documents** are the 25 handbook pages of the invented company Brindle Lockers. Two of them are old versions that nobody deleted. For this lesson we added one notice with an end date, and a few notes about who replaced what.
- **Today is 1 June 2026** on this page, always, so that the ages do not move.
- **The search** is the [BM25 keyword search](#/l/9-rag/keyword-search-bm25) of this module. It runs here. The 30 test questions were written before it was ever run.
- **No model runs.** All we look at is which page the model would be given.

## Predict

The handbook holds two pages called "On-call and escalation". The one from April 2026 says that the week starts on Tuesday. The one from January 2025 says Monday.

<predict-q id="p-first" kind="choice">

Someone asks: "On which day does the on-call week start?" The search gives points for shared words. Which page comes first?

- The page from 2026, because it is newer
- <span data-correct>The page from 2025</span>
- Neither. Two pages with the same title cancel out

<div slot="reveal">

**The page from 2025**, with 3.75 points against 3.46. The search has never seen a date. The old page is shorter, and BM25 gives a shared word slightly more points in a shorter page. That is all that happened.

Searching by meaning does not help. In [Semantic search](#/l/9-rag/semantic-search) the old and the new refund policy had a cosine of 0.99: to an embedding model they are the same page.

</div>
</predict-q>

## Play

Points for words, times a number for freshness, gives the final points. A page of today has freshness 1. After one [[half-life]] it has 0.5, after two 0.25. Three things to try:

1. Start with the on-call question. Move the slider until the right page is first.
2. Choose the question about the **BX-200** and keep moving. When does a page about another locker win?
3. Put the slider back to **off** and tick **Leave out replaced pages**. Watch the count of the 30 questions.

<fresh-box id="fresh"></fresh-box>

The player takes your question and your half-life through the same steps. It stops twice to ask you.

<flow-player flow="time-aware-ranking" input-from="#fresh" title="Words, then age, then the version"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Three different dates of one page: updated, when the text last changed; checked, when somebody last said it is right; replaced or expired, when it stopped being true. Only the last one makes a page wrong.">
  <text x="14" y="30" font-size="20">one page, three dates</text>
  <text x="14" y="72" font-size="19">updated</text>
  <text x="30" y="94" font-size="16" class="soft">the text last changed</text>
  <text x="14" y="128" font-size="19">checked</text>
  <text x="30" y="150" font-size="16" class="soft">somebody said: still right</text>
  <text x="14" y="184" font-size="19">replaced, expired</text>
  <path class="ink hl" d="M12 192 Q80 198 164 191"/>
  <text x="30" y="214" font-size="16" class="soft">it stopped being true</text>
  <text x="14" y="242" font-size="16" class="soft">only the last one means "wrong"</text>
</svg>
</figure>

**Old and wrong are different things.** The page on restarting a BX-200 is from February 2025 and every word is still right. The refund policy of 2024 is wrong, and it was wrong from the day the new one appeared. Age is a hint. "Replaced by" is a fact.

So there are two tools, and they do different work.

| Tool | Uses | Good for | Can it hurt a right page? |
|---|---|---|---|
| **Leave out** | A fact: replaced by, or an end date | Old versions, notices, offers | Only if the fact is wrong |
| **Weigh down** | A guess: older is less likely to be right | News, incident notes, chat | Yes, every page that is old and right |

Weighing down is called a [[recency boost|recency-boost]] or time decay. The formula here is one line: freshness = 0.5 to the power of (age ÷ half-life).

<predict-q id="p-half" kind="number" answer="0.25" tolerance="0.001">

The half-life is 180 days. What is the freshness of a page that is 360 days old?

<div slot="reveal">

**0.25.** That is two half-lives: 0.5 × 0.5. A page with 4 points for its words ends with 1. A page of today with 1.1 points beats it.

</div>
</predict-q>

You know the same pair from caching. An entry can be **invalidated**, because the source changed, or it can run into its **time to live**, because it is simply old. The comparison stops at the price of being wrong. A cache entry that expires too early costs one more read. A page that is pushed down too early is an answer the user does not get.

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `RECORDS`, one record per page with `updated`, `checked`, `replaced_by` and `expires`; `TODAY`, which is `"2026-06-01"`; `REVIEW_DAYS`, which is 365; and `days_between(first, last)`.

### Step 1: what state is a page in?

A page is replaced, expired, due for a review, or current. The order matters: a replaced page needs no review. Dates are texts such as `"2026-06-01"`, and such texts sort like dates, so `<=` works on them.

<py-cell id="s1-status" title="Step 1 · a status for every page" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
from collections import Counter

def status(record, today=TODAY):
    if record["replaced_by"]:
        return "replaced"
    if record["expires"] and ____:             # its end date is today or earlier
        return "expired"
    if ____ > REVIEW_DAYS:                     # days since somebody last said "still right"
        return "review due"
    return "current"

print(Counter(status(r) for r in RECORDS.values()))
for doc_id, r in RECORDS.items():
    if status(r) != "current":
        print(f"{status(r):11} {doc_id:20} updated {r['updated']}  checked {r['checked']}")
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def status(record, today=TODAY):
    if record["replaced_by"]:
        return "replaced"
    if record["expires"] and record["expires"] <= today:       # its end date is today or earlier
        return "expired"
    if days_between(record["checked"], today) > REVIEW_DAYS:   # days since somebody last said "still right"
        return "review due"
    return "current"

print(Counter(status(r) for r in RECORDS.values()))
for doc_id, r in RECORDS.items():
    if status(r) != "current":
        print(f"{status(r):11} {doc_id:20} updated {r['updated']}  checked {r['checked']}")
</script>
<script type="text/x-python" data-part="check">
_r = {"replaced_by": None, "expires": None, "updated": "2026-05-01", "checked": "2026-05-01"}
assert status(_r) == "current", f"A page checked a month ago with no end date is current. Yours says {status(_r)!r}. Is days_between called with the older date first?"
assert status({**_r, "expires": "2026-05-20"}) == "expired", "A page whose end date was 20 May has expired by 1 June. The test is: record['expires'] <= today."
assert status({**_r, "expires": "2026-07-01"}) == "current", "A page that expires in July still holds on 1 June. Is the comparison the right way round?"
assert status({**_r, "expires": TODAY}) == "expired", "`expires` is the first day on which the page no longer holds, so a page that expires today is out: use <=, not <."
assert status(RECORDS["restart-bx200"]) == "current", "The BX-200 page was last changed in February 2025, but somebody checked it in April 2026. Count from record['checked'], not from record['updated']."
assert status(RECORDS["parcel-size"]) == "review due", "Nobody has looked at the parcel-size page for 444 days, so a review is due. Count the days from record['checked'] to today."
assert status(RECORDS["parcel-size"], today="2025-04-01") == "current", "The function must use its argument `today`, not the constant TODAY. Otherwise nobody can test it with another date."
</script>
<div data-hint>The end date has come when <code>record["expires"] &lt;= today</code>.</div>
<div data-hint>The days since the last check: <code>days_between(record["checked"], today)</code>. The older date goes first.</div>
</py-cell>

Of 26 pages, 20 are current, 2 replaced, 1 expired and 3 due for a review. The BX-200 page is older than all three of those, and it is current, because somebody looked at it in April.

### Step 2: let age count

`points(question)` gives each matching page its BM25 points. Multiply them by the freshness.

<py-cell id="s2-rank" title="Step 2 · words times freshness" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
def freshness(age, half_life):
    return 0.5 ** ____                         # 1 today, 0.5 after one half-life, 0.25 after two

def rank(question, half_life=None, keep=lambda record: True, records=RECORDS, today=TODAY):
    rows = []
    for doc_id, score in points(question).items():
        record = records[doc_id]
        if not keep(record):
            continue
        weight = freshness(days_between(record["updated"], today), half_life) if half_life else 1
        rows.append((doc_id, ____))            # the final points
    return sorted(rows, key=lambda row: (-row[1], row[0]))

question = "On which day does the on-call week start?"
for half_life in (None, 365):
    print(half_life, [(doc_id, round(p, 2)) for doc_id, p in rank(question, half_life)[:3]])
</script>
<script type="text/x-python" data-part="solution">
def freshness(age, half_life):
    return 0.5 ** (age / half_life)            # 1 today, 0.5 after one half-life, 0.25 after two

def rank(question, half_life=None, keep=lambda record: True, records=RECORDS, today=TODAY):
    rows = []
    for doc_id, score in points(question).items():
        record = records[doc_id]
        if not keep(record):
            continue
        weight = freshness(days_between(record["updated"], today), half_life) if half_life else 1
        rows.append((doc_id, score * weight))  # the final points
    return sorted(rows, key=lambda row: (-row[1], row[0]))

question = "On which day does the on-call week start?"
for half_life in (None, 365):
    print(half_life, [(doc_id, round(p, 2)) for doc_id, p in rank(question, half_life)[:3]])
</script>
<script type="text/x-python" data-part="check">
assert abs(freshness(0, 100) - 1) < 1e-9, f"A page of today has freshness 1. Yours is {freshness(0, 100)}. The exponent must be 0 when the age is 0."
assert abs(freshness(100, 100) - 0.5) < 1e-9, f"After one half-life the freshness is 0.5. Yours is {freshness(100, 100)}. The exponent counts half-lives: age / half_life."
assert abs(freshness(200, 100) - 0.25) < 1e-9, f"After two half-lives the freshness is 0.25. Yours is {freshness(200, 100)}. Is the division upside down?"
_q = "On which day does the on-call week start?"
_plain, _aged = rank(_q), rank(_q, 365)
assert [round(p, 2) for _, p in _plain[:2]] == [3.75, 3.46], f"Without a half-life the points should be those of the words, 3.75 and 3.46. Yours: {[round(p, 2) for _, p in _plain[:2]]}."
assert _aged[0][0] == "on-call" and round(_aged[0][1], 2) == 3.20, f"With 365 days the new page should lead with 3.46 x 0.923 = 3.20. Yours starts with {_aged[0]}. The final points are score * weight, not a sum."
</script>
<div data-hint>How many half-lives fit into the age? <code>age / half_life</code>. Mind the brackets: <code>0.5 ** (age / half_life)</code>.</div>
<div data-hint>The final points: <code>score * weight</code>.</div>
</py-cell>

By hand: the new page is 42 days old, so 3.46 × 0.923 = 3.20. The old one is 504 days old, so 3.75 × 0.384 = 1.44. The right page leads.

### Step 3: count before you believe

One question proves nothing. `scoreboard(search)` asks all 30 and counts how often a right page comes first. Compare the two tools. A page that is due for a review should stay in the search: nobody has said that it is wrong.

<py-cell id="s3-compare" title="Step 3 · two tools, 30 questions" uses="handbook,bm25,freshness" needs="s1-status,s2-rank">
<script type="text/x-python" data-part="starter">
def still_holds(record):
    return ____                                # True, unless the page is replaced or expired

ways = {
    "words only":           lambda q: ids(rank(q)),
    "half-life 365 days":   lambda q: ids(rank(q, half_life=365)),
    "leave out dead pages": lambda q: ids(rank(q, keep=still_holds)),
}
right = {name: {q["id"] for q in QUESTIONS if set(way(q["text"])[:1]) & set(q["answers"])} for name, way in ways.items()}
for name, good in right.items():
    before = right["words only"]
    print(f"{name:21} {len(good)} of 30   repaired {sorted(good - before)}   broken {sorted(before - good)}")
</script>
<script type="text/x-python" data-part="solution">
def still_holds(record):
    return status(record) not in ("replaced", "expired")       # True, unless the page is replaced or expired

ways = {
    "words only":           lambda q: ids(rank(q)),
    "half-life 365 days":   lambda q: ids(rank(q, half_life=365)),
    "leave out dead pages": lambda q: ids(rank(q, keep=still_holds)),
}
right = {name: {q["id"] for q in QUESTIONS if set(way(q["text"])[:1]) & set(q["answers"])} for name, way in ways.items()}
for name, good in right.items():
    before = right["words only"]
    print(f"{name:21} {len(good)} of 30   repaired {sorted(good - before)}   broken {sorted(before - good)}")
</script>
<script type="text/x-python" data-part="check">
assert still_holds(RECORDS["on-call"]) is True, f"A current page still holds. still_holds should return True, and yours returned {still_holds(RECORDS['on-call'])!r}."
assert not still_holds(RECORDS["on-call-2025"]), "The 2025 on-call page was replaced, so it does not hold. Is the test the right way round?"
assert not still_holds(RECORDS["courier-strike"]), "The strike notice has expired, so it does not hold. Leave out both states: replaced and expired."
assert still_holds(RECORDS["parcel-size"]), "The parcel-size page is only due for a review. Nobody said it is wrong, and it is the only page that knows the largest parcel. Keep it: test for 'replaced' and 'expired', not for 'current'."
assert {n: len(g) for n, g in right.items()} == {"words only": 18, "half-life 365 days": 20, "leave out dead pages": 20}, f"Expected 18, 20 and 20 right first pages. Yours: { {n: len(g) for n, g in right.items()} }."
</script>
<div data-hint>Use your <code>status(record)</code> from step 1. Two of its four words mean "leave out".</div>
<div data-hint><code>status(record) not in ("replaced", "expired")</code></div>
</py-cell>

Both reach 20 of 30, up from 18. Look at the last column. The half-life repaired four questions and **broke two**: `q18`, about removing a courier's access, and `q28`, about the BX-200. Their right pages are old and correct. Leaving out dead pages repaired two and broke none.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="Crossed out: old, so probably wrong. Better: replaced, so wrong.">
  <text x="14" y="38" font-size="21">old, so probably wrong</text>
  <path class="ink no" d="M8 33 L236 25"/>
  <text x="256" y="38" font-size="16" class="soft">repaired 4, broke 2</text>
  <text x="14" y="86" font-size="21">replaced, so wrong</text>
  <path class="ink hl" d="M12 95 Q96 101 190 94"/>
  <text x="256" y="86" font-size="16" class="soft">repaired 2, broke 0</text>
</svg>
</figure>

### Step 4: the job that clears up

A filter at query time needs the status of every page at every question. The usual home for the work is a nightly job. It removes what is dead and sends a list of pages to review to the teams that own them. It must also survive bad data: an import that fills `expires` with nonsense would empty your search. So it has a brake.

<py-cell id="s4-job" title="Step 4 · an expiry job with a brake" uses="handbook,bm25,freshness" needs="s1-status">
<script type="text/x-python" data-part="starter">
def plan_expiry(records, today=TODAY):
    """What the job would do. It changes nothing."""
    states = {doc_id: status(r, today) for doc_id, r in records.items()}
    return {"remove": [d for d, s in states.items() if s in ("replaced", "expired")],
            "ask the team": [d for d, s in states.items() if ____]}

def run_expiry(records, today=TODAY, limit=0.2):
    plan = plan_expiry(records, today)
    if ____:                                   # the plan removes more than this share of the pages
        raise RuntimeError(f"{len(plan['remove'])} of {len(records)} pages would go. Nothing was removed.")
    return {doc_id: r for doc_id, r in records.items() if ____}, plan        # what stays searchable

live, plan = run_expiry(RECORDS)
print(plan)
print(len(RECORDS), "->", len(live), "pages. The second night removes", len(run_expiry(live)[1]["remove"]))

bad_import = {doc_id: {**r, "expires": "1970-01-01"} for doc_id, r in RECORDS.items()}
try:
    run_expiry(bad_import)
except RuntimeError as error:
    print("stopped:", error)
</script>
<script type="text/x-python" data-part="solution">
def plan_expiry(records, today=TODAY):
    """What the job would do. It changes nothing."""
    states = {doc_id: status(r, today) for doc_id, r in records.items()}
    return {"remove": [d for d, s in states.items() if s in ("replaced", "expired")],
            "ask the team": [d for d, s in states.items() if s == "review due"]}

def run_expiry(records, today=TODAY, limit=0.2):
    plan = plan_expiry(records, today)
    if len(plan["remove"]) > limit * len(records):             # the plan removes more than this share of the pages
        raise RuntimeError(f"{len(plan['remove'])} of {len(records)} pages would go. Nothing was removed.")
    return {doc_id: r for doc_id, r in records.items() if doc_id not in plan["remove"]}, plan        # what stays searchable

live, plan = run_expiry(RECORDS)
print(plan)
print(len(RECORDS), "->", len(live), "pages. The second night removes", len(run_expiry(live)[1]["remove"]))

bad_import = {doc_id: {**r, "expires": "1970-01-01"} for doc_id, r in RECORDS.items()}
try:
    run_expiry(bad_import)
except RuntimeError as error:
    print("stopped:", error)
</script>
<script type="text/x-python" data-part="check">
_p = plan_expiry(RECORDS)
assert _p["ask the team"] == ["battery-swap", "parcel-size", "courier-accounts"], f"Three pages are due for a review. Yours: {_p['ask the team']}. The state is called 'review due'."
_live, _ = run_expiry(RECORDS)
assert set(RECORDS) - set(_live) == {"refund-policy-2024", "on-call-2025", "courier-strike"}, f"Exactly the two replaced pages and the expired notice should go. Yours removed {sorted(set(RECORDS) - set(_live))}. A page that is due for a review stays."
assert len(RECORDS) == 26, "Do not change RECORDS itself. Return a new dictionary."
_bad = {d: {**r, "expires": "1970-01-01"} for d, r in RECORDS.items()}
try:
    _out = run_expiry(_bad)
except RuntimeError:
    _out = None
assert _out is None, "With a broken import every page looks expired, and your job removed them. Compare the number of pages to remove with limit * len(records), and raise when it is larger."
try:
    run_expiry(RECORDS, limit=0.1)
    _stopped = False
except RuntimeError:
    _stopped = True
assert _stopped, "3 of 26 pages is more than 10 percent, so limit=0.1 should stop the job. Use the argument `limit`, and compare a share with a share or a count with a count."
</script>
<div data-hint>The third state is <code>"review due"</code>. The brake compares two counts: <code>len(plan["remove"]) &gt; limit * len(records)</code>.</div>
<div data-hint>A page stays when <code>doc_id not in plan["remove"]</code>.</div>
</py-cell>

Three pages go, three teams get a question, and the second night has nothing to do: the job is [[idempotent]]. The broken import would have removed 24 pages as expired and 2 as replaced. The brake kept all 26.

The strike notice was not harmless. It told agents to extend *every* pickup code by 72 hours. The normal rule is once, by 24.

## Break it

<break-it id="b1">

**Experiment 1: make age count more.** If a half-life of 365 days repaired some questions, perhaps 90 days repairs more.

<predict-q id="b1-p" kind="choice">

Words alone put a right page first for 18 of 30 questions. With a half-life of 90 days it is:

- 24
- 18
- <span data-correct>14</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · shorter and shorter" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
button = "How long do I hold the service button on a BX-200?"
for half_life in (None, 1095, 365, 180, 90, 30):
    first = scoreboard(lambda q: ids(rank(q, half_life)))["all"][0]
    print(f"half-life {str(half_life):>4}:  {first:2} of 30 right first    BX-200 question -> {ids(rank(button, half_life))[0]}")
</script>
</py-cell>

<div slot="why">

**14**, and 8 with 30 days. With three years it is 21, better than no dates at all. The curve goes up a little and then falls off a cliff.

The BX-200 row shows how. With 365 days the first page is the one for the *BX-210*, which is newer. It says 25 seconds. The right answer for a BX-200 is 10. By words alone the BX-200 page led, with 4.94 points against 3.46. But it is 468 days old and keeps about 0.41 of them (2.03), while the BX-210 page is 125 days old and keeps about 0.79 (2.73). This is worse than finding nothing: an empty result gets noticed, and "25 seconds" reads like a right answer. With 180 days the first page is about deploying software, because it is the newest page that shares a word.

The cause is in the formula. Freshness knows nothing about the question. The shorter the half-life, the more every question gets the same answer: the newest pages. A handbook changes slowly, so a page of 468 days is normal. For a news site it would be ancient. News and chat go out of date fast, so theirs should be short. The half-life belongs to the kind of document, not to the search engine.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: somebody fixes a typo.** Today a colleague corrects a comma in the refund policy of 2024, the outdated one. The wiki sets its `updated` date to today. The half-life is 365 days.

<predict-q id="b2-p" kind="choice">

"How large a refund can a support agent approve?" Which page comes first now?

- The policy of 2026, 40 euros
- <span data-correct>The policy of 2024, 20 euros</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a comma" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
touched = {doc_id: dict(r) for doc_id, r in RECORDS.items()}
touched["refund-policy-2024"]["updated"] = TODAY           # one comma, by hand
moved = {doc_id: {**r, "updated": "2026-05-30"} for doc_id, r in RECORDS.items()}     # the wiki moved to a new server

question = "How large a refund can a support agent approve?"
alive = lambda record: status(record) not in ("replaced", "expired")
for name, records in (("as it was", RECORDS), ("typo fixed", touched), ("wiki moved", moved)):
    aged = rank(question, 365, records=records)[:2]
    print(f"{name:11} half-life: {[(d, round(p, 2)) for d, p in aged]}")
    print(f"{'':11} leave out: {ids(rank(question, keep=alive, records=records))[0]}")
</script>
</py-cell>

<div slot="why">

**The policy of 2024**, with 5.71 points against 4.80. The two pages tie on words, and the wrong one is now the freshest page in the handbook.

`updated` says when the text changed, not whether anybody read it. The third row is the same mistake at scale: the wiki was moved, every page got the same date, and the half-life does nothing at all. The two pages tie again, and which comes first is decided by the alphabet.

"Leave out" gave the right page three times, because "replaced by" is not derived from a clock.

</div>
</break-it>

## In real models

There is no model in this problem, and that is what lasts:

- **A search returns the best match, not the truth.** Neither words nor embeddings can see that a page was replaced. Somebody must record it.
- **Facts filter, guesses weigh.** Take out what is known to be dead. Use age only to order what is left, gently, and measure it.
- **Three dates, not one.** Changed, checked, and no longer valid. The first is easy to store. Users ask about the third.
- **Telling the model to prefer the newest page is weak.** In [RAG from scratch](#/l/9-rag/rag-from-scratch) the prompt held that rule and the dates, and a small model still used the old version in 2 of 30 replies. A larger model may do better. A page that is not in the prompt cannot be used at all.

<right-now checked="2026-12-26">

**Age in three search products**, from their documentation. <claim-tag kind="documented"></claim-tag>

| Product | What it offers | Worth knowing |
|---|---|---|
| Elasticsearch | Decay functions `gauss`, `linear` and `exp` in a function score query | You set `origin`, `scale`, `offset` and `decay`. For a date field the origin defaults to now. "If no decay is defined, documents at the distance `scale` will be scored 0.5", so `scale` is the half-life of this lesson |
| Azure AI Search, now also called Foundry IQ | A `freshness` function in a scoring profile, with a `boostingDuration` such as `P365D` | It is an upper limit: "an expiration period after which boosting stops for a particular document" |
| Qdrant | A formula with `exp_decay`, `gauss_decay` or `lin_decay` over a date | Its example **adds** freshness to the score instead of multiplying. See Go deeper |

Sources: [Elastic: function score query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-function-score-query) · [Microsoft: scoring profiles](https://learn.microsoft.com/en-us/azure/search/index-add-scoring-profiles) · [Qdrant: search relevance](https://qdrant.tech/documentation/concepts/search-relevance/)

</right-now>

All three work on a date that you supply. That a page was *replaced* is not something a date can say. You have to record it.

**What to do with this as an engineer**

1. Store `checked`, `replaced_by`, `expires` and an owner with every page, from the first import.
2. When a new version is published, set `replaced_by` on the old one in the same step. Finding pairs later is much harder.
3. Run the expiry job as a [[dry run|dry-run]] for a week. Read its plans. Then let it act, with a brake.
4. Show the date of the source next to every answer, so that the reader can doubt it.

## Go deeper

### A gentle weight

Multiplying by freshness can push a good page to almost nothing. A floor prevents that: weight = floor + (1 − floor) × freshness. With a floor of 0.5 a page can lose at most half its points, however old it is.

<py-cell id="d1-floor" title="Exercise · a floor under the freshness" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
def gentle(age, half_life, floor):
    return ____                                # between floor (very old) and 1 (today)

def rank_gently(question, half_life, floor=0.5):
    rows = [(doc_id, p * gentle(days_between(RECORDS[doc_id]["updated"], TODAY), half_life, floor))
            for doc_id, p in points(question).items() if status(RECORDS[doc_id]) != "replaced"]
    return sorted(rows, key=lambda row: (-row[1], row[0]))

for half_life in (1095, 365, 180, 90, 30):
    first = [scoreboard(lambda q: ids(rank_gently(q, half_life, floor)))["all"][0] for floor in (0, 0.5)]
    print(f"half-life {half_life:4}:  no floor {first[0]:2} of 30    floor 0.5 {first[1]:2} of 30")
</script>
<script type="text/x-python" data-part="solution">
def gentle(age, half_life, floor):
    return floor + (1 - floor) * freshness(age, half_life)     # between floor (very old) and 1 (today)

def rank_gently(question, half_life, floor=0.5):
    rows = [(doc_id, p * gentle(days_between(RECORDS[doc_id]["updated"], TODAY), half_life, floor))
            for doc_id, p in points(question).items() if status(RECORDS[doc_id]) != "replaced"]
    return sorted(rows, key=lambda row: (-row[1], row[0]))

for half_life in (1095, 365, 180, 90, 30):
    first = [scoreboard(lambda q: ids(rank_gently(q, half_life, floor)))["all"][0] for floor in (0, 0.5)]
    print(f"half-life {half_life:4}:  no floor {first[0]:2} of 30    floor 0.5 {first[1]:2} of 30")
</script>
<script type="text/x-python" data-part="check">
assert abs(gentle(0, 100, 0.5) - 1) < 1e-9, f"A page of today keeps all its points: weight 1. Yours is {gentle(0, 100, 0.5)}. If you wrote floor + freshness, today's page gets 1.5: scale the freshness by (1 - floor)."
assert abs(gentle(100, 100, 0.5) - 0.75) < 1e-9, f"After one half-life with a floor of 0.5: 0.5 + 0.5 x 0.5 = 0.75. Yours is {gentle(100, 100, 0.5)}. max(floor, freshness) is another idea: it treats every page past one half-life the same."
assert abs(gentle(100000, 100, 0.5) - 0.5) < 1e-6, f"A very old page ends at the floor. Yours is {gentle(100000, 100, 0.5)}."
assert abs(gentle(200, 100, 0) - 0.25) < 1e-9, "With a floor of 0 the weight is the plain freshness."
</script>
<div data-hint>Two parts: a fixed part <code>floor</code>, and the rest, <code>1 - floor</code>, which fades.</div>
<div data-hint><code>floor + (1 - floor) * freshness(age, half_life)</code></div>
</py-cell>

With the floor the count stays between 20 and 22 for every half-life. Without it, it falls from 21 to 8. That is the real gain: a setting that you can get wrong without disaster.

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="Weight against age. Without a floor the curve falls towards zero. With a floor of 0.5 it levels off at one half.">
  <path class="ink" d="M44 14 L44 134 L420 134"/>
  <text x="14" y="28" font-size="16">1</text>
  <text x="10" y="82" font-size="16">.5</text>
  <text x="380" y="158" font-size="16" class="soft">age</text>
  <path class="ink" d="M44 22 C90 84 160 124 410 131"/>
  <path class="ink hl" d="M44 22 C90 54 160 74 410 78"/>
  <text x="250" y="68" font-size="17">floor 0.5: 20 to 22</text>
  <text x="250" y="118" font-size="17">no floor: 21 to 8</text>
</svg>
</figure>

Do not read the 22 as proof that recency helps. Without replaced pages the search had 20. The two extra questions are "How long does a pickup code work?" and "The new version is broken, how do we go back to the previous one?" In both the right page won because it happened to be a little newer than its rival. Nothing was stale. On another 30 questions that luck could go the other way. Two questions of 30 are too few to choose a setting by.

### The shape of the curve

Elastic's page gives three curves with the same two handles. The age beyond `offset` is what counts, and at `offset + scale` every curve is at `decay`.

<py-cell id="d2-shapes" title="Three curves" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
import math

def exp(age, scale, offset=0, decay=0.5):
    return math.exp(math.log(decay) / scale * max(0, age - offset))

def gauss(age, scale, offset=0, decay=0.5):
    return math.exp(math.log(decay) / scale ** 2 * max(0, age - offset) ** 2)

def linear(age, scale, offset=0, decay=0.5):
    s = scale / (1 - decay)
    return max(0, (s - max(0, age - offset)) / s)

print("age     exp  gauss linear")
for age in (0, 30, 90, 180, 270, 360, 720):
    print(f"{age:3}   {exp(age, 180):.2f}   {gauss(age, 180):.2f}   {linear(age, 180):.2f}")
</script>
</py-cell>

`exp` is the half-life of this lesson. It drops fastest at the start and never reaches zero. `gauss` is kind to young pages: at 30 days it still gives 0.98. `linear` reaches exactly 0, here after 360 days. Multiplied, a page with 0 can never be the best match for anything, so `linear` hides pages without saying so.

An `offset` says: within this time, everything is equally fresh. A policy of last week is not more right than one of last month.

### Multiply or add?

Qdrant's example adds: `score = score + exp_decay(…)`. A sum is a different promise. The freshness is worth up to 1 point, *whatever the match*.

- With **cosines**, good and bad matches may lie at 0.6 and 0.4. Adding up to 1.0 for freshness drowns that difference, unless you scale the boost down.
- With **BM25**, whose points have no upper limit, the same 1.0 may hardly matter for a long question and decide a short one.
- **Multiplying** keeps the proportion, but only for positive scores. A cosine can be negative, and a negative number times 0.1 goes *up*.
- With **[reciprocal rank fusion](#/l/9-rag/hybrid-search)** the final scores are tiny and close together. Any boost on them is a big one.

Whichever you use, print score, freshness and result side by side, as the box above does. Then you can see which of the two decides.

### Questions about the past

"What could an agent refund in January 2026?" Now the replaced page is the right one. A search that deleted it cannot answer. If your users ask such questions (law, finance, support cases about old orders), keep every version with the time in which it held, and choose by date.

`updated` is the day a version began. It ended when the next one began.

<py-cell id="d3-asof" title="Exercise · the version of that day" uses="handbook,bm25,freshness">
<script type="text/x-python" data-part="starter">
def version_on(versions, day):
    """versions: records of one page, in any order. The id of the one that was in force on this day, or None."""
    begun = [v for v in versions if ____]      # versions that had already begun on this day
    if not begun:
        return None
    return ____(begun, key=lambda v: v["updated"])["id"]

policy = [RECORDS["refund-policy"], RECORDS["refund-policy-2024"]]
for day in ("2024-01-01", "2026-01-15", "2026-03-01", "2026-03-02", TODAY):
    print(day, version_on(policy, day))
</script>
<script type="text/x-python" data-part="solution">
def version_on(versions, day):
    """versions: records of one page, in any order. The id of the one that was in force on this day, or None."""
    begun = [v for v in versions if v["updated"] <= day]       # versions that had already begun on this day
    if not begun:
        return None
    return max(begun, key=lambda v: v["updated"])["id"]

policy = [RECORDS["refund-policy"], RECORDS["refund-policy-2024"]]
for day in ("2024-01-01", "2026-01-15", "2026-03-01", "2026-03-02", TODAY):
    print(day, version_on(policy, day))
</script>
<script type="text/x-python" data-part="check">
_p = [RECORDS["refund-policy"], RECORDS["refund-policy-2024"]]
assert version_on(_p, "2024-01-01") is None, "On 1 January 2024 no version had begun, so the answer is None. Keep only versions whose `updated` is not after the day."
assert version_on(_p, "2026-01-15") == "refund-policy-2024", f"In January 2026 the old policy was in force. Yours says {version_on(_p, '2026-01-15')}."
assert version_on(_p, "2026-03-02") == "refund-policy", "The new version holds from its first day on: use <=, not <."
assert version_on(_p, TODAY) == "refund-policy", f"Today both have begun, and the latest of them holds: max, not min. Yours says {version_on(_p, TODAY)}."
assert version_on(_p[::-1], TODAY) == "refund-policy", "The result should not depend on the order of the list."
</script>
<div data-hint>A version had begun when <code>v["updated"] &lt;= day</code>.</div>
<div data-hint>Of those that had begun, the latest one holds: <code>max(begun, key=…)</code>.</div>
</py-cell>

Two warnings. This uses `updated` as the start, and Experiment 2 showed how fragile that is: a real system stores `valid_from` as its own field. And something must read "January 2026" out of the question. If that step fails, answer for today and say so.

### Where stale text hides after you fixed the page

The index is one copy among several. When a page is corrected, follow the text:

- **The index.** How long until the change is searchable? Notion's engineers write that the pipeline of their launch in 2023 had a path for single edits, "keeping live workspaces up-to-date with sub-minute latency". <claim-tag kind="documented"></claim-tag> A nightly job means up to a day. Building that path is the next lesson, [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync).
- **The answer cache.** It holds yesterday's answer made from yesterday's page. Store the ids and versions of the sources with each answer, and drop the answer when one of them changes. The key alone, as in [Prompt and semantic caching](#/l/12-production/prompt-and-semantic-caching), does not know about pages.
- **The conversation.** An answer from this morning is still in the message list this afternoon. No fix in the index reaches it, so search again instead of answering from the earlier reply.
- **Other pages.** A guide for new staff may say "refunds up to 20 euros" in a side sentence. No date and no `replaced_by` will catch that. Search for the old value when a policy changes.

### Who does the reviews?

The job writes to a team, and then people must act. If nobody checked a page from now on, the list of 3 would grow to 14 by 2 January 2027, by our dates. Two things keep such a list alive. Ask about the pages that are *used*: sort by how often each was in a prompt last month. And make the answer cheap: "still right" is one click that sets `checked`.

What should an overdue page do in the meantime? This lesson keeps it in the search and shows its age. For dosage tables or legal texts you may decide the other way: no check, no answer. That is a decision for the owner of the content, and the code should make it visible, not take it quietly.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Old and new version both in the prompt | `replaced_by` was never set | List pages with equal titles or very close embeddings |
| Every question returns the same few new pages | Half-life too short, or freshness added to small scores | Print score and freshness side by side |
| A correct old page vanished | Decay without a floor, or a review state treated as expired | Run the labelled questions, look at what broke |
| The boost stopped working one day | A migration gave every page the same date | Count the distinct dates in `updated` |
| Pages expire a day early or late | Time zones, or `<` against `<=` | Test with `expires` equal to today |
| Search is almost empty in the morning | The expiry job trusted a broken import | A brake, and an alert when it fires |
| Results change although nothing was edited | "Now" moves, and so does every freshness | Pass `today` as an argument, fix it in tests |

### Measure it

Three numbers, each with a threshold and an owner:

1. **Share of prompts that held a replaced or expired page.** The target is 0, and the job should make it so.
2. **Share of prompts that held a page overdue for review.** This one is never 0. Watch its direction.
3. **Version questions in your test set.** Ours has 8, for example "On which day does the on-call week start?" Without them, the average hid the problem: 18 of 30 looks like a search that is bad at meaning, not one that quotes old policies. [Retrieval metrics](#/l/9-rag/retrieval-metrics) covers such slices.

None of the three says what share of *wrong answers* comes from stale pages, and this lesson has no figure for it. To find yours, take a sample of wrong answers and label each one by its cause.

### Interview questions

**A user got last year's policy from your assistant. What do you do first, and what last?**
First take the old version out of the index and drop cached answers that used it. Then ask why it was still there: no `replaced_by`, a failed job, a copy in another page. Last, add the question to the test set, so that the next version change is tested.

**Why not simply rank newer documents higher?**
Because old is not wrong. On our 30 questions a half-life of 90 days took the right pages from 18 to 14. Age can break ties and suits news. For versions you need a recorded fact.

**How would you choose a half-life?**
Per kind of document, from how fast it goes out of date, with a floor so that a bad choice is survivable. Then check on labelled questions that include old and correct pages. With few questions, prefer the setting that breaks nothing over the one that scores one more.

**Your job deletes expired pages. What can go wrong?**
Bad dates in, empty search out. So: a plan before the action, a limit on the share it may remove, a way to restore, an alert. And running it twice must do no harm.

**When must you keep replaced versions?**
When people ask about the past, or when you must show which text an answer was based on. Then store the time in which each version held and filter by date, with today as the default.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three kinds of date a page needs, and say which one means that the page is wrong.

<div slot="answer">

When the text was last **changed**, when somebody last **checked** it, and when it **stopped being true** (replaced by a newer version, or expired). Only the last means wrong. A page can be old and right.

</div>
</recall-q>
<recall-q id="r2" answer="0.25">

The half-life is one year and a page is two years old. What is its freshness? And what happens to a search if you make the half-life very short?

<div slot="answer">

0.25: half of a half. With a very short half-life every question gets the newest pages, whatever it asks. Here a half-life of 90 days gave 14 right first pages of 30, against 18 without any dates.

</div>
</recall-q>
<recall-q id="r3">

A colleague fixes a comma in an outdated policy. Why does a recency boost now make things worse, and which tool is not fooled?

<div slot="answer">

The fix sets `updated` to today, so the wrong page is the freshest of all. Leaving out pages by `replaced_by` is not fooled, because it is a recorded fact and not derived from a clock.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="elastic-function-score-decay,azure-search-freshness-profile,qdrant-time-based-boosting,notion-two-years-vector-search"></res-list>
