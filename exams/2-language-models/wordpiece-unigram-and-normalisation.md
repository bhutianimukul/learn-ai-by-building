# Exam: WordPiece, Unigram, normalisation and pre-tokenization

Lessons the learner may read: `lessons/2-language-models/wordpiece-unigram-and-normalisation.md` and the catch-up card `content/catchups/bytes-and-unicode.md`. Nothing else. The learner is an engineer who has never opened a tokenizer.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **First merge.** In a new word list the pair `a`+`b` occurs 30 times, `a` occurs 60 times and `b` 50 times. The pair `q`+`x` occurs 4 times, `q` 4 times and `x` 10 times. Which pair does BPE merge first, which does WordPiece, and what are the two WordPiece scores?
2. **Lost before the search.** A bank's search uses an uncased, accent-stripping embedding model. Users complain that `कुल` (total) finds pages about `कल` (tomorrow). A colleague wants to add a reranking rule in the search code that prefers the exact word, using only the vectors. Will it work? Explain with the stage at fault, and give two things that would help.
3. **Cut it by hand.** A WordPiece vocabulary holds `pl`, `play`, `p`, `##l`, `##a`, `##y`, `##ay`, `##ing`, `##i`, `##n`. Cut `playing`, `plain` and `plays`.
4. **Best total.** Unigram scores: `re` −4, `do` −4, `red` −5, `o` −3, `r` −3, `e` −2, `d` −3. Give the total of every split of `redo` that uses only these pieces, and the cut Unigram makes.
5. **Emoji tickets.** A classifier built on a WordPiece model treats `refund😡` and `cancel😡` alike. The emoji has no piece in its vocabulary, and the splitter keeps it attached to the word. What does the model receive for each? What would a byte-level BPE have done?
6. **The wrong number.** A pipeline applies NFKC to all documents "to be safe" and stores only the result. An engineer later reads that a tank holds `103` litres, while the PDF says `10³`. Explain, and give the lesson's habit. Why did no test fail?
7. **Same word, two counts.** Two screens show `café`. One is stored as 4 characters, the other as 5. What are the two forms called, what differs in a tokenizer without a normaliser, and which form do you apply on entry?
8. **Popular but useless.** In the lesson, `ug` occurs 20 times in the word list. What does it cost Unigram to remove it, why, and what does BPE do with the same pair?
9. **The trap.** What minimum count and what exact merge rule did Google use to train BERT's original vocabulary? Answer, or say precisely what the lesson lets you say.
10. **Random cuts.** `▁unhelpful` has 27 cuts with the T5 slice. What is the chance of the best one with α = 0 and with α = 1? When would you draw a random cut, and when never?
11. **Can it write?** Why can BERT's pieces not be turned back into the original text, while SentencePiece promises a lossless result? What is the limit of that promise?
12. **Cumulative trace.** A user types `Résumé 🙂` into a search box over an all-MiniLM-L6-v2 index. Trace the text through the three stages until each piece has become an id (leave out any special markers, and give the ids the lesson states). Say what is lost at each stage, and what the index can no longer tell apart. (The emoji stands alone after a space. Assume it has no piece.)

## Rubric

1. BPE: `a`+`b` (30 against 4). WordPiece: `q`+`x`, with 4 / (4 × 10) = 0.1 against 30 / (60 × 50) = 0.01.
2. No. Normalisation deleted the vowel sign (category Mn) before the model, so both words give the same tokens and the same vector. Nothing computed from the vectors can separate them. Helps: a model whose tokenizer keeps the marks (the lesson mentions Google's advice for cased models in non-Latin alphabets), and keyword search on the original text. Wrong if it blames the search code or says training more would fix it with the same tokenizer.
3. `playing` → `play ##ing`. `plain` → `pl ##a ##i ##n`. `plays` → `[UNK]`, because `##s` has no piece, so the whole word is lost.
4. `re do` = −8. `red o` = −8. `r e do` = −9. `re d o` = −10. `r e d o` = −11. Two cuts tie at −8: `re do` and `red o`. Full marks for all five totals and for saying it is a tie that the scores do not decide.
5. Both become the single token `[UNK]`, so the model gets identical input. The known letters are lost too. A byte-level BPE spells unknown characters in bytes: more tokens, no lost text.
6. NFKC turned the raised 3 into an ordinary 3. It changes the text itself, and raises no error, so every later stage worked on a valid but wrong string. Habit: keep the original, clean a copy for search. The Unicode standard warns against applying the K forms blindly.
7. NFC (joined, 4) and NFD (taken apart, 5). The strings differ, so the tokens and the count can differ, and exact matches and caches miss. Apply NFC on entry.
8. Zero. Every word that contains it has a better split without it (whole words or `hug`). BPE merges it first, because it looks only at frequency.
9. The lesson cannot answer: Google never released the training code. The score "pair count divided by the product of the halves" is a public reconstruction. The encoding rule (greedy longest match first) is documented in BERT's code. Wrong if a number or a certain rule is given.
10. 3.7% (1/27) and 94.1%. Random cuts are for training, as noise that makes the model depend less on one cut. Never when using a trained model: the same prompt would give different ids.
11. BERT's splitter drops spaces and its normaliser drops case and accents. SentencePiece keeps a space as the character `▁`, so joining gives the text back. The limit: it gives back the text after normalisation, so `2⁵` that became `25` stays `25`.
12. Clean: `resume 🙂` (capital and accents gone). Split: `resume` and `🙂` (the space itself is not recorded). Cut: `resume` → one piece, id 13746; `🙂` → `[UNK]`. Then ids go to the model. The index can no longer tell `Résumé` from `resume`, nor this emoji from any other character without a piece.
