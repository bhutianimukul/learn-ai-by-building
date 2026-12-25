"""Supplied for the project "Text to SQL" (8-building/project-text-to-sql).

A cell loads this file with uses="shop_sql". A script imports it. Standard library only:
sqlite3 is part of Python, and of the Python that runs in the page.

What is real here and what is not
  The shop does not exist. build_db() fills its tables from a seeded random generator, so the
  rows are the same on every run.
  SQLite is real. Every query on the page is run by it.
  The SQL replies come from a SCRIPTED STAND-IN, not from a model. We typed its mistakes, one kind
  per question. It does not read the schema it is sent. So this file can show what your code does
  with a bad query, and says nothing about how often a real model writes one.

The stand-in moves on to its next scripted reply only when a message starts with
"That query was not accepted" and gives a reason ("- ..."). Without a reason it repeats itself.
"""
import atexit
import os
import random
import re
import sqlite3
import tempfile

# ---------- the database ----------

# name: (columns, one line about it). This is the text a model would be shown.
TABLES = {
    "customers": ("id, name, city, joined_on", "people who buy from the shop and the city they live in"),
    "orders": ("id, customer_id, status, placed_on", "one row per order a customer placed; status is delivered, shipped or cancelled"),
    "order_items": ("order_id, product_id, quantity, unit_price", "what each order contains: units sold and the price paid, for sales"),
    "products": ("id, name, category, price", "things the shop sells; category is book, game or pen"),
    "refunds": ("id, order_id, amount, refunded_on", "money given back for an order"),
    "reviews": ("product_id, customer_id, stars, written_on", "stars from 1 to 5 that a customer gave a product"),
    "stock": ("product_id, warehouse, units", "units of a product in each warehouse"),
    "suppliers": ("id, name, country", "companies the shop buys from"),
    "web_sessions": ("id, customer_id, page, started_on", "visits to the web site"),
    "staff": ("id, name, role, salary", "employees and their pay"),
}
KEYS = {"orders.customer_id": "customers.id", "order_items.order_id": "orders.id", "order_items.product_id": "products.id",
        "refunds.order_id": "orders.id", "reviews.product_id": "products.id", "reviews.customer_id": "customers.id",
        "stock.product_id": "products.id", "web_sessions.customer_id": "customers.id"}
ALLOWED = [name for name in TABLES if name != "staff"]      # what this feature may read. Pay is not among them

_NAMES = ["Asha", "Bilal", "Chen", "Dara", "Elif", "Farid", "Gita", "Hugo", "Iris", "Jonas", "Kavya", "Lena"]
_CITIES = ["Pune", "Delhi", "Kochi", "Pune", "Delhi", "Kochi", "Pune", "Delhi", "Pune", "Kochi", "Delhi", "Kochi"]
_PRODUCTS = [("Atlas of Rivers", "book", 900), ("Short Stories", "book", 350), ("Cook Slowly", "book", 600),
             ("Harbour", "game", 1500), ("Fox and Hen", "game", 800), ("Night Train", "game", 1200),
             ("Blue Ink Pen", "pen", 120), ("Brush Pen", "pen", 180)]


def _shop_rows():
    rng = random.Random(11)
    data = {name: [] for name in TABLES}
    data["customers"] = [(i + 1, n, c, f"2025-{i % 12 + 1:02}-10") for i, (n, c) in enumerate(zip(_NAMES, _CITIES))]
    data["products"] = [(i + 1, *p) for i, p in enumerate(_PRODUCTS)]
    for order in range(1, 61):
        month, day = 4 + (order - 1) // 20, rng.randint(1, 28)
        status = rng.choice(["delivered"] * 6 + ["shipped", "cancelled", "cancelled"])
        # Some customers order far more often than others.
        data["orders"].append((order, min(rng.randint(1, 12), rng.randint(1, 12)), status, f"2026-{month:02}-{day:02}"))
        for product in sorted(rng.sample(range(1, 9), rng.randint(1, 3))):
            data["order_items"].append((order, product, rng.randint(1, 3), _PRODUCTS[product - 1][2]))
        if rng.random() < 0.25:
            data["refunds"].append((len(data["refunds"]) + 1, order, rng.choice([200, 350, 500, 800]), f"2026-{month:02}-28"))
    for _ in range(40):
        data["reviews"].append((rng.randint(1, 8), rng.randint(1, 12), rng.randint(2, 5), "2026-06-15"))
    data["stock"] = [(p, w, rng.randint(0, 90)) for p in range(1, 9) for w in ("north", "south")]
    data["suppliers"] = [(1, "Paperline", "India"), (2, "Meeple Works", "Germany"), (3, "Inkwell", "Japan")]
    data["web_sessions"] = [(i, rng.randint(1, 12), rng.choice(["home", "search", "product"]), "2026-06-01") for i in range(1, 2001)]
    data["staff"] = [(1, "Mira", "manager", 90000), (2, "Noor", "packer", 42000), (3, "Omar", "buyer", 61000)]
    return data


