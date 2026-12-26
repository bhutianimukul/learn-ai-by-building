---
id: 9-rag/hnsw-1-the-graph
title: HNSW 1: a graph you can walk
build: Link 300 notes into a graph and search it by walking from note to note. Find the question where the simple walk gets stuck, and the two ways to build a graph that hides half of its notes.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors", "python-comprehensions"]
widget: hnsw-1-the-graph
sources:
  - Malkov and Yashunin, Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs | https://arxiv.org/abs/1603.09320 | 2016-03-30, revised 2018-08-14
  - pgvector README | https://github.com/pgvector/pgvector | opened 2026-12-26
  - hnswlib, Testing recall | https://github.com/nmslib/hnswlib/blob/master/TESTING_RECALL.md | opened 2026-12-26
---

You are in a city without a map and look for a street. At every corner you ask one person: who of the people you know lives nearest to it? You go there and ask again. A few questions later you have arrived, and you have met almost nobody. The index in many vector databases searches in this way. In this lesson you build it: the notes, the acquaintances and the walk. You also find out when it leads you to the wrong door.

### What runs on this page

- **300 invented notes on a map.** A real [[embedding]] has hundreds of numbers. Here a note has two, so that you can see it. Notes about the same topic lie close together.
- **A graph with one layer.** [[HNSW|hnsw]] stacks several of these. The stack is [the next lesson](#/l/9-rag/hnsw-2-layers-and-recall).
- **No library.** hnswlib and FAISS are not run here. We count how many notes a search **compared** with the question, because that number is the same on every machine.

## Predict

300 notes. Each note knows a few others, about six on average, most of them near by. A search starts at one fixed note, looks only at the notes that this one knows, steps to the nearest of them, and repeats.

<predict-q id="p-cost" kind="number" answer="37" tolerance="13">

How many of the 300 notes does an average search compare with the question before it stops?

<div slot="reveal">

**About 37**, averaged over 40 questions. An exact search compares all 300. The walk needs about three steps, and at each step it compares only the notes that are linked to the one it stands on.

There is a price, and it is not visible in the answer: for 7 of the 40 questions the note it returns is not the nearest one.

</div>
</predict-q>

## Play

The yellow cross is your question. Click the map to move it. Bright dots were compared, and the bright lines are the links that led to them. A **red** ring is a note that is nearer than what the walk returned.

1. Click in a few places. How much of the map stays dark?
2. Press **Ask a hard question**. The walk stops next to the right note.
3. Make the list longer: 5, then 10. What does it cost to be right?
4. Let each new note make only **1** link, then **8**.

<walk-map id="wm"></walk-map>

The player walks to your question one note at a time.

<flow-player flow="one-walk" input-from="#wm" title="One search, step by step"></flow-player>

## The idea

An exact search compares the question with everything. It is simple, never wrong, and gets slower with every note you add: that is [brute force](#/l/9-rag/brute-force-search). To compare with less, you need a reason to skip a note before you have looked at it.

A graph gives you one. Here a **graph** is only a dictionary: for each note, the list of notes it is linked to. The rule of the walk is one line: **of the notes linked to this one, go to the nearest to the question.** When no linked note is nearer, stop. This is a [[greedy search|greedy-graph-search]]: it takes the best next step and never looks back.

<figure class="hand-note">
<svg viewBox="0 0 470 214" role="img" aria-label="A walk over three notes towards a cross. The third note is a dead end: both notes linked to it are farther away. A fourth note is much nearer to the cross, but no link leads to it from there.">
  <path class="ink" d="M44 74 L126 112 M160 118 L238 92"/>
  <path class="ink" d="M112 106 L126 112 L112 118 M226 88 L240 92 L230 102"/>
  <circle class="ink" cx="28" cy="66" r="15"/>
  <circle class="ink" cx="143" cy="118" r="15"/>
  <circle class="ink" cx="256" cy="86" r="15"/>
  <path class="ink" d="M262 72 L282 34 M250 100 L238 146"/>
  <circle class="ink" cx="288" cy="24" r="10"/>
  <circle class="ink" cx="234" cy="156" r="10"/>
  <path class="ink hl" d="M346 92 L374 92 M360 78 L360 106"/>
  <circle class="ink no" cx="384" cy="118" r="13"/>
  <text x="8" y="34" font-size="18">start</text>
  <text x="196" y="66" font-size="18">stop?</text>
  <text x="332" y="64" font-size="18">question</text>
  <text x="346" y="154" font-size="17">nearer, and not</text>
  <text x="346" y="174" font-size="17">linked to "stop?"</text>
  <text x="8" y="204" font-size="18" class="soft">every road from here leads away. it is not the end</text>
</svg>
</figure>

The walk can stop too early. For the question at (652, 497) it goes from note 0 to 3, to 5, to 214. Note 214 is 75 away. The notes linked to it are 90, 103 and 103 away, so it stops. Note 145 is only **6** away, and 214 has no link to it. Such a place is a [[local minimum|local-minimum]]: better than all its neighbours, and still not the best.

The repair is to be less proud. Do not keep one best note, keep a **list** of the best few, and go on from each of them. The length of this list is called [[ef|search-list-ef]]. You will meet it in the settings of every HNSW index.

<predict-q id="p-truth" kind="choice">

A search returns note 214 after 48 comparisons. What tells you that it is wrong?

- The distance is large
- The number of steps is small
- <span data-correct>Nothing in the search itself</span>

<div slot="reveal">

**Nothing.** The walk did what it always does. Only a comparison with an exact search shows the miss. A small distance is no proof either: 75 looked like the end of the walk, and a note was 6 away. A distance says how near this note is, never that no other note is nearer. An index like this gives [[approximate|approximate-search]] answers, and you measure how approximate with [[recall|recall-at-k]]: the share of the really nearest notes that were found.

</div>
</predict-q>

## Code along

Already loaded: `places` and `tests` come from `make_notes()`. `graph = build(places)` is a finished graph: `graph.places[n]` is where note n lies, `graph.links[n]` is the list of its linked notes, and `graph.start` is note 0. `distance(a, b)` measures. It returns the squared distance, which gives the same order.

### Step 1: always take the nearest

<py-cell id="s1-greedy" title="Step 1 · the simple walk" uses="nav_graph">
<script type="text/x-python" data-part="starter">
places, tests = make_notes()
graph = build(places)

def greedy(graph, place):
    here, path, seen = graph.start, [graph.start], {graph.start}
    while len(path) < 100:
        near = min(____, key=lambda n: distance(place, graph.places[n]))   # the best of the linked notes
        seen |= set(graph.links[here])
        if ____:                                         # near is not nearer than here
            return here, len(seen), path
        here = near
        path.append(here)
    raise RuntimeError("100 steps and no end. The walk needs a reason to stop.")

print("easy:", greedy(graph, tests[0]), " truth:", exact(graph, tests[0], 1))
print("hard:", greedy(graph, (652, 497)), " truth:", exact(graph, (652, 497), 1))
right = sum(greedy(graph, q)[0] == exact(graph, q, 1)[0] for q in tests)
print("the nearest note was found for", right, "of", len(tests), "questions")
</script>
<script type="text/x-python" data-part="solution">
places, tests = make_notes()
graph = build(places)

def greedy(graph, place):
    here, path, seen = graph.start, [graph.start], {graph.start}
    while len(path) < 100:
        near = min(graph.links[here], key=lambda n: distance(place, graph.places[n]))   # the best of the linked notes
        seen |= set(graph.links[here])
        if distance(place, graph.places[near]) >= distance(place, graph.places[here]):   # near is not nearer than here
            return here, len(seen), path
        here = near
        path.append(here)
    raise RuntimeError("100 steps and no end. The walk needs a reason to stop.")

print("easy:", greedy(graph, tests[0]), " truth:", exact(graph, tests[0], 1))
print("hard:", greedy(graph, (652, 497)), " truth:", exact(graph, (652, 497), 1))
right = sum(greedy(graph, q)[0] == exact(graph, q, 1)[0] for q in tests)
print("the nearest note was found for", right, "of", len(tests), "questions")
</script>
<script type="text/x-python" data-part="check">
_note, _compared, _path = greedy(graph, tests[0])
assert _compared < 300, "You compared with all 300 notes. The walk may only look at the notes linked to the one it stands on: graph.links[here]."
assert len(_path) > 1, "The walk never left note 0. It should stop when near is NOT nearer: its distance is greater than or equal to the distance of here."
assert (_note, _path) == (55, [0, 16, 55]), f"For the first question the way is 0, 16, 55. Yours: {_path}."
assert greedy(graph, (652, 497)) == (214, 48, [0, 3, 5, 214]), f"The hard question should end on note 214 after 48 comparisons. Yours: {greedy(graph, (652, 497))}."
</script>
<div data-hint>The notes linked to <code>here</code>: <code>graph.links[here]</code>.</div>
<div data-hint>Compare two distances: from <code>place</code> to <code>graph.places[near]</code>, and from <code>place</code> to <code>graph.places[here]</code>. Stop when the first is not smaller.</div>
</py-cell>

33 of 40. It is remarkable for so few comparisons, and not good enough to answer customers with.

### Step 2: keep a list

Two collections do the work. `todo` holds notes to go on from, nearest first. `best` is the list: the best `ef` notes so far. A new note gets in only if it can improve the list. The walk ends when the nearest note in `todo` is farther away than the worst on a full list.

<py-cell id="s2-list" title="Step 2 · a list instead of one note" uses="nav_graph">
<script type="text/x-python" data-part="setup">
places, tests = make_notes()
graph = build(places)
</script>
<script type="text/x-python" data-part="starter">
def search(graph, place, ef=10):
    first = (distance(place, graph.places[graph.start]), graph.start)
    seen, todo, best = {graph.start}, [first], [first]
    while todo:
        far, here = heappop(todo)                        # the nearest note that is still open
        if len(best) == ef and ____:                     # it cannot improve a full list. best[-1] is the worst
            break
        for n in graph.links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, graph.places[n])
                if len(best) < ef or ____:               # there is room, or n is better than the worst
                    heappush(todo, (d, n))
                    insort(best, (d, n))                 # keeps the list sorted
                    del best[ef:]                        # and never longer than ef
    return [n for _, n in best], len(seen)

print("hard question, list of 10:", search(graph, (652, 497))[0][:5], "\n")
print("list (ef)   recall@5   compared")
for ef in (5, 10, 20, 40, 300):
    recall, compared = score(graph, tests, ef, search)
    print(f"{ef:9} {recall:10.3f} {compared:10.1f}")
</script>
<script type="text/x-python" data-part="solution">
def search(graph, place, ef=10):
    first = (distance(place, graph.places[graph.start]), graph.start)
    seen, todo, best = {graph.start}, [first], [first]
    while todo:
        far, here = heappop(todo)                        # the nearest note that is still open
        if len(best) == ef and far > best[-1][0]:        # it cannot improve a full list. best[-1] is the worst
            break
        for n in graph.links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, graph.places[n])
                if len(best) < ef or d < best[-1][0]:    # there is room, or n is better than the worst
                    heappush(todo, (d, n))
                    insort(best, (d, n))                 # keeps the list sorted
                    del best[ef:]                        # and never longer than ef
    return [n for _, n in best], len(seen)

