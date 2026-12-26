---
id: 9-rag/a-dedicated-vector-database
title: A dedicated vector database: Qdrant
build: Turn the handbook's rows into points, write the requests that store, filter and compress them, and find the two requests that go wrong without an error.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["embedding", "cosine-similarity", "api-request"]
widget: a-dedicated-vector-database
sources:
  - Qdrant release 1.21.0 | https://github.com/qdrant/qdrant/releases/tag/v1.21.0 | 2026-12-21
  - Qdrant, Collections | https://qdrant.tech/documentation/manage-data/collections/ | opened 2026-12-26
  - Qdrant, Points | https://qdrant.tech/documentation/manage-data/points/ | opened 2026-12-26
  - Qdrant, Payload | https://qdrant.tech/documentation/manage-data/payload/ | opened 2026-12-26
  - Qdrant, Filtering | https://qdrant.tech/documentation/search/filtering/ | opened 2026-12-26
  - Qdrant, Quantization | https://qdrant.tech/documentation/manage-data/quantization/ | opened 2026-12-26
  - Qdrant, Capacity planning | https://qdrant.tech/documentation/capacity-planning/ | opened 2026-12-26
  - Qdrant, Consistency guarantees | https://qdrant.tech/documentation/scaling/consistency-guarantees/ | opened 2026-12-26
  - Qdrant, Horizontal scaling | https://qdrant.tech/documentation/scaling/horizontal-scaling/ | opened 2026-12-26
  - Qdrant, Administration (strict mode) | https://qdrant.tech/documentation/ops-configuration/administration/ | opened 2026-12-26
  - Qdrant, Security | https://qdrant.tech/documentation/security/ | opened 2026-12-26
---

