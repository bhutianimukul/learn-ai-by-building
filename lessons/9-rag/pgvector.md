---
id: 9-rag/pgvector
title: pgvector: vectors in Postgres
build: The SQL of a search system in one database. Nearest rows, a permission filter from another table, a check whether an index can serve a query, and a hybrid query that joins meaning and words.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["embedding", "cosine-similarity"]
widget: pgvector
sources:
  - pgvector 1.0.0, README | https://github.com/pgvector/pgvector/blob/v1.0.0/README.md | opened 2026-12-26
  - pgvector changelog | https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md | opened 2026-12-26
  - pgvector 1.0.0, source, hnsw.h and hnswbuild.c | https://github.com/pgvector/pgvector/tree/v1.0.0/src | opened 2026-12-26
  - pgvector-python, hybrid search with reciprocal rank fusion | https://github.com/pgvector/pgvector-python/blob/master/examples/hybrid_search/rrf.py | opened 2026-12-26
  - PostgreSQL 19, Controlling text search | https://www.postgresql.org/docs/19/textsearch-controls.html | opened 2026-12-26
  - PostgreSQL 19, Tables and indexes for text search | https://www.postgresql.org/docs/19/textsearch-tables.html | opened 2026-12-26
  - PostgreSQL 19, TOAST | https://www.postgresql.org/docs/19/storage-toast.html | opened 2026-12-26
  - Instacart, How Instacart Built a Modern Search Infrastructure on Postgres | https://company.instacart.com/tech-innovation/how-instacart-built-a-modern-search-infrastructure-on-postgres | 2025-05-29
---

You probably run Postgres already. **pgvector** is an extension that gives it one more column type: a list of numbers, with operators for distance. Then your documents, their permissions and their embeddings live in one row, and one SQL statement searches all three. In this lesson you write that statement. You also learn its quiet trap: a query can be correct and still never use the index you built for it.

### What runs on this page

- **Not Postgres.** No SQL of this lesson has run on Postgres. We had none to run, and there is none in the page. The SQL of the cells is run by SQLite, a database that comes with Python. A small file of ours, `code/_lib/pg_shelf.py`, adds pgvector's operators and a simple copy of Postgres's word search.
- **So the results are real, and the speed and the planner are not shown.** What an index can do is taken from the README of pgvector 1.0.0, and each claim says so.
- **The data** is the handbook of module 9: 25 documents and 30 labelled questions of an invented company. The embeddings are a recording of all-MiniLM-L6-v2, 384 numbers each.

## Predict

A table has a million rows. Somebody built this index and this query:

```sql
CREATE INDEX ON notes USING hnsw (embedding vector_l2_ops);

SELECT id FROM notes ORDER BY embedding <=> '[...]' LIMIT 5;
```

`vector_l2_ops` is for straight-line distance, written `<->`. The query uses `<=>`, cosine distance.

<predict-q id="p-ops" kind="choice">

What does the query do?

- It fails with an error
- It returns five wrong rows, quickly
- <span data-correct>It returns the right five rows, slowly</span>

<div slot="reveal">

**Right, and slow.** The index was built for another distance, so it cannot serve this query. Postgres does what it does without an index: it compares with every row. There is no error and no warning. The README says it in one line: "Add an index for each distance function you want to use."

</div>
</predict-q>

## Play

Build a query with the switches. The SQL changes, and the rows below are its real result on the handbook.

1. Start with **meaning**. Then change **Order by** to the similarity. Do the rows change? What does the line about the index say?
2. Choose **both**, and the question "What does error E41 mean?". How many rows does the word search add?
3. Now let the word search accept **any word**. Look again.

<sql-desk id="desk"></sql-desk>

The player takes the same query apart.

<flow-player flow="one-statement" input-from="#desk" title="One statement, two searches"></flow-player>

## The idea

<catch-up id="cosine-similarity">

In this lesson: pgvector's `<=>` is cosine *distance*, which is 1 minus the cosine similarity. A similarity of 0.586 is a distance of 0.414. Small is near.

</catch-up>

Three operators matter for text embeddings. Each has its own **operator class**, the name you give when you build an index, which tells it what distance to sort its links by.

| Operator | Means | Operator class |
|---|---|---|
| `<=>` | cosine distance | `vector_cosine_ops` |
| `<#>` | inner product, times −1 | `vector_ip_ops` |
| `<->` | straight-line (L2) distance | `vector_l2_ops` |

Why times −1? Postgres scans such an index in ascending order only, so the best must be the smallest. All three say: **smallest first**.

This is the table that the cells use.

```sql
CREATE TABLE notes (
    id        text PRIMARY KEY,
    team      text NOT NULL,
    content   text NOT NULL,
    embedding vector(384),
    words     tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
);
```