print("hard question, list of 10:", search(graph, (652, 497))[0][:5], "\n")
print("list (ef)   recall@5   compared")
for ef in (5, 10, 20, 40, 300):
    recall, compared = score(graph, tests, ef, search)
    print(f"{ef:9} {recall:10.3f} {compared:10.1f}")
</script>
<script type="text/x-python" data-part="check">
_r, _c = score(graph, tests, 10, search)
assert _r > 0.5, f"Recall is only {_r}. Look at the signs: stop when far is LARGER than the worst distance on the list, and take n when d is SMALLER than it. The distance of the worst is best[-1][0]."
assert _c < 100, f"You compare {_c} notes for one question. The walk should stop when the nearest open note is farther than the worst on a full list: far > best[-1][0]."
assert (_r, _c) == (0.92, 45.7), f"A list of 10 gives recall 0.92 for 45.7 comparisons. Yours: {_r} for {_c}. Does the walk stop as soon as far > best[-1][0]?"
assert search(graph, (652, 497))[0][0] == 145, "With a list of 10 the hard question finds note 145."
</script>
<div data-hint>An entry is a pair: distance, note. The worst distance on the list is <code>best[-1][0]</code>.</div>
<div data-hint>First blank: <code>far &gt; best[-1][0]</code>. The second is the same comparison for <code>d</code>, the other way round.</div>
</py-cell>