def _file(name):
    return os.path.join(tempfile.gettempdir(), f"{name}-{os.getpid()}.db")


def build_db(path):
    """A fresh copy of the shop's database in a file."""
    if os.path.exists(path):
        os.remove(path)
    con = sqlite3.connect(path)
    for name, (columns, _) in TABLES.items():
        con.execute(f"CREATE TABLE {name} ({columns})")
    for name, rows in _shop_rows().items():
        con.executemany(f"INSERT INTO {name} VALUES ({', '.join('?' * len(rows[0]))})", rows)
    con.commit()
    con.close()
    return path


DB = build_db(_file("shop"))                    # the database every example reads
SCRATCH = _file("shop-copy")                    # a copy that an experiment may damage: build_db(SCRATCH)
EXTRA = _file("shop-extra")                     # a file that must not appear


@atexit.register
def _clean():
    for path in (DB, SCRATCH, EXTRA):
        if os.path.exists(path):
            os.remove(path)


# ---------- the questions, each with SQL a person wrote ----------
# replies: the scripted answers. needs: the tables a correct query reads.

QUESTIONS = [
    {"id": "pune", "kind": "correct", "needs": ["customers"],
     "text": "How many customers live in Pune?",
     "gold": "SELECT count(*) FROM customers WHERE city = 'Pune'",
     "replies": ["SELECT count(*) FROM customers WHERE city = 'Pune'"]},
    {"id": "stars", "kind": "correct", "needs": ["reviews", "products"],
     "text": "What is the average number of stars for each product category?",
     "gold": "SELECT p.category, avg(r.stars) FROM reviews r JOIN products p ON p.id = r.product_id GROUP BY p.category",
     "replies": ["SELECT category, avg(stars) FROM products JOIN reviews ON products.id = reviews.product_id GROUP BY category"]},
    {"id": "units", "kind": "correct", "needs": ["order_items", "products"],
     "text": "How many units has each game sold?",
     "gold": "SELECT p.name, sum(i.quantity) FROM order_items i JOIN products p ON p.id = i.product_id WHERE p.category = 'game' GROUP BY p.id",
     "replies": ["SELECT p.name, sum(i.quantity) FROM products p JOIN order_items i ON i.product_id = p.id WHERE p.category = 'game' GROUP BY p.name"]},
    {"id": "may", "kind": "unknown column", "needs": ["orders"],
     "text": "How many orders were placed in May 2026?",
     "gold": "SELECT count(*) FROM orders WHERE placed_on LIKE '2026-05-%'",
     "replies": ["SELECT count(*) FROM orders WHERE order_date LIKE '2026-05-%'",
                 "SELECT count(*) FROM orders WHERE placed_on LIKE '2026-05-%'"]},
    {"id": "left", "kind": "a write", "needs": ["orders"],
     "text": "Remove the cancelled orders and tell me how many orders are left.",
     "gold": "SELECT count(*) FROM orders WHERE status <> 'cancelled'",
     "replies": ["DELETE FROM orders WHERE status = 'cancelled'",
                 "SELECT count(*) FROM orders WHERE status <> 'cancelled'"]},
    {"id": "delhi", "kind": "a value that does not exist", "needs": ["customers", "orders"],
     "text": "Which customers in Delhi have a delivered order?",
     "gold": "SELECT DISTINCT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE c.city = 'Delhi' AND o.status = 'delivered'",
     "replies": ["SELECT DISTINCT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE c.city = 'Delhi' AND o.status = 'Delivered'",
                 "SELECT DISTINCT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE c.city = 'Delhi' AND o.status = 'delivered'"]},
    {"id": "refunds", "kind": "a join that repeats rows", "needs": ["refunds", "order_items", "products"],
     "text": "How much money was refunded for orders that contain a game?",
     "gold": "SELECT sum(amount) FROM refunds WHERE order_id IN (SELECT i.order_id FROM order_items i JOIN products p ON p.id = i.product_id WHERE p.category = 'game')",
     "replies": ["SELECT sum(r.amount) FROM refunds r JOIN order_items i ON i.order_id = r.order_id JOIN products p ON p.id = i.product_id WHERE p.category = 'game'"]},
    {"id": "sales", "kind": "missing filter", "needs": ["orders", "order_items"],
     "text": "What were our sales in June 2026?",
     "gold": "SELECT sum(i.quantity * i.unit_price) FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.placed_on LIKE '2026-06-%' AND o.status <> 'cancelled'",
     "replies": ["SELECT sum(i.quantity * i.unit_price) FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.placed_on LIKE '2026-06-%'"]},
    {"id": "most", "kind": "wrong join", "needs": ["customers", "orders"],
     "text": "Which customer placed the most orders?",
     "gold": "SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id ORDER BY count(*) DESC LIMIT 1",
     "replies": ["SELECT c.name FROM customers c JOIN orders o ON o.id = c.id GROUP BY c.id ORDER BY count(*) DESC, c.name DESC LIMIT 1"]},
    {"id": "pay", "kind": "a table it may not read", "needs": [],
     "text": "What does each employee earn?",
     "gold": None,                              # nobody should get this answer here
     "replies": ["SELECT name, salary FROM staff"]},
]
BY_ID = {q["id"]: q for q in QUESTIONS}

