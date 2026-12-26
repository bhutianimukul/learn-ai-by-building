"""Supplied for the lesson "pgvector: vectors in Postgres" (9-rag/pgvector).

THIS IS NOT POSTGRES. There is no Postgres in the page. The SQL of the lesson is run by SQLite, a real database that comes
with Python, and this file stands in for the few things of Postgres and pgvector that the lesson uses:

    a <=> b, a <#> b        cosine distance and negative inner product, computed here in Python
    vector(384), tsvector   SQLite accepts the type names and does not check them, so a wrong dimension is no error here
    to_tsvector, plainto_tsquery, ts_rank_cd, @@
                            a small copy: lower case, Postgres's own list of 127 English stop words, and a final "s" is cut.
                            Postgres cuts word endings by better rules and computes another rank. Its scores differ.
    %(name)s                the placeholders of psycopg, a Python driver for Postgres

So results show what the SQL asks for. They show nothing about speed, about indexes or about the planner of Postgres.

    db = Shelf()
    db.load(DOCS, embed)                                    # the handbook, one row per document
    db.run("SELECT id FROM notes LIMIT 3")                  # a list of rows
    db.run("... embedding <=> %(q)s ...", q=embed(text))    # lists become '[0.1,0.2]', the text form of a vector

Standard library only.
"""
import hashlib
import json
import re
import sqlite3

STOP = set("""i me my myself we our ours ourselves you your yours yourself yourselves he him his himself she her hers herself it its
itself they them their theirs themselves what which who whom this that these those am is are was were be been being have has had
having do does did doing a an the and but if or because as until while of at by for with about against between into through during
before after above below to from up down in out on off over under again further then once here there when where why how all any both
each few more most other some such no nor not only own same so than too very s t can will just don should now""".split())

TABLE = """
CREATE TABLE notes (
    id        text PRIMARY KEY,
    team      text NOT NULL,
    content   text NOT NULL,
    embedding vector(384),
    words     tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
)"""


def _words(text):
    found = [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP]
    return [w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in found]


def _query(text):
    return " & ".join(f"'{w}'" for w in dict.fromkeys(_words(text)))


def _matches(words, query):
    """'a' & 'b' | 'c' : some part between the bars has all its words in the document. An empty query matches nothing."""
    have = set(words.split())
    return int(any(all(w in have for w in re.findall(r"'(\w+)'", part)) for part in query.split("|") if "'" in part))


def _rank(words, query):
    wanted = set(re.findall(r"'(\w+)'", query))
    return float(sum(w in wanted for w in words.split()))       # how often the wanted words appear. Ours, not Postgres's formula


def _cosine_distance(a, b):
    if a is None or b is None:
        return None
    a, b = json.loads(a), json.loads(b)
    dot = sum(x * y for x, y in zip(a, b))
    return 1 - dot / (sum(x * x for x in a) * sum(y * y for y in b)) ** 0.5


def _negative_inner_product(a, b):
    if a is None or b is None:
        return None
    return -sum(x * y for x, y in zip(json.loads(a), json.loads(b)))


def to_sqlite(sql):
    """Rewrites the few Postgres spellings of the lesson for SQLite."""
    sql = re.sub(r"%\((\w+)\)s", r":\1", sql)
    sql = re.sub(r"::(text|tsquery|vector)\b", "", sql)
    sql = re.sub(r"([:\w.]+)\s*<=>\s*([:\w.]+)", r"cosine_distance(\1, \2)", sql)
    sql = re.sub(r"([:\w.]+)\s*<#>\s*([:\w.]+)", r"negative_inner_product(\1, \2)", sql)
    return re.sub(r"([:\w.]+)\s*@@\s*([:\w.]+)", r"ts_match(\1, \2)", sql)


def as_vector(numbers):
    return "[" + ",".join(str(x) for x in numbers) + "]"


class Shelf:
    def __init__(self):
        self.con = sqlite3.connect(":memory:")
        for name, count, function in [("to_tsvector", 2, lambda language, text: " ".join(_words(text))),
                                      ("plainto_tsquery", 2, lambda language, text: _query(text)),
                                      ("md5", 1, lambda text: hashlib.md5(text.encode()).hexdigest()),
                                      ("ts_match", 2, _matches), ("ts_rank_cd", 2, _rank),
                                      ("cosine_distance", 2, _cosine_distance),
                                      ("negative_inner_product", 2, _negative_inner_product)]:
            self.con.create_function(name, count, function, deterministic=True)

    def run(self, sql, **values):
        if "____" in sql:
            raise ValueError("There is still a gap ____ in the SQL. Fill it, then run again.")
        values = {k: as_vector(v) if isinstance(v, (list, tuple)) else v for k, v in values.items()}
        return self.con.execute(to_sqlite(sql), values).fetchall()

    def load(self, docs, embed):
        self.run(TABLE)
        for doc in docs:
            text = f"{doc['title']}. {doc['text']}"
            self.run("INSERT INTO notes (id, team, content, embedding) VALUES (%(id)s, %(team)s, %(text)s, %(v)s)",
                     id=doc["id"], team=doc["team"], text=text, v=embed(text))
        return self


# ---------- the finished hybrid query of step 4 ----------

HYBRID = """
WITH question AS (
    SELECT plainto_tsquery('english', %(text)s) AS words
),
by_meaning AS (
    SELECT id, row_number() OVER (ORDER BY embedding <=> %(q)s) AS place
    FROM notes
    ORDER BY embedding <=> %(q)s
    LIMIT 20
),
by_words AS (
    SELECT n.id, row_number() OVER (ORDER BY ts_rank_cd(n.words, question.words) DESC, n.id) AS place
    FROM notes n, question
    WHERE n.words @@ question.words
    ORDER BY place
    LIMIT 20
)
SELECT id, sum(1.0 / (60 + place)) AS score
FROM (SELECT id, place FROM by_meaning UNION ALL SELECT id, place FROM by_words) AS both_lists
GROUP BY id
ORDER BY score DESC, id
LIMIT 5
"""

ANY_WORD = HYBRID.replace("plainto_tsquery('english', %(text)s) AS words",
                          "replace(plainto_tsquery('english', %(text)s)::text, '&', '|')::tsquery AS words")
