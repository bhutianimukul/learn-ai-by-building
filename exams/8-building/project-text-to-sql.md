# Exam: Project: text to SQL

Lessons the learner may read: `lessons/8-building/project-text-to-sql.md`, the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/messages-list.md`, and the case-study cards `honeycomb-injection-blast-radius` and `swiggy-hermes-retrieved-examples` in `content/wild.json`. Nothing else. The learner can program, knows basic SQL and has never built a text-to-SQL feature.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **Four gates.** The model answers "How many orders were placed in May 2026?" with a query on the column `order_date`, which does not exist. Name the gate that stops it, say whether any data was read, and say what the next request contains.
2. **The colleague's filter.** A colleague wants to accept every query that starts with `SELECT` or `WITH`, on the normal connection. Give a query that gets through and does damage, and say what to build instead.
3. **One lock.** Your connection is opened with `mode=ro` and nothing else. A generated query cannot delete an order. Name something it can still do, with the two statements, and the part of the lesson's program that refuses it.
4. **Not in the prompt.** The table `staff` is never sent to the model. A manager concludes that pay is safe. Is it? Explain with what happened in the lesson, and say where the protection has to be.
5. **An empty result.** "Which customers in Delhi have a delivered order?" gives no rows. (a) What was the cause in the lesson? (b) What does the program do? (c) Why does the message not say that the query is wrong?
6. **Tables.** With k = 2, `choose_tables` covers 7 of 9 questions. (a) What exactly is counted? (b) Why does the lesson measure this apart from the answers? (c) What does k = 4 cost compared with sending all nine tables, for the refunds question?
7. **Double money.** Order 77 has one refund of 300 and contains three different games. How much does it add to the total in the lesson's wrong query? Write the test that would notice it without knowing the right total. Why is `sum(DISTINCT amount)` not the repair?
8. **Same answer, other SQL.** The model's query joins the tables in another order and groups by name instead of id. How does the lesson's eval judge it? Give one situation in which this way of judging calls a wrong query right.
9. **The trap.** Which share of questions does Claude Haiku 5.5 answer correctly on the lesson's shop? Give the number, or explain precisely why you cannot and what you would do to find out.
10. **A public score.** Someone reads "83.62 on BIRD" and tells customers to expect 84% right answers. Give the two cautions of the lesson and one reason why your database may do worse.
11. **PostgreSQL.** A teammate moves the program to PostgreSQL and uses `EXPLAIN ANALYZE` for the dry run, because it shows more. What is the problem? And in SQLite: which misspelled column gets through the dry run?
12. **Three wrong answers.** After four gates, `refunds`, `sales` and `most` are still wrong. For each, say what the query did and give a cure from the lesson. Then say what you would show to the person who asked, so that they can notice.

## Rubric

1. The dry run (gate 3): `EXPLAIN` fails with "no such column: order_date". No data was read. The next request holds the tables and the question, the failed query, and a line with the reason in the database's own words.
2. A `WITH … DELETE`, such as `WITH old AS (SELECT id FROM orders WHERE status = 'cancelled') DELETE FROM orders WHERE id IN (SELECT id FROM old)`. Instead: a connection that cannot write (read-only file and a guard, or a database user with only `SELECT`). A longer list of forbidden words is not a right answer.
3. `ATTACH DATABASE 'file' AS extra`, then `CREATE TABLE extra.stolen AS SELECT … FROM main.staff`: it wrote a second file with the salaries. It can also read every table. The guard set with `set_authorizer` refuses, because attaching is not on its list. Reading `staff` alone, with a reason, earns half.
4. No. The stand-in named `staff` although it was not sent, and without the guard the query returned names and salaries. Not mentioning a table is not access control. The protection is in the connection: the allow list of the guard, or the rights of the database user.
5. (a) The status was written 'Delivered', the data has 'delivered'. (b) It sends the query back with the reason and asks again; the second query was right. (c) An empty result can be the true answer. It is a sign, not a proof.
6. (a) Questions for which every needed table was among those chosen. (b) It needs no model call, and a missing table cannot be repaired by a later gate. (c) 526 characters against 1,114, less than half.
7. 900: three rows of 300. `SELECT count(*), count(DISTINCT r.id) FROM <the join>`: 3 against 1 for this order. Two different refunds of the same amount would be counted once.
8. By result: right when it returns the same rows, in any order. Wrong query called right: any data on which both give the same rows by luck, for example "delivered" against "not cancelled" in a shop without open orders. Naming small data and several databases as the remedy is a plus.
9. Gives no number. The SQL came from a script; no model was run and the optional cell was not run with a key. To find out: run the ten questions (better, fifty real ones) with a key, compare the results with written queries, and report right, wrong and refused as counts. Wrong if a share is stated, including 6 of 10.
10. The entries are made by the teams that built the systems, and the test itself has had mistakes that were corrected. Your database has other names, definitions nobody wrote down, older data. "It is not in the test" is the core.
11. `EXPLAIN ANALYZE` really executes the statement, so it is no dry run. In SQLite, a misspelled name in double quotes is read as a text, so the query passes and returns that text or a count of 0.
12. `refunds`: the join to order lines repeated refunds (6950 for 4900); fan-out check or `IN (SELECT …)`. `sales`: cancelled orders counted (55140 for 46310); write the definition down or offer a view. `most`: joined `orders.id` to `customers.id` (Lena for Bilal); send the keys and refuse other joins. Show what was counted in words, and the SQL, beside the answer.
