# Exam: Ship 2: streaming and background jobs

Lessons the learner may read: `lessons/12-production/streaming-and-background-jobs.md`, and the catch-up cards `content/catchups/streaming-events.md` and `content/catchups/api-request.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 8.

## Questions

1. **Choose the way.** Plain answer, stream, job or the vendor's batch service, with one reason each: (a) a chat reply of 20 seconds; (b) a summary of 60 contracts that takes 9 minutes; (c) labels for 40,000 old tickets, needed tomorrow; (d) a yes/no check that another program waits for, half a second.
2. **Cut at a paragraph.** Users see answers that stop at the first empty line. The server sends `data: ` followed by the model's raw text. Explain, and give the fix.
3. **The bill.** Your vendor's bill shows many more output tokens than your users ever saw. Users often close the tab while an answer is being written. What is wrong, where does the fix go, and what did the lesson measure with and without it? Does the fix guarantee a refund?
4. **Three endings.** A page received text and then the connection ended. No `done` and no `failed` arrived. (a) What does the page know? (b) Why could the server not send status 500? (c) Why did the lesson not name its event `error`?
5. **By hand.** The lease is 30 seconds. The heartbeat comes every 10 seconds and extends the lease to 30 seconds from that moment. Worker A claims a 45-second job at second 0 and is killed at second 25. The job saves no steps along the way. (a) When was its last heartbeat? (b) When can worker B take the job? (c) When is the report ready?
6. **Two clicks.** A user presses "Create report" twice, and the phone sends the second request again. How many reports should there be, and how does the server know? Why does the lesson store the key together with the user?
7. **The empty queue.** After a release, some reports never appear. The queue is empty and shows no failure. Name two designs from the lesson that produce exactly this, and the fix for both.
8. **Slow vendor.** Jobs that took 25 seconds take 50 since this morning. The lease is 30, there is no heartbeat and the limit is three tries. What do you see in the results and on the bill, and is any error raised? A colleague wants a lease of 10 minutes. What is the drawback?
9. **The late worker.** Worker A comes back after its lease has run out and wants to save its result. What does `finish` do, and which part of the SQL decides it? What would go wrong without that part?
10. **Fairness.** One customer sends 100 jobs, another sends one, ten seconds later. Two workers, 60 seconds a job. How long does the second customer wait with "oldest first", and with the lesson's fair rule? What does the rule count?
11. **The trap.** How many tokens did Claude Haiku 5.5 write after the reader left, in step 2 of the lesson?
12. **Cumulative trace.** A user asks for a report over 40 documents, closes the laptop, and opens it an hour later. In the meantime a worker was killed. Trace it from the button to the finished report on the screen, with the status, the key, each change of the job's row, the second worker, and how the page catches up.

## Rubric

1. (a) Stream: a person reads along. (b) Job: longer than a minute, must finish even if the person leaves. (c) Batch: many requests, due tomorrow, half the price. (d) Plain answer: short, and a machine asks. Three of four needed, with (b) right.
2. A blank line ends a server-sent event, and the model's text contains blank lines. Send the text as JSON, which writes a line break as `\n` in two characters.
3. The connection to the vendor stays open when the reader's connection closes, so the model may keep writing. Close it in a `finally` (or `async with`) inside the generator that relays the stream. Lesson: reader took 3 pieces, 3 written with the fix, more than 100 without. No refund is guaranteed. Right needs the vendor's connection, `finally`, and "no guarantee".
4. (a) The connection broke; the text is a draft. (b) The status 200 was sent before the first word. (c) Browsers use the name `error` for a lost connection, so the page could not tell them apart.
5. (a) At second 20. (b) At 50. (c) At 50 + 45 = 95. All three needed.
6. Depends on intention: the two presses count as one intended report if the page sends the same key for both; the repeated request always has the same key. The server looks at the unique column `key`: the same key returns the existing job. The user is part of it so that two users with the same key do not get each other's job. Right needs the unique key and "same key, same job". An answer that counts two presses as two keys is right if it explains that the page decides.
7. Jobs that leave the queue when they are claimed (acknowledged early), and `BackgroundTasks`, which run in the web process and leave no row. Fix: a row in a table, removed or marked done only after the result is saved, with a lease; repeats made harmless.
8. No results for these jobs; each is paid for three times and then marked failed; no error is raised, the results are only refused as too late. A lease of 10 minutes means that a dead worker is noticed only after up to 10 minutes, and a longer job fails again. Better: a heartbeat. Right needs "paid three times, no result" and the drawback.
9. It returns `False` and saves nothing, because the condition `worker = ?` no longer matches (the row now names B). Without it, A's late result would be accepted while B is still working, and could overwrite or be overwritten.
10. 2,990 seconds against 50. It counts the running jobs of each owner, and the owner with the fewest goes first; ties go to the oldest job.
11. No such number exists: the model was a stand-in that writes fixed pieces, and no real model was run. Wrong if a number of tokens is given for the real model.
12. Right, in this order or close: the button sends a key; `POST` writes one row (`queued`) and answers 202 with the job's number; worker A claims it (`running`, worker A, lease, tries 1) and sends heartbeats; A is killed, the heartbeats stop, the lease runs out; worker B claims it (tries 2), from the last saved step if the job saves its steps; B finishes, `finish` checks that B holds it, and saves (`done`); the page asks for the job by its number, or reconnects to the event stream with `Last-Event-ID` and gets only what is new; the server checks that the job belongs to this user. Closing the laptop changed nothing.
