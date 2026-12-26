---
id: 9-rag/product-quantization
title: Product quantization: shrink the vectors
build: Turn each vector into a few small numbers, search with table lookups, and measure the bytes saved against the neighbours lost.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "vectors", "python-comprehensions"]
widget: product-quantization
sources:
  - Jégou, Douze and Schmid, Product Quantization for Nearest Neighbor Search (title, authors and date checked; the full text could not be opened) | https://doi.org/10.1109/TPAMI.2010.57 | 2011-01
  - Douze et al., The Faiss library | https://arxiv.org/abs/2401.08281 | 2025-10-23
  - FAISS wiki, Guidelines to choose an index | https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index | opened 2026-12-26
  - FAISS wiki, Faiss indexes | https://github.com/facebookresearch/faiss/wiki/Faiss-indexes | opened 2026-12-26
  - FAISS wiki, Fast accumulation of PQ and AQ codes (FastScan) | https://github.com/facebookresearch/faiss/wiki/Fast-accumulation-of-PQ-and-AQ-codes-(FastScan) | opened 2026-12-26
  - FAISS wiki, FAQ | https://github.com/facebookresearch/faiss/wiki/FAQ | opened 2026-12-26
  - FAISS source, Clustering.h | https://github.com/facebookresearch/faiss/blob/main/faiss/Clustering.h | opened 2026-12-26
  - Qdrant, Quantization | https://qdrant.tech/documentation/guides/quantization/ | opened 2026-12-26
---

Ten million embeddings of 1,536 numbers take 61 GB of memory. The search needs them in memory, so you pay for it all day. Product quantization (PQ) replaces each vector with a short code. In a common setting the 61 GB become about 1 GB. The price is that every distance becomes an estimate, and some true neighbours get lost. In this lesson you build it, and you measure both sides of that trade.

### What runs on this page

- **The vectors in the cells are invented**: 500 vectors of 32 numbers, in 25 loose groups, and 20 queries. No text stands behind them. They are small, so every cell finishes quickly.
- **Everything is plain Python.** FAISS, the best-known library for this, is **not** run here. Where we describe FAISS, we quote its documentation.
- **Real embeddings** appear once, in Go deeper, with results computed by the lesson's script.

## Predict

<predict-q id="p-times" kind="number" answer="64">

A vector has 1,536 numbers of 4 bytes each. You cut it into 96 pieces and store one byte for each piece. How many times smaller is it?

<div slot="reveal">

**64 times.** 1,536 × 4 = 6,144 bytes. 96 pieces × 1 byte = 96 bytes. 6,144 / 96 = 64.

One byte can only name 256 different things, and a piece is 16 numbers. So the byte cannot *be* the piece. It has to point at something. That is the whole idea.

</div>
</predict-q>

## Play

The box compresses the 500 vectors and runs the 20 queries. **Recall@10** is the share of the true 10 nearest neighbours that the compressed search also returns.

1. Move **pieces** from 8 to 16, then to 2. What happens to the bytes, and what to recall?
2. Compare the two rows of bars. They show one vector, original and rebuilt from its code. At which setting do they stop looking alike?
3. Go back to 8 pieces. Set **read originals again** to 50. Compare the recall with 16 pieces and no second reading.

<pq-lab id="pq"></pq-lab>

The player measures one stored vector against one query, piece by piece.

<flow-player flow="pq-lookup" input-from="#pq" title="A distance without the vector"></flow-player>

## The idea

Think of a colour picker. A photo can hold millions of colours. A GIF keeps a palette of at most 256 and stores, for each pixel, the number of the nearest palette colour. PQ does the same with vectors. The palette is called a [[codebook]], and an entry in it is a **centroid**: the middle point of a group of similar vectors.

One palette for whole vectors would be far too coarse. With 256 entries, 10 million vectors would collapse onto 256 points. So PQ cuts every vector into pieces and keeps **one codebook per piece**.

By hand, with 4 numbers, 2 pieces and 4 centroids each:

| | Piece 1 | Piece 2 |
|---|---|---|
| Codebook, entry 0 | [1, 0] | [1, 0] |
| entry 1 | [0, 1] | [0, 1] |
| entry 2 | [0.5, 0.5] | [0, 0] |
| entry 3 | [−1, 0] | [0.5, 0.5] |
| The vector [0.9, 0.1, 0.2, 0.8] | [0.9, 0.1] | [0.2, 0.8] |
| Nearest entry | 0 | 1 |

The code is `[0, 1]`. Rebuilt from the codebooks it says [1, 0, 0, 1]. Close, and not the same.

<predict-q id="p-many" kind="choice">

With 8 pieces and 16 centroids each, you store 8 × 16 = 128 centroids. How many different rebuilt vectors can the codes describe?

- 128
- About 4,000
- <span data-correct>About 4 billion</span>

<div slot="reveal">

