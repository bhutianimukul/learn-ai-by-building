---
id: 9-rag/rag-or-not
title: RAG today 4: which one, when
build: A comparison of four ways to answer the same 30 questions: right, refused and wrong answers, which half failed, dollars per 1,000 questions, and the point where the winner changes.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "eval-basics"]
widget: rag-or-not
sources:
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - Anthropic, Introducing Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
  - Li et al. 2024, Retrieval Augmented Generation or Long-Context LLMs? | https://arxiv.org/abs/2407.16833 | 2024-07-23
  - Liu et al. 2023, Lost in the Middle | https://arxiv.org/abs/2307.03172 | 2023-07-06
---

You now have four ways to get a company's documents in front of a model: [search once](#/l/9-rag/rag-from-scratch), [send everything](#/l/9-rag/long-context-and-caching), [let the model search](#/l/9-rag/agentic-search), or [give it grep](#/l/9-rag/file-search-with-grep). People argue about which is best. In this lesson you stop arguing and count. The same 30 questions went through all four, to the same model. You score the answers, find out which half failed, work out the bill, and see that the winner depends on one number that no benchmark can give you.

### What runs on this page

- **The answers are recordings**: 120 answers to 30 questions, one try each, made on 26 December 2026. The model is SmolLM2-1.7B-Instruct, a small open model with 4-bit weights. Every query and pattern was written by that model too.
- **The documents** are the 25 short pages of the invented company Brindle Lockers. Together they are 2,203 [[tokens|token]] with the rules, so all of them fit in a prompt.
- **The prompts and the scoring were fixed before the first run** and not changed after it. The results include weak spots of our own prompts. Break it shows one.
- **Your code does the counting.** No model runs here. A stronger model could change the order of the four, so take the method with you, not the ranking.

## Predict

<predict-q id="p-gain" kind="choice">

RAG puts the 3 nearest pages in the prompt. A page with the answer is among them for 27 of the 30 questions, and the model answers 12 right. Now you send all 25 pages, so the right page is there 30 times. How many answers are right?

- Fewer than 12. The extra pages distract a small model
- About 15. The 3 missing pages are now there
- <span data-correct>18</span>
- 27 or more

<div slot="reveal">

**18.** Six more, and only three of them could have come from pages that the search had missed. In fact none did. On all six questions RAG had the right page in its prompt too.

So the search was not what held RAG back here. With 3 pages the model said "Not in the documents" 12 times, 11 of them with the answer in front of it. With 25 pages it said so once. We do not know why. But there is a second side to that, and you will count it in step 1.

</div>
</predict-q>

## Play

Here are the recorded answers. Three things to try:

1. Read the four replies to **How large a refund can a support agent approve?** The limit was raised from 20 to 40 euros. All four had both the old and the new policy in view. Which used the new one?
2. Choose **What does error E41 mean?** and look at what the model searched for first under "Agentic search". That text comes from an example in its prompt, about a library book.
3. Move **A wrong answer costs** from 0 to 3. When does the leader change?

<four-ways id="four"></four-ways>

The player follows the question you chose through the four ways, one at a time.

<flow-player flow="four-ways-flow" input-from="#four" title="One question, four ways to the documents"></flow-player>

## The idea

The four differ in **who picks the pages**. The model, the rules and the wording of the last prompt are the same.

