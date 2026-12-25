# Claims: Project: text to SQL (opened 2026-12-26)

## Outside claims
- Guard. https://www.sqlite.org/c3ref/set_authorizer.html : "An authorizer is used when preparing SQL statements from an untrusted source, to ensure that the SQL statements do not try to access data they are not allowed to see, or that they do not try to execute malicious statements that damage the database."
- Read-only file and step limit. https://docs.python.org/3/library/sqlite3.html : `mode=ro` example ends in "attempt to write a readonly database"; "Returning a non-zero value from the handler function will terminate the currently executing query".
- `PRAGMA query_only`. https://www.sqlite.org/pragma.html : "However, the database is not truly read-only."
- `EXPLAIN`. https://www.sqlite.org/lang_explain.html : the instructions "it would have used"; "Applications should not use EXPLAIN or EXPLAIN QUERY PLAN since their exact behavior is variable and only partially documented." The lesson uses only whether it raises, and says so.
- Double quotes. https://www.sqlite.org/quirks.html section 8: "This misfeature means that a misspelled double-quoted identifier will be interpreted as a string literal, rather than generating an error."
- PostgreSQL. https://www.postgresql.org/docs/current/sql-explain.html : "Keep in mind that the statement is actually executed when the `ANALYZE` option is used."
- BigQuery. https://docs.cloud.google.com/bigquery/docs/running-queries : "Dry runs don't use query slots, and you are not charged for performing a dry run."
- BIRD. https://bird-bench.github.io/ : 12,751 pairs, 95 databases, 33.4 GB; human 92.96; highest test entry 83.62, SiriusAI-SQL (Tencent), Dec 09 2026; cleaner dev split Nov 13 2025; Mini-Dev annotations corrected Oct 28 2026. ChatGPT 40.08: https://arxiv.org/abs/2305.03111
- Prices, $0.10 and $0.50 per million tokens: https://platform.claude.com/docs/en/about-claude/pricing and https://developers.openai.com/api/docs/models/gpt-6-luna
- sqlite3 in the page. https://pyodide.org/en/stable/project/changelog.html , 314.0.0: "`sqlite3` and `lzma` are now bundled into Pyodide by default." So the cells need no `packages=`.
- Swiggy and Honeycomb: from the existing cards, not opened again today.

## Ours
- Shop, questions, written SQL and scripted replies: `code/_lib/shop_sql.py`. Not a recording and not a model. All counts are asserted by `code/8-building/project-text-to-sql.py`.
- With `mode=ro` alone, `ATTACH` and `CREATE TABLE` in the attached file worked (SQLite 3.51.3 on a Mac, 3.39.0 in Pyodide 314.0.8). With the guard both were refused.

## Could not confirm
- How any real model does on these questions. The optional cell was never run with a key.
- Swiggy's first Hermes post: the site did not answer, so only the V3 card is used.

## Browser list
1. `<sql-desk>`: press "Ask the ten questions". Python starts, then 3 right, 6 wrong, 1 refused, 10 calls. `left` shows 45 of 60 orders.
2. Read-only on: 3, 4, 3, 10 calls. All three on: 6, 3, 1, 15 calls. Read-only off with the other two on: 6, 4, 0, 13 calls, and `left` is right with 45 orders.
3. The player says to press the button first, then follows the chosen question. Try `may`, `left`, `delhi`, `pay`.
4. sqlite3 loads in the page without a package. All six checked cells pass with their solutions (they did in Pyodide 314.0.8 under Node, not yet in a browser).
5. 390 px: queries scroll inside their own box; the player's narrow layout has no overlap. Keyboard: after the button is pressed the focus moves to the first question.
6. Cell m1-live says that there is no key.