| List (`ef`) | Recall@5 | Compared |
|---|---|---|
| 5 | 0.905 | 42 |
| 10 | 0.920 | 46 |
| 20 | **1.000** | **57** |
| 40 | 1.000 | 73 |
| 300 | 1.000 | 300 |

The list is a dial between speed and recall, and you turn it for each search, without touching the graph. At `ef` 300 the walk has become an exact search.

### Step 3: where do the links come from?

From the search itself. Notes arrive one after the other. A new note searches for its own place in the graph built so far, and links to the nearest ones it finds. The links go **both ways**.

<py-cell id="s3-add" title="Step 3 · a new note arrives" uses="nav_graph">
<script type="text/x-python" data-part="starter">
def add(graph, note, place, M=3, ef=20):
    near = search(graph, ____, ef)[0] if graph.places else []   # who is near? The first note finds nobody
    graph.places[note] = place
    graph.links[note] = ____                             # the M nearest of them
    for other in list(graph.links[note]):
        ____                                             # and the link back
    if graph.start is None:
        graph.start = note

places, tests = make_notes()
print("links per new note   recall@5   compared   most links on one note")
for M in (1, 3, 8):
    graph = build(places, add=add, M=M)
    recall, compared = score(graph, tests)
    print(f"{M:18} {recall:10} {compared:10} {max(len(l) for l in graph.links.values()):14}")
