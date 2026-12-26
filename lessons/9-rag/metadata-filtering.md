---
id: 9-rag/metadata-filtering
title: Metadata filtering
build: Filter before, after and during a graph search, find the query where each one breaks, and write the small rule that picks between them.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["vectors", "python-comprehensions"]
widget: metadata-filtering
sources:
  - Qdrant, Filtering in Vector Search: When to Use What | https://qdrant.tech/documentation/search-design/vector-search-filtering/ | opened 2026-12-26
  - Qdrant, Indexing (filterable HNSW index, full_scan_threshold) | https://qdrant.tech/documentation/manage-data/indexing/ | opened 2026-12-26
  - Qdrant, Search (query planning, ACORN) | https://qdrant.tech/documentation/search/search/ | opened 2026-12-26
  - pgvector README, Filtering, and the 1.0 upgrade notes | https://github.com/pgvector/pgvector | opened 2026-12-26
  - pgvector 0.8.7 README, Iterative index scans | https://github.com/pgvector/pgvector/blob/v0.8.7/README.md | opened 2026-12-26
  - Weaviate, Filtering | https://docs.weaviate.io/weaviate/concepts/filtering | opened 2026-12-26
  - Patel et al., ACORN | https://arxiv.org/abs/2403.04871 | 2024-03-07
---

"Find notes like this one, **but only from Aldham**." Almost every real search has a condition like that: a city, a product, a date, a customer. In SQL you add a `WHERE` and forget about it. In a vector search the place where you put the condition decides whether you get five results, one, or five wrong ones, and nothing raises an error. Here you build the three places and break each.

### What runs on this page

- **600 invented notes** from technicians who repair parcel lockers. We made them with a small program.
- **A map instead of embeddings.** A real embedding has hundreds of numbers. Here each note has two, so you can see it. Notes about the same subject lie near each other. In Go deeper you repeat the test with 32 numbers.
- **No model.** Everything is computed in your browser. We count **comparisons**: how many notes the search measured against the question. In a real database that is a large part of the work, but not all of it.

## Predict

<predict-q id="p-two" kind="number" accept="1.8|2" answer="1.8" tolerance="0.3">

55 of the 600 notes are from Aldham. You fetch the 20 notes nearest to a question, and then drop every note that is not from Aldham. About how many are left, on average?

<div slot="reveal">

**About 1.8.** 20 × 55 / 600. You wanted five. And this is the friendly case, where Aldham's notes are spread evenly. Sometimes there will be none at all.

</div>
</predict-q>

## Play

The cross is the question. Bright dots pass the filter. The green shade marks every note that was compared.

1. Start: "The lock is frozen", only Aldham, **Filter afterwards**. How many came back?
2. Press the other two ways. All five are there now. What did each cost?
3. Set the filter to **Wexcombe** and use **Filter during the walk**. Look at the green shade.
4. Choose **Product is app** and **Filter afterwards**. Try "The lock is frozen", then "I cannot sign in". The filter is the same. Why is the result so different?

<filter-map id="fm"></filter-map>

The player takes your question and your filter through all three ways.

<flow-player flow="three-ways-to-filter" input-from="#fm" title="One question, three places for the filter"></flow-player>

## The idea

City and product are **metadata**: fields stored next to the vector. They say what is *allowed*. The vector says what is *similar*. The share of notes that pass a filter is its [[selectivity]]: 55 of 600 is 9%.

