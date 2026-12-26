# Exam: An MLP language model

Lessons the learner may read: `lessons/2-language-models/mlp-language-model.md` and the catch-up cards `content/catchups/embedding.md`, `content/catchups/softmax.md`, `content/catchups/neuron.md` and `content/catchups/training-vs-inference.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **By hand.** Write the examples of the name `ana` with three letters of context. How many are there, and why does the last one have the end as its answer?
2. **Never seen.** The training names hold `dos` and `mus` but never `mos`. What does a three-letter count table say after `mos`, and what does the trained network say? Explain what the network has that the table lacks. Would a two-letter table manage?
3. **Counting numbers.** You build the same design with 30 symbols, 4 numbers for each, 2 symbols of context and 10 hidden neurons (biases included). How many numbers does it have? What happens to the count if you look one symbol further back?
4. **One step.** The network trains on "after `..n` came `i`". Which rows of the embedding table move, and which do not? What is the blame at the output for `i` and for the other symbols? Some lookup tables are only ever read. Is the embedding table one of them?
5. **A colleague saves time** by removing tanh, "because the number of weights stays the same". What did the lesson measure, and what kind of rule can the model no longer express? Use `ill`.
6. **A tidy-up.** Someone sorts the context letters so that `len` and `nel` share a cache entry. The loss goes to 2.135, worse than the table that looks one letter back. Why? What in the design had carried the order?
7. **The slope test.** You check hand-written slopes by nudging. `O` agrees, `H` and `E` do not. Where do you look, and what was the bug in the lesson? Why is `nin` a better test context than `mos`?
8. **Reporting.** Your network beats the count tables by 1.778 to 2.326 (add-one smoothing, three back), with one random start. List what the lesson would make you change before you publish that.
9. **The trap.** How much lower would this network's loss get if you trained it on real English words instead of made-up names? Answer, or explain what the lesson lets you say and how you would find out.
10. **Not the same number.** You train 20 passes on your laptop with a fixed seed and get 1.690. CI trains the same code and gets 1.702, and your exact test fails. What is going on, and what should the test look like? Would you expect the same trouble after one pass?
11. **Mixing.** A mix of 70% network and 30% table reached 1.761. (a) How is the mix computed for one letter, and why do the shares add up to 1? (b) Why can it beat both? (c) What does it cost in production?
12. **Cumulative trace.** Follow one training example, `nil` then `a`, through the whole model and back: what is looked up, the sizes at each stage, how the loss is made, and how each of the three tables is changed. Then say how the finished model writes a name, and how you grade it.

## Rubric

1. `...`→`a`, `..a`→`n`, `.an`→`a`, `ana`→end: 4 examples (3 letters plus the end). The end is predicted so that the model can learn when to stop. Right needs the four pairs.
2. The table has no such row: every symbol gets the same 5% (loss 2.996). The network says the end with about 65%. It reuses the rows of `m`, `o`, `s` and the shared weights, trained in other names. A two-letter table would manage, because it has seen `os`, by forgetting the `m`. Right needs the sharing.
3. Embedding 30 × 4 = 120. Hidden 10 × (2 × 4 + 1) = 90. Output 30 × (10 + 1) = 330. Total 540. One symbol further back adds 4 weights for each hidden neuron: 40. A table would need 30 times as many rows.
4. The rows of `.` (it stands in two places) and `n` move. All others stay. Blame is `p − y`: `p − 1` for `i` and `p` for each other symbol. The slopes run back through the output and hidden layers into the rows, so the table is trained like any other weight. Partly right if only `n` is named.
5. 1.925 against 1.778, worse than the best table (1.864), and still about 1.85 after 20 passes. It cannot express "this and that": each letter only adds its points. After `ill` there is always a vowel, which takes "an `l` now and an `l` before". With tanh `e` or `i` get 92%, without it 39%.
6. The model no longer knows which letter came last, the most useful one. In the design each place has its own weights, because the rows are joined in order. Sorting (or adding the rows up) loses that.
7. Between `O` and `H` on the way back: the slope of tanh, `1 − h²`, was missing. In `nin` one letter stands in two places, so its row must receive both slopes. Code that overwrites instead of adding passes on `mos` and fails on `nin`.
8. Give the tables their best smoothing (best tables: 1.972, 1.864, 2.079), compare with the best table and not the weakest, run several random starts (the others gave 1.819 to 1.833), and test on names that no choice has touched (1.765 against 1.856 there). Three of the four are enough.
9. Right: the lesson does not say. Its data is 800 made-up names with 20 symbols. Losses on other symbols and text cannot be compared. It can say how to find out: train and compare with count tables on the same held-out text. Wrong if a number is given.
10. Tiny rounding differences between machines grow over 113,260 steps: a change in the 15th digit of one weight moved the loss in its second decimal place. Test for a range. After one pass the difference was not visible.
11. (a) 0.7 × the network's probability + 0.3 × the table's, for the letter that came. The shares add up to 1 so that the mix is again a list of probabilities that adds up to 1. (b) They are wrong in different places, and the average is rarely as wrong as the worse one. (c) Two models to run and maintain.
12. Ids of `n`, `i`, `l` → 3 rows of 3 → 9 joined numbers (and the 1 for the bias) → 16 hidden values with tanh → 20 scores → softmax → 20 probabilities. Loss = −log of the probability of `a`. Back: `p − y`, through `O`, times `1 − h²`, through `H`, to nine slopes, three for each looked-up row. Every number moves by rate × slope against the slope, with the rate falling from 0.1 to 0.01. Writing: start with three dots, draw a letter from the probabilities, shift the window, stop at the dot. Grade: average −log(p) on held-out names (1.778), next to the best tables. Right needs sizes 9, 16, 20, the blame, and the update of the embedding rows.
