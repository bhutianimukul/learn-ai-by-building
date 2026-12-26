---
id: 9-rag/updates-and-deletes
title: Updates and deletes
build: Delete, repair and rebuild in a graph index. Run ten nights in which a fifth of all notes is replaced, and measure recall and work after each way of cleaning up.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors", "python-comprehensions"]
widget: updates-and-deletes
sources:
  - Qdrant, Optimizer (vacuum optimizer, thresholds) | https://qdrant.tech/documentation/concepts/optimizer/ | opened 2026-12-26
  - Qdrant, Points | https://qdrant.tech/documentation/concepts/points/ | opened 2026-12-26
  - pgvector README, Vacuuming | https://github.com/pgvector/pgvector | opened 2026-12-26
  - pgvector source, hnswvacuum.c | https://github.com/pgvector/pgvector/blob/master/src/hnswvacuum.c | opened 2026-12-26
  - PostgreSQL documentation, VACUUM | https://www.postgresql.org/docs/current/sql-vacuum.html | opened 2026-12-26
  - hnswlib README | https://github.com/nmslib/hnswlib | opened 2026-12-26
  - FAISS wiki, Faiss indexes | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes | opened 2026-12-26
  - Xiao et al., Enhancing HNSW Index for Real-Time Updates | https://arxiv.org/abs/2407.07871 | 2024-07-10
  - Singh et al., FreshDiskANN | https://arxiv.org/abs/2105.09613 | 2021-05-20
---

`DELETE FROM notes WHERE id = 310`. In a normal table that is one row less. In a graph index note 310 is also a crossing: other searches walk over it to get somewhere else. Take it out, and you may cut off notes that nobody deleted. The database reports success, and some answers are gone. In this lesson you delete in three ways, let ten nights of changes run over each, and measure what is left.

### What runs on this page

- **400 invented notes on a map.** A real embedding has hundreds of numbers. Here a note has two, so that you can see it. Go deeper repeats the test with 16.
- **A graph with one layer**, supplied and working. [[HNSW|hnsw]], the index in most vector databases, stacks several of these. [HNSW 1](#/l/9-rag/hnsw-1-the-graph) is where you build the graph itself.
- **No model and no database.** Everything is computed here, always with the same random numbers. We count **comparisons**: how many notes a search measured against the question.

## Predict

Your index holds 400 notes. Every night 80 of them are deleted and 80 new ones arrive. The index does the simplest safe thing with a deleted note: it marks it as deleted and leaves it where it is.

<predict-q id="p-stored" kind="number" answer="1200" accept="1200|1,200">

After ten nights there are still 400 living notes. How many notes does the graph hold?

<div slot="reveal">

**1,200.** The 400 of the first day and ten times 80 new ones. Nothing ever left. 800 of them are dead, and every search still walks past them.

An edit has the same price as a deletion. When a text changes, its vector moves to another place, so the old note dies and a new one arrives.

</div>
</predict-q>

## Play

The cross is your question. Click the map to move it. Small grey crosses are dead notes, still in the graph. **Red** notes are alive, and no search can reach them.

1. Keep **Only mark** and press **One night** a few times. Which number grows?
2. Press **Cut out** and then **Ten nights**. The nights are the same, only the cleaning differs. Look for red, and ask a question there.
3. Compare **Repair** and **Rebuild** after the same ten nights.

<churn-map id="cm"></churn-map>

The player takes the note nearest to your question and deletes it, step by step.

<flow-player flow="one-deletion" input-from="#cm" title="One note is deleted"></flow-player>

## The idea

A search in a graph index does not look at everything. It starts at one note, looks at the notes that are linked to it, steps to the nearest, and goes on until nothing nearer is open. This is [[approximate search|approximate-search]]: 57 comparisons instead of 400 on our map. [Metadata filtering](#/l/9-rag/metadata-filtering) shows such a walk in detail.

So each note has two jobs. It is an **answer**, and it is a **road**. A deletion must end the first job. The second one is the problem.

<figure class="hand-note">
<svg viewBox="0 0 470 200" role="img" aria-label="Five notes in a row, linked. The middle one is deleted. The two notes on the right are alive, but the only road to them went through the middle one.">
  <path class="ink" d="M52 60 L112 60 M150 60 L210 60"/>
  <path class="ink no" d="M250 60 L310 60"/>
  <path class="ink" d="M348 60 L408 60"/>
  <circle class="ink" cx="34" cy="60" r="16"/>
  <circle class="ink" cx="131" cy="60" r="16"/>
  <path class="ink no" d="M216 46 L244 74 M244 46 L216 74"/>
  <circle class="ink hl" cx="329" cy="60" r="16"/>
  <circle class="ink hl" cx="426" cy="60" r="16"/>
  <text x="14" y="26" font-size="17">start</text>
  <text x="190" y="26" font-size="17">deleted</text>
  <text x="304" y="26" font-size="17">alive, unreachable</text>
  <text x="14" y="124" font-size="20">a note is an answer AND a road</text>
  <text x="14" y="158" font-size="17" class="soft">mark it: the road stays, and so does the weight</text>
  <text x="14" y="184" font-size="17" class="soft">cut it: light again, and the road is gone</text>
</svg>
</figure>

Three ways to deal with it:

- **Mark it.** The mark is called a [[tombstone]]. The walk may still step on the note, but never returns it. Cheap and exact, and the graph only grows.
- **Repair.** Take the note out, and give new links to every note that pointed at it.
- **Rebuild.** Make a new graph from the living notes and switch to it.

Notes that come and go all the time are called [[churn]]. Compare it with garbage collection: marking is cheap and postponed, cleaning costs a lot at once. The comparison stops at correctness. Garbage only takes memory. A badly cleaned graph gives **wrong answers**, and no error.

<predict-q id="p-updates" kind="choice">

A user corrects one typo in a note. The embedding model gives a slightly different vector. What happens in the graph?

- The number is changed in place, at no cost
- <span data-correct>One note dies and one is added</span>
- The whole index is rebuilt

<div slot="reveal">

**One dies, one is added.** Qdrant's documentation says it of its points: when you upload an existing id, "the existing point is deleted first". That is why it pays to [embed only what really changed](#/l/9-rag/keeping-an-index-in-sync).

</div>
</predict-q>

## Code along

Already loaded: `index.places` gives each note's place, `index.links` its linked notes, `index.dead` is a set. `add(index, note, place)` links a new note. `ten_nights(clean, search)` runs the nights and calls your `clean` after each night's deletions. The same 40 test questions are asked every time.

### Step 1: a tombstone

Two small changes. A deleted note goes into the set. And the walk, when it finds a dead note, may go on from there but does not put it on the list of results.

<py-cell id="s1-mark" title="Step 1 · dead notes are roads, not answers" uses="churn">
<script type="text/x-python" data-part="starter">
def delete(index, note):
    ____

def search(index, place, ef=10):
    first = (distance(place, index.places[index.start]), index.start)
    seen, todo = {index.start}, [first]                  # todo: where to go next, nearest first
    best = [] if index.start in index.dead else [first]  # the results so far, nearest first
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:        # the list is full and nothing nearer is open
            break
        for n in index.links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, index.places[n])
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))               # a road, dead or alive
                    if ____:
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best], len(seen)

