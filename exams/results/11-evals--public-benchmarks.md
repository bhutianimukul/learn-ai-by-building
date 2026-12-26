# Exam result: 11-evals/public-benchmarks

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass (mark: 10 of 12, none wrong on 4, 6 and 10).

1. Points to tasks: right
2. The chatty model: right
3. Four options or ten: right
4. All green: right
5. One red: right. The learner called it unclear: the reason for the rule stood only in a code check's message.
6. Same model, plus one point: right
7. Three hours alone: right
8. Compute a horizon: right
9. Whose average?: right. The answer did not say that version 2 gained on Django; the lesson showed this only in a code cell's table.
10. The trap: right
11. Marked as failed: right
12. Choose a model: right. The learner called it unclear: "which three facts" sounded like a fixed set that the lesson does not name.

## Changed

- Lesson, Step 3: says why one broken test is enough to fail a task.
- Lesson, Step 4: gives the Django counts for both versions and says who leads on the other tasks.
- Exam, question 12: now asks for any three facts. The rubric is unchanged.

## Outside claims checked at the source

- SWE-bench leaderboard data: the four scores in the table, the newest entry date, 359 and 364 for GPT 5.2 with every task result as in our copy, and the sentence on releases 1.x and 2.x. Held.
- SWE-bench Verified, item astropy__astropy-12907: the one-line repair, 2 fail-to-pass and 13 pass-to-pass tests. The two tests we left out do not reach the repaired function. Held.
- METR: 203 and 38 minutes, both ranges, the quoted sentences and the update date. Held.
- GSM8K harness settings, the MMLU-Pro marking code, its size and the corrected answers. Held.
- OpenAI's post of 23 February 2026 on no longer reporting SWE-bench Verified (59.4% of 138 problems, used in the catch-up card). Held.

The lesson says that the official SWE-bench program was not run and that 13 of the item's 15 tests were rebuilt.
