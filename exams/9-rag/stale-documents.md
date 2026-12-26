# Exam: Production 2: stale documents

Lessons the learner may read: `lessons/9-rag/stale-documents.md` and the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/python-comprehensions.md`. Nothing else. The learner has built a keyword search and a small RAG system in earlier lessons.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **The quick fix.** A user was quoted last year's refund limit. A teammate proposes: "Rank newer documents higher, then this cannot happen." (a) What is wrong with the idea? (b) What did the lesson measure for it on 30 questions, at 365 and at 90 days? (c) What do you do instead?
2. **Work it out.** The half-life is 90 days. Page A has 6.0 points for words and is 270 days old. Page B has 1.0 point and is from today. (a) Give both final scores. (b) Which leads? (c) What are they with a floor of 0.5?
3. **Four pages.** Today is 1 June 2026, and a review is due after 365 days. Give the status of each page: (a) updated January 2024, checked May 2026; (b) expires 2026-06-01; (c) replaced by a newer one, last checked May 2026; (d) updated and checked April 2025. Which of the four stay in the search?
4. **The migration.** On Saturday the wiki moved to a new server. On Monday users get old policies again, although the search has a recency boost. (a) What happened? (b) Would leaving out replaced pages have failed too? (c) Name two things that would catch this next time.
5. **BX-200.** With a half-life of 365 days, a question about the BX-200 gets the page for the BX-210. Explain with numbers from the lesson why, what the user would do wrong, and why this is worse than no result.
6. **The night job.** Your job removes replaced and expired pages. The import that fills `expires` breaks and writes 1970 everywhere. (a) What happens without protection? (b) What does the lesson add, and how does it decide? (c) Why does the job make a plan first? (d) What happens when the job runs twice?
7. **A good number.** A colleague reports: "With a half-life of 180 days and a floor of 0.5 we get 22 of 30, against 20 when replaced pages are left out and age is not weighed. Recency helps." Judge that, and say what the floor does show.
8. **Different documents.** You index a company handbook, a news feed and a chat channel. How do you treat age in each? What would you never do for all three at once?
9. **The trap.** In a real company, what share of wrong RAG answers comes from stale documents, and which half-life is best for a legal department? Answer, or say precisely why you cannot and how you would find out.
10. **January.** A lawyer asks: "What was the refund limit on 15 January 2026?" (a) Why can the search after the night job not answer? (b) What do you store to answer it? (c) What does the lesson's function return for this day, and for 2 March 2026?
11. **Add or multiply.** A teammate copies an example that adds freshness (between 0 and 1) to a cosine score. (a) What can go wrong? (b) What can go wrong with multiplying a cosine?
12. **Follow one change.** At 10:00 the refund limit changes from 40 to 50 euros in the wiki. List the places where "40" can still reach a user after 10:00, and one thing to do about each. Name at least four.

## Rubric

1. (a) Old is not wrong: pages that are old and right are pushed down too, and freshness knows nothing about the question. (b) 18 without dates, 20 at 365 days (four repaired, two broken), 14 at 90 days. (c) Record that the page was replaced and leave it out; use age gently, if at all, and measure.
2. (a) 270 days are three half-lives, so 0.125: A has 0.75, B has 1.0. (b) B. (c) The weight of A is 0.5 + 0.5 × 0.125 = 0.5625, so A has 3.375 and B 1.0, and A leads.
3. (a) current, because it was checked. (b) expired: `expires` is the first day on which it no longer holds. (c) replaced, whatever the check says. (d) review due. (a) and (d) stay.
4. (a) Every page got the same `updated` date, so the boost does nothing, and old and new pages tie as before. (b) No, `replaced_by` does not come from a clock. (c) Count the distinct dates, and keep version questions in the test set. Bonus: store `checked` or `valid_from` as own fields.
5. The BX-200 page is 468 days old and keeps about 0.41 of its points, the BX-210 page is 125 days old and keeps about 0.79. So 4.94 becomes 2.03 and 3.46 becomes 2.73. The user would hold the button for 25 seconds instead of 10. A wrong page reads like a right one, while no result is noticed. The key point is that the older page is correct; exact scores are not required.
6. (a) Every page counts as expired and the search is empty. (b) A brake: when the plan removes more than a share of all pages (20% here), it raises an error and removes nothing, and a person looks. (c) So that it can be read, tested and run as a dry run. (d) Nothing more happens, the job is idempotent.
7. Weak. The two extra questions had nothing to do with stale pages: the right page happened to be newer than its rival. Two of 30 is too few. What the floor does show is that the result is no longer sensitive to the half-life (20 to 22, against 21 down to 8).
8. Per kind of document: the handbook hardly at all, or with a long half-life and a floor, plus `replaced_by`; news and chat with a short one. Never one half-life for everything.
9. Not taught, and the learner should say so. The lesson has 25 invented pages and 30 questions and names no share for real companies and no best value. To find out: label a sample of wrong answers by cause, count prompts that held replaced or overdue pages, and test half-lives on labelled questions of that department.
10. (a) The old version is out of the index. (b) Every version with the time in which it held, best as its own field `valid_from`. (c) The 2024 policy for 15 January, the new policy for 2 March, which is its first day.
11. (a) Good and bad cosines lie close together, so up to 1 point for freshness decides everything. Scale it down and look at both numbers. (b) A negative cosine times a small number goes up.
12. Any four, each with a measure: the index until the next sync (sync per edit), the answer cache (store source ids and versions, drop on change), the conversation (an earlier answer is still in the messages), other pages that quote 40 euros (search for the old value), an old version not marked as replaced.