world = World()
index, question = world.first_index(), world.tests[0]
print("before:", search(index, question)[0][:5])
delete(index, 310)
print("after :", search(index, question)[0][:5], " notes in the graph:", len(index.places))
</script>
<script type="text/x-python" data-part="solution">
def delete(index, note):
    index.dead.add(note)

def search(index, place, ef=10):
    first = (distance(place, index.places[index.start]), index.start)
    seen, todo = {index.start}, [first]                  # todo: where to go next, nearest first
    best = [] if index.start in index.dead else [first]  # the results so far, nearest first
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:        # the list is full and nothing nearer is open
            break
        for n in index.links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, index.places[n])
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))               # a road, dead or alive
                    if n not in index.dead:
                        insort(best, (d, n))
                        del best[ef:]
    return [n for _, n in best], len(seen)

world = World()
index, question = world.first_index(), world.tests[0]
print("before:", search(index, question)[0][:5])
delete(index, 310)
print("after :", search(index, question)[0][:5], " notes in the graph:", len(index.places))
</script>
<script type="text/x-python" data-part="check">
_i = World().first_index()
_q = _i.places[310]
delete(_i, 310)
assert 310 in _i.places and 310 in _i.links, "Note 310 is gone from the graph, and its links with it. Only mark it: index.dead.add(note)."
assert 310 in _i.dead, "delete should put the note into the set index.dead."
_found = search(_i, _q)[0]
assert 310 not in _found, "A deleted note came back as a result. It may only go on the list if it is not in index.dead."
assert _found[:5] == exact(_i, _q), f"The five nearest living notes are {exact(_i, _q)}. Yours: {_found[:5]}. Is the test the right way round?"
</script>
<div data-hint><code>index.dead</code> is a set. Sets have <code>add</code>. A <code>KeyError: 310</code> means that you removed the note: others still link to it.</div>
<div data-hint>The second blank is a question about <code>n</code>: is it <em>not</em> dead?</div>
</py-cell>

Note 310 was the best answer. Now it is not returned, and the graph is exactly as before.

### Step 2: is anything missing?

You cannot see a missing answer. You have to compare with the truth: [[recall@5|recall-at-k]] is the share of the five really nearest notes that the search found. The truth comes from comparing with every living note, which is slow, and fine for 40 test questions.

<py-cell id="s2-recall" title="Step 2 · recall, and ten nights of tombstones" uses="churn" needs="s1-mark">
<script type="text/x-python" data-part="starter">
def recall(index, places, search):
    found = 0
    for place in places:
        truth = ____                                     # the 5 nearest living notes. exact() finds them
        results, compared = search(index, place)
        found += len(____)                               # how many of them are in the first 5 results?
    return found / (5 * len(places))

