# Exam result: 3-transformer/positional-encoding

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only
Score: 10 right, 2 partly, 0 wrong of 12. Pass (mark: 10 right, none wrong on 1, 4, 7).

1. The shuffle: right.
2. By hand: right.
3. One back: right.
4. The count: right.
5. The formula: right. The numbers match the rubric, but the answer read "1 per word" as one full turn. The lesson did not say the unit.
6. Distance: right.
7. Longer than trained: partly. It said rows 600 to 1,023 were never reached, but "nearly all texts shorter" does not mean all. The lesson did not say what to expect of the early rows.
8. The clocks are safe: right.
9. After the first token: right.
10. Bag of words: right. It gave the two two-layer results to the wrong orders, because the lesson did not name them.
11. Trace: right.
12. The newest model: partly. It said the lesson cannot answer, but did not point to the model's configuration file or report. The lesson did not say to look there.

## Changed in the lesson

- Step 4: said that the turn per word is an angle, with 6.28 for a full turn.
- A learned table: added that early rows had plenty of practice, late rows little or none, and that the lesson has no number for "enough".
- The mask lets some order through: named the order for each two-layer result.
- In real models: added where to look up a model's positions and trained length.

The exam and rubric are unchanged.

## Outside claims checked against their sources

All five hold: the paper's statements and its 25.8 and 25.7 scores; the nanoGPT code and its assert; GPT-2's 1,024 positions of 768 numbers; the NoPE study's finding and scope; many current open models using RoPE (checked against the configurations recorded for the RoPE lesson, not fetched again).
