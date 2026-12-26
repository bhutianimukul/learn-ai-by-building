# Exam result: Encoders: BERT and masked language models

Date: 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly, 0 wrong. Pass** (pass mark 10 of 12, none wrong on questions 2, 3 and 9).

1. Right.
2. Partly. The answer explained the lesson's pair `n_len` and `n_lan` and never said what an encoder gives for `s_nin` and `s_nun`. A slip in applying it.
3. Right.
4. Right.
5. Right.
6. Right.
7. Right.
8. Right.
9. Right.
10. Right.
11. Right.
12. Right. All that the rubric requires was there. The answer also said that nothing is masked when the model is used, although `_` is read as the mask token: the lesson did not say so.

## What was changed

- Lesson, Play: says that the model reads `_` as the mask token.
- Lesson, Step 1: says that the two heads read the allowed places and that what they read becomes the 20 probabilities.
- Lesson, Step 2: says what one training step does, what `0.1` is and which loss is returned.
- Exam, question 1: "And the token `v`?" now reads "And where may the token `v` look?"

The rubric is unchanged.

## Outside claims checked

Confirmed against the sources: the comparison of masking rules (BERT paper, table 8); the FineWeb-Edu cost figures; ModernBERT's 2 trillion tokens and 8,192-token length; the download count and 512-token limit on the model card; BERT's sizes, masking rule and `[CLS]` footnote.