If you compare the question with every note, the filter is one `if`. That is what you built in [semantic search](#/l/9-rag/semantic-search). With millions of notes you want to compare with a few hundred only. This is [[approximate search|approximate-search]], and the most common tool for it is a graph:

- Every note has **links** to a few notes near it.
- The search stands on one note, looks at its neighbours, and steps to the nearest one it has not visited. Like finding a house by asking at every corner "who lives closer to it?"
- It keeps a list of the best notes so far. The length of that list is called `ef`. When the list is full and nothing closer is left to visit, it stops.

Real databases stack several such graphs, a design called [[HNSW|hnsw]]. [HNSW 1](#/l/9-rag/hnsw-1-the-graph) builds the graph. Here you only need to know that the walk follows links and stops early.

So where does the filter go?

<figure class="hand-note">
<svg viewBox="0 0 470 176" role="img" aria-label="Three places for a filter. Before: take the matches and compare with all of them. After: walk, then throw away. During: walk over everything, but only matches get a place on the list.">
  <text x="12" y="36" font-size="21">before</text>
  <text x="104" y="36" font-size="18">take the matches, compare with all</text>
  <text x="12" y="82" font-size="21">after</text>
  <text x="104" y="82" font-size="18">walk, then throw away</text>
  <path class="ink no" d="M196 77 L284 71"/>
  <text x="12" y="128" font-size="21">during</text>
  <text x="104" y="128" font-size="18">walk over all, list only matches</text>
  <path class="ink hl" d="M102 137 Q220 144 366 136"/>
  <text x="104" y="162" font-size="16" class="soft">each one has a filter that breaks it</text>
</svg>
</figure>

<predict-q id="p-million" kind="choice">

A table has 1,000,000 notes. A filter lets half of them pass. You filter first and compare with every match. What is the problem?

- Some right notes are missing
- <span data-correct>It is correct, but it makes 500,000 comparisons</span>
- It returns fewer than five

<div slot="reveal">

**500,000 comparisons for one question.** [[Pre-filtering|pre-filter]] with an exact comparison never misses. It breaks on price, when the filter is broad.

</div>
</predict-q>

## Code along

Already loaded: `nearest(place, notes, k)` compares a place with each of these notes and returns the k nearest. `where(city="Aldham")` makes a filter, a function that says yes or no for a note's number. `walk(place, ef)` is the graph search. It returns its list and the number of comparisons.

`show_filters` asks 40 test questions with each of four filters. It prints averages: how many of 5 came back, how many are really among the 5 nearest that match, and how many notes were compared.

### Step 1: filter first

<py-cell id="s1-pre" title="Step 1 · filter, then compare" uses="field_notes">
<script type="text/x-python" data-part="setup">
del pre_filter, post_filter, filtered_walk          # yours to write
</script>
<script type="text/x-python" data-part="starter">
def pre_filter(place, keep, k):
    matching = [n for n in range(len(NOTES)) if ____]
    return nearest(place, matching, k), ____        # the results, and how many notes were compared

found, compared = pre_filter(PLACES[2], where(city="Aldham"), 5)
print(QUESTIONS[2], "->", [(n, NOTES[n]["topic"], NOTES[n]["city"]) for n in found[:3]], "...\n")
show_filters(pre_filter)
</script>
<script type="text/x-python" data-part="solution">
def pre_filter(place, keep, k):
    matching = [n for n in range(len(NOTES)) if keep(n)]
    return nearest(place, matching, k), len(matching)        # the results, and how many notes were compared

found, compared = pre_filter(PLACES[2], where(city="Aldham"), 5)
print(QUESTIONS[2], "->", [(n, NOTES[n]["topic"], NOTES[n]["city"]) for n in found[:3]], "...\n")
show_filters(pre_filter)
</script>
<script type="text/x-python" data-part="check">
_f, _c = pre_filter((0, 0), where(city="Wexcombe"), 5)
assert _c != 600, "600 is every note. nearest gets only the matching ones, so only those are compared: len(matching)."
assert _c != 5, "5 is what you return. To find them you compared with every matching note: len(matching)."
assert _c == 8, f"Wexcombe has 8 notes, so 8 comparisons. Yours: {_c}. Does the list hold only notes with keep(n)?"
assert all(NOTES[n]["city"] == "Wexcombe" for n in _f) and len(_f) == 5, "Every result must be from Wexcombe, and there should be 5."
</script>
<div data-hint><code>keep</code> is a function. Call it with the number of the note: <code>keep(n)</code>.</div>
<div data-hint>Each matching note is compared once: <code>len(matching)</code>.</div>
</py-cell>

Always 5 of 5 right. The price is the number of matches: 8 for Wexcombe, 318 for Northgate.

(Checking `keep` on all 600 notes is work too. A database avoids it with a normal index on the column, the same B-tree you use everywhere.)

### Step 2: filter afterwards

Now use the graph. `walk` finds the 20 nearest of all notes with about 97 comparisons. Then filter. This is [[post-filtering|post-filter]].

<py-cell id="s2-post" title="Step 2 · walk, then filter" uses="field_notes">
<script type="text/x-python" data-part="setup">
del pre_filter, post_filter, filtered_walk
</script>
<script type="text/x-python" data-part="starter">
def post_filter(place, keep, k, ef=20):
    found, compared = walk(place, ef)               # the ef nearest notes, whatever their city
    return ____, compared                           # at most k of them, and only matching ones

show_filters(post_filter)
</script>
<script type="text/x-python" data-part="solution">
def post_filter(place, keep, k, ef=20):
    found, compared = walk(place, ef)               # the ef nearest notes, whatever their city
    return [n for n in found if keep(n)][:k], compared                           # at most k of them, and only matching ones

show_filters(post_filter)
</script>
<script type="text/x-python" data-part="check">
_near, _ = walk(PLACES[0], 20)
_got, _ = post_filter(PLACES[0], where(city="Overby"), 5)
_want = [n for n in _near if NOTES[n]["city"] == "Overby"]
assert all(NOTES[n]["city"] == "Overby" for n in _got), "Some results are not from Overby. Keep only the notes for which keep(n) is true."
assert _got != [n for n in _near[:5] if NOTES[n]["city"] == "Overby"], "You cut the list to k before you filtered. Filter all ef notes first, then take k."
assert _got == _want[:5], f"Expected the first 5 matching notes of the list: {_want[:5]}. Yours: {_got}."
</script>
<div data-hint>A list comprehension with <code>if keep(n)</code>.</div>
<div data-hint>Filter first, cut afterwards: <code>[...][:k]</code>.</div>
</py-cell>

| Filter | Notes | Came back | Compared |
|---|---|---|---|
| Northgate | 318 | 5.00 | 97 |
| Overby | 219 | 4.90 | 97 |
| Aldham | 55 | **1.38** | 97 |
| Wexcombe | 8 | **0.17** | 97 |

The price never changes, because the walk does not know about the filter. What it returns falls apart. For Wexcombe, 34 of the 40 questions got nothing. The user reads "no results", and there were eight.

### Step 3: filter during the walk

Move the filter inside. The walk still steps over every note, because a note from Overby may be the only way to one from Aldham. But only a matching note gets a **place on the list**. So the list fills more slowly, and the walk goes on for longer.

<py-cell id="s3-walk" title="Step 3 · only matches get a place" uses="field_notes">
<script type="text/x-python" data-part="setup">
del pre_filter, post_filter, filtered_walk
</script>
<script type="text/x-python" data-part="starter">
def filtered_walk(place, keep, k, ef=20, enter=anything, links=LINKS, start=0):
    first = (distance(place, start), start)
    seen, todo = {start}, [first]                   # todo: notes to stand on next, nearest first
    best = [first] if ____ else []                  # the list, nearest first
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:   # the list is full, and nothing nearer is open
            break
        for n in links[here]:
            if n not in seen and enter(n):          # enter: used in experiment 2. Now it lets everything in
                seen.add(n)
                d = distance(place, n)
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))          # we may walk on from here, match or not
                    if ____:
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best][:k], len(seen)

