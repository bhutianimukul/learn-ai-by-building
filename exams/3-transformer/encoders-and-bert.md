# Exam: Encoders: BERT and masked language models

Lessons the learner may read: `lessons/3-transformer/encoders-and-bert.md` and the catch-up cards `content/catchups/softmax.md`, `content/catchups/token.md` and `content/catchups/training-vs-inference.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 9.

## Questions

1. **By hand.** The input is `. v u _ e PAD PAD`, places 0 to 6. At which places may the blank look in a GPT-style model, and at which in an encoder? And where may the token `v` look?
2. **Same answer.** A left-to-right model gives exactly the same probabilities for the blank in `s_nin` and in `s_nun`. Is that a bug? What does an encoder do with the two?
3. **Too good to be true.** A colleague trains an encoder. After 1,000 steps the loss is 0.24, better than last month's model after 20,000. What do you suspect, what do you look at first, and what did the lesson's version of this score on real blanks?
4. **Fewer lessons per page.** One text has 200 tokens. At about how many places does a GPT get a loss in one pass, and at how many a BERT? Why does BERT not simply take the loss at all places?
5. **Three fates.** Among 10,000 tokens, how many are chosen by BERT's rule, and what happens to them? Why is not every chosen token replaced by the mask token? How much did this rule matter in the paper?
6. **The form filler.** A product hides all the names in a letter and lets a masked language model fill them in one pass. The letter begins "Dear Anna" and ends "Thank you, Paul", although both should be the same person. Explain it with the lesson's experiment. What helps, and what does it cost?
7. **Batch trouble.** A classifier gives another label for the same message when it is processed together with a very long one. What is the likely cause, and how do you check it?
8. **Choosing.** Decide between an encoder and a GPT-style model, with a reason: (a) mark every amount of money in 30 million invoices, with 5,000 labelled ones; (b) answer customers' mails; (c) sort mails by a list of labels that changes every week, without labelled examples.
9. **The trap.** How accurate would BERT be on your company's support tickets? Answer, or explain what the lesson lets you say.
10. **"A GPT cannot see the right side."** Correct this sentence. Describe two ways in which a left-to-right model can use the text after a blank, and what the first one cost in the lesson.
11. **No cache.** Why can a GPT keep its earlier work when a token is added, and an encoder not? For which jobs does this not matter?
12. **Cumulative trace.** Follow the name `nilen` through one training step of the small encoder, and then follow `n_len` through its use: what is hidden, who looks where, what the heads give, where the loss is computed, what comes out. Say at each stage what a GPT would do differently.

## Rubric

1. The blank is at place 3. GPT: 0, 1, 2, 3. Encoder: 0 to 4. `v` is at place 1: GPT 0 and 1, encoder 0 to 4. Nobody looks at places 5 and 6 (padding). Right needs the padding left out.
2. No bug: up to the blank both texts are the same, and the letters after it are hidden. The encoder reads the vowel on the right: e or i for the first, a, o or u for the second.
3. The answer is probably still in the input, so the model copies. Look at one example exactly as it enters the model. In the lesson: perplexity 25 on real blanks, worse than knowing nothing (20).
4. GPT: about 200 (every place, or 199). BERT: about 30 (15%). At places that are not hidden the token itself stands in the input, so guessing it teaches nothing.
5. About 1,500 chosen: about 1,200 become the mask, 150 a random token, 150 stay. In use there are no mask tokens; with the rule any ordinary place may be a question, so the model cannot be careless there. Effect: small after full fine-tuning (83.6% to 84.4% over all variants), larger when the outputs are used as they are (94.9 against 94.0).
6. In one pass each blank is answered alone; no blank knows what the others will get. In the lesson 44% of the names mixed the vowels. Filling one by one, reading what was filled before, gave 2.7%, at one full pass for each blank. (A model that writes is also a valid suggestion.)
7. Padding is not hidden, so the short message reads the filler. Run the message alone and in a batch and compare the outputs.
8. (a) Encoder: a label for each token with both sides in view, one cheap pass, labelled examples exist. (b) GPT-style: it has to write. (c) GPT-style with a prompt: no labels, changing list. Two right with reasons is partly right.
9. Right: the lesson does not say. Its scores are for made-up names and a few quoted benchmarks. One would label some tickets, fine-tune, and measure on held-out ones next to a prompt with a large model. Wrong if a number is given.
10. While predicting a place it does not see what follows, but (1) one can put in every candidate and let it grade the whole text: 42.9% right instead of 24.2%, at 141 predictions for each blank; (2) one can give the text with the gap first and ask for the word afterwards, so that everything lies to the left. The question is the cost.
11. In a GPT earlier tokens cannot see the new one, so their keys and values stay valid. In an encoder every token sees every other, so all outputs change. It does not matter where the text is complete and is read once: labels, tags, search vectors, reranking.
12. Training: ids with the start and end mark → one letter is chosen, remembered and replaced by the mask → the blank looks at all places (not padding) with two heads → what they read becomes 20 scores and probabilities → loss = −log of the probability of the hidden letter, only at the blank → all weights move. Use: same way, no loss, e or i 100%. A GPT: no mask token, only the past visible, a loss at every place, the last place is used, and it is run again for each new token. Right needs the mask, the visibility, the loss at the blank, and two differences.
