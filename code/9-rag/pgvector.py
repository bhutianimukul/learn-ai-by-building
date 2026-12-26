"""pgvector: the SQL of a search system in one database.

    python code/9-rag/pgvector.py

NOT RUN ON POSTGRES. The statements are written for Postgres with pgvector 1.0.0 and run here by SQLite, through a small
stand-in for pgvector's operators and Postgres's word search (code/_lib/pg_shelf.py). The rows are real. Nothing here shows
speed, the planner or an index. The embeddings are a recording (code/_lib/handbook_vectors.py). Standard library only.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from handbook import DOCS, QUESTIONS, TEXTS, scoreboard, show_board
from handbook_vectors import embed
from pg_shelf import ANY_WORD, HYBRID, Shelf

db = Shelf().load(DOCS, embed)

# Step 1: the nearest rows
NEAREST = """
SELECT id, 1 - (embedding <=> %(q)s) AS similarity
FROM notes
ORDER BY embedding <=> %(q)s
LIMIT 3
"""
print("Step 1")
rows = db.run(NEAREST, q=embed("What does error E41 mean?"))
for id, similarity in rows:
    print(f"  {similarity:.3f}  {id}")
assert [r[0] for r in rows] == ["error-e41", "error-e17", "deploy"] and round(rows[0][1], 3) == 0.586

# Step 2: only what this person may read
ALLOWED = """
SELECT id, team
FROM notes
WHERE team IN (SELECT team FROM members WHERE person = %(person)s)
ORDER BY embedding <=> %(q)s
LIMIT 3
"""
db.run("CREATE TABLE members (person text, team text)")
for person, team in [("mia", "support"), ("mia", "field"), ("omar", "support"), ("omar", "engineering")]:
    db.run("INSERT INTO members VALUES (%(p)s, %(t)s)", p=person, t=team)
q = embed("How do I rotate a partner API key?")
before = db.run(ALLOWED, q=q, person="omar")[0][0]
db.run("DELETE FROM members WHERE person = 'omar' AND team = 'engineering'")
after = db.run(ALLOWED, q=q, person="omar")[0][0]
print(f"Step 2\n  omar first sees {before}; after the DELETE, {after}")
assert (before, after) == ("api-keys", "change-locker")

# Step 3: the README's conditions as a check
OPCLASS = {"<=>": "vector_cosine_ops", "<#>": "vector_ip_ops", "<->": "vector_l2_ops"}
SHAPE = r"ORDER BY \w+ (<=>|<#>|<->) %\(\w+\)s( DESC)?( LIMIT \d+)?$"


def index_can_serve(query, opclass):
    found = re.search(SHAPE, query)
    if not found:
        return False
    operator, descending, limit = found.groups()
    return OPCLASS[operator] == opclass and descending is None and limit is not None


print("Step 3")
orders = ["embedding <=> %(q)s LIMIT 5", "embedding <-> %(q)s LIMIT 5", "embedding <=> %(q)s",
          "embedding <=> %(q)s DESC LIMIT 5", "1 - (embedding <=> %(q)s) DESC LIMIT 5"]
serves = [index_can_serve("SELECT id FROM notes ORDER BY " + order, "vector_cosine_ops") for order in orders]
for order, yes in zip(orders, serves):
    print(f"  {yes!s:5}  {order}")
assert serves == [True, False, False, False, False]

# Step 4: the hybrid statement
print("Step 4\n" + HYBRID)
rows = db.run(HYBRID, text="lockerctl rollback", q=embed("lockerctl rollback"))
print(" ", rows[:2])
assert rows[0][0] == "rollback" and abs(rows[0][1] - 2 / 61) < 1e-9


# Experiment 1: inner product and one long vector
def firsts(operator):
    sql = f"SELECT id FROM notes ORDER BY embedding {operator} %(q)s LIMIT 1"
    got = [(db.run(sql, q=embed(x["text"]))[0][0], x["answers"]) for x in QUESTIONS]
    return sum(id in answers for id, answers in got), sum(id == "support-hours" for id, _ in got)


print("Experiment 1 (right first of 30, support-hours first)")
start = {op: firsts(op) for op in ("<=>", "<#>")}
db.run("UPDATE notes SET embedding = %(v)s WHERE id = 'support-hours'", v=[3 * x for x in embed(TEXTS["support-hours"])])
end = {op: firsts(op) for op in ("<=>", "<#>")}
db.run("UPDATE notes SET embedding = %(v)s WHERE id = 'support-hours'", v=embed(TEXTS["support-hours"]))
print("  before", start, "\n  after ", end)
assert start == {"<=>": (23, 3), "<#>": (23, 3)} and end == {"<=>": (23, 3), "<#>": (17, 10)}

# Experiment 2: hybrid in name only
MEANING = "SELECT id FROM notes ORDER BY embedding <=> %(q)s LIMIT 5"
WORDS = "SELECT id FROM notes, (SELECT plainto_tsquery('english', %(text)s) AS w) AS question WHERE words @@ w"
filled = sum(bool(db.run(WORDS, text=x["text"])) for x in QUESTIONS)
print(f"Experiment 2\n  questions with a row from the word search: {filled} of 30")
boards = {}
for name, sql in [("meaning alone", MEANING), ("hybrid, all words", HYBRID), ("hybrid, any word", ANY_WORD)]:
    boards[name] = scoreboard(lambda text: [r[0] for r in db.run(sql, text=text, q=embed(text))])
    print(name)
    show_board(boards[name])
assert filled == 8 and boards["meaning alone"] == boards["hybrid, all words"]
assert [b["all"][:2] for b in boards.values()] == [(23, 27)] * 3
assert boards["hybrid, any word"]["version"][0] == 8 and boards["hybrid, any word"]["meaning"][0] == 5


# Go deeper: an HNSW index in pages, by our reading of hnsw.h and hnswbuild.c of 1.0.0, for m = 16, without the upper layers
def per_page(numbers, bytes_each=4):
    vector = -(-(72 + bytes_each * numbers + 8) // 8) * 8
    return 8160 // (vector + 200 + 8)


def index_gb(rows, numbers, bytes_each=4):
    return -(-rows // per_page(numbers, bytes_each)) * 8192 / 1e9


print("Index size (computed, not measured)")
for numbers, bytes_each in [(384, 4), (768, 4), (948, 4), (950, 4), (1024, 4), (1536, 4), (1536, 2)]:
    print(f"  {numbers:5} x {bytes_each} bytes: {per_page(numbers, bytes_each)} per page, {index_gb(1_000_000, numbers, bytes_each):.2f} GB for a million rows")
assert (per_page(948), per_page(950), round(index_gb(10**6, 1536), 2), round(index_gb(10**6, 1536, 2), 2)) == (2, 1, 8.19, 4.1)

# Go deeper: rows that need a new vector
db.run("CREATE TABLE pages (id text PRIMARY KEY, content text, embedded_md5 text)")
db.run("INSERT INTO pages VALUES ('a', 'same', md5('same')), ('b', 'new text', md5('old text')), ('c', 'never embedded', NULL)")
obvious = db.run("SELECT id FROM pages WHERE embedded_md5 <> md5(content) ORDER BY id")
right = db.run("SELECT id FROM pages WHERE embedded_md5 IS DISTINCT FROM md5(content) ORDER BY id")
print("To embed: with <>", obvious, " with IS DISTINCT FROM", right)
assert obvious == [("b",)] and right == [("b",), ("c",)]
print("All checks passed.")