print("recall on the first day:", recall(World().first_index(), world.tests, search), "\n")
rows, _ = ten_nights(only_mark, search)                  # 80 deleted and 80 new, every night
show(rows)
</script>
<script type="text/x-python" data-part="solution">
def recall(index, places, search):
    found = 0
    for place in places:
        truth = exact(index, place)                      # the 5 nearest living notes. exact() finds them
        results, compared = search(index, place)
        found += len(set(truth) & set(results[:5]))      # how many of them are in the first 5 results?
    return found / (5 * len(places))

print("recall on the first day:", recall(World().first_index(), world.tests, search), "\n")
rows, _ = ten_nights(only_mark, search)                  # 80 deleted and 80 new, every night
show(rows)
</script>
<script type="text/x-python" data-part="check">
_w = World(); _i = _w.first_index()
assert recall(_i, _w.tests, search) == 1.0, f"On the first day the search finds all: 1.0. Yours: {recall(_i, _w.tests, search)}. Count the notes that are in both the truth and results[:5]."
def _half(index, place):
    t = exact(index, place)
    return [-1, -2, -3] + t[:2] + t[2:], 0
assert recall(_i, _w.tests, _half) == 0.4, f"This test search has 2 right notes in its first 5 and the others later, so recall@5 is 0.4. Yours: {recall(_i, _w.tests, _half)}. Cut the results to 5."
</script>
<div data-hint><code>exact(index, place)</code> returns the five true ones.</div>
<div data-hint>Two sets have a common part: <code>set(truth) &amp; set(results[:5])</code></div>
</py-cell>

| Night | Recall@5 | Compared | Stored |
|---|---|---|---|
| 0 | 1.000 | 57 | 400 |
| 3 | 1.000 | 76 | 640 |
| 10 | 1.000 | **106** | **1,200** |

Tombstones lose nothing. You pay in memory, three times as much, and in work: nearly twice the comparisons for the same 400 living notes. It never gets better by itself.

### Step 3: repair, then remove

Before a dead note goes, find every living note that has a link to it. Each of those looks for new neighbours, as if it had just arrived.

<py-cell id="s3-repair" title="Step 3 · new links for the hurt ones" uses="churn">
<script type="text/x-python" data-part="starter">
def repair(index):
    hurt = [n for n in index.living() if any(____ for other in index.links[n])]
    for n in hurt:
        near = walk(index, ____, 30)[0]                  # living notes near n, over the old roads
        kept = [other for other in index.links[n] if other not in index.dead]
        candidates = (set(near) | set(kept)) - {n}
        index.links[n] = choose_links(index, index.places[n], candidates)
        for other in index.links[n]:                     # and a link back, where there is room
            if n not in index.links[other] and len(index.links[other]) < MAX_LINKS:
                index.links[other].append(n)
    cut(index, set(index.dead))                          # only now: take the dead out
    return index

rows, after = ten_nights(repair)
show(rows)
print("\nliving notes that no search can reach:", len(lost(after)))
</script>
<script type="text/x-python" data-part="solution">
def repair(index):
    hurt = [n for n in index.living() if any(other in index.dead for other in index.links[n])]
    for n in hurt:
        near = walk(index, index.places[n], 30)[0]       # living notes near n, over the old roads
        kept = [other for other in index.links[n] if other not in index.dead]
        candidates = (set(near) | set(kept)) - {n}
        index.links[n] = choose_links(index, index.places[n], candidates)
        for other in index.links[n]:                     # and a link back, where there is room
            if n not in index.links[other] and len(index.links[other]) < MAX_LINKS:
                index.links[other].append(n)
    cut(index, set(index.dead))                          # only now: take the dead out
    return index

rows, after = ten_nights(repair)
show(rows)
print("\nliving notes that no search can reach:", len(lost(after)))
</script>
<script type="text/x-python" data-part="check">
_w = World(); _i = _w.first_index(); _gone, _ = _w.night(_i)
_i.dead |= set(_gone)
_hurt = {n for n in _i.living() if set(_i.links[n]) & _i.dead}
_before = {n: list(_i.links[n]) for n in _i.living()}
_i = repair(_i)
assert not _i.dead and len(_i.places) == 320, "After the repair the dead notes should be gone. Keep the line with cut."
_same = [n for n in _hurt if set(_i.links[n]) <= set(_before[n])]
assert len(_same) < len(_hurt) / 2, f"{len(_same)} of the {len(_hurt)} hurt notes got no new link. A note is hurt when one of its links is dead: other in index.dead. And the walk must go to its own place: index.places[n]."
assert all(any(n in _i.links[o] for o in _i.links) for n in _hurt), "Some note has no link pointing at it. The walk should start from index.places[n]."
assert len(lost(_i)) == 0, f"{len(lost(_i))} living notes cannot be reached."
_i = World().first_index(); _i.dead = {310}; _b = work["distances"]; repair(_i)
assert work["distances"] - _b < 5000, f"One note was deleted and you computed {work['distances'] - _b:,} distances. You are repairing notes that are not hurt. Hurt means: other in index.dead."
</script>
<div data-hint>A link is broken when the note at its other end is in <code>index.dead</code>.</div>
<div data-hint>To find neighbours of note n, search at its own place: <code>index.places[n]</code>.</div>
</py-cell>

