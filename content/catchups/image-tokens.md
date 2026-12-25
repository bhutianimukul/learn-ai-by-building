---
id: image-tokens
title: An image is tokens too
lesson: 8-building/images-and-files~the-idea
check: By Anthropic's rule, one token is a 28 × 28 pixel patch and a partly covered patch counts. How many tokens is an image of 56 × 57 pixels?
answer: 6|six
---
A model that accepts images cuts each one into a grid of small squares, called patches. Each patch becomes one token, billed as an input token like a word.

The vendor documents the rule. Anthropic's: a patch is 28 × 28 pixels, and both sides round up.

```
tokens = ceil(width / 28) × ceil(height / 28)
1000 × 1000 pixels  →  36 × 36  =  1,296 tokens
```

Each model has a ceiling: 1,568 tokens on Anthropic's standard tier, 4,784 on its high-resolution tier. An image over the ceiling is shrunk by the API before the model sees it. A 12-megapixel phone photo and its 1270 × 952 copy cost the same 1,564 tokens and show the model the same pixels.

A PDF page reaches the model as a picture of the page, as the text extracted from it, or as both. Anthropic and OpenAI document that they send both.

Whatever a model reads from a picture is a claim. Check it in code wherever the document says a thing twice, such as rows that must add up to a total.
