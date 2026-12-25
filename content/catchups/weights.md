---
id: weights
title: Weights
lesson: 0-start/training-vs-inference~life-one-training-writes-the-numbers
check: A weights file holds 100 million numbers and each takes 2 bytes. About how many megabytes is the file?
answer: 200|200 mb|200mb|about 200|200 megabytes
---
The weights of a model are the numbers inside it that training set. They are also called parameters. Saved to disk they are one large file, and that file is the model: the program that runs it is small and has no knowledge of its own.

The model named SmolLM2-135M has 134,515,008 weights. Stored at 2 bytes each, they make a file of about 269 MB. While the model is being used, the weights are read and never written.
