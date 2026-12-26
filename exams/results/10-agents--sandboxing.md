# Exam result: Long-running 3: sandboxing

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus the lesson's catch-up card).

**Score: 12 right, 0 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 1, 5 and 6).

1. One wall: right.
2. Count: right. The learner noted that the lesson did not name the two programs that read-only files stop.
3. Text or request: right.
4. Trace: right.
5. One host: right.
6. Later: right.
7. Docker: right.
8. Silent: right.
9. Host names: right.
10. Choose the box: right.
11. Two agents: right.
12. Not in the lesson: right. The job was not run, so there is no duration or result to give.

## Changed in the lesson

- Named the two programs that read-only files stop (`tidy`, `planter`).
- Step 4: "Two of them are missing" now says to fill the three blanks.
- GitHub job: says that `probe.py` and `program.py` go in `work/`.

## Outside claims checked

Claude Code's sandbox defaults, Codex's defaults, the Docker options, the workflow's action version, shell and runner statements, and the variables set by the Python image (none would trip the probe) agree with the sources opened on 2026-12-26.

The docker command, `probe.py` and the GitHub Actions job have still not been run. The page keeps saying so.

## Open

- Reasoned, not tested: with `--user` set, the probe's write to `/` is likely refused by file permissions even without `--read-only`, so the probe would not notice that this option was lost.
- Reasoned, not tested: the unknown program could leave `out/report.txt` as a link to another file, which `head` on the runner would then print.