show_filters(filtered_walk)
</script>
<script type="text/x-python" data-part="solution">
def filtered_walk(place, keep, k, ef=20, enter=anything, links=LINKS, start=0):
    first = (distance(place, start), start)
    seen, todo = {start}, [first]                   # todo: notes to stand on next, nearest first
    best = [first] if keep(start) else []                  # the list, nearest first
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:   # the list is full, and nothing nearer is open
            break
        for n in links[here]:
            if n not in seen and enter(n):          # enter: used in experiment 2. Now it lets everything in
                seen.add(n)
                d = distance(place, n)
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))          # we may walk on from here, match or not
                    if keep(n):
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best][:k], len(seen)

show_filters(filtered_walk)
</script>
<script type="text/x-python" data-part="check">
_all, _ = filtered_walk(PLACES[0], where(city="Wexcombe"), 600)
_bad = [n for n in _all if NOTES[n]["city"] != "Wexcombe"]
assert _bad != [0], "Note 0, where every walk starts, is from Overby and is on your Wexcombe list. The start has to pass the filter too: keep(start)."
assert not _bad, f"{len(_bad)} notes on the list do not match. Only put n on the list if keep(n)."
assert len(_all) == 8, f"The walk should find all 8 Wexcombe notes. Yours: {len(_all)}."
_r = measure(filtered_walk, where(city="Aldham"))
assert round(_r[2]) == 320, f"For Aldham about 320 comparisons are expected, yours: {_r[2]:.0f}. heappush must stay outside your if."
</script>
<div data-hint>Both blanks ask the same thing about a different note.</div>
<div data-hint><code>keep(start)</code>, and <code>keep(n)</code></div>
</py-cell>

Now every filter returns 5 of 5 right. Look at the last column: 117, 136, 320 and **600**. For Wexcombe the walk compared *every note in the collection*. The list has 20 places and only 8 notes can fill them. It never gets full, so nothing says stop.

A rarer filter makes `WHERE` in SQL faster. It makes this walk slower.

### Step 4: choose

Filtering first is cheap when few notes match. The walk is cheap when many do. So count the matches, then decide.

