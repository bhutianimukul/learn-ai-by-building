# Exam: Context engineering 2: trim it

Lessons the learner may read: `lessons/10-agents/context-engineering-trimming.md` and the catch-up cards `content/catchups/context-window.md`, `content/catchups/stateless-api.md` and `content/catchups/token-pricing.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **At the source.** A tool returns 3,000 tokens after the first request of a run with 11 requests. You change it to return 500. How many tokens does the run save? Show the sum.
2. **Nothing left to answer.** To save tokens, someone deletes old `tool_result` blocks from the messages. The API now refuses the request. Why, and what should the code do instead? Name the three things that stay.
3. **Its own words.** In the lesson's run the log is removed before request 5, and the agent still knows how far the job got. How? What would you put into an agent's instructions because of this?
4. **The dashboard.** After a release, tokens per run fell by 30% and the bill rose. The change clears one more old result before each request. Explain the bill. Give the fix.
5. **Will it pay?** Prices as in the lesson. You clear 8,000 tokens, and 4,000 cached tokens stand behind them. The run has about 9 more requests. Do it or not? Show the calculation.
6. **The quiet failure.** An agent sends the system prompt and its newest messages only. It works for short jobs. In a long one it deleted a branch that the user had said to keep. No error was logged. What happened, and what rule would you write for dropping messages?
7. **Choose keep.** You have logs of 200 good runs. How do you find out how many old results your agent needs? What does your search miss?
8. **Two halves.** The facts test says "nothing lost" after a cut. A colleague concludes that quality is the same. What does the test show, what does it not show, and what would?
9. **The recorded models.** Give the lesson's result for the small and the larger model, with 20 notes and with the right note only. What follows for the sentence "trimming improves answers"? What happened with no notes at all?
10. **Tools.** An agent has 40 tools, and uses 4 of them in nearly every task. What would you do with the other 36, by the lesson's right-now box? Name one new way to fail, and how to lower the risk.
11. **The paper.** On coding agents, what did replacing old results by a note do to cost? Name the row that warns you, and say what the authors wrote about how many turns to keep.
12. **Trace and limits.** (a) Follow experiment 2 through requests 4, 5 and 6: what is read, what is written, and why does it change at 5? (b) Would Claude have made the correct edit with the newest 2 results kept?

## Rubric

1. 2,500 × 10 = 25,000: requests 2 to 11 carry it. Wrong with 11 requests and no reason.
2. Every tool request needs a result with its id. Keep the request, the result block and its id, and replace only the text by a short note. The note tells the model that something was removed and can be fetched again. Needs the missing pair and the replacement.
3. The agent had written "with 4 of 40 batches left" when it read the log. That sentence is history, and clearing results leaves it. Instruct the agent to say what it found before it goes on. "The model remembers" is wrong.
4. Each clearing changes the request near its start. A cache matches only from the start, so all tokens behind the cut are written again at the write price, on every request. Fix: clear rarely and a lot at once, or cut at the source. Needs the cache reason and the fix.
5. 24 × 4,000 ÷ 8,000 = 12 requests, or 4,000 × 2.40 = 9,600 against 8,000 × 0.10 = 800 per request. 9 are left, so by cost alone do not. Bonus: it may still be needed when the window is full, or if the answers get better.
6. The user's instruction stood in an early message and was dropped by age. The model did not know the limit, and nothing in the program notices a missing fact. Rule: keep the first user message and later instructions, drop pairs of request and result, or clear results instead. Needs cause and rule.
7. For each tool request, search which earlier results held its arguments, and how far back. Take the largest distance and add room, leaving out values that also stand in text that is never cleared. It misses facts that were used but not copied, such as a number computed from a rule. Needs method and limit.
8. It shows that the listed facts are still in the window. It does not show that the model uses them, that the list is complete, or that less text changed its answers. Run the same tasks on the model before and after, and compare solved tasks and cost per solved task.
9. Small: 28% (33 of 120) to 83% (20 of 24). Larger: 98% to 96%, no difference this test can see. So it depends on the model: better answers for one, only fewer tokens for the other. With no notes both got 0. Bonus: small models, short notes.
10. Put them behind a tool search (deferred loading) and keep the 4 in the window. New failure: the model does not know that a tool exists, or does not find it. Name the hidden groups in the instructions, write clear names and descriptions. Needs the split, one failure and one remedy.
11. It roughly halved the cost for most models. Warning: Gemini 2.5 Flash with thinking solved 36.4% instead of 40.4% (Qwen3-32B without thinking, 15% instead of 17%, also counts). The best number of turns depended on the agent, and only software tasks were tested.
12. (a) Request 4 reads 2,399 and writes only its 143 new tokens. At request 5 there are four results and the oldest, the log, is replaced. The start matches for 850 tokens only, and 451 are written. At request 6 the next old result goes, and 444 are written. (b) The lesson cannot say: no model was called for this run. The needed text was in the window, and that is all the test shows. Wrong if (b) is answered yes or no without this.
