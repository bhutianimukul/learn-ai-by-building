# Exam result: Tokenization: build BPE

Run on 2026-12-25. Learner: a small-model agent that read only the lesson and its two catch-up cards. Grader: the orchestrator, against the rubric in `exams/2-language-models/tokenization-bpe.md`.

**Score: 10 right, 2 partly right, 0 wrong. Pass** (mark: 10 of 12 right, none wrong on 1, 4 and 10).

| # | Result | Note |
|---|---|---|
| 1 Trace | Right | Bytes, merges replayed in order, ids only reach the model. Stopped correctly at "which merges Claude uses is not published". |
| 2 Teammate's claim | Right | Rejected the words-to-tokens rule, cited Hindi and code, said count with the vendor's counter and leave a margin. |
| 3 Bug report | Right | Split character across tokens; buffer bytes until whole. |
| 4 By hand | Right | `hi! hi`, `[256, 32, 257]`, 258, with working. |
| 5 Finance | Right | New tokenizer, about 30 percent more tokens; re-count under both model ids. |
| 6 Shortcut | Right | Not sound; use the counting endpoint for the exact model. |
| 7 Next year's emoji | Partly | Byte-level half right. For the word-level half it answered "not taught". **Lesson gap:** the lesson never said what a word tokenizer does with an unknown word. Fixed: a paragraph on the "unknown" token in "Why not just letters, or just words?". |
| 8 Asking for code | Right | Token ids, runs of spaces, the Codex whitespace tokens. |
| 9 Two teams | Right | No; the tie-break changes the merges; share the file, not a description. |
| 10 The trap | Right | Refused to give a number and said how to find out. |
| 11 One space | Right | Split rule, toy tokenizer result and the strawberry example. |
| 12 Design decision | Partly | Cost and context right. It could not name "choose a model whose tokenizer suits the language". **Two causes:** the learner was not given the case-study cards, which live outside the lesson file, and the lesson's own advice list did not state the option. Fixed both: the advice list now states it, and learners now also read the lesson's cards. |

Every answer cited the section it came from, and each "not taught" was accurate, so there is no sign the learner used outside knowledge.

Re-run after the fixes: pending (next exam round).