</script>
<script type="text/x-python" data-part="solution">
def add(graph, note, place, M=3, ef=20):
    near = search(graph, place, ef)[0] if graph.places else []   # who is near? The first note finds nobody
    graph.places[note] = place
    graph.links[note] = near[:M]                         # the M nearest of them
    for other in list(graph.links[note]):
        graph.links[other].append(note)                  # and the link back
    if graph.start is None:
        graph.start = note

places, tests = make_notes()
print("links per new note   recall@5   compared   most links on one note")
for M in (1, 3, 8):
    graph = build(places, add=add, M=M)
    recall, compared = score(graph, tests)
    print(f"{M:18} {recall:10} {compared:10} {max(len(l) for l in graph.links.values()):14}")
</script>
<script type="text/x-python" data-part="check">
_g = build({0: (0, 0), 1: (10, 0), 2: (20, 0), 3: (21, 0)}, add=add, M=1)
assert _g.links[3], "Note 3 has no links. Give it near[:M]."
assert 3 in _g.links[2], f"Note 3 arrived next to note 2, but note 2 does not know it. Its links: {_g.links[2]}. Add the link back: graph.links[other].append(note)."
assert _g.links[3] == [2], f"With M=1 note 3 gets one link of its own, to note 2, the nearest. Yours: {_g.links[3]}. Search at the new note's place and cut the list with near[:M]."
_g = build(places, add=add)
assert _g.links == build(places).links, "The graph with 3 links per note differs from ours. Take the nearest M from the search result, in its order."
</script>
<div data-hint>The new note stands at <code>place</code>. That is also where it looks for company.</div>
<div data-hint><code>near</code> is sorted, nearest first, so the best M are <code>near[:M]</code>. The link back: <code>graph.links[other].append(note)</code>.</div>
</py-cell>

| Links per new note (`M`) | Recall@5, list of 10 | Compared | Most links on one note |
|---|---|---|---|
| 1 | 0.750 | 29 | 9 |
| 3 | 0.920 | 46 | 22 |
| 8 | 1.000 | 76 | 46 |

More links: more roads, fewer dead ends, and more notes to compare at every step. That is all of the build. No training, no clusters computed beforehand, and a new note can be searched as soon as `add` returns. The authors of HNSW describe this ancestor of their index, [[NSW|navigable-graph]], in one sentence: elements are inserted "in random order by bidirectionally connecting them to the M closest neighbors from the previously inserted elements".

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 196" role="img" aria-label="A new note arrives. First it searches for its own place, then it links to the three nearest, and the links go both ways.">
  <circle class="ink hl" cx="160" cy="70" r="16"/>
  <circle class="ink" cx="60" cy="44" r="13"/>
  <circle class="ink" cx="76" cy="112" r="13"/>
  <circle class="ink" cx="262" cy="50" r="13"/>
  <path class="ink" d="M76 50 L142 64 M90 104 L146 80 M248 54 L178 66"/>
  <path class="ink" d="M84 46 L75 49 L82 56 M134 56 L143 64 L132 68"/>
  <text x="140" y="38" font-size="18">new</text>
  <text x="8" y="154" font-size="19">1. search for yourself</text>
  <text x="8" y="182" font-size="19">2. link, both ways</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a limit on links.** The first notes collect many links, and each link costs memory and comparisons. A teammate sets a limit: at most 6 links on a note. If a note has more, it keeps the 6 **nearest**. Every note still makes 3 links when it arrives.

Recall drops. "No problem," says the teammate, "we search with a list of 80 instead of 10."

<predict-q id="b1-p" kind="choice">

What is recall@5 with the limit and a list of 80?