`vector(384)` holds 384 numbers. A **`tsvector`** is Postgres's form of a text for word search: the words, without endings and without [[stop words|stop-words]]. "Generated" means that Postgres fills the column again whenever `content` changes. Nobody does that for `embedding`: the model runs outside the database, and that column is your job.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="One row holds the text, the team, the words and the vector. Postgres keeps the words up to date. You keep the vector up to date.">
  <path class="ink" d="M14 40 H446 V88 H14 Z M128 40 V88 M226 40 V88 M330 40 V88"/>
  <text x="34" y="70" font-size="18">content</text>
  <text x="152" y="70" font-size="18">team</text>
  <text x="250" y="70" font-size="18">words</text>
  <text x="344" y="70" font-size="18">embedding</text>
  <text x="14" y="26" font-size="19">one row, one transaction</text>
  <path class="ink" d="M278 96 V116"/>
  <path class="ink hl" d="M388 96 V116"/>
  <text x="196" y="136" font-size="16" class="soft">Postgres fills it</text>
  <text x="350" y="136" font-size="18">you fill it</text>
  <text x="14" y="166" font-size="16" class="soft">new text with an old vector: no error</text>
</svg>
</figure>

## Code along

`db` is the table above with 25 rows. `db.run(sql, name=value)` fills the places written `%(name)s`, as the Postgres driver psycopg does. `embed(text)` looks up a recorded embedding.

### Step 1: the nearest rows

<py-cell id="s1-nearest" title="Step 1 · ORDER BY distance" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="setup">
db = Shelf().load(DOCS, embed)
</script>
<script type="text/x-python" data-part="starter">
NEAREST = """
SELECT id, 1 - (embedding <=> %(q)s) AS similarity
FROM notes
ORDER BY ____
LIMIT 3
"""
question = "What does error E41 mean?"
for id, similarity in db.run(NEAREST, q=embed(question)):
    print(f"{similarity:.3f}  {id}")
</script>
<script type="text/x-python" data-part="solution">
NEAREST = """
SELECT id, 1 - (embedding <=> %(q)s) AS similarity
FROM notes
ORDER BY embedding <=> %(q)s
LIMIT 3
"""
question = "What does error E41 mean?"
for id, similarity in db.run(NEAREST, q=embed(question)):
    print(f"{similarity:.3f}  {id}")
</script>
<script type="text/x-python" data-part="check">
_got = [r[0] for r in db.run(NEAREST, q=embed("What does error E41 mean?"))]
assert not re.search(r"ORDER BY[^\n]*similarity|ORDER BY\s+1\s*-", NEAREST), "Sorting by the similarity can give these rows, but in Postgres no vector index can serve it. Sort by the bare distance, smallest first: embedding <=> %(q)s."
assert not re.search(r"ORDER BY[^\n]*DESC", NEAREST), f"DESC puts the largest distance first, so you get the least similar rows: {_got}. A distance is sorted ascending, which is the default."
assert _got == ["error-e41", "error-e17", "deploy"], f"The three nearest are error-e41, error-e17 and deploy. You got {_got}. Order by the distance between the column and the question: embedding <=> %(q)s."
</script>
<div data-hint>The order is by distance, not by similarity. The distance is already written in the second line of the query.</div>
<div data-hint><code>ORDER BY embedding &lt;=&gt; %(q)s</code></div>
</py-cell>

0.586 for the right document. Remember the shape: a bare distance, ascending, with a `LIMIT`. Step 3 needs it.

### Step 2: the reason to be in Postgres

Permissions usually live in another table. Here `members` says who belongs to which team. Show a person only the rows of their own teams.

<py-cell id="s2-members" title="Step 2 · search only what this person may read" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="setup">
db = Shelf().load(DOCS, embed)
db.run("CREATE TABLE members (person text, team text)")
for person, team in [("mia", "support"), ("mia", "field"), ("omar", "support"), ("omar", "engineering")]:
    db.run("INSERT INTO members VALUES (%(p)s, %(t)s)", p=person, t=team)
</script>
<script type="text/x-python" data-part="starter">
ALLOWED = """
SELECT id, team
FROM notes
WHERE team IN (SELECT team FROM members WHERE ____)
ORDER BY embedding <=> %(q)s
LIMIT 3
"""
q = embed("How do I rotate a partner API key?")
print("mia: ", db.run(ALLOWED, q=q, person="mia"))
print("omar:", db.run(ALLOWED, q=q, person="omar"))

db.run("DELETE FROM members WHERE person = 'omar' AND team = 'engineering'")
print("omar, a moment later:", db.run(ALLOWED, q=q, person="omar"))
</script>
<script type="text/x-python" data-part="solution">
ALLOWED = """
SELECT id, team
FROM notes
WHERE team IN (SELECT team FROM members WHERE person = %(person)s)
ORDER BY embedding <=> %(q)s
LIMIT 3
"""
q = embed("How do I rotate a partner API key?")
print("mia: ", db.run(ALLOWED, q=q, person="mia"))
print("omar:", db.run(ALLOWED, q=q, person="omar"))

