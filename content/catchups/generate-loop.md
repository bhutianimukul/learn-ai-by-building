---
id: generate-loop
title: The generate loop
lesson: 0-start/run-a-tiny-model~the-loop-is-your-code
check: A model is asked to write 20 tokens. How many times is the model called?
answer: 20|twenty
---
A language model does not write text. One call gives one list of probabilities for the next token. The text comes from a loop around the model, and the loop is ordinary code.

1. Call the model with all the tokens so far.
2. Pick one token: the most likely one (greedy), or a random one weighted by the probabilities (sampled).
3. Add it to the end of the tokens.
4. Stop if it was the end token or the length limit is reached. Otherwise go back to 1.

After `Once upon a time` a small story model gives `,` about 80%. The loop picks `,`, appends it, and calls the model again with five tokens instead of four. The model keeps nothing between calls. All it knows is the text the loop sends back.
