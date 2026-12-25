---
id: latency-percentile
title: Latency and percentiles
lesson: 8-building/choosing-a-model~the-idea
check: 100 requests are timed. 95 of them finish within 2 seconds and the other 5 take longer. What is the p95 latency, in seconds?
answer: 2|2 seconds|2s|two
---
Latency is how long one request takes, from sending it to having the whole answer.

Requests do not all take the same time. Most are quick and a few are far slower, so one number has to be chosen with care.

- The **average** adds the times and divides. A few slow requests barely move it, so it hides them.
- A **percentile** is a rank. Sort the times. **p95** is the time that 95 of every 100 requests finish within. One request in twenty is slower than p95. **p50**, the median, is the time half of the requests finish within.

Example: nineteen requests take 1 second and one takes 5 seconds. The average is 1.2 seconds. One user in twenty waited 5.

People set limits on p95 or p99 because the slow requests are the ones users notice. A percentile needs many measurements. With only 20 timings you cannot pin p95 down, so report the slowest of the twenty and say that is what it is.