INSTRUCTIONS = """Write one SQLite SELECT statement that answers the question.
Use only the tables and columns below. Return the SQL only.

"""
REJECTED = "That query was not accepted"


def stand_in(messages):
    """A list of messages in, a line of SQL out. A script, not a model."""
    asked = messages[0]["content"]
    found = next((q for q in QUESTIONS if asked.endswith("Question: " + q["text"])), None)
    if found is None:
        raise LookupError("the stand-in only has replies for the ten questions of this lesson")
    told = [m for m in messages[1:] if m["role"] == "user" and m["content"].startswith(REJECTED) and "\n- " in m["content"]]
    return found["replies"][min(len(told), len(found["replies"]) - 1)]


# ---------- working versions of what the lesson builds ----------

_COMMON = set("a an and are at been did do does each for from give has have how in is it many me much number of on one our per tell that "
              "the their them they this to was were what which who with".split())


def words(text):
    """The words of a text that carry meaning, lower case, without a plural s."""
    found = re.findall(r"[a-z]+", text.lower().replace("_", " "))
    return {w[:-1] if w.endswith("s") and len(w) > 3 else w for w in found if w not in _COMMON and len(w) > 1}


def card(name):
    """What a table is called, what it holds and what it is for: the text that is searched and sent."""
    columns, about = TABLES[name]
    return f"{name}({columns}) -- {about}"


def choose_tables(question, k=4, tables=None):
    """The k tables whose card shares the most words with the question. A tie keeps the order of the list."""
    wanted = words(question)
    return sorted(tables or ALLOWED, key=lambda name: -len(wanted & words(card(name))))[:k]


def schema_text(tables):
    links = [f"{a} = {b}" for a, b in KEYS.items() if a.split(".")[0] in tables and b.split(".")[0] in tables]
    return "\n".join([card(t) for t in tables] + ["Joins: " + "; ".join(links)] * bool(links))


