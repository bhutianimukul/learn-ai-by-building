---
id: 9-rag/when-postgres-is-enough
title: When plain Postgres is enough
build: A sizing calculator. From the number of vectors, their length, the searches per second and the filter, it says whether an exact scan will do, whether an index fits in memory, or whether one server is too small.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["embedding", "model-size-and-memory"]
widget: when-postgres-is-enough
sources:
  - Notion, Two years of vector search at Notion | https://www.notion.com/blog/two-years-of-vector-search-at-notion | 2026-02-19
  - Yelp, Beyond the Menu Tree | https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html | 2026-05-27
  - pgvector 1.0.0, README | https://github.com/pgvector/pgvector/blob/v1.0.0/README.md | opened 2026-12-26
  - pgvector 1.0.0, source, hnsw.h and hnswbuild.c | https://github.com/pgvector/pgvector/tree/v1.0.0/src | opened 2026-12-26
  - Instacart, How Instacart Built a Modern Search Infrastructure on Postgres | https://company.instacart.com/tech-innovation/how-instacart-built-a-modern-search-infrastructure-on-postgres | 2025-05-29
---

"Do we need a vector database?" is usually answered by taste. It can be answered by arithmetic: how many rows does one search compare, how often, and does the index fit in memory? In this lesson you build the calculator. It has one more use than the answer itself: it shows **which of your numbers decides**, so you know which one to measure.

### What runs on this page