- 1.0: a long list repairs it
- About 0.9
- <span data-correct>Under 0.5</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · keep only the nearest links" uses="nav_graph">
<script type="text/x-python" data-part="starter">
places, tests = make_notes()
print("limit    list   recall@5   compared   reachable from the start")
for limit in (None, 6):
    graph = build(places, most=limit)
    for ef in (10, 80):
        recall, compared = score(graph, tests, ef)
        print(f"{str(limit):5} {ef:7} {recall:10} {compared:10} {len(reachable(graph)):12} of {len(places)}")
</script>
</py-cell>

<div slot="why">

**0.44.** Only 135 of the 300 notes can be reached from note 0. The other 165 are in the graph, they have links, and no walk gets to them. A longer list looks at more of the island it is on. It cannot swim.

The notes come in groups. While the graph was small, notes linked across the gaps, because there was nobody nearer. Later each note found six neighbours in its own group, and the long links were the first to go. They were the bridges. With four other sets of random notes, between 86 and 170 of 300 were reachable.

The limit was not the mistake. The choice of links was. Go deeper keeps the limit, changes one line and gets recall back to 1.0.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: links in one direction.** "Each link is stored twice. If the new note knows its neighbours, that is enough." The line with the link back is removed, which saves half the memory. The rest is your code from step 3.

<predict-q id="b2-p" kind="number" answer="1">

How many of the 300 notes can a search reach?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · no link back" uses="nav_graph">
<script type="text/x-python" data-part="starter">
def add_one_way(graph, note, place, M=3, ef=20):
    near = search(graph, place, ef)[0] if graph.places else []
    graph.places[note] = place
    graph.links[note] = near[:M]                         # and nobody hears about the new note
    if graph.start is None:
        graph.start = note

places, tests = make_notes()
graph = build(places, add=add_one_way)
print("reachable:", len(reachable(graph)), " recall@5, compared:", score(graph, tests))
print("links of note 0:", graph.links[0], "  of note 200:", graph.links[200])
</script>
</py-cell>

<div slot="why">

**One**, the start itself. When note 0 arrived there was nobody to link to, and nobody linked back to it later. So every search begins on note 0 and ends there. Building goes wrong for the same reason: each new note searches from note 0 and finds only note 0.

A note is found because **others** point at it. Its own links help the next search to leave.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 470 170" role="img" aria-label="Two groups of notes with one long link between them. The long link is crossed out. The note in the first group kept its near links only, and the second group became an island.">
  <circle class="ink" cx="44" cy="50" r="10"/><circle class="ink" cx="92" cy="36" r="10"/><circle class="ink" cx="78" cy="84" r="10"/><circle class="ink" cx="128" cy="70" r="10"/>
  <path class="ink" d="M54 47 L82 39 M50 58 L71 76 M87 81 L119 73 M99 43 L121 62"/>
  <circle class="ink hl" cx="352" cy="46" r="10"/><circle class="ink hl" cx="404" cy="38" r="10"/><circle class="ink hl" cx="380" cy="84" r="10"/>
  <path class="ink" d="M362 45 L394 40 M357 55 L374 76 M400 47 L385 75"/>
  <path class="ink no" d="M139 69 L341 48 M228 46 L250 72 M250 46 L228 72"/>
  <text x="176" y="34" font-size="18">the long link</text>
  <text x="420" y="84" font-size="17">island</text>
  <text x="8" y="128" font-size="19">near links find the exact answer</text>
  <text x="8" y="156" font-size="19">long links get you to the right part of town</text>
</svg>
</figure>

## In real models

What lasts:

- **A graph index is a dictionary of links and a walk.** Everything else is about choosing good links and a good place to start.
- **It never says that it missed something.** You find out with an exact search on a sample of questions.
- **A longer list repairs a short-sighted walk. It does not repair a broken graph.** Know which of the two you have.
- **Building is searching.** Every insert is a search plus some links, so inserts are much dearer than in a table.

<right-now checked="2026-12-26">

**From the HNSW paper** (first version of March 2016, last revised in August 2018). <claim-tag kind="documented"></claim-tag> It says of the older one-layer graph that links made early "later become bridges between the network hubs that keep the overall graph connectivity". A **hub** is a note with very many links. It also names the failure of experiment 1, for graphs that link each element only to its closest ones: they have "a possible loss of global connectivity which leads to poor search results" on clustered data. The authors' repair is the rule in Go deeper.

