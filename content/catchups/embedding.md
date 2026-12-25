---
id: embedding
title: Embedding
lesson: 0-start/embeddings-map~from-toy-to-real
check: Two texts mean nearly the same thing. Does a good embedding model put their vectors close together or far apart?
answer: close|close together|near|nearby|together|closer
---
An embedding is a list of numbers that a model produces for a piece of text, placed so that texts with similar meaning get lists that point in similar directions. "How similar" is then one number you can compute: the cosine similarity of the two lists. The model that makes embeddings is a different model from the one you chat with: text goes in, one list of numbers comes out.

A small real model gives every text 384 numbers. With it, `The bank approved my loan.` and `She asked a lender for money to buy a house.` score about 0.48, though they share no word that carries meaning. `The bank approved my loan.` and `The weather is lovely today.` score about 0.04.

Three things to keep in mind:

- The numbers are learned from data, so they are only as good as that data. "Similar" means "about the same thing", not "agrees": with the same model, `I love this movie.` and `I do not love this movie.` score about 0.70.
- A vector can only be compared with vectors from the same model.
- The same word is used for the vector a language model stores for a single token. The idea is the same: a learned position.
