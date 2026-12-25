# Exam: Prompt caching and semantic caching

Lessons the learner may read: `lessons/12-production/prompt-and-semantic-caching.md` and the catch-up cards `content/catchups/token-pricing.md`, `content/catchups/embedding.md` and `content/catchups/cosine-similarity.md`. Nothing else. The learner is a software engineer who has used web caches and never a model provider's cache.

Pass mark: 10 of 12 right, and none wrong on questions 1, 6 and 9.

## Questions

1. **Order it.** A prompt has, in this order: company rules (2,000 tokens, fixed), the user's name (10), a product manual (9,000, new every week), today's date (10), the question (50). (a) How many tokens can another user's request reuse today? (b) Give a better order and the number of tokens that all users can share. (c) Where does the mark go?
2. **The bill.** Input costs $2 per million, a 5-minute write $2.50, a read $0.10. A 10,000-token start is used 50 times, one minute apart. Ignore the rest of the prompt. (a) What does it cost with the cache? (b) Without it?
3. **Dearer after the release.** A team orders its prompt well, turns caching on, and the input bill rises by about a quarter. The usage shows many tokens written and none read. Give two different explanations and how you would tell them apart.
4. **The night shift.** During the day requests come every 20 seconds, at night every 12 minutes. The start lives for 5 minutes. (a) What happens at night? (b) Name two options and what each costs.
5. **The batch.** A job sends 200 requests at the same moment with the same new 20,000-token start. (a) How many writes do you expect, and why? (b) What do you change?
6. **Can it be wrong?** A manager says: "We switched on prompt caching, so now we must check whether customers get old answers." Answer them. For which cache would the worry be right?
7. **A safe number.** A colleague sets the semantic cache's threshold to 0.95 "so that only identical questions match". Use the lesson's example to answer. What would you add?
8. **The good report.** "Our semantic cache answers 60 of 1,000 questions, and only 6 of the 1,000 answers are wrong. That is a rate of 0.6%." What is the false-hit rate as the lesson defines it? Why does the difference matter?
9. **Switch it on?** A hit saves $0.01. A wrong answer costs about $2. On labelled traffic, one threshold gives 500 hits with 10 wrong. (a) What does it earn or lose? (b) What share of hits may be wrong before it loses money? (c) What do you do?
10. **Two customers.** "What is my current plan?" arrives from customer A and then from customer B, word for word. What does a plain semantic cache do? What does a prompt cache do? What should the design be?
11. **The new rule.** The refund rule changed this morning and the documents are updated. Some users still get the old rule, others the new one. The model is not at fault. Explain it and give a fix that lasts.
12. **How many hits?** A company plans a semantic cache for its bank's chat and asks: "What hit rate will we get at 0.8 with this embedding model?" What do you answer from this lesson? What would you do to find out?

## Rubric

1. (a) 2,000: the name differs. (b) Rules, manual, date, name, question: 11,010 shared today (11,000 if the date is placed after the name or not counted). (c) After the last part all users share: the date, or the manual. Right needs 2,000, the name behind the manual, and a mark before the changing parts.
2. (a) One write of 10,000 at $2.50 = $0.025, 49 reads at $0.10 = $0.049. Together $0.074. (b) 50 × $0.02 = $1.00. Each use restarts the lifetime, so it never expires. Right needs both.
3. Any two: something changes before the mark (compare the bytes of two requests); the mark is after a changing part (look at its place); the gaps are longer than the lifetime (plot the gaps); all requests start together (look at the send times). Right needs two causes and a check for each.
4. (a) Each request finds an expired start and pays the write price: 1.25 times normal input. (b) A 1-hour lifetime: a write costs 2 times input, then reads; turning caching off at night: normal price; or a request that keeps it warm, which costs a read each time. Right needs (a) and two options with a cost.
5. (a) Up to 200, because an entry can be read only after the first response has started. (b) Send one, wait for its first token, then the rest. Right needs both.
6. No: a prompt cache stores the model's work on the input. The model still reads the question and writes a new answer. A semantic cache returns stored answers and can serve old or wrong ones. Right needs both halves. Wrong if the learner says that a prompt cache returns stored replies.
7. "Restart a BX-200 locker" and "Restart a BX-210 locker" score 0.96 and need different answers. High similarity means the same topic. Add a guard: hits only when codes, numbers or names are the same. Labelled pairs are also needed. If identical questions are wanted, use an exact match. Right needs the example or its idea, and a guard.
8. 6 of 60 = 10% of hits. Divided by all questions, the rate looks small because most questions never touched the cache. Users who get a cached answer are wrong one time in ten, and the saving also comes only from hits. Right needs 10% and a reason.
9. (a) 500 × $0.01 = $5 saved, 10 × $2 = $20 lost: −$15. (b) 0.01 ÷ 2 = 0.5%; here it is 2%. (c) Do not switch it on like this: guards, a stricter threshold, fewer kinds of question, or run in shadow. Right needs (a) and (b).
10. The semantic cache returns A's plan to B: a similarity of 1, a wrong answer and a leak of personal data. The prompt cache reuses only the shared start and the model answers from B's data. Design: do not cache answers that depend on the user, or key the store by user; use the prompt cache for the fixed part. Right needs the leak and a design.
11. The semantic cache still holds answers made from the old document. Questions near a stored one get the old rule, others go to the model. Fix: store the document's version with each answer or in the key and drop it when it changes. A lifetime alone only limits how long it lasts. Right needs the cause and the version.
12. Right: the lesson cannot say. Its 57 texts are invented and few, it says that its counts do not show how often things happen for you, and thresholds from other models or data do not carry over. Find out by taking real questions, labelling pairs by whether one answer serves both, and running the cache in shadow with a count of false hits. Wrong if the learner quotes 3 of 57 or the 61.6% to 68.8% from the paper as a forecast.
