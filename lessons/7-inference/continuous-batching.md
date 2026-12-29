---
id: 7-inference/continuous-batching
title: Continuous batching
build: A scheduler for a model server. You fill its seats in batches, then pass by pass, run a small GPT with it, and measure in a simulation what each user waits.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["generate-loop", "model-size-and-memory"]
widget: continuous-batching
sources:
  - Anyscale, How continuous batching enables 23x throughput in LLM inference | https://www.anyscale.com/blog/continuous-batching-llm-inference | 2023-06-22
  - Yu et al., Orca, A Distributed Serving System for Transformer-Based Generative Models | https://www.usenix.org/conference/osdi22/presentation/yu | 2022
  - vLLM documentation, Optimization and Tuning | https://docs.vllm.ai/en/latest/configuration/optimization/ | opened 2026-12-26
  - vLLM documentation, Engine Arguments | https://docs.vllm.ai/en/latest/configuration/engine_args/ | opened 2026-12-26
  - vLLM documentation, Reproducibility | https://docs.vllm.ai/en/latest/usage/reproducibility/ | opened 2026-12-26
  - Agrawal et al., Sarathi-Serve | https://arxiv.org/abs/2403.02310 | 2024
---

[Prefill and decode](#/l/7-inference/prefill-and-decode) ended with a waste. To write one token, the GPU brings all weights of the model from memory. That trip has room for almost 300 tokens, and one user fills one place.

So put many users into the same pass. The question is who gets on, and when. One changed `if` in that decision is worth several times the hardware.

### What runs on this page

- **Eight requests with invented answer lengths**, small enough to check by hand.
- **The small GPT of the last two lessons**: random weights, never trained. It writes nonsense, but it shows whether sharing changes anybody's answer.
- **A simulation of a server** with made-up traffic. The time of a pass comes from the best-case calculator of [Prefill and decode](#/l/7-inference/prefill-and-decode). It is not a measurement, and no GPU was used.
- Measured speeds appear only under "In real models", with their source.

## Predict

A server answers eight requests together. Seven of them need 20 tokens, one needs 500. The next eight may start when all are done.

<predict-q id="p-share" kind="choice">

How much of the eight seats' time goes into writing tokens?

- About 90%
- About half
- <span data-correct>About a sixth</span>

<div slot="reveal">

**16%.** The batch takes 500 passes, because of the long answer. Eight seats for 500 passes are 4,000 places. Only 7 × 20 + 500 = 640 of them write a token.

After pass 20 the server runs for one user, and new users wait for that user.

</div>
</predict-q>

## Play

Eight requests, A to H, wait for a server with three seats. Each cell is one pass in one seat. A dot is an empty place that was paid for.

1. Compare the two pictures. Who takes A's seat, and when?
2. Drag the answer of B to 16 tokens, then down to 1. Which picture suffers more?
3. Choose a schedule for the player and watch the seats.

<seat-board id="sboard"></seat-board>

<flow-player flow="seats-change-hands" input-from="#sboard" title="Who sits where, pass by pass"></flow-player>

## The idea

### Several conversations in one pass

In a pass, each token meets each weight. It does not matter to the weights whose token it is. So the newest tokens of 30 conversations can travel together, and the weights come from memory once for all of them.

The one place where a token looks at other tokens is attention. There, each conversation asks [its own cache](#/l/7-inference/kv-cache) and no other.

In our calculator, a decode pass takes 4.32 ms for 1 conversation. For 32 conversations it also takes 4.32 ms. So the group is 32 times faster, and nobody is slower. (Real servers do slow down a little, see Go deeper.)

That is batching. A **seat** is our word for one place in the batch.

### When may the next one sit down?

- **[[Static batching|static-batching]]**: fill the seats, run until *everybody* is finished, fill them again.
- **[[Continuous batching|continuous-batching]]**: after *every pass*, whoever is finished leaves, and the next request takes the seat.

Normal programs have batches of equal pieces of work. A batch of 32 images is finished at once. Answers are not like this: nobody knows how long one will be until the model writes its end token. With a fixed batch, everybody waits for the longest.

<figure class="hand-note">
<svg viewBox="0 0 440 236" role="img" aria-label="Static: a bus that waits until the last passenger has left. Continuous: a lift that takes people in at every floor.">
  <text x="14" y="34" font-size="20">static: a bus</text>
  <path class="ink" d="M20 52 h60 v24 h-60 z M20 80 h200 v24 h-200 z M20 108 h36 v24 h-36 z"/>
  <path class="ink no" d="M84 64 L216 64 M60 120 L216 120"/>
  <text x="236" y="98" font-size="18">empty, still driving</text>
  <text x="14" y="172" font-size="20">continuous: a lift</text>
  <path class="ink" d="M20 188 h60 v24 h-60 z"/>
  <path class="ink hl" d="M84 188 h80 v24 h-80 z M168 188 h52 v24 h-52 z"/>
  <text x="236" y="206" font-size="18">next one gets in</text>
</svg>
</figure>

You know this from thread pools. Static batching is "wait for all 32 jobs, then submit 32 more". Continuous batching is a worker that takes the next job when it is free. The comparison stops at one point: these workers move in step. All of them advance by one token per pass, because they share it.

## Code along

Four steps. Loaded: `ANSWERS`, a dictionary from request to answer length: A 2, B 9, C 3, D 2, E 7, F 2, G 3, H 4.

### Step 1: the bus

How many passes does one batch need?

<py-cell id="s1-static" title="Step 1 · static batches" uses="two_phases,seat_sim">
<script type="text/x-python" data-part="starter">
def static(answers, seats):
    """One string per pass: who writes. A dot is an empty seat."""
    names, passes = list(answers), []
    for start in range(0, len(names), seats):
        batch = names[start:start + seats]
        for t in range(____):                            # how long does this batch run?
            passes.append("".join(name if t < answers[name] else "." for name in batch))
    return passes

passes = static(ANSWERS, 3)
print(*passes)
print(len(passes), "passes for", sum(ANSWERS.values()), "tokens")
</script>
<script type="text/x-python" data-part="solution">
def static(answers, seats):
    """One string per pass: who writes. A dot is an empty seat."""
    names, passes = list(answers), []
    for start in range(0, len(names), seats):
        batch = names[start:start + seats]
        for t in range(max(answers[name] for name in batch)):                            # how long does this batch run?
            passes.append("".join(name if t < answers[name] else "." for name in batch))
    return passes

passes = static(ANSWERS, 3)
print(*passes)
print(len(passes), "passes for", sum(ANSWERS.values()), "tokens")
</script>
<script type="text/x-python" data-part="check">
_p = static({"X": 1, "Y": 3, "Z": 2}, 2)
assert len(_p) != 6, "Every batch runs as long as the longest answer of ALL requests. Look only at the names in this batch."
assert "".join(_p).count("Y") == 3, f"Y needs 3 tokens and got {''.join(_p).count('Y')}. The batch must run until its longest answer is done."
assert _p == ["XY", ".Y", ".Y", "Z", "Z"], f"For X 1, Y 3, Z 2 and two seats, expected XY .Y .Y Z Z. Yours: {' '.join(_p)}."
</script>
<div data-hint>The batch ends with its longest answer.</div>
<div data-hint><code>max(answers[name] for name in batch)</code></div>
</py-cell>

Twenty passes for 32 tokens. Three seats could have done it in eleven. Look at the row of `.B.`: six passes for one user.

### Step 2: the lift

Now the same requests, but the seats are checked before every pass. Two lines are yours: when somebody may sit down, and what happens to a finished request.

<py-cell id="s2-continuous" title="Step 2 · a seat is free, fill it" uses="two_phases,seat_sim">
<script type="text/x-python" data-part="starter">
def continuous(answers, room):
    """One string per pass: who writes, in the order in which they sat down."""
    queue, left, passes = list(answers), {}, []          # left: who is seated -> tokens still to write
    while queue or left:
        while ____:                                      # somebody waits, and there is a seat
            name = queue.pop(0)
            left[name] = answers[name]
        passes.append("".join(left))                     # one pass: everybody seated writes one token
        assert len(passes) < 100, "99 passes, and still not done. Does a finished request leave its seat?"
        for name in list(left):
            left[name] -= 1
            if left[name] == 0:
                ____
    return passes

passes = continuous(ANSWERS, 3)
print(*passes)
print(len(passes), "passes, before:", len(static_passes(ANSWERS, 3)))
</script>
<script type="text/x-python" data-part="solution">
def continuous(answers, room):
    """One string per pass: who writes, in the order in which they sat down."""
    queue, left, passes = list(answers), {}, []          # left: who is seated -> tokens still to write
    while queue or left:
        while queue and len(left) < room:                                      # somebody waits, and there is a seat
            name = queue.pop(0)
            left[name] = answers[name]
        passes.append("".join(left))                     # one pass: everybody seated writes one token
        assert len(passes) < 100, "99 passes, and still not done. Does a finished request leave its seat?"
        for name in list(left):
            left[name] -= 1
            if left[name] == 0:
                del left[name]
    return passes

passes = continuous(ANSWERS, 3)
print(*passes)
print(len(passes), "passes, before:", len(static_passes(ANSWERS, 3)))
</script>
<script type="text/x-python" data-part="check">
_p = continuous({"X": 1, "Y": 3, "Z": 2}, 2)
assert max(map(len, _p)) <= 2, f"Two seats, but {max(map(len, _p))} requests sat in one pass. Is a seat still free when len(left) equals room?"
assert _p != ["XY", "Y", "Y", "Z", "Z"], "That is the bus again. Z may sit down as soon as X has left."
assert _p == ["XY", "YZ", "YZ"], f"For X 1, Y 3, Z 2 and two seats, expected XY YZ YZ. Yours: {' '.join(_p)}."
</script>
<div data-hint>Two conditions for the seat, joined with <code>and</code>. Without the first one, <code>pop</code> fails on an empty queue.</div>
<div data-hint><code>queue and len(left) &lt; room</code>, and <code>del left[name]</code></div>
</py-cell>

**Thirteen passes instead of twenty**, with the same seats, the same model and the same answers. The seats write in 82% of their places instead of 53%.

<predict-q id="i-tail" kind="number" answer="11">

32 tokens and 3 seats. What is the smallest number of passes that any schedule could need?

<div slot="reveal">

**11**: 32 / 3 is 10.7. We needed 13, because at the end the queue was empty and H wrote alone. A server with steady traffic has no such end.

</div>
</predict-q>

### Step 3: run a model with it

So far we counted. Now the seats hold real conversations with the small GPT. Every seat has its own cache. What does a conversation bring into a pass, and what does a new guest find in the seat?

<py-cell id="s3-serve" title="Step 3 · serve five conversations" uses="attention,small_gpt">
<script type="text/x-python" data-part="setup">
gpt = make_gpt()
</script>
<script type="text/x-python" data-part="starter">
CHATS = [("the cat slept", 3), ("where is my order", 9), ("hello", 5), ("the dog did not", 4), ("why", 6)]

def serve(chats, seats):
    queue, answers = list(range(len(chats))), [[] for _ in chats]
    taken, caches = [None] * seats, [None] * seats
    while queue or any(i is not None for i in taken):
        for s in range(seats):
            if taken[s] is None and queue:
                taken[s] = queue.pop(0)
                caches[s] = ____                               # what the new guest finds
        for s, i in enumerate(taken):                          # one pass (a GPU does all seats at once)
            if i is not None:
                prompt, count = chats[i]
                feed = ____ if answers[i] else encode(prompt)  # tokens that this conversation brings
                answers[i].append(best(forward(gpt, feed, caches[s])))
                if len(answers[i]) == count:
                    taken[s] = None
    return [decode(a) for a in answers]

print("two seats:", serve(CHATS, 2))
print("alone:    ", [serve([chat], 1)[0] for chat in CHATS])
</script>
<script type="text/x-python" data-part="solution">
CHATS = [("the cat slept", 3), ("where is my order", 9), ("hello", 5), ("the dog did not", 4), ("why", 6)]

def serve(chats, seats):
    queue, answers = list(range(len(chats))), [[] for _ in chats]
    taken, caches = [None] * seats, [None] * seats
    while queue or any(i is not None for i in taken):
        for s in range(seats):
            if taken[s] is None and queue:
                taken[s] = queue.pop(0)
                caches[s] = new_cache(gpt)                               # what the new guest finds
        for s, i in enumerate(taken):                          # one pass (a GPU does all seats at once)
            if i is not None:
                prompt, count = chats[i]
                feed = answers[i][-1:] if answers[i] else encode(prompt)  # tokens that this conversation brings
                answers[i].append(best(forward(gpt, feed, caches[s])))
                if len(answers[i]) == count:
                    taken[s] = None
    return [decode(a) for a in answers]

print("two seats:", serve(CHATS, 2))
print("alone:    ", [serve([chat], 1)[0] for chat in CHATS])
</script>
<script type="text/x-python" data-part="check">
def _alone(prompt, count):
    text = encode(prompt)
    for _ in range(count):
        text = text + [best(forward(gpt, text))]
    return decode(text[-count:])
_c = [("the cat", 2), ("a dog", 4), ("why not", 3)]
_want, _one, _got = [_alone(*c) for c in _c], serve(_c[:1], 1), serve(_c, 2)
assert _one == _want[:1], f"Even one conversation alone gets a wrong answer: {_one}, expected {_want[:1]}. The cache holds everything except its newest token: bring only that one, in a list."
assert _got == _want, f"Together they get {_got}, alone {_want}. A new guest must find an empty cache, and later bring only its newest token."
</script>
<div data-hint>You built both parts: an empty cache from <code>new_cache</code>, and after the prompt only the newest token, as a list.</div>
<div data-hint><code>new_cache(gpt)</code> and <code>answers[i][-1:]</code></div>
</py-cell>

Both lines print the same five answers. `hello` sat down beside a conversation that was in the middle of its answer, and neither noticed.

Look at one pass in there: one seat may bring a whole prompt (prefill) while the other brings a single token (decode). Both kinds of work share the pass.

### Step 4: what do the users wait?

Now a simulated server with 32 seats. 300 requests arrive at random moments, each with a prompt of 512 tokens. Most answers are short and a few are very long. The first token of a request comes at the end of the pass that reads its prompt.

Tell the simulation how many tokens are in a pass:

<py-cell id="s4-wait" title="Step 4 · the time to the first token" uses="two_phases,seat_sim">
<script type="text/x-python" data-part="starter">
def tokens(prompts, writers):
    """prompts: prompt lengths of those who sit down now. writers: how many others are writing."""
    return ____

for per_second in (5, 20):
    traffic = chats(300, per_second)
    for policy in ("static", "continuous"):
        first, seconds = simulate(traffic, 32, policy, tokens)
        print(f"{per_second:2} a second, {policy:10}: first token after {middle(first):5,.0f} ms (middle), {max(first):5,.0f} ms (worst)")
</script>
<script type="text/x-python" data-part="solution">
def tokens(prompts, writers):
    """prompts: prompt lengths of those who sit down now. writers: how many others are writing."""
    return sum(prompts) + writers

for per_second in (5, 20):
    traffic = chats(300, per_second)
    for policy in ("static", "continuous"):
        first, seconds = simulate(traffic, 32, policy, tokens)
        print(f"{per_second:2} a second, {policy:10}: first token after {middle(first):5,.0f} ms (middle), {max(first):5,.0f} ms (worst)")
</script>
<script type="text/x-python" data-part="check">
_n = tokens([500, 300], 7)
assert _n != 9, "You count people. A newcomer brings its whole prompt, not one token."
assert _n != 800, "The seven who are writing bring one token each. They are in the pass too."
assert _n == 807, f"Two newcomers with 500 and 300 tokens and 7 writers make 807 tokens. Yours: {_n}."
assert tokens([], 4) == 4, "When nobody joins, only the writers count."
</script>
<div data-hint>A newcomer brings all of its prompt. A writer brings one token.</div>
<div data-hint><code>sum(prompts) + writers</code></div>
</py-cell>

| Requests a second | Static: middle, worst | Continuous: middle, worst |
|---|---|---|
| 5 | 846 ms, 3,277 ms | 10 ms, 18 ms |
| 20 | 5,546 ms, 8,899 ms | 10 ms, 20 ms |

At 5 a second the bus has enough seats. The users wait because it is on the road. At 20 a second it cannot keep up at all, and the queue grows as long as the traffic lasts. The lift still has free seats.

These are best-case milliseconds of a simulation. The *order* of the numbers is the lesson, not their size.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 176" role="img" aria-label="Static: wait for the whole batch. Continuous: wait for one pass.">
  <text x="14" y="34" font-size="19">you arrive. you wait for</text>
  <text x="14" y="78" font-size="18">static: the longest answer</text>
  <text x="14" y="112" font-size="18">continuous: one pass</text>
  <path class="ink hl" d="M112 120 Q150 126 186 118"/>
  <text x="14" y="156" font-size="16" class="soft">(if a seat is free)</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: everybody wants the same.** Nine requests, and each answer has exactly 4 tokens. All are there from the start.

<predict-q id="b1-p" kind="choice">

How much does continuous batching save now?

- About a third, as before
- <span data-correct>Nothing</span>
- It is slower, because it checks the seats before every pass

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · equal answers" uses="two_phases,seat_sim">
<script type="text/x-python" data-part="starter">
equal = {name: 4 for name in "ABCDEFGHI"}
mixed = {**equal, "A": 1, "B": 12}

for title, answers in (("equal", equal), ("mixed", mixed)):
    print(title)
    for schedule in (static_passes, continuous_passes):
        passes = schedule(answers, 3)
        print(f"  {schedule.__name__:18} {len(passes):2} passes, {busy(passes):4.0%} busy:", *passes)
</script>
</py-cell>

<div slot="why">

**Nothing: 12 passes in both cases, 100% busy.** The gain does not come from a cleverer GPU. It comes from answers of different length. Change one to 1 token and one to 12, and it is 20 against 16.

So a job that gives every item a label of one token gains little here. A chat gains a lot. There is a second gain that this experiment hides, because nobody arrives late: a newcomer need not wait for the batch.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: do not clean the seat.** Creating a cache costs time. Somebody "optimises" the server: each seat keeps one cache for ever, and nobody empties it when the guest changes.

<predict-q id="b2-p" kind="choice">

Two seats, five conversations. What happens?

- The server crashes when the third one sits down
- All five answers are wrong
- <span data-correct>The first two answers are right. The later ones are wrong, without an error</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the seat is still warm" uses="attention,small_gpt">
<script type="text/x-python" data-part="starter">
gpt = make_gpt()
CHATS = [("the cat slept", 3), ("where is my order", 9), ("hello", 5), ("the dog did not", 4), ("why", 6)]

def serve(chats, seats, clean):
    queue, answers, found = list(range(len(chats))), [[] for _ in chats], {}
    taken, caches = [None] * seats, [new_cache(gpt) for _ in range(seats)]
    while queue or any(i is not None for i in taken):
        for s in range(seats):
            if taken[s] is None and queue:
                taken[s] = queue.pop(0)
                if clean:
                    caches[s] = new_cache(gpt)
                found[taken[s]] = cache_length(caches[s])
        for s, i in enumerate(taken):
            if i is not None:
                feed = answers[i][-1:] or encode(chats[i][0])
                answers[i].append(best(forward(gpt, feed, caches[s])))
                if len(answers[i]) == chats[i][1]:
                    taken[s] = None
    return [decode(a) for a in answers], found

good, _ = serve(CHATS, 2, clean=True)
bad, found = serve(CHATS, 2, clean=False)
for i, (prompt, _) in enumerate(CHATS):
    print(f"{prompt:18} alone {good[i]!r:12} here {bad[i]!r:12} found {found[i]:2} tokens of somebody else")
</script>
</py-cell>

<div slot="why">

`hello` got the seat of `the cat slept` and found 15 tokens in the cache. For the model there is only one text: `hello` continues the stranger's conversation. It answers `rcp,c` instead of `ccp,h`.

With a trained model this is worse than nonsense. The third user can ask "what did I just say?" and read somebody else's prompt. No exception, no log line. And a test with one request, or with as many requests as seats, passes.

Test a scheduler as you did in Step 3: more requests than seats, different lengths, and every answer compared with the answer of the same request alone.

</div>
</break-it>

## In real models

**Where it comes from.** The Orca paper (2022) named the problem: finished requests "cannot return to the client, while newly arrived requests have to wait until the current batch completely finishes". Its answer is *iteration-level scheduling*: the scheduler runs "only a single iteration of the model on the batch" and then decides again. An iteration is our pass.

**What was measured.** Anyscale compared servers in 2023, with the model OPT-13B on one NVIDIA A100 with 40 GB.

| Compared with simple static batching | Tokens per second |
|---|---|
| Static, but with a much faster implementation of the model | 4 times |
| Continuous batching | 8 times |
| Continuous batching and better use of memory (vLLM) | up to 23 times |

The largest factors belong to the traffic with the most varied answer lengths. When the lengths varied little, static and simple continuous batching performed "approximately identically": your Experiment 1. Orca reports 36.9 times the throughput of NVIDIA's FasterTransformer at the same latency, for a model of the size of GPT-3. Both texts were written by people who build such systems, and both compare with servers of that time.

**Today it is the normal case.** In vLLM you do not switch it on. You set its limits:

- `max_num_seqs`: the "maximum number of sequences to be processed in a single iteration". That is our number of seats.
- `max_num_batched_tokens`: the budget of tokens for one pass. You build this rule in Go deeper.
- `scheduling-policy`: `fcfs` (first come, first served) is the default. The other choice is `priority`.

**Do not confuse it with a batch API.** With a [batch API](#/l/12-production/batching-for-cost) *you* hand in many requests and wait up to a day, for a lower price. Continuous batching happens inside the server, between strangers' live requests. You do not see it, except in your latency under load.

<figure class="hand-note">
<svg viewBox="0 0 440 178" role="img" aria-label="Test a scheduler with more requests than seats, mixed lengths, and compare each answer with the same request alone.">
  <text x="14" y="34" font-size="20">test a scheduler with</text>
  <text x="34" y="68" font-size="18">more requests than seats</text>
  <text x="34" y="98" font-size="18">short and long answers, mixed</text>
  <text x="34" y="128" font-size="18">every answer = the same request alone</text>
  <path class="ink hl" d="M32 137 Q180 144 332 135"/>
  <text x="14" y="166" font-size="17" class="soft">one request at a time tests nothing</text>
</svg>
</figure>

**What to do with this as an engineer**

1. Never test a model server with one request at a time, or with equal answer lengths. Both hide the scheduler. Use lengths from your own logs.
2. Do not collect requests in your own code to send them "as a batch" to a server like this. You would build the bus in front of the lift. Send each one when it arrives.
3. If the first token is slow, ask whether all seats are taken. Then more seats, more [copies of the server](#/l/12-production/gpu-serving-and-autoscaling) or shorter answers help, and a faster chip helps less than you hope.

## Go deeper

### How much does the bus waste?

A static batch of n runs as long as its longest answer. So the share of busy places is about

average length ÷ expected length of the longest of n

If the lengths follow an exponential distribution (many short ones, a few long ones, no upper limit), the longest of n is on average `1 + 1/2 + 1/3 + … + 1/n` times the mean. For 8 seats that is 2.72, for 32 seats 4.06. So with 32 seats about a quarter of the places are busy, and *more* seats make the share worse. That is why static batching could not simply be saved with a larger GPU.

### The published experiment, simulated

Anyscale's recipe: 1,000 requests at once, 512 prompt tokens each, exponential answer lengths with a mean of 128, and in each run nothing above a limit. We put the same recipe into our simulator.

<py-cell id="d0-anyscale" title="Run it · the longer the tail, the larger the gain" uses="two_phases,seat_sim">
<script type="text/x-python" data-part="starter">
for longest in (32, 128, 512, 1536):
    traffic = chats(1000, longest=longest)
    total = sum(answer for _, _, answer in traffic)
    static, continuous = (total / simulate(traffic, 32, policy)[1] for policy in ("static", "continuous"))
    print(f"answers up to {longest:5}: {static:5,.0f} and {continuous:5,.0f} tokens a second, {continuous / static:.1f} times")
</script>
</py-cell>

The gain grows from 1.5 to 3.3 times. The direction agrees with the published result. The size does not, and it should not: another GPU, another model, a fixed 32 seats, and a best-case clock. Use a simulator to compare rules, not to predict a server.

### A budget for each pass

A newcomer with a long prompt makes its pass long, and everybody who is writing waits for it. You know the cure from [chunked prefill](#/l/7-inference/prefill-and-decode~chunked-prefill-do-not-block-the-others): cut the prompt. But who decides how much of whose prompt goes into which pass?

vLLM's rule: all writers first. Then waiting prompts fill what is left of the budget, and a prompt that does not fit is cut. Build it. Forty people are writing. Two prompts wait: one with 8,000 tokens, and behind it one with 300.

<py-cell id="d1-budget" title="Exercise · writers first, then prompts" uses="two_phases">
<script type="text/x-python" data-part="starter">
def plan(writers, waiting, budget):
    """waiting: name -> prompt tokens not yet read, in order of arrival. Returns name -> tokens to read in this pass."""
    room, pieces = ____, {}
    for name, left in waiting.items():
        piece = ____
        if piece:
            pieces[name] = piece
        room -= piece
    return pieces

def run(prompts, budget, writers=40):
    waiting, clock, longest, first = dict(prompts), 0, 0, {}
    while waiting:
        pieces = plan(writers, waiting, budget)
        assert pieces and all(0 < p <= waiting[n] for n, p in pieces.items()), f"{pieces} does not fit what is left: {waiting}"
        ms = pass_ms(writers + sum(pieces.values()))
        clock, longest = clock + ms, max(longest, ms)
        for name, piece in pieces.items():
            waiting[name] -= piece
            if waiting[name] == 0:
                del waiting[name]
                first[name], writers = clock, writers + 1
    return first, longest

for budget in (10000, 2048, 512, 64):
    first, longest = run({"long": 8000, "short": 300}, budget)
    print(f"budget {budget:6,}: first token long {first['long']:7,.1f} ms, short {first['short']:7,.1f} ms. Writers wait {longest:5.1f} ms at most")
</script>
<script type="text/x-python" data-part="solution">
def plan(writers, waiting, budget):
    """waiting: name -> prompt tokens not yet read, in order of arrival. Returns name -> tokens to read in this pass."""
    room, pieces = budget - writers, {}
    for name, left in waiting.items():
        piece = min(left, room)
        if piece:
            pieces[name] = piece
        room -= piece
    return pieces

def run(prompts, budget, writers=40):
    waiting, clock, longest, first = dict(prompts), 0, 0, {}
    while waiting:
        pieces = plan(writers, waiting, budget)
        assert pieces and all(0 < p <= waiting[n] for n, p in pieces.items()), f"{pieces} does not fit what is left: {waiting}"
        ms = pass_ms(writers + sum(pieces.values()))
        clock, longest = clock + ms, max(longest, ms)
        for name, piece in pieces.items():
            waiting[name] -= piece
            if waiting[name] == 0:
                del waiting[name]
                first[name], writers = clock, writers + 1
    return first, longest

for budget in (10000, 2048, 512, 64):
    first, longest = run({"long": 8000, "short": 300}, budget)
    print(f"budget {budget:6,}: first token long {first['long']:7,.1f} ms, short {first['short']:7,.1f} ms. Writers wait {longest:5.1f} ms at most")
</script>
<script type="text/x-python" data-part="check">
_a = plan(10, {"x": 50, "y": 30}, 100)
assert _a != {"x": 50, "y": 50}, "y has only 30 tokens left to read."
assert plan(10, {"x": 95}, 100) != {"x": 95}, "95 prompt tokens and 10 writers are 105 tokens. The writers use part of the budget."
assert _a == {"x": 50, "y": 30}, f"10 writers and both prompts are 90 tokens and fit into 100. Yours: {_a}."
assert plan(10, {"x": 80, "y": 30}, 100) == {"x": 80, "y": 10}, f"After 10 writers and 80 tokens of x, 10 places are left for y. Yours: {plan(10, {'x': 80, 'y': 30}, 100)}."
assert plan(10, {"x": 200, "y": 30}, 100) == {"x": 90}, f"x takes all 90 places and y must wait. Yours: {plan(10, {'x': 200, 'y': 30}, 100)}."
</script>
<div data-hint>The writers have used one token each before the first prompt gets anything. Then a prompt takes what it needs or what is left.</div>
<div data-hint><code>budget - writers</code> and <code>min(left, room)</code></div>
</py-cell>

Without a real limit (10,000), the writers stop for 122 ms. With 512 they never wait more than 7.5 ms, and the long prompt is read in 127 ms instead of 122. With 64 only 24 places are left for prompts, and the long one needs 1,444 ms.

Now read the *short* column. With a budget of 512, somebody with 300 tokens waits 132 ms, because 8,000 tokens of somebody else are in front. A fair queue is not a fast one. Swap the two prompts in the code: the short one then needs 7.5 ms, and the long one loses about 5. This is why servers offer priorities, and why some teams send very long prompts to other machines.

The Sarathi-Serve paper calls the combination of both rules "stall-free" scheduling: new requests join "without pausing ongoing decodes".

### A seat costs memory

Why not 1,000 seats? Because every conversation keeps a [KV cache](#/l/7-inference/kv-cache~how-large-does-it-get), and it grows with each token. Anyscale's estimate for its test: after the weights, the 40 GB card has room for about 14,000 tokens of cache.

Nobody knows how long an answer will be. So how much room do you give a newcomer?

- **Reserve** for the worst case: 512 prompt tokens and up to 1,536 answer tokens are 2,048. Safe, and mostly empty.
- **Grow**: count only what is there now. When it does not fit any more, throw somebody out. That is called [[preemption]]. The victim goes back to the queue, and everything it had is read again later.

<py-cell id="d2-memory" title="Exercise · reserve, or grow and throw out" uses="two_phases,seat_sim">
<script type="text/x-python" data-part="starter">
def run(requests, room, reserve, longest=1536):
    """requests: (prompt, answer). Returns (passes, most seats taken, tokens that were read twice)."""
    written, queue, seated = [0] * len(requests), list(range(len(requests))), []
    passes = most = again = 0

    def cost(i):                                          # room for request i in the next pass
        prompt = requests[i][0]
        return ____ if reserve else prompt + written[i] + 1

    while queue or seated:
        while sum(map(cost, seated)) > room:              # it does not fit any more
            victim = seated.pop(____)                     # who has to go?
            queue.insert(0, victim)
            again += requests[victim][0] + written[victim]
        while queue and sum(map(cost, seated)) + cost(queue[0]) <= room:
            seated.append(queue.pop(0))
        most, passes = max(most, len(seated)), passes + 1
        assert passes < 20_000, "20,000 passes and no end. Do the same guests throw each other out again and again?"
        for i in seated:
            written[i] += 1
        seated = [i for i in seated if written[i] < requests[i][1]]
    return passes, most, again

requests = [(prompt, answer) for _, prompt, answer in chats(200)]
for reserve in (True, False):
    passes, most, again = run(requests, 14_000, reserve)
    print(f"{'reserve' if reserve else 'grow':8} {passes:5,} passes, at most {most:2} seats, {again:6,} tokens read again")
</script>
<script type="text/x-python" data-part="solution">
def run(requests, room, reserve, longest=1536):
    """requests: (prompt, answer). Returns (passes, most seats taken, tokens that were read twice)."""
    written, queue, seated = [0] * len(requests), list(range(len(requests))), []
    passes = most = again = 0

    def cost(i):                                          # room for request i in the next pass
        prompt = requests[i][0]
        return prompt + longest if reserve else prompt + written[i] + 1

    while queue or seated:
        while sum(map(cost, seated)) > room:              # it does not fit any more
            victim = seated.pop(-1)                     # who has to go?
            queue.insert(0, victim)
            again += requests[victim][0] + written[victim]
        while queue and sum(map(cost, seated)) + cost(queue[0]) <= room:
            seated.append(queue.pop(0))
        most, passes = max(most, len(seated)), passes + 1
        assert passes < 20_000, "20,000 passes and no end. Do the same guests throw each other out again and again?"
        for i in seated:
            written[i] += 1
        seated = [i for i in seated if written[i] < requests[i][1]]
    return passes, most, again

requests = [(prompt, answer) for _, prompt, answer in chats(200)]
for reserve in (True, False):
    passes, most, again = run(requests, 14_000, reserve)
    print(f"{'reserve' if reserve else 'grow':8} {passes:5,} passes, at most {most:2} seats, {again:6,} tokens read again")
</script>
<script type="text/x-python" data-part="check">
_r = run([(4, 2), (4, 9), (4, 3)], 32, True, longest=12)
assert _r[1] != 1, "Two reservations of 4 + 12 = 16 tokens fit into 32."
assert _r[1] != 3, "Three guests at once, but three reservations of 4 + 12 are 48 tokens, and there is room for 32."
assert run([(4, 2), (4, 9)], 30, True, longest=12)[1] == 1, "A guest with a prompt of 4 and up to 12 new tokens needs 16. Two of them do not fit into 30. Did you count the prompt?"
assert _r == (9, 2, 0), f"Three requests, room 32, longest answer 12: expected 9 passes, 2 seats, nothing read twice. Yours: {_r}."
_g = run([(4, 6), (4, 6)], 14, False)
assert _g[2] != 0, "Two conversations of 10 tokens cannot both stay in a room of 14. Somebody must be thrown out."
assert run([(8, 6), (4, 6)], 18, False)[2] == 7, "Throw out the one who sat down last. It has the least to lose, and the first one always gets to the end."
</script>
<div data-hint>The reservation is the prompt plus the longest answer allowed. The victim is the newest guest, at the end of the list.</div>
<div data-hint><code>prompt + longest</code> and <code>-1</code></div>
</py-cell>

**6 seats against 27.** Growing needs 1,487 passes instead of 4,781, about a third. The price: 19,778 tokens are read twice, because guests were thrown out.

Anyscale suspected the same reason behind the last step from 8 to 23 times: vLLM can "reserve space dynamically instead of ahead-of-time". How the memory is cut into pieces so that this works is the subject of [paged attention](#/l/7-inference/paged-attention).

In vLLM, preemption by recomputing is the default. Its log says `Sequence group 0 is preempted by PreemptionMode.RECOMPUTE mode because there is not enough KV cache space`. For the user it is a pause in the middle of an answer. If you see it often, the docs advise fewer seats, a smaller token budget, or more memory for the cache.

### Trade-offs

| Turn this up | You win | You pay |
|---|---|---|
| Seats | Shorter queue, more tokens a second in all | More cache to read in each pass, so a slower pace for everyone. Earlier preemption |
| Token budget of a pass | Earlier first tokens | Longer pauses for those who are reading |
| Longest answer allowed | Fewer cut answers | With reservation: fewer seats |

Our calculator does not show the first price. It leaves out the time to read the caches. On a real server, measure the pace at the number of users you expect.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| A user sees parts of another conversation | A reused seat was not emptied | More requests than seats, each compared with the same request alone |
| The new server is no faster in the benchmark | One request at a time, or equal lengths | Send mixed lengths, at the rate of your traffic |
| Great throughput, angry users | Somebody measured only tokens per second for all | Report the first token and the pace per user as well |
| An answer pauses in the middle | A long prompt joined, or preemption | Passes with many tokens. The preemption counter |
| Some requests never start | A priority rule always finds somebody more important | The age of the oldest waiting request |
| The same request gives a slightly different answer under load | Rounding depends on what else is in the pass | vLLM "does not guarantee the reproducibility of the results by default, for the sake of performance" |

### Harder exercises

1. Sort `ANSWERS` from longest to shortest before you call both schedules. What happens, and why can a real server not do it? (Static 14, continuous 11 passes. The server does not know the lengths.)
2. In Step 4, use 8 seats instead of 32. At which rate does continuous batching begin to queue as well?
3. In Experiment 2, use five seats for the five conversations. Why does the bug disappear?
### Interview questions

**What is continuous batching?** The server decides before every pass who is in the batch. Finished requests leave at once, waiting ones take their places. With static batching the batch stays together until its longest answer is done.

**Why does it help language models and not image classifiers?** Because answer lengths differ and are unknown in advance. If all items need the same number of passes and arrive together, there is no gain.

**How can requests of different lengths share a pass?** The multiplications with the weights treat every token alone, so tokens of different requests can be stacked. Only attention must stay apart, and there each request uses its own KV cache.

**What limits the number of seats?** Mostly memory for the KV caches. If you reserve for the longest possible answer, you get few seats. If you let caches grow, you get many, and need preemption.

**A long prompt arrives. What do the others feel, and what do you do?** Their next token waits for that pass. Give each pass a token budget: writers first, then pieces of prompts.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Three seats, answers of 2, 9 and 3 tokens. How many passes does this static batch need, and how many of its places write a token?

<div slot="answer">

9 passes, because the longest answer decides. 14 of 27 places write.

</div>
</recall-q>
<recall-q id="r2">

What does a scheduler with continuous batching do before every pass?

<div slot="answer">

It looks for free seats and gives them to waiting requests. Whoever finished in the last pass has already left.

</div>
</recall-q>
<recall-q id="r3">

Which test finds a seat whose cache was not emptied?

<div slot="answer">

More requests than seats, and each answer compared with the answer to the same request alone. With one request per seat the bug is invisible.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anyscale-continuous-batching,orca-paper,sarathi-serve-paper,vllm-optimization"></res-list>
