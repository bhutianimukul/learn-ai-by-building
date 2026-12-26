# Exam result: Entropy and cross-entropy

2026-12-26, zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 3, 5, 9).

| Q | Result | Note |
|---|---|---|
| 1 | right | 1, 2, 4 bits; 7; 1/128 |
| 2 | right | 1.5, 1.75, 0.25 bits. Reported that the example is not in the lesson; it is a new case by design |
| 3 | right | Swapped roles; 2.25 against 2 |
| 4 | right | 7.39; 2.89 bits; what is averaged |
| 5 | right | Entropy plus KL; memorising |
| 6 | right | Meets the rubric's shape. Did not connect "adding 1" with the loss of step 3 |
| 7 | right | 0.930, 0.551, 9.210 |
| 8 | right | Softmax twice; 0.408 |
| 9 | right | 10.8 nats; sure of wrong tokens |
| 10 | right | Same text, tokenizer and context; the 240 bits example |
| 11 | right | Gave no number, as the rubric asks |
| 12 | right | 3, 1.75, 2.625, 0.875, and world to text |

## Changed

- Lesson, Experiment 1: added that adding 1, as in step 3, gives 1.993 on the new sentence.
- Exam, question 2: says that the light is a new example, not from the lesson.

## Sources checked

Shannon (section 6), Deep Learning (section 3.13), PyTorch CrossEntropyLoss, Hugging Face perplexity and nanoGPT model.py. The claims checked against them hold.
