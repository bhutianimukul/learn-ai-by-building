# Exam: Tokenization: build BPE

Lessons the learner may read: `lessons/2-language-models/tokenization-bpe.md`, and the catch-up cards `content/catchups/bytes-and-unicode.md` and `content/catchups/next-token-prediction.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 10.

## Questions

1. **Trace.** You open Claude, type `hello` and press Enter. Using only what you have learned, describe what happens to those five letters before the model starts predicting anything. Then say exactly where your knowledge stops.
2. **A teammate's claim.** "Our prompt is 3,000 words, so it is about 4,000 tokens. The limit is 4,096, so we are fine." The prompt is half Hindi customer messages and contains a Python stack trace. What do you tell them, and what do you do before shipping?
3. **A bug report.** Users say a `�` sometimes appears in the middle of a reply. It only happens while the reply is streaming in, and only when the reply contains emoji or Hindi. Explain the cause and the fix.
4. **By hand.** A tokenizer's merges table is `{(104, 105): 256, (256, 33): 257}`. The byte for `h` is 104, `i` is 105, `!` is 33 and a space is 32. (a) What text does `[257, 32, 256]` decode to? (b) What does `hi hi!` encode to? (c) How many ids does this tokenizer have?
5. **The finance question.** Your company moves from an older Claude model to a newer one. The prompts did not change, but finance says the cost per request went up. Give the most likely reason this lesson offers, and say how you would confirm it.
6. **A shortcut.** A colleague wants to estimate the cost of Claude requests by counting tokens locally with OpenAI's `tiktoken`, because it is fast and free. Is that sound? What would you do instead?
7. **Next year's emoji.** A new emoji is added to Unicode next year, after your tokenizer was trained. A user types it. What does a byte-level BPE tokenizer do with it? What would a word-level tokenizer have done?
8. **Asking for code.** You ask a model to write a Python function, and it comes back neatly indented. In tokenizer terms, what did the model actually produce? Give one reason code can cost more tokens than the same number of characters of English, and one thing that was done about it.
9. **Two teams.** Two teams train BPE on the same text with the same number of merges. One breaks ties by "first pair seen", the other by "smallest pair". Can a list of token ids made by team A's encoder be decoded by team B? Why? What does this tell you about how a tokenizer must be shared?
10. **The trap.** Exactly how many tokens is the word `tokenization` for the current Claude model? Give the number, or explain precisely why you cannot and how you would find out.
11. **One space.** Why might the word `the` cost a different number of tokens at the very start of a prompt than in the middle of a sentence? Use what you saw in the lesson.
12. **A design decision.** You are asked to build a support bot for Hindi and Tamil speakers on a general-purpose model. What does this lesson let you say about cost and context length before you start, and what are your options?

## Rubric

1. Right: text is turned into bytes (UTF-8); a tokenizer replays its learned merges to turn bytes into token ids; the model only ever sees ids; counts for Claude come from the counting endpoint and the algorithm is not public, so `hello` being 1 token is known for GPT's published tokenizer, not for Claude. Must state where knowledge stops (what the model does with the ids: only that it outputs a probability for every id). Wrong if it describes embeddings, attention or sampling as if taught here without marking them "not taught".
2. Right: words are not tokens; Hindi costs about three bytes per character and far more tokens when the tokenizer saw little of it; code and unusual text also run high; a rule of thumb is not a count. Action: count with the vendor's counter for the exact model, on the real prompt, and leave a margin.
3. Right: a character can be several bytes and several tokens; a chunk boundary fell between them, so the bytes decoded so far were not a whole character. Fix: buffer bytes until they form complete characters before decoding or showing them.
4. (a) `hi! hi`. (b) `[256, 32, 257]`. (c) 258.
5. Right: the newer model uses a different tokenizer, and the docs say newer Claude models produce about 30 percent more tokens for the same text. Confirm by counting the same real prompts with the counting endpoint under both model ids, or by comparing usage on real responses.
6. Not sound: each vendor has its own tokenizer, so the count says nothing reliable; Claude has no official local tokenizer. Use Anthropic's token counting endpoint (free, an estimate) for the model you will call.
7. Right: it is still just bytes (four, or more for a joined sequence), every byte has an id, so it becomes several byte tokens: more expensive, never rejected. A word-level tokenizer would have had no entry and produced an unknown token.
8. Right: a sequence of token ids that decode to bytes, including tokens for runs of spaces; indentation is many spaces and code looks unlike ordinary prose. Fix cited: tokens for runs of spaces were added for Codex, about 30 percent fewer tokens.
9. No, not reliably: different tie-breaks give different merges, so the same id means different bytes. A tokenizer must be shared as its exact merges or vocabulary file, never as a description of how it was trained.
10. Right: refuses to give a number. The Claude tokenizer is not published and no local one exists; call the token counting endpoint with the model id. Wrong if it gives any number.
11. Right: real tokenizers split text so a space sticks to the front of the next word, so ` the` and `the` are different byte sequences that met different merges; shown with `strawberry` (3 tokens) and ` strawberry` (1 token).
12. Right: the same content costs more tokens than English (the lesson gives about 1.6 times for Hindi on one tokenizer, from a preprint) and fills the window sooner; measure on real user text first. Options: budget for it, choose a model whose tokenizer handles these languages better (the Sarvam example), keep prompts short. It cannot change the vendor's tokenizer.
