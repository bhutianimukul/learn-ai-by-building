# Exam result: WordPiece, Unigram, normalisation and pre-tokenization

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up card).

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

1. First merge: right.
2. Lost before the search: right.
3. Cut it by hand: right.
4. Best total: right. All five totals and the tie. The lesson gave no tie rule.
5. Emoji tickets: right.
6. The wrong number: right.
7. Same word, two counts: right.
8. Popular but useless: right.
9. The trap: right.
10. Random cuts: right.
11. Can it write?: partly right. It gave the lost spaces and the limit of the promise, but not the lost capitals and accents. The section it used named only spaces.
12. Cumulative trace: right.

## Changed

- Lesson, The idea: one sentence on ties between splits and how the step 3 code breaks them.
- Lesson, pre-tokenization: BERT's cleaning also drops capitals and accents before the split.
- Exam, question 12: special markers are left out, and the ids asked for are the ones the lesson states.

## Outside claims checked

Confirmed against their sources: SentencePiece's default NFKC variant and lossless detokenization; BERT's notes on accent markers and the multilingual models; the Hugging Face course on WordPiece's unreleased trainer, the Unigram model list and the three splitters; Kudo's training loop and reported gains; the Unicode warning on the K forms.