<py-cell id="s4-plan" title="Step 4 · a small query planner" uses="field_notes">
<script type="text/x-python" data-part="starter">
def planned(limit):
    def search(place, keep, k):
        matches = sum(keep(n) for n in range(len(NOTES)))
        if ____:
            return pre_filter(place, keep, k)
        return filtered_walk(place, keep, k)
    return search

for name, search in (("always filter first", pre_filter), ("always walk", filtered_walk), ("planned, limit 150", planned(150))):
    costs = [measure(search, keep)[2] for keep in FILTERS.values()]
    print(f"{name:20} {[round(c) for c in costs]}  average {sum(costs) / 4:.0f}")
</script>
<script type="text/x-python" data-part="solution">
def planned(limit):
    def search(place, keep, k):
        matches = sum(keep(n) for n in range(len(NOTES)))
        if matches <= limit:
            return pre_filter(place, keep, k)
        return filtered_walk(place, keep, k)
    return search

for name, search in (("always filter first", pre_filter), ("always walk", filtered_walk), ("planned, limit 150", planned(150))):
    costs = [measure(search, keep)[2] for keep in FILTERS.values()]
    print(f"{name:20} {[round(c) for c in costs]}  average {sum(costs) / 4:.0f}")
</script>
<script type="text/x-python" data-part="check">
_s = planned(150)
_w = _s(PLACES[0], where(city="Wexcombe"), 5)[1]
_n = _s(PLACES[0], where(city="Northgate"), 5)[1]
assert _w != 600, "Wexcombe has 8 matches and your planner walked: 600 comparisons. Few matches means filter first: matches <= limit."
assert _w == 8, f"With 8 matches the search should compare 8 notes. Yours: {_w}."
assert _n < 318, "Northgate has 318 matches, above the limit of 150, so the planner should walk."
assert planned(8)(PLACES[0], where(city="Wexcombe"), 5)[1] == 8, "Exactly at the limit, filter first: use <=."
assert planned(400)(PLACES[0], where(city="Northgate"), 5)[1] == 318, "With a limit of 400, Northgate's 318 matches should be filtered first. Use the argument limit, not a fixed 150."
</script>
<div data-hint>Compare <code>matches</code> with <code>limit</code>.</div>
<div data-hint><code>matches &lt;= limit</code></div>
</py-cell>

Averages over the four filters: 150, 293, and 79 with the planner. Every result is still right. One `if` beats both clever and simple.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Comparisons by filter. Northgate: first 318, walk 117. Aldham: first 55, walk 320. Wexcombe: first 8, walk 600.">
  <text x="112" y="30" font-size="17" class="soft">first</text>
  <text x="206" y="30" font-size="17" class="soft">walk</text>
  <text x="12" y="66" font-size="19">many match</text>
  <text x="122" y="66" font-size="19">318</text>
  <text x="210" y="66" font-size="19">117</text>
  <path class="ink hl" d="M206 75 Q226 80 246 74"/>
  <text x="12" y="106" font-size="19">55 match</text>
  <text x="122" y="106" font-size="19">55</text>
  <text x="210" y="106" font-size="19">320</text>
  <path class="ink hl" d="M118 115 Q134 120 150 114"/>
  <text x="12" y="146" font-size="19">8 match</text>
  <text x="122" y="146" font-size="19">8</text>
  <text x="210" y="146" font-size="19">600</text>
  <path class="ink hl" d="M118 155 Q128 160 140 154"/>
  <text x="12" y="180" font-size="16" class="soft">count first, then choose</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a broad filter, in the wrong corner.** Overby matches 219 notes, and filtering afterwards gave 4.9 of 5. The filter "product is app" matches 206, nearly the same. You ask "The lock is frozen", with a list of 20.

<predict-q id="b1-p" kind="number" answer="1">

How many of the 5 results come back?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 34% of all notes, but not here" uses="field_notes">
<script type="text/x-python" data-part="starter">
app = where(product="app")
print("app notes:", sum(map(app, range(600))), "of 600, so a list of 20 should hold about", round(20 * 206 / 600, 1), "\n")
print(f"{'question':32} list of 20   list of 40")
for text, place in zip(QUESTIONS, PLACES):
    print(f"{text:32} {sum(map(app, walk(place, 20)[0])):6} {sum(map(app, walk(place, 40)[0])):12}")

print("\nfilter during the walk:", filtered_walk(PLACES[2], app, 5))
</script>
</py-cell>

<div slot="why">

**One.** The average says 6.9 per list. The real numbers go from 1 to 19. App notes live on the right of the map and the frozen lock is on the left, so the neighbours of this question are nearly all about lockers. A list twice as long still holds one.

