---
id: 9-rag/brute-force-search
title: Vector search by brute force
build: Exact nearest-neighbour search in NumPy. Pick the best k without sorting everything, time it at three sizes, compute the time at a million rows, and search in blocks when the rows do not fit in memory.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "numpy-matmul", "numpy-shapes"]
widget: brute-force-search
sources:
  - FAISS wiki, Guidelines to choose an index | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index | opened 2026-12-26
  - FAISS wiki, Brute force search without an index | https://github.com/facebookresearch/faiss/wiki/Brute-force-search-without-an-index | opened 2026-12-26
  - FAISS wiki, Faiss indexes | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes | opened 2026-12-26
  - FAISS wiki, Getting started | https://github.com/facebookresearch/faiss/wiki/Getting-started | opened 2026-12-26
  - FAISS wiki, FAQ | https://github.com/facebookresearch/faiss/wiki/FAQ | opened 2026-12-26
  - NumPy 2.4, argpartition | https://numpy.org/doc/2.4/reference/generated/numpy.argpartition.html | opened 2026-12-26
  - pgvector README | https://github.com/pgvector/pgvector | opened 2026-12-26
  - Sentence Transformers, Semantic Search | https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html | opened 2026-12-26
---

Compare the question with every row, keep the best ten. That is the whole algorithm. It needs no index and no tuning, and it is never wrong about which rows are nearest. Its one fault is that the work grows with every row you add. Before you put a vector database in front of a problem, you should know how far this gets you. In this lesson you build it properly, time it on your own machine, and compute where it stops being enough.

### What runs on this page

- **Your timings are yours.** The box and the cells measure in your browser. The numbers in the text were measured on an Apple M2 laptop and say so.
- **A million rows are computed, never built.** They would take 1.5 GB of your memory. Every table marks what was measured and what was computed.
- **The rows are random numbers**, not embeddings. A scan does the same work on both, so the time is the same.
- **FAISS**, the best-known library for this job, is quoted here and was not run.

## Predict

