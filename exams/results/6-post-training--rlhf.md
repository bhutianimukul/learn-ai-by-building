# Exam result: RLHF

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only. Graded against the rubric in `exams/6-post-training/rlhf.md`.

**Score: 10 right, 2 partly, 0 wrong, of 12. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

The learner did not get the text of the card `openai-sycophancy-rollback`, because the card file it was given was empty by mistake. Question 11 is judged on what the lesson's own text teaches, not on the card's parts of the rubric (no evaluation tracked the behaviour, the testers' feeling lost against the numbers, a flattery check that can block a release).

1. Right.
2. Right.
3. Right. The final weight of `hope` appears only in the cell's output, not in the text.
4. Right.
5. Right.
6. Right.
7. Right.
8. Right.
9. Right. The learner said the lesson cannot answer it and gave no number.
10. Partly. Split by prompt was right. The number of pairs for 5 answers was reported as not stated.
11. Right, on the lesson's text alone.
12. Partly. The numbers were right. The direction was not stated, because the lesson did not say what `nudge` does.

## Changed after the exam

- Question 10: "Go deeper" now says that every two answers of a ranking make one pair.
- Question 12: Step 3 now says what `nudge` does with a push above and below 0.
- Sources: the lesson's author had been the only one to check its claims. Checked again: the InstructGPT figures and quotes, the OpenAI account of the reward signal, the Gao sentence on over-optimisation (abstract only), what `git reset --soft` and `--hard` do, and the formula for the best leashed writer. All held. The claims sheet now cites the last two.
- The new wording was not retested with a learner. No code was run.