"Share × length" is only true when the filter has nothing to do with the meaning. In real data it often has: a product with its problems, a language with its texts, a year with its projects. **So a filter's share of the collection does not tell you what a list will hold.** Test with questions from the wrong corner.

Filtering during the walk finds all five, for 340 comparisons. Filtering first would cost 206.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: don't walk where you can't stay.** A teammate looks at step 3 and says: "Why do we compare with notes that can never be results? Let the walk enter matching notes only." That is one argument: `enter=keep`.

<predict-q id="b2-p" kind="choice">

What happens to the search for Aldham's 55 notes?

- The same five results, for less work
- Fewer than five results
- <span data-correct>Five results, and most of them wrong</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · only matching notes may be entered" uses="field_notes">
<script type="text/x-python" data-part="starter">
def only_matches(place, keep, k):
    return filtered_walk(place, keep, k, enter=keep)

show_filters(only_matches)

aldham = where(city="Aldham")
print("\nfound: ", [NOTES[n]["topic"] for n in only_matches(PLACES[4], aldham, 5)[0]], "for", repr(QUESTIONS[4]))
print("should:", [NOTES[n]["topic"] for n in pre_filter(PLACES[4], aldham, 5)[0]])
print("\nnotes compared:", only_matches(PLACES[4], aldham, 5)[1])
</script>
</py-cell>

<div slot="why">

**Five results, 0.65 of them right.** The links were made for the whole collection. Take away nine of ten notes and most of their links lead nowhere. What remains is a set of islands. For "A customer wants money back" the walk compared 9 notes, returned the best of its island, and stopped with a good conscience. All five right ones are about refunds, and it found none of them.

This is the worst failure on the page. Two results look strange to a user. Five look fine.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Two islands of matching notes. The notes between them do not match and were removed, so the walk cannot cross from the start to the right notes.">
  <circle class="ink" cx="40" cy="60" r="7"/><circle class="ink" cx="84" cy="36" r="7"/><circle class="ink" cx="92" cy="82" r="7"/>
  <path class="ink" d="M46 56 L78 40 M46 64 L85 79 M85 43 L91 75"/>
  <path class="ink no" d="M104 60 L306 60"/>
  <text x="140" y="46" font-size="17" class="soft">notes that fail</text>
  <text x="152" y="86" font-size="17" class="soft">were the road</text>
  <circle class="ink hl" cx="322" cy="40" r="7"/><circle class="ink hl" cx="366" cy="58" r="7"/><circle class="ink hl" cx="326" cy="86" r="7"/>
  <text x="14" y="128" font-size="18">the walk is here</text>
  <text x="282" y="128" font-size="18">the answers are here</text>
</svg>
</figure>

For Northgate, where half the notes match, the same trick works: 4.97 right for 63 comparisons and not 117. The graph survives losing half its notes. It does not survive losing nine tenths. Qdrant's documentation uses the same words: the graph "starts to fall apart" with filters that are too strict.

</div>
</break-it>

## In real models

What we expect to last:

- **Similar and allowed are two questions.** Decide on purpose where the second one is asked.
- **Few matches: compare with all of them. Many: walk.** The interesting cases are in between, and where the matches are far from the question.
- **The failure is silent.** Count what comes back, and compare with an exact search now and then.

<right-now checked="2026-12-26">

**What three databases do.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Few matches | Otherwise |
|---|---|---|
| **pgvector** 1.0 (8 December 2026) | Create a normal index on the column: "fast, exact nearest neighbor search in many cases" | Walks the graph and filters afterwards, in rounds, until enough are found. This is the default since 1.0. Before, you had to switch it on. Limit: about 20,000 rows visited |
| **Qdrant** | Estimates the number of matches. If their vectors take less than `full_scan_threshold` (10,000 KB), it compares with each | Walks a graph that has extra links between notes with the same value. For several strict filters at once: ACORN, off by default |
| **Weaviate** | Switches to comparing with each when the filter is strict enough | ACORN by default since version 1.34. The older way, "sweeping", is close to your step 3 |

ACORN comes from a 2024 paper. When a neighbour does not match, the walk also looks at that neighbour's neighbours. Qdrant says this is typically 2 to 10 times slower than its normal search, and more accurate for strict filters.