Recall stays at 0.995 or more, the graph stays at 400 notes, and a search costs about 51 comparisons. The order matters. Move the `cut` line to the top and no link to a dead note is left, so `hurt` is empty and nothing is repaired. Finding `hurt` first and then cutting is not enough either: the walk for new neighbours uses the old roads, dead notes included. Without them there may be no way to the place where the new neighbours are.

### Step 4: or build it new

Rebuilding is the simple way: read the living notes, link them one by one, switch. It is too expensive to do for each deletion. So wait until enough is dead.

<py-cell id="s4-rebuild" title="Step 4 · rebuild above a limit, and the bill" uses="churn">
<script type="text/x-python" data-part="starter">
def rebuild_above(limit):
    def clean(index):
        if ____:                                         # the share of dead notes is not above the limit
            return index
        fresh = Index()
        for n in ____:
            add(fresh, n, index.places[n])
        return fresh
    return clean

print("way               lowest recall   most compared   most stored   distances for cleaning")
for name, clean in (("only mark", only_mark), ("repair each night", repair), ("rebuild above 20%", rebuild_above(0.2)),
                    ("rebuild above 50%", rebuild_above(0.5)), ("rebuild each night", rebuild_above(0))):
    rows, _ = ten_nights(clean)
    print(f"{name:18} {min(r[0] for r in rows):12.3f} {max(r[1] for r in rows):15.0f} {max(r[2] for r in rows):13} {sum(r[3] for r in rows):24,}")
</script>
<script type="text/x-python" data-part="solution">
def rebuild_above(limit):
    def clean(index):
        if len(index.dead) <= limit * len(index.places): # the share of dead notes is not above the limit
            return index
        fresh = Index()
        for n in index.living():
            add(fresh, n, index.places[n])
        return fresh
    return clean

print("way               lowest recall   most compared   most stored   distances for cleaning")
for name, clean in (("only mark", only_mark), ("repair each night", repair), ("rebuild above 20%", rebuild_above(0.2)),
                    ("rebuild above 50%", rebuild_above(0.5)), ("rebuild each night", rebuild_above(0))):
    rows, _ = ten_nights(clean)
    print(f"{name:18} {min(r[0] for r in rows):12.3f} {max(r[1] for r in rows):15.0f} {max(r[2] for r in rows):13} {sum(r[3] for r in rows):24,}")
</script>
<script type="text/x-python" data-part="check">
_w = World(); _i = _w.first_index(); _i.dead = set(range(80))
assert rebuild_above(0.2)(_i) is _i, "80 of 400 is exactly 20%, not above it, so nothing should happen yet. Compare len(index.dead) with limit * len(index.places), using <=."
_i.dead.add(80)
_f = rebuild_above(0.2)(_i)
assert _f is not _i, "81 of 400 are dead, more than 20%. Now a new index should be built."
assert not set(_f.places) & _i.dead, "Dead notes were copied into the new index, and there they have no mark: they are alive again. Loop over index.living()."
assert len(_f.places) == 319, f"319 notes are alive. Your new index has {len(_f.places)}."
</script>
<div data-hint>Share of dead: <code>len(index.dead) / len(index.places)</code>. The first blank is true when we should <em>wait</em>.</div>
<div data-hint>Only the living move: <code>index.living()</code></div>
</py-cell>

| Way | Lowest recall | Most compared | Most stored | Distances for cleaning |
|---|---|---|---|---|
| Only mark | 1.000 | 106 | 1,200 | 0 |
| Repair each night | 0.995 | 57 | 400 | 289,436 |
| Rebuild above 20% | 1.000 | 65 | 480 | 206,141 |
| Rebuild above 50% | 1.000 | 81 | 720 | **81,781** |
| Rebuild each night | 1.000 | 58 | 400 | 412,081 |

Surprised by the second row? With a fifth of the notes gone, 202 of the 320 that remain had a link to a dead one. Repairing nearly everything costs nearly as much as building new. The limit is your dial: wait longer, and you trade cheaper cleaning for slower searches.

<figure class="hand-note">
<svg viewBox="0 0 470 176" role="img" aria-label="A dial between two ends. A low limit means rebuilding often and fast searches. A high limit means rebuilding rarely, slower searches and more memory. At 20 percent the cleaning cost 206,141 distances and the slowest search 65 comparisons. At 50 percent it was 81,781 and 81.">
  <path class="ink" d="M40 78 C150 74 300 82 430 77"/>
  <path class="ink hl" d="M130 64 L130 92 M300 64 L300 92"/>
  <text x="112" y="50" font-size="20">20%</text>
  <text x="282" y="50" font-size="20">50%</text>
  <text x="8" y="26" font-size="17" class="soft">rebuild often</text>
  <text x="372" y="26" font-size="17" class="soft">rarely</text>
  <text x="8" y="122" font-size="17">cleaning</text>
  <text x="104" y="122" font-size="18">206,141</text>
  <text x="280" y="122" font-size="18">81,781</text>
  <text x="8" y="154" font-size="17">search</text>
  <text x="104" y="154" font-size="18">up to 65</text>
  <text x="280" y="154" font-size="18">up to 81</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: just cut.** A teammate wants to save the repair. "A note has about five links. If one is gone, the others will do." The dead notes and all links to them are removed every night, and nothing is repaired.