**16⁸ = 4,294,967,296.** Each piece chooses freely, so the choices multiply. This is the "product" in the name. A code needs 8 × 4 bits, which is 4 bytes.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A vector is cut into pieces. Each piece is replaced by the number of its nearest centroid. Only those numbers are stored.">
  <text x="12" y="34" font-size="19">[ 0.9  0.1 | 0.2  0.8 ]</text>
  <path class="ink" d="M74 44 L74 72 M67 63 L74 74 L81 63 M168 44 L168 72 M161 63 L168 74 L175 63"/>
  <text x="252" y="64" font-size="16" class="soft">nearest entry, per piece</text>
  <text x="68" y="100" font-size="22">0</text>
  <text x="162" y="100" font-size="22">1</text>
  <path class="ink hl" d="M52 108 Q120 115 190 107"/>
  <text x="212" y="100" font-size="18">this is all we store</text>
  <text x="12" y="150" font-size="18" class="soft">the codebooks are stored once, for everybody</text>
</svg>
</figure>

**Searching.** The query stays as it is. Before the search, measure the distance from each query piece to each centroid of that piece, and write the results in a table. Every stored vector is a list of centroid numbers, so its distance is a sum of table entries.

Take the query [0, 1, 0, 1]. Its first piece is at squared distance 2 from entry 0, and its second piece is at 0 from entry 1. For the code `[0, 1]` that gives 2 + 0 = **2**. The true squared distance to the original vector is **1.70**. The lookup measured the distance to the *rebuilt* vector.

We use squared distances because they simply add up over the pieces. For vectors of length 1, the smallest distance is also the highest cosine, so the order is the one you know.

You know this pattern from databases: a column with few distinct values is stored as small ids and a dictionary. The comparison stops at one point. A dictionary gives back exactly what you put in. A codebook gives back something near it.

## Code along

Already loaded: `VECTORS` (500), `QUERIES` (20), `TRUTH` (the 10 true neighbours of each query), `distance2(a, b)` for squared distance, `split(v, pieces)`, and `nearest(piece, centroids)`, which returns the position of the closest centroid.

### Step 1: a vector becomes a code, and back

<py-cell id="s1-encode" title="Step 1 · encode and decode" uses="small_codes">
<script type="text/x-python" data-part="starter">
BOOKS = [[[1, 0], [0, 1], [0.5, 0.5], [-1, 0]],         # the codebook of piece 1
         [[1, 0], [0, 1], [0, 0], [0.5, 0.5]]]          # the codebook of piece 2

def encode(v, codebooks):
    return [____ for piece, book in zip(split(v, len(codebooks)), codebooks)]

def decode(code, codebooks):
    # Put the chosen centroids one after the other.
    return [x for number, book in zip(code, codebooks) for x in ____]

v = [0.9, 0.1, 0.2, 0.8]
code = encode(v, BOOKS)
print("code   ", code)
print("rebuilt", decode(code, BOOKS))
print("error  ", round(distance2(v, decode(code, BOOKS)), 2))
</script>
<script type="text/x-python" data-part="solution">
BOOKS = [[[1, 0], [0, 1], [0.5, 0.5], [-1, 0]],         # the codebook of piece 1
         [[1, 0], [0, 1], [0, 0], [0.5, 0.5]]]          # the codebook of piece 2

def encode(v, codebooks):
    return [nearest(piece, book) for piece, book in zip(split(v, len(codebooks)), codebooks)]

def decode(code, codebooks):
    # Put the chosen centroids one after the other.
    return [x for number, book in zip(code, codebooks) for x in book[number]]

v = [0.9, 0.1, 0.2, 0.8]
code = encode(v, BOOKS)
print("code   ", code)
print("rebuilt", decode(code, BOOKS))
print("error  ", round(distance2(v, decode(code, BOOKS)), 2))
</script>
<script type="text/x-python" data-part="check">
_c = encode([0.9, 0.1, 0.2, 0.8], BOOKS)
assert all(isinstance(n, int) for n in _c), f"A code holds positions, one whole number per piece. Yours: {_c}. nearest(piece, book) gives the position."
assert _c == [0, 1], f"[0.9, 0.1] is nearest to entry 0 and [0.2, 0.8] to entry 1, so the code is [0, 1]. Yours: {_c}."
assert encode([-0.9, 0.1, 0.4, 0.6], BOOKS) == [3, 3], "For another vector the code should be [3, 3]. Does each piece use its own codebook?"
_d = decode([3, 2], BOOKS)
assert _d != [3, 2], "decode returned the numbers themselves. Look each number up in its codebook: book[number]."
assert _d == [-1, 0, 0, 0], f"Entry 3 of the first codebook and entry 2 of the second give [-1, 0, 0, 0]. Yours: {_d}."
</script>
<div data-hint><code>nearest(piece, book)</code> returns the position of the closest entry. <code>TypeError: list indices must be integers</code> means your code holds centroids instead of their positions.</div>
<div data-hint>To go back, look the position up: <code>book[number]</code>.</div>
</py-cell>

### Step 2: learn the codebooks from data

