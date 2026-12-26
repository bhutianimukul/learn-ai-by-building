# Exam: Prefill and decode

Lessons the learner may read: `lessons/7-inference/prefill-and-decode.md` and the catch-up cards `content/catchups/generate-loop.md` and `content/catchups/model-size-and-memory.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 5.

## Questions

1. **Count the passes.** A prompt has 300 tokens and the answer has 50. (a) How many passes does the model make? (b) How many tokens go into each? (c) Which pass gives the first token of the answer?
2. **Start early.** A colleague wants to compute tokens 2 to 50 of the answer in one pass, "like the prompt". Why does that not work?
3. **Two costs.** What are the two things that a GPU must do in every pass, and which of them does not depend on the number of tokens in the pass?
4. **By hand.** A model has 10 GB of weights and runs on a chip that brings 2,000 GB a second from memory. The arithmetic for one token takes 0.02 ms. How long does a pass take, at best, with (a) 1 token, (b) 100 tokens, (c) 1,000 tokens?
5. **The crawl.** Users see the first word quickly, but the text then crawls, also at night with one user. Somebody wants a chip with twice the arithmetic and the same memory speed. What do you say, with the lesson's numbers?
6. **It is simpler.** To have one kind of pass only, a teammate feeds the prompt one token at a time. All tests pass. What is wrong, and how would you notice?
7. **No gap here.** In the lesson's plain Python, reading a token cost about as much as writing one. On the GPU the difference is about 300 times. Why does Python not show it?
8. **Shorter what?** You can cut a prompt from 1,000 to 500 tokens, or an answer from 200 to 100. Which saves more time in the lesson's calculator, and roughly how much is each?
9. **Forty readers.** One request with 8,000 tokens arrives while forty people are reading answers. (a) What do they notice if its prefill is one pass? (b) What does a server do about it? (c) Why not use chunks of 64 tokens?
10. **Quadratic?** "Attention is quadratic, so a prompt of 2,000 tokens takes four times as long as one of 1,000." Is that right for Mistral 7B? When does the quadratic part matter?
11. **Trace.** Follow a request with 1,000 tokens in and 200 out through the calculator: the passes, the limit in each phase, the time of each phase, the total. Name two things that a real server adds.
12. **Beyond the lesson.** How many milliseconds to the first token will your own hosted model need for a prompt of 1,000 tokens?

## Rubric

1. (a) 50. (b) 300 in the first, 1 in each of the other 49. (c) The first, the prefill.
2. Each token depends on the one before, which does not exist yet. The prompt works in one pass because all its tokens are known.
3. The arithmetic (each token meets each weight once) and bringing all weights from memory. The second does not depend on the number of tokens.
4. Weights: 10 / 2,000 s = 5 ms. (a) 5 ms. (b) Arithmetic 2 ms, so still 5 ms. (c) Arithmetic 20 ms, so 20 ms. Adding both is wrong: they run at the same time.
5. Do not buy it for this. Decode is limited by memory speed. In the lesson twice the arithmetic changed the total from 875.0 to 867.7 ms, and the decode time not at all. Better: faster memory, or fewer bytes per weight.
6. The answers are the same, but each token brings all weights again. In the calculator the first token for 1,000 tokens comes after 4,323 ms and not 14.6. Print the number of tokens in each pass, or watch the time to first token.
7. Python does one multiplication after the other and gains nothing from having many tokens at once. On the GPU a pass waits for the weights, and many tokens share that wait.
8. The answer: 432 ms. The shorter prompt saves about 7 ms.
9. (a) Their answers pause, 117 ms in the calculator. (b) It cuts the prefill into chunks and gives everybody a token in between. (c) Below about 295 tokens a pass is limited by bringing the weights. The prefill grows from 117 to 540 ms, and the pause gets no shorter than 4.3 ms.
10. No. At 1,000 tokens attention adds 2% to the work, at 8,000 14%, at 32,000 58%. Up to a few thousand tokens the time grows in a straight line. The 14% and 58% are for full attention at this size: Mistral 7B looks back at most 4,096 tokens and stays below 15%.
11. One pass with 1,000 tokens, limited by the arithmetic, 14.6 ms, gives token 1. Then 199 passes with one token, limited by memory, 4.32 ms each, 860.4 ms. Total 875.0 ms, 98% decode. Added in reality, any two of: attention scores, reading the notes, the queue, the network, choosing the token, peak numbers that are never reached.
12. The lesson cannot say. Its numbers are a floor for one model on one chip with one user. A good answer says: measure it, and separate the queue and the network from the prefill.
