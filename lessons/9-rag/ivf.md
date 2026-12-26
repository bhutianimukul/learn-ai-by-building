---
id: 9-rag/ivf
title: IVF: search only the nearby clusters
build: An IVF index from nothing. Cut the collection into cells with k-means, keep one list of notes per cell, open only the nearest cells for a question, and measure what the unopened ones cost you.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors", "python-comprehensions"]
widget: ivf
sources:
  - FAISS wiki, Faster search | https://github.com/facebookresearch/faiss/wiki/Faster-search | opened 2026-12-26
  - FAISS wiki, Faiss indexes (cell-probe methods) | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes | opened 2026-12-26
  - FAISS wiki, Guidelines to choose an index | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index | opened 2026-12-26
  - FAISS wiki, FAQ | https://github.com/facebookresearch/faiss/wiki/FAQ | opened 2026-12-26
  - pgvector README, IVFFlat | https://github.com/pgvector/pgvector#ivfflat | opened 2026-12-26
  - pgvector changelog | https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md | opened 2026-12-26
---

A library does not search every shelf for a book on batteries. It sends you to the shelf for batteries. IVF does this with vectors: it sorts them into cells once, and for each question it opens only the cells that are near. It is fast because it skips most of the collection. It is sometimes wrong for the same reason, because the best note may stand one shelf further. In this lesson you build the cells, the lists and the search, and measure exactly what is missed.

### What runs on this page

