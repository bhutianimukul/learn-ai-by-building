---
id: open-weights
title: Open weights, open source and closed
lesson: 0-start/kinds-of-models~open-and-closed
check: You can download a model's weights file, but its training data and code are not published. Is that open weights or open source?
answer: open weights|open-weights|weights
---
A model's weights are the numbers that training produced, saved as a file. Models differ in what you are allowed to hold.

- **Closed.** You get an API and nothing else. You send text and get text back. Claude, Gemini and OpenAI's GPT-6 models are closed.
- **Open weights.** You can download the file, run it on your own machines and fine-tune it. A licence says what else you may do. Some allow anything (Apache 2.0, MIT). Others restrict commercial use, or selling access to the model.
- **Open source.** The weights, plus the training code and enough information about the data to rebuild an equivalent model, under terms that allow any use.

A weights file is like a compiled binary: you can run it and patch it, but you cannot rebuild it from source.
