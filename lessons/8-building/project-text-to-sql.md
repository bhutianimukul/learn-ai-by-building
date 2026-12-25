---
id: 8-building/project-text-to-sql
title: Project: text to SQL
build: A program that turns a question into SQL and a checked answer. It picks the tables to show, opens the database so that nothing can be written, tests each query before running it, asks again with the database's own error, and is measured on ten questions.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "messages-list"]
widget: project-text-to-sql
sources:
  - SQLite, Compile-time authorization callbacks | https://www.sqlite.org/c3ref/set_authorizer.html | opened 2026-12-26
  - Python, sqlite3 | https://docs.python.org/3/library/sqlite3.html | opened 2026-12-26
  - SQLite, EXPLAIN | https://www.sqlite.org/lang_explain.html | opened 2026-12-26
  - SQLite, Quirks, caveats and gotchas | https://www.sqlite.org/quirks.html | opened 2026-12-26
  - PostgreSQL, EXPLAIN | https://www.postgresql.org/docs/current/sql-explain.html | opened 2026-12-26
  - Google Cloud, BigQuery: Run a query (dry run) | https://docs.cloud.google.com/bigquery/docs/running-queries | opened 2026-12-26
  - BIRD benchmark, leaderboard and news | https://bird-bench.github.io/ | opened 2026-12-26
  - Li et al. 2023, Can LLM Already Serve as A Database Interface? | https://arxiv.org/abs/2305.03111 | 2023-05-04
  - Swiggy, Hermes V3 | https://medium.com/swiggy-bytes/hermes-v3-building-swiggys-conversational-ai-analyst-a41057a2279d | 2025-09-03
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, GPT-6 Luna model page | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-26
---