- **1,000 invented notes on a map.** A real embedding has hundreds of numbers. Here a note has two, so that you can see the cells. Go deeper repeats the test with 16 numbers, and on recorded embeddings with 384.
- **No library.** FAISS and pgvector offer this index. They are quoted here and were not run.
- **We count distances**, not milliseconds: how many times the question was compared with something. [A full scan](#/l/9-rag/brute-force-search) needs 1,000 for every question. The count is the same on every machine.

## Predict

Suppose 1,000 notes are sorted into 32 cells of equal size. Each cell has a centre. A question is first compared with all the centres. Then the one nearest cell is opened, and the question is compared with every note in it.

<predict-q id="p-cost" kind="number" answer="63" tolerance="4">

About how many distances does one question cost?

<div slot="reveal">

**About 63.** 32 for the centres, and 1,000 ÷ 32 ≈ 31 for the notes of one cell. That is 16 times less than 1,000.

Notice that the two parts are about equal. That is no accident, and you will see why 32 was a sensible choice.

</div>
</predict-q>

## Play

The cross is your question. The lines are the walls between the cells. **Yellow** notes were found. A **red** ring is one of the 10 nearest notes that the search missed.

1. The question starts near a wall. How many of the 10 nearest are found? Open a second and a third cell with the slider.
2. Click in the middle of a cell, and then on a wall. When is one cell enough?
3. Set the slider back to 1 and choose **128** cells. Watch both numbers in the table: recall and distances. Did you expect that?

<cell-map id="map"></cell-map>

The player takes your question through the index, cell by cell.

<flow-player flow="open-cells" input-from="#map" title="One question, a few cells"></flow-player>

## The idea

<catch-up id="vectors">

In this lesson: a note is a point such as (396, 308). Near means a small straight-line distance. With 384 numbers per point the formula is the same, and the picture is gone.

</catch-up>

Three pieces make the index.

- **Centres.** Points that stand for a neighbourhood each. A [[centroid]] is the average place of the notes around it.
- **Lists.** Every note goes into exactly one list, that of its nearest centre. The part of the map that belongs to a centre is its **cell**.
- **Probes.** For a question, find the nearest centres and open their lists. The number of lists you open is called [[nprobe]].

The name is short for *inverted file*. You know the shape from keyword search: an [inverted index](#/l/9-rag/keyword-search-bm25) keeps a list of documents for each word. Here it is a list of notes for each centre. The comparison stops at correctness. A document without the word cannot match it. A note in the next cell can very well be the nearest.

<figure class="hand-note">
<svg viewBox="0 0 460 196" role="img" aria-label="A question stands close to the wall between two cells. Its nearest note is just behind the wall, in the cell that was not opened.">
  <path class="ink" d="M230 14 L214 132"/>
  <circle class="ink" cx="92" cy="60" r="4"/>
  <circle class="ink" cx="128" cy="98" r="4"/>
  <circle class="ink" cx="66" cy="110" r="4"/>
  <circle class="ink hl" cx="246" cy="78" r="6"/>
  <circle class="ink" cx="330" cy="50" r="4"/>
  <circle class="ink" cx="352" cy="104" r="4"/>
  <path class="ink hl" d="M192 76 h20 M202 66 v20"/>
  <text x="20" y="30" font-size="17">cell A, opened</text>
  <text x="300" y="30" font-size="17">cell B, closed</text>
  <text x="142" y="56" font-size="16">question</text>
  <text x="262" y="84" font-size="16">the nearest note</text>
  <text x="14" y="164" font-size="20">a wall is not a gap</text>
  <text x="14" y="188" font-size="16" class="soft">it was drawn before anybody asked</text>
</svg>
</figure>

Where do the centres come from? From [[k-means]], a method that repeats two steps:

1. Give each note to its nearest centre.
2. Move each centre to the average place of its notes.

By hand, with numbers on a line. Notes at 1, 2, 9 and 10. Centres start at 1 and 2. Round one: note 1 goes to the first centre. Notes 2, 9 and 10 go to the second, which moves to (2 + 9 + 10) ÷ 3 = 7.

<predict-q id="p-kmeans" kind="number" answer="1.5">

Round two. The centres are at 1 and 7. Where does the *first* centre stand after this round?

<div slot="reveal">

**1.5.** Note 2 is now nearer to 1 than to 7, so it changes sides. The first centre moves to (1 + 2) ÷ 2 = 1.5, and the second to (9 + 10) ÷ 2 = 9.5. In round three nothing changes any more.

</div>
</predict-q>

This is the training of the index. No labels, no neural network, only averages.

## Code along

Already loaded: `NOTES` has 1,000 places, `TESTS` has 100 test questions, and `dist(a, b)` is the distance between two places. `exact(NOTES, question)` compares with everything and returns the true 10 nearest.

### Step 1: which cell, and what is in it?

<py-cell id="s1-fill" title="Step 1 · one list per cell" uses="near_cells">
<script type="text/x-python" data-part="starter">
def nearest_cell(place, centres):
    return min(range(len(centres)), key=lambda c: ____)     # the number of the nearest centre

def fill(notes, centres):
    lists = [[] for _ in centres]
    for i, place in enumerate(notes):
        lists[nearest_cell(place, centres)].append(____)    # which note is it? Store its number
    return lists

centres = [(200, 200), (800, 300), (500, 800)]              # three centres, placed by guess
lists = fill(NOTES, centres)
print("notes per cell:", [len(l) for l in lists])
print("first of cell 0:", [(i, NOTES[i]) for i in lists[0][:3]])
</script>
<script type="text/x-python" data-part="solution">
def nearest_cell(place, centres):
    return min(range(len(centres)), key=lambda c: dist(place, centres[c]))     # the number of the nearest centre

def fill(notes, centres):
    lists = [[] for _ in centres]
    for i, place in enumerate(notes):
        lists[nearest_cell(place, centres)].append(i)       # which note is it? Store its number
    return lists

centres = [(200, 200), (800, 300), (500, 800)]              # three centres, placed by guess
lists = fill(NOTES, centres)
print("notes per cell:", [len(l) for l in lists])
print("first of cell 0:", [(i, NOTES[i]) for i in lists[0][:3]])
</script>
<script type="text/x-python" data-part="check">
_c = [(0, 0), (10, 0)]
assert nearest_cell((9, 1), _c) == 1, f"The place (9, 1) is nearest to the centre (10, 0), which is number 1. You returned {nearest_cell((9, 1), _c)}. The key is the distance from the place to centre c: dist(place, centres[c])."
assert nearest_cell((1, 1), _c) == 0, "The place (1, 1) belongs to centre 0."
_l = fill([(1, 1), (9, 1), (8, 0)], _c)
assert _l != [[(1, 1)], [(9, 1), (8, 0)]], "You stored the places. A list holds note NUMBERS, so that a result can say which note it is. Append i."
assert _l == [[0], [1, 2]], f"Three notes at (1,1), (9,1), (8,0) should give the lists [[0], [1, 2]]. Yours: {_l}."
assert sum(len(l) for l in lists) == 1000, "Every note belongs to exactly one list, so the lengths add up to 1,000."
</script>
<div data-hint><code>min</code> with a key picks the c for which the key is smallest. The key is a distance: <code>dist(place, centres[c])</code>.</div>
<div data-hint><code>enumerate</code> gives the number of the note as <code>i</code>. Append that. <code>TypeError: list indices must be integers</code> means you stored the places themselves.</div>
</py-cell>

Three guessed centres give very unequal lists. K-means does better than guessing.

### Step 2: k-means

<py-cell id="s2-kmeans" title="Step 2 · move each centre to its notes" uses="near_cells" needs="s1-fill">
<script type="text/x-python" data-part="starter">
def average(places):
    return tuple(____ for axis in zip(*places))             # axis: all x values, then all y values

def kmeans(notes, nlist, rounds=10):
    centres = [notes[i * len(notes) // nlist] for i in range(nlist)]        # start on some of the notes
    for _ in range(rounds):
        groups = [[] for _ in centres]
        for place in notes:
            groups[nearest_cell(place, centres)].append(place)
        centres = [average(group) if group else old for group, old in zip(groups, ____)]
    return centres

print("on a line:", kmeans([(1,), (2,), (9,), (10,)], 2, rounds=3))
centres = kmeans(NOTES, 32)
lengths = sorted(len(l) for l in fill(NOTES, centres))
print("32 cells, shortest list:", lengths[0], " longest:", lengths[-1])
</script>
<script type="text/x-python" data-part="solution">
def average(places):
    return tuple(sum(axis) / len(axis) for axis in zip(*places))            # axis: all x values, then all y values

def kmeans(notes, nlist, rounds=10):
    centres = [notes[i * len(notes) // nlist] for i in range(nlist)]        # start on some of the notes
    for _ in range(rounds):
        groups = [[] for _ in centres]
        for place in notes:
            groups[nearest_cell(place, centres)].append(place)
        centres = [average(group) if group else old for group, old in zip(groups, centres)]
    return centres

print("on a line:", kmeans([(1,), (2,), (9,), (10,)], 2, rounds=3))
centres = kmeans(NOTES, 32)
lengths = sorted(len(l) for l in fill(NOTES, centres))
print("32 cells, shortest list:", lengths[0], " longest:", lengths[-1])
</script>
<script type="text/x-python" data-part="check">
assert average([(0, 0), (4, 2)]) == (2.0, 1.0), f"The average of (0, 0) and (4, 2) is (2, 1). Yours: {average([(0, 0), (4, 2)])}. For each axis: the sum of its values divided by how many there are."
_k = kmeans([(1,), (2,), (9,), (10,)], 2, rounds=3)
assert _k == [(1.5,), (9.5,)], f"The notes 1, 2, 9, 10 should end with centres at 1.5 and 9.5, as in the text. Yours: {_k}."
_e = kmeans([(0, 0), (5, 5), (0, 0), (9, 9)], 2, rounds=1)
assert _e == [(3.5, 3.5), (0, 0)], f"Here both centres start at (0, 0), so the second gets no notes. A centre with no notes stays where it was, at (0, 0): pair the groups with `centres`. Yours: {_e}."
assert len(centres) == 32, "There should be 32 centres."
</script>
<div data-hint>One axis at a time: <code>sum(axis) / len(axis)</code>.</div>
<div data-hint>The second gap pairs each group with the centre it had before: <code>centres</code>. <code>notes</code> would put an empty cell's centre on some unrelated note.</div>
</py-cell>

The line example ends where you computed it by hand. On the map the lists have 13 to 54 notes. They are not equal: k-means looks for good places, not for equal lengths.

### Step 3: open only the nearest cells

<py-cell id="s3-search" title="Step 3 · two short scans" uses="near_cells" needs="s1-fill,s2-kmeans">
<script type="text/x-python" data-part="starter">
from heapq import nsmallest

def search(index, question, nprobe, k=10):
    notes, centres, lists = index
    cells = nsmallest(____, range(len(centres)), key=lambda c: dist(question, centres[c]))
    candidates = [i for c in cells for i in ____]
    best = nsmallest(k, ((dist(question, notes[i]), i) for i in candidates))
    return [i for _, i in best], ____                       # and how many distances were computed

centres = kmeans(NOTES, 32)
index = (NOTES, centres, fill(NOTES, centres))
question = (396, 308)                                       # where the box in Play starts
truth = exact(NOTES, question)
for nprobe in (1, 2, 3):
    found, distances = search(index, question, nprobe)
    print(f"nprobe {nprobe}: {len(set(found) & set(truth)):>2} of 10 found, {distances} distances")
</script>
<script type="text/x-python" data-part="solution">
from heapq import nsmallest

def search(index, question, nprobe, k=10):
    notes, centres, lists = index
    cells = nsmallest(nprobe, range(len(centres)), key=lambda c: dist(question, centres[c]))
    candidates = [i for c in cells for i in lists[c]]
    best = nsmallest(k, ((dist(question, notes[i]), i) for i in candidates))
    return [i for _, i in best], len(centres) + len(candidates)                # and how many distances were computed

centres = kmeans(NOTES, 32)
index = (NOTES, centres, fill(NOTES, centres))
question = (396, 308)                                       # where the box in Play starts
truth = exact(NOTES, question)
for nprobe in (1, 2, 3):
    found, distances = search(index, question, nprobe)
    print(f"nprobe {nprobe}: {len(set(found) & set(truth)):>2} of 10 found, {distances} distances")
</script>
<script type="text/x-python" data-part="check">
_n = [(0, 0), (1, 0), (10, 0), (11, 0), (20, 0)]
_i = (_n, [(0.5, 0), (10.5, 0), (20, 0)], [[0, 1], [2, 3], [4]])
_f, _d = search(_i, (6, 0), 1, k=2)
assert _f == [2, 3], f"For a question at (6, 0) the nearest centre is (10.5, 0), and its list holds notes 2 and 3. You returned {_f}. One cell was asked for, so the first gap is nprobe, not k. The candidates are the notes in the lists of the chosen cells: lists[c]."
assert _d != 2, "You counted only the notes. The question was also compared with all 3 centres, and that is work too: len(centres) + len(candidates)."
assert _d == 5, f"3 centres and 2 notes are 5 distances. Yours: {_d}."
assert search(_i, (6, 0), 2, k=2) == ([2, 3], 7) or search(_i, (6, 0), 2, k=2) == ([2, 1], 7), f"With two cells open, 3 + 4 = 7 distances. Yours: {search(_i, (6, 0), 2, k=2)}. The first gap is nprobe."
assert set(search(index, question, 32)[0]) == set(truth), "With every cell open, the search must find exactly the true ten."
</script>
<div data-hint>Take the <code>nprobe</code> nearest cells, then walk through <code>lists[c]</code> for each.</div>
<div data-hint>The bill has two parts: <code>len(centres) + len(candidates)</code>. <code>TypeError: 'int' object is not iterable</code> means the candidates are cell numbers. You need what is in their lists.</div>
</py-cell>

With one cell open, 5 of the 10 nearest are found, for 85 distances. With two, 7 for 127. With three, all ten for 179. The search returned ten notes each time and never said that something was missing.

### Step 4: what does each cell buy?

One question proves little. Run all 100, and compare with the exact answer. The share of the true ten that was found is the [[recall@10|recall-at-k]] of the index.

<py-cell id="s4-board" title="Step 4 · recall against distances" uses="near_cells" needs="s1-fill,s2-kmeans,s3-search">
<script type="text/x-python" data-part="starter">
def measure(index, nprobe, questions):
    found = distances = 0
    for question in questions:
        truth = ____                                        # the true ten. Do not ask the index
        got, work = search(index, question, nprobe)
        found += len(set(truth) & set(got))
        distances += work
    return ____, distances / len(questions)                 # share of the true ones, and average work

centres = kmeans(NOTES, 32)
index = (NOTES, centres, fill(NOTES, centres))
for nprobe in (1, 2, 3, 4, 8, 32):
    recall, distances = measure(index, nprobe, TESTS)
    print(f"nprobe {nprobe:>2}: recall@10 {recall:.3f}   distances {distances:7.1f}")
</script>
<script type="text/x-python" data-part="solution">
def measure(index, nprobe, questions):
    found = distances = 0
    for question in questions:
        truth = exact(index[0], question)                   # the true ten. Do not ask the index
        got, work = search(index, question, nprobe)
        found += len(set(truth) & set(got))
        distances += work
    return found / (10 * len(questions)), distances / len(questions)           # share of the true ones, and average work

centres = kmeans(NOTES, 32)
index = (NOTES, centres, fill(NOTES, centres))
for nprobe in (1, 2, 3, 4, 8, 32):
    recall, distances = measure(index, nprobe, TESTS)
    print(f"nprobe {nprobe:>2}: recall@10 {recall:.3f}   distances {distances:7.1f}")
</script>
<script type="text/x-python" data-part="check">
_r, _d = measure(index, 1, TESTS)
assert _r <= 1, f"Recall is a share, so it cannot be above 1. Yours: {_r}. There are 10 true notes for each question: divide by 10 * len(questions)."
assert _r < 0.999, "Recall is perfect with one cell open. Did the truth come from the index itself? Ask exact(index[0], question), which compares with every note."
assert abs(_r - 0.778) < 1e-9, f"With one cell open, recall@10 should be 0.778. Yours: {_r}. It is found / (10 * len(questions))."
assert abs(_d - 66.92) < 0.01, f"With one cell open, a question costs 66.9 distances on average. Yours: {_d}."
assert measure(index, 32, TESTS)[0] == 1.0, f"With every cell open nothing can be missed, so recall is 1. Yours: {measure(index, 32, TESTS)[0]}. Divide by 10 * len(questions). nprobe does not belong in that number."
</script>
<div data-hint>The truth comes from a full scan: <code>exact(NOTES, question)</code>.</div>
<div data-hint>There are 10 true notes per question, so divide by <code>10 * len(questions)</code>.</div>
</py-cell>

Read the table from top to bottom. The second cell lifts recall from 0.778 to 0.944. The third brings it to 0.992, for 135 distances. After the fourth, more cells buy almost nothing. This is the dial of the index: **nprobe trades work for recall, question by question, without building anything again.**

The last line is worth a look: all 32 cells, recall 1.000, and 1,032 distances. That is more than a full scan.

## Break it

<break-it id="b1">

**Experiment 1: smaller cells must be faster.** Your index has 32 cells and opens one. Someone suggests 128 cells: each list gets a quarter of the length. You keep `nprobe` at 1.

<predict-q id="b1-p" kind="choice">

What happens to the distances per question?

- They fall to about a quarter
- They fall, but by less
- <span data-correct>They rise</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · four times as many cells" uses="near_cells">
<script type="text/x-python" data-part="starter">
for nlist, nprobe in [(32, 1), (128, 1), (128, 4), (32, 3)]:
    index = build(NOTES, nlist)                             # the finished version of steps 1 and 2
    recall, distances = score(index, nprobe)                # the finished version of step 4
    print(f"{nlist:>3} cells, {nprobe} open: recall@10 {recall:.3f}   distances {distances:6.1f}")
</script>
</py-cell>

<div slot="why">

**They rise**, from 67 to 136. The question is compared with all 128 centres first. That part alone costs more than the whole search did before. And recall *falls*, from 0.778 to 0.546, because a small cell holds fewer of the ten nearest notes. Worse on both counts.

The two settings belong together. With 128 cells you open more of them: 4 cells give 0.971 for 160 distances. On these 1,000 notes, 32 cells with 3 open are still better: 0.992 for 135.

pgvector changed its default for this reason: the number of probes now follows the number of lists. The box under "In real models" has it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the index was built in the first month.** At that time there were only 168 notes, about two topics. K-means placed 32 centres among them. Then the other six topics arrived. New notes go to their nearest centre, as always. The centres never moved.

<predict-q id="b2-p" kind="choice">

All 1,000 notes are in the index now, and one cell is opened per question. What suffers most, compared with an index trained on all notes?

- Recall: most near notes are missed
- <span data-correct>Speed: about four times as many distances</span>
- Nothing. Every note is in a list

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · trained too early" uses="near_cells">
<script type="text/x-python" data-part="starter">
early = first_month(NOTES)
print("notes in the first month:", len(early))

for name, index in [("trained on all", build(NOTES, 32)), ("trained too early", build(NOTES, 32, train_on=early))]:
    lengths = sorted((len(l) for l in index[2]), reverse=True)
    print(f"\n{name}: longest lists {lengths[:4]}, shortest {lengths[-4:]}")
    for nprobe in (1, 4):
        recall, distances = score(index, nprobe)
        print(f"   {nprobe} open: recall@10 {recall:.3f}   distances {distances:6.1f}")
</script>
</py-cell>

<div slot="why">

**Speed.** With one cell open, a question costs 273 distances where it cost 67. The longest list has 390 notes, more than a third of the collection. Most questions fall into one of a few giant cells, and the many small cells in the old corner are hardly ever opened.

Recall is not hurt here. It is even higher with one cell, 0.851 against 0.778, because a giant cell holds more of everything. That is what makes this fault hard to see: your recall test stays green while the index turns slowly into a full scan.

pgvector's first advice for this index is: "Create the index *after* the table has some data". Watch the length of the longest list, and train again when it grows out of line.

</div>
</break-it>

## In real models

What lasts:

- **Cut once, open few.** The work moves from the question to the building of the index.
- **The centres are a snapshot of your data.** Notes come and go freely. The cells stay where they were until you train again.
- **More cells need more probes.** Never change one without looking at the other.
- **The index does not know what it missed.** Only a comparison with an exact search does.

<right-now checked="2026-12-26">

**The same index in two tools.** Read on their own pages on 26 December 2026. Neither was run for this lesson. <claim-tag kind="documented"></claim-tag>

| | FAISS | pgvector (Postgres) |
|---|---|---|
| Its name | `IndexIVFFlat`, or `"IVFx,Flat"` | `ivfflat` |
| Number of cells | `nlist`. For fewer than a million vectors: 4·√N to 16·√N | `lists`. "`rows / 1000` for up to 1M rows and `sqrt(rows)` for over 1M rows" |
| Cells opened | `nprobe`, "default nprobe is 1" | `ivfflat.probes`. Since 1.0.0 (8 December 2026) the default is the square root of `lists`. Before it was 1 |
| Training | On a sample, 30 to 256 vectors per cell | When you create the index, from the rows in the table |
| Opening all cells | "gives the same result as the brute-force search (but slower)" | Exact, "at which point the planner won't use the index" |

**Against HNSW**, pgvector says of its own two indexes: IVFFlat "has faster build times and uses less memory than HNSW, but has lower query performance (in terms of speed-recall tradeoff)".

**Memory.** FAISS lists `4*d + 8` bytes per vector: the vector and its 8-byte number. The word "Flat" means that the vectors in the lists are not compressed.

Sources: [FAISS: faster search](https://github.com/facebookresearch/faiss/wiki/Faster-search) · [FAISS: indexes](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) · [FAISS: choosing an index](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index) · [pgvector: IVFFlat](https://github.com/pgvector/pgvector#ivfflat) · [pgvector: changelog](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md)

</right-now>

**What that means at a million rows** (our arithmetic, if all lists were equal). With pgvector's advice: 1,000,000 ÷ 1,000 = 1,000 lists, and √1,000 ≈ 32 probes. One question costs 1,000 centres and 32 × 1,000 rows, together 33,000 distances. A full scan needs 1,000,000, thirty times as many. What recall that gives depends on your data, and nobody can compute it for you.

**What to do on Monday.** If you have an IVF index, find three numbers: how many lists, how many probes, and when it was last trained. Then take 100 real questions and measure recall against an exact search.

## Go deeper

### Why the square root?

Call the number of notes N, the cells L and the opened cells P. If the lists are equal, one question costs

$$\text{cost} = L + P \cdot \frac{N}{L}$$

More cells make the first part larger and the second smaller. The sum is lowest where the two are equal: L = P · N ÷ L, so L² = P · N and **L = √(P · N)**.

With N = 1,000 and P = 1 that gives √1,000 ≈ 32. This is where the 32 of this lesson comes from. With P = 3 it is √3,000 ≈ 55.

But P is not free. Smaller cells need more probes for the same recall. So the honest question is: which pair is cheapest *among those that reach my recall*? Let the machine try.

<py-cell id="d1-cheapest" title="Exercise · the cheapest pair that is good enough" uses="near_cells">
<script type="text/x-python" data-part="starter">
def fewest_probes(index, target):
    for nprobe in range(1, len(index[1]) + 1):
        recall, distances = score(index, nprobe)
        if ____:                                            # good enough: stop at the first one
            return nprobe, round(recall, 3), round(distances, 1)

def cheapest(target, sizes=(8, 16, 32, 64, 128)):
    tried = {nlist: fewest_probes(build(NOTES, nlist), target) for nlist in sizes}
    for nlist, result in tried.items():
        print(f"{nlist:>3} cells: {result}")
    return min(tried, key=lambda nlist: ____)               # the one with the fewest distances

print("best for 0.95:", cheapest(0.95), "cells")
</script>
<script type="text/x-python" data-part="solution">
def fewest_probes(index, target):
    for nprobe in range(1, len(index[1]) + 1):
        recall, distances = score(index, nprobe)
        if recall >= target:                                # good enough: stop at the first one
            return nprobe, round(recall, 3), round(distances, 1)

def cheapest(target, sizes=(8, 16, 32, 64, 128)):
    tried = {nlist: fewest_probes(build(NOTES, nlist), target) for nlist in sizes}
    for nlist, result in tried.items():
        print(f"{nlist:>3} cells: {result}")
    return min(tried, key=lambda nlist: tried[nlist][2])    # the one with the fewest distances

print("best for 0.95:", cheapest(0.95), "cells")
</script>
<script type="text/x-python" data-part="check">
_i = build(NOTES, 32)
assert fewest_probes(_i, 0.95) is not None and fewest_probes(_i, 0.95)[0] == 3, f"With 32 cells, 2 probes give 0.944 and 3 give 0.992, so 3 is the fewest that reach 0.95. Yours: {fewest_probes(_i, 0.95)}. The test is recall >= target."
_c = cheapest(0.95, sizes=(16, 32, 64, 128))
assert _c != 16, "You chose the fewest probes, not the least work. Compare the third value of each result: tried[nlist][2]."
assert _c == 64, f"The fewest distances for 0.95 are at 64 cells (115.6). Yours chose {_c}."
</script>
<div data-hint>Stop at the first <code>nprobe</code> with <code>recall &gt;= target</code>.</div>
<div data-hint>A result is (probes, recall, distances). The work is number 2: <code>tried[nlist][2]</code>.</div>
</py-cell>

The distances for a recall of at least 0.95 are 265.6 with 8 cells, 147.4 with 16, 135.4 with 32, 115.6 with 64 and 159.8 with 128. A valley, with its floor at 64 here, near the 55 of the formula. The valley is flat: 32 is not much worse. So a rule of thumb is good enough to start, and measuring is for the last step.

FAISS's rule has a factor in front of the root, from 4 to 16. Its reason: comparing with the centres in one block is cheaper per distance than walking through lists, so more centres pay off. Our count treats every distance as equal, which a real machine does not.

### How unequal are the lists?

The formula assumed equal lists. FAISS's wiki warns that the share `nprobe/nlist` "is usually under-estimated because the inverted lists have not equal lengths". A question is more likely to fall into a long list, simply because more notes, and more questions, are there.

Suppose questions fall where the notes are. A cell with n notes is hit with a chance of n ÷ N, and then costs n. So the expected number of notes opened is the sum of n² ÷ N. Divide by the N ÷ L of equal lists, and you get one number for the imbalance:

$$\text{imbalance} = \frac{L \cdot \sum n^2}{N^2}$$

It is 1 for equal lists. Work one out: lists of 30 and 10 give 2 × (900 + 100) ÷ 1,600 = 1.25.

<py-cell id="d2-balance" title="Exercise · one number for the alarm" uses="near_cells">
<script type="text/x-python" data-part="starter">
def imbalance(lists):
    total = sum(len(l) for l in lists)
    return len(lists) * ____ / total ** 2

def expected_distances(lists):
    """One cell opened, questions that fall where the notes are."""
    equal = sum(len(l) for l in lists) / len(lists)         # the length if all were equal
    return len(lists) + ____

for name, index in [("trained on all", build(NOTES, 32)), ("trained too early", build(NOTES, 32, train_on=first_month(NOTES)))]:
    print(f"{name:18} imbalance {imbalance(index[2]):.2f}   expected {expected_distances(index[2]):6.1f}   measured {score(index, 1)[1]:6.1f}")
</script>
<script type="text/x-python" data-part="solution">
def imbalance(lists):
    total = sum(len(l) for l in lists)
    return len(lists) * sum(len(l) ** 2 for l in lists) / total ** 2

def expected_distances(lists):
    """One cell opened, questions that fall where the notes are."""
    equal = sum(len(l) for l in lists) / len(lists)         # the length if all were equal
    return len(lists) + equal * imbalance(lists)

for name, index in [("trained on all", build(NOTES, 32)), ("trained too early", build(NOTES, 32, train_on=first_month(NOTES)))]:
    print(f"{name:18} imbalance {imbalance(index[2]):.2f}   expected {expected_distances(index[2]):6.1f}   measured {score(index, 1)[1]:6.1f}")
</script>
<script type="text/x-python" data-part="check">
_two = [[0] * 30, [0] * 10]
assert imbalance([[1, 2], [3, 4], [5, 6]]) == 1.0, f"Three lists of the same length should give 1. Yours: {imbalance([[1, 2], [3, 4], [5, 6]])}. Square each LENGTH, then add: sum(len(l) ** 2 for l in lists)."
assert abs(imbalance(_two) - 1.25) < 1e-9, f"Lists of 30 and 10 should give 1.25, as in the text. Yours: {imbalance(_two)}. Square first, then add."
assert abs(expected_distances(_two) - 27.0) < 1e-9, f"Lists of 30 and 10: 2 centres, and 20 * 1.25 = 25 notes, together 27. Yours: {expected_distances(_two)}."
</script>
<div data-hint>The square of each length, added up: <code>sum(len(l) ** 2 for l in lists)</code>.</div>
<div data-hint>The equal length, made longer by the imbalance: <code>equal * imbalance(lists)</code>.</div>
</py-cell>

1.11 for the index trained on everything, and 6.79 for the one trained too early. The expected cost of the first is 66.7, and 66.9 was measured. For the second it is 244 against 273, because our 100 test questions do not fall exactly where the notes are. The number needs no questions and no exact search. Compute it every night, and raise an alarm when it doubles.

### Adding and deleting is easy, and that is a trap

A new note costs 32 distances to find its cell, and an append. A deleted note leaves one list. Nothing else changes, because no note is a road to another. Compare that with a graph index, where [a deletion can cut off living notes](#/l/9-rag/updates-and-deletes).

The price comes later. The centres describe the collection of the day they were trained. When the content moves, you get experiment 2 by small steps. So plan the retraining as a job: train new centres on a sample, fill new lists, compare recall and imbalance with the old index, then [switch over](#/l/9-rag/keeping-an-index-in-sync).

### Is this only true on a flat map?

A map has two directions. An embedding has hundreds, and then a point has far more neighbours behind walls. Repeat step 4 with 16 numbers per note.

<py-cell id="d3-longer" title="Try it · 16 numbers per note" uses="near_cells">
<script type="text/x-python" data-part="starter">
notes, tests = make_notes(dim=16)
index = build(notes, 32)
print("imbalance:", round(imbalance(index[2]), 2))
for nprobe in (1, 2, 4, 8, 16):
    recall, distances = score(index, nprobe, tests=tests)
    print(f"nprobe {nprobe:>2}: recall@10 {recall:.3f}   distances {distances:6.1f}")
</script>
</py-cell>

One open cell finds 0.556 where it found 0.778 on the map. Four find 0.942 where they found 0.999. You need about twice as many probes for the same recall.

And with real embeddings? The script of this lesson runs the same index on a **recording**: 384 embeddings of 384 numbers from all-MiniLM-L6-v2, made for another lesson, and 60 questions about them. They are 96 passages in four versions each, so this is a small and unusual set. With 20 cells:

| Cells opened | recall@10 | Distances, of 384 |
|---|---|---|
| 1 | 0.558 | 40 |
| 2 | 0.763 | 64 |
| 4 | 0.872 | 107 |
| 8 | 0.963 | 189 |

The shape is the same. But to pass 0.95 you compare with nearly half of the collection. Two lessons in one table: an index on a few hundred rows is not worth having, and the `nprobe` that is right for one set says nothing about another.

<figure class="hand-note">
<svg viewBox="0 0 460 158" role="img" aria-label="Crossed out: nprobe 4 is a good value. Below: nprobe is good for a recall target, on your data, with your number of cells.">
  <text x="14" y="36" font-size="22">"nprobe = 4 is a good value"</text>
  <path class="ink no" d="M8 31 L300 22"/>
  <text x="14" y="82" font-size="20">good for: a recall you chose,</text>
  <text x="14" y="110" font-size="20">on your rows, with your cells</text>
  <path class="ink hl" d="M12 120 Q140 128 290 119"/>
  <text x="14" y="146" font-size="16" class="soft">0.999 on our map, 0.872 on recorded embeddings</text>
</svg>
</figure>

### What training costs

One round of k-means compares every note with every centre: 1,000 × 32 = 32,000 distances. Ten rounds are 320,000, as many as 320 full scans. So an index pays only when many questions follow.

At a million rows and 1,000 cells, ten rounds over everything would be 10 billion distances. Nobody needs that. The centres only have to be in sensible places, and a sample shows where those are. FAISS advises 30 to 256 training vectors per cell, and takes a sample when you give it more. For 1,000 cells, 256,000 vectors are plenty.

K-means has two known weak points. It finds *a* good arrangement, not the best one, and the result depends on the starting places. And a start with two centres in one crowd can leave another crowd without one. Libraries start on random notes, and some try several starts.

### IVF or a graph?

| | IVF | HNSW |
|---|---|---|
| Structure | Lists around centres | Links between notes |
| Needs data first | Yes, for training | No |
| Extra memory | A number per vector, and the centres | Links for every vector |
| A deletion | Leaves one list | Leaves a hole in the graph |
| Goes bad when | The content moves away from the centres | Many notes are replaced |
| The dial at question time | `nprobe` | `ef` |

[HNSW 1](#/l/9-rag/hnsw-1-the-graph) and [HNSW 2](#/l/9-rag/hnsw-2-layers-and-recall) build the other column. pgvector's sentence above gives the usual choice: the graph when query speed matters most, IVF when build time or memory does.

IVF has one more use. It says *where* to look, not *how* a vector is stored. If the lists hold compressed vectors, both savings add up. That pair, IVF with [product quantization](#/l/9-rag/product-quantization), is how very large collections are kept in memory.

### Filters

"Only notes of this customer" removes notes *after* the cells are opened. If the customer's notes are in cells that stayed closed, you get fewer than ten results, or none. pgvector's README names the ways out: more probes, a scan that continues until enough is found, or a separate index. [Metadata filtering](#/l/9-rag/metadata-filtering) compares them.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Recall is low since the first day | Too few probes for the number of lists | Raise `nprobe` for one test run: recall must climb to 1.0 |
| Recall does not reach 1.0 with all cells open | A bug, not a setting: a note in no list, or different distances for building and searching | Add up the list lengths and compare with the row count |
| Fewer than k results | The opened lists are short, or a filter emptied them | Count the candidates |
| Queries get slower month by month, recall is fine | The centres are old | Imbalance, and the longest list |
| Slower after "optimising" to more lists | The centres are now the larger part of the bill | Compute L + P · N ÷ L |
| Fewer results since the index was added | Created while the table was nearly empty. pgvector: "The index was likely created with too little data for the number of lists" | Look at when it was created, and at the row count then |
| Results changed after a rebuild | Other starting places give other walls | Compare recall, not single results |

### Interview questions

**Explain IVF in one minute.** Cluster the vectors with k-means and keep a list per cluster. For a question, find the nearest few centres and scan only their lists. You skip most of the data. You miss neighbours that are just across a border, and `nprobe` decides how many borders you look across.

**Recall is 0.80 and must be 0.95. What do you change first?** `nprobe`: it needs no rebuild and acts at once. Measure recall and work at a few values. If the work gets too high, change the number of lists and tune again.

**Someone doubled the number of lists and recall fell. Why?** Each cell is smaller, so the same number of probes covers less. Raise the probes with the lists. pgvector now ties them together by default.

**How do you choose nlist?** Start near the square root of the row count, or with your tool's rule. The cost is lowest where comparing with centres and scanning lists cost the same. Then measure two or three values around it at the recall you need.

**The index has been live for a year. Recall is still fine. Is it healthy?** Check the list lengths. If the content moved, a few lists have become very long, and queries slowly turn into full scans. Recall does not show it, and may even rise.

**When would you not use it?** With few rows, where a scan is fast enough. When you must have exact results. And when the data changes its topics all the time and nobody will own the retraining.

### Harder exercises

1. Put every note into its *two* nearest lists. What happens to recall with one cell open, to the distances and to the memory? Mind the duplicates in the results.
2. Stop early: open cells one at a time, and stop when the next centre is farther away than the tenth-best note plus a margin of your choice. Compare recall and distances with a fixed `nprobe`.
3. Write `add(index, place)` and `delete(index, i)`. Let 100 notes of a ninth topic arrive at (560, 1000), and plot imbalance after every 20.
4. Start k-means on the first 32 notes, and then on 32 random ones, five times. How much does recall at `nprobe` 1 vary? What does that say about a difference of 0.01 between two settings?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="centres, lists, probes">

What are the three pieces of an IVF index, and what happens with a question?

<div slot="answer">

Centres from k-means, one list of notes per centre, and the number of lists to open. The question is compared with every centre, the nearest `nprobe` lists are opened, and only their notes are compared.

</div>
</recall-q>
<recall-q id="r2">

You go from 32 to 128 cells and keep `nprobe` at 1. What happened to recall and to the work in our experiment, and why?

<div slot="answer">

Recall fell from 0.778 to 0.546, and the distances rose from 67 to 136. Smaller cells hold fewer of the near notes. And the question is compared with every centre first, which now costs 128.

</div>
</recall-q>
<recall-q id="r3">

An IVF index was trained on early data. Your weekly recall test is green. What can still be wrong, and which number shows it?

<div slot="answer">

It can be slow. New content falls into a few giant lists: 273 distances for a question where 67 would do. The length of the longest list shows it, or the imbalance: 6.79 against 1.11.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="faiss-faster-search,faiss-indexes,faiss-choose-an-index,pgvector-ivfflat,faiss-library-paper"></res-list>
