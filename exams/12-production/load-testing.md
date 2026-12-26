# Exam: Load testing

Lessons the learner may read: `lessons/12-production/load-testing.md`, and the catch-up cards `content/catchups/latency-percentile.md` and `content/catchups/rate-limits.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 6 and 9.

## Questions

1. **By hand.** An endpoint works on 12 requests at once. Each takes 3 seconds. (a) How many answers a second can it give at most? (b) In a closed test, at how many users is the knee? (c) How long does an answer take with 36 users, if the line has room?
2. **The promise.** A colleague ran a closed test with 8 users against the lesson's endpoint: 4.0 answers a second, p95 2.5 seconds, no errors. They write: "We can take 4 visitors a second at 2.5 seconds." What is wrong, and what did the lesson measure at that rate?
3. **Knee rule.** A ramp gives: 5 users 10/s, 10 users 19/s, 20 users 26/s, 40 users 28/s. Apply the lesson's rule and name the knee. Show each step.
4. **Short ramp.** The function `knee` returned `None`. A manager reads this as "no limit". Answer.
5. **Choose the test.** For each, open or closed, and why: (a) the public chat page; (b) a nightly job with 8 workers that each take the next document when they finish one.
6. **Whose limit?** A report: asked for 50 a second, got 20.0 a second, p95 1.1 seconds at every rate from 20 up. The endpoint's processor is at 30%. (a) What is happening? (b) What single change in the measurement would have shown it? (c) What would the report look like if the server were full?
7. **The multiplication.** A closed test claims 60 users, 10 answers a second and a mean of 2 seconds. (a) Does it add up? (b) Give one explanation that would make it a tool problem, and one that would make it fine.
8. **Servers.** Rates and p95 for one server: 5/s 1.8 s, 6/s 2.6 s, 7/s 3.4 s, 8/s 2.9 s, 9/s 7 s. No errors. The target is p95 of at most 3 seconds. The peak is 40 a second and you want one spare. How many servers? What do you do about the row at 8?
9. **May I?** Your app calls a vendor's model. Someone suggests finding the vendor's knee by sending it rising load from 50 machines on Sunday night. What do you answer, and what do you do instead? Give the lesson's two-step plan.
10. **Launch day.** Your account allows far more tokens a minute than you use. At launch traffic goes from almost nothing to 60% of that limit in one minute, and many requests get a 429. What does the lesson offer as an explanation for each of the two vendors, and what would have avoided it?
11. **The trap.** What is the highest number of requests per second that Claude Haiku 5.5 can answer before its latency rises?
12. **Cumulative trace.** You own a service with one server and must say how many you need for a launch. Trace the work from the target to the final sentence: what you fix first, the traffic you send, the two kinds of test and what each gives, what you leave out of the measurement, the checks on the result, and two ways the number could still be wrong.

## Rubric

1. (a) 12 ÷ 3 = 4 a second. (b) 12 users. (c) 36 ÷ 4 = 9 seconds. All three needed.
2. A closed test's users wait for their answers, so the load can never pile up; visitors arrive independently and in bunches. At 4 arrivals a second the lesson measured p95 6.6 seconds. The capacity at a 4-second target was 3 a second. Right needs the reason and 6.6 (or "far more than 2.5, over 6").
3. 5 to 10: users +100%, answers +90%, paid. 10 to 20: users +100%, answers +37%, less than half of 100, did not pay. Knee: 10 users. Wrong if 20.
4. `None` means the last step still paid, so the ramp ended before the knee. Test higher levels.
5. (a) Open: visitors do not know each other and keep arriving when it is slow. (b) Closed: 8 workers, each waits for its answer.
6. (a) The load tool, or something in front of the server, is full (connection pool, threads, processor). Requests wait where the clock does not run. (b) Start the clock at the time a request was due. Looking at how late requests left is also right. (c) Rising latency, and in the end refusals, with a busy server. Right needs (a) and (b).
7. (a) No: 10 × 2 = 20 in progress against 60. (b) Tool: 40 users wait inside it for a connection. Fine: users pause between requests; with a pause of 4 seconds, 10 × (2 + 4) = 60.
8. The capacity is 6: stop at the first rate that fails, 7. ceil(40 ÷ 6) = 7, plus 1 = 8 servers. The row at 8 passed after a lower rate failed, so it was luck; repeat the levels around the answer. Wrong with 8/s, which gives 6 servers.
9. No. Never send load to somebody else's service; it is an attack whatever the intent, and you would meet your account's limits long before the vendor's knee. Read the documented limits. Then: test your own code with a pretend model behind it, and run one short, slow, paid test with the real model to learn token counts and times. Right needs the refusal and the two steps.
10. Both limit growth as well as volume. Anthropic: ramp limits, 429 with `ramp_limit_exceeded`, even below the per-minute limits; increase at most one step a minute. OpenAI: 429 with `slow_down`; from 1 million input tokens a minute, at most 50% more every 15 minutes. Avoided by raising traffic gradually. Exact code names are a bonus.
11. The lesson does not say, and says you cannot and should not find a vendor's knee. What you can know is your account's documented limits. Wrong if it gives a number.
12. Right, in this order or close: write the target (p95 and share refused) first; take a sample of real traffic with its mix of lengths, personal data removed; a pretend model behind the service first; closed ramp for the knee; open test at rising fixed rates near it for the capacity; drop the warm-up, count refusals apart, measure from due; check with Little's law and the server's own load, repeat with other seeds or runs and take the lower number; divide the peak, round up, add a spare; report with target, mix and date. Still wrong because of, for example: a different mix, uneven spreading between servers, a vendor limit or ramp limit behind it, too short a run, a spike. Right needs target first, both tests with their purposes, at least two of the measurement rules, the division with a spare, and two risks.
