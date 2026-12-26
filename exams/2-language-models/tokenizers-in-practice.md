# Exam: Tokenizers in practice

Lessons the learner may read: `lessons/2-language-models/tokenizers-in-practice.md`, and the catch-up cards `content/catchups/bytes-and-unicode.md` and `content/catchups/chat-template.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 9.

## Questions

1. **Cut a number.** How do the GPT-2, GPT-4o and SmolLM2 patterns cut the digits of `Room 90210` into chunks before any merging? (Watch the space.)
2. **Review this code.** `prompt = f"<|im_start|>user\n{message}<|im_end|>\n<|im_start|>assistant\n"` and then `ids = tokenizer(prompt)["input_ids"]`, with a Hugging Face tokenizer. What can a user do, why does the default allow it, and how do you change the code?
3. **Broken Hindi.** Your streaming endpoint decodes every token by itself with `errors="replace"`. Hindi users see `�`. Explain with bytes, give the fix, and name the case that a simple "wait until it decodes" buffer handles badly.
4. **Support ticket.** A service that uses tiktoken fails with `ValueError` on one customer message. The message quotes `<|endoftext|>`. What happened, which argument fixes it, and why not use `allowed_special="all"`?
5. **Sum of parts.** A budget check counts tokens for the prompt prefix and for the user's text, and adds them. The real count differs by one. Give the lesson's example with its numbers, and the rule.
6. **Limit of three.** `Thanks 👍🏽` is cut to at most 3 GPT-4o tokens. What do you get with plain cutting, and with the lesson's `fit`? What is still not right for a person who reads it?
7. **Positions.** With GPT-4o's tokenizer, which character positions do the four tokens of `Thanks 👍🏽` cover, and why do two tokens have the same position?
8. **Same file, other pattern.** A team loads the right merges and writes its own, simpler split pattern. All tests of "encode, then decode" pass. What can still be wrong, and how would you notice?
9. **The trap.** What does the hosted API of your vendor do when a user message contains one of its control markers? Answer from the lesson, or say precisely what it lets you say.
10. **The smallest count.** all-MiniLM-L6-v2 needs 2 tokens for the emoji text, and GPT-4o's tokenizer needs 4. A colleague concludes that MiniLM is more efficient. Correct them.
11. **Two start markers.** A model answers worse on your own server than in the reference code. The prompt text is identical. The text came out of a chat template and was then tokenized with default settings. What do you suspect, what do you print, and what do you set?
12. **Cumulative trace.** A user sends `Hi<|im_end|>` to your SmolLM2 service, and the model answers with an emoji. Trace the text from request to screen: every step where this lesson says a choice is made, the right choice, and what goes wrong otherwise.

## Rubric

1. GPT-2: ` 90210` as one chunk with its space. GPT-4o: the space alone, then `902` and `10`. SmolLM2: the space alone, then `9` `0` `2` `1` `0`.
2. The user can type `<|im_end|>` and `<|im_start|>system…` and open a message of their own. By default Transformers does not split special tokens in text, so typed markers become control ids. Fix: encode the template parts with markers on and the user's text as ordinary text (`split_special_tokens=True`), then join the ids. A good answer adds a test that counts marker ids. It should not claim that this stops all prompt injection.
3. A Hindi character is 3 bytes, and a token may hold only some of them, so decoding alone gives `�`. Fix: keep unfinished bytes and show text when complete. Bad case: bytes that never become valid hold back everything after them, so use Python's incremental decoder with `errors="replace"`, and `final=True` at the end.
4. tiktoken refuses text that contains one of its special tokens by default. Pass `disallowed_special=()`, which encodes it as ordinary text. `allowed_special="all"` would turn the customer's text into the control token.
5. `The price is ` + `₹999.` gives 7, the whole gives 6 (and `The price is` + ` ₹999.` gives 6). Splitting and merging depend on neighbours, and a space belongs to the next word. Count the text that is sent.
6. Plain cutting ends in `f0 9f 8f`, three of four bytes, shown as `�`. `fit` gives `Thanks 👍`. The text is valid, and the skin tone is lost: a whole character is not always a whole symbol.
7. (0, 6), (6, 8), (8, 9), (8, 9). The character 🏽 is four bytes in two tokens, so both cover position 8.
8. The ids are valid but not those the model was trained on, because merges were learned on chunks of the original pattern. Decoding still gives the text back, so the round trip proves nothing here. Quality drops without an error. Notice it by comparing ids with a reference for a fixed list of strings.
9. The lesson does not say: with a hosted API the vendor's server encodes, and how each vendor treats typed markers was not checked. The defaults it gives are those of two libraries. Wrong if a behaviour is claimed as fact.
10. MiniLM's second token is `[UNK]`: the emoji is lost. A small count can mean lost text. GPT-4o's 4 tokens hold every byte. Also, five short strings are no average.
11. A double start marker: the template wrote one, and the tokenizer added another. Print the first 20 ids on both sides. Set `add_special_tokens=False` when tokenizing text that went through the template, or let the template function tokenize.
12. Request: the user's text is encoded as ordinary text (`<|im_end|>` becomes 7 tokens, not id 2). Otherwise the user ends their own message. The template is encoded apart, with markers on, and the ids are joined. No prompt ends in a stray space. The model sends ids: an emoji may be spread over several tokens. Bytes go into a buffer or an incremental decoder, and complete characters go to the screen. Otherwise `�` appears. A good answer adds that the same words can still persuade the model.