db.run("DELETE FROM members WHERE person = 'omar' AND team = 'engineering'")
print("omar, a moment later:", db.run(ALLOWED, q=q, person="omar"))
</script>
<script type="text/x-python" data-part="check">
_q = embed("How do I rotate a partner API key?")
_mia = {t for _, t in db.run(ALLOWED, q=_q, person="mia")}
assert "engineering" not in _mia, f"mia belongs to support and field, and was shown rows of {sorted(_mia)}. Compare the person column with the value you pass in: person = %(person)s."
assert db.run(ALLOWED, q=_q, person="nobody") == [], "A person in no team must see no rows. Is a name written into the SQL? Use the place %(person)s."
db.run("INSERT INTO members VALUES ('zoe', 'engineering')")
_zoe = db.run(ALLOWED, q=_q, person="zoe")
assert _zoe and _zoe[0][0] == "api-keys", f"zoe is in engineering, so the first row should be api-keys. You got {_zoe}."
</script>
<div data-hint>The inner query lists the teams of one person.</div>
<div data-hint><code>person = %(person)s</code>. The value is passed beside the SQL and never pasted into it.</div>
</py-cell>

The right was taken away with one `DELETE`, and the next search obeyed: omar's first row was `api-keys` before it and `change-locker` after it. No second store had to be told. That is the strongest argument for this design, stronger than any speed. [Who may see what](#/l/9-rag/access-control) has the traps, and [metadata filtering](#/l/9-rag/metadata-filtering) shows what a filter does to an approximate index.

### Step 3: can the index serve this query?

Without an index, every query compares with every row. An index makes it fast and approximate. But the README sets conditions: there must be an `ORDER BY` and a `LIMIT`, and the order "must be the result of a distance operator (not an expression) in ascending order". And the operator class must be that of the operator. Write the rule as code.

<py-cell id="s3-serve" title="Step 3 · a check for your code review" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="starter">
import re
OPCLASS = {"<=>": "vector_cosine_ops", "<#>": "vector_ip_ops", "<->": "vector_l2_ops"}
SHAPE = r"ORDER BY \w+ (<=>|<#>|<->) %\(\w+\)s( DESC)?( LIMIT \d+)?$"

def index_can_serve(query, opclass):
    found = re.search(SHAPE, query)
    if not found:
        return False                                        # ordered by an expression, or not at all
    operator, descending, limit = found.groups()            # a part that is not there is None
    return ____ == opclass and ____ and ____

for order in ["embedding <=> %(q)s LIMIT 5", "embedding <-> %(q)s LIMIT 5", "embedding <=> %(q)s",
              "embedding <=> %(q)s DESC LIMIT 5", "1 - (embedding <=> %(q)s) DESC LIMIT 5"]:
    print(f"{index_can_serve('SELECT id FROM notes ORDER BY ' + order, 'vector_cosine_ops')!s:5}  {order}")
</script>
<script type="text/x-python" data-part="solution">
import re
OPCLASS = {"<=>": "vector_cosine_ops", "<#>": "vector_ip_ops", "<->": "vector_l2_ops"}
SHAPE = r"ORDER BY \w+ (<=>|<#>|<->) %\(\w+\)s( DESC)?( LIMIT \d+)?$"

def index_can_serve(query, opclass):
    found = re.search(SHAPE, query)
    if not found:
        return False                                        # ordered by an expression, or not at all
    operator, descending, limit = found.groups()            # a part that is not there is None
    return OPCLASS[operator] == opclass and descending is None and limit is not None

for order in ["embedding <=> %(q)s LIMIT 5", "embedding <-> %(q)s LIMIT 5", "embedding <=> %(q)s",
              "embedding <=> %(q)s DESC LIMIT 5", "1 - (embedding <=> %(q)s) DESC LIMIT 5"]:
    print(f"{index_can_serve('SELECT id FROM notes ORDER BY ' + order, 'vector_cosine_ops')!s:5}  {order}")
</script>
<script type="text/x-python" data-part="check">
_s = "SELECT id FROM notes ORDER BY embedding "
assert index_can_serve(_s + "<=> %(q)s LIMIT 5", "vector_cosine_ops"), "A cosine order with a LIMIT and a cosine index fits. Yours says no. `descending` is None when the query has no DESC."
assert not index_can_serve(_s + "<-> %(q)s LIMIT 5", "vector_cosine_ops"), "An index for cosine distance cannot serve <->. Compare OPCLASS[operator] with opclass."
assert index_can_serve(_s + "<-> %(q)s LIMIT 5", "vector_l2_ops"), "<-> with vector_l2_ops fits. Look the operator up in OPCLASS instead of writing one name."
assert not index_can_serve(_s + "<=> %(q)s DESC LIMIT 5", "vector_cosine_ops"), "The largest distance first cannot be served. Ask for: descending is None."
assert not index_can_serve(_s + "<=> %(q)s", "vector_cosine_ops"), "Without a LIMIT the README rules the index out. Ask for: limit is not None."
</script>
<div data-hint>The first gap turns the operator into its class: <code>OPCLASS[operator]</code>.</div>
<div data-hint>The other two: <code>descending is None</code> and <code>limit is not None</code>.</div>
</py-cell>

