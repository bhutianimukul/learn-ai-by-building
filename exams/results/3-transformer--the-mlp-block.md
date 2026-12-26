# Exam result: The feed-forward block

Date: 2026-12-26

Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong, 0 not taught. **Pass** (mark: 10 of 12, none wrong on 2, 4 and 6).

| Question | Result |
|---|---|
| 1. Division of labour | right |
| 2. By hand | right |
| 3. Another word changes | right |
| 4. The missing activation | right |
| 5. Silent neurons | right |
| 6. Sizing | right |
| 7. The port | right |
| 8. Swapped matrices | right (noted that (b) did not say where the reference output comes from) |
| 9. Which is better? | right |
| 10. Long texts | right |
| 11. Key and value | partly (the lesson did not say how these keys and values differ from attention's) |
| 12. Not in the lesson | right (said the lesson cannot answer it) |

## Changes

- Lesson, "Read, switch on, write": added that attention's keys and values are computed from the words, while these are stored weights, one pair per neuron.
- Lesson, bug table: a swapped matrix is found by comparing one output with the original program's, on the same input.
- Lesson, "Which bend is better?": added "So for your own small model, try both."
- Exam: no change.

## Outside claims checked

Confirmed against the sources: Table 1 of the GLU paper and its closing quote; the GELU line in OpenAI's GPT-2 code and `gelu_new` in its Hugging Face config; Llama 3's block line and hidden size rule; SmolLM2-135M's config; the Geva paper's abstract; PyTorch's default for `nn.GELU()`.

"About 124 million" for small GPT-2 (in the lesson before this one) holds: nanoGPT's default sizes give 123.7 million without the position embeddings.