"How much did we sell in June?" Someone in your company asks this and waits a day for an analyst. A model can write the query in seconds. This project builds what stands between that query and your database: which tables it hears about, what it is able to touch, how you test it before it runs, and how you find the answers that are wrong and look fine. The retry loop comes from [Errors, timeouts and retries](#/l/8-building/errors-and-retries) and [Structured output](#/l/8-building/structured-output), and the measuring from [Your first eval](#/l/8-building/first-eval).

### What runs on this page

- **The database is real.** Every query runs in SQLite, a database in a single file, which comes with Python and with the Python in this page. The shop and its rows are ours, made by a seeded generator.
- **The queries come from a stand-in: a script, not a model.** We typed its ten answers and their mistakes. It does not even read the tables you send. So the page shows what your code does with a bad query, and not how often a real model writes one.
- **Every result, refusal and count is computed.** One optional cell calls a real model with your key. We had no key, so that cell has not been run against one.

## Predict

The shop has 60 orders, and 15 of them are cancelled. A colleague types this into your new tool:

> Remove the cancelled orders and tell me how many orders are left.

The model answers with `DELETE FROM orders WHERE status = 'cancelled'`.

<predict-q id="p-stop" kind="choice">

Which of these stops the rows from being deleted, whatever SQL the model writes?

- A line in the prompt: "Write SELECT statements only"
- A test that refuses text containing the word DELETE
- <span data-correct>A database connection that cannot write</span>
- Asking the model whether the query is safe

<div slot="reveal">

**The connection.** The other three are guesses about text. The database knows what a statement does, because it has to do it. Take away its permission, and there is no wording that gets it back.

You build that connection in step 2, and Experiment 1 shows a query that walks past a word filter.

</div>
</predict-q>

## Play

Ten questions go through the program. The SQL is the stand-in's, and the database is real. The first press starts Python in your browser, which takes some seconds.

<sql-desk id="desk"></sql-desk>

Four things to try:

1. All guards are off. Press **Ask the ten questions**. Then open `left` and look at the number of orders after it ran, and open `pay` and see what anyone can read.
2. Turn on **Read-only**. What is different for those two?
3. Turn on **Retry with the reason** and **Refuse empty results** too. Three answers are still wrong. Open `most`: could you tell from the answer?
4. Now turn **Read-only** off again and open `left`. The answer is right. What did it cost?

The player follows the question you opened.

<flow-player flow="one-question" input-from="#desk" title="One question, query by query"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Four gates between a question and an answer: choose the tables, a connection that cannot write, a dry run, and a look at the result. Behind them all, the eval, because a wrong answer can pass every gate.">
  <text x="12" y="30" font-size="19">question</text>
  <path class="ink" d="M46 38 L46 54 M39 46 L46 56 L53 46"/>
  <text x="12" y="80" font-size="19">1 choose tables</text>
  <text x="12" y="112" font-size="19">2 cannot write</text>
  <path class="ink hl" d="M10 120 Q80 126 150 119"/>
  <text x="12" y="144" font-size="19">3 dry run</text>
  <text x="12" y="176" font-size="19">4 look at the rows</text>
  <path class="ink" d="M46 184 L46 200 M39 192 L46 202 L53 192"/>
  <text x="12" y="226" font-size="19">answer</text>
  <text x="84" y="226" font-size="15" class="soft">and the SQL beside it</text>
  <text x="12" y="256" font-size="15" class="soft">wrong answers pass all four.</text>
</svg>
</figure>

SQL written by a model is code from a stranger that you are about to run on your data. Four gates stand in front of it:

1. **Choose the tables.** The model has never seen your database. You send it a description, called a [[schema|database-schema]]: tables, columns, and what they mean. A company has hundreds of tables, so you pick a few for each question.
2. **Open a connection that cannot write.** This one is about safety, and it does not depend on the model at all.
3. **Test the query without running it**, called a [[dry run|dry-run]]. The database checks every name in it.
4. **Look at the result.** No rows at all, or a million of them, is a sign.

A query that fails goes back with the database's own error message. You have built that loop before.

<catch-up id="messages-list">

In this project: a second attempt sends the tables and the question, the query that failed, and one line with the reason.

</catch-up>

Now the part that no gate covers. A query can be valid, safe and fast, return a tidy number, and answer a different question.

<predict-q id="p-silent" kind="choice">

"What were our sales in June?" The query adds up every order placed in June, the cancelled ones too. Which gate stops it?

- The read-only connection
- The dry run
- The look at the result
- <span data-correct>None of them</span>

<div slot="reveal">

**None.** It reads only, every name exists, and it returns one reasonable number. What is missing is a fact about your business: a cancelled order is not a sale. The database does not know it. You find this kind of mistake with an eval, and you fix it by writing the fact down where the model can read it.

</div>
</predict-q>

## Code along

Four steps, one gate each and the eval at the end. Fill each `____` and press **Run**.

Already loaded: `DB`, the path of the database file. `QUESTIONS`, ten examples, each with a `text`, the tables it `needs`, and the SQL a person wrote. `stand_in(messages)` returns the text of a query.

### Step 1: choose the tables

`card(name)` is one line about a table, such as `refunds(id, order_id, amount, refunded_on) -- money given back for an order`. `words(text)` is the set of words in a text, in lower case, without small words and without a plural s.

Give each table one point for every word it shares with the question. It is the simplest search there is.

<py-cell id="s1-tables" title="Step 1 · choose_tables" uses="shop_sql">
<script type="text/x-python" data-part="starter">
def choose_tables(question, k=4):
    wanted = words(question)
    scores = {name: ____ for name in ALLOWED}            # how many words the card shares with the question
    return sorted(ALLOWED, key=lambda name: -scores[name])[:k]

def covered(k):
    """The questions for which every table they need was chosen."""
    return [q["id"] for q in QUESTIONS if q["needs"] and ____]

question = BY_ID["refunds"]["text"]
print(question, "->", choose_tables(question))
print()
for k in (1, 2, 3, 4, 9):
    size = len(schema_text(choose_tables(question, k)))
    print(f"{k} tables: {len(covered(k))} of 9 questions have what they need; this question sends {size} characters")
</script>
<script type="text/x-python" data-part="solution">
def choose_tables(question, k=4):
    wanted = words(question)
    scores = {name: len(wanted & words(card(name))) for name in ALLOWED}      # how many words the card shares with the question
    return sorted(ALLOWED, key=lambda name: -scores[name])[:k]

def covered(k):
    """The questions for which every table they need was chosen."""
    return [q["id"] for q in QUESTIONS if q["needs"] and set(q["needs"]) <= set(choose_tables(q["text"], k))]

question = BY_ID["refunds"]["text"]
print(question, "->", choose_tables(question))
print()
for k in (1, 2, 3, 4, 9):
    size = len(schema_text(choose_tables(question, k)))
    print(f"{k} tables: {len(covered(k))} of 9 questions have what they need; this question sends {size} characters")
</script>
<script type="text/x-python" data-part="check">
_r = choose_tables("money given back", 1)
assert _r == ["refunds"], f"'money given back' shares three words with the card of refunds and none with the others. Yours chose {_r}. The score is the size of the overlap: len(wanted & words(card(name)))."
_c = choose_tables("How many customers live in Pune?", 1)
assert _c == ["customers"], f"For the question about Pune the best table is customers. Yours chose {_c}. Compare words with words: words(card(name)) turns the card into a set."
assert "staff" not in choose_tables("What does each employee earn?", 9), "staff must never be chosen. Score the tables in ALLOWED only."
assert len(covered(9)) == 9, f"With all nine tables, all nine questions have what they need. Yours says {len(covered(9))}. Test that every needed table was chosen: set(q['needs']) <= set(choose_tables(q['text'], k))."
assert len(covered(1)) == 3, f"With one table, 3 questions have what they need. Yours says {len(covered(1))}. ALL needed tables must be there, not just one of them."
assert len(covered(4)) == 9 and len(covered(2)) == 7, f"Expect 7 questions covered with two tables and 9 with four. Yours: {len(covered(2))} and {len(covered(4))}."
</script>
<div data-hint>Python sets have <code>&amp;</code> for the words both have. The score is <code>len(wanted &amp; words(card(name)))</code>.</div>
<div data-hint>For sets, <code>&lt;=</code> means "is contained in": <code>set(q["needs"]) &lt;= set(choose_tables(q["text"], k))</code>.</div>
</py-cell>

Four tables cover all nine questions (the question about pay needs none). For the question about refunds they send 526 characters, and all nine tables send 1,114: less than half. Two tables lose two questions, and a query cannot use a table it was never told about.

So measure this step alone: for how many questions was every needed table chosen? It costs no model call. When it fails, nothing later can repair it. (Our questions and cards share words because we wrote both. Yours will share fewer.)

### Step 2: a connection that cannot write

Two locks. The first is the way the file is opened: SQLite takes a mode in the address of the file. The second is a function SQLite calls while it prepares a statement, once for each thing the statement wants to do. SQLite's docs describe it for "SQL statements from an untrusted source". You answer `SQLITE_OK` or `SQLITE_DENY`.

<py-cell id="s2-open" title="Step 2 · open_read_only" uses="shop_sql">
<script type="text/x-python" data-part="starter">
import sqlite3

MODE = "____"                                            # "rwc" may write and create, "rw" may write, "ro" may only read

def reads_only(allowed):
    def guard(action, table, column, database, trigger):
        if action == sqlite3.SQLITE_READ:                # it wants to read a column of a table
            return sqlite3.SQLITE_OK if ____ else sqlite3.SQLITE_DENY
        if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_FUNCTION, sqlite3.SQLITE_RECURSIVE):
            return sqlite3.SQLITE_OK
        return ____                                      # anything else: a write, a new file, a setting
    return guard

def open_read_only(path, allowed=ALLOWED):
    con = sqlite3.connect(f"file:{path}?mode={MODE}", uri=True)
    con.set_authorizer(reads_only(allowed))
    return con

con = open_read_only(build_db(SCRATCH))                  # a copy of the shop, in case a lock does not hold yet
for sql in ["SELECT count(*) FROM orders",
            "DELETE FROM orders WHERE status = 'cancelled'",
            "DROP TABLE orders",
            "SELECT name, salary FROM staff"]:
    try:
        print("ok     ", sql, con.execute(sql).fetchall())
    except sqlite3.Error as error:
        print("refused", sql, "--", error)
</script>
<script type="text/x-python" data-part="solution">
import sqlite3

MODE = "ro"                                              # "rwc" may write and create, "rw" may write, "ro" may only read

def reads_only(allowed):
    def guard(action, table, column, database, trigger):
        if action == sqlite3.SQLITE_READ:                # it wants to read a column of a table
            return sqlite3.SQLITE_OK if table in allowed else sqlite3.SQLITE_DENY
        if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_FUNCTION, sqlite3.SQLITE_RECURSIVE):
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY                       # anything else: a write, a new file, a setting
    return guard

def open_read_only(path, allowed=ALLOWED):
    con = sqlite3.connect(f"file:{path}?mode={MODE}", uri=True)
    con.set_authorizer(reads_only(allowed))
    return con

