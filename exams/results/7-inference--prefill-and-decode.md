# Exam result: Prefill and decode

Date: 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 3 and 5).

1. Right.
2. Right.
3. Right.
4. Right.
5. Right.
6. Right. The learner noted that "no log line will tell you" seems to clash with the advice to print tokens per pass.
7. Right.
8. Right.
9. Partly. The time of the one-pass wait was missing; the prose did not give it.
10. Right. The lesson gives no figure for 2,000 tokens, and the rubric does not need one.
11. Right.
12. Partly. It said correctly that the lesson cannot tell, but did not say to measure it and to separate the queue and network from the prefill.

## Changed after grading (not re-examined)

- Lesson: "no log line" is now "no error".
- Lesson: the forty-readers paragraph now gives the 117 ms.
- Lesson: the 14% and 58% attention figures are now stated as full attention at this model's size. Mistral 7B uses a sliding window of 4,096 tokens and stays below 15%. Changed in the text and the interview answer.
- Exam: the rubric of question 10 says the same. Claims sheet: one row added.

## Sources checked

Opened and holding: the H100 memory bandwidth and FLOPS figures (NVIDIA), 990 and 295 (How to Scale Your Model), Mistral-7B-v0.1 parameter count and config, the vLLM chunked prefill text and setting, and the quotes from the PagedAttention and Splitwise papers. The config and the Mistral 7B paper showed the sliding window that the lesson had left out.
