# Exam: Continuous batching

Lessons the learner may read: `lessons/7-inference/continuous-batching.md` and the catch-up cards `content/catchups/generate-loop.md` and `content/catchups/model-size-and-memory.md`. Nothing else. The learner is a strong software engineer, new to machine learning.

Pass mark: 10 of 12 right, and none wrong on questions 1, 2 and 7.

## Questions

1. **By hand.** Two seats. Four requests arrive together: P needs 5 tokens, Q 1, R 2, S 2. How many passes does (a) static and (b) continuous batching need? Write down who writes in each pass.
2. **When?** At which moments may a new request enter the batch, in static and in continuous batching?
3. **Whose token?** Why can the tokens of 30 different conversations go through the model in one pass without mixing? In which part of the model must they be kept apart, and by what?
4. **No gain.** A team runs a job that writes exactly one label token for each of 100,000 texts, all known at the start. Somebody expects "up to 23 times" from continuous batching. What do you say?
5. **More seats.** A server with static batches is slow. A colleague doubles its seats from 16 to 32. The answers have very different lengths. What happens to the share of places that write a token, and why?
6. **The helper.** An application collects requests for 200 ms and sends them together to a vLLM server, "so that the GPU gets a batch". Is that useful?
7. **Strange memory.** Under load, some users get answers that refer to things they never wrote. With one user the server is perfect. What is the likely bug, and which test would have found it?
8. **The long guest.** Forty people are reading their answers when a prompt of 8,000 tokens arrives. (a) What do they notice without a token budget? (b) What is the rule of vLLM's budget? (c) In the lesson's exercise a prompt of 300 tokens stood behind the long one. How long did it wait with a budget of 512, and what helped?
9. **Six or 27.** The cache has room for 14,000 tokens. Prompts have 512 tokens, answers at most 1,536. (a) How many seats are there if you reserve for the worst case? (b) Why could the other policy seat up to 27? (c) What does it pay?
10. **Benchmark.** A vendor shows "3 times the tokens per second" with 1,000 requests of exactly 256 output tokens, all sent at once. Name two things that this test cannot show about the scheduler, and what you would send instead.
11. **Trace.** Follow the request `hello` in the lesson's Step 3 (two seats; before it `the cat slept` with 3 tokens and `where is my order` with 9): when does it sit down, what does it bring into its first and its second pass, which cache does it use, and when does it leave (5 tokens)?
12. **Beyond the lesson.** What value of `max_num_seqs` should your own server use?

## Rubric

1. (a) 7: PQ, P, P, P, P, then RS, RS. (b) 5: PQ, PR, PR, PS, PS.
2. Static: only when every request of the batch is finished. Continuous: before every pass, when a seat is free.
3. The multiplications with the weights treat each token alone. Only attention looks at other tokens. There, each conversation uses its own KV cache.
4. Expect almost nothing from this effect. The gain comes from answers of different length and from late arrivals, and here all answers are equal and all are known. The 23 times also belongs to very varied lengths and to better use of memory, compared with a simple static server of 2023.
5. It falls. The batch runs as long as its longest answer, and among more requests the longest is longer, while the average stays the same. (Lesson: longest about 2.72 times the mean for 8 and 4.06 times for 32, so about a quarter busy.)
6. No. The server fills its seats before every pass by itself. Collecting only makes requests wait up to 200 ms. Send each when it arrives.
7. A seat is reused and its KV cache was not emptied, so the new guest continues a stranger's text. Test: more requests than seats, different lengths, each answer compared with the same request alone.
8. (a) Their next token comes late: 122 ms in the exercise. (b) All writers first, one token each. Then waiting prompts fill the rest of the budget, and a prompt that does not fit is cut. (c) 132 ms. Putting the short one first, so an order or priority other than arrival: 7.5 ms, and the long one lost about 5 ms.
9. (a) 6 (14,000 / 2,048 = 6.8). (b) It counts only the tokens that exist now, and most answers are far shorter than 1,536. (c) When it no longer fits, somebody is thrown out, and their tokens are read again (19,778 in the exercise), a pause for that user.
10. Any two of: the gain from different lengths, how long a late request waits for its first token, the pace per user, preemption or long prompts that disturb others. Send lengths from your own logs, at the rate of your traffic, and report the first token as well.
11. It sits down before pass 4, when `the cat slept` has finished after 3 passes. First pass: its whole prompt (5 letters). Second pass: only its newest token. It uses a new, empty cache in that seat. It leaves after pass 8.
12. The lesson cannot say. It depends on memory, lengths and the pace that users accept. A good answer says: measure with your own traffic, watch the pace per user and the preemptions.
