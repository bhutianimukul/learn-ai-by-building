# Exam: The KV cache

Lessons the learner may read: `lessons/7-inference/kv-cache.md`, the lesson before it, `lessons/7-inference/prefill-and-decode.md`, and the catch-up cards `content/catchups/generate-loop.md`, `content/catchups/dot-product.md` and `content/catchups/softmax.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 5 and 6.

## Questions

1. **What and why.** Name what the cache keeps for each old token, and why the query is not among it.
2. **Count.** A prompt has 100 tokens and the answer 10. How many tokens go through the model in all passes together, (a) with a cache, (b) without?
3. **By hand.** One head with one number per key, so the division is by 1. The store holds the keys `[0]` and `[0]` with the values `[4]` and `[8]`. A new word has the query `[5]`, the key `[0]` and the value `[0]`. What does it collect, and how many rows does the store have afterwards?
4. **Where is the mask?** With one new word per pass the code has no mask, and it is right. With a prompt of several words it needs one. Explain both. The store has 6 rows before the pass, and 3 new words arrive in one pass. How many rows may each of them see?
5. **The leak.** A service keeps one cache object in a global variable. Tests with a single request pass. What goes wrong in production, and why is there no error?
6. **The edit.** A chat has 5,000 tokens in the cache. The user changes one word, the one that follows the first 4,200 tokens, and the length stays the same. Which rows may stay, how many tokens must be read, and why are the unchanged words after it not enough?
7. **Same prompt again.** Your code cuts the cache to the shared start and reads the rest. A user sends exactly the same text again, and the program crashes. Why, and what is the fix?
8. **Memory.** A model has 40 layers, 10 heads with their own keys and values, 100 numbers per key and 2 bytes per number. (a) How many bytes does a token need? (b) And a text of 10,000 tokens?
9. **Two 7B models.** Why does Mistral need more than twice the cache of Qwen per token, although both are called 7B? Where do you look?
10. **Slower and slower.** In a self-hosted model each token takes longer than the one before. (a) What do you check first, and how? (b) A small slowdown remains with everything right. Where does it come from?
11. **Trace.** Follow `slept` through the head after `the tired cat` is in the store: what is computed, what is added, what is compared, what it collects. Use the lesson's numbers.
12. **Beyond the lesson.** How long does your API provider keep the cache of your request, and what does it cost to reuse it?

## Rubric

1. The key and the value, for every head of every layer. The query was used once, when the token was new. Later tokens compare with keys and collect values only.
2. (a) 100 + 10 − 1 = 109. (b) 100 + 101 + … + 109 = 1,045.
3. All scores are 0, so three equal shares of 1/3. (4 + 8 + 0) / 3 = 4. The store has 3 rows. (Forgetting that the word also looks at itself gives 6.)
4. With one new word, later words are not in the store, so there is nothing to hide. In a prompt the later new words are already in the store and must be hidden. 7, 8 and 9 rows (past + i + 1).
5. The next request adds its rows behind those of another text, so its words look at another user's words. In the lesson `slept` collected `[2.5, 0.3]` and not `[0, 0]`. The store is a list of rows, sizes fit, and nothing says whose they are. One cache per text, created with the request.
6. The rows before the change, 4,200. The remaining 800 or so must be read again. Later tokens looked at the changed word, so their keys and values in the higher layers differ too.
7. Everything is shared, so nothing is left to read, and scores exist only for a token that is read. Keep at most length − 1 rows and read at least one token.
8. (a) 2 × 40 × 10 × 100 × 2 = 160,000 bytes. (b) 1.6 GB.
9. 131,072 against 57,344 bytes. Mistral has 8 heads with their own keys and values with 128 numbers and 32 layers, Qwen 4 such heads and 28 layers. In `config.json`: `num_key_value_heads`, `num_hidden_layers`, `hidden_size`, `num_attention_heads`.
10. (a) Whether the cache is on: print the number of tokens in each pass. It should be the prompt and then ones. (b) Each pass must bring all stored keys and values from memory, and the new token looks at more rows. In the calculator 4.32 ms become 4.64 with 8,192 tokens.
11. Its query, key and value are computed: `[1, 0]`, `[1, 0]`, `[0, 0]` (numbers optional). Key and value are added, so the store has 4 rows. The query is compared with all 4 keys, softmax gives shares, `cat` gets the most. It collects `[2.7, 0.32]`, the same as in the full table. The query is thrown away.
12. The lesson does not say. It only says that this is a separate product with its own price, and links to the lesson on prompt caching. A good answer names the provider's documentation.
