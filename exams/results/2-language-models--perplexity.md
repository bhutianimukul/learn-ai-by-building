# Exam result: Perplexity

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 1, 4 and 9).

| Question | Score | Note |
|---|---|---|
| 1. By hand | right | 4, and the logs are what is averaged |
| 2. Say it in words | right | |
| 3. From the log | right | hedged on the healthy start, which the lesson did not say |
| 4. Two workers | right | 2.83, sums and counts; noted that Step 3 and the bold rule seemed to differ |
| 5. Too good | right | |
| 6. Which one ships? | right | |
| 7. Two papers | right | |
| 8. Same model, two numbers | right | |
| 9. The trap | right | says the lesson gives no such number |
| 10. Is it real? | right | |
| 11. The alarm | right | padding and tokenizer, each with a check |
| 12. Cumulative trace | right | noted that the third output of `forward` was not explained |

## What was changed

- Lesson, "It is the loss, with the log undone": a training run that starts near the knows-nothing level has started well.
- Lesson, Step 2: says what `forward(net, context)[2]` is.
- Lesson, Step 3: says why returning a perplexity and a count still follows the rule of passing sums and counts.
- Exam: no change. Question 9 is a trap, and "the lesson does not say" is the expected answer.

## Source check

Opened the textbook chapter, the Hugging Face guide and Bengio's paper. Confirmed: the definition and the three-colour example (1.89); the Wall Street Journal figures (962, 170, 109) and the quoted warnings on test text, vocabularies and task performance; 19.44 against 16.44 for GPT-2 Large; the statements on BERT and tokenization; the differences of about 24% and 8%. No claim needed correcting.