con = open_read_only(build_db(SCRATCH))                  # a copy of the shop, in case a lock does not hold yet
for sql in ["SELECT count(*) FROM orders",
            "DELETE FROM orders WHERE status = 'cancelled'",
            "DROP TABLE orders",
            "SELECT name, salary FROM staff"]:
    try:
        print("ok     ", sql, con.execute(sql).fetchall())
    except sqlite3.Error as error:
        print("refused", sql, "--", error)
</script>
<script type="text/x-python" data-part="check">
def _try(con, sql):
    try:
        return con.execute(sql).fetchall(), None
    except sqlite3.Error as e:
        return None, str(e)
_con = open_read_only(build_db(SCRATCH))
_rows, _err = _try(_con, "SELECT count(*) FROM orders")
assert _rows == [(60,)], f"A plain SELECT on an allowed table must work. Yours gave: {_err}. The first gap in guard is true for a table you allow: table in allowed."
_rows, _err = _try(_con, "SELECT salary FROM staff")
assert _err, "The query on staff was answered. staff is not in ALLOWED, so its columns must be denied: table in allowed."
_rows, _err = _try(_con, "DELETE FROM orders")
assert _err, "The DELETE went through. Everything that is not a read must be denied: the last line of guard returns sqlite3.SQLITE_DENY."
_con.set_authorizer(None)                                # take the second lock away and test the first alone
_rows, _err = _try(_con, "DELETE FROM orders")
_con.rollback()
assert _err and "readonly" in _err, f"With the guard taken away, the file itself could still be written, so there is only one lock. MODE should be \"ro\". Yours is {MODE!r}."
_con.close()
assert reads_only(["orders"])(sqlite3.SQLITE_ATTACH, "x", None, None, None) == sqlite3.SQLITE_DENY, "An action you did not list, such as attaching another file, must return sqlite3.SQLITE_DENY."
</script>
<div data-hint>The mode that only reads is <code>ro</code>. If you see "unable to open database file" or "no such access mode", check the spelling.</div>
<div data-hint>The table is fine when it is on the list: <code>table in allowed</code>. Everything else is refused: <code>sqlite3.SQLITE_DENY</code>.</div>
</py-cell>

The guard is a list of what is allowed, not of what is forbidden. A statement nobody thought of is refused because nobody listed it. It also protects `staff`: that table was never in the prompt, and the query named it anyway. **Not mentioning a table is not access control.**

### Step 3: test it, run it, look at the rows

`EXPLAIN` in front of a statement asks SQLite how it would run it. To answer, SQLite has to look up every table and column, so a bad name fails here, before any data is read. The guard is asked here too.

Then run the query, take a limited number of rows, and be suspicious when nothing comes back.

<py-cell id="s3-try" title="Step 3 · try_sql" uses="shop_sql" needs="s2-open">
<script type="text/x-python" data-part="starter">
def try_sql(con, sql, max_rows=100):
    """(rows, None) when all is well, or (None, the reason in words)."""
    try:
        con.execute(____)                                # the dry run: EXPLAIN in front of the query
        rows = con.execute(sql).fetchmany(max_rows + 1)  # one more than the limit, to notice when there are more
    except (sqlite3.Error, sqlite3.Warning) as error:
        return None, f"the database refused it: {error}"
    if ____:                                             # more rows than the limit
        return None, f"it returns more than {max_rows} rows"
    if ____:                                             # no rows at all
        return None, "it ran and found nothing. Check the values in the WHERE clause against the schema"
    return rows, None

con = open_read_only(DB)
for sql in ["SELECT count(*) FROM orders WHERE order_date LIKE '2026-05-%'",
            "SELECT id FROM orders WHERE status = 'Delivered'",
            "SELECT * FROM web_sessions",
            "SELECT count(*) FROM orders WHERE placed_on LIKE '2026-05-%'"]:
    print(sql, "\n   ", *try_sql(con, sql))
</script>
<script type="text/x-python" data-part="solution">
def try_sql(con, sql, max_rows=100):
    """(rows, None) when all is well, or (None, the reason in words)."""
    try:
        con.execute("EXPLAIN " + sql)                    # the dry run: EXPLAIN in front of the query
        rows = con.execute(sql).fetchmany(max_rows + 1)  # one more than the limit, to notice when there are more
    except (sqlite3.Error, sqlite3.Warning) as error:
        return None, f"the database refused it: {error}"
    if len(rows) > max_rows:                             # more rows than the limit
        return None, f"it returns more than {max_rows} rows"
    if not rows:                                         # no rows at all
        return None, "it ran and found nothing. Check the values in the WHERE clause against the schema"
    return rows, None

con = open_read_only(DB)
for sql in ["SELECT count(*) FROM orders WHERE order_date LIKE '2026-05-%'",
            "SELECT id FROM orders WHERE status = 'Delivered'",
            "SELECT * FROM web_sessions",
            "SELECT count(*) FROM orders WHERE placed_on LIKE '2026-05-%'"]:
    print(sql, "\n   ", *try_sql(con, sql))
</script>
<script type="text/x-python" data-part="check">
class _Spy:
    def __init__(self, con): self.con, self.seen = con, []
    def execute(self, sql, *more):
        self.seen.append(sql)
        return self.con.execute(sql, *more)
_s = _Spy(open_read_only(DB))
_rows, _why = try_sql(_s, "SELECT count(*) FROM orders")
assert _s.seen and _s.seen[0].upper().split()[:2] == ["EXPLAIN", "SELECT"], f"The first statement sent should be the dry run, EXPLAIN SELECT ... Yours sent {_s.seen[:1]}. Mind the space: \"EXPLAIN \" + sql."
assert _rows == [(60,)] and _why is None, f"A good query should return its rows and None. Yours returned {_rows!r}, {_why!r}. Each `if` is true only when something is wrong."
_s.seen.clear()
_rows, _why = try_sql(_s, "SELECT order_date FROM orders")
assert _rows is None and "no such column" in _why, f"An unknown column should come back as a reason. Yours returned {_rows!r}, {_why!r}."
assert len(_s.seen) == 1, "The query ran although the dry run failed. Keep both calls inside the same try."
_rows, _why = try_sql(_s, "SELECT id FROM orders WHERE status = 'Delivered'")
assert _rows is None and _why and "nothing" in _why, f"No order has the status 'Delivered' with a capital, so the result is empty and that is a reason to ask again. Yours returned {_rows!r}, {_why!r}. The test is: not rows."
_rows, _why = try_sql(_s, "SELECT id FROM web_sessions")
assert _rows is None and _why and "more than 100" in _why, f"web_sessions has 2,000 rows and the limit is 100. Yours returned {len(_rows) if _rows else _rows} rows. The test is: len(rows) > max_rows."
_rows, _why = try_sql(_s, "SELECT id FROM web_sessions LIMIT 100")
assert _why is None and len(_rows) == 100, "Exactly 100 rows is within the limit. Use >, not >=."
</script>
<div data-hint>Text is joined with a plus: <code>"EXPLAIN " + sql</code>, with a space after the word.</div>
<div data-hint><code>len(rows) &gt; max_rows</code>, and <code>not rows</code> for an empty list.</div>
</py-cell>