[Semantic search](#/l/9-rag/semantic-search) ended with `D @ q`: one row per document, one dot product per row. An embedding model made each row from a document, and makes `q` from the question. Both are scaled to length 1.

<predict-q id="p-million" kind="number" answer="450" tolerance="30">

A scan of 100,000 rows takes 45 milliseconds and returns the best 10. Now you have 1,000,000 rows, and you ask for the best 5. About how many milliseconds does it take?

<div slot="reveal">

**About 450.** Ten times the rows, ten times the work. That you want 5 and not 10 changes nothing you could measure: every row has to be read before you know which ones are best.

Both halves are worth remembering. The time follows the number of rows in a straight line. And there are no early exits.

</div>
</predict-q>

## Play

Three things to try:

1. Press **Time the scan**. Compare the three measured rows. Does ten times the rows take about ten times as long?
2. Read the last line of the table. It is marked *computed*. How long would a million rows take you?
3. Move the slider to 50 questions per second. How many processor cores does that keep busy?

<scan-timer id="st"></scan-timer>

The player scans the first eight of your rows, one at a time, and keeps the best three.

<flow-player flow="scan-rows" input-from="#st" title="Eight rows, a list of three"></flow-player>

## The idea

<catch-up id="dot-product">

In this lesson: a row and a question each have 384 numbers. Their score is 384 multiplications, added up. All rows have length 1, so a higher score means a more similar row.

</catch-up>

The search has two parts. **Score** every row. **Keep** the k best. This is called [[exact search|exact-search]], brute force or a full scan. The rows it returns are the k [[nearest neighbours|nearest-neighbour]], without exception. You know it from databases: it is `SELECT … ORDER BY score LIMIT 10` on a column with no index.

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="The bill of a scan: rows times numbers per row gives the multiplications, times 4 bytes gives the memory that must be read. How many results you want is not in the formula.">
  <text x="14" y="34" font-size="21">rows × numbers per row</text>
  <path class="ink hl" d="M12 44 Q120 51 236 43"/>
  <text x="256" y="34" font-size="18">= multiplications</text>
  <text x="14" y="82" font-size="21">… × 4 bytes</text>
  <text x="256" y="82" font-size="18">= memory to read</text>
  <text x="14" y="126" font-size="18">1,000,000 × 384 = 384 million, 1.5 GB</text>
  <text x="14" y="158" font-size="16" class="soft">for ONE question. k is not in the formula</text>
</svg>
</figure>

Work one out by hand. 100,000 rows of 384 numbers are 38.4 million numbers. At 4 bytes each, that is 153.6 MB.

<predict-q id="p-dims" kind="number" answer="4">

You switch to an embedding model that gives 1,536 numbers per row where the old one gave 384. How many times as long does the same scan take, about?

<div slot="reveal">

**4 times.** 1,536 ÷ 384 = 4: four times the multiplications and four times the bytes. Longer rows are paid for on every question. The box in Play lets you test it.

</div>
</predict-q>

An index makes the search faster by not reading everything. That means it can miss a near row. [HNSW](#/l/9-rag/hnsw-1-the-graph) and [IVF](#/l/9-rag/ivf) do this in two different ways. To know how many rows an index misses, somebody has to find the true ones. That is the second job of brute force, and it stays when the first is over.

## Code along

Already loaded: `rows(n, d)` makes n random rows of length 1. `clock(work)` gives the milliseconds of one call. `SMALL` has 2,000 rows of 16 numbers around eight topics, and `ASK` has 50 questions. These two are the same on every machine.

### Step 1: the best k, without sorting everything

`np.argsort` puts all rows in order, to give you ten. `np.argpartition` does less: it moves the k smallest to the front and stops. Inside that group the order is undefined, says its documentation. So you partition first, and then sort only the k survivors.

Both functions put *small* values first. You want the highest scores.

<py-cell id="s1-topk" title="Step 1 · partition, then sort ten" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
def top_k(scores, k):
    k = min(k, len(scores))                          # you may ask for more rows than there are
    some = np.argpartition(____, k - 1)[:k]          # the numbers of the k best rows, in no useful order
    return some[np.argsort(____)]                    # the same k rows, best first

scores = SMALL @ ASK[0]
print("scores:", scores.shape)
best = top_k(scores, 5)
print("rows:  ", best.tolist())
print("scores:", [round(float(s), 3) for s in scores[best]])
</script>
<script type="text/x-python" data-part="solution">
def top_k(scores, k):
    k = min(k, len(scores))                          # you may ask for more rows than there are
    some = np.argpartition(-scores, k - 1)[:k]       # the numbers of the k best rows, in no useful order
    return some[np.argsort(-scores[some])]           # the same k rows, best first

scores = SMALL @ ASK[0]
print("scores:", scores.shape)
best = top_k(scores, 5)
print("rows:  ", best.tolist())
print("scores:", [round(float(s), 3) for s in scores[best]])
</script>
<script type="text/x-python" data-part="check">
_s = np.array([0.2, 0.9, -0.5, 0.7, 0.1, 0.8])
_g = [int(i) for i in top_k(_s, 3)]
assert _g != [2, 4, 0] and set(_g) != {0, 2, 4}, "You returned the three WORST rows. Both functions put small values first, so give them the scores with a minus sign: -scores."
assert len(_g) == 3 and set(_g) == {1, 3, 5}, f"For the scores 0.2, 0.9, -0.5, 0.7, 0.1, 0.8 the best three are rows 1, 5 and 3. You returned {_g}. argpartition needs -scores, all of them."
assert _g == [1, 5, 3], f"The right rows in the wrong order: {_g}. They should be best first, [1, 5, 3]. The second gap sorts only the survivors, by their negative scores: -scores[some]."
assert [int(i) for i in top_k(_s, 99)] == [1, 5, 3, 0, 4, 2], "Asking for 99 of 6 rows should return all six, best first. Keep the line with min."
for _q in ASK:
    _all = SMALL @ _q
    assert top_k(_all, 10).tolist() == np.argsort(-_all)[:10].tolist(), "On one of the 50 questions your ten differ from a full sort. The second gap must use the scores of the survivors: -scores[some]."
</script>
<div data-hint>The first gap gets every score, turned around: <code>-scores</code>. Now the highest score is the smallest number.</div>
<div data-hint>The second gap gets k scores, those of the survivors: <code>-scores[some]</code>. An <code>IndexError</code> means you sorted all the scores there, and used the result on a list of k.</div>
</py-cell>

Row 354 is the nearest, and the rows after it follow in order. This is an exact answer: no row was left out.

### Step 2: the bill

<catch-up id="numpy-matmul">

In this lesson: `(1000000, 384) @ (384,)` gives a million scores. It reads every number of the matrix once.

</catch-up>

Before you measure, compute. How many multiplications does one question cost, and how many gigabytes does it read?

<py-cell id="s2-bill" title="Step 2 · multiplications and gigabytes" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
def bill(n, d, bytes_each=4):
    multiplications = ____
    gigabytes = ____ / 1e9
    return multiplications, gigabytes

for n, d in [(1_000, 384), (100_000, 384), (1_000_000, 384), (1_000_000, 1536)]:
    m, gb = bill(n, d)
    print(f"{n:>9,} rows of {d:>4}: {m / 1e6:>7,.1f} million multiplications, {gb:.4f} GB")

print("in NumPy:", rows(1_000, 384).nbytes, "bytes for 1,000 rows")
</script>
<script type="text/x-python" data-part="solution">
def bill(n, d, bytes_each=4):
    multiplications = n * d
    gigabytes = multiplications * bytes_each / 1e9
    return multiplications, gigabytes

for n, d in [(1_000, 384), (100_000, 384), (1_000_000, 384), (1_000_000, 1536)]:
    m, gb = bill(n, d)
    print(f"{n:>9,} rows of {d:>4}: {m / 1e6:>7,.1f} million multiplications, {gb:.4f} GB")

print("in NumPy:", rows(1_000, 384).nbytes, "bytes for 1,000 rows")
</script>
<script type="text/x-python" data-part="check">
_m, _g = bill(1_000_000, 384)
assert _m == 384_000_000, f"A million rows of 384 numbers cost 384,000,000 multiplications. Yours: {_m:,}. It is n * d."
assert abs(_g - 1.536) < 1e-9, f"384 million numbers of 4 bytes are 1.536 GB. Yours: {_g}. Multiply by bytes_each before you divide by 1e9."
assert abs(bill(1_000, 1536, 8)[1] - 0.012288) < 1e-12, "With numbers of 8 bytes the memory doubles. Use bytes_each, not a fixed 4."
</script>
<div data-hint>Every number of every row is multiplied once: <code>n * d</code>.</div>
<div data-hint>The memory: <code>multiplications * bytes_each</code>, before the division.</div>
</py-cell>

The last line is a check against NumPy itself: 1,536,000 bytes for 1,000 rows, as computed.

### Step 3: measure small, compute large

Now the clock. Measure three sizes that fit easily, then scale the largest one up. The largest is the best guide: with few rows, the fixed costs of a call are still visible, and all rows may fit in the processor's fast cache.

<py-cell id="s3-time" title="Step 3 · three measurements and a computed million" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
SIZES = (1_000, 10_000, 30_000)
ALL = rows(max(SIZES), 384)
q = rows(1, 384, seed=99)[0]

measured = {}
for n in SIZES:
    D = ALL[:n]                                       # the first n rows
    measured[n] = clock(lambda: top_k(____, 10))      # one whole search: score, then keep ten

def computed_ms(n, measured):
    largest = max(measured)                           # the largest number of rows we really timed
    return ____                                       # its time, scaled to n rows

for n, ms in measured.items():
    print(f"{n:>9,} rows: {ms:8.2f} ms   measured")
for n in (100_000, 1_000_000):
    print(f"{n:>9,} rows: {computed_ms(n, measured):8.2f} ms   COMPUTED")
</script>
<script type="text/x-python" data-part="solution">
SIZES = (1_000, 10_000, 30_000)
ALL = rows(max(SIZES), 384)
q = rows(1, 384, seed=99)[0]

measured = {}
for n in SIZES:
    D = ALL[:n]                                       # the first n rows
    measured[n] = clock(lambda: top_k(D @ q, 10))     # one whole search: score, then keep ten

def computed_ms(n, measured):
    largest = max(measured)                           # the largest number of rows we really timed
    return measured[largest] * n / largest            # its time, scaled to n rows

for n, ms in measured.items():
    print(f"{n:>9,} rows: {ms:8.2f} ms   measured")
for n in (100_000, 1_000_000):
    print(f"{n:>9,} rows: {computed_ms(n, measured):8.2f} ms   COMPUTED")
</script>
<script type="text/x-python" data-part="check">
assert set(measured) == set(SIZES) and all(ms > 0 for ms in measured.values()), "Keep the three measured sizes as they were."
_got = computed_ms(1_000_000, {1_000: 1.0, 100_000: 50.0})
assert _got != 1000.0, "You scaled up the SMALLEST measurement. Use measured[largest]: with few rows, fixed costs and the cache distort the time."
assert abs(_got - 500.0) < 1e-6, f"If 100,000 rows take 50 ms, a million should take 500 ms. Yours: {_got}. It is measured[largest] * n / largest."
assert measured[SIZES[-1]] > measured[SIZES[0]], "30,000 rows were not slower than 1,000. Did the first gap use D? It should be D @ q."
</script>
<div data-hint>The first gap is the scores of the n rows: <code>D @ q</code>. Not <code>ALL @ q</code>, which would time the same size three times.</div>
<div data-hint>Time per row, times the new number of rows: <code>measured[largest] * n / largest</code>.</div>
</py-cell>

Compare your numbers with these. They come from the box in Play, a plain JavaScript loop on one thread, run outside the browser on an Apple M2 with other programs open. Each is the middle of five measurements, for rows of 384 numbers.

| Rows | One question | |
|---|---|---|
| 1,000 | 0.44 ms | measured |
| 10,000 | 5.0 ms | measured |
| 100,000 | 44.6 ms | measured. Two later runs gave 50 and 66 |
| 1,000,000 | about 450 ms | computed from the 100,000 rows, not measured |

The same 1,000 rows took 15.9 ms in a pure Python loop on that laptop: 36 times as long. So "brute force is slow" is often a statement about the loop.

### Step 4: more rows than memory

A million rows of 1,536 numbers need 6.1 GB. When they do not fit, read them from disk in blocks. Take the best k of each block, merge them with the best so far, and forget the rest.

Mind the numbering: `top_k` counts from 0 inside each block.

<py-cell id="s4-blocks" title="Step 4 · one block at a time" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
def search_blocks(blocks, q, k):
    ids, best, start = np.array([], dtype=int), np.array([]), 0       # start: the number of the block's first row
    for block in blocks:
        scores = block @ q
        here = top_k(scores, k)
        ids = np.concatenate([ids, ____])             # their row numbers in the WHOLE collection
        best = np.concatenate([best, scores[here]])
        keep = top_k(best, k)                         # of the old best and the new ones, keep k
        ids, best = ids[keep], best[keep]
        start += ____
    return ids

blocks = [SMALL[:700], SMALL[700:1400], SMALL[1400:]]                  # imagine each one read from disk
print("in blocks:", search_blocks(blocks, ASK[0], 5).tolist())
print("at once:  ", top_k(SMALL @ ASK[0], 5).tolist())
</script>
<script type="text/x-python" data-part="solution">
def search_blocks(blocks, q, k):
    ids, best, start = np.array([], dtype=int), np.array([]), 0       # start: the number of the block's first row
    for block in blocks:
        scores = block @ q
        here = top_k(scores, k)
        ids = np.concatenate([ids, here + start])     # their row numbers in the WHOLE collection
        best = np.concatenate([best, scores[here]])
        keep = top_k(best, k)                         # of the old best and the new ones, keep k
        ids, best = ids[keep], best[keep]
        start += len(block)
    return ids

blocks = [SMALL[:700], SMALL[700:1400], SMALL[1400:]]                  # imagine each one read from disk
print("in blocks:", search_blocks(blocks, ASK[0], 5).tolist())
print("at once:  ", top_k(SMALL @ ASK[0], 5).tolist())
</script>
<script type="text/x-python" data-part="check">
_b = [SMALL[:300], SMALL[300:1500], SMALL[1500:]]
for _q in ASK[:20]:
    _want, _have = top_k(SMALL @ _q, 10).tolist(), search_blocks(_b, _q, 10).tolist()
    assert max(_have) >= 1200 or max(_want) < 1200, "Every row number you returned is near or below 1200, the size of the largest block, so these are numbers inside a block. Add where the block starts, here + start, and let start grow by the length of each block, len(block)."
    assert _have == _want, f"In blocks you found {_have}, and at once it is {_want}. The answers must be identical. These blocks have 300, 1,200 and 500 rows, so start must grow by len(block), not by a fixed number and not by k."
</script>
<div data-hint>Row 5 of a block that starts at row 700 is row 705: <code>here + start</code>.</div>
<div data-hint>The next block starts where this one ended: <code>len(block)</code>.</div>
</py-cell>

Same five rows, and only one block was in memory at a time. It is still exact, because a row that is among the best ten of everything is also among the best ten of its own block. The next experiment shows what happens when that argument is bent a little.

## Break it

<break-it id="b1">

**Experiment 1: save some traffic.** The 2,000 rows are spread over four servers. You want the best 10. Each server searches its own 500 rows and sends its best to you, and you merge. A colleague says: "Four servers times three is twelve. That is enough for a top 10." The cell tries it twice: once with each topic kept on one server, once with every topic spread over all four.

<predict-q id="b1-p" kind="number" answer="10">

How many rows must each server send, so that the merged top 10 is right for *every* question?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · four servers, three rows each" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
def ask_servers(servers, q, each, k=10):
    numbers, scores = [], []
    for held in servers:                              # held: the row numbers on this server
        s = SMALL[held] @ q
        best = top_k(s, each)                         # it sends only its own best few
        numbers.append(held[best])
        scores.append(s[best])
    numbers, scores = np.concatenate(numbers), np.concatenate(scores)
    return numbers[top_k(scores, k)]

by_topic = [np.array([i for i in range(2000) if i % 8 // 2 == s]) for s in range(4)]     # two topics per server
spread = [np.array([i for i in range(2000) if i // 8 % 4 == s]) for s in range(4)]       # a quarter of each topic

for name, servers in (("a topic on one server", by_topic), ("topics spread out", spread)):
    for each in (3, 5, 10):
        found = [recall(ask_servers(servers, q, each), top_k(SMALL @ q, 10)) for q in ASK]
        print(f"{name:22} each sends {each:>2}: {sum(found) / len(found):.3f} of the true ten found")
</script>
</py-cell>

<div slot="why">

**10.** The ten best rows can all be on one server. If it sends three, the other seven are lost, and weaker rows from other servers fill their places. You get ten results and no error.

With each topic on one server that is the normal case: 0.402 of the true ten were found, averaged over the 50 questions. With topics spread out, three rows each found 0.886, and five rows each 0.998. Those numbers look good enough to ship. They are still not exact, and they depend on how the rows happen to lie.

With ten each it is 1.000 in both. So the rule is simple: **every part returns k**. It costs little: 40 row numbers and 40 scores. If you send fewer on purpose, you have built an approximate search. Then measure its recall, as you would for any index.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a question with 64-bit numbers.** `D` holds 20,000 rows as 32-bit numbers. The question comes from an API as a Python list, and `np.array(list)` makes 64-bit numbers. Nothing fails.

<predict-q id="b2-p" kind="number" answer="61.44" tolerance="0.5">

NumPy cannot multiply a 32-bit array with a 64-bit one directly. It first makes both 64-bit. `D` has 30.72 MB. How many MB is that copy of it?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one array of the wrong type" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
D = rows(20_000, 384)
q32 = rows(1, 384, seed=99)[0]
q64 = np.array(q32.tolist())                          # what you get from a list of Python numbers

print("types:   ", D.dtype, q32.dtype, q64.dtype)
print("products that exist:", [t for t in np.matmul.types if t[0] in "fd"], "  f: 32 bits, d: 64 bits")
print("D:       ", D.nbytes / 1e6, "MB,  as 64 bits:", D.astype(np.float64).nbytes / 1e6, "MB")
print("results: ", (D @ q32).dtype, (D @ q64).dtype)
print("same ten:", top_k(D @ q32, 10).tolist() == top_k(D @ q64, 10).tolist())

fast, slow = clock(lambda: D @ q32), clock(lambda: D @ q64)
print(f"32-bit question {fast:.2f} ms, 64-bit question {slow:.2f} ms: {slow / fast:.1f} times")
</script>
</py-cell>

<div slot="why">

**61.44 MB**, for every question. The list of products has one for two 32-bit arrays (`ff->f`) and one for two 64-bit arrays (`dd->d`), and none for a mixture. So the whole matrix is converted, used once and thrown away. How much slower that is depends on your machine: the last line is your number, not ours.

The answer is the same, so no test of correctness finds this. The fix is one call where the question enters: `np.asarray(q, dtype=np.float32)`. Assert the type there. FAISS avoids the trap by being strict. Its tutorial says that the type "must be `float32`".

</div>
</break-it>

## In real models

What lasts:

- **A scan costs rows × numbers per row, for every question.** Not k, and not how hard the question is.
- **It has nothing to tune, train or rebuild.** A new row is searchable at once, and a deleted row leaves no hole.
- **It is the yardstick.** Every claim that an index has "95% recall" was made by comparing it with an exact search.
- **The step to an index is a trade of accuracy for speed.** Take it when a measurement asks for it.

<right-now checked="2026-12-26">

**What the tools say about exact search.** Read on their own pages on 26 December 2026. None of them was run for this lesson. <claim-tag kind="documented"></claim-tag>

| | Exact search there | In their words |
|---|---|---|
| **FAISS** | `IndexFlatIP` for dot products, `IndexFlatL2` for distances | "The only index that can guarantee exact results is the IndexFlatL2 or IndexFlatIP. It provides the baseline for results for the other indexes." |
| **pgvector** (Postgres) | What you get before you create an index | "By default, pgvector performs exact nearest neighbor search, which provides perfect recall." |
| **Sentence Transformers** | A comparison with all rows by hand | "For small corpora (up to about 1 million entries), we can perform semantic search with a manual implementation" |

**When FAISS advises against an index.** "If you plan to perform only a few searches (say 1000-10000), the index building time will not be amortized by the search time." An evaluation run over your labelled questions is such a case.

**What a million rows weigh**, with 4 bytes per number (our arithmetic): 384 numbers, 1.5 GB. 768 numbers, 3.1 GB. 1,536 numbers, 6.1 GB. 3,072 numbers, 12.3 GB. pgvector stores `4 * dimensions + 8` bytes per vector.

Sources: [FAISS: choosing an index](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index) · [FAISS: brute force without an index](https://github.com/facebookresearch/faiss/wiki/Brute-force-search-without-an-index) · [pgvector](https://github.com/pgvector/pgvector) · [Sentence Transformers](https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html)

</right-now>

**What to do on Monday.** Count your rows and your busiest second. Run step 3 on the server you would use, with your number of dimensions. If the computed time and the number of cores are acceptable, ship the scan. Write down the row count at which they no longer will be, and set an alert there.

## Go deeper

### Cores, not only milliseconds

450 ms may be fine for one user. The second question is how many users ask at once. A scan keeps a core busy for its whole length, so the arithmetic is that of any CPU-bound service:

- One question reads `n × d × 4` bytes. On the laptop above, 153.6 MB took 44.6 ms, which is 3.4 GB per second for one thread.
- A million rows are 1.536 GB, so 0.452 seconds of one core per question.
- At 5 questions per second, 5 × 0.452 = 2.26 cores are busy without a break.
- Nobody runs a service at 100% busy, because questions then queue. At a target of 60% busy, you need 2.26 ÷ 0.6 = 3.8, so 4 cores.

<py-cell id="d1-cores" title="Exercise · how many cores?" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
from math import ceil

def cores(n, d, per_second, gb_per_s, busy=0.6):
    seconds = ____                                    # of one core, for one question
    return ceil(____)                                 # whole cores, each busy only part of the time

for n in (10_000, 100_000, 1_000_000, 10_000_000):
    print(f"{n:>10,} rows, 5 questions per second: {cores(n, 384, 5, 3.4):>3} cores")

D, q = rows(30_000, 384), rows(1, 384, seed=99)[0]
print(f"your speed: {D.nbytes / 1e9 / (clock(lambda: D @ q) / 1000):.1f} GB per second")
</script>
<script type="text/x-python" data-part="solution">
from math import ceil

def cores(n, d, per_second, gb_per_s, busy=0.6):
    seconds = n * d * 4 / 1e9 / gb_per_s              # of one core, for one question
    return ceil(seconds * per_second / busy)          # whole cores, each busy only part of the time

for n in (10_000, 100_000, 1_000_000, 10_000_000):
    print(f"{n:>10,} rows, 5 questions per second: {cores(n, 384, 5, 3.4):>3} cores")

D, q = rows(30_000, 384), rows(1, 384, seed=99)[0]
print(f"your speed: {D.nbytes / 1e9 / (clock(lambda: D @ q) / 1000):.1f} GB per second")
</script>
<script type="text/x-python" data-part="check">
assert cores(1_000_000, 384, 5, 3.4) != 3, "You got 3, which is the number with every core busy all the time. Leave room for bursts: divide by busy."
assert cores(1_000_000, 384, 5, 3.4) == 4, f"A million rows, 5 questions per second, 3.4 GB per second and 60% busy need 4 cores. Yours: {cores(1_000_000, 384, 5, 3.4)}. Seconds per question: n * d * 4 bytes / 1e9 / gb_per_s."
assert cores(1_000_000, 384, 50, 3.4) == 38, f"At 50 questions per second it should be 38 cores. Yours: {cores(1_000_000, 384, 50, 3.4)}. Multiply the seconds by per_second."
assert cores(100_000, 1536, 5, 10.0, busy=0.5) == 1, "Use all of the arguments: d, gb_per_s and busy too."
</script>
<div data-hint>Gigabytes to read, divided by gigabytes per second: <code>n * d * 4 / 1e9 / gb_per_s</code>.</div>
<div data-hint>Busy cores are <code>seconds * per_second</code>. Dividing by <code>busy</code> leaves room.</div>
</py-cell>

Four cores for a million rows at 5 questions per second. 38 at ten million, or at a million with 50 per second. This is where the index starts to pay: not at a magic row count, but where rows × traffic becomes a bill you do not want.

Splitting one search over several cores makes one question faster. It does not reduce the total work, so it does not raise the traffic you can carry.

### Why keeping the best ten is nearly free

A scan does not have to store a million scores and partition them. It can keep a list of k and compares each new score with the weakest in it. That is the flow you played. How often does the list change?

Think of row number i in random order. It enters the list only if it is among the k best of the first i rows. The chance of that is k ÷ i. For k = 10, row 100 enters with a chance of 1 in 10, and row 100,000 with 1 in 10,000. Add up the chances and you have the expected number of changes.

The right structure for the list is a [[heap]]: it keeps the *weakest* of its entries at the front, which is the one you compare with.

<py-cell id="d2-heap" title="Exercise · how often does the list change?" uses="full_scan" packages="numpy">
<script type="text/x-python" data-part="starter">
import heapq

def scan(scores, k):
    best, changes = [], 0                             # a heap: best[0] is always the weakest one kept
    for i, s in enumerate(scores):
        if len(best) < k:
            heapq.heappush(best, (s, i))
            changes += 1
        elif ____:                                    # better than the weakest?
            heapq.heapreplace(best, (s, i))           # out with the weakest, in with this one
            changes += 1
    return [i for s, i in sorted(best, reverse=True)], changes

def expected_changes(n, k):
    return sum(min(1, ____) for i in range(1, n + 1))  # the chance that row number i enters

runs = [scan((SMALL @ q).tolist(), 10) for q in ASK]
print("changes, average of 50 questions:", sum(c for _, c in runs) / len(runs))
print("expected for 2,000 rows:         ", round(expected_changes(2_000, 10), 1))
print("expected for 1,000,000 rows:     ", round(expected_changes(1_000_000, 10), 1))
</script>
<script type="text/x-python" data-part="solution">
import heapq

def scan(scores, k):
    best, changes = [], 0                             # a heap: best[0] is always the weakest one kept
    for i, s in enumerate(scores):
        if len(best) < k:
            heapq.heappush(best, (s, i))
            changes += 1
        elif s > best[0][0]:                          # better than the weakest?
            heapq.heapreplace(best, (s, i))           # out with the weakest, in with this one
            changes += 1
    return [i for s, i in sorted(best, reverse=True)], changes

def expected_changes(n, k):
    return sum(min(1, k / i) for i in range(1, n + 1))  # the chance that row number i enters

runs = [scan((SMALL @ q).tolist(), 10) for q in ASK]
print("changes, average of 50 questions:", sum(c for _, c in runs) / len(runs))
print("expected for 2,000 rows:         ", round(expected_changes(2_000, 10), 1))
print("expected for 1,000,000 rows:     ", round(expected_changes(1_000_000, 10), 1))
</script>
<script type="text/x-python" data-part="check">
_r, _c = scan([0.5, 0.1, 0.9, 0.3, 0.7, 0.2], 2)
assert _r == [2, 4], f"The best two of 0.5, 0.1, 0.9, 0.3, 0.7, 0.2 are rows 2 and 4. Yours: {_r}. A new score goes in when it is HIGHER than the weakest kept one: s > best[0][0]."
assert _c == 4, f"The list should change 4 times: two to fill it, then for 0.9 and for 0.7. Yours changed {_c} times. Replace only when the new score is better than best[0][0]."
assert all(scan((SMALL @ q).tolist(), 10)[0] == top_k(SMALL @ q, 10).tolist() for q in ASK[:10]), "The heap and top_k disagree on a question. Compare with best[0][0], the weakest."
assert abs(expected_changes(2_000, 10) - 62.494) < 0.01, f"For 2,000 rows and k = 10 expect about 62.5 changes. Yours: {expected_changes(2_000, 10):.2f}. The chance for row i is k / i."
</script>
<div data-hint>The entries are pairs of score and row number. The weakest score is <code>best[0][0]</code>.</div>
<div data-hint>Of the first i rows, k are among the best k: <code>k / i</code>.</div>
</py-cell>

61.1 changes on average for 2,000 rows, against 62.5 expected. For a million rows the expectation is only 124.6. So for all but about 125 of a million rows, "keep the best ten" is one comparison that says no. The cost is in the multiplications. This also explains the answer to the first question of this lesson.

One case breaks it: rows stored from worst to best. Then every row enters. It is rare, and shuffling cures it.

### Distance or dot product?

FAISS offers a flat index for each. For rows and questions of length 1 they give the same order. Write the squared distance out:

$$\|q - x\|^2 = \|q\|^2 + \|x\|^2 - 2\,q \cdot x = 2 - 2\,q \cdot x$$

The only part that changes from row to row is the dot product, with a minus. So the smallest distance is the highest dot product. By hand: q = [1, 0] and x = [0.6, 0.8] have a dot product of 0.6. Their squared distance is 0.4² + 0.8² = 0.8, and 2 − 2 × 0.6 = 0.8.

If rows are *not* of length 1, cosine similarity, dot product and distance can disagree, and nothing warns you. [The embeddings lesson](#/l/0-start/embeddings-map) compares them. Scale once when you store, and scale the question too.

### Filters are easy here

"Only documents this user may read" is hard for an index and trivial for a scan. Pick the allowed rows first, then search only those: `top_k(D[allowed] @ q, k)`. It is exact, and it gets *faster* as the filter gets stricter. pgvector's README recommends this path for narrow filters: exact indexes on the filter column "work well for conditions that match a low percentage of rows". What an approximate index does with a filter is the subject of [Metadata filtering](#/l/9-rag/metadata-filtering).

This often settles the question of scale. Ten million rows in total sounds like a job for an index. If each customer searches only their own 20,000, every search is a small scan.

### Many questions at once

`Q @ D.T` scores a whole batch of questions, and does exactly as many multiplications as one question at a time. It can still be faster, because the processor reuses what it has just loaded. FAISS's FAQ: "Matrix-matrix multiplications are often much faster than the corresponding amount of matrix-vector multiplications." <claim-tag kind="documented"></claim-tag> We did not measure it. It helps an evaluation run or a nightly job. A user who waits alone does not have a batch.

The result has one score per question and row. 1,000 questions and a million rows are a billion scores, 4 GB. So batches are combined with the blocks of step 4.

### Exact about what?

An exact search returns the nearest **vectors**. Three things it does not promise:

- **A relevant answer.** If the embedding model places the right document far away, brute force will faithfully miss it. When a scan fails on a question, no index setting will help. The fault is in the text, the pieces or the model. [Retrieval metrics](#/l/9-rag/retrieval-metrics) measures that kind of recall.
- **Different answers.** A document stored ten times fills all ten places, exactly.
- **The same row on a tie.** NumPy's documentation says which one you get is not guaranteed. Sort ties by id if a test depends on it.

Two kinds of recall are easy to mix up. One asks: of the *relevant documents*, how many were found? The other asks: of the *true nearest rows*, how many did the index find? An exact search always scores 1.0 on the second and can score 0 on the first.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Crossed out: exact means the answer is right. Below: exact means no nearer row exists.">
  <text x="14" y="36" font-size="22">exact = the answer is right</text>
  <path class="ink no" d="M8 31 L292 22"/>
  <text x="14" y="84" font-size="22">exact = no nearer row exists</text>
  <path class="ink hl" d="M12 94 Q150 102 296 93"/>
  <text x="14" y="130" font-size="16" class="soft">near in the model's numbers. the model can be wrong</text>
</svg>
</figure>

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The right ten in a strange order | `argpartition` without the second sort | Print the scores of the results: they should fall |
| `kth out of bounds` for a small customer | k is larger than the number of rows | `k = min(k, len(scores))` |
| Results are the least similar rows | A missing minus sign | Search for a stored row: it must find itself first |
| Twice the memory, slower, same answers | A 64-bit question or matrix | Assert `dtype == float32` where data enters |
| Row numbers are too small | Numbers inside a block, without the block's start | Compare with one search over everything |
| A few results are worse than they should be, only in production | Each server sends fewer than k | Send k from each |
| After a deletion every answer is one off | The matrix shrank and the list of ids did not. FAISS warns that removal from a flat index "changes the numbering" | Delete from both in one step |
| The measured time is far too good | Only a tiny matrix was timed, and it fits in the cache | Time the largest size you can afford |

### Interview questions

**How would you search 50,000 embeddings?** With a scan. At 384 numbers per row that is 77 MB and about 19 million multiplications. By the laptop's measurement it takes about 22 ms on one core. It is exact, needs no extra service, and handles filters and updates without special care.

**When would you leave brute force?** When rows × traffic costs too many cores, or one scan is slower than the time limit. Measure on the target machine at the largest size that fits and scale up. Then check whether a filter, such as the customer, already makes each search small.

**Why does k hardly matter for the time?** Every row must be scored. Keeping the best k costs one comparison for nearly every row: for k = 10 and a million rows in random order the list changes about 125 times.

**You shard over 8 servers and want the top 20. What does each return?** 20. All of the best 20 can be on one server. Fewer makes the search approximate, without any error.

**Your index reports 97% recall. Against what?** It should be an exact search over the same rows with the same questions. Ask how many questions, which k, and whether they were real ones. It says nothing about whether the documents were relevant.

**Does splitting a scan over 8 cores let you serve 8 times the traffic?** No. One question gets up to 8 times faster and uses 8 cores while it runs. The core-seconds per question are the same.

### Harder exercises

1. Give `search_blocks` a batch of questions: `Q` with shape `(m, d)`. Keep one list of k per question. Check it against a loop.
2. Change experiment 1 so that you find the smallest number of rows per server that gives a recall of at least 0.99 with topics spread out. Then sort `SMALL` by topic, cut it in four, and use the same number. What does it tell you about tuning on yesterday's data?
3. Store the rows as 16-bit numbers (`np.float16`) and convert each block back before the product. How many of the ten best stay the same over the 50 questions? What did you save, and what did you pay?
4. A build of an index takes 20 minutes of one core, and saves 0.4 seconds of one core per question (both numbers invented). After how many questions has it paid for itself? Compare with FAISS's advice above.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="rows times numbers per row">

What decides how long an exact search takes, and what surprisingly does not?

<div slot="answer">

The number of rows times the numbers per row. Ten times the rows is ten times the time. How many results you want hardly matters: every row has to be scored first, and for nearly all of them keeping the best k is one comparison.

</div>
</recall-q>
<recall-q id="r2">

You measured 30,000 rows and have to plan for a million. What do you do, and what do you write beside the number?

<div slot="answer">

Take the time of the largest measured size and multiply by 1,000,000 ÷ 30,000. Write "computed", and the machine it was measured on. Then multiply by the questions per second to get busy cores.

</div>
</recall-q>
<recall-q id="r3">

Ten servers hold parts of your rows. You want the best 10. How many must each send, and what happens with fewer?

<div slot="answer">

10 each. All ten best rows can be on one server. With fewer you still get ten results, some of them wrong, and no error. In our experiment, three rows from each of four servers found 0.402 of the true ten when each topic lived on one server.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="faiss-choose-an-index,faiss-brute-force,numpy-argpartition,faiss-library-paper,sbert-semantic-search-docs"></res-list>
