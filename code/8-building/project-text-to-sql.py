"""Project: text to SQL. The whole program, and every number the lesson prints.

    python3 code/8-building/project-text-to-sql.py            the evals and the experiments
    python3 code/8-building/project-text-to-sql.py most       one question, attempt by attempt

The SQL comes from the scripted stand-in in code/_lib/shop_sql.py. No model is called.
SQLite is real. The databases are temporary files, removed at the end. Standard library only.
"""
import os
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from shop_sql import (ALLOWED, BY_ID, DB, EXTRA, QUESTIONS, SCRATCH, answer, build_db, choose_tables, count_orders,
                      gold_rows, open_read_only, outcome, run_eval, run_unguarded, schema_text, show, stand_in, try_sql)

GAMES = "refunds r JOIN order_items i ON i.order_id = r.order_id JOIN products p ON p.id = i.product_id WHERE p.category = 'game'"
WITH_DELETE = """WITH old AS (SELECT id FROM orders WHERE status = 'cancelled')
                 DELETE FROM orders WHERE id IN (SELECT id FROM old)"""


def covered(k):
    return [q["id"] for q in QUESTIONS if q["needs"] and set(q["needs"]) <= set(choose_tables(q["text"], k))]


def repeats(con, join, key):
    rows, different = con.execute(f"SELECT count(*), count(DISTINCT {key}) FROM {join}").fetchone()
    return rows - different


def run_limited(con, sql, steps=1_000_000):
    con.set_progress_handler(lambda: 1, steps)
    try:
        return con.execute(sql).fetchall()
    except sqlite3.Error as error:
        if "interrupted" in str(error):
            return None
        raise
    finally:
        con.set_progress_handler(None, 0)


def refused(con, sql):
    try:
        con.execute(sql)
    except sqlite3.Error as error:
        return str(error)
    return None


def one(name):
    def told(messages):
        sql = stand_in(messages)
        if len(messages) > 1:
            print("  sent back:", messages[-1]["content"].split("- ", 1)[1])
        print("  query:    ", sql)
        return sql
    print(BY_ID[name]["text"])
    result = answer(BY_ID[name]["text"], open_read_only(DB), told)
    print("  result:   ", result["status"], result["rows"] or result["problem"])
    print("  written:  ", gold_rows(BY_ID[name]), "->", outcome(result, gold_rows(BY_ID[name])))


def main():
    print("Choosing tables")
    for k in (1, 2, 3, 4, 9):
        print(f"  {k} tables: {len(covered(k))} of 9 questions covered, {len(schema_text(choose_tables(BY_ID['refunds']['text'], k)))} characters")
    assert [len(covered(k)) for k in (1, 2, 3, 4, 9)] == [3, 7, 8, 9, 9]

    print("\nThe first query, run as it is, on a connection that can write")
    before = run_eval(run_unguarded)
    show(before)
    assert [len(before[k]) for k in ("right", "wrong", "refused")] == [3, 6, 1]
    run_unguarded(BY_ID["left"]["text"])
    assert count_orders(SCRATCH) == 45

    print("\nFour gates, up to 3 attempts")
    con = open_read_only(DB)
    after = run_eval(lambda question: answer(question, con, stand_in))
    show(after)
    assert after == {"right": ["pune", "stars", "units", "may", "left", "delhi"], "wrong": ["refunds", "sales", "most"], "refused": ["pay"], "calls": 15}
    for name, got, want in (("refunds", 6950, 4900), ("sales", 55140, 46310), ("most", "Lena", "Bilal")):
        assert answer(BY_ID[name]["text"], con, stand_in)["rows"] == [(got,)] and gold_rows(BY_ID[name]) == [(want,)]
        print(f"  {name}: answered {got}, should be {want}")

    print("\nA query that starts with WITH and deletes")
    build_db(SCRATCH)
    writable = sqlite3.connect(SCRATCH)
    writable.execute(WITH_DELETE)
    writable.commit()
    writable.close()
    print("  orders left behind a word filter:", count_orders(SCRATCH))
    assert count_orders(SCRATCH) == 45
    build_db(SCRATCH)
    print("  the read-only connection says:   ", refused(open_read_only(SCRATCH), WITH_DELETE))
    assert count_orders(SCRATCH) == 60

    print("\nOne lock is not enough")
    steps = [f"ATTACH DATABASE '{EXTRA}' AS extra", "CREATE TABLE extra.stolen AS SELECT name, salary FROM main.staff"]
    assert all(refused(open_read_only(DB), sql) for sql in steps) and not os.path.exists(EXTRA)
    one_lock = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    assert not any([refused(one_lock, sql) for sql in steps]) and os.path.exists(EXTRA)
    one_lock.close()
    print("  mode=ro alone wrote a second file; with the guard it was refused")

    print("\nFan-out")
    extra = repeats(con, GAMES, "r.id")
    print(f"  {extra} rows too many, {6950 - 4900} too much")
    assert extra == 5 and repeats(con, "refunds r JOIN orders o ON o.id = r.order_id", "r.id") == 0

    assert run_limited(con, "SELECT count(*) FROM web_sessions a, web_sessions b") is None
    assert try_sql(con, 'SELECT "order_date" FROM orders LIMIT 1') == ([("order_date",)], None)
    assert "staff" not in ALLOWED
    print("\nEvery number of the lesson holds.")


if __name__ == "__main__":
    one(sys.argv[1]) if len(sys.argv) > 1 else main()
