# Exam: Design 3: build or buy, API or self-hosted

Lessons the learner may read: `lessons/12-production/build-or-buy.md`, the catch-up cards `content/catchups/token-pricing.md` and `content/catchups/open-weights.md`, and the case-study card `phonepe-open-and-frontier` in `content/wild.json`. Nothing else. The learner is a senior software engineer who has never run a model on a GPU. A calculator is allowed.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **The slide.** "We pay $15,600 a month for tokens. Our own GPUs would cost $9,500." (a) Which row is missing, and what does it cost in the lesson's example? (b) Which two questions does the slide mix, and who or what answers each?
2. **One request, one GPU.** A request has 3,000 tokens in and 1,000 out. An API asks $0.20 and $0.80 per million. A GPU costs $4 an hour and does 8,000 tokens per second, input and output together, for such requests. (a) The API's price for one request. (b) Requests a day if the GPU never rests. (c) The break-even load, in percent.
3. **The peak.** In question 2 the busiest hour has 2.5 times the average traffic. (a) How full can the GPU be on average, at most? (b) Does renting win? (c) What does a spare GPU do to the answer?
4. **Growth.** A manager says: "At ten times the traffic it will pay off." Use the lesson's case, the same model at Fireworks with a peak of 3, to explain why it may never pay off, and what would have to change.
5. **Half a sentence.** A vendor writes "9,000 tokens per second per GPU". (a) Name four things you ask. (b) How do you check whether input tokens are counted, using the vendor's own cost figure? (c) By which factor can you be wrong with 8,000 in and 1,000 out?
6. **Twice as fast.** The product owner wants 100 tokens per second for each user instead of 50. (a) What happens to the total of the GPU, and why? (b) What did that do to the break-even with Fireworks in the lesson?
7. **Dead on paper.** (a) What does `needed_speed` compute, and why is it useful before a load test? (b) For Fireworks at 40% load it gave 15,243. What do you conclude, with which other number? (c) Why does a lower load raise it?
8. **The night job.** (a) Why does work that can wait suit a rented GPU? (b) What did 300,000 documents cost on the rented GPUs, and which two offers were still cheaper? (c) What does that sum leave out?
9. **The trap.** "How fast did gpt-oss-120b run when the authors of the lesson tested it, and did it answer as well as the large closed model?" Answer.
10. **Other reasons.** For each, say what you would ask before accepting it as a reason for own machines: "our data may not leave", "we need our own fine-tuned model", "latency". Then name one case where nothing but own hardware works.
11. **Follow the money.** 20,000 requests a day, the lesson's defaults. Go from the traffic to the monthly rent, step by step: busiest hour, working GPUs, spare, hours, people. Then the same month at Fireworks. State the share of time that the GPUs work.
12. **Decide.** A shop translates 40,000 product texts every night, 1,000 tokens in and 1,000 out, with a small closed model at $0.10 and $0.50 per million. A developer wants to buy a GPU "to save money". Write the answer in at most eight lines, with the numbers.

## Rubric

1. (a) The same open model bought per token from a host: $1,080 a month at Fireworks (or $280 at DeepInfra). (b) "Is an open model good enough?", answered by an eval, and "who runs it?", answered by the break-even calculation. Most of the saving comes from the first.
2. (a) (3,000 × 0.20 + 1,000 × 0.80) ÷ 1,000,000 = $0.0014. (b) 8,000 × 86,400 ÷ 4,000 = 172,800. (c) $96 ÷ $0.0014 = 68,571 a day, so about 40%. Wrong if only the output tokens are used for (b).
3. (a) At most 1 ÷ 2.5 = 40%. (b) It is just at the line: about 40% needed and 40% at most (69,120 a day possible against 68,571 needed), so only if the busiest hour fills the GPU completely and nothing else costs anything. In practice no. (c) It roughly halves the load of a one-GPU service, so renting loses clearly. With many GPUs one spare matters less.
4. The GPUs are sized for the busiest hour, so with a peak of 3 they are at most a third full at any size. A request then costs three times $0.001223, about $0.0037, against $0.0018. More traffic brings more GPUs with the same idle hours. It changes only with a flatter load (night work, other time zones), a cheaper or faster GPU, or a higher API price.
5. (a) Four of: input and output or output only, speed for each user, length of the requests, model, bits of the weights, GPUs for one copy, constant load or real arrivals. (b) Divide the hourly price by the tokens in an hour and compare with the listed cost per million: $2.00 ÷ (8,973 × 3,600 ÷ 1,000,000) = $0.062. (c) 9.
6. (a) It falls, from 8,973 to 5,863 tokens per second, because fewer users are served at once. (b) From 68% load to never: $0.00187 a request at full load is above $0.0018.
7. (a) The tokens per second one GPU must reach to match an API at a given load. It is a pass mark that you have before renting anything. (b) The best that InferenceX measured for this model on this chip was 10,284, so the plan fails without a test. (c) The same number of requests must be done in less busy time.
8. (a) It has no peak, so the machine can be full while you have it, and you give it back afterwards. A failure only makes the job later, so no spare is needed. (b) $367. The small closed model in a batch at $195 and DeepInfra at $140 ($112 in its batch) were cheaper. (c) Starting machines, loading the model, finding nine free GPUs, and people.
9. The authors did not run it. The speed is InferenceX's, for 8,000 tokens in and 1,000 out on an H100 with vLLM. The lesson makes no statement about its quality. An eval must answer that.
10. Data: leave what (company, country, building), and which hosts with regions and contracts can keep it. Fine-tuned model: does a host run your weights on a dedicated endpoint? Latency: is the time in the network or in the model, measured? A case: no connection, such as a ship or a factory.
11. 20,000 × 3 = 60,000 requests a day at the busiest pace. 60,000 ÷ 86,141 = 0.7, so 1 working GPU, plus 1 spare = 2. 2 × $4.39 × 720 = $6,322, plus $3,200 for people = $9,522. Fireworks: 20,000 × 30 × $0.0018 = $1,080. The GPUs work 12% of the time.
12. Today: 40,000 × (0.0001 + 0.0005) = $24 a night, about $720 a month, and about $360 as a batch at half price. One H100 at $4.39 for a whole month is $3,161 before people and a spare. Even rented for the night only, the possible saving is less than $24 a night, which no hour of an engineer pays for. So no. Use the batch. Look again if the volume grows many times over or a reason beside the price appears. Wrong if a purchase is recommended for the price.