- **Arithmetic, not a benchmark.** No Postgres was run. Every time in seconds rests on one assumption: that one core compares **1,000,000 rows of 384 numbers per second**. We did not measure that on Postgres. Replace it with your own number. Experiment 1 shows how much depends on it.
- **The index size** is the page arithmetic of [the pgvector lesson](#/l/9-rag/pgvector), read from the source of pgvector 1.0.0.
- **The five cases are invented.** What Notion, Yelp and Instacart did is quoted from their own posts.

## Predict

A product serves 2,000 small companies from one table with 20 million vectors of 768 numbers. Each company has about 10,000 rows. A search always looks at one company only, 50 times per second.

<predict-q id="p-tenants" kind="choice">

What does the search by meaning need?

- A dedicated vector database: 20 million is a lot
- An approximate index over the 20 million
- <span data-correct>An ordinary index on the company column</span>

<div slot="reveal">

**An ordinary index on the company.** It finds the 10,000 rows of that company, and all of them are compared: 0.02 seconds each time with our assumed speed, so 50 searches per second keep one core busy. The result is exact.

The total was the wrong number to look at. What counts is **how many rows one search has to compare.**

</div>
</predict-q>

## Play

Pick a case, then change it. The verdict follows from your numbers.

1. Take **many tenants**. Raise "rows one search may see" step by step. Where does the verdict change?
2. Take **product search**. What does the 2-byte form of the vectors save?
3. Enter your own system. Which number would have to be how large before the answer changes?

<size-desk id="desk"></size-desk>

The player leads your case through the gates.

<flow-player flow="sizing-gates" input-from="#desk" title="Your case, gate by gate"></flow-player>

## The idea

Three questions, in this order. Stop at the first yes.

1. **Can you compare with everything?** An [exact scan](#/l/9-rag/brute-force-search) has nothing to tune and misses nothing. It needs to be fast enough for one search, and all searches together must leave cores for the rest. Our rule of thumb: at most 0.1 seconds per search, and at most half of the cores busy.
2. **Does an approximate index fit in memory?** [HNSW](#/l/9-rag/hnsw-1-the-graph) compares with a small part of the rows, but it jumps around in the index. From memory that is fast. From disk, each jump waits.
3. **Does a smaller form of it fit?** Two bytes per number instead of four, which pgvector calls `halfvec`.

If all three say no, one server is too small. Then you divide the data over several Postgres servers, or you take a system that is built to be divided.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="Three gates in order: scan everything, index in memory, smaller index in memory. Only after three times no: more than one server.">
  <path class="ink" d="M12 44 H118 V84 H12 Z M160 44 H278 V84 H160 Z M320 44 H446 V84 H320 Z"/>
  <text x="24" y="70" font-size="18">scan it all?</text>
  <text x="172" y="70" font-size="18">index fits?</text>
  <text x="330" y="70" font-size="18">half size fits?</text>
  <path class="ink" d="M122 64 H154 M146 58 L156 64 L146 70 M282 64 H314 M306 58 L316 64 L306 70"/>
  <text x="128" y="50" font-size="15" class="soft">no</text>
  <text x="288" y="50" font-size="15" class="soft">no</text>
  <text x="12" y="30" font-size="18">stop at the first yes</text>
  <path class="ink hl" d="M382 90 V116"/>
  <text x="248" y="138" font-size="18">no: more than one server</text>
  <text x="12" y="168" font-size="16" class="soft">the first yes is also the simplest thing to run</text>
</svg>
</figure>

One word about the filter. If a normal index finds the rows of one customer, only those are compared. So the filter makes the scan *cheaper*. For an approximate index a narrow filter is trouble, as [metadata filtering](#/l/9-rag/metadata-filtering) shows.

<predict-q id="p-cores" kind="number" answer="4">

A wiki has 400,000 vectors of 768 numbers. That is twice the 384 of our assumed speed, so a scan takes 0.8 seconds. There are 5 searches per second. How many cores are busy all the time?

<div slot="reveal">

**4.** Five searches of 0.8 seconds each are 4 seconds of work in every second. This is [[Little's law|littles-law]]: arrivals per second × seconds each = how many are in progress.

</div>
</predict-q>

## Code along

`CASES` has the five invented cases: `rows` in the table, `numbers` per vector, `qps` (searches per second at the busiest time), and `seen`, the most rows that one search may see after its filter.

### Step 1: what does a scan cost?

<py-cell id="s1-scan" title="Step 1 · seconds, and busy cores" uses="sizing">
<script type="text/x-python" data-part="starter">
RATE = 1_000_000                                            # rows of 384 numbers per second and core. An ASSUMPTION

def scan_seconds(rows, numbers, rate=RATE):
    return rows * ____ / rate                               # a vector twice as long takes twice as long

def cores_busy(qps, seconds):
    return ____

for name, case in CASES.items():
    seconds = scan_seconds(case["seen"], case["numbers"])
    print(f"{name:15} {seconds:10.3f} s per search   {cores_busy(case['qps'], seconds):12.2f} cores busy")
</script>
<script type="text/x-python" data-part="solution">
RATE = 1_000_000                                            # rows of 384 numbers per second and core. An ASSUMPTION

def scan_seconds(rows, numbers, rate=RATE):
    return rows * (numbers / 384) / rate                    # a vector twice as long takes twice as long

def cores_busy(qps, seconds):
    return qps * seconds

for name, case in CASES.items():
    seconds = scan_seconds(case["seen"], case["numbers"])
    print(f"{name:15} {seconds:10.3f} s per search   {cores_busy(case['qps'], seconds):12.2f} cores busy")
</script>
<script type="text/x-python" data-part="check">
assert abs(scan_seconds(1_000_000, 384) - 1.0) < 1e-9, f"A million rows of 384 numbers should take 1 second at the assumed rate. Yours: {scan_seconds(1_000_000, 384)}. The factor for the length is numbers / 384."
assert abs(scan_seconds(400_000, 768) - 0.8) < 1e-9, f"400,000 rows of 768 numbers should take 0.8 s. Yours: {scan_seconds(400_000, 768)}. 768 numbers are twice the work of 384."
assert abs(cores_busy(5, 0.8) - 4) < 1e-9, f"5 searches per second of 0.8 s each keep 4 cores busy. Yours: {cores_busy(5, 0.8)}. Multiply."
</script>
<div data-hint>The rate is for 384 numbers. How many times longer is this vector?</div>
<div data-hint><code>rows * (numbers / 384) / rate</code> and <code>qps * seconds</code>.</div>
</py-cell>

Look at **many tenants**: 20 million rows, 0.02 seconds, one core. And at the wiki with 50 times fewer rows: 0.8 seconds, four cores.

### Step 2: the largest customer, not the average

Real customers are never the same size. Here one of them has 3 million rows, and 1,700 have 10,000 each.

<py-cell id="s2-tenants" title="Step 2 · who can be scanned?" uses="sizing">
<script type="text/x-python" data-part="starter">
tenants = [3_000_000] + [10_000] * 1_700

def split(tenants, numbers, limit=0.1):
    scanned = [rows for rows in tenants if ____]            # one search of this tenant stays within the limit
    indexed = [rows for rows in tenants if rows not in scanned]
    return scanned, indexed

average = sum(tenants) / len(tenants)
print(f"average tenant: {average:,.0f} rows, {scan_seconds(average, 768):.3f} s")
print(f"largest tenant: {max(tenants):,} rows, {scan_seconds(max(tenants), 768):.3f} s")

scanned, indexed = split(tenants, 768)
print(f"{len(scanned)} tenants can be scanned, {len(indexed)} needs an approximate index")
print(f"index for all rows: {index_gb(sum(tenants), 768):.1f} GB, only for the rest: {index_gb(sum(indexed), 768):.1f} GB")
</script>
<script type="text/x-python" data-part="solution">
tenants = [3_000_000] + [10_000] * 1_700

def split(tenants, numbers, limit=0.1):
    scanned = [rows for rows in tenants if scan_seconds(rows, numbers) <= limit]
    indexed = [rows for rows in tenants if rows not in scanned]
    return scanned, indexed

average = sum(tenants) / len(tenants)
print(f"average tenant: {average:,.0f} rows, {scan_seconds(average, 768):.3f} s")
print(f"largest tenant: {max(tenants):,} rows, {scan_seconds(max(tenants), 768):.3f} s")

scanned, indexed = split(tenants, 768)
print(f"{len(scanned)} tenants can be scanned, {len(indexed)} needs an approximate index")
print(f"index for all rows: {index_gb(sum(tenants), 768):.1f} GB, only for the rest: {index_gb(sum(indexed), 768):.1f} GB")
</script>
<script type="text/x-python" data-part="check">
_a, _b = split([10_000, 50_000, 60_000], 768)
assert _a != [10_000, 50_000, 60_000], "60,000 rows of 768 numbers take 0.12 s, which is over the limit of 0.1. Did you forget the length of the vector? Use scan_seconds(rows, numbers) <= limit."
assert _a == [10_000, 50_000] and _b == [60_000], f"With a limit of 0.1 s, tenants of 10,000 and 50,000 rows can be scanned and 60,000 needs an index. Yours: {_a} and {_b}."
assert split([60_000], 384)[0] == [60_000], "With 384 numbers, 60,000 rows take 0.06 s and can be scanned. Pass `numbers` on, do not write 768."
</script>
<div data-hint>Compute the seconds for this tenant's rows and compare with <code>limit</code>.</div>
<div data-hint><code>scan_seconds(rows, numbers) &lt;= limit</code></div>
</py-cell>

The average says 0.024 seconds and all is well. The largest waits 6 seconds. The repair is small: a [partial index or a partition](#/l/9-rag/metadata-filtering) for that one, 12.3 GB instead of 81.9.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Crossed out: 20 million rows. Instead ask for the largest number of rows one search has to compare.">
  <text x="14" y="36" font-size="21">"we have 20 million vectors"</text>
  <path class="ink no" d="M8 31 L284 23"/>
  <text x="14" y="80" font-size="20">how many must ONE search compare,</text>
  <text x="14" y="108" font-size="20">for the LARGEST customer?</text>
  <path class="ink hl" d="M12 118 Q120 125 254 117"/>
  <text x="14" y="142" font-size="16" class="soft">average 0.024 s, largest 6 s</text>
</svg>
</figure>

### Step 3: does an index fit?

`index_gb(rows, numbers, bytes_each)` is supplied. We let the vector index fill at most half of the server's memory. That half is our rule of thumb: the rest is for your tables and the work itself.

<py-cell id="s3-fits" title="Step 3 · the first form that fits" uses="sizing">
<script type="text/x-python" data-part="starter">
def first_that_fits(rows, numbers, memory_gb):
    for name, bytes_each in [("vector", 4), ("halfvec", 2)]:            # the simpler one first
        gb = index_gb(rows, numbers, bytes_each)
        if ____:
            return name, round(gb, 1)
    return ____

for name in ("company wiki", "product search", "web archive"):
    case = CASES[name]
    print(f"{name:15} {index_gb(case['rows'], case['numbers']):8.1f} GB in full -> {first_that_fits(case['rows'], case['numbers'], 64)}")
</script>
<script type="text/x-python" data-part="solution">
def first_that_fits(rows, numbers, memory_gb):
    for name, bytes_each in [("vector", 4), ("halfvec", 2)]:            # the simpler one first
        gb = index_gb(rows, numbers, bytes_each)
        if gb <= memory_gb / 2:
            return name, round(gb, 1)
    return None

for name in ("company wiki", "product search", "web archive"):
    case = CASES[name]
    print(f"{name:15} {index_gb(case['rows'], case['numbers']):8.1f} GB in full -> {first_that_fits(case['rows'], case['numbers'], 64)}")
</script>
<script type="text/x-python" data-part="check">
assert first_that_fits(5_000_000, 1024, 64) != ("vector", 41.0), "41.0 GB is more than half of 64 GB. Compare with memory_gb / 2, not with all of the memory."
assert first_that_fits(5_000_000, 1024, 64) == ("halfvec", 13.7), f"5 million vectors of 1,024 numbers: 41.0 GB in full, 13.7 GB as halfvec. Only the second is under 32. Yours: {first_that_fits(5_000_000, 1024, 64)}."
assert first_that_fits(400_000, 768, 64) == ("vector", 1.6), f"The wiki fits in full, with 1.6 GB. Yours: {first_that_fits(400_000, 768, 64)}."
assert first_that_fits(2_000_000_000, 768, 64) is None, "Nothing fits for the web archive. Return None, so that the caller has to deal with it."
</script>
<div data-hint>Half of the memory: <code>memory_gb / 2</code>.</div>
<div data-hint>When the loop ends without a fit, return <code>None</code>.</div>
</py-cell>

Product search shrinks from 41.0 to 13.7 GB, a third and not a half. The cause is the pages: one vector of 1,024 numbers fills a page alone, and three fit in the smaller form.

### Step 4: the verdict

<py-cell id="s4-decide" title="Step 4 · stop at the first yes" uses="sizing" needs="s3-fits">
<script type="text/x-python" data-part="starter">
def verdict(case, cores=16, memory_gb=64, limit=0.1):
    seconds = scan_seconds(case["____"], case["numbers"])               # which rows are compared?
    busy = cores_busy(case["qps"], seconds)
    if seconds <= limit ____ busy <= cores / 2:
        return "scan"
    fit = first_that_fits(case["____"], case["numbers"], memory_gb)     # which rows are in the index?
    return f"index ({fit[0]}, {fit[1]} GB)" if fit else "more than one server"

for name, case in CASES.items():
    print(f"{name:15} {verdict(case)}")
</script>
<script type="text/x-python" data-part="solution">
def verdict(case, cores=16, memory_gb=64, limit=0.1):
    seconds = scan_seconds(case["seen"], case["numbers"])               # which rows are compared?
    busy = cores_busy(case["qps"], seconds)
    if seconds <= limit and busy <= cores / 2:
        return "scan"
    fit = first_that_fits(case["rows"], case["numbers"], memory_gb)     # which rows are in the index?
    return f"index ({fit[0]}, {fit[1]} GB)" if fit else "more than one server"

for name, case in CASES.items():
    print(f"{name:15} {verdict(case)}")
</script>
<script type="text/x-python" data-part="check">
assert verdict(CASES["many tenants"]) == "scan", f"Many tenants: one search compares the 10,000 rows it may see, not all 20 million. Use case['seen'] for the scan. Yours: {verdict(CASES['many tenants'])}."
_busy = {"rows": 40_000, "numbers": 384, "qps": 500, "seen": 40_000}
assert verdict(_busy) != "scan", "40,000 rows take 0.04 s, but 500 searches per second keep 20 cores busy. Both conditions must hold: use `and`."
_big = {"rows": 200_000_000, "numbers": 768, "qps": 1, "seen": 400_000}
assert verdict(_big) == "more than one server", f"A shared index holds all 200 million rows, also when one search sees only 400,000. Use case['rows'] for the index. Yours: {verdict(_big)}."
assert verdict(CASES["product search"]) == "index (halfvec, 13.7 GB)", f"Yours: {verdict(CASES['product search'])}."
</script>
<div data-hint>The scan touches what the search may see. The index holds the whole table.</div>
<div data-hint><code>seen</code>, <code>and</code>, <code>rows</code>.</div>
</py-cell>

Four of the five stay on one Postgres server. Two of them need no vector index at all.

## Break it

<break-it id="b1">

**Experiment 1: the assumption is wrong.** The whole calculator stands on 1,000,000 rows per second and core, and nobody measured that. Suppose the truth is four times slower, or four times faster.

<predict-q id="b1-p" kind="number" answer="0">

How many of the five verdicts change?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · turn the number you do not know" uses="sizing">
<script type="text/x-python" data-part="starter">
base = {name: decide(case) for name, case in CASES.items()}
for factor in (1/16, 1/4, 1, 4, 16):
    now = {name: decide(case, rate=RATE * factor) for name, case in CASES.items()}
    changed = [f"{name}: {base[name]} -> {now[name]}" for name in CASES if now[name] != base[name]]
    print(f"{RATE * factor:12,.0f} rows/s: {changed or 'no change'}")
</script>
</py-cell>

<div slot="why">

**None.** The cases lie far from the borders, so a factor of four moves none of them. At a factor of 16 two change: at the slow end the tenants outgrow the scan, and at the fast end the wiki needs no index.

That is how to use an estimate. Do not ask whether the number is right. Ask how wrong it may be before the decision changes. If a factor of two would do it, measure. If it takes sixteen, decide and go on.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one index for everybody.** To be safe, someone builds one HNSW index over all 20 million rows, and drops the index on the company. A search now walks the graph and keeps the rows of one company. pgvector 1.0 stops such a walk after about 20,000 rows by default.

<predict-q id="b2-p" kind="number" answer="2" tolerance="0.5">

A company has 2,000 of the 20 million rows. The search asks for 10. About how many does it get, if the company's rows are spread evenly?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · small customers in a big index" uses="sizing">
<script type="text/x-python" data-part="starter">
TOTAL, VISITED, WANTED = 20_000_000, 20_000, 10             # 20,000 is pgvector's default for hnsw.max_scan_tuples

for rows in (200_000, 20_000, 10_000, 2_000):
    expected = VISITED * rows / TOTAL
    print(f"{rows:>8,} rows: {expected:6.1f} of them among the visited, so about {min(WANTED, expected):4.1f} of {WANTED} results."
          f"   A scan: {scan_seconds(rows, 768):.3f} s, all {WANTED}")
</script>
</py-cell>

<div slot="why">

**About two.** 2,000 ÷ 20,000,000 × 20,000 = 2. No error, just a short list. The smaller the customer, the worse the search, while a scan of those 2,000 rows would take 0.004 seconds and find all ten.

So the "safe" index made the easy cases wrong. Evenly spread is our simplification: a question usually lands near rows of its own company, and then it finds more. But nobody guarantees that. pgvector's README names the other harm: with a shared index, "vectors from one tenant can affect recall (and speed) for other tenants".

</div>
</break-it>

## In real models

What lasts:

- **Count the rows one search compares**, for the largest customer. The size of the table is a different number.
- **Take the simplest thing that passes**: scan, then index, then smaller index, then more servers.
- **Know which number decides**, and measure that one.
- **A second store is a second system.** Someone has to fill it, watch it, secure it and repair it.

Here are two companies at the two ends.

<wild-card id="yelp-support-vectorstore"></wild-card>

Yelp's post gives enough to check: 1,536 numbers of 4 bytes are 6,144 bytes, and 8 megabytes hold about 1,300 of those. That is our case **help centre**. At this size the question "which vector database?" has the answer "none". A file and a scan are enough.

<wild-card id="notion-vector-stores" ask></wild-card>

Do not read Notion's story as "Postgres was too small". The post never says that they tried their vectors in Postgres. They run a sharded Postgres for other data, and copied its idea of dividing by workspace. What the post shows is what matters at that size: how the store is billed, whether it can grow without moving data by hand, and what the vectors cost per year.

A third company went the other way: [Instacart moved its vectors into Postgres](#/l/9-rag/pgvector). Its catalogue and its availability data were already there.

<right-now checked="2026-12-26">

**What pgvector 1.0.0 says about size.** From its README, not tested here. <claim-tag kind="documented"></claim-tag>

- An index need not fit into memory: "No, but like other index types, you'll likely see better performance if they do."
- One table that is not partitioned "has a limit of 32 TB by default in Postgres".
- To grow: first more memory, processors and storage in one server. Then replicas, which are copies that answer reads. Then sharding, which divides the rows over several servers. The README names Citus and PgDog for it.
- For separate customers: "use list partitioning or separate tables".
- To make it smaller: `halfvec`, or an index of single bits and a second look with the full vectors, which is [quantization](#/l/9-rag/product-quantization).

Sources: [pgvector README](https://github.com/pgvector/pgvector/blob/v1.0.0/README.md) · [Notion](https://www.notion.com/blog/two-years-of-vector-search-at-notion) · [Yelp](https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html)

</right-now>

**What to do on Monday.** Write four numbers for your system: rows seen by the largest customer, numbers per vector, searches per second at the peak, memory of the server. Then time one exact query, and put your own rate into the calculator.

## Go deeper

### Measure your own rate

The rate is rows × (numbers ÷ 384) ÷ seconds, for one core. In Postgres, turn off parallel workers so that you time one core, and time an exact query. Run it twice, because the first run may read from disk:

```sql
BEGIN;
SET LOCAL max_parallel_workers_per_gather = 0;     -- one core
SET LOCAL enable_indexscan = off;                  -- exact, even if there is a vector index
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM notes ORDER BY embedding <=> '[...]' LIMIT 10;
COMMIT;
```

We did not run this. The setting for the exact search is the one that the README gives for measuring recall. If 200,000 rows of 768 numbers take 0.5 seconds, the rate is 200,000 × 2 ÷ 0.5 = 800,000. Postgres can also share one scan among several cores. That makes one search faster, and does not lower the number of busy cores.

For comparison: our plain JavaScript loop compared 100,000 rows of 384 numbers in [about 45 milliseconds](#/l/9-rag/brute-force-search), which is about 2.2 million per second. A database does more per row than a loop, so we assumed less. That is a guess with a reason, and still a guess.

### When will the answer change?

Today's size is not the question. You want to know how long the answer holds. Let the table grow by a fixed share per month, and ask again each month.

<py-cell id="d1-months" title="Exercise · the date on the decision" uses="sizing">
<script type="text/x-python" data-part="starter">
def changes(case, growth, months=72):
    """[(month, rows, verdict)] for the start and for every month in which the verdict changes."""
    out = []
    for month in range(months + 1):
        factor = ____                                       # growth on growth, not the same amount each month
        now = dict(case, rows=int(case["rows"] * factor), seen=int(case["seen"] * factor))
        answer = decide(now)
        if not out or ____:
            out.append((month, now["rows"], answer))
    return out

start = {"rows": 20_000, "numbers": 768, "qps": 5, "seen": 20_000}
for month, rows, answer in changes(start, 0.10):
    print(f"month {month:2}: {rows:>12,} rows   {answer}")
</script>
<script type="text/x-python" data-part="solution">
def changes(case, growth, months=72):
    """[(month, rows, verdict)] for the start and for every month in which the verdict changes."""
    out = []
    for month in range(months + 1):
        factor = (1 + growth) ** month                      # growth on growth, not the same amount each month
        now = dict(case, rows=int(case["rows"] * factor), seen=int(case["seen"] * factor))
        answer = decide(now)
        if not out or answer != out[-1][2]:
            out.append((month, now["rows"], answer))
    return out

start = {"rows": 20_000, "numbers": 768, "qps": 5, "seen": 20_000}
for month, rows, answer in changes(start, 0.10):
    print(f"month {month:2}: {rows:>12,} rows   {answer}")
</script>
<script type="text/x-python" data-part="check">
_c = changes({"rows": 20_000, "numbers": 768, "qps": 5, "seen": 20_000}, 0.10)
assert len(_c) < 10, f"You recorded {len(_c)} months. Record one only when the verdict differs from the last recorded one: answer != out[-1][2]."
assert [m for m, _, _ in _c] == [0, 10, 63, 70], f"With 10% per month the verdict changes in months 10, 63 and 70. Yours: {[m for m, _, _ in _c]}. The factor after n months is (1 + growth) ** n."
assert [a for _, _, a in _c] == ["scan", "index", "half index", "more than one server"], f"Yours: {_c}"
</script>
<div data-hint>After two months of 10% you have 1.1 × 1.1 of the start.</div>
<div data-hint><code>(1 + growth) ** month</code>, and compare <code>answer</code> with <code>out[-1][2]</code>.</div>
</py-cell>

With 10% per month, a table of 20,000 rows needs an index after 10 months, and outgrows the server after 70, almost six years. The last two changes are only 7 months apart. So `halfvec` buys time and does not solve growth. Set an alarm at half of each limit: 0.05 seconds per scan, a quarter of the cores busy, or an index that fills a quarter of the memory. At 10% per month a size doubles in about 7 months, so that is your warning.

### What a second store costs

The price of a dedicated store is not only its bill. Every document is now written twice, and the two writes are not one transaction. If the second fails after the first succeeded, the stores disagree. Nothing repairs that unless you build it.

<py-cell id="d2-drift" title="Exercise · how many rows disagree?" uses="sizing">
<script type="text/x-python" data-part="starter">
def disagree(writes_per_day, failure_share, days_between_repairs):
    """Rows that differ just before the next repair, if every failed write hits another row."""
    return ____

for days in (1, 7, 30):
    print(f"repair every {days:2} days: up to {disagree(100_000, 0.0001, days):,.0f} rows disagree")
</script>
<script type="text/x-python" data-part="solution">
def disagree(writes_per_day, failure_share, days_between_repairs):
    """Rows that differ just before the next repair, if every failed write hits another row."""
    return writes_per_day * failure_share * days_between_repairs

for days in (1, 7, 30):
    print(f"repair every {days:2} days: up to {disagree(100_000, 0.0001, days):,.0f} rows disagree")
</script>
<script type="text/x-python" data-part="check">
assert abs(disagree(100_000, 0.0001, 1) - 10) < 1e-6, f"100,000 writes a day, of which 1 in 10,000 fails, are 10 a day. Yours: {disagree(100_000, 0.0001, 1)}."
assert abs(disagree(100_000, 0.0001, 30) - 300) < 1e-6, f"After 30 days without repair they are 300. Yours: {disagree(100_000, 0.0001, 30)}. The rows add up until somebody repairs them."
</script>
<div data-hint>How many fail on one day? And how many days pass before anybody looks?</div>
</py-cell>

Three hundred rows sounds harmless. One of them may be a deleted contract that search still shows, or a right that was taken away. The usual design is an **outbox**: the change and a note "tell the other store" are written in one transaction, and a worker sends the notes until each is confirmed. Add a nightly comparison of both sides. [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) builds that. Count it as part of the price.

<figure class="hand-note">
<svg viewBox="0 0 460 168" role="img" aria-label="Two stores: the write to Postgres and the write to the second store are not one transaction. An outbox in Postgres and a worker that retries close the gap.">
  <path class="ink" d="M12 40 H160 V104 H12 Z M330 40 H446 V104 H330 Z"/>
  <text x="26" y="66" font-size="18">Postgres</text>
  <text x="26" y="92" font-size="16">row + outbox note</text>
  <text x="344" y="66" font-size="18">2nd store</text>
  <text x="344" y="92" font-size="16">vectors</text>
  <path class="ink hl" d="M166 72 H322 M312 65 L324 72 L312 79"/>
  <text x="182" y="60" font-size="16">worker, until</text>
  <text x="182" y="96" font-size="16">confirmed</text>
  <text x="12" y="26" font-size="18">two stores are never one transaction</text>
  <text x="12" y="136" font-size="17">10 failures a day, no repair: 300 rows in a month</text>
  <text x="12" y="160" font-size="16" class="soft">compare both sides every night</text>
</svg>
</figure>

### Reasons that are not size

| Reason to leave | Test it with |
|---|---|
| Searches slow down the rest of the product | Put a read replica in front of the searches first. Does the main server recover? |
| Building or vacuuming the vector index hurts writes | Time both on a copy with production's rows |
| Filters on many columns at once give short lists | Your strictest real filter, counted: how many results come back? |
| You need a function that Postgres does not have | Name it, and the user who asked for it |
| Billing by use fits you better than a server that always runs | One month's searches × the price, against the server |

| Reason to stay | |
|---|---|
| Rights and text are already there | One statement and one transaction |
| The team can run it at night | Backups, upgrades and alarms exist |
| The next step is small | An index, a type, a replica, a partition |

"Everybody uses a vector database" is in neither table. And neither is "Postgres can do everything". The [dedicated database](#/l/9-rag/a-dedicated-vector-database) has its own lesson.

### What this calculator leaves out

- **Speed of the approximate index.** It says that an index fits. It does not say how many searches per second it serves, nor at what recall. Only a test with your data can.
- **Building time.** An index over millions of rows takes a while and wants memory of its own.
- **The table.** The vectors are stored there as well, and the text beside them.
- **Writes.** Each new row must be linked into the graph.
- **Copies.** A standby server for failures doubles the bill, wherever you are.

### Common mistakes

| What you hear | What to ask |
|---|---|
| "We will have a billion vectors" | When? Run the growth exercise with today's numbers |
| "The average customer is small" | And the largest? |
| "It is slow, so we need a vector database" | Does the query use the index? [Check the operator](#/l/9-rag/pgvector) first |
| "The benchmark shows ten times the speed" | At which recall, with which filter, against which settings? |
| "The index is only a few gigabytes" | Bytes or pages? A vector over 948 numbers takes a page of 8,192 bytes |
| "We move everything over the weekend" | Who keeps both in step until then, and how do you go back? |

### Interview questions

**When is Postgres enough for vector search?** When one search compares few enough rows to scan them, or an index over all of them fits into the memory you can spare, and the team already runs it. I would compute both before I talk about products.

**50 million vectors, 5,000 customers. What do you ask first?** The size of the largest customer, and whether every search is limited to one. If so, most customers can be scanned exactly, and only the largest need an index.

**You assumed a speed. How do you defend that?** I show how far it can be wrong before the decision changes. If that margin is small, I measure it before deciding.

**What would make you leave?** An index that does not fit even at two bytes per number, searches that disturb the main work after a replica was tried, or a cost per year that a test shows to be lower elsewhere.

**What do you lose when you leave?** Joins with rights, one transaction for text and vector, and one system on call. I would plan the outbox and the nightly comparison before the move.

### Harder exercises

1. Add read replicas to `verdict`: how many copies does the scan need, if each has 16 cores?
2. Step 2 put the largest tenant into its own index. Write a function that finds the cheapest border between "scan" and "index" for a given list of tenants and memory.
3. Add the bytes of the table itself: 4 × numbers + 8 for each vector, and 1,000 for the text. Which verdicts change if all of it must be in memory?
4. Take the prices of your cloud and of one dedicated service. At which size do the two lines cross? How sure are you of each number?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

20 million vectors, and every search is limited to one company of 10,000 rows. Why is no vector index needed?

<div slot="answer">

An ordinary index finds the 10,000 rows, and all are compared: 0.02 seconds at our assumed rate. What counts is how many rows one search compares, not how many exist.

</div>
</recall-q>
<recall-q id="r2">

What are the three questions of the calculator, in order?

<div slot="answer">

Can everything be compared in time, with cores to spare? Does the index fit in the memory you can give it? Does it fit with two bytes per number? After three times no, one server is too small.

</div>
</recall-q>
<recall-q id="r3">

Your estimate rests on a number nobody measured. What do you do with it?

<div slot="answer">

Turn it up and down and see when the decision changes. In our five cases a factor of 4 changed nothing. If a small factor changes the answer, measure that number.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="notion-two-years-vector-search,yelp-beyond-the-menu-tree,instacart-postgres-search,pgvector-readme-1-0"></res-list>