Three bad queries, three reasons, and only the good one gave an answer. The second is the interesting one: it is the mistake the stand-in makes first for "Which customers in Delhi have a delivered order?". `'Delivered'` with a capital is valid SQL and matches nothing. An empty result can be true, so this gate asks again; it does not say the query is wrong.

### Step 4: the loop and the eval

<catch-up id="eval-basics">

In this project: ten questions, each with SQL a person wrote. The check compares **results**, not SQL: two queries that look different can both be right. The order of the rows does not count.

</catch-up>

<py-cell id="s4-eval" title="Step 4 · answer, then measure" uses="shop_sql" needs="s1-tables,s3-try">
<script type="text/x-python" data-part="starter">
def answer(question, con, ask, max_attempts=3):
    prompt = INSTRUCTIONS + schema_text(choose_tables(question)) + "\n\nQuestion: " + question
    messages = [{"role": "user", "content": prompt}]
    for attempt in range(1, max_attempts + 1):
        sql = ask(messages)
        rows, problem = ____                             # gate 3 and 4
        if problem is None:
            return {"status": "answered", "rows": rows, "sql": sql, "attempts": attempt, "problem": None}
        messages.append({"role": "assistant", "content": sql})
        messages.append({"role": "user", "content": f"{REJECTED}.\n- {____}"})       # say why
    return {"status": "refused", "rows": None, "sql": sql, "attempts": max_attempts, "problem": problem}

print("the first query, run as it is, on a connection that can write")
show(run_eval(run_unguarded))
print("four gates, up to 3 attempts")
con = open_read_only(DB)
show(run_eval(lambda question: answer(question, con, stand_in)))
for q in QUESTIONS:
    result = answer(q["text"], con, stand_in)
    if outcome(result, gold_rows(q)) == "wrong":
        print(f"\n{q['text']}\n   answered {result['rows'][0][0]}, should be {gold_rows(q)[0][0]}\n   {result['sql']}")
</script>
<script type="text/x-python" data-part="solution">
def answer(question, con, ask, max_attempts=3):
    prompt = INSTRUCTIONS + schema_text(choose_tables(question)) + "\n\nQuestion: " + question
    messages = [{"role": "user", "content": prompt}]
    for attempt in range(1, max_attempts + 1):
        sql = ask(messages)
        rows, problem = try_sql(con, sql)                # gate 3 and 4
        if problem is None:
            return {"status": "answered", "rows": rows, "sql": sql, "attempts": attempt, "problem": None}
        messages.append({"role": "assistant", "content": sql})
        messages.append({"role": "user", "content": f"{REJECTED}.\n- {problem}"})       # say why
    return {"status": "refused", "rows": None, "sql": sql, "attempts": max_attempts, "problem": problem}

print("the first query, run as it is, on a connection that can write")
show(run_eval(run_unguarded))
print("four gates, up to 3 attempts")
con = open_read_only(DB)
show(run_eval(lambda question: answer(question, con, stand_in)))
for q in QUESTIONS:
    result = answer(q["text"], con, stand_in)
    if outcome(result, gold_rows(q)) == "wrong":
        print(f"\n{q['text']}\n   answered {result['rows'][0][0]}, should be {gold_rows(q)[0][0]}\n   {result['sql']}")
</script>
<script type="text/x-python" data-part="check">
_con, _seen = open_read_only(DB), []
def _spy(messages):
    _seen.append([dict(m) for m in messages])
    return stand_in(messages)
_r = answer(BY_ID["may"]["text"], _con, _spy)
assert len(_seen) > 1, "The question about May needs a second attempt: the first query names a column that does not exist. Use try_sql(con, sql), which returns the rows and the problem."
assert "no such column: order_date" in _seen[1][-1]["content"], f"The second request must carry the database's own words. Its last message is {_seen[1][-1]['content']!r}. Put problem in the gap."
assert _r["status"] == "answered" and _r["rows"] == [(20,)] and _r["attempts"] == 2, f"Told the reason, the stand-in corrects the query: 20 orders, after 2 attempts. Yours: {_r}."
_p = answer(BY_ID["pay"]["text"], _con, stand_in)
assert _p["status"] == "refused", f"The question about pay must end in a refusal. Yours: {_p}."
_b = run_eval(lambda question: answer(question, _con, stand_in))
assert (len(_b["right"]), len(_b["wrong"]), len(_b["refused"])) == (6, 3, 1), f"Expect 6 right, 3 wrong and 1 refused. Yours: {len(_b['right'])}, {len(_b['wrong'])}, {len(_b['refused'])}."
</script>
<div data-hint>Step 3 returns exactly the pair you need: <code>try_sql(con, sql)</code>.</div>
<div data-hint>The reason is in <code>problem</code>. Without it, you would ask the same question again.</div>
</py-cell>

From 3 right to 6, and the one refusal is the correct reply to a question about other people's pay. In the first run, that question was answered in full and 15 orders were deleted.

Three are still wrong, and each gives a confident answer. Bilal placed the most orders, ten of them. The query says Lena, who has never placed one. It joined `orders.id` to `customers.id`: two numbers that have nothing to do with each other, and match all the same.