Good centroids lie where the data is. **k-means** finds them: start from some of the points, assign every point to its nearest centroid, move each centroid to the middle of its points, and repeat. The lesson on [IVF](#/l/9-rag/ivf) uses the same method on whole vectors. Here `kmeans(points, seed=…)` is given. It returns 16 centroids.

What is new is what you feed it: piece `j` of *every* training vector.

<py-cell id="s2-train" title="Step 2 · one codebook per piece" uses="small_codes" needs="s1-encode">
<script type="text/x-python" data-part="starter">
def train(vectors, pieces):
    cut = [split(v, pieces) for v in vectors]            # cut[i][j] is piece j of vector i
    return [kmeans(____, seed=j) for j in range(pieces)]

def mean_error(vectors, codebooks):
    return sum(distance2(v, ____) for v in vectors) / len(vectors)      # against the vector rebuilt from its code

codebooks = train(VECTORS[:300], 8)
print(len(codebooks), "codebooks of", len(codebooks[0]), "centroids of", len(codebooks[0][0]), "numbers")
print("code of vector 0:", encode(VECTORS[0], codebooks))
print("mean error, 300 seen vectors: ", round(mean_error(VECTORS[:300], codebooks), 3))
print("mean error, 200 other vectors:", round(mean_error(VECTORS[300:], codebooks), 3))
</script>
<script type="text/x-python" data-part="solution">
def train(vectors, pieces):
    cut = [split(v, pieces) for v in vectors]            # cut[i][j] is piece j of vector i
    return [kmeans([row[j] for row in cut], seed=j) for j in range(pieces)]

def mean_error(vectors, codebooks):
    return sum(distance2(v, decode(encode(v, codebooks), codebooks)) for v in vectors) / len(vectors)      # against the vector rebuilt from its code

codebooks = train(VECTORS[:300], 8)
print(len(codebooks), "codebooks of", len(codebooks[0]), "centroids of", len(codebooks[0][0]), "numbers")
print("code of vector 0:", encode(VECTORS[0], codebooks))
print("mean error, 300 seen vectors: ", round(mean_error(VECTORS[:300], codebooks), 3))
print("mean error, 200 other vectors:", round(mean_error(VECTORS[300:], codebooks), 3))
</script>
<script type="text/x-python" data-part="check">
_b = train(VECTORS[:40], 8)
assert len(_b) == 8 and len(_b[0]) == 16, f"8 pieces need 8 codebooks of 16 centroids. Yours: {len(_b)} of {len(_b[0])}."
assert len(_b[0][0]) == 4, f"A centroid of one piece has 32 / 8 = 4 numbers. Yours has {len(_b[0][0])}. Give kmeans piece j of every vector: [row[j] for row in cut]."
assert _b[0] != _b[1] and max(abs(x - y) for a, b in zip(_b[5], kmeans([split(v, 8)[5] for v in VECTORS[:40]], seed=5)) for x, y in zip(a, b)) < 1e-9, "Codebook j must be learned from piece j of every vector: [row[j] for row in cut]. Did you use a fixed piece?"
_e = mean_error([[1, 0, 0, 1], [0.9, 0.1, 0.2, 0.8]], BOOKS)
assert _e != 0, "The error is 0, so you compared each vector with itself. Compare it with decode(encode(v, codebooks), codebooks)."
assert abs(_e - 0.05) < 1e-9, f"One vector is rebuilt exactly and the other with error 0.10, so the mean is 0.05. Yours: {_e:.3f}."
</script>
<div data-hint><code>[row[j] for row in cut]</code> collects piece j of every vector. <code>ValueError: both points must have the same number of dimensions</code> means that whole vectors went into <code>kmeans</code>.</div>
<div data-hint>First <code>encode</code>, then <code>decode</code> the result, both with the same codebooks.</div>
</py-cell>

The error on vectors that the codebooks never saw is larger. That matters, because in production most vectors arrive after the training.

### Step 3: distances by table lookup

This way of measuring, an exact query against compressed vectors, is called [[asymmetric distance|asymmetric-distance]].

<py-cell id="s3-table" title="Step 3 · a table, then sums" uses="small_codes">
<script type="text/x-python" data-part="starter">
def make_table(query, codebooks):
    # table[j][c]: squared distance from piece j of the query to centroid c of that piece
    return [[____ for centroid in book] for piece, book in zip(split(query, len(codebooks)), codebooks)]

def look_up(code, table):
    return sum(____ for row, number in zip(table, code))

codebooks = train(VECTORS[:300], 8)
codes = [encode(v, codebooks) for v in VECTORS]
query = QUERIES[0]
table = make_table(query, codebooks)

print("table:", len(table), "rows of", len(table[0]))
for i in TRUTH[0][:3] + [0]:
    print(f"vector {i:3}  exact {distance2(query, VECTORS[i]):.3f}   from its code {look_up(codes[i], table):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def make_table(query, codebooks):
    # table[j][c]: squared distance from piece j of the query to centroid c of that piece
    return [[distance2(piece, centroid) for centroid in book] for piece, book in zip(split(query, len(codebooks)), codebooks)]

def look_up(code, table):
    return sum(row[number] for row, number in zip(table, code))

codebooks = train(VECTORS[:300], 8)
codes = [encode(v, codebooks) for v in VECTORS]
query = QUERIES[0]
table = make_table(query, codebooks)

print("table:", len(table), "rows of", len(table[0]))
for i in TRUTH[0][:3] + [0]:
    print(f"vector {i:3}  exact {distance2(query, VECTORS[i]):.3f}   from its code {look_up(codes[i], table):.3f}")
</script>
<script type="text/x-python" data-part="check">
_B = [[[1, 0], [0, 1], [0.5, 0.5], [-1, 0]], [[1, 0], [0, 1], [0, 0], [0.5, 0.5]]]
_t = make_table([0, 1, 0, 1], _B)
assert _t == [[2, 0, 0.5, 2], [2, 0, 1, 0.5]], f"For the query [0, 1, 0, 1] the table is [[2, 0, 0.5, 2], [2, 0, 1, 0.5]]. Yours: {_t}. Each entry is distance2(piece, centroid)."
_s = look_up([0, 1], _t)
assert _s != 1, "You added up the code numbers. They are positions: use them to pick an entry of each row, row[number]."
assert _s == 2, f"The code [0, 1] picks 2 from the first row and 0 from the second, together 2. Yours: {_s}."
assert abs(look_up(codes[7], table) - distance2(query, decode(codes[7], codebooks))) < 1e-9, "The lookup should equal the distance from the query to the rebuilt vector."
</script>
<div data-hint>An entry of the table: <code>distance2(piece, centroid)</code>.</div>
<div data-hint>A code number picks one entry of its row: <code>row[number]</code>.</div>
</py-cell>

The estimates are wrong by different amounts, some too high and some too low. Ranking survives when the errors are smaller than the gaps between neighbours.

Count the work for 500 vectors. Exact search multiplies 500 × 32 = 16,000 times. With codes the table costs 8 × 16 × 4 = 512 multiplications, once, and then 500 × 8 = 4,000 lookups and additions. The table is paid once per query, so it matters less with every vector you add.

### Step 4: bytes against recall

<py-cell id="s4-measure" title="Step 4 · what you save and what you lose" uses="small_codes">
<script type="text/x-python" data-part="starter">
import math

def code_bytes(pieces, centroids=16):
    bits = math.log2(centroids)              # 16 centroids: 4 bits name one of them
    return ____

def recall_at_10(truth, found):
    hits = sum(len(____) for t, f in zip(truth, found))      # neighbours that are in both lists
    return hits / sum(len(t) for t in truth)

print("original: ", 32 * 4, "bytes")
for pieces in (4, 8, 16):
    codebooks = train(VECTORS[:300], pieces)
    codes = [encode(v, codebooks) for v in VECTORS]
    found = [search(q, codes, codebooks, k=10) for q in QUERIES]
    print(f"{pieces:2} pieces: {code_bytes(pieces):.0f} bytes   recall@10 {recall_at_10(TRUTH, found):.2f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def code_bytes(pieces, centroids=16):
    bits = math.log2(centroids)              # 16 centroids: 4 bits name one of them
    return pieces * bits / 8

def recall_at_10(truth, found):
    hits = sum(len(set(t) & set(f)) for t, f in zip(truth, found))      # neighbours that are in both lists
    return hits / sum(len(t) for t in truth)

print("original: ", 32 * 4, "bytes")
for pieces in (4, 8, 16):
    codebooks = train(VECTORS[:300], pieces)
    codes = [encode(v, codebooks) for v in VECTORS]
    found = [search(q, codes, codebooks, k=10) for q in QUERIES]
    print(f"{pieces:2} pieces: {code_bytes(pieces):.0f} bytes   recall@10 {recall_at_10(TRUTH, found):.2f}")
</script>
<script type="text/x-python" data-part="check">
assert code_bytes(8) != 32, "8 pieces of 4 bits are 32 bits. A byte has 8 bits, so divide by 8."
assert code_bytes(8) == 4, f"8 pieces x 4 bits = 32 bits = 4 bytes. Yours: {code_bytes(8)}."
assert code_bytes(96, 256) == 96, "With 256 centroids a piece needs 8 bits, one byte, so 96 pieces are 96 bytes. Use `bits`, not the number 4."
_r = recall_at_10([[1, 2, 3, 4]], [[4, 3, 9, 8]])
assert _r == 0.5, f"Of the true neighbours 1, 2, 3, 4 the search found 3 and 4, so recall is 0.5. The order does not count. Yours: {_r}. Compare them as sets: set(t) & set(f)."
</script>
<div data-hint>Pieces times bits, divided by the 8 bits of a byte.</div>
<div data-hint><code>set(t) &amp; set(f)</code> is what both lists contain.</div>
</py-cell>

| Pieces | Bytes | Smaller by | Recall@10 |
|---|---|---|---|
| none (exact) | 128 | | 1.00 |
| 16 | 8 | 16× | 0.83 |
| 8 | 4 | 32× | 0.69 |
| 4 | 2 | 64× | 0.52 |

More pieces mean more bytes, a smaller error and better recall. At 4 bytes about 3 of 10 true neighbours are missing. On their own such results would be hard to accept. Go deeper has the usual repair. It brings 0.69 to 0.99.

<figure class="hand-note">
<svg viewBox="0 0 440 140" role="img" aria-label="128 bytes with recall 1.00. 8 bytes with 0.83. 4 bytes with 0.69. 2 bytes with 0.52. You choose the bytes and must measure the recall.">
  <text x="12" y="32" font-size="19">128 bytes</text>
  <text x="140" y="32" font-size="19">1.00</text>
  <text x="12" y="60" font-size="19">8 bytes</text>
  <text x="140" y="60" font-size="19">0.83</text>
  <text x="12" y="88" font-size="19">4 bytes</text>
  <text x="140" y="88" font-size="19">0.69</text>
  <text x="12" y="116" font-size="19">2 bytes</text>
  <text x="140" y="116" font-size="19">0.52</text>
  <text x="222" y="52" font-size="19">bytes: you choose</text>
  <text x="222" y="86" font-size="19">recall: you measure</text>
  <path class="ink hl" d="M220 95 Q310 102 394 94"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a codebook that saw only part of the world.** You train on the first documents that arrive, 64 vectors, and they all come from 3 of the 25 groups. A second codebook also gets 64 vectors, from all groups. The size of the codes is the same.

<predict-q id="b1-p" kind="choice">

The mixed sample gives a recall@10 of about 0.70. What does the narrow one give?

- About the same. 64 vectors are 64 vectors
- <span data-correct>About 0.6</span>
- Nearly 0

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · what the codebook has seen" uses="small_codes">
<script type="text/x-python" data-part="starter">
narrow = [v for v, group in zip(VECTORS, GROUPS) if group < 3]      # 3 of the 25 groups
mixed = VECTORS[:len(narrow)]                                       # the same number, from all groups

for name, sample in (("3 groups", narrow), ("all groups", mixed)):
    codebooks = train(sample, 8)
    codes = [encode(v, codebooks) for v in VECTORS]
    found = [search(q, codes, codebooks) for q in QUERIES]
    error = sum(distance2(v, decode(c, codebooks)) for v, c in zip(VECTORS, codes)) / len(VECTORS)
    print(f"trained on {len(sample)} vectors, {name:10}  recall@10 {recall(TRUTH, found):.3f}   mean error {error:.2f}")
</script>
</py-cell>

<div slot="why">

**0.590 against 0.695**, and the error is almost twice as large: 0.48 against 0.26. Vectors from the other 22 groups lie far from every centroid, so they are described badly. The index accepts them all the same. There is no exception and no warning.

It is also less dramatic than you may have expected. The codebooks work on small pieces, and pieces of different groups can look alike. The script repeats this on real embeddings, with the texts of two reports out of four against a random half of all texts. Recall was 0.700 against 0.702. No difference worth naming.

So the rule is to watch it, not to fear it. Log the mean error of newly added vectors. If it climbs, train new codebooks and encode everything again.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: unequal pieces.** Some vectors carry most of their information in the first numbers, for example after a step that sorts dimensions by importance. We imitate that: each number is 85% as strong as the one before. Then we try to repair it by dealing the 32 numbers out to the 8 pieces like cards.

<predict-q id="b2-p" kind="choice">

The codes stay at 4 bytes, and reordering changes no exact distance. What does dealing do to recall@10?

- Nothing. It is the same information
- <span data-correct>It rises, from under 0.5 to over 0.7</span>
- It falls, because neighbours are torn apart

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · deal the numbers out" uses="small_codes">
<script type="text/x-python" data-part="starter">
def fade(v):
    return unit([x * 0.85 ** i for i, x in enumerate(v)])

def deal(v, pieces=8):
    # Piece j gets the numbers j, j + 8, j + 16, j + 24.
    return [v[i] for j in range(pieces) for i in range(j, len(v), pieces)]

faded, queries = [fade(v) for v in VECTORS], [fade(q) for q in QUERIES]
truth = [exact(q, faded) for q in queries]
share = [sum(x * x for v in faded for x in split(v, 8)[j]) / len(faded) for j in range(8)]
print("share of the squared length per piece:", [round(s, 2) for s in share])

for name, change in (("in order", lambda v: v), ("dealt out", deal)):
    data, asked = [change(v) for v in faded], [change(q) for q in queries]
    codebooks = train(data[:300], 8)
    codes = [encode(v, codebooks) for v in data]
    print(f"{name:10} recall@10 {recall(truth, [search(q, codes, codebooks) for q in asked]):.3f}")
</script>
</py-cell>

<div slot="why">

**From 0.465 to 0.760**, with the same bytes. In order, the first two pieces hold 90% of the squared length. They get 2 of the 8 code numbers. The last three pieces hold almost nothing and get 3. Every piece costs the same, so every piece should carry about the same.

FAISS has a stronger form, called OPQ. It learns a rotation of the vectors before cutting them. The FAISS paper says it "makes PQ more accurate in the case where the variance of the data is concentrated on a few components".

</div>
</break-it>

## In real models

What we expect to last:

- **Compression is a knob with two ends.** You choose the bytes and measure the recall. A size without a recall is half a result.
- **Compress the many, keep the one.** The query stays exact, because it costs nothing to keep one vector.
- **Estimates choose candidates, originals decide.** Keep the full vectors somewhere cheaper and read them for the few best.
- **Training data is part of the index.** Codebooks belong to one embedding model and one kind of data. A new model means new codebooks.

<right-now checked="2026-12-26">

**What two products document.** Read on 26 December 2026. Neither was run for this lesson. <claim-tag kind="documented"></claim-tag>

| | What the docs say |
|---|---|
| FAISS, code size | `PQ16x8` means 16 pieces of 8 bits. Pieces are "usually 8" bits. The number of pieces "is typically <= 64, for larger codes SQ is usually as accurate and faster" (SQ is rounding every number on its own) |
| FAISS, 4-bit codes, as in this lesson | "relatively low accuracy (PQ32x4 is significantly less accurate than PQ16x8 although they use the same amount of memory)", so "it is useful to perform a re-ranking stage with exact distance computations" |
| FAISS, training | By default it warns when k-means gets fewer than 39 points per centroid (`min_points_per_centroid = 39`). For 256 centroids that is 9,984 vectors |
| Qdrant | "uses only 256 centroids", so one byte per piece. Recommends PQ, at up to 64×, "if the memory footprint is the top priority and accuracy and speed are not critical". Its distance calculations "are not SIMD-friendly, so it is slower than scalar quantization" |

SIMD means one processor instruction that works on many numbers at once.

Sources: [FAISS: choosing an index](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index) · [FAISS: indexes](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) · [FAISS: FastScan](https://github.com/facebookresearch/faiss/wiki/Fast-accumulation-of-PQ-and-AQ-codes-(FastScan)) · [FAISS: Clustering.h](https://github.com/facebookresearch/faiss/blob/main/faiss/Clustering.h) · [Qdrant: quantization](https://qdrant.tech/documentation/guides/quantization/)

</right-now>

**What to do with this as an engineer**

1. Compute first whether you need it. A million vectors of 384 numbers are 1.5 GB. Leave them alone.
2. Try the simple thing before PQ: one byte per number is 4 times smaller, and on our vectors it lost nothing.
3. If you still need more, use PQ with a second reading of the originals.
4. Measure recall against exact search on your own queries, and measure the final answers too.

## Go deeper

### Read the best few again

The codes are good enough to say "probably among the best 50" and too coarse to say "third or fourth". So let them do only the first. Fetch more candidates than you need, read their original vectors, and sort by exact distance. FAISS calls this refinement or re-ranking, and Qdrant calls it rescoring. It is not the [reranking](#/l/9-rag/reranking) with a language model. It only restores the exact order of the same distance.

<py-cell id="d1-again" title="Exercise · estimates choose, originals decide" uses="small_codes">
<script type="text/x-python" data-part="starter">
def search_twice(query, codes, codebooks, originals, fetch, k=10):
    candidates = search(query, codes, codebooks, k=____)             # by codes: cheap, over everything
    return sorted(candidates, key=lambda i: ____)[:k]                # by the original vectors: exact, over a few

codebooks = train(VECTORS[:300], 8)
codes = [encode(v, codebooks) for v in VECTORS]
for fetch in (10, 20, 50, 100):
    found = [search_twice(q, codes, codebooks, VECTORS, fetch) for q in QUERIES]
    print(f"read {fetch:3} originals: recall@10 {recall(TRUTH, found):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def search_twice(query, codes, codebooks, originals, fetch, k=10):
    candidates = search(query, codes, codebooks, k=fetch)            # by codes: cheap, over everything
    return sorted(candidates, key=lambda i: distance2(query, originals[i]))[:k]                # by the original vectors: exact, over a few

codebooks = train(VECTORS[:300], 8)
codes = [encode(v, codebooks) for v in VECTORS]
for fetch in (10, 20, 50, 100):
    found = [search_twice(q, codes, codebooks, VECTORS, fetch) for q in QUERIES]
    print(f"read {fetch:3} originals: recall@10 {recall(TRUTH, found):.2f}")
</script>
<script type="text/x-python" data-part="check">
_f = [search_twice(q, codes, codebooks, VECTORS, 50) for q in QUERIES]
assert all(len(f) == 10 for f in _f), f"Return k = 10 positions, whatever fetch is. Yours: {len(_f[0])}."
_r = recall(TRUTH, _f)
assert _r > 0.3, f"Recall@10 is {_r:.2f}, so you kept the farthest candidates. The smallest distance comes first."
assert _r > 0.7, f"Reading 50 originals should lift recall@10 to 0.99. Yours is {_r:.2f}, the same as the codes alone. Ask the first search for `fetch` candidates, and sort them by the distance to the ORIGINAL vector."
assert abs(_r - 0.99) < 1e-9, f"With 50 originals recall@10 should be 0.99. Yours: {_r:.3f}. Sort by distance2(query, originals[i]), smallest first."
assert _f[0] == sorted(_f[0], key=lambda i: distance2(QUERIES[0], VECTORS[i])), "The result should be in the order of the exact distance."
</script>
<div data-hint>The first search should return more than you need: <code>k=fetch</code>.</div>
<div data-hint>The second order uses the real vector: <code>distance2(query, originals[i])</code>.</div>
</py-cell>

Reading 10 changes nothing: the same ten, in a better order. With 20 it is 0.91, with 50 it is 0.99, with 100 it is 1.00.

Do not copy the 50. Here it is a tenth of the whole collection. Qdrant sets this with `oversampling`: the number of candidates is that factor times the limit you asked for. And the originals must live somewhere. If they are on a disk, 50 reads per query become the slow part. The codes save memory, not storage.

### Where the memory goes

For $n$ vectors of $d$ numbers, the exact vectors take $4nd$ bytes. With $m$ pieces of $b$ bits the codes take $nmb/8$ bytes. The codebooks take $4 \cdot 2^b \cdot d$ bytes in total, whatever $n$ and $m$ are, because the pieces together cover the $d$ numbers once per centroid.

<py-cell id="d2-memory" title="Exercise · a memory plan">
<script type="text/x-python" data-part="starter">
def plan(n, d, pieces, bits=8):
    """Gigabytes (10 ** 9 bytes) for the exact vectors, the codes and the codebooks."""
    vectors = n * d * 4
    codes = ____
    codebooks = ____ * d * 4                      # one full set of d numbers for each centroid number
    return tuple(size / 1e9 for size in (vectors, codes, codebooks))

for n, d, pieces in ((10_000_000, 1536, 96), (10_000_000, 1536, 192), (20_000, 1536, 96)):
    vectors, codes, books = plan(n, d, pieces)
    print(f"{n:>10,} x {d}, {pieces:3} pieces: exact {vectors:6.2f} GB   codes {codes:6.4f} GB   codebooks {books:6.4f} GB")
</script>
<script type="text/x-python" data-part="solution">
def plan(n, d, pieces, bits=8):
    """Gigabytes (10 ** 9 bytes) for the exact vectors, the codes and the codebooks."""
    vectors = n * d * 4
    codes = n * pieces * bits / 8
    codebooks = 2 ** bits * d * 4                 # one full set of d numbers for each centroid number
    return tuple(size / 1e9 for size in (vectors, codes, codebooks))

for n, d, pieces in ((10_000_000, 1536, 96), (10_000_000, 1536, 192), (20_000, 1536, 96)):
    vectors, codes, books = plan(n, d, pieces)
    print(f"{n:>10,} x {d}, {pieces:3} pieces: exact {vectors:6.2f} GB   codes {codes:6.4f} GB   codebooks {books:6.4f} GB")
</script>
<script type="text/x-python" data-part="check">
_v, _c, _b = plan(10_000_000, 1536, 96)
assert abs(_c - 7.68) > 1e-6, "That is the number of bits. Divide by 8 to get bytes."
assert abs(_c - 0.96) < 1e-9, f"10 million codes of 96 bytes are 0.96 GB. Yours: {_c}. n * pieces * bits / 8."
assert abs(_b - 256 * 1536 * 4 / 1e9) < 1e-12, f"8 bits name 256 centroids, so the codebooks take 256 x 1536 x 4 bytes, about 0.0016 GB. Yours: {_b}. 2 ** bits, and no factor for the number of pieces: more pieces are shorter."
assert abs(plan(1000, 32, 8, bits=4)[1] - 4e-6) < 1e-15, "With 4 bits and 8 pieces a code has 4 bytes. Use `bits`."
</script>
<div data-hint>One code has <code>pieces * bits</code> bits.</div>
<div data-hint>With <code>bits</code> bits you can name <code>2 ** bits</code> centroids.</div>
</py-cell>

10 million vectors: 61.44 GB become 0.96 GB of codes and 0.0016 GB of codebooks. For 20,000 vectors the codes take 0.0019 GB, and the codebooks weigh almost as much. A small collection does not need this: its exact vectors take only 0.12 GB.

A real index stores more: the ids, and the lists or the graph that decide which vectors to look at. An [HNSW graph](#/l/9-rag/hnsw-1-the-graph) keeps links for each vector, and with short codes the links can outweigh the codes. Ask for the memory of the whole index.

### Why not compress the query too?

You could encode the query as well. Then every distance is between two centroids, and those could be computed once for all queries. This is the symmetric form. It adds the query's own error to every distance. On our data:

| Pieces | Query exact | Query compressed too |
|---|---|---|
| 4 | 0.515 | 0.470 |
| 8 | 0.690 | 0.610 |
| 16 | 0.830 | 0.755 |

The FAISS paper gives the same reason for its choice: the asymmetric form "is more accurate: no accuracy is lost on the query vectors".

### PQ and IVF together

PQ makes each distance cheaper. It still visits every vector. [IVF](#/l/9-rag/ivf) sorts the vectors into cells and visits only a few. Together they are a common design for very large collections. FAISS's wiki calls it "probably the most useful indexing structure for large-scale search".

There is one more trick in it. Inside a cell all vectors lie near the cell's centre. So encode the **residual**, the vector minus the centre. Residuals are smaller, and the same number of centroids can describe them more finely.

When recall is low, find out which half is guilty. The [FAISS FAQ](https://github.com/facebookresearch/faiss/wiki/FAQ) advises: visit all cells once. What is still lost comes from PQ. Then use the cells with uncompressed vectors. What is lost there comes from the skipped cells. Repair first the half that loses more. For PQ, read originals again or use longer codes. For the cells, visit more of them.

### Does it hold on real embeddings?

The invented vectors might flatter the method. So the script repeats step 4 on 384 embeddings of 384 numbers from all-MiniLM-L6-v2, a small open model. They come from four invented reports, and 60 questions are the queries. Each original takes 1,536 bytes.

| Pieces of 4 bits | Bytes | Smaller by | Recall@10 | After reading 50 again | Right piece first, of 60 |
|---|---|---|---|---|---|
| none (exact) | 1,536 | | 1.00 | | 27 |
| 96 | 48 | 32× | 0.838 | 0.995 | 24 |
| 48 | 24 | 64× | 0.733 | 0.983 | 19 |
| 24 | 12 | 128× | 0.638 | 0.963 | 12 |

The same shape: fewer bytes, lower recall, and a second reading repairs most of it. The last column asks what users notice: on how many questions is the piece that answers it first, among 96 pieces. It falls from 27 to 24, 19 and 12.

Three limits. The set is tiny. It holds each piece in four versions, so many neighbours are near copies. And the codebooks were trained on the same 384 vectors that they encode, 24 for each centroid, fewer than FAISS likes. So do not carry these numbers to your own system. Carry the procedure.

### Is it better than plain rounding?

The simple alternative is [[scalar quantization|scalar-quantization]]: round every number on its own to a few levels. On our 500 vectors, at equal size:

| Bytes | Rounding | Recall@10 | PQ recall@10 |
|---|---|---|---|
| 32 | 8 bits a number | 1.00 | |
| 16 | 4 bits a number | 0.92 | 0.935 |
| 8 | 2 bits a number | 0.70 | 0.83 |
| 4 | 1 bit a number | 0.59 | 0.69 |

PQ gains most when the codes are very short. It can use the fact that numbers in a piece move together, and rounding cannot. At 16 bytes the difference is 3 neighbours in 200, too few to matter. Rounding needs almost no training and its arithmetic is simple for a processor. On the real embeddings, 1 bit a number (48 bytes) gave 0.797, and PQ of the same size 0.838.

### Common bugs

| Symptom | Usual cause | Check |
|---|---|---|
| Recall falls slowly over months | New data looks unlike the training sample | Plot the mean error of new vectors |
| Results are random after a deploy | Codes from old codebooks read with new ones | Store a codebook version with the codes and refuse a mismatch |
| Recall is much lower than in a blog post | Other data, other dimension, or the post re-ranks | Compare the code size and whether originals are read again |
| Adding more pieces does not help | The information sits in a few numbers | Print the share per piece. Deal out or rotate |
| Recall is perfect and too good to be true | "Truth" was computed with the compressed index | Compute the truth with exact search |
| A distance shown to users looks wrong | It is the estimate | Show exact distances after the second reading, or none |
| The bill did not shrink | Originals are still loaded in memory | Look at where they live, not only at the index setting |

### Harder exercises

1. Change `centroids` to 64 with 8 pieces (6 bits, 6 bytes) and compare with 12 pieces of 16 on vectors of 36 numbers. Which uses its bytes better? Expect training to be slow.
2. Write an `encode` for residuals: take `GROUPS` as cells, subtract the mean of the group, and train on the differences. What happens to the mean error?
3. The estimate of a distance is too high for some vectors and too low for others. Plot or print the errors for one query. Is the average zero?
4. Your team has a budget of 4 GB for 10 million vectors of 1,536 numbers. Write down two designs with their bytes per vector, and the test that decides between them.

### Interview questions

**Explain product quantization in one minute.**
Cut each vector into pieces. For each piece, learn a small set of typical values with k-means. Store only the number of the nearest one. To search, compute the distances from the query's pieces to all typical values once, and add up table entries for each stored vector.

**What do you lose, and how do you get it back?**
Distances become estimates, so some true neighbours fall out of the top ten. Fetch more candidates by code, read their original vectors and sort again. In this lesson that took recall from 0.69 to 0.99 when it read a tenth of the vectors.

**Why cut into pieces at all?**
A single codebook with as many entries as 8 pieces of 16 can describe would need 4 billion centroids. The pieces multiply the choices while the storage only adds up.

**When would you not use it?**
When the vectors fit in memory, when one byte per number is small enough, or when you cannot keep the originals for a second reading and need high recall.

**You switch to a new embedding model. What happens to the PQ index?**
Everything is redone: embed all documents again, train new codebooks, encode, and measure recall. Old codes and new codebooks do not fit together, and nothing will raise an error if you mix them.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A vector of 32 numbers is cut into 8 pieces with 16 centroids each. What is stored for one vector, how many bytes is that, and what is stored once for all?

<div slot="answer">

Eight centroid numbers of 4 bits, together 4 bytes instead of 128. Stored once: the 8 codebooks, 128 centroids of 4 numbers.

</div>
</recall-q>
<recall-q id="r2">

How is the distance from a query to a stored code computed, and what exactly does it measure?

<div slot="answer">

Compute a table with the squared distance from each query piece to every centroid of that piece. For a code, pick one entry per row and add them. The sum is the distance to the vector rebuilt from the code, not to the original.

</div>
</recall-q>
<recall-q id="r3">

At 4 bytes recall@10 was 0.69. How did it become 0.99 without a larger code, and what does that cost?

<div slot="answer">

The codes picked 50 candidates, and their original vectors gave the final order. The originals must be kept somewhere, and each query reads 50 of them.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="jegou-product-quantization,faiss-library-paper,faiss-choose-an-index,qdrant-quantization"></res-list>