<predict-q id="b1-p" kind="choice">

Ten nights later, what is recall@5?

- 0.99: the other links are enough
- About 0.9
- <span data-correct>Under 0.5</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · remove without repair" uses="churn">
<script type="text/x-python" data-part="starter">
rows, after = ten_nights(just_cut)
show(rows)
print("\nliving notes:", len(after.living()), "  unreachable:", len(lost(after)))
</script>
</py-cell>

<div slot="why">

**0.43.** After one night it is still 0.975, so a test on the first day would have passed. Ten nights later 234 of the 400 living notes cannot be reached from the start. They are in the table, a count finds them, and no search does.

Look at the column *compared*: it falls, to 45. On a dashboard this failure looks like a faster search. We repeated the ten nights with four other sets of random notes: recall ended between 0.175 and 0.795. The size of the damage is luck. The direction is not.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: update in place.** 80 notes were edited and have new vectors. The code writes each new vector over the old one. The links stay as they were. No tombstone, no new note. Then we search for each edited note, exactly at its new place.

<predict-q id="b2-p" kind="number" answer="17" tolerance="5">

How many of the 80 are found?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a new vector, the old links" uses="churn">
<script type="text/x-python" data-part="starter">
def test(in_place):
    world = World()
    index = world.first_index()
    edited, new = world.night(index)                     # 80 notes, and 80 new places
    names = edited if in_place else list(new)
    for old, name, place in zip(edited, names, new.values()):
        if in_place:
            index.places[old] = place                    # the links still belong to the old place
        else:
            index.dead.add(old)
            add(index, name, place)
    found = sum(name in walk(index, place)[0][:5] for name, place in zip(names, new.values()))
    return found, score(index, walk, world.tests)[0]

for in_place in (True, False):
    found, quality = test(in_place)
    print("in place       " if in_place else "mark and add   ", f"edited notes found: {found} of 80   recall@5 for all: {quality}")
</script>
</py-cell>

<div slot="why">

**17.** With mark and add, all 80 are found. Written over in place, the note says "I am about refunds now", and all its links lead to the batteries. A search among the refunds never comes past it. The other notes suffer too: recall over all test questions falls from 1.0 to 0.825, because roads now lead to the wrong end of the map.

Our notes jumped far, to random places. An edit that hardly moves the vector does less harm. But nobody checks how far a vector moved, so the rule is simple: **a new vector is a new note.**

</div>
</break-it>

## In real models

What lasts:

- **In a graph index a deletion is a mark first, and work later.** Ask your database when the later work happens.
- **Updates are deletions.** Count them in when you size an index.
- **A damaged graph is silent.** Only recall against an exact search shows it.
- **Rebuilding from the source is the operation you must always be able to do.** Keep it tested, and keep the vectors.

<right-now checked="2026-12-26">

**What four tools do.** Read on their own pages on 26 December 2026. None of them was run for this lesson, so how much recall each loses after many changes was not measured here. <claim-tag kind="documented"></claim-tag>

| | A deletion | The cleaning |
|---|---|---|
| **Qdrant** | "Qdrant doesn't remove it right away but marks it as deleted" | It rebuilds a segment, a part of the collection, when the dead share is above `deleted_threshold`. The example configuration has 0.2, and at least 1,000 vectors. The old segment stays readable meanwhile |
| **pgvector** | Postgres keeps a deleted row in the table "until a VACUUM is done" | `VACUUM` repairs. Its source has the passes "Remove heap TIDs" (pointers to table rows), "Repair graph" and "Mark as deleted". The README: "Vacuuming can take a while for HNSW indexes. Speed it up by reindexing first." |
| **hnswlib** | `mark_deleted`: the element "will be omitted from search results" | None by itself. With `replace_deleted` a new element takes the place of a dead one |
| **FAISS** | "HNSW does not support removing vectors from the index. This would destroy the graph structure." | You build a new one |

Your step 4 is Qdrant's vacuum optimizer in small. Your step 3 is the middle of pgvector's vacuum, and its README's advice fits your table: after many deletions, building new can cost less than repairing.

**From research.** A 2024 paper on HNSW describes points that become unreachable during updates, and calls it the "unreachable points phenomenon". The FreshDiskANN paper of 2021 names periodic rebuilding as the industry's practice at that time, says it "can be prohibitively expensive", and reports a graph index that stays above 95% recall while changes stream in. These are the authors' own measurements.