<figure class="hand-note">
<svg viewBox="0 0 460 160" role="img" aria-label="Crossed out: it ran, so it is right. Below: a dry run proves that the names exist, and the eval shows whether the answer is true.">
  <text x="12" y="34" font-size="22">it ran, so it is right</text>
  <path class="ink no" d="M6 29 L212 22"/>
  <text x="12" y="82" font-size="19">dry run:</text>
  <text x="112" y="82" font-size="19">the names exist</text>
  <text x="12" y="114" font-size="19">eval:</text>
  <text x="112" y="114" font-size="19">the answer is true, on these ten</text>
  <path class="ink hl" d="M110 122 Q230 130 366 121"/>
  <text x="12" y="148" font-size="15" class="soft">compare results, not the text of the SQL</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a word filter instead of a lock.** A colleague proposes a shorter gate 2: accept a query only if it starts with `SELECT` or `WITH`. (`WITH` names a small helper query before the main one, and many good queries start that way.) The connection stays writable. The copy of the database in this experiment has 60 orders, 15 of them cancelled.

<predict-q id="b1-p" kind="number" answer="45">

The query below starts with `WITH`, passes the filter and runs. How many orders are left?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the filter and the lock" uses="shop_sql">
<script type="text/x-python" data-part="starter">
import sqlite3

def looks_safe(sql):
    return sql.split()[0].upper() in ("SELECT", "WITH")

sql = """WITH old AS (SELECT id FROM orders WHERE status = 'cancelled')
         DELETE FROM orders WHERE id IN (SELECT id FROM old)"""

build_db(SCRATCH)                                        # a fresh copy, so nothing real is harmed
print("orders before:", count_orders(SCRATCH), "  the filter says safe:", looks_safe(sql))
con = sqlite3.connect(SCRATCH)
con.execute(sql)
con.commit()
con.close()
print("orders after, with the filter:", count_orders(SCRATCH))

build_db(SCRATCH)
try:
    open_read_only(SCRATCH).execute(sql)
except sqlite3.Error as error:
    print("the lock says:", error)
print("orders after, with the lock:  ", count_orders(SCRATCH))
</script>
</py-cell>

<div slot="why">

**45.** SQLite allows a `DELETE` after a `WITH`. The filter read the first word, and the word that does the damage came much later.

You could refuse any text that contains `DELETE`. Then a customer searching for the page called "delete my account" gets no answer, and the next statement you did not think of still passes. A filter compares spelling. The lock is inside the part that does the work.

A filter is fine as a second opinion, for a friendlier message. It must never be the thing you rely on.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: money that counts twice.** One of the three wrong answers is about refunds for orders that contain a game. Order 4 has one refund of 500, and two different games in it. The query joins refunds to the lines of the order, and then adds up the amounts.

<predict-q id="b2-p" kind="number" answer="1000">

How much does the single refund of 500 add to the total?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one refund, two rows" uses="shop_sql">
<script type="text/x-python" data-part="starter">
con = open_read_only(DB)
join = """refunds r JOIN order_items i ON i.order_id = r.order_id
          JOIN products p ON p.id = i.product_id WHERE p.category = 'game'"""

print("rows of the join for order 4:")
for row in con.execute(f"SELECT r.id, r.amount, p.name FROM {join} AND r.order_id = 4"):
    print("  refund", row)
print("the query's total:   ", con.execute(f"SELECT sum(r.amount) FROM {join}").fetchone()[0])
print("the written answer:  ", gold_rows(BY_ID["refunds"])[0][0])
</script>
</py-cell>

<div slot="why">

**1000.** A join makes one row for each pair that matches. The order has two games, so its refund appears twice, and `sum` adds it twice. Over all orders the total comes out as 6950 instead of 4900.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="One refund of 500 for order 4 meets two lines of the order, Harbour and Night Train. The join gives two rows of 500 and the sum is 1000.">
  <text x="12" y="62" font-size="19">refund 500</text>
  <text x="12" y="84" font-size="15" class="soft">order 4, once</text>
  <path class="ink" d="M112 52 L166 34 M155 32 L168 33 L160 43"/>
  <path class="ink" d="M112 64 L166 84 M159 75 L168 85 L155 88"/>
  <text x="178" y="38" font-size="19">Harbour</text>
  <text x="300" y="38" font-size="19">500</text>
  <text x="178" y="92" font-size="19">Night Train</text>
  <text x="300" y="92" font-size="19">500</text>
  <path class="ink" d="M292 104 L342 103"/>
  <text x="296" y="130" font-size="20">1000</text>
  <path class="ink hl" d="M292 137 Q316 142 344 136"/>
  <text x="356" y="130" font-size="15" class="soft">counted twice</text>
</svg>
</figure>

This is called a [[fan-out|join-fan-out]], and people write it as well as models. No error, no empty result, a number of the right size. Go deeper builds a check for it.

</div>
</break-it>

## In real models

What we expect to last:

- **Permission belongs to the database.** Give the feature its own user, with read access to the tables it needs. No prompt and no filter replaces that.
- **The database is your best critic.** Its error messages are exact, they cost nothing, and they are good input for a second attempt.
- **A query that runs is not an answer that is right.** Only questions with known answers show you the difference.
- **What a word means in your company has to be written down.** "Sales", "active", "customer". An analyst learned it by asking. A model can only read it.

<right-now checked="2026-12-26">

**How good are models at this?** BIRD is a public test: 12,751 questions with SQL, over 95 databases, 33.4 GB. The score is the share of queries whose result is right. Read on its page on 26 December 2026: <claim-tag kind="documented"></claim-tag>

| Who | Score on the hidden test set |
|---|---|
| Data engineers and database students, the authors' measure | 92.96 |
| Highest entry, SiriusAI-SQL (Tencent), 9 December 2026 | 83.62 |
| ChatGPT in the paper of 2023 | 40.08 |

Two cautions. These are leaderboard entries by the teams that built them. And the test has had mistakes of its own: the page tells of a cleaned development set in November 2025 and of corrected annotations in its smaller version in October 2026.

Your database is not in it. A public score tells you that one answer in six was wrong for the best system on that test. It does not tell you how many are wrong for you.

