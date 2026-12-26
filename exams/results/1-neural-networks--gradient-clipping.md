# Exam result: Gradient clipping

Date: 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 6).

1. Right. All six values. The question did not say which slope belongs to which weight.
2. Right.
3. Partly. The long step and the flat ground were right; the remedy in the rubric was missing, because the question did not ask for it. The lesson did not say in words why the run cannot get back.
4. Right.
5. Right.
6. Right.
7. Right. One small arithmetic slip in the first number by norm.
8. Right.
9. Right.
10. Right.
11. Right.
12. Right: the lesson does not say, and no value was guessed.

## Changed after grading (not re-examined)

- Lesson: fixed a wrong number. After the spike, Adam's running average of squares is about 1,000, not a million.
- Lesson: the answer to the first prediction now says why the run cannot get back by itself.
- Exam: question 1 now names the slope of each weight; question 3 now asks what to do. Rubric unchanged.

## Sources checked

Five outside claims were opened at their sources and hold: PaLM's spikes and restart, the clip value of 1.0 (GPT-3 with Adam, PaLM, nanoGPT), PyTorch's default for a norm that is not finite and its single global norm, unscaling before clipping, and the 2013 paper on the necessary condition, the choice of the norm and of the limit.
