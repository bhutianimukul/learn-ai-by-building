---
id: 9-rag/hnsw-2-layers-and-recall
title: HNSW 2: layers, and speed against recall
build: Stack graphs into a complete small HNSW index. Then turn its three settings, draw recall against cost, and pick the cheapest setting that is good enough.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors", "python-comprehensions"]
widget: hnsw-2-layers-and-recall
sources:
  - Malkov and Yashunin, Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs | https://arxiv.org/abs/1603.09320 | 2016-03-30, revised 2018-08-14
  - Munyampirwa and others, Down with the Hierarchy | https://arxiv.org/abs/2412.01940 | 2024-12-02, revised 2025-07-03
  - hnswlib, Algorithm parameters | https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md | opened 2026-12-26
  - pgvector README | https://github.com/pgvector/pgvector | opened 2026-12-26
  - Qdrant, Indexing | https://qdrant.tech/documentation/concepts/indexing/ | opened 2026-12-26
  - FAISS wiki, Guidelines to choose an index | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index | opened 2026-12-26
---

`CREATE INDEX … WITH (m = 16, ef_construction = 64)`. Somebody copied this line into your schema a year ago. Searches are fast, and nobody knows what share of the right answers they return. In this lesson you build the index behind the line, with all its layers. Then you turn each of its settings and see which one costs what, so that you can choose them yourself.

### What runs on this page

