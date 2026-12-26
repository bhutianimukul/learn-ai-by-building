# Exam: Position 1, why order is invisible

Lessons the learner may read: `lessons/3-transformer/positional-encoding.md`, the lessons before it, `lessons/3-transformer/attention-the-idea.md` and `lessons/3-transformer/self-attention.md`, and the catch-up cards `content/catchups/dot-product.md`, `content/catchups/softmax.md` and `content/catchups/numpy-matmul.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 7.

## Questions

1. **The shuffle.** One head, no positions. You reorder the words before the last one. What happens to the scores, the shares and the result of the last word, and why?
2. **By hand.** A clock takes a quarter turn per word. (a) Give [right, up] for the positions 5 and 6. (b) What is their dot product? (c) What is the dot product of the positions 1 and 5, and why is that a problem?
3. **One back.** A word stands at position 2, with the hand `[0, −1]`. (a) Which hand must its query have to find the word before it? (b) Get it with the rule `[right, up]` → `[−up, right]`. (c) Where in the head does this rule live?
4. **The count.** A colleague writes the position as the number 0, 1, 2, 3 into queries and keys. (a) What goes wrong for `slept` in the lesson's sentence? (b) Why does it get worse in a long text? (c) Which property of clock hands avoids it?
5. **The formula.** Vectors have d = 6 numbers and the base is 10000. (a) How many clocks are there? (b) How far do the first and the second one turn per word? Write the second one as a power. (c) What is row 0?
6. **Distance.** For d = 4 the product of row 7 and row 8 is 1.54. What is the product of row 150 and row 151? What is it for the rows 40 and 42? Which rule do you use?
7. **Longer than trained.** A model has a learned table with 1,024 rows. Nearly all training texts were shorter than 600 tokens. What do you expect (a) at 500 tokens, (b) at 1,000 tokens, (c) at 1,100 tokens?
8. **The clocks are safe?** Somebody says: "Our model uses sinusoidal positions, so it works for texts of any length." What is true about this, and what is not?
9. **After the first token.** A model writes the first new token well and then nonsense. The results of earlier tokens are kept, and only the new token is computed. What do you check first, and which number do you expect for the tenth token?
10. **Bag of words?** "A GPT without positions cannot see order at all." Correct this, using the lesson's experiment with two layers. What about a model without a mask?
11. **Trace.** Text: `the cat tired slept`, with positions and the lesson's look-one-back head. (a) What are the four scores of `slept`? (b) Which word gets most of the share, and about how much? (c) What does `slept` collect, roughly? (d) What would the head from the self-attention lesson have collected instead, without positions?
12. **The newest model.** Which kind of positions does the largest model of a given vendor use today, and what is its base?

## Rubric

1. Scores depend only on what the words are, so each word keeps its score and its share. The shares move with their words. A sum does not depend on order, so the result is the same.
2. (a) Position 5: `[1, 0]`. Position 6: `[0, −1]`. (b) 0. (c) 1, the largest possible: both have the same hand, so no head can tell them apart. The clock repeats after four words.
3. (a) The hand of position 1, `[1, 0]`. (b) −up = 1, right = 0, so `[1, 0]`. (c) In W_Q, the query matrix. (Times 5 to make the best score win.)
4. (a) The position part adds 0, 3, 6, 9, so the scores are 0, 3, 9, 10, and `slept` looks at itself (0.73) and not at the cat. (b) The products grow with the position, about a million at 1,000, while word scores stay small. The latest word always wins. (c) They stay between −1 and 1, so a product of two hands adds at most 1.
5. (a) 3. (b) 1, and 1/10000^(2/6), about 0.046. (c) `[0, 1, 0, 1, 0, 1]`.
6. 1.54 and 0.58. Only the distance counts: one apart, two apart.
7. (a) Normal quality. (b) It runs, but these rows had little or no training, so quality is doubtful and there is no error. (c) There is no row: it stops with an error (or the text must be cut).
8. True: a row can be computed for any position. Not true: that the model works well there. It was never trained on such positions. The paper only says it "may" extrapolate. Measure at several lengths.
9. The position number of the new token: it probably starts at 0 again each time. The tenth token should have position 9 (counting from 0).
10. In one layer the last word sees a bag. But with the mask, `cat` sees `tired` only if it comes later than `tired`, and a second layer passes that on: `slept` differs between the two orders after two layers. Without a mask every word sees the same bag in every layer, so order stays invisible.
11. (a) −5, 0, 5, 0. (b) `tired`, about 0.987. (c) `[0.03, 3.95]`, a description. (d) `[3.24, 0.16]`.
12. The lesson cannot answer this. It says that many current open models turn queries and keys instead of adding positions, and names no vendor's newest model. A good answer says so and points to the model's own configuration file or report.