| Way | Who picks the pages | Calls to the model | Pages in the prompt |
|---|---|---|---|
| **RAG** | [Embeddings](#/l/9-rag/semantic-search) of the user's words | 1 | 3 |
| **Long context** | Nobody. All of them are sent | 1 | 25 |
| **Agentic search** | The same embeddings, of words the model writes | 2 or 3 | 3 per search, at most 2 searches |
| **grep** | Exact matching, of a pattern the model writes | 2 or 3 | Up to 3 files per search, at most 2 searches |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 268" role="img" aria-label="Two halves in a row. First: is the right page in the prompt? Then: does the model use it? A right answer needs both. RAG had 27 of 30 pages and 12 right answers. All pages had 30 of 30 and 18.">
  <text x="14" y="32" font-size="20">is the page there?</text>
  <path class="ink" d="M60 42 L60 68 M52 59 L60 70 L68 59"/>
  <text x="14" y="98" font-size="20">is it used?</text>
  <path class="ink" d="M60 108 L60 134 M52 125 L60 136 L68 125"/>
  <text x="14" y="164" font-size="20">a right answer</text>
  <path class="ink hl" d="M12 173 Q80 180 146 172"/>
  <text x="14" y="212" font-size="18">3 pages: 27, then 12</text>
  <text x="14" y="238" font-size="18">all pages: 30, then 18</text>
  <text x="14" y="260" font-size="15" class="soft">out of 30 questions</text>
</svg>
</figure>

<catch-up id="eval-basics">

In this lesson: 30 questions, a pattern for each that a right answer must contain, and three outcomes instead of two.

</catch-up>

An answer can fail in two different ways, and one number hides it. The model can **refuse**: "Not in the documents". The user then asks a person. Or it can be **wrong**: it answers, and the fact is not there. We count every reply that is neither right nor a refusal as wrong. That includes useless ones, such as a reply that repeats the question.

<predict-q id="p-wrong" kind="choice">

RAG gave 12 right answers, 12 refusals and 6 wrong ones. Long context gave 18 right answers and refused once. How many were wrong?

- 1
- 6
- <span data-correct>11</span>

<div slot="reveal">

**11.** 30 − 18 − 1. It has the most right answers *and* nearly twice as many wrong ones as RAG. It answered almost everything. If you only report "18 against 12", you hide the reason why somebody may still prefer the 12.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 450 150" role="img" aria-label="RAG: 12 right, 12 refused, 6 wrong. Long context: 18 right, 1 refused, 11 wrong. The refusals became six right answers and five wrong ones.">
  <text x="12" y="34" font-size="20">3 pages:   12 right   12 refused   6 wrong</text>
  <text x="12" y="68" font-size="20">25 pages: 18 right   1 refused   11 wrong</text>
  <path class="ink hl" d="M96 78 Q230 85 372 77"/>
  <text x="12" y="112" font-size="18">11 refusals fewer = 6 more right + 5 more wrong</text>
  <text x="12" y="138" font-size="16" class="soft">is that a good trade? it depends on what a wrong answer costs</text>
</svg>
</figure>

Three measures follow. **Quality** is that split in three. **Cost** is the tokens of *all* calls of a question, at a price. **Speed** is the time of all its calls. You compute the first two now, and use them to decide.

## Code along

Four steps. Replace each gap `____` and press **Run**.

Already loaded: `RUNS[question id][way]`, one recorded answer, where the way is `"rag"`, `"long"`, `"agent"` or `"grep"`. Its `mark` is `"right"`, `"not found"`, `"old"` (the fact of an outdated page) or `"other"`. `QUESTIONS` holds the 30 questions with their `answers`, the ids of the pages that answer them.

### Step 1: three outcomes, not two

<py-cell id="s1-tally" title="Step 1 · right, refused, wrong" uses="handbook,rag,rag_or_not_runs">
<script type="text/x-python" data-part="starter">
def outcome(word):
    if word == "right":
        return "right"
    if ____:                       # the model said that it does not know
        return "refused"
    return "wrong"                 # an outdated fact, or anything else

def tally(way):
    counts = {"right": 0, "refused": 0, "wrong": 0}
    for q in RUNS:
        counts[____] += 1          # the outcome of this question, answered this way
    return counts

for way in WAYS:
    print(f"{way:6}", tally(way))
</script>
<script type="text/x-python" data-part="solution">
def outcome(word):
    if word == "right":
        return "right"
    if word == "not found":        # the model said that it does not know
        return "refused"
    return "wrong"                 # an outdated fact, or anything else

def tally(way):
    counts = {"right": 0, "refused": 0, "wrong": 0}
    for q in RUNS:
        counts[outcome(RUNS[q][way]["mark"])] += 1
    return counts

for way in WAYS:
    print(f"{way:6}", tally(way))
</script>
<script type="text/x-python" data-part="check">
assert outcome("not found") == "refused", "A reply marked \"not found\" said that it does not know. That is a refusal: compare word with \"not found\"."
assert outcome("old") == "wrong", "An outdated fact is a wrong answer. The user cannot see that it is old, so it must not count as refused."
assert outcome("other") == "wrong", "\"other\" is an answer without the fact. It counts as wrong."
_t = tally("rag")
assert sum(_t.values()) == 30, f"The three counts of a way must add up to 30 questions. Yours add up to {sum(_t.values())}."
assert _t == {"right": 12, "refused": 12, "wrong": 6}, f"RAG has 12 right, 12 refused and 6 wrong. You have {_t}. Do you read RUNS[q][way], with the way that was asked for?"
assert tally("long") == {"right": 18, "refused": 1, "wrong": 11}, f"Long context has 18 right, 1 refused and 11 wrong. You have {tally('long')}. The way is an argument: use RUNS[q][way]."
</script>
<div data-hint>The four marks are listed above this step. Only one of them means "I do not know".</div>
<div data-hint>The key to add to is <code>outcome(RUNS[q][way]["mark"])</code>. A <code>KeyError: 'not found'</code> means you used the mark itself.</div>
</py-cell>

Agentic search and grep both end at 8 right, 1 refused, 21 wrong. Here that is fewer right than one search with the user's words. The next step shows where.

### Step 2: which half failed?

`reached(row, answers)` tells you whether a page that answers was in the last prompt. For long context it always was.

<py-cell id="s2-halves" title="Step 2 · there, and used" uses="handbook,rag,rag_or_not_runs">
<script type="text/x-python" data-part="starter">
def halves(way):
    there = used = 0
    for q in QUESTIONS:
        row = RUNS[q["id"]][way]
        if ____:                   # was a page that answers in the prompt?
            there += 1
            if ____:               # and did the model answer right?
                used += 1
    return there, used

for way in WAYS:
    there, used = halves(way)
    print(f"{way:6} page in the prompt: {there:2} of 30    then right: {used:2} of {there}")
</script>
<script type="text/x-python" data-part="solution">
def halves(way):
    there = used = 0
    for q in QUESTIONS:
        row = RUNS[q["id"]][way]
        if reached(row, q["answers"]):
            there += 1
            if row["mark"] == "right":
                used += 1
    return there, used

for way in WAYS:
    there, used = halves(way)
    print(f"{way:6} page in the prompt: {there:2} of 30    then right: {used:2} of {there}")
</script>
<script type="text/x-python" data-part="check">
_h = halves("rag")
assert _h[0] == 27, f"RAG had a right page in the prompt for 27 questions. You counted {_h[0]}. The first gap is reached(row, q[\"answers\"])."
assert _h == (27, 12), f"Of those 27, 12 were answered right. You counted {_h[1]}. The second gap compares row[\"mark\"] with \"right\"."
assert halves("grep") == (14, 7), f"For grep, count only right answers whose page was in the prompt: 7 of 14. You have {halves('grep')}."
assert halves("long") == (30, 18), f"For long context expect (30, 18). You have {halves('long')}."
</script>
<div data-hint>The function wants the row and the list of ids: <code>reached(row, q["answers"])</code>.</div>
<div data-hint>The second gap: <code>row["mark"] == "right"</code>.</div>
</py-cell>

| | Page in the prompt | Then right |
|---|---|---|
| RAG | 27 of 30 | 12 of 27 |
| Long context | 30 of 30 | 18 of 30 |
| Agentic search | 23 of 30 | 8 of 23 |
| grep | 14 of 30 | 7 of 14 |

**This model writes worse queries than the user does.** For "How do I restart a BX-210?" the user's words are already good. The model's rewording can only match that or lose. For "How many days of holiday do I get?" it searched for "check the handbook for specific details", and the right page was gone. Agentic search lost the page for 5 questions where RAG had it, and gained it for 1.

Now look at the second half on one question: "How large a refund can a support agent approve?" All four ways had the current page (40 euros) and the outdated one (20 euros) in the prompt. RAG and grep answered 20, although the rules say to use the page that was updated last. Long context answered 40. Agentic search gave no number at all. No search can repair that.

grep has a harder job. A pattern matches or it does not. grep also has one right answer *without* the page: the model said "10 seconds" for the BX-200, and no page in its prompt says that. A lucky guess is marked right too.

### Step 3: the bill

<catch-up id="token-pricing">

In this lesson, per million tokens: input $2, input read from the cache $0.10, output $10.

</catch-up>

Add up every call of a question. For long context, 2,203 tokens are the same in every request, so a [prompt cache](#/l/9-rag/long-context-and-caching) can hold them. `cached=True` means that they are always read from it.

<py-cell id="s3-dollars" title="Step 3 · dollars for 1,000 questions" uses="handbook,rag,rag_or_not_runs">
<script type="text/x-python" data-part="starter">
INPUT, FROM_CACHE, OUTPUT = 2.00, 0.10, 10.00        # dollars per million tokens

def dollars(way, cached=False):
    total = 0
    for q in RUNS:
        row = RUNS[q][way]
        held = LIBRARY_TOKENS if cached else 0       # tokens that the cache already has
        fresh = ____                                 # the rest of what the model reads
        total += fresh * INPUT + held * FROM_CACHE + ____      # and what it writes
    return total / 1_000_000 / len(RUNS) * 1000      # per 1,000 questions

for way in WAYS:
    print(f"{way:6} ${dollars(way):.2f}")
print(f"long, from a warm cache  ${dollars('long', cached=True):.2f}")
</script>
<script type="text/x-python" data-part="solution">
INPUT, FROM_CACHE, OUTPUT = 2.00, 0.10, 10.00        # dollars per million tokens

def dollars(way, cached=False):
    total = 0
    for q in RUNS:
        row = RUNS[q][way]
        held = LIBRARY_TOKENS if cached else 0       # tokens that the cache already has
        fresh = read_tokens(row) - held              # the rest of what the model reads
        total += fresh * INPUT + held * FROM_CACHE + written_tokens(row) * OUTPUT
    return total / 1_000_000 / len(RUNS) * 1000      # per 1,000 questions

for way in WAYS:
    print(f"{way:6} ${dollars(way):.2f}")
print(f"long, from a warm cache  ${dollars('long', cached=True):.2f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(dollars("rag") - 0.898) < 0.002, f"RAG should cost about $0.90 for 1,000 questions. You have ${dollars('rag'):.2f}. Read tokens cost INPUT and written_tokens(row) cost OUTPUT."
_c = dollars("long", cached=True)
assert _c < 4.8, f"With the cache, long context should fall from $4.90 to about $0.72. You have ${_c:.2f}. The held tokens are not fresh: subtract them from read_tokens(row), or you pay for them twice."
assert abs(_c - 0.719) < 0.002, f"Long context from a warm cache should be about $0.72. You have ${_c:.2f}."
assert abs(dollars("agent") - 1.375) < 0.002, f"Agentic search should cost about $1.38. You have ${dollars('agent'):.2f}. read_tokens(row) adds up all its calls."
</script>
<div data-hint><code>read_tokens(row)</code> and <code>written_tokens(row)</code> add up all calls of one question. The fresh part is what is read and not held.</div>
<div data-hint><code>fresh = read_tokens(row) - held</code>, and the last gap is <code>written_tokens(row) * OUTPUT</code>.</div>
</py-cell>

Without a cache, sending everything costs $4.90 for 1,000 questions, over five times RAG's $0.90. From a warm cache it costs $0.72, the cheapest of all. That is a best case: every time the cache has gone cold, the pages are written again, at $2.50 per million. Agentic search costs $1.38 and grep $1.09, because they made 62 and 61 calls for 30 questions.

These are Claude Sonnet 5.6 prices on another model's token counts: arithmetic, not a bill.

### Step 4: decide

Give a right answer 1 point, a refusal 0, and let a wrong answer cost `harm` points. For a wrong refund limit, what is `harm`? No recording can tell you. The people who own the product have to.

<py-cell id="s4-decide" title="Step 4 · where the winner changes" uses="handbook,rag,rag_or_not_runs" needs="s1-tally">
<script type="text/x-python" data-part="starter">
def points(way, harm):
    t = tally(way)
    return ____                            # right answers, minus the harm of the wrong ones

def tie(a, b):
    # The harm at which a and b have the same number of points.
    x, y = tally(a), tally(b)
    return (y["right"] - x["right"]) / ____

for harm in (0, 0.5, 1, 2, 3):
    print(f"harm {harm}: ", {way: points(way, harm) for way in WAYS})
print("RAG and long context tie at harm", tie("rag", "long"))
</script>
<script type="text/x-python" data-part="solution">
def points(way, harm):
    t = tally(way)
    return t["right"] - harm * t["wrong"]

def tie(a, b):
    # The harm at which a and b have the same number of points.
    x, y = tally(a), tally(b)
    return (y["right"] - x["right"]) / (y["wrong"] - x["wrong"])

for harm in (0, 0.5, 1, 2, 3):
    print(f"harm {harm}: ", {way: points(way, harm) for way in WAYS})
print("RAG and long context tie at harm", tie("rag", "long"))
</script>
<script type="text/x-python" data-part="check">
assert points("rag", 0) == 12, f"With harm 0 only right answers count, so RAG has 12 points. You have {points('rag', 0)}."
assert points("rag", 1) == 6, f"With harm 1, RAG has 12 - 6 = 6 points. You have {points('rag', 1)}. Refusals neither win nor lose points."
assert points("long", 2) == -4, f"With harm 2, long context has 18 - 2 x 11 = -4 points. You have {points('long', 2)}."
_x = tie("rag", "long")
assert abs(_x - 1.2) < 1e-9, f"The tie is at 1.2: 6 more right answers against 5 more wrong ones. You have {_x}. Divide by how many MORE wrong answers b has: y[\"wrong\"] - x[\"wrong\"]."
assert abs(points("rag", _x) - points("long", _x)) < 1e-9, "At the tie both ways should have the same points."
</script>
<div data-hint>Points: <code>t["right"] - harm * t["wrong"]</code>.</div>
<div data-hint>Set the two lines equal: 12 − 6 × harm = 18 − 11 × harm. So 5 × harm = 6. Divide the extra right answers by the extra wrong ones.</div>
</py-cell>

Here, below 1.2, send everything; above it, use RAG. At 2, RAG has 0 points, and above that **every one of these systems is worse than no system at all**. That is the most useful line of the table: with this model, the answer for safety or money is "none of these yet". Agentic search and grep never lead, at any harm.

<figure class="hand-note">
<svg viewBox="0 0 450 172" role="img" aria-label="A line for the harm of a wrong answer. From 0 to 1.2 long context leads. From 1.2 to 2 RAG leads. Above 2 no system has more than zero points.">
  <path class="ink" d="M20 70 L430 70 M420 63 L432 70 L420 77"/>
  <path class="ink" d="M20 60 L20 80 M168 60 L168 80 M266 60 L266 80"/>
  <text x="14" y="102" font-size="18">0</text>
  <text x="154" y="102" font-size="18">1.2</text>
  <text x="260" y="102" font-size="18">2</text>
  <text x="34" y="46" font-size="19">all pages</text>
  <text x="194" y="46" font-size="19">RAG</text>
  <text x="294" y="46" font-size="19">none of them</text>
  <path class="ink hl" d="M290 54 Q350 60 408 53"/>
  <text x="14" y="138" font-size="18">harm: how many right answers one wrong one undoes</text>
  <text x="14" y="162" font-size="16" class="soft">these borders are for this model and these 30 questions</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: was it a fair test?** After each search our code adds a line for the model, such as `The best 3 pages are shown.` It is there to help. We saw what it did only in the recordings, and the rule was not to change a prompt afterwards.

<predict-q id="b1-p" kind="number" answer="9" tolerance="2">

How many of the 30 answers of agentic search repeat that line, or start like it?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · replies that copy our own words" uses="handbook,rag,rag_or_not_runs">
<script type="text/x-python" data-part="starter">
copied = [q for q in RUNS if RUNS[q]["agent"]["reply"].startswith("The best 3 pages")]
print(len(copied), "copied:", copied)
print(repr(RUNS["q23"]["agent"]["reply"]), "with", RUNS["q23"]["agent"]["docs"][0], "as its first page")

rest = [q for q in RUNS if q not in copied]
for way in ("agent", "rag"):
    print(f"{way:6} right on the other {len(rest)}:", sum(RUNS[q][way]["mark"] == "right" for q in rest))
</script>
</py-cell>

<div slot="why">

**9 of 30.** For the refund question it had the current policy on top, and answered `The best 3 pages are shown.` For grep, 4 replies repeat or reword our line about how many files match. So part of the poor result belongs to our prompt, not to the idea of agentic search.

Does that rescue it? Not here. On the other 21 questions agentic search has 8 right and RAG has 10. And that is a kind view, because we chose the 21 after reading the replies.

Every comparison of "RAG against agents" compares two *implementations*. When somebody shows you such a table, ask to see ten of the failed replies. If they look like this one, the table measures a prompt.

The fix for next time: tell the model such things in a place it is less likely to copy, or not at all. Then run all four again, on new questions.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: why grep missed.** grep had the right page for 14 of 30 questions. Two things can go wrong with a pattern: it matches nothing, or it matches so many files that the right one is cut off. We showed the first 3 in order of file name, because grep has no idea which match is best.

<predict-q id="b2-p" kind="number" answer="19" tolerance="1">

Suppose we had shown *every* file that matched the first pattern. For how many of the 30 questions would the right page be there?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · too little and too much" uses="handbook,rag,rag_or_not_runs">
<script type="text/x-python" data-part="starter">
import re

hits = {}
for q in QUESTIONS:
    pattern = RUNS[q["id"]]["grep"]["queries"][0]             # what the model wrote
    hits[q["id"]] = [i for i in sorted(TEXTS) if re.search(pattern, TEXTS[i], re.I)]

print("patterns that match nothing:     ", sum(not h for h in hits.values()))
print("patterns that match over 3 files:", sum(len(h) > 3 for h in hits.values()))
for k in (3, 5, 10, 25):
    there = sum(any(i in q["answers"] for i in hits[q["id"]][:k]) for q in QUESTIONS)
    print(f"first {k:2} shown: right page there for", there)
for q in ("q04", "q16", "q02"):
    print(q, RUNS[q]["grep"]["queries"][0], "->", len(hits[q]), "files")
</script>
</py-cell>

<div slot="why">

**19.** A higher limit wins back 5 pages; 7 patterns matched over 3 files. The other 11 stay lost: 8 patterns match nothing at all, and 3 match only wrong pages. For "How long does a pickup code work?" the model wrote `valid|expires|validity`. The page is called "Expired pickup codes" and says "works for 72 hours". Close, and grep does not do close.

The way out is to read "0 files match" and try another word. Our loop allowed a second search. It ran one in 1 of 30 cases with grep, and in 2 of 30 with agentic search. Two more replies of each began `Search`, not `SEARCH`, and our strict parser took them for answers. Counting the copied lines too: 11 of agentic search's 22 failures, 6 of grep's 22. No repair was tested. Even so, **a loop only helps a model that notices that it has nothing.** The search tool cannot do that for it.

</div>
</break-it>

## In real models

Starting advice, not all from our numbers:

- **Try the simple way first.** If the documents fit in the prompt, send them all, with a cache. It is the least code, and nothing can go missing. It is also the baseline that a search has to beat.
- **Search when the documents do not fit, change often, or differ per user.** Then RAG is one cheap call. Its misses can be [measured](#/l/9-rag/retrieval-metrics) without a model.
- **Let a model search when questions need it, and the model can.** Several parts, or one fact that leads to the next. Our 30 questions need one page each, so agentic search had nothing to win here. This test cannot say how it does on questions with several parts.
- **grep needs exact words.** That is why it fits code, where a name is spelled one way.
- **Count refusals and wrong answers apart.** Then ask what a wrong one costs.

<right-now checked="2026-12-26">

**What others report**, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **A study from 2024** (Li and others) tested both on public datasets with three large models of that year: "when resourced sufficiently, LC consistently outperforms RAG in terms of average performance. However, RAG's significantly lower cost remains a distinct advantage." LC is long context. Our small test points the same way on right answers.
- **A vendor's rule of thumb** (Anthropic, September 2024): below 200,000 tokens, "about 500 pages of material", you can include everything "with no need for RAG or similar methods". Our 25 pages are far below that.
- **A warning** (Liu and others, 2023): performance "significantly degrades when models must access relevant information in the middle of long contexts". Those were the models of 2023. Our prompt is too short to test it.

**Prices**, per million tokens: Claude Sonnet 5.6 costs $2 for input, $2.50 to write the cache for 5 minutes, $0.10 to read it, and $10 for output. Its cache needs a prompt of at least 512 tokens. For Claude Haiku 4.5 the minimum is 4,096, so our 2,203 tokens would not be cached there, and you would get no error.

Sources: [Li et al.](https://arxiv.org/abs/2407.16833) · [Anthropic: contextual retrieval](https://www.anthropic.com/engineering/contextual-retrieval) · [Liu et al.](https://arxiv.org/abs/2307.03172) · [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)

</right-now>

### A first choice, before you measure

| Your situation | Start with | Because |
|---|---|---|
| Fits in the prompt, steady traffic | Everything, cached | Nothing to miss, and reads are cheap |
| Fits, but a question an hour | RAG, or everything and accept the price | The cache is cold each time |
| Too large, one fact per question | RAG with [hybrid search](#/l/9-rag/hybrid-search) | One call, and a search you can test |
| Questions with parts or hops | Agentic search on top of the same index | The second query needs the first result |
| Code, logs, ids | grep, driven by a strong model | Names are exact, and no index goes stale |
| Users may read different pages | A search with [access control](#/l/9-rag/access-control) | "Everything" is different for each user |

This table is a starting point from the mechanisms, not a result of the 30 questions. Your own 30 decide.

## Go deeper

### How sure can 30 questions be?

Long context has 18 right and RAG 12. Could that be luck? Both answered the same questions, so look only at those where they differ. Long context was right alone on 6. RAG was right alone on 0. If the two were equally good, each of those 6 would be a coin toss. The [[sign test|sign-test]] asks how often fair coins fall at least this unevenly, in either direction.

<py-cell id="d1-sign" title="Exercise · is it more than luck?" uses="handbook,rag,rag_or_not_runs">
<script type="text/x-python" data-part="starter">
from math import comb

def pairs(way, other="rag"):
    gained = lost = 0
    for q in RUNS:
        a = RUNS[q][way]["mark"] == "right"
        b = RUNS[q][other]["mark"] == "right"
        gained += ____                      # only `way` is right
        lost += b and not a
    return gained, lost

def sign_test(gained, lost):
    n = gained + lost
    top = sum(comb(n, k) for k in range(max(gained, lost), n + 1))     # outcomes at least this uneven
    return min(1, ____)                     # both directions, out of all 2 ** n outcomes

for way in ("long", "agent", "grep"):
    print(f"{way:6} gained {pairs(way)[0]}, lost {pairs(way)[1]}, p = {sign_test(*pairs(way)):.3f}")
</script>
<script type="text/x-python" data-part="solution">
from math import comb

def pairs(way, other="rag"):
    gained = lost = 0
    for q in RUNS:
        a = RUNS[q][way]["mark"] == "right"
        b = RUNS[q][other]["mark"] == "right"
        gained += a and not b
        lost += b and not a
    return gained, lost

def sign_test(gained, lost):
    n = gained + lost
    top = sum(comb(n, k) for k in range(max(gained, lost), n + 1))     # outcomes at least this uneven
    return min(1, 2 * top / 2 ** n)

for way in ("long", "agent", "grep"):
    print(f"{way:6} gained {pairs(way)[0]}, lost {pairs(way)[1]}, p = {sign_test(*pairs(way)):.3f}")
</script>
<script type="text/x-python" data-part="check">
assert pairs("long") == (6, 0), f"Long context is right alone on 6 questions, and RAG alone on 0. You have {pairs('long')}. The gap is: a and not b."
assert pairs("grep") == (2, 6), f"grep is right alone on 2, and RAG alone on 6. You have {pairs('grep')}."
_p = sign_test(6, 0)
assert abs(_p - 0.03125) < 1e-9, f"Six out of six: 1 outcome of 64 in each direction, so p = 2 / 64 = 0.031. You have {_p:.4f}. Count both directions: 2 * top / 2 ** n."
assert abs(sign_test(2, 6) - 0.2890625) < 1e-9, f"For 2 against 6 expect 0.289. You have {sign_test(2, 6):.3f}."
assert sign_test(3, 3) == 1, "An even split is no evidence at all: p should be 1."
</script>
<div data-hint>Gained means: this way is right and the other is not.</div>
<div data-hint>There are <code>2 ** n</code> equally likely outcomes, and the uneven ones count in both directions: <code>2 * top / 2 ** n</code>.</div>
</py-cell>

The usual bar is p below 0.05. For long context p is 0.031. For agentic search it is 0.219 and for grep 0.289. So:

- **Long context gives more right answers than RAG here**, and luck is a poor explanation. But we ran three tests. A strict correction multiplies p by 3, giving 0.094: above the bar, so open again. It is a good reason to test more questions, not a law.
- **Agentic search and grep show no clear difference from RAG in right answers.** 8 against 12 *looks* like a loss. With this few disagreements it could be chance.
- The questions are ours, about one invented company. No test on them can say how the four do on yours.

### Try the cheap way first

RAG refused 12 times. What if those 12, and only those, then get the whole handbook? The 2024 study proposes this and calls it Self-Route: the model itself says when the pages it got are not enough. We had not planned this test. It came up after the results, so treat it as an idea to check on new questions.

<py-cell id="d2-route" title="Exercise · RAG first, everything if it refuses" uses="handbook,rag,rag_or_not_runs" needs="s1-tally">
<script type="text/x-python" data-part="starter">
def route(q):
    """The rows of every way that was used for this question, in order. The last one is the answer."""
    first = RUNS[q]["rag"]
    if ____:                                   # RAG said that it does not know
        return [first, RUNS[q]["long"]]
    return [first]

counts, read = {"right": 0, "refused": 0, "wrong": 0}, 0
for q in RUNS:
    rows = route(q)
    counts[outcome(rows[-1]["mark"])] += 1
    read += ____                               # the tokens of all the rows, not only the last

print("RAG first:", counts, " tokens read:", read)
print("RAG:      ", tally("rag"), " tokens read:", sum(read_tokens(RUNS[q]["rag"]) for q in RUNS))
print("all pages:", tally("long"), " tokens read:", sum(read_tokens(RUNS[q]["long"]) for q in RUNS))
</script>
<script type="text/x-python" data-part="solution">
def route(q):
    """The rows of every way that was used for this question, in order. The last one is the answer."""
    first = RUNS[q]["rag"]
    if outcome(first["mark"]) == "refused":
        return [first, RUNS[q]["long"]]
    return [first]

counts, read = {"right": 0, "refused": 0, "wrong": 0}, 0
for q in RUNS:
    rows = route(q)
    counts[outcome(rows[-1]["mark"])] += 1
    read += sum(read_tokens(row) for row in rows)

print("RAG first:", counts, " tokens read:", read)
print("RAG:      ", tally("rag"), " tokens read:", sum(read_tokens(RUNS[q]["rag"]) for q in RUNS))
print("all pages:", tally("long"), " tokens read:", sum(read_tokens(RUNS[q]["long"]) for q in RUNS))
</script>
<script type="text/x-python" data-part="check">
assert len(route("q09")) == 2, "RAG refused q09, so it should go on to the whole handbook. Test the outcome of the first row: outcome(first[\"mark\"]) == \"refused\"."
assert len(route("q23")) == 1, "RAG answered q23, with an outdated number. The router cannot know that it is wrong, because in production there is no mark. Only a refusal goes on."
assert counts == {"right": 16, "refused": 1, "wrong": 13}, f"Expected 16 right, 1 refused, 13 wrong. You have {counts}."
assert read == 36871, f"A question that goes on is paid for twice: the RAG call and the long one. Expected 36,871 tokens, you have {read:,}."
</script>
<div data-hint>In production you do not know whether an answer is right. You only see that the model refused.</div>
<div data-hint><code>sum(read_tokens(row) for row in rows)</code> pays for both calls.</div>
</py-cell>

It reads 36,871 tokens, a little over half of the 66,686 for sending everything, and gets 16 right instead of 18. But look at the wrong answers: 13, more than either way alone. It keeps RAG's 6 wrong answers, because they look like answers, and adds 7 from the second try. A fallback on refusal repairs refusals and nothing else. At harm 1 it has 3 points, against 6 for RAG and 7 for everything.

With a warm cache the saving is gone as well: sending everything is then cheaper than one RAG call.

### Speed

These times were measured on slow machines without a graphics card. Only their proportions are of interest.

| | Typical question | Slowest | Tokens read per question |
|---|---|---|---|
| RAG | 8.6 s | 17 s | 340 |
| Agentic search | 12.3 s | 34 s | 529 |
| grep | 15.5 s | 33 s | 393 |
| Long context | 82.2 s | 147 s | 2,223 |

The typical question is the median. The three recording runs landed on three different machines, so each repeated the same 5 prompts, and we divided its times by the difference: 0.62 for the second run and 1.14 for the third. The raw median for long context was 50.7 seconds. The searches themselves are not in these times.

On these machines reading dominates, so long context is slowest by far. A hosted model on proper hardware and a warm cache both cut the reading time. We measured neither. What does carry over is the shape: calls in a loop run one after another, so their waits add up. [Estimating cost and latency](#/l/12-production/estimating-cost-and-latency) shows how to work out your own.

### Do not trust the marks blindly

The marks are patterns, fixed in advance. They err in both directions, and we left the errors in:

- **Too kind.** "How do I rotate a partner API key?" is marked right for RAG and for long context, because the reply contains "new key" or "console". But the RAG reply also invents a "Settings" section and says that the key is sent by email. The page says "never by email".
- **Too strict.** "The new version is broken, how do we go back to the previous one?" is marked wrong for agentic search. Its reply names the `rollback` command of `lockerctl`, but not in the words of the pattern.
- **Cut short.** 11 of the 30 long-context replies hit the limit of 80 tokens. RAG had 3. With more room some marks could change, in either direction.

A few such errors are enough to move a result of 18 against 12. For a decision about money, read all the replies on which two ways disagree. For right answers, long context and RAG differ on 6.

### Run it on your own documents

1. Write 30 real questions, with the page that answers each. Add some that no page answers: ours all have an answer, so this test says nothing about [rightly saying no](#/l/9-rag/saying-i-dont-know).
2. Fix the prompts, the limits, the marks and the comparison *before* the first run. Write them down.
3. Keep everything equal except what you test: model, rules, pages per search, wording.
4. Record for every call: input tokens, output tokens, time, pages, reply.
5. Look at the halves before the totals. A search that misses and a model that does not use the page need different repairs.
6. When you see something to fix, fix it, and test it on *other* questions.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The agent looks cheap | Only its last call was counted | Add up all calls. Ours made 62 for 30 questions |
| Long context looks expensive | The cache was forgotten, or never hit | Read the cached token count in the response |
| One way "wins" by 2 of 30 | Noise | Count the pairs that differ, then a sign test |
| Accuracy went up, so did complaints | Refusals became wrong answers | Count three outcomes |
| The agent never searches twice | The model does not see that it has nothing, or your parser misses its request | Count second searches, read the replies |

### Interview questions

**Your manager says: "Context windows are huge now, so RAG is dead." What do you answer?**
For documents that fit, they may be right: sending everything with a cache can be both better and cheaper, and it is the baseline to test. RAG stays when the documents do not fit, change all the time, or differ per user, and when traffic is too thin for a cache. I would measure both on 30 of our own questions, and count wrong answers apart from refusals.

**System A has 18 of 30 right, system B has 12. Which do you ship?**
I ask what the other 12 and 18 are. If A's are mostly wrong answers and B's mostly refusals, B can be the better one. In our data the two tie when a wrong answer undoes 1.2 right ones.

**Agentic search did worse than one search. Name three causes and how to tell them apart.**
The model writes bad queries: count how often the right page is in the prompt, against the user's own words as the query. It stops too early: count second searches. The prompt confuses it: read the failed replies.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="12, 12, 6 and 18, 1, 11">

RAG had 12 right answers of 30 and long context 18. What else must you know before you choose, and what was it here?

<div slot="answer">

How the rest splits into refusals and wrong answers. RAG refused 12 and got 6 wrong. Long context refused 1 and got 11 wrong. They tie when a wrong answer costs as much as 1.2 right ones earn.

</div>
</recall-q>
<recall-q id="r2">

RAG had the right page in the prompt for 27 of 30 questions and answered 12 right. Would a better search have helped much? What does this split tell you to repair?

<div slot="answer">

At most 3 more pages could be found. The larger loss, 15 questions, came after the search: the page was there and was not used. So look at the prompt and the model first.

</div>
</recall-q>
<recall-q id="r3">

"RAG first, then the whole handbook if RAG refuses." Which errors can this repair, and which can it not?

<div slot="answer">

Only refusals. A wrong answer looks like an answer, so nothing sends it on. Here the 6 wrong answers of RAG stayed and the second try added 7.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="rag-or-long-context-paper,anthropic-contextual-retrieval,lost-in-the-middle-paper,anthropic-pricing,anthropic-prompt-caching"></res-list>