- **400 invented notes**, in two versions. With two numbers each they lie on a map, and you can see the layers. With 16 numbers each a search makes mistakes, and you can measure recall.
- **A complete small HNSW index in plain Python**, always with the same random numbers. hnswlib, FAISS and the databases are not run here.
- **We count compared notes.** That number is the same on every machine. Where a time appears, it is the time on yours.
- [HNSW 1](#/l/9-rag/hnsw-1-the-graph) builds one graph and walks on it. If you skipped it: a note is linked to a few near ones, and a search goes from note to note towards the question. The walk is supplied here.

## Predict

[[HNSW|hnsw]] puts several graphs on top of each other. All notes are on the bottom layer. For each note, chance decides how high it goes. With the setting `M` = 8, one note in eight also stands on layer 1, and of those one in eight also on layer 2.

<predict-q id="p-top" kind="number" answer="4" tolerance="3">

There are 400 notes. How many stand on layer 2?

<div slot="reveal">

**4** in our index. You would expect 400 / 8 / 8, which is about 6, and chance gave 4. Layer 1 has 44, and 50 were expected.

So the upper layers are tiny. All of them together hold 48 entries more than the bottom alone.

</div>
</predict-q>

## Play

Each point is one setting, measured with the same 40 questions. Up is better, left is cheaper. The yellow point is yours.

1. Change **ef** and watch the point move along the line. No new index is built.
2. Set **M** to 4, then to 16. Which one gives you more for the same cost?
3. Set **M** to 4 and **ef_build** to 4. Now try to reach recall 1.0 with ef alone.

<recall-lab id="rl"></recall-lab>

The player sends one question down through the layers. It uses your settings, on the notes of the map.

<flow-player flow="down-the-layers" input-from="#rl" title="One question, from the top layer to the bottom"></flow-player>

## The idea

A walk on one layer has two jobs. First it crosses the map to the right area. Then it looks around carefully. Short links are good for the second job and bad for the first.

HNSW separates the jobs. The top layer has a handful of notes, so its links are long. You walk there until nothing is nearer, step down to the same note on the layer below, and go on. At the bottom you are already in the right area, and there the careful walk begins.

You know this idea from a [[skip list|skip-list]]: a sorted linked list with express lanes on top, where chance decides which entries get a lane. HNSW is a skip list in which each lane is a graph.

<figure class="hand-note">
<svg viewBox="0 0 470 226" role="img" aria-label="Three layers. The top has 4 notes, the middle 44, the bottom 400. The search makes a long step on top, a shorter one in the middle, and looks around at the bottom with a list.">
  <path class="ink" d="M20 44 L300 44 M20 108 L300 108 M20 172 L300 172"/>
  <circle class="ink" cx="50" cy="44" r="7"/><circle class="ink" cx="190" cy="44" r="7"/>
  <path class="ink hl" d="M58 38 C96 16 146 16 182 38 M190 52 L190 100"/>
  <circle class="ink" cx="50" cy="108" r="5"/><circle class="ink" cx="120" cy="108" r="5"/><circle class="ink" cx="190" cy="108" r="5"/><circle class="ink" cx="246" cy="108" r="5"/>
  <path class="ink hl" d="M196 102 C212 90 228 90 242 102 M246 114 L246 164"/>
  <circle class="ink" cx="50" cy="172" r="3"/><circle class="ink" cx="84" cy="172" r="3"/><circle class="ink" cx="120" cy="172" r="3"/><circle class="ink" cx="156" cy="172" r="3"/><circle class="ink" cx="190" cy="172" r="3"/><circle class="ink" cx="224" cy="172" r="3"/><circle class="ink" cx="246" cy="172" r="3"/><circle class="ink" cx="268" cy="172" r="3"/><circle class="ink" cx="288" cy="172" r="3"/>
  <path class="ink hl" d="M214 186 C232 194 262 194 292 185"/>
  <text x="318" y="50" font-size="18">4 notes, list of 1</text>
  <text x="318" y="114" font-size="18">44 notes, list of 1</text>
  <text x="318" y="178" font-size="18">all 400, list of ef</text>
  <text x="20" y="218" font-size="19">far first, careful last</text>
</svg>
</figure>

Three settings belong to it:

- **`M`**: how many links a new note makes on each layer. A property of the index.
- **`ef_build`**, in most tools [[ef_construction|ef-construction]]: how long the list is while a new note looks for its neighbours. Also a property of the index.
- **`ef`**: how long the list is during a search. You can change it for every query.

<predict-q id="p-which" kind="choice">

It is Friday, and recall has to go up today, without a new index. Which setting do you turn?

- `M`
- `ef_build`
- <span data-correct>`ef`</span>

<div slot="reveal">

**`ef`.** The other two were used when the links were made. To change them you build the index again, which takes hours for a large collection. Whether `ef` alone is enough is the question of experiment 2.

</div>
</predict-q>

## Code along

Already loaded: `make_notes(400)` returns the places, 40 test questions and one random number per note, its **draw**. `walk(index, layer, start, place, ef)` is the walk of the last lesson on one layer. It returns the notes it found, nearest first, and how many it compared.

### Step 1: how high does a note stand?

A draw is a random number between 0 and 1. A draw below 1/8 happens for one note in eight, a draw below 1/64 for one in 64. So count how many times you can multiply the draw by `M` before it passes 1. A logarithm does that: −ln(draw) / ln(M), rounded down.

<py-cell id="s1-level" title="Step 1 · a level by chance" uses="layered_index">
<script type="text/x-python" data-part="starter">
def level_of(draw, M):
    return ____                                          # a whole number: 0 for most notes

places, tests, draws = make_notes(400)
for M in (4, 8, 16):
    levels = [level_of(d, M) for d in draws]
    print(f"M = {M:2}   notes on layer 0, 1, 2 ...:", [sum(l >= layer for l in levels) for layer in range(max(levels) + 1)])
</script>
<script type="text/x-python" data-part="solution">
def level_of(draw, M):
    return int(-log(draw) / log(M))                      # a whole number: 0 for most notes

places, tests, draws = make_notes(400)
for M in (4, 8, 16):
    levels = [level_of(d, M) for d in draws]
    print(f"M = {M:2}   notes on layer 0, 1, 2 ...:", [sum(l >= layer for l in levels) for layer in range(max(levels) + 1)])
</script>
<script type="text/x-python" data-part="check">
_got = [level_of(d, 8) for d in (0.9, 0.5, 0.13, 0.12, 0.016, 0.015)]
assert all(isinstance(g, int) for g in _got), f"A level is a whole number, rounded down: int(...). Yours: {_got}."
assert min(_got) >= 0, f"A level is never below 0. log(draw) is negative, so put a minus in front. Yours: {_got}."
assert _got == [0, 0, 0, 1, 1, 2], f"With M = 8: a draw below 1/8 = 0.125 reaches layer 1, below 1/64 = 0.0156 layer 2. Draws 0.9, 0.5, 0.13, 0.12, 0.016, 0.015 give 0, 0, 0, 1, 1, 2. Yours: {_got}."
</script>
<div data-hint><code>log</code> is already imported. <code>log(draw)</code> is negative for a draw below 1.</div>
<div data-hint>Divide by <code>log(M)</code>, then cut off the decimals with <code>int</code>.</div>
</py-cell>

No coordination and no rebalancing: the level is decided once, when the note arrives, and knows nothing about where the note lies.

### Step 2: the way down

On each upper layer a walk with a list of 1 is enough. It only has to find a good place to step down. The list of `ef` is for the bottom.

<py-cell id="s2-down" title="Step 2 · from the top layer to the bottom" uses="layered_index">
<script type="text/x-python" data-part="starter">
def search(index, place, ef=10):
    here, compared = index.start, 0
    for layer in range(len(index.layers) - 1, 0, -1):    # from the top down to layer 1
        found, cost = walk(index, layer, here, place, 1)
        print_step(layer, here, found, cost)
        here = ____                                      # where does the next layer begin?
        compared += cost
    found, cost = walk(index, 0, here, place, ____)      # the careful walk
    print_step(0, here, found, cost)
    return found, compared + cost

def print_step(layer, here, found, cost):
    if talk:
        print(f"layer {layer} ({len(index.layers[layer]):3} notes): from {here:3} to {found[0]:3}, {cost} compared")

places, tests, draws = make_notes(400)
index, talk = build(places, draws), True
print("results, compared:", search(index, tests[0]))
talk = False
print("recall@5, compared:", score(index, tests, 10, search))
</script>
<script type="text/x-python" data-part="solution">
def search(index, place, ef=10):
    here, compared = index.start, 0
    for layer in range(len(index.layers) - 1, 0, -1):    # from the top down to layer 1
        found, cost = walk(index, layer, here, place, 1)
        print_step(layer, here, found, cost)
        here = found[0]                                  # where does the next layer begin?
        compared += cost
    found, cost = walk(index, 0, here, place, ef)        # the careful walk
    print_step(0, here, found, cost)
    return found, compared + cost

def print_step(layer, here, found, cost):
    if talk:
        print(f"layer {layer} ({len(index.layers[layer]):3} notes): from {here:3} to {found[0]:3}, {cost} compared")

places, tests, draws = make_notes(400)
index, talk = build(places, draws), True
print("results, compared:", search(index, tests[0]))
talk = False
print("recall@5, compared:", score(index, tests, 10, search))
</script>
<script type="text/x-python" data-part="check">
_found, _compared = search(index, tests[0])
assert len(_found) == 10, f"The search was asked for a list of 10 and returned {len(_found)}. The walk on layer 0 gets ef."
_layer1 = walk(index, 1, walk(index, 2, index.start, tests[0], 1)[0][0], tests[0], 1)
_want = walk(index, 0, _layer1[0][0], tests[0], 10)[1] + _layer1[1] + walk(index, 2, index.start, tests[0], 1)[1]
assert _compared == _want, f"This search should compare {_want} notes, yours {_compared}. Each layer begins where the layer above ended, at the nearest note it found: found[0]. And the costs of all layers are added."
assert score(index, tests, 10, search) == (1.0, 44.1), f"Expected recall 1.0 for 44.1 comparisons. Yours: {score(index, tests, 10, search)}."
</script>
<div data-hint><code>found</code> is a list, nearest first.</div>
<div data-hint>The next layer starts at <code>found[0]</code>. Every note of a layer also exists on the layer below.</div>
</py-cell>

### Step 3: a new note moves in

Inserting is a search with one difference. Above its own level the new note only passes through. From its level down it stays, and is linked on each layer.

`spread_links` picks links in different directions, and `connect` stores them both ways. A full note keeps its best: at most `M` on the upper layers and `2 * M` at the bottom.

<py-cell id="s3-add" title="Step 3 · the complete build" uses="layered_index">
<script type="text/x-python" data-part="starter">
def add(index, note, place, level):
    index.places[note] = place
    here, top = index.start, len(index.layers) - 1
    for layer in range(top, -1, -1):
        if ____:                                         # this layer is above the note: only pass through
            here = walk(index, layer, here, place, 1)[0][0]
        else:
            near = walk(index, layer, here, place, index.ef_build)[0]
            here = near[0]
            connect(index, layer, note, spread_links(index, place, near, index.M))
    for _ in range(top, level):                          # higher than everybody: open new layers
        index.layers.append({note: []})
        ____                                             # searches must begin on the top layer

places, tests, draws = make_notes(400)
index = build(places, draws, add=add)
print("notes per layer:", [len(layer) for layer in index.layers], "  searches start at note", index.start)
print("recall@5, compared:", score(index, tests))
</script>
<script type="text/x-python" data-part="solution">
def add(index, note, place, level):
    index.places[note] = place
    here, top = index.start, len(index.layers) - 1
    for layer in range(top, -1, -1):
        if layer > level:                                # this layer is above the note: only pass through
            here = walk(index, layer, here, place, 1)[0][0]
        else:
            near = walk(index, layer, here, place, index.ef_build)[0]
            here = near[0]
            connect(index, layer, note, spread_links(index, place, near, index.M))
    for _ in range(top, level):                          # higher than everybody: open new layers
        index.layers.append({note: []})
        index.start = note                               # searches must begin on the top layer

places, tests, draws = make_notes(400)
index = build(places, draws, add=add)
print("notes per layer:", [len(layer) for layer in index.layers], "  searches start at note", index.start)
print("recall@5, compared:", score(index, tests))
</script>
<script type="text/x-python" data-part="check">
_i = Index(M=4)
for _n, _l in ((0, 0), (1, 2), (2, 1), (3, 0)):
    add(_i, _n, (_n * 10, 0), _l)
assert _i.start == 1, f"Note 1 has the highest level, so every search must begin there. Yours begins at {_i.start}. Set index.start when a new layer is opened."
assert [sorted(l) for l in _i.layers] == [[0, 1, 2, 3], [1, 2], [1]], f"Levels 0, 2, 1, 0 for the notes 0 to 3 put all four on layer 0, notes 1 and 2 on layer 1, and note 1 on layer 2. Yours: {[sorted(l) for l in _i.layers]}. Pass through only while layer > level."
_mine, _ours = build(places, draws, add=add), build(places, draws)
assert _mine.layers == _ours.layers and _mine.start == _ours.start, "The links differ from ours. Look at the condition: a note is linked on its own level too."
</script>
<div data-hint>A note of level 1 stands on layers 0 and 1. On which layers does it only pass through?</div>
<div data-hint>When the note opens a new top layer, it is the only note there: <code>index.start = note</code>.</div>
</py-cell>

That is the whole index: the insert and the search of the HNSW paper, without its speed tricks.

### Step 4: turn the dial

Now the notes with 16 numbers, where the search does miss. Every point has two sides: recall, and what it costs. Among all points that are good enough, take the cheapest.

`M` and `EF_BUILD` are yours to change. Run the cell again after each change.

<py-cell id="s4-dial" title="Step 4 · recall against cost, with your settings" uses="layered_index">
<script type="text/x-python" data-part="setup">
from time import perf_counter
</script>
<script type="text/x-python" data-part="starter">
M, EF_BUILD, TARGET = 8, 40, 0.99

def cheapest(rows, target):
    """rows: (ef, recall, compared). The cheapest one that reaches the target, or None."""
    good = [row for row in rows if ____]
    return min(good, key=lambda row: ____) if good else None

places, tests, draws = make_notes(400, dim=16)
index = build(places, draws, M=M, ef_build=EF_BUILD)
rows = []
print("  ef   recall@5   compared of 400")
for ef in (5, 10, 20, 40):
    recall, compared = score(index, tests, ef)
    rows.append((ef, recall, compared))
    print(f"{ef:4} {recall:10.3f} {compared:10.1f}   " + "#" * round(compared / 4))
print("\ncheapest with recall", TARGET, "->", cheapest(rows, TARGET))

for name, run in (("index, ef 10", lambda q: search(index, q)), ("every note", lambda q: exact(index, q))):
    start = perf_counter()
    for q in tests:
        run(q)
    print(f"{name:13} {(perf_counter() - start) / 40 * 1000:.2f} ms per question, on your machine")
</script>
<script type="text/x-python" data-part="solution">
M, EF_BUILD, TARGET = 8, 40, 0.99

def cheapest(rows, target):
    """rows: (ef, recall, compared). The cheapest one that reaches the target, or None."""
    good = [row for row in rows if row[1] >= target]
    return min(good, key=lambda row: row[2]) if good else None

places, tests, draws = make_notes(400, dim=16)
index = build(places, draws, M=M, ef_build=EF_BUILD)
rows = []
print("  ef   recall@5   compared of 400")
for ef in (5, 10, 20, 40):
    recall, compared = score(index, tests, ef)
    rows.append((ef, recall, compared))
    print(f"{ef:4} {recall:10.3f} {compared:10.1f}   " + "#" * round(compared / 4))
print("\ncheapest with recall", TARGET, "->", cheapest(rows, TARGET))

for name, run in (("index, ef 10", lambda q: search(index, q)), ("every note", lambda q: exact(index, q))):
    start = perf_counter()
    for q in tests:
        run(q)
    print(f"{name:13} {(perf_counter() - start) / 40 * 1000:.2f} ms per question, on your machine")
</script>
<script type="text/x-python" data-part="check">
_rows = [(5, 0.90, 80), (10, 0.95, 60), (20, 0.99, 70), (40, 1.0, 100)]
assert cheapest(_rows, 0.995) == (40, 1.0, 100), "Only the last row reaches 0.995."
assert cheapest(_rows, 0.95) == (10, 0.95, 60), f"For a target of 0.95 the rows with 0.95, 0.99 and 1.0 are good enough (0.95 itself counts), and the one with 60 comparisons is the cheapest. Yours: {cheapest(_rows, 0.95)}."
assert cheapest(_rows, 0.9) == (10, 0.95, 60), f"For 0.9 all rows are good enough. The cheapest compares 60, not the one with the smallest ef. Yours: {cheapest(_rows, 0.9)}."
assert cheapest(_rows[:2], 0.99) is None, "No row reaches the target: return None."
</script>
<div data-hint>A row has three parts: <code>row[0]</code> is ef, <code>row[1]</code> recall, <code>row[2]</code> the cost.</div>
<div data-hint>Good enough: <code>row[1] &gt;= target</code>. Cheapest: the smallest <code>row[2]</code>.</div>
</py-cell>

All with `ef_build` 40. Each cell: recall@5, and the notes compared.

| | ef 5 | ef 10 | ef 20 | ef 40 | Links stored |
|---|---|---|---|---|---|
| **M = 4** | 0.885 · 46 | 0.955 · 57 | 0.995 · 69 | 1.000 · 82 | 2,538 |
| **M = 8** | 0.950 · 56 | **0.995 · 68** | 1.000 · 81 | 1.000 · 100 | 3,430 |
| **M = 16** | 0.950 · 57 | 0.995 · 69 | 1.000 · 84 | 1.000 · 105 | 3,574 |

Read it as an engineer. The first steps are cheap: from ef 5 to 10, M = 4 gets 0.07 more recall for 11 comparisons. At the end you pay for nothing: with M = 8, 19 more comparisons from ef 20 to 40. And M = 16 gives no more than M = 8 here: only 400 notes, and `spread_links` already threw most candidates away.

About the time: on an Apple M2 with Python 3.14, one run took 0.27 ms per question with the index and 1.11 ms with every note. Six times fewer comparisons, four times faster. The walk has work of its own: the list, the queue, jumping around in memory.

<figure class="hand-note">
<svg viewBox="0 0 470 200" role="img" aria-label="A curve that rises steeply and then becomes flat. The good place is the knee: 0.995 for 68 comparisons. Farther right you pay 32 more for almost nothing.">
  <path class="ink" d="M40 16 L40 150 L330 150"/>
  <path class="ink" d="M62 126 C76 60 104 36 150 32 C210 28 270 28 322 28"/>
  <circle class="ink hl" cx="122" cy="39" r="11"/>
  <text x="54" y="18" font-size="17" class="soft">recall</text>
  <text x="270" y="172" font-size="17" class="soft">compared</text>
  <text x="140" y="70" font-size="19">ef 10: 0.995 for 68</text>
  <text x="190" y="108" font-size="18" class="soft">from here on you pay</text>
  <text x="190" y="130" font-size="18" class="soft">and get almost nothing</text>
  <text x="8" y="194" font-size="19">pick the target first, then the cheapest point</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: no upper layers.** The bottom layer has all notes and all short links. Set every level to 0, and search there directly, from the first note. We do it on the map, with 200 and with 800 notes.

<predict-q id="b1-p" kind="choice">

What changes at 800 notes?

- Recall falls below 0.9
- <span data-correct>Recall stays, and each search compares more</span>
- Nothing

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one layer only" uses="layered_index">
<script type="text/x-python" data-part="starter">
print("notes   recall@5, compared: with layers    one layer")
for count in (200, 800):
    places, tests, draws = make_notes(count)
    layers = build(places, draws)
    flat = build(places, draws, level_of=lambda draw, M: 0)
    print(f"{count:5} {str(score(layers, tests)):>33} {str(score(flat, tests)):>14}")
</script>
</py-cell>

<div slot="why">

At 200 notes the layers **cost** a little: 43 compared against 40. At 800 they save: 49 against 63. The script of this lesson goes on to 3,200 notes: 60 against 120. Recall is 1.0 every time.

| Notes | With layers | One layer |
|---|---|---|
| 200 | 43 | 40 |
| 800 | 49 | 63 |
| 3,200 | 60 | 120 |

Each time the collection grows four times, the layered search adds only about 11 comparisons at most. The single layer has to cross the map with short steps, and the map has more and more of them. So the layers do not make the answer better. They keep the **way** short when the collection grows.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a cheap build.** Building takes too long. Someone sets `ef_build` to 4: each new note looks at a list of 4 only. "If recall suffers, we raise `ef` in the search." We use M = 4 and the 16 numbers.

<predict-q id="b2-p" kind="number" answer="0.725" tolerance="0.08">

With `ef_build` 40, recall reaches 1.0 at ef 40. What does the cheap index reach with ef **160**?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · saving at the build" uses="layered_index">
<script type="text/x-python" data-part="starter">
places, tests, draws = make_notes(400, dim=16)
print("ef_build   recall@5, compared: ef 10          ef 40          ef 160")
for ef_build in (4, 40):
    index = build(places, draws, M=4, ef_build=ef_build)
    print(f"{ef_build:8}  ", "".join(f"{str(score(index, tests, ef)):>16}" for ef in (10, 40, 160)))
</script>
</py-cell>

<div slot="why">

**0.725**, for 161 comparisons. The good index has 1.0 for half of that. A new note that looks around badly gets bad links, and it keeps them. Later notes search over these links and get bad ones as well. A longer list in the search walks farther over the same bad roads.

The size of the damage is luck. With four other sets of notes the cheap index ended between 0.825 and 1.0 at ef 160, and the good one had 1.0 at ef 40 every time.

It did save something: the cheap build computed about 18,000 distances, the good one about 74,000. You pay for a build once. You pay for a bad one with every search.

</div>
</break-it>

## In real models

What lasts:

- **Three dials, two moments.** `M` and `ef_construction` are decided at build time. `ef` can be set per query.
- **Recall is a number you choose, not one you get.** Choose the target first, then look for the cheapest setting.
- **The defaults know nothing about your data.** They are a place to start measuring.
- **A setting ages.** The same `ef` finds less when the collection has grown. Measure again.

<right-now checked="2026-12-26">

**The same dials in four tools.** Read in their documentation and source on 26 December 2026. None was run for this lesson. <claim-tag kind="documented"></claim-tag>

| | M | While building | While searching |
|---|---|---|---|
| **pgvector** | `m`, 16 | `ef_construction`, 64 | `hnsw.ef_search`, 40 |
| **Qdrant** | `m`, 16 | `ef_construct`, 100 | `ef`, "by default is equal to ef_construct" |
| **hnswlib** (Python) | `M`, 16 | `ef_construction`, 200 | `set_ef`, 10 at the start |
| **FAISS** | `M`, you choose | `efConstruction`, 40 | `efSearch`, 16 |

- **ef and k.** hnswlib: `ef` "cannot be set lower than the number of queried nearest neighbors". In pgvector 0.8.7, results "are limited by the size of the dynamic candidate list", 40 by default. So `LIMIT 100` could return 40 rows. A **scan that goes on** reads further into the index when the first list does not give enough rows. pgvector calls it an iterative index scan, and from version 1.0 it is on by default for HNSW. A [filter in the query](#/l/9-rag/metadata-filtering) is another cause of missing rows.
- **Was the build good enough?** hnswlib's own test: search for M neighbours with `ef` = `ef_construction`. "If the recall is lower than 0.9, than there is room for improvement."
- **How large should M be?** hnswlib: 12 to 48 "is ok for the most of the use cases", and more, such as 48 to 64, for vectors with many numbers when recall must be high. No exact line for "many" is drawn here. An embedding of 1,536 numbers is on the many side: longer than the 1,024 that the memory exercise below calls long, and far from our 16.

Sources: [pgvector](https://github.com/pgvector/pgvector) · [Qdrant: indexing](https://qdrant.tech/documentation/concepts/indexing/) · [hnswlib: parameters](https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md) · [FAISS: HNSW.h](https://github.com/facebookresearch/faiss/blob/main/faiss/impl/HNSW.h)

</right-now>

**What to do on Monday.** Take 100 real questions. Get the exact answers once, with the index switched off. Then measure recall and latency for five values of `ef`, draw the curve, and write down which point you chose and why. That page is worth more than any default.

## Go deeper

### What the index weighs

FAISS documents the memory of an HNSW index as `(d * 4 + M * 2 * 4)` bytes per vector. `d` is the count of numbers in a vector, each takes 4 bytes, and the bottom layer has room for `2 * M` links of 4 bytes. The upper layers are so small that the formula leaves them out.

<py-cell id="d1-memory" title="Exercise · size it before you buy it" uses="layered_index">
<script type="text/x-python" data-part="starter">
def index_bytes(vectors, dim, M):
    return vectors * (____ + ____)                       # the numbers, and the links at the bottom

for vectors, dim, M in ((10_000_000, 1024, 16), (10_000_000, 1024, 64), (10_000_000, 128, 16)):
    total = index_bytes(vectors, dim, M)
    links = total - vectors * dim * 4
    print(f"{vectors:,} vectors, {dim:4} numbers, M = {M}: {total / 1e9:5.1f} GB, links {links / total:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def index_bytes(vectors, dim, M):
    return vectors * (dim * 4 + 2 * M * 4)               # the numbers, and the links at the bottom

for vectors, dim, M in ((10_000_000, 1024, 16), (10_000_000, 1024, 64), (10_000_000, 128, 16)):
    total = index_bytes(vectors, dim, M)
    links = total - vectors * dim * 4
    print(f"{vectors:,} vectors, {dim:4} numbers, M = {M}: {total / 1e9:5.1f} GB, links {links / total:.0%}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = index_bytes(1, 1024, 0), index_bytes(1, 0, 16)
assert _a == 4096, f"1,024 numbers of 4 bytes are 4,096 bytes. Yours: {_a}."
assert _b == 128, f"M = 16 leaves room for 2 * 16 = 32 links at the bottom, of 4 bytes each: 128 bytes. Yours: {_b}."
assert index_bytes(10_000_000, 1024, 16) == 42_240_000_000, "Multiply the bytes of one vector by the number of vectors."
</script>
<div data-hint>Both parts end with <code>* 4</code>: four bytes per number, four bytes per link.</div>
<div data-hint>The bottom layer keeps up to <code>2 * M</code> links per note.</div>
</py-cell>

42.2 GB for ten million vectors with 1,024 numbers, and the links are only 3% of it. Even M = 64 adds just 3.8 GB. With 128 numbers per vector the links are 20%. So for long vectors the way to a smaller index is not a smaller `M`. It is smaller vectors: [product quantization](#/l/9-rag/product-quantization). And all of it wants to be in memory, because the walk jumps from place to place.

### Tune it, then check it on other questions

Trying four values by hand is fine once. For a job that runs after each rebuild, let the program look for the smallest `ef` that reaches the target. Recall rises with `ef`, nearly always, so halve the range each time: a binary search.

<py-cell id="d2-tune" title="Exercise · the smallest list that is good enough" uses="layered_index">
<script type="text/x-python" data-part="starter">
def smallest_ef(index, tests, target, k=5, most=400):
    low, high = k, most                                  # a list shorter than k makes no sense
    if score(index, tests, high)[0] < target:
        return None                                      # not even the longest list helps
    while low < high:
        middle = (low + high) // 2
        if score(index, tests, middle)[0] >= target:
            high = ____                                  # good enough. Maybe a shorter one is, too
        else:
            low = ____
    return low

places, questions, draws = make_notes(400, dim=16, tests=120)
mine, others = questions[:40], questions[40:]
index = build(places, draws)
ef = smallest_ef(index, mine, 0.99, most=40)
print("smallest ef:", ef, "  on my 40 questions:", score(index, mine, ef), "  on 80 others:", score(index, others, ef))
</script>
<script type="text/x-python" data-part="solution">
def smallest_ef(index, tests, target, k=5, most=400):
    low, high = k, most                                  # a list shorter than k makes no sense
    if score(index, tests, high)[0] < target:
        return None                                      # not even the longest list helps
    while low < high:
        middle = (low + high) // 2
        if score(index, tests, middle)[0] >= target:
            high = middle                                # good enough. Maybe a shorter one is, too
        else:
            low = middle + 1
    return low

places, questions, draws = make_notes(400, dim=16, tests=120)
mine, others = questions[:40], questions[40:]
index = build(places, draws)
ef = smallest_ef(index, mine, 0.99, most=40)
print("smallest ef:", ef, "  on my 40 questions:", score(index, mine, ef), "  on 80 others:", score(index, others, ef))
</script>
<script type="text/x-python" data-part="check">
_real, _asked = score, []
def score(index, tests, ef=10):
    _asked.append(ef)
    assert len(_asked) < 40, "The search for ef does not end. After a miss the next range must begin above middle: middle + 1."
    return (1.0 if ef >= index else 0.5), ef
try:
    for _need in (5, 6, 37, 38, 199, 400):
        _asked.clear()
        _got = smallest_ef(_need, [], 0.99)
        assert _got == _need, f"In this test the list must have at least {_need}. Yours returns {_got}. When middle is good enough it may be the answer, so keep it: high = middle. When it is not, it cannot be: low = middle + 1."
        assert smallest_ef(_need, [], 1.0) == _need, "A recall that is exactly the target is good enough."
    assert smallest_ef(401, [], 0.99) is None, "Not reachable: return None."
finally:
    score = _real
</script>
<div data-hint><code>middle</code> was good enough, so the answer is <code>middle</code> or smaller.</div>
<div data-hint><code>middle</code> was not good enough, so the answer is at least <code>middle + 1</code>.</div>
</py-cell>

ef 10, with 0.995 on the 40 questions it was tuned on. On 80 others it gets 0.983, below the target. A setting tuned to the edge falls over the edge. Tune on one set, check on another, and leave a margin: ef 20 has 1.0 on the same 80.

### An average hides the bad questions

<py-cell id="d3-spread" title="Try it · how many of the five, question by question" uses="layered_index">
<script type="text/x-python" data-part="starter">
places, tests, draws = make_notes(400, dim=16)
index = build(places, draws, M=4)
for ef in (5, 10):
    found = [len(set(search(index, q, ef)[0][:5]) & set(exact(index, q))) for q in tests]
    print(f"ef {ef:2}: recall {sum(found) / 200:.3f}   questions with 5, 4, 3 of 5 found:", [found.count(n) for n in (5, 4, 3)])
</script>
</py-cell>

Recall 0.955 at ef 10 means: 32 questions got everything, 7 missed one note, and one missed two. If your application shows five results, nobody notices one missing. If it needs the single paragraph with the answer, a miss is a wrong answer. In retrieval for a model there is often a second chance: fetch 50, then [rerank](#/l/9-rag/reranking).

### How steep should the pyramid be?

Our level rule divides by ln(M). The paper writes this factor as mL and proposes 1/ln(M) as "a simple choice". Try others.

<py-cell id="d4-steep" title="Try it · fewer layers, or many" uses="layered_index">
<script type="text/x-python" data-part="starter">
places, tests, draws = make_notes(800)
print("mL            layers    links   compared")
for name, factor in (("0", 0), ("1/ln(8)", 1 / log(8)), ("1", 1)):
    index = build(places, draws, level_of=lambda draw, M: int(-log(draw) * factor))
    links = sum(len(l) for layer in index.layers for l in layer.values())
    print(f"{name:12} {len(index.layers):7} {links:8,} {score(index, tests)[1]:10}")
</script>
</py-cell>

With 0 there is one layer and the way is long: 63 compared. With 1/ln(8) there are three layers, 10% more links, and 49 compared. With 1 there are six layers, 43% more links, and 62 again. Too many notes on the upper layers, and each layer repeats the work of the one above.

### Why the cost grows so slowly

Each layer has about `M` times fewer notes than the one below, so the number of layers grows with the logarithm of the collection: with M = 8, eight times more notes give one more layer. The paper argues that the number of steps on each layer stays bounded, because a walk that went on would soon meet a note that also stands on the layer above, and that layer would have led there already. A bounded number of steps on log(n) layers makes a cost that grows like log(n).

The proof needs a perfect graph on each layer, and real ones are approximations. The authors say so, and support the claim with measurements for vectors with few numbers. For many numbers they call for more evidence.

### Do the layers matter for real embeddings?

Our clear result came from a map with two numbers. With 16 numbers and 800 notes the layers saved 6 to 16 comparisons, and one layer had slightly better recall in two of three sets of notes. At 3,200 notes one layer did worse in all three: recall 0.85, 0.60 and 0.545 against 0.895, 0.895 and 0.91 with layers, at ef 10.

A study of 2024 comes to another result. It compared HNSW with a flat graph, one layer only, on large datasets. It found that on vectors with many numbers the flat graph "retains all of the benefits of HNSW on high-dimensional datasets, with latency and recall performance essentially identical to the original algorithm but with less memory overhead". In other words: there the upper layers gained neither speed nor recall, and they cost memory. The authors suspect that a few hubs, notes that many walks pass, do the work of the upper layers. Our notes are invented and lie in eight separate groups, so do not weigh our 3,200 against their study. What you can take along: the bottom layer and its links do most of the work, and the layers are the part that is debated.

### Common bugs

| What you see | Likely cause |
|---|---|
| `LIMIT 100` returns 40 rows | `ef` is shorter than k. Raise it above k, or use a scan that goes on |
| Raising `ef` stopped helping below the target | The links are bad. Build again with a larger `ef_construction`, then with a larger `M` |
| The index is ignored and the query is slow | The query uses another distance than the index was built for. Look at the query plan |
| Fast in the test, slow in production | The index does not fit in memory. Each step of the walk then waits for a disk |
| Recall fell over the months, with no change in the code | The collection grew, or [many notes were deleted](#/l/9-rag/updates-and-deletes) |

### Interview questions

**What do the upper layers of HNSW do?** They find a good place to start. Few notes with long links bring the search near the question in a few steps. The bottom layer finds the answer.

**Explain M, ef_construction and ef to a colleague.** M: links per vector, which costs memory and makes each step dearer. ef_construction: the care taken when links are chosen, which costs build time. ef: the care taken in a search, which costs latency. The first two need a new build.

**Your recall is 0.92 and must be 0.99. What do you do?** Draw recall against `ef` first. If the curve reaches 0.99 within the latency budget, set `ef` and stop. If it flattens below, build again with a larger `ef_construction` or `M`. Check with questions that were not used for tuning.

**When would you not use HNSW?** When the collection is small enough for an [exact search](#/l/9-rag/brute-force-search), when memory is the limit, or when nearly everything is replaced all the time. [IVF](#/l/9-rag/ivf) builds faster and needs less memory for its structure.

### Harder exercises

1. Search the bottom layer with `ef`, but start at the exact nearest note. How many comparisons are left? That is the part no upper layer can save.
2. Build with the notes sorted by their first number. Does the layered index suffer as the single layer in HNSW 1 did?
3. Write `search_until(index, place, k, enough)`: begin with a short list and double it until the first k results stay the same. What does it save on easy questions?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What do the upper layers contribute, and what do they not?

<div slot="answer">

They keep the way to the right area short when the collection grows: at 3,200 notes 60 comparisons instead of 120. They do not make the answer better. Recall comes from the list and the links at the bottom.

</div>
</recall-q>
<recall-q id="r2">

Which of `M`, `ef_construction` and `ef` can you change without a new index, and what does each cost?

<div slot="answer">

Only `ef`: it costs time in each search. `ef_construction` costs build time. `M` costs memory and makes each step of the walk compare more.

</div>
</recall-q>
<recall-q id="r3">

You raise `ef` again and again, and recall stays at 0.73. What does this tell you?

<div slot="answer">

The links are bad, not the search. In the lesson an index built with a list of 4 stayed at 0.725 even with ef 160. Build it again with more care.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hnsw-paper,hnswlib-parameters,hnsw-hubs-paper,faiss-choose-an-index,hnswlib-testing-recall"></res-list>
