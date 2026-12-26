# Exam result: Caching inside the loop

## Round 2

Date: 2026-12-26. A new zero-knowledge learner, lesson only, after the repairs below.

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 9).

1. Right.
2. Right.
3. Right. Called "thirteen times" missing from the lesson. It follows from the lesson's numbers: turn 6 after the break costs $0.18, turn 5 $0.0138.
4. Right. Inferred turn 7 for Engineer A from the exact-start rule.
5. Right.
6. Right.
7. Right.
8. Right.
9. Right.
10. Right.
11. Right.
12. Right.

Changed: the last sentence of question 7 was unclear and now asks which of the four needs more data, and what data. The lesson is unchanged.

## Round 1: failed

Date: 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 9 right, 3 partly, 0 wrong. Fail.**

1. Right.
2. Right.
3. Partly. Gave one remedy. The lesson did not set out the second choice.
4. Partly. Chose C and gave the reason against B, but said turn 7 reads about 16,000 for B. It reads 33,000. The lesson showed that number only in a failing check.
5. Right.
6. Right.
7. Right.
8. Right.
9. Partly. Listed all parts of the one-time cost but could not say which one people forget. The question asked for something the lesson does not say.
10. Right.
11. Right. Gave no measured number.
12. Right.

### Changed after round 1

- Lesson: after a break there are two choices, each with its bill.
- Lesson: a note that moves on every turn leaves turn 7 reading 33,000.
- Lesson: the `CLAUDE.md` row says the old text stays. One missing word added under the 20-position exercise.
- Exam: question 3 asks for the two choices, question 9 (b) for the parts of the cost and their prices. In the rubric for 3, "compact at the break" is replaced by paying for the rewrite, because the lesson says compaction after a break is dear.
- Claims sheet: the flag order of `codex exec resume` is confirmed, and the moving note is added.

## Checked against the sources (round 1)

- Codex source: `codex exec resume --last --json` with a prompt parses as the lesson writes it.
- Claude Code documentation: what each action does to the cache, and the two lifetimes.
- Anthropic's caching guide: the 20 positions, the 15 and 35 block example, the run of tool calls, the prices and the 512 token minimum.
- OpenAI's caching guide: 30 minutes, 1.25 times, 0.05 on `gpt-6.2-sol`, 1,024 tokens.
- The Claude Code team's post of 30 April 2026: the Haiku example, plan mode, the alerts, and the quotes on the wild card.

All held. The quotes from OpenAI's post on the Codex loop were not opened again. The script for the lesson's numbers ran without error. The code cells on the page were not run.