Sources: [pgvector](https://github.com/pgvector/pgvector) · [Qdrant: when to use what](https://qdrant.tech/documentation/search-design/vector-search-filtering/) · [Qdrant: search](https://qdrant.tech/documentation/search/search/) · [Weaviate](https://docs.weaviate.io/weaviate/concepts/filtering) · [ACORN](https://arxiv.org/abs/2403.04871)

</right-now>

**What to do with this as an engineer**

1. List the filters your product really uses, and count the matches of each.
2. Create the index on those columns **before** you load the data. Qdrant adds its extra links only when the field was indexed before the graph was built.
3. Log two numbers for each search: results asked for, and results returned. Alert when they differ.
4. For a sample of real queries, run the exact search too and compare.

If a filter protects data, being slow is a nuisance and being wrong is a leak. [Access control](#/l/9-rag/access-control) covers that case.

## Go deeper

### Keep going until you have enough

The repair for filtering afterwards is to ask again with a longer list. Write the stopping rule. It needs two parts: enough results, or enough work done.

<py-cell id="d1-again" title="Exercise · a longer list each time" uses="field_notes">
<script type="text/x-python" data-part="starter">
def keep_going(place, keep, k, ef=20, limit=1000):
    total = 0                                       # comparisons so far, over all rounds
    while True:
        found, compared = post_filter(place, keep, k, ef)
        total += compared
        if ____:
            return found, total
        ef *= 2

show_filters(keep_going)
print("\napp, frozen lock:", keep_going(PLACES[2], where(product="app"), 5))
</script>
<script type="text/x-python" data-part="solution">
def keep_going(place, keep, k, ef=20, limit=1000):
    total = 0                                       # comparisons so far, over all rounds
    while True:
        found, compared = post_filter(place, keep, k, ef)
        total += compared
        if len(found) == k or total >= limit:
            return found, total
        ef *= 2

show_filters(keep_going)
print("\napp, frozen lock:", keep_going(PLACES[2], where(product="app"), 5))
</script>
<script type="text/x-python" data-part="check">
_calls = []
_real = post_filter
def post_filter(place, keep, k, ef=20):
    _calls.append(ef)
    assert len(_calls) < 30, "The loop does not stop when too few notes match. Also stop when total reaches limit."
    return _real(place, keep, k, ef)
_f, _t = keep_going(PLACES[0], where(city="nowhere"), 5)
assert _f == [] and _t >= 1000, f"No note matches 'nowhere'. Keep going until the limit of 1000 comparisons, then return the empty list. Yours stopped at {_t}."
_calls.clear()
_f, _t = keep_going(PLACES[0], where(city="Northgate"), 5)
assert _calls == [20], f"The first round already gave 5 results, so one round is enough. Yours used lists of {_calls}. Stop when len(found) == k."
_calls.clear()
keep_going(PLACES[0], where(city="nowhere"), 5, limit=100)
assert len(_calls) <= 2, "With limit=100 two rounds are enough. Compare total with the argument limit."
post_filter = _real
</script>
<div data-hint>Two reasons to stop, joined with <code>or</code>.</div>
<div data-hint><code>len(found) == k or total &gt;= limit</code></div>
</py-cell>

Aldham goes from 1.38 to 5.00, for 403 comparisons. Filtering first needs 55. Wexcombe hits the limit: 4.08 for 1,166. Our version starts from zero in every round. pgvector goes on scanning "more of the index until enough results are found", so it should waste less. The shape stays the same: the rarer the filter, the longer it runs, and a limit decides when you get too few.

So with pgvector 1.0 we expect fewer empty results than before, and more slow queries. If you upgrade, time your strictest filters.

### Extra links: keep the islands connected

Experiment 2 failed because the graph lost its links. Qdrant's answer is to add some. For each value of an indexed field, link the notes with that value to each other as well. Then a walk that enters only Aldham always finds a road.

<py-cell id="d2-links" title="Exercise · links inside each value" uses="field_notes">
<script type="text/x-python" data-part="starter">
def add_links(field, links):
    more = {n: list(others) for n, others in links.items()}         # a copy: LINKS stays as it is
    for value in {note[field] for note in NOTES}:
        group = [n for n in range(len(NOTES)) if ____]
        for n, others in link_up(group).items():                    # each note with the nearest 6 of its group
            more[n] += [o for o in others if o not in more[n]]
    return more

def inside(links):
    """Enter matching notes only, and start on one of them."""
    return lambda place, keep, k: filtered_walk(place, keep, k, enter=keep, links=links,
                                                start=next(n for n in range(len(NOTES)) if keep(n)))
by_city = add_links("city", LINKS)
show_filters(inside(LINKS))
print("\nwith links inside each city:")
show_filters(inside(by_city))
print("\nlinks per note:", *(round(sum(map(len, x.values())) / 600, 1) for x in (LINKS, by_city)))

both = add_links("product", by_city)
print("\ntwo filters at once, links for city and for product:")
show_filters(inside(both), {f"{c[:6]}+app": where(city=c, product="app") for c in ("Northgate", "Overby", "Aldham")})
</script>
<script type="text/x-python" data-part="solution">
def add_links(field, links):
    more = {n: list(others) for n, others in links.items()}         # a copy: LINKS stays as it is
    for value in {note[field] for note in NOTES}:
        group = [n for n in range(len(NOTES)) if NOTES[n][field] == value]
        for n, others in link_up(group).items():                    # each note with the nearest 6 of its group
            more[n] += [o for o in others if o not in more[n]]
    return more

def inside(links):
    """Enter matching notes only, and start on one of them."""
    return lambda place, keep, k: filtered_walk(place, keep, k, enter=keep, links=links,
                                                start=next(n for n in range(len(NOTES)) if keep(n)))
by_city = add_links("city", LINKS)
show_filters(inside(LINKS))
print("\nwith links inside each city:")
show_filters(inside(by_city))
print("\nlinks per note:", *(round(sum(map(len, x.values())) / 600, 1) for x in (LINKS, by_city)))

both = add_links("product", by_city)
print("\ntwo filters at once, links for city and for product:")
show_filters(inside(both), {f"{c[:6]}+app": where(city=c, product="app") for c in ("Northgate", "Overby", "Aldham")})
</script>
<script type="text/x-python" data-part="check">
_new = {(a, b) for a, bs in by_city.items() for b in bs} - {(a, b) for a, bs in LINKS.items() for b in bs}
assert _new, "No link was added. Is your group empty? It should hold the notes whose field equals value: NOTES[n][field] == value."
assert all(NOTES[a]["city"] == NOTES[b]["city"] for a, b in _new), "You linked notes of different cities. The group must hold one value only: NOTES[n][field] == value."
_p = add_links("product", LINKS)
_new = {(a, b) for a, bs in _p.items() for b in bs} - {(a, b) for a, bs in LINKS.items() for b in bs}
assert _new and all(NOTES[a]["product"] == NOTES[b]["product"] for a, b in _new), "It works for city but not for product. Use the argument field, not 'city'."
assert measure(inside(by_city), where(city="Aldham"))[1] == 5, "Aldham should now be 5 of 5 right."
</script>
<div data-hint>A note belongs to the group if its field has this value.</div>
<div data-hint><code>NOTES[n][field] == value</code></div>
</py-cell>

Aldham: 5 of 5, for 46 comparisons. That beats everything else on this page, even filtering first. The price is paid earlier: 18.7 links per note and not 11.9, more memory, and a slower build. And you have to know the field in advance.

Now the last table. With links for city and links for product, the filter "Overby **and** app" gets 4.05 of 5, and "Aldham and app" 4.45. Links inside Overby, and links inside app, do not promise links inside both. This is the case for which Qdrant offers ACORN.

### Is this only true on a flat map?

Two numbers per note is not an embedding. So here is the same code on vectors with 32 numbers: 1,000 random notes around 8 centres, 20 questions. The filter picks notes at random. We swap `distance` and the links, and nothing else.

<py-cell id="d3-more" title="Try it · 32 numbers per note (takes a few seconds)" uses="field_notes">
<script type="text/x-python" data-part="starter">
import math, random
from operator import mul

r = random.Random(0)
centres = [[r.gauss(0, 1) for _ in range(32)] for _ in range(8)]

def one():
    v = [c + r.gauss(0, 1) for c in r.choice(centres)]
    size = math.hypot(*v)
    return [x / size for x in v]

vectors, questions = [one() for _ in range(1000)], [one() for _ in range(20)]
far = lambda a, b: 1 - sum(map(mul, a, b))                          # 1 minus the cosine similarity
table = [[far(q, v) for v in vectors] for q in questions]
distance = lambda question, n: table[question][n]
links = {0: []}
for i in range(1, 1000):
    links[i] = sorted(range(i), key=lambda j: far(vectors[i], vectors[j]))[:6]
    for other in links[i]:
        links[other].append(i)
lucky = [r.random() for _ in range(1000)]

ways = {"afterwards": lambda q, keep: ([n for n in walk(q, 20, links)[0] if keep(n)][:5], walk(q, 20, links)[1]),
        "during": lambda q, keep: filtered_walk(q, keep, 5, links=links),
        "only matches": lambda q, keep: filtered_walk(q, keep, 5, links=links, enter=keep)}
print("matches   way           came back   right  compared")
for share in (0.5, 0.1, 0.01):
    keep = lambda n: lucky[n] < share
    matching = [n for n in range(1000) if keep(n)]
    for name, search in ways.items():
        got = [search(q, keep) for q in range(20)]
        right = sum(len(set(found) & set(nearest(q, matching, 5))) for q, (found, _) in enumerate(got))
        print(f"{len(matching):7}   {name:13} {sum(len(f) for f, _ in got) / 20:8.2f} {right / 20:8.2f} {sum(c for _, c in got) / 20:8.0f}")
</script>
</py-cell>

The same three failures. With 100 matches, filtering afterwards returns 1.65 of 5, and entering only matches returns five with 0.2 right. With 13 matches the walk compares all 1,000. One thing is new: at 498 matches the walk finds 4.7 and not 5. In more dimensions the graph itself misses a little, even without a filter. These are still random points. Only your own data can give you your numbers.

### Where is the limit?

Our 150 came from looking at the table. Qdrant's default is a size: 10,000 KB of vectors. One number takes 4 bytes, so a vector of 384 numbers takes 1.5 KB, and the limit is about 6,700 matches. With 1,024 numbers it is 2,500. Below that it compares with each one, and the result is exact.

To decide, the planner must **estimate** the number of matches without counting. Qdrant takes it from the indexes on the fields. Without an index on the field, it has less to go on.

### Filters that a model writes

An assistant can turn "frozen locks in Aldham this winter" into a filter and a question. This is useful, and a new way to get nothing:

- **A value that does not exist.** `city = "aldham"` matches nothing if you stored `Aldham`. Give the model the list of allowed values, and check its reply against that list before you search.
- **A guess that is too strict.** If the filtered search returns nothing, say so to the user, and offer the search without the filter. Do not drop a filter silently.
- **A filter for protection must not come from the model.** Take the customer or the user from the session, always.

Dates deserve a filter more than any other field. Similarity does not know what is current. [Stale documents](#/l/9-rag/stale-documents) works on that.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Fewer results than asked for, only with some filters | Filtering afterwards | Log asked and returned for each filter |
| Empty for one customer, fine for others | A small customer in a shared graph | Run the exact search for that customer |
| Five results, all strange | The walk is stuck on an island | Compare with the exact search |
| Nothing at all | Wrong type or spelling: `"2026"` and `2026`, `aldham` and `Aldham` | Count the matches without any vector |
| Slow for rare values only | The walk never fills its list | Compare the time with a filter-first query |
| Accuracy fell after adding a field | The graph was built before the field was indexed | Check the order, rebuild |

### Interview questions

**A query with `WHERE tenant_id = 7 ... LIMIT 10` returns 2 rows. The tenant has 5,000. Why?** The index returned its nearest candidates of all tenants, and the condition was applied afterwards. Use an index on `tenant_id` with an exact comparison, a partition for each tenant, or a scan that continues.

**Why can a more selective filter make a vector search slower?** The walk stops when its list is full. Rare matches fill it slowly or never, so it visits much more of the graph.

**Why not simply skip the notes that do not match?** They are the roads between the matches. Without them the graph falls into islands and returns confident wrong results.

**When is an exact comparison the best choice?** When few rows match. 5,000 comparisons are cheap, the answer is exact, and there is nothing to tune.

**How do you notice bad filtered recall in production?** Run a sample of the queries again with an exact search and compare the ids, for each filter separately. An average over all filters hides the rare ones.

**Raise `ef`, or change the method?** A longer list helps when matches are spread evenly. For matches far from the question it helps little: in experiment 1, 20 and 40 both gave one.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three places for a filter, and the query that breaks each.

<div slot="answer">

First: a broad filter, because you compare with every match. Afterwards: a rare filter, or matches far from the question, because the list holds few or none. During the walk: a rare filter, because the list never fills up and the walk visits everything.

</div>
</recall-q>
<recall-q id="r2">

A filter matches 34% of all notes. Your list has 20 places. Will about 7 of them match?

<div slot="answer">

Only if the filter has nothing to do with the meaning. In our experiment the same filter gave between 1 and 19.

</div>
</recall-q>
<recall-q id="r3">

Why must the walk step on notes that can never be results?

<div slot="answer">

They connect the ones that can. Without them the graph breaks into islands: for Aldham the search returned five notes, and 0.65 of them were right on average.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="qdrant-filtering-when-to-use-what,qdrant-query-planning,pgvector-1-filtering,weaviate-filtering,acorn-filtered-search"></res-list>

The filter decides what may be found, and it needs clean fields to do so. [Cleaning and metadata](#/l/9-rag/cleaning-and-metadata) is about getting them. If the results are right but the order is not, go on to [reranking](#/l/9-rag/reranking).