One of five passes. The last line is the common one: people think in similarity, write `1 - (...) DESC`, get the right rows, and never notice the full scan. "Can serve" is not "will be used". The planner may still prefer a scan, and for a small table it should. In a real Postgres, put `EXPLAIN` in front of the query and look for `Index Scan`.

A query that no index can serve is not wrong. Postgres compares every row, so whichever of the reasons above applies, it returns exactly what the query asks for, only slowly.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Order by embedding, cosine distance to the question, limit 5: an index can serve it. Order by 1 minus the distance, descending: crossed out, a full scan with the same rows.">
  <text x="14" y="34" font-size="19">ORDER BY embedding &lt;=&gt; q LIMIT 5</text>
  <path class="ink hl" d="M12 44 Q160 50 330 43"/>
  <text x="14" y="82" font-size="19">ORDER BY 1 - (embedding &lt;=&gt; q) DESC</text>
  <path class="ink no" d="M8 78 L356 70"/>
  <text x="14" y="114" font-size="18">same rows. every row compared</text>
  <text x="14" y="140" font-size="16" class="soft">a test on the results cannot see it. EXPLAIN can</text>
</svg>
</figure>

### Step 4: meaning and words in one statement

Each search gives a list. [Reciprocal rank fusion](#/l/9-rag/hybrid-search) joins them by position: a row earns 1 ÷ (60 + place) from each list it is in. In SQL that is a `UNION ALL` and a `sum`. The operator `@@` asks whether a text matches a word query. `ts_rank_cd` is one of Postgres's scores for how well.

<py-cell id="s4-hybrid" title="Step 4 · the hybrid query" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="setup">
db = Shelf().load(DOCS, embed)
</script>
<script type="text/x-python" data-part="starter">
BOTH = """
WITH question AS (
    SELECT plainto_tsquery('english', %(text)s) AS words
),
by_meaning AS (
    SELECT id, row_number() OVER (ORDER BY embedding <=> %(q)s) AS place
    FROM notes ORDER BY embedding <=> %(q)s LIMIT 20
),
by_words AS (
    SELECT n.id, row_number() OVER (ORDER BY ts_rank_cd(n.words, question.words) DESC, n.id) AS place
    FROM notes n, question WHERE n.words @@ question.words ORDER BY place LIMIT 20
)
SELECT id, ____ AS score
FROM (SELECT id, place FROM by_meaning UNION ALL SELECT id, place FROM by_words) AS both_lists
GROUP BY ____
ORDER BY score DESC, id
LIMIT 5
"""
question = "lockerctl rollback"
for id, score in db.run(BOTH, text=question, q=embed(question)):
    print(f"{score:.4f}  {id}")
</script>
<script type="text/x-python" data-part="solution">
BOTH = """
WITH question AS (
    SELECT plainto_tsquery('english', %(text)s) AS words
),
by_meaning AS (
    SELECT id, row_number() OVER (ORDER BY embedding <=> %(q)s) AS place
    FROM notes ORDER BY embedding <=> %(q)s LIMIT 20
),
by_words AS (
    SELECT n.id, row_number() OVER (ORDER BY ts_rank_cd(n.words, question.words) DESC, n.id) AS place
    FROM notes n, question WHERE n.words @@ question.words ORDER BY place LIMIT 20
)
SELECT id, sum(1.0 / (60 + place)) AS score
FROM (SELECT id, place FROM by_meaning UNION ALL SELECT id, place FROM by_words) AS both_lists
GROUP BY id
ORDER BY score DESC, id
LIMIT 5
"""
question = "lockerctl rollback"
for id, score in db.run(BOTH, text=question, q=embed(question)):
    print(f"{score:.4f}  {id}")
</script>
<script type="text/x-python" data-part="check">
_rows = db.run(BOTH, text="lockerctl rollback", q=embed("lockerctl rollback"))
_ids = [r[0] for r in _rows]
_group = re.search(r"GROUP BY ([^\n]*)", BOTH)
assert _group and _group[1].strip() == "id", "Rows of the same document must be added up, whatever their places: GROUP BY id, and nothing else."
assert _rows[0][1] != 0, "The score is 0. In SQL, 1 / (60 + place) divides whole numbers and gives 0. Write 1.0."
assert _ids[0] == "rollback", f"The document rollback is first in both lists, so it must win. Yours starts with {_ids[0]}. A smaller place must give a LARGER share: 1.0 / (60 + place)."
assert abs(_rows[0][1] - 2 / 61) < 1e-9, f"rollback is first in both lists: 1/61 + 1/61 = 0.0328. Yours: {_rows[0][1]:.4f}. Add the shares with sum(1.0 / (60 + place))."
</script>
<div data-hint>One group per document, and in it the sum of the shares.</div>
<div data-hint><code>sum(1.0 / (60 + place))</code> and <code>GROUP BY id</code>. With <code>1</code> instead of <code>1.0</code> the division is one of whole numbers.</div>
</py-cell>

`rollback` is first in both lists, so it gets 1/61 + 1/61 = 0.0328. The runner-up is in one list only and gets about half of that.

No Postgres ran this statement, so we cannot say how long it takes, or whether `by_meaning` uses an index. To find out, load your rows on your own server, build the index, run the statement under `EXPLAIN (ANALYZE, BUFFERS)`, and compare its rows with those of an exact run.

## Break it

<break-it id="b1">

**Experiment 1: the faster operator.** The README advises: if vectors are normalised to length 1, "use inner product for best performance". You switch from `<=>` to `<#>`. Then an import from another tool writes one row, `support-hours`, with a vector that points the same way but is three times as long.

<predict-q id="b1-p" kind="choice">

What happens to the search?

- Nothing. The direction is the same
- That one document is found less often
- <span data-correct>That one document comes first for many unrelated questions</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one long vector" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="setup">
db = Shelf().load(DOCS, embed)
</script>
<script type="text/x-python" data-part="starter">
def first(operator, text):
    return db.run(f"SELECT id FROM notes ORDER BY embedding {operator} %(q)s LIMIT 1", q=embed(text))[0][0]

def report(when):
    for operator in ("<=>", "<#>"):
        firsts = [(first(operator, x["text"]), x["answers"]) for x in QUESTIONS]
        right = sum(id in answers for id, answers in firsts)
        hours = sum(id == "support-hours" for id, _ in firsts)
        print(f"{when:7} {operator}  right first: {right} of 30   support-hours first: {hours}")

report("before")
long = [3 * x for x in embed(TEXTS["support-hours"])]
db.run("UPDATE notes SET embedding = %(v)s WHERE id = 'support-hours'", v=long)
report("after")
</script>
</py-cell>

<div slot="why">

**It comes first for 10 of the 30 questions**, and the right answers fall from 23 to 17. The inner product grows with the length, so a long vector shouts. Cosine distance divides the length away, and its two lines are the same.

For vectors of length 1 both operators give the same order, and `<#>` does less arithmetic. That "if" is a promise about every row, from every writer, for ever. Make the database keep it, with a check on `vector_norm(embedding)`, or stay with `<=>`.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: hybrid in name only.** Your query from step 4 is live. Someone asks for proof that the word search helps, over all 30 questions.

<predict-q id="b2-p" kind="number" answer="8" tolerance="2">

For how many of the 30 questions does the word search return any row at all?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · count the empty lists" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="setup">
db = Shelf().load(DOCS, embed)
</script>
<script type="text/x-python" data-part="starter">
MEANING = "SELECT id FROM notes ORDER BY embedding <=> %(q)s LIMIT 5"
WORDS = """SELECT id FROM notes, (SELECT plainto_tsquery('english', %(text)s) AS w) AS question WHERE words @@ w"""

print("the word query:", db.run("SELECT plainto_tsquery('english', 'What does error E41 mean?')")[0][0])
print("questions with a row from words:", sum(bool(db.run(WORDS, text=x["text"])) for x in QUESTIONS), "of 30\n")

for name, sql in [("meaning alone", MEANING), ("hybrid, all words", HYBRID), ("hybrid, any word", ANY_WORD)]:
    print(name)
    show_board(scoreboard(lambda text: [r[0] for r in db.run(sql, text=text, q=embed(text))]))
</script>
</py-cell>

<div slot="why">

**Eight.** `plainto_tsquery` puts an AND between the words that are left. "What does error E41 mean?" becomes `'error' & 'e41' & 'mean'`, and the page about E41 does not contain the word "mean". So 22 questions had an empty word list, and "hybrid" scored exactly like meaning alone: 23, 27. No error, and a dashboard that says hybrid.

The third board joins the words with OR. Now the word search takes part, and the totals are still 23 first and 27 in the first three: "version" questions rise from 6 to 8, "meaning" questions fall from 7 to 5. Thirty questions are few, so read this as movement, not as a verdict. The lesson is to count the empty lists first and only then argue about fusion.

Our copy of the word search is simpler than Postgres's. The AND is documented: "the & (AND) tsquery operator is inserted between surviving words". The exact count of eight is ours.

</div>
</break-it>

This is the OR version. It takes the finished word query as text, swaps the sign and turns it back:

```sql
SELECT replace(plainto_tsquery('english', %(text)s)::text, '&', '|')::tsquery AS words
```

<figure class="hand-note">
<svg viewBox="0 0 460 134" role="img" aria-label="error AND e41 AND mean gives no rows. error OR e41 OR mean gives rows.">
  <text x="14" y="34" font-size="19">'error' &amp; 'e41' &amp; 'mean'</text>
  <path class="ink" d="M250 28 H286 M278 22 L288 28 L278 34"/>
  <text x="298" y="34" font-size="19">no rows</text>
  <text x="14" y="70" font-size="19">'error' | 'e41' | 'mean'</text>
  <path class="ink" d="M250 64 H286 M278 58 L288 64 L278 70"/>
  <text x="298" y="70" font-size="19">rows</text>
  <text x="14" y="108" font-size="19">count the empty lists first</text>
  <path class="ink hl" d="M12 118 Q110 124 226 117"/>
</svg>
</figure>

## In real models

What lasts:

- **One row, one transaction.** Text, rights and vector change together or not at all.
- **The index must match the query**: the operator, the direction, the `LIMIT`. A mismatch is silent.
- **Approximate means you may lose rows.** Before an index, the search is exact. After it, measure [recall](#/l/9-rag/hnsw-1-the-graph).
- **The vector column is yours.** The database cannot see that it is old.

<right-now checked="2026-12-26">

**pgvector 1.0.0**, released on 8 December 2026, for Postgres 15 and later. Read in its README, changelog and source; not run here. <claim-tag kind="documented"></claim-tag>

| | |
|---|---|
| Get it | `CREATE EXTENSION vector;` once per database, after installing the package |
| Update it | `ALTER EXTENSION vector UPDATE;` in each database |
| Without an index | Exact: "perfect recall" |
| Largest indexed vector | `vector` 2,000 numbers, `halfvec` 4,000, `bit` 64,000 |
| `halfvec` | 2 bytes per number instead of 4 |
| New in 1.0 for HNSW | A filtered search goes on scanning until it has enough rows, by default. It stops at about 20,000 rows (`hnsw.max_scan_tuples`) |
| New in 1.0 for IVFFlat | `probes` is the square root of `lists`, no longer 1 |
| Watch out in 1.0 | A distance limit in `WHERE` can become slower. The upgrade notes give a rewrite |

**Building the index on a live table:**

```sql
SET maintenance_work_mem = '8GB';          -- the README's example. Never more than the server can spare
CREATE INDEX CONCURRENTLY ON notes USING hnsw (embedding vector_cosine_ops);
CREATE INDEX CONCURRENTLY ON notes USING gin (words);
```

`CONCURRENTLY` avoids blocking writes. Load the rows first: "it's faster to create an index after loading your initial data". What `m`, `ef_construction` and `hnsw.ef_search` do is in [HNSW 2](#/l/9-rag/hnsw-2-layers-and-recall), and the other index in [IVF](#/l/9-rag/ivf).

Sources: [README of 1.0.0](https://github.com/pgvector/pgvector/blob/v1.0.0/README.md) · [changelog](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md)

</right-now>

<wild-card id="instacart-search-in-postgres" ask></wild-card>

Read that case for what it is: one company's own numbers, from a company whose word search already ran in Postgres. It does not show that Postgres suits every search system.

**What to do on Monday.** Search your code for `<=>`, `<#>` and `<->`. For each query, find the index and compare the operator class. Then run `EXPLAIN` on the three busiest.

## Go deeper

### What the index weighs, in pages

[HNSW 2](#/l/9-rag/hnsw-2-layers-and-recall) sized a graph in bytes. Postgres has one more rule: it stores everything in **pages** of 8,192 bytes, and a vector in an index is not split over two. What does not fit is left empty.

From the source of 1.0.0, for the default `m` = 16, by our reading:

- a page has 8,160 bytes for entries, after its own header and footer
- the vector takes 4 × numbers + 8 bytes, with 72 bytes in front, rounded up to a multiple of 8
- its links take 200 bytes, on the same page if possible
- each of the two entries needs a 4-byte pointer, 8 together

The upper layers add a little, and are left out here.

<py-cell id="d1-pages" title="Exercise · pages, not bytes" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="starter">
def per_page(numbers, bytes_each=4):
    vector = 72 + bytes_each * numbers + 8
    vector = -(-vector // 8) * 8                            # round up to a multiple of 8
    return 8160 // (____)                                   # whole vectors only

def index_gb(rows, numbers, bytes_each=4):
    pages = -(-rows // per_page(numbers, bytes_each))
    return ____ / 1e9

for numbers, bytes_each in [(384, 4), (768, 4), (1024, 4), (1536, 4), (1536, 2)]:
    print(f"{numbers:5} numbers of {bytes_each} bytes: {per_page(numbers, bytes_each)} per page, "
          f"{index_gb(1_000_000, numbers, bytes_each):.2f} GB for a million rows")
</script>
<script type="text/x-python" data-part="solution">
def per_page(numbers, bytes_each=4):
    vector = 72 + bytes_each * numbers + 8
    vector = -(-vector // 8) * 8                            # round up to a multiple of 8
    return 8160 // (vector + 200 + 8)                       # whole vectors only

def index_gb(rows, numbers, bytes_each=4):
    pages = -(-rows // per_page(numbers, bytes_each))
    return pages * 8192 / 1e9

for numbers, bytes_each in [(384, 4), (768, 4), (1024, 4), (1536, 4), (1536, 2)]:
    print(f"{numbers:5} numbers of {bytes_each} bytes: {per_page(numbers, bytes_each)} per page, "
          f"{index_gb(1_000_000, numbers, bytes_each):.2f} GB for a million rows")
</script>
<script type="text/x-python" data-part="check">
assert per_page(948) == 2, f"948 numbers: 3,872 bytes for the vector, plus 200 for the links and 8 for two pointers is 4,080, exactly half of 8,160. So 2 fit. Yours: {per_page(948)}. Did you forget the links or the pointers?"
assert per_page(950) == 1, f"950 numbers need 4,088 bytes, a little over half a page, so 1 fits. Yours: {per_page(950)}."
assert abs(index_gb(1_000_000, 1536) - 8.192) < 1e-9, f"One vector per page is a million pages of 8,192 bytes: 8.192 GB. Yours: {index_gb(1_000_000, 1536)}. A page costs its full size, however full it is."
</script>
<div data-hint>One vector needs its own bytes, 200 for the links and 8 for the pointers.</div>
<div data-hint>The index is a number of whole pages: <code>pages * 8192</code>.</div>
</py-cell>

Read the lines for 1,024 and 1,536 numbers: the same 8.19 GB, because each fills a page alone. The limit is at 948 numbers. Just below it, the index is half as large. And 1,536 numbers as `halfvec` go two to a page: 4.10 GB.

This is arithmetic from the source, not a measurement. On your server, ask: `SELECT pg_size_pretty(pg_relation_size('index_name'));`

For an index at half precision, the expression goes in the index and again in the query. If the two differ, the index cannot serve it:

```sql
CREATE INDEX ON notes USING hnsw ((embedding::halfvec(384)) halfvec_cosine_ops);
SELECT id FROM notes ORDER BY embedding::halfvec(384) <=> %(q)s LIMIT 5;
```

### Where the vector of the table goes

A row wider than about 2 kB is not kept in one piece. Postgres moves its large values to a side table, a mechanism called **TOAST**. A vector of 1,536 numbers has 6,152 bytes, so it goes there, and an exact scan has to fetch it back for every row.

The README names two effects. The planner "doesn't consider out-of-line storage in cost estimates, which can make a serial scan look cheaper" than a parallel one. And it recommends keeping vectors in the row: `ALTER TABLE notes ALTER COLUMN embedding SET STORAGE PLAIN;`. Instacart lists the same change among its tunings. The price is a wider row, so queries that never touch the vector read more pages.

### Which rows need a new vector?

The database can answer that, if each row remembers what was embedded. Keep `embedded_md5`, the hash of the text the vector was made from, and compare. There is a trap: a row that was never embedded has `NULL` there.

<py-cell id="d2-stale" title="Exercise · find the work for the embedding job" uses="handbook,handbook_vectors,pg_shelf">
<script type="text/x-python" data-part="setup">
db = Shelf()
db.run("CREATE TABLE pages (id text PRIMARY KEY, content text, embedded_md5 text)")
for id, text, embedded in [("a", "Refund in 24 hours", "Refund in 24 hours"), ("b", "Refund in 5 days", "Refund in 10 days"), ("c", "A new page", None)]:
    db.run("INSERT INTO pages VALUES (%(id)s, %(t)s, md5(%(e)s))" if embedded else "INSERT INTO pages VALUES (%(id)s, %(t)s, NULL)", id=id, t=text, **({"e": embedded} if embedded else {}))
</script>
<script type="text/x-python" data-part="starter">
TO_EMBED = """
SELECT id FROM pages
WHERE embedded_md5 ____ md5(content)
ORDER BY id
"""
print("obvious:", db.run("SELECT id FROM pages WHERE embedded_md5 <> md5(content) ORDER BY id"))
print("yours:  ", db.run(TO_EMBED))
</script>
<script type="text/x-python" data-part="solution">
TO_EMBED = """
SELECT id FROM pages
WHERE embedded_md5 IS DISTINCT FROM md5(content)
ORDER BY id
"""
print("obvious:", db.run("SELECT id FROM pages WHERE embedded_md5 <> md5(content) ORDER BY id"))
print("yours:  ", db.run(TO_EMBED))
</script>
<script type="text/x-python" data-part="check">
_got = [r[0] for r in db.run(TO_EMBED)]
assert "a" not in _got, f"Page a was embedded from its present text, so it needs no work. You returned {_got}."
assert "c" in _got, f"Page c was never embedded and is missing from {_got}. NULL <> 'x' is not true in SQL, it is NULL, and WHERE drops the row. Use IS DISTINCT FROM."
assert _got == ["b", "c"], f"Page b has new text and page c has no vector: expected ['b', 'c']. Yours: {_got}."
</script>
<div data-hint>Compare with an operator that treats NULL as an ordinary value.</div>
<div data-hint><code>IS DISTINCT FROM</code></div>
</py-cell>

The obvious query misses the new page, and so does the search: the README notes that "`NULL` vectors are not indexed". A page that is in the table, has no error and is never found is this bug. [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) builds the whole job.

When you change the embedding model, all rows are old at once, and vectors of two models cannot be compared. Add a second column, fill it in the background, build its index, and switch the query. Drop the old column later.

### Trade-offs

| You choose | You gain | You pay |
|---|---|---|
| No vector index | Exact results, nothing to tune | Work that grows with every row |
| HNSW | Good recall for little work, no training | Slow builds, a large index, slow vacuuming |
| IVFFlat | Fast builds, less memory | Less recall for the same work, ages with the data |
| `halfvec` | Up to half the size, and 4,000 numbers can be indexed | Two bytes per number: measure recall |
| Vectors in the main database | Joins, rights and transactions | Index builds and searches share memory and CPU with your checkout |

The last line is the subject of [when Postgres is enough](#/l/9-rag/when-postgres-is-enough). The alternative is a [dedicated vector database](#/l/9-rag/a-dedicated-vector-database).

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Right rows, slow | The index does not match the operator, or the order is an expression | `EXPLAIN`, then step 3 |
| The least similar rows come first | `DESC` on a distance | Read the `ORDER BY` |
| Every inner product is negative | `<#>` returns it times −1 | Multiply by −1 for display only |
| One document appears everywhere | `<#>` with a vector that is not length 1 | `SELECT id, vector_norm(embedding) ... ORDER BY 2 DESC` |
| Hybrid gives the same as meaning | An AND query returns nothing | Count the questions with an empty word list |
| A page is never found | `NULL` vector | `SELECT count(*) ... WHERE embedding IS NULL` |
| "column cannot have more than 2000 dimensions for hnsw index" | The type's index limit | `halfvec`, up to 4,000 |
| Results changed after adding the index | It is approximate | Compare with an exact run: `SET LOCAL enable_indexscan = off;` in a transaction |

### Interview questions

**Why put vectors in Postgres at all?** The filter, the rights and the text are already there. One statement joins them, and one transaction changes them. There is no second store to keep in step.

**A vector query is slow although there is an HNSW index. Where do you look?** `EXPLAIN` first. If it shows a scan: does the operator class match, is the order a bare distance, ascending, with a `LIMIT`? If the index is used: does it fit in memory, and is a filter making it scan on?

**Cosine distance or inner product?** The same order if every vector has length 1, and then inner product is cheaper. If any writer can break that, cosine.

**Your embedding has 3,072 numbers. Can pgvector index it?** Not as `vector`, which stops at 2,000. As `halfvec` yes, up to 4,000. Or index a shorter form and re-rank with the full vector (this lesson does not show how to make one).

**How do you know that hybrid search helps?** Labelled questions, scored with and without the word list. And first: for how many questions is the word list empty?

### Harder exercises

1. Rewrite step 4 with a `FULL OUTER JOIN`, as pgvector's own Python example does. What do you need `COALESCE` for?
2. Put the team filter of step 2 into the hybrid query. In how many places must it stand, and what leaks if one is forgotten?
3. Give the word list double weight. Which of the 30 questions change their first document?
4. On a real Postgres, load 100,000 random vectors and compare `EXPLAIN (ANALYZE, BUFFERS)` before and after the index.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which conditions must a query meet so that a pgvector index can serve it?

<div slot="answer">

Order by a bare distance operator, ascending, with a `LIMIT`, and the operator must be the one of the index's operator class. `1 - (a <=> b) DESC` gives the same rows and cannot use the index.

</div>
</recall-q>
<recall-q id="r2">

Your hybrid query scores exactly like meaning alone. What do you check first, and what was it in our experiment?

<div slot="answer">

How often the word list is empty. `plainto_tsquery` joins the words with AND, and only 8 of 30 questions had a document with all of them.

</div>
</recall-q>
<recall-q id="r3">

When is `<#>` a safe replacement for `<=>`, and what happens if one row breaks the condition?

<div slot="answer">

When every vector has length 1. One vector of length 3 came first for 10 of 30 questions, and right answers fell from 23 to 17.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="pgvector-readme-1-0,pgvector-python-rrf,postgres-text-search-ranking,instacart-postgres-search,pgvector-1-filtering"></res-list>
