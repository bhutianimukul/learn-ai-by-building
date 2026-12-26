# Exam: Queues, serverless against always-on

Lessons the learner may read: `lessons/12-production/queues-serverless-and-always-on.md` and the catch-up card `content/catchups/latency-percentile.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **First question.** A team asks: "Should our model be serverless?" Which question does the lesson ask before any price, and where does each answer lead?
2. **Ten times the estimate.** A colleague calculates: 180 requests, 10 seconds each, $5.89 an hour, so $2.95 a day. The bill says about $30. Explain the difference with the lesson's numbers for one request.
3. **Break-even.** Always on costs $3 an hour, serverless $5. (a) Up to which share of the day is serverless cheaper? (b) A share of what, exactly? (c) The GPU is busy for 4 hours a day but awake for 16. Which is cheaper, and what does each cost per day?
4. **Trace by hand.** Cold start 90 s, 10 s of work, the window is 60 s. The GPU sleeps. Requests arrive at second 1000 and at second 1150. When does each answer begin, how many cold starts are there, and how many seconds are billed until the GPU sleeps again?
5. **The careful colleague.** After somebody adds monitoring, a serverless endpoint costs more than an always-on GPU. (a) What happened? (b) The lesson's figures for a window of 60 s and of 5 s? (c) What should the monitor do instead?
6. **A promise.** The product owner says "at most 10% of the requests may hit a cold start". (a) What does the lesson choose for its day, and at what cost? (b) And if nobody may ever wait? (c) How does the calendar compare with the window, in dollars and in people who wait, and what must be built for it?
7. **The report.** 180 jobs are due by tomorrow morning. (a) How many billed seconds does one nightly run need with the lesson's settings? Show the sum. (b) Name the two reasons why this is so cheap. (c) What must be watched?
8. **Forty at once.** 40 requests reach a sleeping endpoint, with one request per worker. (a) How many GPUs start, and with 16 per worker? (b) Who gets the answer earlier? (c) Which two settings would you change, and where does each number come from?
9. **The trap.** Your manager asks: "How long is the cold start of our 30 GB model on Modal, and what will it cost a month?" Answer, or say precisely why you cannot and what you would do.
10. **No data.** A new service has no traffic history. A start takes 200 seconds. (a) Which window do you set at first, and what is guaranteed? (b) Show the worst case in seconds. (c) What does the rule leave out?
11. **The error page.** The first user every morning sees an error, and the logs of the GPU show a finished answer. Explain, and give the two repairs of the lesson.
12. **Cumulative trace.** A tool serves a chat for the office from 8 to 18, a weekly report, and an open test address that somebody put on the internet. Design it with the lesson: what runs where, what wakes it, what it costs in kind (which seconds are paid), what protects it, and which three numbers you would watch.

## Rubric

1. Is a person waiting for the answer? No: a queue. Yes: always on or serverless, and then do the sums.
2. Almost each request (178 of 180) finds the GPU asleep: 90 s of loading + 10 s of work + 5 s of waiting = 105 billed seconds. So about ten times the work. (The day: $30.58.) Right needs loading and the window as billed time.
3. (a) 3 ÷ 5 = 60%, 14.4 hours. (b) Of the day *awake* (loading, working, waiting), not busy. (c) Awake 16 h × $5 = $80 against $72 always on: always on is cheaper, although it is busy for only 4 hours. Wrong if it uses the 4 hours.
4. First: begins at 1090, ends at 1100, awake until 1160. The second comes at 1150, finds it awake, begins at once at 1150, ends at 1160, awake until 1220. One cold start. Billed 1000 to 1220 = 220 s.
5. (a) The check arrives before the window ends, so the GPU never sleeps, at the higher hourly price. (b) $141.38 with 60 s; $123.97 and 720 starts with 5 s; always on is $105.36. (c) Ask the platform for the state, watch real requests, send a real question only a few times a day. Right needs (a) and that a short window does not solve it.
6. (a) A window of 600 s: $75.07, 13 of 180 wait. (b) Always on, $105.36. (c) Always on from 8 to 18 plus serverless outside: $46.31, 14 wait. To build: a router that knows which one is awake, and a job that starts the machine before 8.
7. (a) 180 ÷ 16 = 11.25, so 12 rounds; 90 + 12 × 10 = 210 s ($0.34). (b) One cold start is shared, and up to 16 jobs run side by side. (c) The age of the oldest job (an alert). A good answer adds that jobs must be safe to run twice.
8. (a) 40, and 3. (b) Nobody: 100 s in both cases, because everybody waits for the cold start. The lesson adds that on a real GPU sharing slows each answer somewhat. (c) Requests per worker, from a load test; the maximum number of workers, from the budget.
9. Cannot be answered from the lesson. It gives Modal's own words (containers "boot in about one second", getting ready "can range from seconds to minutes"), and no measured time for any model and no Modal price. The 90 s are an assumption of the lesson. What to do: measure the parts of the start on a machine that never saw the model, take a real day of arrivals, and run the simulation with the price from the vendor's page. Wrong if it gives a time or a monthly cost.
10. (a) 200 seconds, as long as the cold start. At worst it costs twice what somebody pays who knows the future. (b) 200 s awake + 200 s for the start = 400, against 200. (c) It prices only money, not the waiting person. With real arrivals, simulate.
11. The client gave up before the cold start was over; the server finished for nobody. Repairs: a client timeout longer than the cold start or a page that says "starting"; or accept at once with a job number and let the page ask for the result.
12. Right includes: chat on an always-on GPU from 8 to 18 (pays every hour), with serverless outside (pays loading, work, window); the report through a queue, woken by a clock or the age of the oldest job, on a serverless GPU, or on the office GPU while it is on (the 8 to 18 machine is off at night; serverless pays one start per batch and the work); the open address closed, because every stranger's request wakes a GPU, up to $141.36 a day per worker: a key check before the platform's line, refusal to start with an empty key, a maximum of workers, a spending limit. Watch: hours awake, cold starts per day (or share of requests that wait), age of the oldest job. Needs all three workloads separated and the open address treated as a cost risk.