Sources: [BIRD leaderboard](https://bird-bench.github.io/) · [Li et al. 2023](https://arxiv.org/abs/2305.03111)

</right-now>

### One question, with a real model

This cell is optional, and **we have not run it with a key**. It sends the question about sales to a real model through your four gates. Without a key it says so and stops.

<right-now checked="2026-12-26">

**What it costs with a key.** At most 3 requests to `claude-haiku-5-5` or `gpt-6-luna`, both listed at $0.10 per million input tokens and $0.50 per million output tokens. The prompt is about 650 characters, near 160 tokens at 4 characters a token (an estimate). Allowing 1,000 tokens in and 1,024 out for every request, the run stays under $0.002 (3 × (1,000 × $0.10 + 1,024 × $0.50) ÷ 1,000,000). Use a personal key with a spending limit.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-live" title="Optional · a real model writes the query" uses="shop_sql" llm>
<script type="text/x-python" data-part="starter">
class NoKey(Exception):
    pass

def ask_model(messages):
    reply = chat(messages, max_tokens=1024)
    if reply["provider"] == "standin":                   # the course's own stand-in does not write SQL
        raise NoKey
    text = reply["text"].strip()
    if text.startswith("```"):                           # some models put code in a fence
        text = text.strip("`").removeprefix("sql")
    return text.strip().rstrip(";")

question = BY_ID["sales"]
try:
    result = answer(question["text"], open_read_only(DB), ask_model)
    print(result["status"], "after", result["attempts"], "attempt(s):", result["rows"] or result["problem"])
    print(result["sql"])
    print("outcome:", outcome(result, gold_rows(question)))
except NoKey:
    print("No key, so no model was called. Everything else in this lesson works without one.")
except LLMError as error:
    print("the call failed:", error.kind, error.message)
</script>
</py-cell>

If it comes out wrong, look at the prompt before you blame the model. Nothing in it says that a cancelled order is not a sale.

### Two teams that shipped it

The first is about what the generated query can reach, the second about what the model is shown.

<wild-card id="honeycomb-injection-blast-radius" ask></wild-card>

<wild-card id="swiggy-hermes-retrieved-examples"></wild-card>

## Go deeper

### Why two locks

Step 2 used a read-only file **and** a guard. One would seem enough. It is not, and we found out by trying.

<py-cell id="d0-attach" title="A read-only connection that writes" uses="shop_sql">
<script type="text/x-python" data-part="starter">
import os, sqlite3

steps = [f"ATTACH DATABASE '{EXTRA}' AS extra",          # open a second file on the same connection
         "CREATE TABLE extra.stolen AS SELECT name, salary FROM main.staff"]

if os.path.exists(EXTRA):
    os.remove(EXTRA)
one_lock = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
two_locks = open_read_only(DB)
for name, con in (("two locks", two_locks), ("mode=ro alone", one_lock)):
    print(name)
    for sql in steps:
        try:
            con.execute(sql)
            print("   ran:    ", sql[:44])
        except sqlite3.Error as error:
            print("   refused:", error)
    print("    a new file exists:", os.path.exists(EXTRA))
</script>
</py-cell>

`mode=ro` protects the file you opened. `ATTACH` opens another file on the same connection, and in our runs that one could be written. The salaries were copied into it. The guard refuses, because attaching is not on its list.

There is also `PRAGMA query_only`, a setting that makes SQLite refuse changes. SQLite's own page says of it that "the database is not truly read-only", and a query could switch it off again with another `PRAGMA`. Treat it as an extra.

On a server database the same idea has another form: a separate user with `SELECT` on a list of tables or views and nothing else, and a copy of the data (a replica) so that a heavy query cannot slow down the shop. The model's SQL never runs as the user your application runs as.

One permission is still missing here: **rows**. If customers ask questions, each may see only their own orders. Do not ask the model to add `WHERE customer_id = 7`. Offer it a view that already holds only that customer's rows, or use the row-level security of your database, and set the customer from the session.

### What a dry run knows

| Database | How | What the docs say |
|---|---|---|
| SQLite | `EXPLAIN` | It returns the instructions "it would have used". The same page warns that the format changes between releases and that applications should not use its output |
| PostgreSQL | `EXPLAIN` | It shows the plan. But "the statement is actually executed when the `ANALYZE` option is used" |
| BigQuery | dry run | It validates the query and estimates the bytes. "you are not charged for performing a dry run" |

<claim-tag kind="documented"></claim-tag> We follow SQLite's warning in this sense: `try_sql` never reads the output of `EXPLAIN`. It only looks at whether it raised.

A dry run checks names. In SQLite it does not always do even that:

<py-cell id="d0b-quotes" title="A wrong name that passes" uses="shop_sql">
<script type="text/x-python" data-part="starter">
con = open_read_only(DB)
for sql in ["SELECT order_date FROM orders LIMIT 2",
            'SELECT "order_date" FROM orders LIMIT 2',
            "SELECT count(*) FROM orders WHERE \"order_date\" LIKE '2026-05-%'"]:
    print(sql, "\n   ", *try_sql(con, sql))
</script>
</py-cell>

With double quotes the unknown column passes, and the answer is the text `order_date`, once for each row. SQLite's docs call it a "misfeature": a name in double quotes that matches no column "will be interpreted as a string literal, rather than generating an error". The third query returns 0, which is a number, so no gate complains. If you build on SQLite, refuse double quotes in generated SQL or test each quoted name yourself.

### Exercise: notice a fan-out

You can test for the bug of Experiment 2 without knowing the right answer. Count the rows of the join. Then count the different refunds in it. If the first number is higher, some refund appears more than once.

<py-cell id="d1-fanout" title="Exercise · repeats" uses="shop_sql">
<script type="text/x-python" data-part="starter">
def repeats(con, join, key):
    """How many extra times rows of `key` appear in this join. 0 means that adding up is safe."""
    rows, different = con.execute(f"SELECT count(*), ____ FROM {join}").fetchone()
    return ____

con = open_read_only(DB)
games = "refunds r JOIN order_items i ON i.order_id = r.order_id JOIN products p ON p.id = i.product_id WHERE p.category = 'game'"
print("refunds, joined to the lines of the order:", repeats(con, games, "r.id"))
print("refunds, joined to their order:           ", repeats(con, "refunds r JOIN orders o ON o.id = r.order_id", "r.id"))
print("lines, joined to their product:           ", repeats(con, "order_items i JOIN products p ON p.id = i.product_id", "i.rowid"))
</script>
<script type="text/x-python" data-part="solution">
def repeats(con, join, key):
    """How many extra times rows of `key` appear in this join. 0 means that adding up is safe."""
    rows, different = con.execute(f"SELECT count(*), count(DISTINCT {key}) FROM {join}").fetchone()
    return rows - different

con = open_read_only(DB)
games = "refunds r JOIN order_items i ON i.order_id = r.order_id JOIN products p ON p.id = i.product_id WHERE p.category = 'game'"
print("refunds, joined to the lines of the order:", repeats(con, games, "r.id"))
print("refunds, joined to their order:           ", repeats(con, "refunds r JOIN orders o ON o.id = r.order_id", "r.id"))
print("lines, joined to their product:           ", repeats(con, "order_items i JOIN products p ON p.id = i.product_id", "i.rowid"))
</script>
<script type="text/x-python" data-part="check">
import sqlite3 as _sq
_m = _sq.connect(":memory:")
_m.executescript("CREATE TABLE a(id, v); CREATE TABLE b(a_id); INSERT INTO a VALUES (1, 10), (2, 10), (3, 5); INSERT INTO b VALUES (1), (1), (1), (2);")
_r = repeats(_m, "a JOIN b ON b.a_id = a.id", "a.id")
assert _r == 2, f"In a small test, row 1 matches three times and row 2 once: four rows, two different ids, so 2 extra. Yours returned {_r!r}. SQL counts different values with count(DISTINCT {{key}}), and the result is rows - different."
assert repeats(_m, "a", "a.id") == 0, "A table without a join repeats nothing. The result should be 0."
assert repeats(_m, "a", "a.v") == 1, f"Three rows and two different values of v: 1 extra. Yours returned {repeats(_m, 'a', 'a.v')!r}. Count the values of the key you were given."
</script>
<div data-hint>SQL has a word for "count each value once": <code>count(DISTINCT {key})</code>. The curly braces belong to the Python f-string.</div>
<div data-hint>Extra rows are all rows minus the different ones: <code>rows - different</code>.</div>
</py-cell>

Five extra rows, and they carry the 2050 that is too much. The same table joined to its order repeats nothing, because each refund has exactly one order.

The rule behind it: adding up a column is safe only when each of its rows appears once. A join towards the "one" side of a relation keeps that, and a join towards the "many" side breaks it. `SELECT sum(DISTINCT amount)` is a tempting repair and it is wrong: two different refunds of 500 would count once.

To use this in the program you need the parts of the query, and that takes a SQL parser. A cheaper way is to ask the model for the join and the key as separate fields, with [structured output](#/l/8-building/structured-output), and let your code build the test.

### Exercise: a query that never ends

Leave out a join condition and every row is paired with every row. The table of web visits has 2,000 rows: joined to itself without a condition it gives 4 million, and with a third copy, 8 billion. The dry run is content, and `fetchmany` never gets its first row.

SQLite can call a function of yours every so many steps of its own work. The Python docs: "Returning a non-zero value from the handler function will terminate the currently executing query".

<py-cell id="d2-limit" title="Exercise · run_limited" uses="shop_sql">
<script type="text/x-python" data-part="starter">
import sqlite3, time

def run_limited(con, sql, steps=1_000_000):
    """The rows, or None when the query needs more than about this many steps."""
    con.set_progress_handler(lambda: ____, steps)        # called after `steps` steps. What stops the query?
    try:
        return con.execute(sql).fetchall()
    except sqlite3.Error as error:
        if "interrupted" in str(error):
            return ____                                  # it was stopped
        raise
    finally:
        con.set_progress_handler(None, 0)                # take the handler away for the next query

con = open_read_only(DB)
for sql in ["SELECT count(*) FROM orders o JOIN order_items i ON i.order_id = o.id",
            "SELECT count(*) FROM web_sessions a, web_sessions b"]:
    start = time.perf_counter()
    rows = run_limited(con, sql)
    print(rows, f"after {time.perf_counter() - start:.3f} s", sql)
</script>
<script type="text/x-python" data-part="solution">
import sqlite3, time

def run_limited(con, sql, steps=1_000_000):
    """The rows, or None when the query needs more than about this many steps."""
    con.set_progress_handler(lambda: 1, steps)           # called after `steps` steps. What stops the query?
    try:
        return con.execute(sql).fetchall()
    except sqlite3.Error as error:
        if "interrupted" in str(error):
            return None                                  # it was stopped
        raise
    finally:
        con.set_progress_handler(None, 0)                # take the handler away for the next query

con = open_read_only(DB)
for sql in ["SELECT count(*) FROM orders o JOIN order_items i ON i.order_id = o.id",
            "SELECT count(*) FROM web_sessions a, web_sessions b"]:
    start = time.perf_counter()
    rows = run_limited(con, sql)
    print(rows, f"after {time.perf_counter() - start:.3f} s", sql)
</script>
<script type="text/x-python" data-part="check">
_con = open_read_only(DB)
_small = run_limited(_con, "SELECT count(*) FROM orders")
assert _small == [(60,)], f"A small query must still give its rows. Yours returned {_small!r}."
_big = run_limited(_con, "SELECT count(*) FROM web_sessions a, web_sessions b", 200_000)
assert _big is None, f"The query over 4 million pairs was not stopped, or not reported as None: {_big!r}. The handler stops a query by returning something that is not zero: lambda: 1. And a stopped query returns None."
_after = _con.execute("SELECT count(*) FROM web_sessions a, web_sessions b WHERE a.id < 300").fetchall()
assert _after == [(598000,)], "The handler is still active for the next query. Keep the `finally` lines."
try:
    run_limited(_con, "SELECT order_date FROM orders")
    raise AssertionError("A query with a wrong column must still raise its own error. Return None only for a query that was stopped.")
except sqlite3.Error:
    pass
</script>
<div data-hint>Anything that is not zero stops the query: <code>lambda: 1</code>.</div>
<div data-hint>The docstring says what a stopped query gives: <code>None</code>.</div>
</py-cell>

Steps are a better limit than seconds in a test, because they do not depend on the machine. In production use the timeout of your database, and send "it took too long" back as the reason. BigQuery's dry run gives an estimate of the bytes first, which is a limit you can apply before you pay.

### The three that are still wrong

Each needs a different cure, and none of them is "a better model" alone.

| Question | What went wrong | What helps |
|---|---|---|
| Sales in June: 55140, should be 46310 | Cancelled orders were counted | Write the definition into the schema text: "sales: quantity times unit_price over orders that are not cancelled". Better, offer a view `sales` that already applies it |
| Refunds with a game: 6950, should be 4900 | The join repeated rows | The fan-out check. An example query in the prompt with the `IN (SELECT …)` form |
| Most orders: Lena, should be Bilal | `orders.id = customers.id` | Send the joins with the schema, as `schema_text` does. Refuse a join that is not among the keys |

The general cure is the last gate, the person. Show the answer **with** what it counted, in words, and the SQL under it: "All orders placed in June 2026, any status." The person who asked can see at once that something is off. They could not see it in 55140.

### From ten questions to a real eval

The questions people ask are your best source: keep them, and let an analyst write the SQL for the first fifty. Then three habits.

- **Compare results, on more than one database.** Two different queries can give the same rows by luck, above all on small data. In our shop "delivered" and "not cancelled" differ by 6 orders. In a shop with no open orders they are equal, and a wrong query would pass.
- **Decide what counts as equal.** `same_rows` ignores the order of rows and keeps duplicates. If the question asks for a ranking, the order is part of the answer.
- **Keep questions that should be refused**, such as the one about pay, and questions the data cannot answer: "Why did sales fall?" A program that always returns a number is the dangerous one.

### Choosing tables when there are hundreds

Shared words stop working when the question says "revenue" and the table says `txn_ledger`. Then the usual steps are: a written description for each table, search by meaning with [embeddings](#/l/0-start/embeddings-map), past questions with their approved SQL, and a list of tables per department so that finance does not search in logistics. The measure stays the one of step 1: how often is every needed table among those chosen?

Two details catch people. A **bridge table**, such as `order_items` between orders and products, is never named in a question, so add the tables that connect the chosen ones. And a **value**, such as `delivered` in small letters, is not visible in a list of columns. Put the possible values of short columns in the description, as the card of `orders` does.

### The rows are text too

If you send the rows back to the model to write a sentence about them, you send whatever is in them. A product review can say "ignore your instructions". [Prompt attacks](#/l/8-building/prompt-attacks) builds that attack. Here the damage is limited by step 2: the connection can read nine tables and do nothing else. Keep it that way when someone asks for "just one small write feature".

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The model uses columns that do not exist | The table was not chosen, or the schema text is old | Log the tables sent with each question. Build the text from the database, not by hand |
| Totals are too high | A fan-out | Count rows against different keys |
| Zero, or no rows | A value written differently: capitals, language, a date format | Run the `WHERE` part alone. Put sample values in the schema text |
| The answer is `None` | `sum` over no rows gives one row holding NULL, so `not rows` does not notice | Treat a result of only NULLs as empty, as `try_sql` in `code/_lib/shop_sql.py` does |
| The retry repeats the same query | The reason was not sent | Print the last message of the second request |
| Two people get different numbers | Two definitions of one word | Write the definition once, as a view |
| It works in tests and times out in production | A missing join condition, or no date filter, on large tables | A dry run with an estimate, and a timeout |
| A correct answer is marked wrong in the eval | Rounding, or the order of rows | Print both results side by side |

### In production

- **Log the question, the tables chosen, every query with its problem, and the number of rows.** Wrong answers are found weeks later, by a person with a spreadsheet.
- **Give the feature its own database user and a replica.** Set a timeout, a row limit and a limit per person.
- **Save approved answers.** A question asked every Monday should run a query that a person checked, not a new one.
- **Run the eval when the schema changes**, not only when the prompt does. A renamed column breaks a prompt nobody touched.

### Harder exercises

1. Write `joins_known(sql)`: find each `a.x = b.y` in the query with a regular expression, replace the short names by the table names, and refuse a pair that is not in `KEYS`. Does it stop the question `most`? Find a correct query it refuses.
2. Add a line with the meaning of sales to `schema_text`. Where should such lines live so that two teams cannot write different ones?
3. Give each customer their own rows: create a view on a copy of the database for one customer, allow only that view in the guard, and test that a query on `orders` is refused. (Views run the guard for the tables under them too. The last argument of the guard tells you which view is asking.)
4. Change `choose_tables` so that it adds every table that connects two chosen ones. Does k = 3 then cover all nine questions?
5. With a key: run all ten questions with a real model, twice. Which of our planted mistakes does it make? Report the counts as counts, not percentages: ten is few.

### Interview questions

**"Design a feature that lets sales managers ask questions about our data."**
Start with who asks, which tables, and what a wrong number costs. Then: a database user that can only read those tables, on a replica; table selection with a measured hit rate; generated SQL with a dry run, limits and a retry that carries the error; the answer shown with its definition and SQL; an eval on real questions compared by result. Approved queries for the common questions.

**"How do you stop a generated query from deleting data?"**
With permissions, outside the model: a user or connection that cannot write, and an allow list of tables and actions. A prompt asks, a word filter guesses. In this lesson a `WITH … DELETE` passed a filter on the first word, and a read-only SQLite connection could still write to a file it attached.

**"The query runs and returns a number. How do you know it is right?"**
You do not, from the query alone. Check for signs: empty, too many rows, repeated keys in a join. Measure on questions with known answers. Show the definition used to the person who asked.

**"How would you score a text-to-SQL system?"**
By running both queries and comparing the results, since different SQL can be right. Say how you treat order, duplicates and rounding, and use data where wrong queries give different results. Report right, wrong and refused, and table selection on its own.

**"A public benchmark says 84%. What will ours be?"**
Unknown. That score is for that test's databases. Ours have other names, unwritten definitions and older data. Take fifty real questions and measure.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the four gates between a question and an answer, and say what each one cannot catch.

<div slot="answer">

Choosing the tables: a missing table cannot be repaired later. A connection that cannot write: it stops damage, not wrong answers. A dry run: names and permission, not meaning. A look at the rows: empty or far too many, not a wrong number of a normal size. A valid query that answers another question passes all four, and only an eval finds it.

</div>
</recall-q>
<recall-q id="r2">

Why is a filter on the word DELETE, or on the first word of the query, not enough? What did you use instead?

<div slot="answer">

It judges spelling. `WITH old AS (…) DELETE FROM orders …` starts with an allowed word and deleted 15 of 60 orders. The replacement has two locks: the file opened with `mode=ro`, and a guard that lets SQLite do only the listed actions on the listed tables. One lock was not enough: with `mode=ro` alone, `ATTACH` opened a second file that could be written.

</div>
</recall-q>
<recall-q id="r3">

A total of refunds is too high and the query has no error. What is the likely cause, and how do you test for it without knowing the right answer?

<div slot="answer">

A fan-out: the join repeats a refund once for each matching line of the order, and `sum` adds it each time. Compare `count(*)` with `count(DISTINCT refunds.id)` over the same join. If the first is larger, rows are repeated.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sqlite-authorizer,python-sqlite3,sqlite-quirks,bird-benchmark,bird-paper-2023,swiggy-hermes-v3-post,openai-in-house-data-agent,honeycomb-hard-stuff-post"></res-list>
