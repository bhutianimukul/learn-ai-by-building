---
id: expected-value
title: Expected value
lesson: 8-building/is-this-worth-building~the-idea
check: A bet wins $10 one time in four and loses $2 the other three times. What is its expected value, in dollars?
answer: 1|$1|1.0|1.00|one
---
The expected value of something uncertain is its average result over many tries.

To work it out, multiply each possible result by how often it happens, then add them up.

Example: a coin game pays $4 on heads and takes $1 on tails. Heads and tails each come up half the time. The expected value of one toss is 0.5 × 4 − 0.5 × 1 = $1.50.

No single toss pays $1.50. Play 1,000 times and you end up with about $1,500. So the expected value says nothing about the next try. It says what a large number of tries adds up to, which is the right thing to ask of a feature that answers thousands of requests a month.

It hides one thing: how bad the bad case is. Two bets can have the same expected value, one losing a dollar now and then and the other losing everything once in a thousand tries.
