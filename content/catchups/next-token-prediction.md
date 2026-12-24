---
id: next-token-prediction
title: Next-token prediction
lesson: 0-start/what-an-llm-is~the-idea
check: A model has read "the cat sat on the". Does it output one word, or a probability for every token it knows?
answer: probability|probabilities|every|all
---
A language model does one thing: given the tokens so far, it gives every token in its vocabulary a probability of coming next. To write, it picks one, adds it to the end and runs again.

After `the cat sat on the`, a model might say `mat` 40%, `floor` 15%, `sofa` 8%, and a tiny probability for everything else. It never outputs letters or words directly, only a choice among its tokens.

That is why the token list matters. The model can only read and write the pieces its tokenizer defines.
