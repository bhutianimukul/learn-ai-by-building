# Exam: Save 3: batching

Lessons the learner may read: `lessons/12-production/batching-for-cost.md` and the catch-up card `content/catchups/token-pricing.md`. Nothing else. The learner is a software engineer who has never used a batch API.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 8.

## Questions

1. **The promise to finance.** A lead writes: "Batches are half price, so our model bill halves." The month costs $30,000: $21,000 for chat, $6,000 for an eval run every night, $3,000 for tagging that must be ready next morning. (a) What does the bill really fall by, at best? (b) Which job do you move first, and why? (c) What do you suggest for the largest one?
2. **One hour or 24.** A job sends its batch at 04:00. The report is due at 07:00. "The docs say that most batches finish within an hour." (a) What is wrong with this plan? (b) The job has 6,000 requests, and live you can do 100 a minute. When is the last moment to cancel, with 10 minutes of margin? (c) What happens at that moment, step by step?
3. **99% done.** At 23:00 the vendor shows 1,980 of 2,000 requests finished. A colleague wants to read those 1,980. (a) Can they, without doing anything? (b) What could they do to get them? (c) How could the job have been built so that most were readable by now, and what does that cost?
4. **Five lines.** Say for each what your code does with it, and for (a) to (d) whether it is billed: (a) `succeeded`; (b) `errored` with `invalid_request_error`; (c) `errored` with `api_error`; (d) `expired`; (e) a request with no line in the results at all.
5. **Fluent nonsense.** Since the move to batches, every call has a summary, no error is logged, and the summaries are about other calls. (a) Cause? (b) Why did the test with two requests pass? (c) What makes a good `custom_id`?
6. **Two limits.** 60,000 requests of 4,500 bytes. The vendor allows 100,000 requests or 256 MB per batch. (a) How many batches, and which limit decides? (b) What is off by one in `total > max_bytes` as the test, when `total` does not yet include the next request?
7. **The bill went up.** A job with 20,000 shared tokens per request moved to a batch. (a) Explain with the lesson's numbers how half price can cost more. (b) From about which hit rate was the batch cheaper there? (c) What do you measure before you move the whole job?
8. **The crash.** The process dies after sending and before storing the batch id. (a) Why is "just send it again" wrong? (b) What must have been written, and when? (c) On restart the vendor lists two batches of the right size created after your row. What now?
9. **The trap.** "How long did the lesson's batches take on Anthropic's real service, and how many of them expired?" Answer.
10. **Choose the lane.** Full price, 30% off with a 2-hour window, 40% off with an 8-hour window, 50% off with a 24-hour batch. Doing the job live takes 2 hours. Send and forget, no early cancelling. Which lane for a job that is due in (a) 3 hours, (b) 10 hours, (c) 25 hours, (d) 40 hours?
11. **Not in a batch.** Give the problem with each: (a) an agent that calls your own tools for about 12 turns; (b) call transcripts from a customer whose contract says that the vendor stores nothing; (c) 1,500 requests of plan B at 07:30, on the same key as the live chat.
12. **Design it.** A shop has 40,000 product texts to classify every night between 23:00 and 06:00, 1,000 tokens each, with a shared instruction of 300 tokens. Live, it can do 250 requests a minute. Design the job: batches, ids, checks before sending, the last moment, what happens to failures, and what you log.

## Rubric

1. (a) At most $4,500, 15%: half of the $9,000 that can wait. (b) The eval, $3,000 saved a month, and a late result hurts nobody. (c) Routing or caching, because a person waits.
2. (a) One hour is the usual time and 24 hours is the limit. Three hours are not enough to rely on. (b) 60 minutes live plus 10: 05:50. (c) Cancel; read what is done; sort by id; run the rest live at full price; store all. All three parts needed.
3. (a) No. Results can be read only when the whole batch has ended. (b) Cancel it: it ends and gives the finished results; the rest must be sent again. (c) Smaller batches, for example 100 or 20 requests. The price is more ids to track and more calls to create and poll.
4. (a) Store it; billed at half price. (b) Put it on a fix list, do not repeat; not billed. (c) Send again; not billed. (d) Send again; not billed. (e) Treat as not done and send again. (b) and (c) must differ.
5. (a) Results were joined by position, and they come in finishing order. (b) Two results have only two orders, so it passes about half the time (530 of 1,000). (c) A real, stable key such as the call id, not a row number. For Anthropic also 1 to 64 letters, digits, hyphens and underscores is a bonus, not needed.
6. (a) Two (56,888 and 3,112), because of the bytes: 270 MB. (b) It notices only after the batch is already too large. Test `total + size`.
7. (a) Live with 95% hits $6.40 for 1,000 requests; the batch with 30% hits $18.80. The cache discount on the shared part is 95%, the batch's is 50%, and a batch may lose hits. (b) About 82%. (c) A small batch, cached tokens in `usage`.
8. (a) The first batch may be running, and then both are paid. (b) A ledger row with the time and the number of requests, before sending. (c) Do not guess: ask a person, or compare a key of your own in the metadata where the vendor has it.
9. The lesson ran nothing on a real service. Its nights are simulated, with invented waiting times. It quotes only that most batches finish within an hour. Wrong if any measured time is given.
10. Window plus 2 hours must fit. (a) Live (2 + 2 = 4 is more than 3). (b) 8-hour window (exactly 10). (c) 8-hour window (24 + 2 = 26 is more than 25). (d) Batch.
11. (a) One batch request is one turn, so 12 batches one after another. (b) Anthropic's batches are not eligible for zero data retention and are stored up to 29 days. (c) Plan B uses the live rate limit and competes with customers. Give it a small share.
12. Open. A good answer has most of: 40,000 live at 250 a minute is 160 minutes, so the last moment is about 03:10 with 10 minutes of margin; send at 23:00; check empty texts first and send one request live; ids from the product number; one batch would fit the limits, several smaller ones give partial results; join by id over what was asked; invalid ones to a fix list, others live; a ledger row before sending; log sent, ended, the four counts and cached tokens; a test with a batch that never ends. Wrong if it counts on the batch being done within an hour.