**In tools.** pgvector describes the trade in its README: without an index it "performs exact nearest neighbor search, which provides perfect recall", and an approximate index "trades some recall for speed". hnswlib ships a brute-force index next to the graph for the same reason: "Comparing between HNSW and brute-force results may help with finding the desired HNSW parameters". Neither was run for this lesson.

Sources: [Malkov and Yashunin](https://arxiv.org/abs/1603.09320) · [pgvector: README](https://github.com/pgvector/pgvector) · [hnswlib: testing recall](https://github.com/nmslib/hnswlib/blob/master/TESTING_RECALL.md)

</right-now>

**What to do on Monday.** Take 100 vectors that are stored in your index, and search with each of them. Every one should come back as its own first result (or tie with an exact copy). It needs no labels. A vector that does not find itself is cut off, or the list is too short: Go deeper tells the two apart.

## Go deeper

### The rule that keeps the bridges

Experiment 1 kept the nearest links. The HNSW paper chooses in another way. Go through the candidates, nearest first. Take a candidate only if it is nearer to **you** than to every note you have already chosen. If it is nearer to one of those, you can reach it through that one, and a direct link would be wasted.

An example to do by hand. You stand at (0, 0). A is at (10, 0), B at (12, 0), C at (0, 15). A is taken. B is 12 from you and 2 from A: skip it. C is 15 from you and 18 from A: take it. "The two nearest" would have been A and B, both in the same direction.

<py-cell id="d1-spread" title="Exercise · links in different directions" uses="nav_graph">
<script type="text/x-python" data-part="starter">
def spread(graph, place, notes, most):
    chosen = []
    for n in nearest_links(graph, place, notes, len(notes)):         # all of them, nearest first
        d = distance(place, graph.places[n])
        if len(chosen) < most and all(____ for c in chosen):         # n is nearer to place than to c
            chosen.append(n)
    return chosen

places, tests = make_notes()
for name, rule in (("nearest", nearest_links), ("spread", spread)):
    graph = build(places, most=6, choose=rule)
    print(f"{name:8} reachable: {len(reachable(graph))}   recall@5, compared: {score(graph, tests)}   links: {sum(map(len, graph.links.values()))}")
</script>
<script type="text/x-python" data-part="solution">
def spread(graph, place, notes, most):
    chosen = []
    for n in nearest_links(graph, place, notes, len(notes)):         # all of them, nearest first
        d = distance(place, graph.places[n])
        if len(chosen) < most and all(d < distance(graph.places[c], graph.places[n]) for c in chosen):
            chosen.append(n)
    return chosen

places, tests = make_notes()
for name, rule in (("nearest", nearest_links), ("spread", spread)):
    graph = build(places, most=6, choose=rule)
    print(f"{name:8} reachable: {len(reachable(graph))}   recall@5, compared: {score(graph, tests)}   links: {sum(map(len, graph.links.values()))}")
</script>
<script type="text/x-python" data-part="check">
_g = Graph(); _g.places = {1: (10, 0), 2: (12, 0), 3: (0, 15)}
_got = spread(_g, (0, 0), [3, 2, 1], 2)
assert _got != [1, 2], "You took A and B, the two nearest. B is 2 away from A and 12 from you, so A already leads there. Compare d with the distance between c and n."
assert _got == [1, 3], f"From (0, 0) the rule takes note 1, skips note 2 and takes note 3. Yours: {_got}. Keep n only if d is SMALLER than its distance to every chosen note."
assert len(spread(_g, (0, 0), [3, 2, 1], 1)) == 1, "Never return more than most notes."
</script>
<div data-hint>Two distances: <code>d</code>, from n to you, and the distance from n to c.</div>
<div data-hint><code>distance(graph.places[c], graph.places[n])</code> must be larger than <code>d</code>.</div>
</py-cell>

| At most 6 links, keep | Reachable | Recall@5, list of 10 | Compared | Links stored |
|---|---|---|---|---|
| the nearest | 135 | 0.435 | 39 | 1,426 |
| **spread out** | **300** | **1.000** | **45** | **1,171** |
| no limit at all (step 3) | 300 | 0.920 | 46 | 1,788 |

Fewer links than the graph without a limit, and better recall. With the four other sets of notes all 300 were reachable every time, too. A group far away is a direction of its own, so the bridge survives: nobody you have chosen is nearer to it than you are.

Why are fewer links stored than with "the nearest"? Because 6 is a limit, not a target. The nearest rule fills every place it can. The spread rule leaves a place empty when no candidate that is left passes the test, both when a note arrives (it may get fewer than 3 links) and when a full note is cut back. A link that another chosen note already covers is not stored at all.

[Updates and deletes](#/l/9-rag/updates-and-deletes) starts from this graph and takes notes out of it.

### A health check without labels

`reachable` needs the whole graph in memory. From outside, you can only search. Write the Monday check.

<py-cell id="d2-health" title="Exercise · which notes cannot find themselves?" uses="nav_graph">
<script type="text/x-python" data-part="starter">
def not_found(graph, ef=10):
    """Every note is asked for at its own place. Returns those that are not the first result."""
    return [n for n, place in graph.places.items() if ____]

places, tests = make_notes()
for name, options in (("no limit", {}), ("6 nearest", {"most": 6}), ("6 spread out", {"most": 6, "choose": spread_links})):
    graph = build(places, **options)
    print(f"{name:13} not found: {len(not_found(graph)):3}   cut off from the start: {300 - len(reachable(graph))}")
</script>
<script type="text/x-python" data-part="solution">
def not_found(graph, ef=10):
    """Every note is asked for at its own place. Returns those that are not the first result."""
    return [n for n, place in graph.places.items() if search(graph, place, ef)[0][0] != n]

places, tests = make_notes()
for name, options in (("no limit", {}), ("6 nearest", {"most": 6}), ("6 spread out", {"most": 6, "choose": spread_links})):
    graph = build(places, **options)
    print(f"{name:13} not found: {len(not_found(graph)):3}   cut off from the start: {300 - len(reachable(graph))}")
</script>
<script type="text/x-python" data-part="check">
_g = build({0: (0, 0), 1: (10, 0), 2: (20, 0), 3: (30, 0)})
assert not_found(_g) == [], f"In this small graph every note finds itself. Yours reports {not_found(_g)}. The search returns (notes, compared): take the first of the notes, [0][0], and compare it with n."
_g.links = {0: [1], 1: [0], 2: [3], 3: [2]}
assert not_found(_g) == [2, 3], f"Notes 2 and 3 are linked only to each other, so no search finds them. Yours reports {not_found(_g)}. Search with ef, and compare the first result with n."
</script>
<div data-hint><code>search(graph, place, ef)</code> returns two things. The notes are the first.</div>
<div data-hint>The best result is <code>search(graph, place, ef)[0][0]</code>. It should be <code>n</code>.</div>
</py-cell>

The number has two possible causes, and a longer list tells them apart. In the broken graph 165 notes do not find themselves, with a list of 10 and also with a list of 40: they are cut off. In the graph without a limit 12 are missing with a list of 10, 8 with a list of 20 and none with 40. Every one of those can be reached, and the walk stopped too early. With the spread-out links nobody is missing.

### Where the long links come from

<py-cell id="d3-ages" title="Try it · links by the time of arrival" uses="nav_graph">
<script type="text/x-python" data-part="starter">
places, tests = make_notes()
graph = build(places)
print("arrived      mean length of its own links   links it has now")
for first, last in ((1, 20), (20, 60), (60, 150), (150, 300)):
    own = [distance(places[n], places[o]) ** 0.5 for n in range(first, last) for o in graph.links[n] if o < n]
    now = sum(len(graph.links[n]) for n in range(first, last)) / (last - first)
    print(f"{first:3} to {last - 1:3} {sum(own) / len(own):20.0f} {now:26.1f}")
</script>
</py-cell>

Nobody planned any long links. The first 19 notes after the start linked over a mean distance of 281, because the map was empty and the nearest note was far away. The last 150 linked over 35. The early ones also have the most links now, 14.2 on average against 3.8. So a walk that starts on an old note takes long steps first and short steps later, as you do with a motorway and then side streets.

It depends on the order of arrival. Let the notes come from left to right instead of mixed.

<py-cell id="d4-order" title="Try it · notes that arrive in order" uses="nav_graph">
<script type="text/x-python" data-part="starter">
places, tests = make_notes()
in_order = {n: places[n] for n in sorted(places, key=lambda n: places[n])}      # from left to right
for name, notes in (("mixed", places), ("left to right", in_order)):
    graph = build(notes)
    steps = sum(len(greedy(graph, q)[2]) - 1 for q in tests) / len(tests)
    print(f"{name:14} steps of the simple walk: {steps:.1f}   recall@5, compared with a list of 20: {score(graph, tests, 20)}")
</script>
</py-cell>

Nine steps instead of three, and recall 0.93 instead of 1.0 for a list of 20. Each new note already has close neighbours, the notes that arrived just before it. The map around it is never empty, so nobody ever needs a long link. Real imports arrive in order all the time: by date, by customer, by product line. The paper asks for random order for this older graph, and says that HNSW does not need the shuffle. How it manages without is the next lesson.

### What happens when the collection grows

<py-cell id="d5-grow" title="Try it · ten times as many notes" uses="nav_graph">
<script type="text/x-python" data-part="starter">
print("notes   recall@5, compared (list of 20)   most links on one note")
for count in (100, 300, 1000):
    places, tests = make_notes(count)
    graph = build(places)
    print(f"{count:5}   {score(graph, tests, 20)} {max(map(len, graph.links.values())):22}")
</script>
</py-cell>

From 100 to 1,000 notes, ten times as many, the comparisons go from 43 to 75. The script of this lesson also builds 3,000: 86 comparisons, and an exact search would need 3,000. This slow growth is why graphs are worth the trouble. Recall did not stay at 1.0, though: it was 1.0 at 100 and at 300 notes, and 0.975 at 1,000 with the same list. A setting that was right for a small collection has to be checked again for a large one.

The hub grows as well, from 19 links at 100 notes to 29 at 3,000. The paper gives this as the weak point of the one-layer graph: the walk tends to pass the same hubs, their link lists get longer, and all of those links are compared.

### Why the walk works at all

There is a graph on which the greedy walk is always right. It is called the Delaunay graph: draw around each note the area that is nearest to it, and link two notes when their areas touch. In a plane this needs about six links per note. With hundreds of numbers per vector, each area touches a huge number of others, so nobody builds it. Every practical graph index is a cheap approximation of it, and the list repairs the difference. That is the reason for recall below 1: a few of the links that a perfect walk would need are not there.

### Common bugs

| What you see | Likely cause |
|---|---|
| Recall is low and does not move when `ef` goes up | Parts of the graph are cut off. Rebuild with a better link rule, do not raise `ef` |
| Recall is low and rises with `ef` | Ordinary short-sightedness. Pay with a longer list, or with more links |
| Good recall in the test, bad after the big import | The import came in sorted order, or the settings were chosen for a smaller collection |
| Results are near, and never the best ones | The index measures with another distance than the embedding model was made for. See [semantic search](#/l/9-rag/semantic-search) |
| Fewer results than asked for | The list was shorter than k. `ef` must be at least k |

### Interview questions

**How does a graph index find a near vector without looking at all of them?** Each vector is linked to a few others, mostly near ones. A search starts at a fixed vector and always goes on from the nearest one it knows. It ends when nothing open can improve its list.

**Greedy search got stuck. What are your options?** A longer list for this search. More links per node, which means a new build. A better rule for choosing links. The first is a query setting, the others are properties of the index.

**Why are the links stored in both directions?** A node is found through links that point at it. Without the link back, a new node is invisible.

**Recall is 0.6 and the team raises `ef` from 50 to 500. Nothing changes. What now?** The missing nodes are not reachable. Search for stored vectors with themselves: misses that stay when `ef` goes up prove it. Then rebuild, and look at how links are chosen and in which order the data came.

### Harder exercises

1. Start the walk at a random note instead of note 0. Does the number of comparisons go up? Then try the note with the most links.
2. Run the greedy walk from three different starts and take the best answer. Compare its recall and its cost with one search and a list.
3. In the import from left to right, use `spread_links` with a limit of 6 and a list of 20. How much of the damage does the rule repair? (Ours went from 0.93 back to 1.0.)

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

When does the greedy walk stop, and why can that be the wrong place?

<div slot="answer">

It stops when no linked note is nearer to the question than the one it stands on. A nearer note may exist without a link from there: a local minimum. The search itself cannot notice it.

</div>
</recall-q>
<recall-q id="r2">

What does the list length `ef` repair, and what can it never repair?

<div slot="answer">

It repairs a walk that stops too early: in the lesson recall went from 0.905 to 1.0 when the list grew from 5 to 20. It cannot reach notes that are cut off from the start: with a list of 80 recall was still 0.44.

</div>
</recall-q>
<recall-q id="r3">

A note may keep only 6 links. Which rule keeps the graph in one piece?

<div slot="answer">

Go through the candidates, nearest first, and take one only if it is nearer to you than to every note already chosen. This gives links in different directions and keeps the bridges between groups. Keeping the nearest 6 cut off 165 of 300 notes.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hnsw-paper,hnswlib-testing-recall"></res-list>