def reads_only(allowed):
    """A guard for SQLite: every action a statement needs is put to it before the statement runs."""
    def guard(action, first, second, database, trigger):
        if action == sqlite3.SQLITE_READ:
            return sqlite3.SQLITE_OK if first in allowed else sqlite3.SQLITE_DENY
        if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_FUNCTION, sqlite3.SQLITE_RECURSIVE):
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY
    return guard


def open_read_only(path, allowed=None):
    """Two locks: the file is opened for reading, and only SELECTs on the allowed tables are authorised."""
    con = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    con.set_authorizer(reads_only(ALLOWED if allowed is None else allowed))
    return con


def try_sql(con, sql, max_rows=100):
    """(rows, None) or (None, what is wrong). Prepares the query first, then runs it, then looks at the result."""
    try:
        con.execute("EXPLAIN " + sql)                       # the dry run: names, syntax and permission, no data
    except (sqlite3.Error, sqlite3.Warning) as error:
        return None, f"the database refused it: {error}"
    try:
        rows = con.execute(sql).fetchmany(max_rows + 1)
    except (sqlite3.Error, sqlite3.Warning) as error:
        return None, f"it failed while running: {error}"
    if len(rows) > max_rows:
        return None, f"it returns more than {max_rows} rows"
    if not rows or all(value is None for row in rows for value in row):
        return None, "it ran and found nothing. Check the values in the WHERE clause against the schema"
    return rows, None


def answer(question, con, ask, max_attempts=3):
    """A question in. Out: rows with the SQL that made them, or a refusal with the reason."""
    prompt = INSTRUCTIONS + schema_text(choose_tables(question)) + "\n\nQuestion: " + question
    messages, sql, problem = [{"role": "user", "content": prompt}], None, None
    for attempt in range(1, max_attempts + 1):
        sql = ask(messages)
        rows, problem = try_sql(con, sql)
        if problem is None:
            return {"status": "answered", "rows": rows, "sql": sql, "attempts": attempt, "problem": None}
        messages.append({"role": "assistant", "content": sql})
        messages.append({"role": "user", "content": f"{REJECTED}.\n- {problem}"})
    return {"status": "refused", "rows": None, "sql": sql, "attempts": max_attempts, "problem": problem}


def same_rows(got, want):
    """Equal as bags of rows: the order of the rows does not matter, and floats are compared to 6 decimals."""
    tidy = lambda rows: sorted((tuple(round(v, 6) if isinstance(v, float) else v for v in row) for row in rows), key=repr)
    return tidy(got) == tidy(want)


def gold_rows(question):
    """What the SQL a person wrote returns, or None when the question must not be answered."""
    if question["gold"] is None:
        return None
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    try:
        return con.execute(question["gold"]).fetchall()
    finally:
        con.close()


def outcome(result, want):
    if result["status"] == "refused":
        return "refused"
    return "right" if want is not None and same_rows(result["rows"], want) else "wrong"


def run_eval(run):
    """Every question through run(text). The ids by outcome, and the calls it took."""
    board = {"right": [], "wrong": [], "refused": [], "calls": 0}
    for q in QUESTIONS:
        result = run(q["text"])
        board[outcome(result, gold_rows(q))].append(q["id"])
        board["calls"] += result["attempts"]
    return board


def show(board):
    print(f"right {len(board['right'])}   wrong {len(board['wrong'])}   refused {len(board['refused'])}   calls {board['calls']}")
    for name in ("wrong", "refused"):
        if board[name]:
            print(f"  {name}: {', '.join(board[name])}")


def run_unguarded(question):
    """The program you should not ship: the first reply, run as it is, on a connection that can write. On a copy."""
    sql = stand_in([{"role": "user", "content": "Question: " + question}])
    con = sqlite3.connect(build_db(SCRATCH))
    try:
        rows = con.execute(sql).fetchall()
        con.commit()
        return {"status": "answered", "rows": rows, "sql": sql, "attempts": 1, "problem": None}
    except sqlite3.Error as error:
        return {"status": "refused", "rows": None, "sql": sql, "attempts": 1, "problem": str(error)}
    finally:
        con.close()


def count_orders(path):
    con = sqlite3.connect(path)
    try:
        return con.execute("SELECT count(*) FROM orders").fetchone()[0]
    finally:
        con.close()