A dedicated vector database is a server whose main job is nearest-neighbour search. You already know the algorithms inside: [brute force](#/l/9-rag/brute-force-search), [HNSW](#/l/9-rag/hnsw-1-the-graph), [quantization](#/l/9-rag/product-quantization). This lesson is about the outside: what you send, what comes back, and what the server does not promise. We use Qdrant, an open-source one, as the example.

### What runs on this page

- **No Qdrant ran for this lesson.** A browser page cannot start one, and we did not start one elsewhere. The cells talk to a **stand-in**: a small Python class that accepts requests in the shape of Qdrant's documentation, version 1.21.0. It compares the query with every point. Its error texts are its own.
- So the *requests* are what you can take away. **Speed, memory use and the behaviour of a real cluster are not measured here.** Where we describe them, we quote the documentation. So this page has no timing of Qdrant against Postgres. To get one, measure both yourself: same data, same questions, same recall, under the load you expect.
- **The data is real in one way:** 25 documents of an invented company and 30 questions, with recorded embeddings of 384 numbers from all-MiniLM-L6-v2, a small open model.

## Predict

<predict-q id="p-typo" kind="choice">

Two old documents are marked `current: false`. A search should leave them out, so the filter says "must **not** have `curent` = false". The field name is misspelt. What happens?

- The database returns an error, because no such field exists
- The search returns nothing
- <span data-correct>The search works, and the old documents are back</span>

<div slot="reveal">

**The old documents come back.** Points carry free-form JSON, so a field that no point has is not an error. It is only a condition that is never true. "Must not" and "never true" together keep everything. You will run this in Break it, and see a setting that turns it into an error.

</div>
</predict-q>

## Play

Each choice changes the request in the box. The stand-in's logic answers it in your browser.

1. Keep the question about the page. Which document comes first? Now tick **current only**.
2. Choose a **team**. Watch which part of the request grows.
3. Turn on **1 bit a number** and set **read originals again** to "no". Compare with the exact result. Then try 2×, 3× and 4×.

<qdrant-box id="qb"></qdrant-box>

The player follows the same request through the database.

<flow-player flow="qdrant-request" input-from="#qb" title="One request, step by step"></flow-player>

## The idea

Four words cover most of the API. Three of them have a neighbour in SQL.

| Qdrant | In a relational database | What differs |
|---|---|---|
| **Collection** | A table | You fix the vector size and the distance measure. You do not declare the other fields |
| **Point** | A row | An id, one or more vectors, and a payload |
| **[[Payload|payload]]** | The other columns | Free-form JSON. Nobody checks field names |
| **Filter** | `WHERE` | JSON with `must` (and), `should` (or), `must_not` (none of these) |

By hand, three points with vectors of 2 numbers and the query [1, 0]:

| Point | Vector | Payload | Score (dot product) |
|---|---|---|---|
| 1 | [0.8, 0.6] | `{"team": "support", "current": false}` | 0.8 |
| 2 | [0.6, 0.8] | `{"team": "support", "current": true}` | 0.6 |
| 3 | [0, 1] | `{"team": "people", "current": true}` | 0 |

Without a filter, point 1 wins. With `must: current = true`, point 2 wins.

<predict-q id="p-should" kind="number" answer="2">

The filter is now `must: current = true` and `should: team = support, team = people`. How many of the three points pass?

<div slot="reveal">

**2.** Point 1 fails the `must`. Points 2 and 3 pass it, and each fits one of the two `should` conditions. One is enough.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A point is an id, a vector and a payload. The id decides what is replaced, the vector decides what is near, the payload decides what is allowed.">
  <text x="12" y="34" font-size="20">one point</text>
  <text x="30" y="72" font-size="19">id</text>
  <text x="150" y="72" font-size="18">what gets replaced</text>
  <text x="30" y="108" font-size="19">vector</text>
  <text x="150" y="108" font-size="18">what is near</text>
  <text x="30" y="144" font-size="19">payload</text>
  <text x="150" y="144" font-size="18">what is allowed</text>
  <path class="ink hl" d="M28 152 Q60 158 96 151"/>
  <text x="150" y="176" font-size="16" class="soft">nobody checks its field names</text>
</svg>
</figure>

**Vectors take the memory.** So the server can keep a compressed copy in memory and leave the originals on disk. The compressed copy picks candidates, and the originals decide among them. Reading the originals again is called [[rescoring]]. How many candidates to read is set by [[oversampling]]: 3 results with oversampling 2 means 6 originals are read.

**It is a second store.** Your documents probably live in another database. Nothing updates both together. A vector database is therefore closer to a search index or a cache than to your source of truth: you must be able to fill it again. The comparison stops at one point. A cache may forget; users notice when an index does.

## Code along

Already loaded: `ROWS`, the 25 documents as table rows (`doc`, `title`, `team`, `updated`, `current`, `vector`), `QUESTIONS`, `embed(text)`, and `filled()`, a stand-in that already holds the rows. You talk to it with `db.call(method, path, body)`.

### Step 1: a row becomes a point

An id must be a whole number or a UUID. Uploading an id that exists replaces that point, so a retry is harmless **if the same row always gets the same id**. `uuid5` computes a UUID from a name: same name, same UUID.

<py-cell id="s1-points" title="Step 1 · upload twice, store once" uses="handbook,handbook_vectors,tiny_qdrant">
<script type="text/x-python" data-part="starter">
from uuid import NAMESPACE_URL, uuid4, uuid5

def to_point(row):
    return {
        "id": str(____),                                   # the same row must always get the same id
        "vector": row["vector"],
        "payload": {k: v for k, v in row.items() if ____},   # everything except the vector
    }

db = TinyQdrant()
db.call("PUT", "/collections/handbook", {"vectors": {"size": 384, "distance": "Cosine"}})
for attempt in (1, 2):                                     # the second time is a retry
    reply = db.call("PUT", "/collections/handbook/points?wait=true", {"points": [to_point(r) for r in ROWS]})
    count = db.call("POST", "/collections/handbook/points/count")["result"]["count"]
    print(f"upload {attempt}: {reply['result']['status']}, {count} points")
print(to_point(ROWS[0])["payload"])
</script>
<script type="text/x-python" data-part="solution">
from uuid import NAMESPACE_URL, uuid4, uuid5

def to_point(row):
    return {
        "id": str(uuid5(NAMESPACE_URL, "handbook/" + row["doc"])),   # the same row must always get the same id
        "vector": row["vector"],
        "payload": {k: v for k, v in row.items() if k != "vector"},   # everything except the vector
    }

db = TinyQdrant()
db.call("PUT", "/collections/handbook", {"vectors": {"size": 384, "distance": "Cosine"}})
for attempt in (1, 2):                                     # the second time is a retry
    reply = db.call("PUT", "/collections/handbook/points?wait=true", {"points": [to_point(r) for r in ROWS]})
    count = db.call("POST", "/collections/handbook/points/count")["result"]["count"]
    print(f"upload {attempt}: {reply['result']['status']}, {count} points")
print(to_point(ROWS[0])["payload"])
</script>
<script type="text/x-python" data-part="check">
_a, _b = to_point(ROWS[0]), to_point(ROWS[0])
assert _a["id"] == _b["id"], "The same row got two different ids, so a retry stores it twice. Use uuid5 with the document's name, not uuid4."
assert _a["id"] != to_point(ROWS[1])["id"], "Two different rows got the same id, so one replaces the other. Put row['doc'] into the name."
assert "vector" not in _a["payload"], "The payload still holds the vector, so it would be stored twice. Keep the keys that are not 'vector'."
assert set(_a["payload"]) == {"doc", "title", "team", "updated", "current"}, f"The payload should hold doc, title, team, updated and current. Yours: {sorted(_a['payload'])}."
assert to_point({**ROWS[0], "title": "New title"})["id"] == _a["id"], "The id changed with the title. Then an edited document is stored beside its old self. Build the id from row['doc'] only."
</script>
<div data-hint><code>uuid5(NAMESPACE_URL, "handbook/" + row["doc"])</code> gives the same UUID every time.</div>
<div data-hint>The condition for the payload: <code>k != "vector"</code>.</div>
</py-cell>

With `uuid4`, a random id, the second upload would leave 50 points. Qdrant's Python client also makes random ids when you give none. Changing the code does not remove points already stored twice: fill a new collection from the rows.

Note what the payload does not hold: the text of the document. A search returns `doc` and `title`, and your program fetches the text from where you keep it.

### Step 2: a search with a filter

One request carries the query vector and the filter. *How* the database combines them is the subject of [metadata filtering](#/l/9-rag/metadata-filtering). Here you write the request. Our stand-in applies the filter first: only the points that pass are compared, also when it uses the compressed copy of step 3.

<py-cell id="s2-filter" title="Step 2 · near, current, and from one team" uses="handbook,handbook_vectors,tiny_qdrant">
<script type="text/x-python" data-part="starter">
def search_body(vector, team=None, limit=3):
    must = [{"key": "current", "match": {"value": ____}}]
    if team:
        must.append(____)                      # the same shape, for the field "team"
    return {"query": vector, "filter": {"must": must}, "limit": limit, "with_payload": True}

db = filled()
question = "How quickly must I acknowledge a page?"
for label, body in (("no filter", {"query": embed(question), "limit": 3, "with_payload": True}),
                    ("current", search_body(embed(question))),
                    ("current, support", search_body(embed(question), team="support"))):
    points = db.call("POST", "/collections/handbook/points/query", body)["result"]["points"]
    print(f"{label:17}", [(p["payload"]["doc"], round(p["score"], 2)) for p in points])
</script>
<script type="text/x-python" data-part="solution">
def search_body(vector, team=None, limit=3):
    must = [{"key": "current", "match": {"value": True}}]
    if team:
        must.append({"key": "team", "match": {"value": team}})                      # the same shape, for the field "team"
    return {"query": vector, "filter": {"must": must}, "limit": limit, "with_payload": True}

db = filled()
question = "How quickly must I acknowledge a page?"
for label, body in (("no filter", {"query": embed(question), "limit": 3, "with_payload": True}),
                    ("current", search_body(embed(question))),
                    ("current, support", search_body(embed(question), team="support"))):
    points = db.call("POST", "/collections/handbook/points/query", body)["result"]["points"]
    print(f"{label:17}", [(p["payload"]["doc"], round(p["score"], 2)) for p in points])
</script>
<script type="text/x-python" data-part="check">
_must = search_body([0.0] * 384, team="people")["filter"]["must"]
assert _must[0]["match"]["value"] is True, f"`current` was stored as the boolean True, so the value to match is True, not {_must[0]['match']['value']!r}."
assert len(_must) == 2, f"With a team, `must` needs two conditions. Yours has {len(_must)}."
_n = db.call("POST", "/collections/handbook/points/count", {"filter": {"must": _must}})["result"]["count"]
assert _n == 2, f"The people team has 2 current documents. Your filter finds {_n}. The second condition is {{'key': 'team', 'match': {{'value': team}}}}. Did you write a fixed team, or another field name?"
assert len(search_body([0.0] * 384)["filter"]["must"]) == 1, "Without a team there should be one condition only."
</script>
<div data-hint>The stored value is the Python boolean <code>True</code>, not the text "true".</div>
<div data-hint><code>{"key": "team", "match": {"value": team}}</code></div>
</py-cell>

Without a filter the outdated on-call policy comes first, with 0.40. The current one follows with 0.35. The filter puts the right one on top. Over all 30 questions, the right document is first 23 times without a filter and 24 times with `current`. The filter repairs exactly the case it was made for.

### Step 3: one bit per number

Now the compressed copy. The simplest kind is **binary quantization**: keep only the sign of each number. 384 numbers of 4 bytes are 1,536 bytes. 384 bits are 48. Two codes are compared by counting the places where they agree.

<py-cell id="s3-bits" title="Step 3 · signs instead of numbers" uses="handbook,handbook_vectors,tiny_qdrant">
<script type="text/x-python" data-part="starter">
def to_bits(vector):
    return "".join("1" if ____ else "0" for x in vector)

def agreement(a, b):
    return ____                                # in how many places are the two codes equal?

print(to_bits([0.3, -0.2, 0.1, -0.9]), to_bits([0.5, 0.4, 0.2, -0.1]))

by_doc = {r["doc"]: r["vector"] for r in ROWS}
question = embed("My computer was taken from my bag on the train")
for doc in ("lost-laptop", "change-locker", "deploy"):
    same = agreement(to_bits(question), to_bits(by_doc[doc]))
    print(f"{doc:14} cosine {dot(unit(question), unit(by_doc[doc])):.2f}   same sign in {same} of 384")
</script>
<script type="text/x-python" data-part="solution">
def to_bits(vector):
    return "".join("1" if x > 0 else "0" for x in vector)

def agreement(a, b):
    return sum(x == y for x, y in zip(a, b))                                # in how many places are the two codes equal?

print(to_bits([0.3, -0.2, 0.1, -0.9]), to_bits([0.5, 0.4, 0.2, -0.1]))

by_doc = {r["doc"]: r["vector"] for r in ROWS}
question = embed("My computer was taken from my bag on the train")
for doc in ("lost-laptop", "change-locker", "deploy"):
    same = agreement(to_bits(question), to_bits(by_doc[doc]))
    print(f"{doc:14} cosine {dot(unit(question), unit(by_doc[doc])):.2f}   same sign in {same} of 384")
</script>
<script type="text/x-python" data-part="check">
assert to_bits([0.3, -0.2, 0.1, -0.9]) == "1010", f"The signs of [0.3, -0.2, 0.1, -0.9] are + - + -, so the code is 1010. Yours: {to_bits([0.3, -0.2, 0.1, -0.9])}."
_s = agreement("1010", "1110")
assert _s != 1, "You counted the places that differ. Count the places that are equal."
assert _s == 3, f"1010 and 1110 are equal in 3 of 4 places. Yours: {_s}."
assert agreement("0000", "0000") == 4, "Two zeros agree as well: both numbers were negative. Do not count only the ones."
</script>
<div data-hint>A positive number gives 1: <code>x &gt; 0</code>.</div>
<div data-hint><code>sum(x == y for x, y in zip(a, b))</code> counts equal places.</div>
</py-cell>

The order survives here. Unrelated vectors agree in about half of the places, 192 of 384, so all useful information sits above that.

### Step 4: measure what the copy loses

`ignore: true` tells the server to skip the compressed copy. That is your ground truth, from the same server. Compare it with other settings over all 30 questions.

<py-cell id="s4-params" title="Step 4 · how many originals to read" uses="handbook,handbook_vectors,tiny_qdrant">
<script type="text/x-python" data-part="starter">
db = filled()
db.call("PATCH", "/collections/handbook", {"quantization_config": {"binary": {}}})

def top3(question, quantization):
    body = {"query": embed(question), "limit": 3, "params": {"quantization": quantization}}
    return [p["id"] for p in db.call("POST", "/collections/handbook/points/query", body)["result"]["points"]]

def kept(quantization):
    """Of the 90 exact results (3 for each of 30 questions), how many does this setting return?"""
    total = 0
    for q in QUESTIONS:
        exact = top3(q["text"], ____)
        total += len(____)                     # results that are in both lists
    return total

print("no rescoring   ", kept({"rescore": False}), "of 90")
for factor in (1, 2, 3, 4):
    print("oversampling", factor, " ", kept({"rescore": True, "oversampling": factor}), "of 90,", db.rescored, "originals read per search")
</script>
<script type="text/x-python" data-part="solution">
db = filled()
db.call("PATCH", "/collections/handbook", {"quantization_config": {"binary": {}}})

def top3(question, quantization):
    body = {"query": embed(question), "limit": 3, "params": {"quantization": quantization}}
    return [p["id"] for p in db.call("POST", "/collections/handbook/points/query", body)["result"]["points"]]

def kept(quantization):
    """Of the 90 exact results (3 for each of 30 questions), how many does this setting return?"""
    total = 0
    for q in QUESTIONS:
        exact = top3(q["text"], {"ignore": True})
        total += len(set(exact) & set(top3(q["text"], quantization)))                     # results that are in both lists
    return total

print("no rescoring   ", kept({"rescore": False}), "of 90")
for factor in (1, 2, 3, 4):
    print("oversampling", factor, " ", kept({"rescore": True, "oversampling": factor}), "of 90,", db.rescored, "originals read per search")
</script>
<script type="text/x-python" data-part="check">
_all = kept({"ignore": True})
assert _all == 90, f"The exact search compared with itself must give 90 of 90. Yours: {_all}. Is your ground truth {{'ignore': True}}?"
_raw = kept({"rescore": False})
assert _raw != 90, "The compressed search without rescoring looks perfect. Did you compare a setting with itself? The truth must use {'ignore': True}."
assert _raw == 69, f"Without rescoring 69 of 90 survive. Yours: {_raw}. Compare the two lists as sets: set(exact) & set(top3(..., quantization))."
assert kept({"rescore": True, "oversampling": 2}) == 85, "With oversampling 2 it should be 85 of 90. Pass `quantization` on to top3."
</script>
<div data-hint>The exact search is <code>{"ignore": True}</code>.</div>
<div data-hint><code>set(exact) &amp; set(top3(q["text"], quantization))</code></div>
</py-cell>

| Setting | Of 90 | Originals read |
|---|---|---|
| no rescoring | 69 | 0 |
| oversampling 1 | 69 | 3 |
| 2 | 85 | 6 |
| 3 | 89 | 9 |
| 4 | 90 | 12 |

Oversampling 1 cannot help: it sorts the same three again. And do not copy the 4. Twelve originals are half of this collection. Copy the procedure: `ignore: true` as truth, your own questions, then the smallest factor that is good enough.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Bits pick candidates, originals decide. 69 of 90 without originals, 89 of 90 with nine originals read.">
  <text x="12" y="34" font-size="19">bits pick</text>
  <text x="12" y="70" font-size="19">originals decide</text>
  <path class="ink hl" d="M10 78 Q80 85 150 77"/>
  <text x="210" y="34" font-size="19">69 of 90</text>
  <path class="ink" d="M240 42 L240 60 M233 52 L240 62 L247 52"/>
  <text x="210" y="84" font-size="19">89 of 90</text>
  <text x="300" y="84" font-size="16" class="soft">9 originals read</text>
  <text x="12" y="130" font-size="17" class="soft">measure it on your own questions</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: one missing letter.** The payload field is `current`. We write `curent`, once in a `must` and once in a `must_not`.

<predict-q id="b1-p" kind="choice">

25 points, 2 of them outdated. How many points pass the misspelt `must`, and how many the misspelt `must_not`?

- 23 and 23
- 0 and 0
- <span data-correct>0 and 25</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the filter that filters nothing" uses="handbook,handbook_vectors,tiny_qdrant">
<script type="text/x-python" data-part="starter">
db = filled()

def count(rule):
    try:
        return db.call("POST", "/collections/handbook/points/count", {"filter": rule})["result"]["count"]
    except BadRequest as error:
        return error

for field in ("current", "curent"):
    print(f"{field:8} must be true: {count({'must': [{'key': field, 'match': {'value': True}}]}):2}",
          f"  must not be false: {count({'must_not': [{'key': field, 'match': {'value': False}}]}):2}")

# Now declare the field, and refuse filters on fields that nobody declared.
db.call("PUT", "/collections/handbook/index?wait=true", {"field_name": "current", "field_schema": "bool"})
db.call("PATCH", "/collections/handbook", {"strict_mode_config": {"enabled": True, "unindexed_filtering_retrieve": False}})
print("strict, current:", count({"must_not": [{"key": "current", "match": {"value": False}}]}))
print("strict, curent: ", count({"must_not": [{"key": "curent", "match": {"value": False}}]}))
</script>
</py-cell>

<div slot="why">

**0 and 25.** A condition on a field that a point does not have is not true. In a `must` that hides everything, and someone will notice. In a `must_not` it hides nothing, and the results look normal. With a filter on access rights, that second case is a leak.

Two defences. Write filters so that the *safe* value must be present: `must: current = true`, not `must_not: current = false`. And use **strict mode**. Qdrant's documentation says that with `unindexed_filtering_retrieve` set to `false`, filtering on a field without a payload index is refused with an error. It was made against slow queries. It also catches the typo.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: "acknowledged".** You upload a new policy and search for it at once. The call returns without an error.

<predict-q id="b2-p" kind="choice">

The upload does not say `wait=true`. How many points does a search see right after the reply?

- 26. The server said "ok"
- <span data-correct>25. The new one is not there yet</span>
- 0, because the collection is locked

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the reply came, the write did not" uses="handbook,handbook_vectors,tiny_qdrant">
<script type="text/x-python" data-part="starter">
new = {"id": 2027, "vector": ROWS[16]["vector"], "payload": {"doc": "on-call-2027", "team": "engineering", "current": True}}

def points():
    return db.call("POST", "/collections/handbook/points/count")["result"]["count"]

db = filled()
reply = db.call("PUT", "/collections/handbook/points", {"points": [new]})
print("default:  ", reply["result"]["status"], "-> a search sees", points(), "points")
db.work()                                  # the stand-in's background work, on demand
print("later:                    a search sees", points(), "points")

db = filled()
reply = db.call("PUT", "/collections/handbook/points?wait=true", {"points": [new]})
print("wait=true:", reply["result"]["status"], "   -> a search sees", points(), "points")
</script>
</py-cell>

<div slot="why">

**25, then 26.** `acknowledged` means "received". The documentation is plain about it: "This response does not mean that the data is available for retrieval yet", and "it is possible that such request eventually fails". In a real server the gap is usually short. Our stand-in makes it as long as you like, so that you can see it.

For a large import the default is fine: send `wait=true` with the last batch, and count at the end. Use `wait=true` when the next step depends on the write. Examples: a test that uploads and then searches, a user who removes a document, a permission that is taken away.

</div>
</break-it>

## In real models

What we expect to last:

- **The payload is a contract that nobody enforces.** Own it in your code: one function builds points, one builds filters.
- **Ids come from the source.** Then every retry and every refill is harmless.
- **Compression is a pair of settings:** the bytes of the copy, and how many originals you read again.
- **Memory is a decision per structure.** Vectors, graph, compressed copy and payload can live in different places.

<right-now checked="2026-12-26">

**What Qdrant documents.** Version 1.21.0, released 21 December 2026. Read on 26 December 2026, not run. <claim-tag kind="documented"></claim-tag>

| Topic | What the documentation says |
|---|---|
| Compression | Recommends **TurboQuant** for most compression levels. Its default is 4 bits a number, 8× smaller. Binary quantization, as in step 3, is "only efficient for high-dimensional vectors" |
| Rescoring | On by default for binary and for TurboQuant with 2 bits or fewer. Off by default for the rest. Collections created on 1.21 or later rescore per shard (a part of the collection on one server): `oversampling` × limit originals for each shard |
| Where things live | Three memory tiers: `pinned` (never evicted), `cached` (in memory, may be evicted), `cold` (read from disk). Payloads are `cold` by default |
| Payload indexes | "should be created before ingesting data", so that the graph gets its extra links |
| Many customers | One collection with a customer field "in most cases", not one collection each |
| Security | "By default, all self-deployed Qdrant instances are not secure." No login, open to all network interfaces. Qdrant Cloud has keys on by default |
| Trying it without a server | The Python client has a local mode, `QdrantClient(":memory:")`, "useful for development, prototyping and testing" |

Sources: [release 1.21.0](https://github.com/qdrant/qdrant/releases/tag/v1.21.0) · [quantization](https://qdrant.tech/documentation/manage-data/quantization/) · [capacity planning](https://qdrant.tech/documentation/capacity-planning/) · [collections](https://qdrant.tech/documentation/manage-data/collections/) · [indexing](https://qdrant.tech/documentation/manage-data/indexing/) · [security](https://qdrant.tech/documentation/security/) · [Python client](https://github.com/qdrant/qdrant-client)

</right-now>

**The same requests against a real server.** Start one with `docker run -p 127.0.0.1:6333:6333 qdrant/qdrant`. The `127.0.0.1` matters: without it the open port can be reached from your network. Then run this lesson's script with `--curl`. It prints the requests as commands. We have run neither.

**What to do with this as an engineer**

1. Decide first whether you need a second database. [When plain Postgres is enough](#/l/9-rag/when-postgres-is-enough) has the sizing, and [pgvector](#/l/9-rag/pgvector) the alternative.
2. Before the first upload: declare payload indexes, turn on strict mode, set an API key.
3. Keep the text and the truth elsewhere, and practise filling the collection from nothing.
4. Put "recall against `ignore: true`" on a schedule, with real questions.

## Go deeper

### How much memory to rent

Qdrant's capacity page gives a formula for each part. For $n$ points with vectors of $d$ numbers:

- original vectors: $4nd$ bytes, in memory unless you make them `cold`
- compressed copy: $nd \cdot \text{bits} / 8$ bytes
- the HNSW graph: $n \cdot m \cdot 2 \cdot 4 \cdot 1.2$ bytes, where $m$ is the number of links and is 16 by default
- the table of ids: 52 bytes a point

Then add 20% for everything else. Payload indexes come on top, and a payload in memory too.

<py-cell id="d1-ram" title="Exercise · memory with and without a copy">
<script type="text/x-python" data-part="starter">
def ram_gb(n, d, bits=None, cold=False, m=16):
    """GB (1024 ** 3 bytes) to plan for. bits: size of the compressed copy. cold: originals stay on disk."""
    vectors = ____
    copy = ____
    graph = n * m * 2 * 4 * 1.2
    ids = n * 52
    return (vectors + copy + graph + ids) * 1.2 / 1024 ** 3

n, d = 10_000_000, 1536
print(f"originals in memory:                 {ram_gb(n, d):5.1f} GB")
print(f"originals in memory, and a 4-bit copy: {ram_gb(n, d, bits=4):5.1f} GB")
print(f"originals cold, 4-bit copy:          {ram_gb(n, d, bits=4, cold=True):5.1f} GB")
print(f"originals cold, 1-bit copy:          {ram_gb(n, d, bits=1, cold=True):5.1f} GB")
</script>
<script type="text/x-python" data-part="solution">
def ram_gb(n, d, bits=None, cold=False, m=16):
    """GB (1024 ** 3 bytes) to plan for. bits: size of the compressed copy. cold: originals stay on disk."""
    vectors = 0 if cold else n * d * 4
    copy = n * d * bits / 8 if bits else 0
    graph = n * m * 2 * 4 * 1.2
    ids = n * 52
    return (vectors + copy + graph + ids) * 1.2 / 1024 ** 3

n, d = 10_000_000, 1536
print(f"originals in memory:                 {ram_gb(n, d):5.1f} GB")
print(f"originals in memory, and a 4-bit copy: {ram_gb(n, d, bits=4):5.1f} GB")
print(f"originals cold, 4-bit copy:          {ram_gb(n, d, bits=4, cold=True):5.1f} GB")
print(f"originals cold, 1-bit copy:          {ram_gb(n, d, bits=1, cold=True):5.1f} GB")
</script>
<script type="text/x-python" data-part="check">
_g = ram_gb(2_000_000, 768)
assert abs(_g - 7.33) < 0.01, f"Qdrant's own example, 2 million points of 768 numbers, comes to 7.33 GB. Yours: {_g:.2f}. Originals take 4 bytes a number."
assert ram_gb(2_000_000, 768, cold=True) < 1, "With cold=True the originals stay on disk, so they add nothing to the memory."
_c = ram_gb(10_000_000, 1536, bits=4, cold=True)
assert _c < 50, f"The copy has `bits` BITS a number. Divide by 8 for bytes. Yours: {_c:.1f} GB."
assert abs(_c - 10.85) < 0.06, f"10 million points with a 4-bit copy and cold originals need about 10.9 GB. Yours: {_c:.1f}."
assert ram_gb(10_000_000, 1536, bits=4) > ram_gb(10_000_000, 1536), "A copy next to originals that stay in memory costs more, not less."
</script>
<div data-hint><code>0 if cold else n * d * 4</code></div>
<div data-hint>With no copy, <code>bits</code> is None. Handle it first: <code>... if bits else 0</code>.</div>
</py-cell>

71.0 GB, 79.5 GB, 10.9 GB, 4.4 GB. Look at the second line. **Turning on compression alone makes the bill larger**: the copy is added, and the originals stay. The saving comes from moving the originals to disk. By default the copy then goes to disk with them, so set the copy to `pinned`. Then each search reads some of them from that disk, which is where oversampling starts to cost time.

At 1 bit, the copy takes 1.8 GB of memory before the 20%, and the graph 1.4 GB. The graph is no longer small change.

### Copies, and what a successful write means

A collection is split into [[shards|shard]], parts that live on different servers. Each shard can have several copies, called **replicas**. Two settings matter, and both are 1 by default: `replication_factor`, the number of copies, and `write_consistency_factor`, how many copies must confirm a write before you get "ok".

<py-cell id="d2-replicas" title="Exercise · one server is down">
<script type="text/x-python" data-part="starter">
def day_of_failure(replicas, factor, down=1):
    """What still works for one shard while `down` of its replicas are away."""
    alive = replicas - down
    return {"search": ____, "write": ____}

def sure_copies(factor):
    """After a successful write, how many copies surely have it?"""
    return ____

for replicas, factor in ((1, 1), (2, 1), (2, 2), (3, 1), (3, 2), (3, 3)):
    print(f"{replicas} replicas, factor {factor}:", day_of_failure(replicas, factor), "  sure copies:", sure_copies(factor))
</script>
<script type="text/x-python" data-part="solution">
def day_of_failure(replicas, factor, down=1):
    """What still works for one shard while `down` of its replicas are away."""
    alive = replicas - down
    return {"search": alive >= 1, "write": alive >= factor}

def sure_copies(factor):
    """After a successful write, how many copies surely have it?"""
    return factor

for replicas, factor in ((1, 1), (2, 1), (2, 2), (3, 1), (3, 2), (3, 3)):
    print(f"{replicas} replicas, factor {factor}:", day_of_failure(replicas, factor), "  sure copies:", sure_copies(factor))
</script>
<script type="text/x-python" data-part="check">
assert day_of_failure(1, 1)["search"] is False, "One replica, and it is down: nobody can answer the search."
assert day_of_failure(2, 2)["search"] is True, "One living replica is enough for a search. The factor concerns writes only."
assert day_of_failure(2, 2)["write"] is False, "Factor 2 needs two living replicas, and only one is left. The write must fail."
assert day_of_failure(3, 2) == {"search": True, "write": True}, f"3 replicas, factor 2, one down: both still work. Yours: {day_of_failure(3, 2)}."
assert sure_copies(1) == 1 and sure_copies(2) == 2, "Only the copies that confirmed are sure. That number is the factor, not the number of replicas."
</script>
<div data-hint>A search needs one living replica. A write needs <code>factor</code> of them.</div>
<div data-hint>The others will probably get the write as well, but nobody has promised it.</div>
</py-cell>

Three replicas with factor 2 is the row where one server may fail, writes go on, and every confirmed write is on two servers. With factor 1 and any number of replicas, a confirmed write may exist only once.

The exercise simplifies. The documentation adds that a failed write "may be partially applied", so send it again. That is safe, because the ids are stable. It also says that single point writes do not go through consensus, the protocol by which servers agree on one order: Qdrant "trades strong transaction guarantees for low overhead". And it recommends three or more servers for production, because creating or changing a collection needs more than half of them.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Three replicas with factor two: one may fail, and a confirmed write is on two servers.">
  <text x="12" y="34" font-size="19">3 copies, factor 2</text>
  <text x="30" y="68" font-size="18">one server may fail</text>
  <text x="30" y="98" font-size="18">a confirmed write is on two</text>
  <path class="ink hl" d="M28 105 Q130 112 236 104"/>
  <text x="270" y="68" font-size="16" class="soft">default is 1 and 1</text>
</svg>
</figure>

### Set or overwrite

Changing one payload field has two forms, and they differ by one word in the request. `POST …/points/payload` **sets** the fields you name. `PUT …/points/payload` **overwrites** the whole payload.

The script moves the on-call policy to another team in both ways. After the `POST`, 23 points are current, and the policy is still the first answer. After the `PUT`, the payload holds only `team`. The field `current` is gone, 22 points are current, and the search for current documents answers with the document on expired pickup codes. Nothing was refused.

An upload of an existing id behaves like the `PUT`: "the existing point is deleted first". So build every point from the full row, in one function.

### What you gain and what you give up

| | Vectors in your main database | A dedicated one |
|---|---|---|
| Row and vector change together | Yes, in one transaction | No. You need a [sync job and an audit](#/l/9-rag/keeping-an-index-in-sync) |
| Filters | SQL, joins included | Only on what you copied into the payload |
| Choice of compression and memory placement | Whatever the extension offers | A main feature |
| Load of heavy searches | Shared with your other queries | On its own servers |
| Work for you | One system to run | One more to secure, back up, upgrade and watch |

The filter row has a cost that is easy to miss. If a user's rights change in the main database, the copy in the payload is old until the sync has run. [Access control](#/l/9-rag/access-control) deals with it.

A change of embedding model needs a second collection, because the vector size and the meaning of the numbers change. Fill it beside the old one, then switch an [alias](#/l/9-rag/keeping-an-index-in-sync).

### Common bugs

| Symptom | Usual cause | Check |
|---|---|---|
| The number of points grows with every import | Random ids | Build ids from the source. Upload twice and count |
| A filter finds nothing | Misspelt field, or `"true"` stored as text | Read one point with its payload |
| Outdated or forbidden results appear | A `must_not` on a missing field | Turn it into a `must`. Strict mode |
| A test fails one time in ten | Search right after an upload without `wait` | `wait=true` in tests |
| A field disappeared from many points | Payload overwritten, not set | Look for `PUT …/payload` |
| Compression did not lower the bill | Originals are still in memory | Which tier are they in? |
| Filtered search is slow or finds too few | The index on the field was made after the data | Declare first. See [metadata filtering](#/l/9-rag/metadata-filtering) |
| A stranger reads your collection | No key, public port | Try a request without a key, from outside |

### Harder exercises

1. Write `where_to_filter("team = 'support' AND current AND updated >= 2026")` for exactly this form. The stand-in's `range` works on numbers. What must you change in the payload?
2. Add named vectors to the stand-in: one for the title, one for the text. Which requests change?
3. Write the refill: a script that empties a new collection, fills it from `ROWS`, compares counts and a sample of payloads, and only then switches.
4. Your collection has 40 customers, and one owns 60% of the points. One collection with a customer field, or 40 collections? Write down what you would measure.

### Interview questions

**When would you choose a dedicated vector database?**
When search needs its own scaling or memory plan, or features the main database lacks. The price is a second store that must be kept in sync, secured and refilled. Without such a need I start in the database we already run.

**What makes an upload safe to retry?**
Ids computed from the source document. The same upload then replaces and does not add. With random ids, each retry adds copies.

**You turned on quantization and memory went up. Why?**
The compressed copy was added, and the originals stayed in memory. Move them to disk, keep the copy in memory, and rescore.

**How do you choose the oversampling factor?**
Take real questions, get the exact results with compression ignored, and raise the factor until recall is good enough. Then check latency, because each step reads more originals.

**What is dangerous about schema-free payloads?**
Filters on missing fields do not fail. A `must` finds nothing, and a `must_not` lets everything through. Build filters in one place, prefer `must`, and refuse fields without an index.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A filter names a field that no point has. What does a `must` return, what does a `must_not` return, and how can the server help?

<div slot="answer">

`must`: nothing. `must_not`: everything. Strict mode with `unindexed_filtering_retrieve: false` refuses filters on fields without a payload index.

</div>
</recall-q>
<recall-q id="r2">

What does `acknowledged` promise, and when do you ask for `wait=true`?

<div slot="answer">

Only that the request was received. A search may not see the data yet, and the write can still fail. Use `wait=true` when the next step depends on it.

</div>
</recall-q>
<recall-q id="r3">

With 1 bit a number, 69 of 90 exact results survived. What brought that to 89, and what did it read?

<div slot="answer">

Rescoring with oversampling 3: the bits picked 3 × 3 = 9 candidates, and their original vectors gave the final three.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="qdrant-points,qdrant-quantization,qdrant-capacity-planning,qdrant-consistency,qdrant-security,qdrant-python-client"></res-list>