Sources: [Qdrant: optimizer](https://qdrant.tech/documentation/concepts/optimizer/) · [Qdrant: points](https://qdrant.tech/documentation/concepts/points/) · [pgvector: README](https://github.com/pgvector/pgvector#vacuuming) · [pgvector: hnswvacuum.c](https://github.com/pgvector/pgvector/blob/master/src/hnswvacuum.c) · [PostgreSQL: VACUUM](https://www.postgresql.org/docs/current/sql-vacuum.html) · [hnswlib](https://github.com/nmslib/hnswlib) · [FAISS wiki](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) · [Xiao et al.](https://arxiv.org/abs/2407.07871) · [FreshDiskANN](https://arxiv.org/abs/2105.09613)

</right-now>

**What to do on Monday.** Take 100 real questions. Ask your index, and ask again with the index switched off, so that the database compares with everything. Write down the recall. Repeat it every week, and after every large deletion.

## Go deeper

### When is repair the better choice?

The table of step 4 made repair look bad. It was a night with 20% deletions. Let the number vary.

<py-cell id="d0-share" title="Try it · one night, few or many deletions" uses="churn">
<script type="text/x-python" data-part="starter">
print("deleted   hurt notes   distances: repair   rebuild")
for count in (1, 4, 20, 80, 160):
    spent = []
    for clean in (repair, rebuild):
        world = World()
        index = world.first_index()
        gone, _ = world.night(index, count)
        index.dead |= set(gone)
        hurt = sum(any(o in index.dead for o in index.links[n]) for n in index.living())
        before = work["distances"]
        clean(index)
        spent.append(work["distances"] - before)
    print(f"{count:7} {hurt:12} {spent[0]:19,} {spent[1]:9,}")
</script>
</py-cell>

One deletion hurts 7 notes and costs 910 distances to repair. A rebuild costs 55,744, sixty times as much. At 80 deletions it is 32,169 against 42,382, and at 160 repair is dearer: 34,439 against 29,941. So repair fits a trickle, and rebuilding fits a flood. The rebuild also grows with the size of the index, and the repair of one note hardly does. At ten million vectors nobody rebuilds for one deletion.

### When everything near the question is dead

A customer leaves, and all their documents go. A product is retired. Such deletions are not spread out: they empty one corner of the map.

Your search from step 1 puts only living notes on its list, so it walks on until it finds ten. Another design walks first and removes the dead from the finished list. It is [post-filtering](#/l/9-rag/metadata-filtering), with "alive" as the filter.

<py-cell id="d1-corner" title="Try it · a whole topic is deleted" uses="churn">
<script type="text/x-python" data-part="starter">
index = World().first_index()
refunds = TOPICS[4]                                      # the middle of one topic
index.dead = {n for n, p in index.places.items() if min(TOPICS, key=lambda t: distance(p, t)) == refunds}
print("deleted:", len(index.dead), "of 400. Question: in the middle of them\n")
print("list   dead removed afterwards   dead never listed")
for ef in (10, 40, 100):
    after = [n for n in walk(index, refunds, ef, hide_dead=False)[0] if n not in index.dead]
    during, compared = walk(index, refunds, ef)
    print(f"{ef:4} {len(after):14} results {len(during):15} results, {compared} compared")
</script>
</py-cell>

With a list of 10, the first design returns **nothing**, although 351 notes are alive. Even a list of 40 holds only 2 living ones. The second design returns 10, for 111 comparisons instead of about 57. After a large deletion in one corner, do not wait for a threshold that looks at the whole index. 49 of 400 is only 12%, and no rule at 20% would fire.

### A document that keeps its name

Your application knows `refund-policy`. The graph knows numbers. Every edit makes a new number, so you need a table between the two.

<py-cell id="d2-upsert" title="Exercise · edit a document" uses="churn">
<script type="text/x-python" data-part="starter">
def upsert(index, names, doc, place):
    """names: {document id: its note in the graph}. Writes a new or an edited document."""
    old = names.get(doc)                                 # None for a new document
    note = ____                                          # a number that was never used in this index
    add(index, note, place)                              # first the new one, then the old one goes
    names[doc] = note
    if old is not None:
        ____

index, names = Index(), {}
for doc, place in (("refunds", (10, 10)), ("on-call", (50, 50)), ("refunds", (90, 90))):
    upsert(index, names, doc, place)
print(names, " dead:", index.dead)
print("near (10, 10):", walk(index, (10, 10))[0], "  near (90, 90):", walk(index, (90, 90))[0])
</script>
<script type="text/x-python" data-part="solution">
def upsert(index, names, doc, place):
    """names: {document id: its note in the graph}. Writes a new or an edited document."""
    old = names.get(doc)                                 # None for a new document
    note = max(index.places, default=-1) + 1             # a number that was never used in this index
    add(index, note, place)                              # first the new one, then the old one goes
    names[doc] = note
    if old is not None:
        index.dead.add(old)

index, names = Index(), {}
for doc, place in (("refunds", (10, 10)), ("on-call", (50, 50)), ("refunds", (90, 90))):
    upsert(index, names, doc, place)
print(names, " dead:", index.dead)
print("near (10, 10):", walk(index, (10, 10))[0], "  near (90, 90):", walk(index, (90, 90))[0])
</script>
<script type="text/x-python" data-part="check">
_i, _n = Index(), {}
for _d, _p in (("a", (0, 0)), ("b", (5, 5)), ("a", (9, 9)), ("a", (20, 20)), ("c", (1, 1))):
    upsert(_i, _n, _d, _p)
assert len(_i.places) == 5, f"Five writes make five notes, because dead ones stay for now. Yours has {len(_i.places)}. A number was used twice: len(names) does not grow when a document is edited. Take the largest number so far, plus 1."
assert _i.dead == {0, 2}, f"The two older versions of 'a' are notes 0 and 2, and both should be dead. Yours: {_i.dead}. Mark old, the note from before this write."
assert sorted(walk(_i, (0, 0))[0]) == sorted(_n.values()), "A search should return each document once, in its latest version."
</script>
<div data-hint><code>max(index.places, default=-1)</code> also works for an empty index.</div>
<div data-hint>The old note is only marked: <code>index.dead.add(old)</code>.</div>
</py-cell>

Between `add` and the mark, both versions are alive for a moment. The other order has a moment with neither. Two versions for an instant is usually the better error. For a page that somebody deleted for legal reasons, it is not.

### Writes that arrive during the rebuild

A real rebuild takes minutes or hours, and people go on writing. If you copy the living notes at 02:00 and switch at 02:40, forty minutes of edits are missing. The usual answer is a log: every change since the start is written down, and applied to the new index before the switch. Delivery is often [[at least once|at-least-once]], so a line can come twice.

<py-cell id="d3-log" title="Exercise · catch up, then switch" uses="churn">
<script type="text/x-python" data-part="starter">
def catch_up(fresh, log):
    """log: ("add", note, place) and ("delete", note), oldest first. A line may appear twice."""
    for kind, note, *place in log:
        if kind == "delete":
            ____
        elif ____:
            add(fresh, note, place[0])
    return fresh

world = World()
old = world.first_index()
fresh = rebuild(old)                                     # the copy, as of 02:00
gone, new = world.night(old)                             # what happens until 02:40
log = [("add", n, p) for n, p in new.items()] + [("delete", n) for n in gone]
for kind, note, *place in log:                           # the old index is still in use, and up to date
    add(old, note, place[0]) if kind == "add" else old.dead.add(note)

print("switch without the log:", score(old, lambda index, p: walk(fresh, p), world.tests)[0])
catch_up(fresh, log + log[-30:])                         # 30 lines are delivered twice
print("switch after the log:  ", score(old, lambda index, p: walk(fresh, p), world.tests)[0])
</script>
<script type="text/x-python" data-part="solution">
def catch_up(fresh, log):
    """log: ("add", note, place) and ("delete", note), oldest first. A line may appear twice."""
    for kind, note, *place in log:
        if kind == "delete":
            fresh.dead.add(note)
        elif note not in fresh.places:
            add(fresh, note, place[0])
    return fresh

world = World()
old = world.first_index()
fresh = rebuild(old)                                     # the copy, as of 02:00
gone, new = world.night(old)                             # what happens until 02:40
log = [("add", n, p) for n, p in new.items()] + [("delete", n) for n in gone]
for kind, note, *place in log:                           # the old index is still in use, and up to date
    add(old, note, place[0]) if kind == "add" else old.dead.add(note)

print("switch without the log:", score(old, lambda index, p: walk(fresh, p), world.tests)[0])
catch_up(fresh, log + log[-30:])                         # 30 lines are delivered twice
print("switch after the log:  ", score(old, lambda index, p: walk(fresh, p), world.tests)[0])
</script>
<script type="text/x-python" data-part="check">
_f = World().first_index()
catch_up(_f, [("add", 900, (5, 5)), ("add", 900, (5, 5)), ("add", 901, (6, 6)), ("delete", 901), ("add", 901, (6, 6)), ("delete", 3)])
assert 3 in _f.dead and 3 in _f.places, "A deletion from the log should mark the note: fresh.dead.add(note)."
assert 900 in _f.places and 900 in _f.living(), "Note 900 was added in the log and should be alive."
assert 900 not in _f.links[900], "Note 900 was added twice and now links to itself. Skip an add when the note is already there: note not in fresh.places."
assert 901 not in _f.living(), "Note 901 was added, deleted, and then the add came a second time. A repeated line must not bring it back."
</script>
<div data-hint>A deletion is what it was in step 1: a mark. A <code>KeyError</code> means that you took the note out.</div>
<div data-hint>Add only what is not there yet: <code>note not in fresh.places</code>.</div>
</py-cell>

Recall is 0.76 without the log, and 1.0 with it. The switch itself is one step, an [[index alias|index-alias]], which [keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) builds. During the rebuild you need room for both indexes.

<figure class="hand-note">
<svg viewBox="0 0 470 170" role="img" aria-label="Time runs from 02:00 to 02:40. At 02:00 the living notes are copied. Until 02:40 the old index answers and every change is also written to a log. Then the log is applied to the new index, and only then the name is switched.">
  <text x="8" y="28" font-size="18">02:00 copy</text>
  <text x="346" y="28" font-size="18">02:40 switch</text>
  <path class="ink" d="M20 52 L400 52"/>
  <text x="96" y="46" font-size="17" class="soft">the old index answers</text>
  <path class="ink" d="M20 92 L292 92"/>
  <text x="96" y="86" font-size="17" class="soft">the new one is built</text>
  <path class="ink hl" d="M300 92 L396 92"/>
  <text x="306" y="84" font-size="17">+ the log</text>
  <path class="ink" d="M400 40 L400 106"/>
  <text x="8" y="142" font-size="19">copy, catch up, switch. in this order</text>
</svg>
</figure>

### Is this only true on a flat map?

<py-cell id="d4-more" title="Try it · 16 numbers per note (takes some seconds)" uses="churn">
<script type="text/x-python" data-part="starter">
for name, clean in (("repair each night", repair), ("rebuild above 20%", rebuild_above(0.2))):
    rows, _ = ten_nights(clean, dim=16)
    print(name, " recall by night:", [round(r[0], 2) for r in rows])
</script>
</py-cell>

**Here our repair is not good enough.** Recall drops as low as 0.62 and jumps from night to night, while the rebuilt graph stays at 0.93 or more. With four other sets of random notes the lowest night was between 0.405 and 0.58 for repair, and between 0.82 and 0.93 for the rebuild.

With more numbers per note, groups of notes lie farther apart, and a few long links hold them together. When one of those dies, our repair looks for new neighbours *nearby* and never restores the long road. Real indexes have more layers for this, more links and longer lists, so do not carry our numbers over. Carry the lesson over: a repair that passed one test can drift in another. Measure recall after churn like yours, and rebuild now and then even if you repair.

### Deleted is not gone

A tombstone hides a note from the search. The vector and often the text are still on the disk, in replicas and in backups. When somebody has a right to be forgotten, "the search no longer returns it" is not an answer. Find out when the cleaning really removes the data, trigger it if you must, and write down when it ran.

### Common bugs

| What you see | Likely cause |
|---|---|
| Searches get slower each week, the row count is flat | Tombstones pile up. The cleaning is switched off, or its limit is never reached |
| A document is in the table, and no question finds it | It is unreachable. Search with its own vector: if it is not the first result, the graph is damaged |
| Fewer results than asked for, after a large deletion | The dead take places on the list and are removed afterwards |
| An edited document is found by its old wording | The vector was not replaced, or the old note was not marked |
| Deleted documents came back after a rebuild | The copy was made from everything stored, not from the living. Or the log was not applied |

### Interview questions

**Why can't you just remove a node from an HNSW graph?** Other searches walk over it. Removing it can leave living nodes that no walk reaches, and recall falls without an error. So systems mark it, and repair or rebuild later.

**Search latency has doubled in a month with the same number of documents. What do you look at?** The number of stored vectors against living ones. Heavy updates leave tombstones, and each search compares with them. Then the vacuum settings and whether it keeps up.

**How do you choose the limit for a rebuild?** From two costs. A low limit rebuilds often, a high one makes every search slower and needs more memory. In our test, waiting for 50% instead of 20% cut the cleaning to two fifths and raised the slowest search from 65 to 81 comparisons. Measure both on your own load, and rebuild when it is quiet.

**How would you notice silent damage?** With an exact search on a fixed sample of questions, compared with the index, every week. Falling latency together with falling recall is the signature of a graph with cut-off parts.

### Harder exercises

1. Change `repair` so that it also keeps one random far link per hurt note. Does the test with 16 numbers get better?
2. Write `rebuild_when_slow(limit)`: rebuild when the average number of comparisons over the test questions is above a limit. What is better than counting dead notes, and what is worse?
3. Give a new note the number, the memory and the links of a dead one, as `replace_deleted` does. What must happen to the old links?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which two jobs does a note have in a graph index, and which of them does a tombstone end?

<div slot="answer">

It is an answer and a road. The tombstone ends only the first: the note is never returned, and searches may still walk over it. So nothing is lost, and the graph keeps growing.

</div>
</recall-q>
<recall-q id="r2">

Dead notes were cut out every night without repair. What happened to recall and to the number of comparisons, and why is that dangerous?

<div slot="answer">

Recall fell from 1.0 to 0.43 in ten nights, because living notes became unreachable. The comparisons fell too, so it looks like a faster search. Only a comparison with an exact search shows the damage.

</div>
</recall-q>
<recall-q id="r3">

One note was deleted, or half of all notes were. When do you repair, and when do you rebuild?

<div slot="answer">

Repair for a few: one deletion hurt 7 notes and cost a sixtieth of a rebuild. Rebuild for many: nearly every note has lost a link then, so repairing costs as much as building new.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="qdrant-optimizer,pgvector-vacuuming,hnsw-unreachable-points,freshdiskann,qdrant-collection-aliases"></res-list>
