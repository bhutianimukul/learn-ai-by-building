---
id: 10-agents/context-engineering-trimming
title: Context engineering 2: trim it
build: Three cuts on one agent run: tool definitions, results and history. For each cut a test that says which facts the next step lost, and the bill with and without a prompt cache.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["context-window", "stateless-api", "token-pricing"]
widget: context-engineering-trimming
sources:
  - Anthropic, Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025-09-29
  - Anthropic, Context editing | https://platform.claude.com/docs/en/build-with-claude/context-editing | opened 2026-12-26
  - Anthropic, Tool search tool | https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - Anthropic, Introducing advanced tool use | https://www.anthropic.com/engineering/advanced-tool-use | 2025-11-24
  - Lindenbauer et al., The Complexity Trap: Simple Observation Masking Is as Efficient as LLM Summarization for Agent Context Management | https://arxiv.org/abs/2508.21433 | 2025-08-29
---

The [context inspector](#/l/10-agents/context-engineering-what-fills-the-window) showed where an agent's tokens go: one log was half of the whole run. So cut it. Making a request smaller is easy: delete something. The hard part is to know what the deletion cost. In this lesson you cut the same run in three places and measure two things each time. Does the next step still have what it needs? And did the bill really go down? Once, it goes up.

### What runs on this page

- **The run is the scripted one from the inspector lesson.** An agent looks into a failed nightly job in seven requests. We wrote its texts, and no model was called for it.
- **The token counts are real**, from `o200k_base`, the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family.
- **The test on this run is about the window, not about a model.** It says whether a fact is still there. If it is gone, the model has to guess it or look it up again. If it is there, a model may still miss it.
- **Two small models give the other half.** Under "In real models" you score recordings of them, with and without text they did not need.

## Predict

`read_log` returns 45 lines, 1,428 tokens. They arrive with request 2 of 7, and every later request carries them. You change the tool: it now returns only the last 10 lines, 206 tokens.

<predict-q id="p-tail" kind="number" answer="7332">

How many tokens does the whole run save?

<div slot="reveal">

**7,332.** 1,222 tokens less, in each of requests 2 to 7. That is 44% of the 16,637 tokens the run sends.

One line in one tool. And the agent loses nothing here: the error, the stack trace and "exported=36/40" are all in the last 10 lines. But you know that only because you looked. The rest of this lesson is about looking.

</div>
</predict-q>

## Play

The run again, with the issue tracker connected: ten tools the agent never uses. The four lists each cut something. Under a request you see what the next step needs and can no longer find.

1. Get the last request under 4,000 tokens with one change. There are several ways.
2. Set old tool results to **keep the newest 1**. Which step breaks?
3. Set old messages to **send only the newest 4**. What did the agent forget?
4. Keep everything except old results, and go from **all** to **the newest 3**. Compare the last two lines of the table.

<trim-bench id="bench"></trim-bench>

The player sends the trimmed run, one request after the other. Faded parts come from the cache.

<flow-player flow="trim-run" input-from="#bench" title="What the cut does to the next step, and to the bill"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Three places to cut. Before it enters: fewer tools, shorter results. After it was used: old results. Never blindly: what the user said.">
  <text x="14" y="32" font-size="20">before it enters</text>
  <text x="30" y="60" font-size="17" class="soft">fewer tools, short results</text>
  <path class="ink hl" d="M12 40 Q80 46 156 39"/>
  <text x="14" y="112" font-size="20">after it was used</text>
  <text x="30" y="140" font-size="17" class="soft">old results, in one go</text>
  <text x="14" y="192" font-size="20">by age alone</text>
  <path class="ink no" d="M8 187 L134 180"/>
  <text x="30" y="220" font-size="17" class="soft">the task is the oldest text</text>
</svg>
</figure>

A cut can happen at two moments. **Before a text enters the window**, you decide that it never goes in. **After it was used**, you take it out again. The first is a change to a tool or to a list. The second rewrites the past.

| Cut | What you do | What can be lost |
|---|---|---|
| **Tool definitions** | Leave out tools this task does not need, or offer one search tool that loads them | The model does not know a tool exists |
| **Results, at the source** | The tool returns less: the end of a log, matches only, a page | The line that mattered was in the part you cut |
| **Old results** | Replace the text by a short note, and keep the request that asked for it. This is [[tool result clearing|tool-result-clearing]] | The exact text, when a later step needs it |
| **Old messages** | Drop the oldest turns | What the user asked for |

Dropping is not the only way with old turns. [Compaction](#/l/10-agents/compaction-build-it) has a model write a summary of them. It costs a model call, and trimming does not.

<catch-up id="stateless-api">

In this lesson: that is why trimming is possible at all. Your code builds each request, so it can leave something out of the next one. The model will not notice that there was more.

</catch-up>

### Which facts does a step need?

"Nothing important was lost" is a feeling. Make it a test. For each request, write down what the next step has to find in the window. Our agent's fifth step edits a settings file, and for that it needs four things:

| It needs | It stands in |
|---|---|
| the exact text to replace | the result of `read_file`, two results back |
| the rule about timeouts | the attached conventions |
| how far the job got | the log, and one sentence the agent wrote itself |
| "Do not change the retry settings" | the user's first message |

<predict-q id="p-note" kind="choice">

You remove the log before request 5. Can the step still know how far the job got?

- No, the log was the only place
- <span data-correct>Yes, the agent wrote "with 4 of 40 batches left" when it read the log</span>
- Yes, the model remembers the log from request 2

<div slot="reveal">

**Yes, from its own sentence.** The agent's words are history, and clearing results leaves history alone. A model that says what it found before it goes on leaves notes for itself. That is a reason to ask for such a sentence in the instructions.

The last answer is the trap. A model remembers nothing between requests. What you do not send does not exist.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 450 150" role="img" aria-label="The log, 1,428 tokens, is replaced by a note of 17 tokens. The agent's sentence, 4 of 40 batches left, stays.">
  <text x="12" y="34" font-size="19">the log: 1,428 tokens</text>
  <path class="ink no" d="M8 29 L196 22"/>
  <text x="214" y="34" font-size="17" class="soft">→ a note of 17 tokens</text>
  <text x="12" y="84" font-size="19">"4 of 40 batches left"</text>
  <path class="ink hl" d="M10 93 Q100 100 200 92"/>
  <text x="214" y="84" font-size="17" class="soft">the agent's own words stay</text>
  <text x="12" y="132" font-size="16" class="soft">the raw text goes, the finding remains</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `make_requests(tracker=False, log="all")` builds the seven requests, and `log="tail"` gives the short log. `total(request)` counts tokens. `NEEDS[i]` lists the facts for the step after request i + 1. `PLACEHOLDER` is the note that replaces a removed result.

### Step 1: clear old results

The request that asked for the result must stay, with its id. An API expects a result for every request. So you do not delete the block, you replace its text.

<py-cell id="s1-clear" title="Step 1 · keep the newest results" uses="context_run,trim_run">
<script type="text/x-python" data-part="starter">
import copy

def clear_old(request, keep):
    new = copy.deepcopy(request)                  # never change what you may need again
    results = [block for message in new["messages"] for block in message["content"]
               if block["type"] == "tool_result"]
    for block in results[____]:                   # all but the newest `keep`
        if count(block["content"]) > count(PLACEHOLDER):      # a tiny result is not worth it
            ____
    return new

requests = make_requests()
for keep in (6, 3, 2, 1):
    print(f"keep {keep}:", [total(clear_old(r, keep)) for r in requests])
print(clear_old(requests[4], 2)["messages"][2])
</script>
<script type="text/x-python" data-part="solution">
import copy

def clear_old(request, keep):
    new = copy.deepcopy(request)                  # never change what you may need again
    results = [block for message in new["messages"] for block in message["content"]
               if block["type"] == "tool_result"]
    for block in results[:-keep]:                 # all but the newest `keep`
        if count(block["content"]) > count(PLACEHOLDER):      # a tiny result is not worth it
            block["content"] = PLACEHOLDER
    return new

requests = make_requests()
for keep in (6, 3, 2, 1):
    print(f"keep {keep}:", [total(clear_old(r, keep)) for r in requests])
print(clear_old(requests[4], 2)["messages"][2])
</script>
<script type="text/x-python" data-part="check">
_r = make_requests()
_got = clear_old(_r[4], 2)
_res = [b for m in _got["messages"] for b in m["content"] if b.get("type") == "tool_result"]
assert len(_res) == 4, f"Request 5 has 4 tool results, and all 4 blocks must stay. Yours has {len(_res)}. Replace the text, not the block."
assert _res[0]["content"] == PLACEHOLDER, "The oldest result, the log, should now hold the PLACEHOLDER: block['content'] = PLACEHOLDER. And check the slice: results[:-keep] is everything but the last `keep`."
assert _res[3]["content"] != PLACEHOLDER and _res[2]["content"] != PLACEHOLDER, "You removed one of the newest results. results[:-keep] stops before the last `keep`. results[keep:] does the opposite."
assert _res[0]["tool_use_id"] == "toolu_01", "The id of the result must stay, so that it still answers its request."
assert total(clear_old(_r[4], 2)) == 1243, f"Request 5 with the newest 2 results should be 1,243 tokens. Yours is {total(clear_old(_r[4], 2)):,}."
assert total(_r[4]) == 2712, "The original request was changed. Work on the copy, `new`."
</script>
<div data-hint>A slice with a negative end leaves out the last ones: <code>results[:-keep]</code>.</div>
<div data-hint>A block is a dictionary: <code>block["content"] = PLACEHOLDER</code>.</div>
</py-cell>

Look at `keep 2`: request 4 falls from 2,542 to 1,131 tokens, because the log is gone. The placeholder tells the model that something was there and how to get it back. Without it, an empty result looks like a job that has no log.

### Step 2: test what the next step needs

<py-cell id="s2-missing" title="Step 2 · is it still in the window?" uses="context_run,trim_run" needs="s1-clear">
<script type="text/x-python" data-part="starter">
def missing(request, needs):
    text = window_text(request)                   # everything except the tool definitions
    # A fact may stand in several places. One of them is enough.
    return [name for name, places in needs if not ____(place in text for place in places)]

for name, places in NEEDS[4]:
    print(f"{name:27}{places}")
print()
requests = make_requests()
for keep in (6, 3, 2, 1):
    lost = {i + 1: missing(clear_old(r, keep), ____) for i, r in enumerate(requests)}
    print(f"keep {keep}:", {n: names for n, names in lost.items() if names})
</script>
<script type="text/x-python" data-part="solution">
def missing(request, needs):
    text = window_text(request)                   # everything except the tool definitions
    # A fact may stand in several places. One of them is enough.
    return [name for name, places in needs if not any(place in text for place in places)]

for name, places in NEEDS[4]:
    print(f"{name:27}{places}")
print()
requests = make_requests()
for keep in (6, 3, 2, 1):
    lost = {i + 1: missing(clear_old(r, keep), NEEDS[i]) for i, r in enumerate(requests)}
    print(f"keep {keep}:", {n: names for n, names in lost.items() if names})
</script>
<script type="text/x-python" data-part="check">
_r = make_requests()
assert missing(clear_old(_r[4], 2), NEEDS[4]) == [], f"With the newest 2 results, request 5 has all it needs. Yours says {missing(clear_old(_r[4], 2), NEEDS[4])} is gone. The log is gone, but the agent's own sentence says '4 of 40 batches'. One place is enough: any, not all."
assert missing(clear_old(_r[4], 1), NEEDS[4]) == ["the exact text to replace"], f"With only the newest result, the settings file is gone, and with it the exact text to replace. Yours says {missing(clear_old(_r[4], 1), NEEDS[4])}."
assert missing({"tools": [], "system": "", "messages": []}, [("a", ["x", "y"])]) == ["a"], "An empty window misses everything."
assert isinstance(lost, dict) and lost == {**{n: [] for n in range(1, 8)}, 5: ["the exact text to replace"]}, f"In the last round (keep 1) only request 5 should miss something. Yours: {lost}. Request i + 1 is tested against NEEDS[i]."
</script>
<div data-hint>One place is enough, so the function is <code>any</code>.</div>
<div data-hint><code>enumerate</code> starts at 0, and so does the list: <code>NEEDS[i]</code>.</div>
</py-cell>

Two results are enough for this run, and one is not. With one, the agent would have to write the text to replace from memory it does not have. The edit fails, or the agent reads the file again: one more step, one more request.

### Step 3: compare the cuts

Now the run with the tracker, which did not fit: request 7 needs 4,210 tokens and may have 4,000. `swap_tracker` takes the ten definitions out and puts in one tool, `find_tools`, that can look them up.

<py-cell id="s3-compare" title="Step 3 · size and losses, side by side" uses="context_run,trim_run" needs="s1-clear,s2-missing">
<script type="text/x-python" data-part="starter">
def report(requests):
    return {"sent": ____,                         # tokens over the whole run
            "largest": ____,                      # the request that has to fit
            "lost": [(i + 1, name) for i, r in enumerate(requests) for name in missing(r, NEEDS[i])]}

full = make_requests(tracker=True)
search = [swap_tracker(r) for r in full]
short = [swap_tracker(r) for r in make_requests(tracker=True, log="tail")]
plans = {"as it was": full,
         "tracker behind a search": search,
         "  + short log": short,
         "  + keep 2 results": [clear_old(r, 2) for r in short],
         "  + keep 1 result": [clear_old(r, 1) for r in short]}
for name, requests in plans.items():
    row = report(requests)
    print(f"{name:25}{row['sent']:7,} sent{row['largest']:7,} largest   {row['lost'] or 'nothing lost'}")
</script>
<script type="text/x-python" data-part="solution">
def report(requests):
    return {"sent": sum(total(r) for r in requests),            # tokens over the whole run
            "largest": max(total(r) for r in requests),         # the request that has to fit
            "lost": [(i + 1, name) for i, r in enumerate(requests) for name in missing(r, NEEDS[i])]}

full = make_requests(tracker=True)
search = [swap_tracker(r) for r in full]
short = [swap_tracker(r) for r in make_requests(tracker=True, log="tail")]
plans = {"as it was": full,
         "tracker behind a search": search,
         "  + short log": short,
         "  + keep 2 results": [clear_old(r, 2) for r in short],
         "  + keep 1 result": [clear_old(r, 1) for r in short]}
for name, requests in plans.items():
    row = report(requests)
    print(f"{name:25}{row['sent']:7,} sent{row['largest']:7,} largest   {row['lost'] or 'nothing lost'}")
</script>
<script type="text/x-python" data-part="check">
_a = report(make_requests(tracker=True))
assert _a["sent"] == 24701, f"The untouched run sends 24,701 tokens. Yours says {_a['sent']:,}. Add up total(r) for every request."
assert _a["largest"] == 4210, f"The largest request of that run has 4,210 tokens. Yours says {_a['largest']:,}. Use max(total(r) for r in requests), the size and not the request itself."
_b = report(plans["  + keep 1 result"])
assert _b["sent"] == 8181 and _b["lost"] == [(5, "the exact text to replace")], f"The last plan sends 8,181 tokens and loses one fact at request 5. Yours: {_b}."
</script>
<div data-hint><code>sum(total(r) for r in requests)</code></div>
<div data-hint>The same with <code>max</code>. The window has to hold the largest request, not the average.</div>
</py-cell>

From 24,701 to 9,886 tokens with the first two cuts, and nothing lost. They act before the text enters. Clearing old results adds little after that: 1,243 tokens with two kept. The last row saves 462 more and breaks a step.

### Step 4: the bill with a cache

So far we counted tokens. A provider charges less for the start of a request when it is exactly the start of an earlier one. This is [[prompt caching|prompt-caching]], covered in [Cost 2](#/l/12-production/prompt-and-semantic-caching).

<catch-up id="token-pricing">

In this lesson: Claude Sonnet 5.6, per million input tokens. Fresh $2. Written to the cache $2.50. Read from the cache $0.10. Output is the same in every plan, so we leave it out.

</catch-up>

`shared_prefix(old, new)` is given: the tokens at the start of `new` that repeat `old`. They are read. Everything after them is written.

<py-cell id="s4-cost" title="Step 4 · reads are cheap, writes are not" uses="context_run,trim_run">
<script type="text/x-python" data-part="starter">
def cached_cost(requests):
    dollars, before = 0, None
    for request in requests:
        read = shared_prefix(before, request) if before else 0      # nothing is cached at first
        written = ____
        dollars += (read * PRICE["read"] + ____) / 1_000_000
        before = request
    return dollars

print(PRICE)
for name, requests in {"as it was": make_requests(tracker=True),
                       "tracker behind a search": [swap_tracker(r) for r in make_requests(tracker=True)],
                       "  + short log": [swap_tracker(r) for r in make_requests(tracker=True, log="tail")]}.items():
    print(f"{name:25}no cache {plain_cost(requests) * 100:.2f} cents   with a cache {cached_cost(requests) * 100:.2f} cents")
</script>
<script type="text/x-python" data-part="solution">
def cached_cost(requests):
    dollars, before = 0, None
    for request in requests:
        read = shared_prefix(before, request) if before else 0      # nothing is cached at first
        written = total(request) - read
        dollars += (read * PRICE["read"] + written * PRICE["write"]) / 1_000_000
        before = request
    return dollars

print(PRICE)
for name, requests in {"as it was": make_requests(tracker=True),
                       "tracker behind a search": [swap_tracker(r) for r in make_requests(tracker=True)],
                       "  + short log": [swap_tracker(r) for r in make_requests(tracker=True, log="tail")]}.items():
    print(f"{name:25}no cache {plain_cost(requests) * 100:.2f} cents   with a cache {cached_cost(requests) * 100:.2f} cents")
</script>
<script type="text/x-python" data-part="check">
_r = make_requests()
_one = cached_cost(_r[:1]) * 1e6
assert abs(_one - 822 * 2.5) < 1, f"The first request is written in full: 822 tokens at $2.50 per million. Yours costs {_one / 822:.2f} per million tokens. Writing uses PRICE['write']."
_two = cached_cost(_r[:2]) * 1e6
assert abs(_two - (822 * 2.5 + 822 * 0.1 + 1456 * 2.5)) < 1, "Request 2 reads 822 tokens and writes the other 1,456. Written is what was not read: total(request) - read."
assert abs(cached_cost(_r) * 100 - 0.9003) < 0.001, f"The run without the tracker costs 0.90 cents with a cache. Yours: {cached_cost(_r) * 100:.2f}."
</script>
<div data-hint>What was not read is written: <code>total(request) - read</code>.</div>
<div data-hint><code>written * PRICE["write"]</code></div>
</py-cell>

With a cache, the two early cuts still take the bill from 1.26 to 0.56 cents. They make each request smaller and leave its start alone from one request to the next. We assume that every write is found again and ignore minimum sizes, so read these as the best case.

## Break it

<break-it id="b1">

**Experiment 1: cut by age.** A colleague keeps it simple: send the system prompt and the newest 4 messages. "The old ones are old."

<predict-q id="b1-p" kind="choice">

Which fact does this lose that clearing results never lost, however few you kept?

- The rule about timeouts
- The exact text to replace
- <span data-correct>The user's "Do not change the retry settings"</span>
- The test result

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the newest four messages" uses="context_run,trim_run">
<script type="text/x-python" data-part="starter">
requests = make_requests()
for label, trimmed in {"everything": requests, "newest 4 messages": [last_messages(r, 4) for r in requests]}.items():
    print(label, [total(r) for r in trimmed], f"sum {sum(map(total, trimmed)):,}, {cached_cost(trimmed) * 100:.2f} cents with a cache")
    for i, r in enumerate(trimmed):
        for name in missing(r, NEEDS[i]):
            print(f"   request {i + 1} has lost: {name}")
print("\nrequest 5 now begins with:", last_messages(requests[4], 4)["messages"][0]["content"][0]["text"])
</script>
</py-cell>

<div slot="why">

**The user's limit.** The question is the oldest message, so it is the first to go. From request 3 on, the agent works without its task. It still has the settings file, which imports the retry settings, and nothing that says to leave them alone.

The run sends 45% fewer tokens, looks healthy, and may do what the user forbade. No error appears anywhere.

Age is a bad measure of worth. The task is old and always needed. A log is young and used up after one step. If you must drop turns, keep the first user message and every instruction that came later, and drop whole pairs of request and result. Look at the cost too: 1.31 cents against 0.90. That is experiment 2.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: tidy up before every request.** We keep the newest 3 results, and remove one more old one each time it is due. Nothing is lost, step 2 showed that. The run sends 27% fewer tokens.

<predict-q id="b2-p" kind="choice">

What happens to the bill for input when the provider caches?

- It falls by about 27%
- It falls, but by less
- <span data-correct>It rises</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · fewer tokens, higher bill" uses="context_run,trim_run">
<script type="text/x-python" data-part="starter">
requests = make_requests()
tidy = [clear_old(r, 3) for r in requests]
for label, run in {"keep everything": requests, "keep the newest 3": tidy}.items():
    print(f"{label:18}{sum(map(total, run)):7,} tokens   no cache {plain_cost(run) * 100:.2f} cents   with a cache {cached_cost(run) * 100:.2f} cents")

print("\nrequest   total    read written")
for n in range(1, 7):
    read = shared_prefix(tidy[n - 1], tidy[n])
    print(f"{n + 1:7}{total(tidy[n]):8,}{read:8,}{total(tidy[n]) - read:8,}")
</script>
</py-cell>

<div slot="why">

**It rises, from 0.90 to 1.07 cents, 19% more.** Without a cache it would have fallen by 27%.

The table shows why. Up to request 4, each request writes only its new part: request 4 reads 2,399 tokens and writes 143. Request 5 replaces the log near the start. Everything after the log has moved, so the cache no longer matches: it reads only 850 tokens and writes 451, at 25 times the price of a read. Requests 6 and 7 each remove another result and break the start again. They write 444 and 533 tokens.

You know this from build caches: change a file in the first layer, and every layer above it is rebuilt.

So clear rarely, and a lot at once. Then the new start stays the same for many requests. How many are enough? Go deeper works it out.

</div>
</break-it>

## In real models

### Two small models, with and without the extra text

Our window test cannot say whether extra text hurts a model. These recordings can, for two small ones. They come from [Prompting 4](#/l/8-building/prompting-long-documents): 24 questions about invented notes, asked with 20 notes, with 5, with the right note alone, and with none.

<py-cell id="m1-recorded" title="Quality and size, on recorded replies" uses="long_runs">
<script type="text/x-python" data-part="starter">
print("in the window        input tokens   135M model    1.7B model")
for label, key in [("20 notes", "plain-20"), ("5 notes", "plain-5"), ("the right note only", "oracle"), ("no notes", "closed")]:
    low, high = TOKENS_IN[key]
    asked = 24 * len(POSITIONS[key])              # every place of the right note counts
    right = [sum(recall(key, p, runs) for p in POSITIONS[key]) for runs in (RUNS, RUNS_17)]
    print(f"{label:21}{low:4} to {high:3}   " + "   ".join(f"{r:3} of {asked:3} {r / asked:4.0%}" for r in right))
</script>
</py-cell>

Read the columns separately. The smaller model goes from 28% right with 20 notes to 83% with the right note only, when 19 notes it did not need are gone. For the larger one the extra text made no difference this test can see: 98% with 20 notes, 96% with one. With 5 notes they got 35% and 100%. It got the same quality from an eighth of the tokens. And the last row is the bad cut: remove the one note that mattered, and both get nothing right.

So trimming can raise quality, or leave it and save money. Which of the two you get depends on the model. That you lose everything with a wrong cut does not. These are small models and short notes, about 860 tokens at most, so take the method and not the percentages.

### Measured on coding agents

A 2025 paper compared three ways on 500 software tasks (SWE-bench Verified), with one agent: keep everything, replace results older than 10 turns by a short note, or have a model summarise. <claim-tag kind="documented"></claim-tag>

| Model | Everything: solved, cost | Old results cleared | Summary |
|---|---|---|---|
| Qwen3-Coder 480B | 53.4%, $1.29 | 54.8%, $0.61 | 53.8%, $0.64 |
| Gemini 2.5 Flash | 32.8%, $0.41 | 35.6%, $0.18 | 36.0%, $0.24 |
| Gemini 2.5 Flash, thinking | 40.4%, $0.56 | 36.4%, $0.24 | 31.4%, $0.25 |

Clearing roughly halved the cost in these three rows, and it was no worse at solving than the summary in two of them. The third row is the warning: four points fewer solved. The table leaves out a smaller model, Qwen3-32B. It solved 15% instead of 17% at half the cost, and with thinking 24.6% instead of 23.0% for only 10% less. The authors add that the best number of turns to keep depended on the agent, and that they tested only software tasks, where results are long. In their count results were about 84% of an average turn.

<right-now checked="2026-12-26">

**What Anthropic's API does for you.** <claim-tag kind="documented"></claim-tag>

- **Clearing.** Context editing, in beta, "clears the oldest tool results in chronological order" and puts a placeholder in their place. By default it starts at 100,000 input tokens and keeps the last 3 tool uses. `exclude_tools` protects results you name. `clear_at_least` sets the least it must remove, because clearing "invalidates cached prompt prefixes". The docs call server-side compaction "the primary strategy" for long conversations, and this the finer tool.
- **Tools.** With `defer_loading: true` a definition stays out of the window until the model finds it with a search tool. The docs advise it from 10 tools or 10,000 tokens of definitions, with the 3 to 5 most used tools left in. They say a model's choice of tool "degrades once you exceed 30–50 available tools". In Anthropic's own test, Opus 4 went from 49% to 74% with tool search.

Sources: [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) · [Tool search](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) · [Advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use)

</right-now>

**What to do with this as an engineer**

1. Cut before the window first: shorter results, fewer tools. It saves in every way of counting.
2. Clear old results when the window needs room, in one large step, and never the newest ones.
3. Keep what the user said, word for word.
4. Run your evaluation set before and after each cut, and look at cost per solved task. Tokens per request are only a hint.

## Go deeper

### When does clearing pay?

You clear once. The tokens after the cut were cached, and now they are written again: each costs the write price instead of the read price. In return, every request from now on reads less.

- One-time cost: `after × (write − read)`, where `after` is the number of cached tokens behind the cut.
- Saved per request: `cleared × read`.

<py-cell id="d1-payback" title="Exercise · how many requests until it pays" uses="context_run,trim_run">
<script type="text/x-python" data-part="starter">
import math

def requests_to_pay(cleared, after, read=PRICE["read"], write=PRICE["write"]):
    once = ____
    saved_each = ____
    return math.ceil(once / saved_each)

run = make_requests()
print("nothing cleared:            ", f"{cached_cost(run) * 100:.3f} cents")
for at in (4, 5, 6):                              # clear the log once, from this request on
    after = total(run[at - 2]) - total(run[1])    # what the last request held behind the log
    print(f"log cleared at request {at}:    {cached_cost(clear_once(run, at, 1)) * 100:.3f} cents.",
          f"Pays after {requests_to_pay(1428 - 17, after)} requests, and {8 - at} are left")
print("a long run, 50,000 cleared, 20,000 behind:", requests_to_pay(50_000, 20_000))
</script>
<script type="text/x-python" data-part="solution">
import math

def requests_to_pay(cleared, after, read=PRICE["read"], write=PRICE["write"]):
    once = after * (write - read)
    saved_each = cleared * read
    return math.ceil(once / saved_each)

run = make_requests()
print("nothing cleared:            ", f"{cached_cost(run) * 100:.3f} cents")
for at in (4, 5, 6):                              # clear the log once, from this request on
    after = total(run[at - 2]) - total(run[1])    # what the last request held behind the log
    print(f"log cleared at request {at}:    {cached_cost(clear_once(run, at, 1)) * 100:.3f} cents.",
          f"Pays after {requests_to_pay(1428 - 17, after)} requests, and {8 - at} are left")
print("a long run, 50,000 cleared, 20,000 behind:", requests_to_pay(50_000, 20_000))
</script>
<script type="text/x-python" data-part="check">
assert requests_to_pay(1000, 1000) == 24, f"With 1,000 cleared and 1,000 behind the cut: 1,000 × 2.40 once, 1,000 × 0.10 saved each time, so 24 requests. Yours: {requests_to_pay(1000, 1000)}. Once is after × (write - read), saved is cleared × read."
assert requests_to_pay(50_000, 20_000) == 10, f"50,000 cleared and 20,000 behind should pay after 10 requests. Yours: {requests_to_pay(50_000, 20_000)}."
assert requests_to_pay(1000, 1000, read=0.2, write=2.5) == 12, "Use the read and write arguments, not fixed numbers."
</script>
<div data-hint>Once: <code>after * (write - read)</code>. Those tokens would have been read, and are written.</div>
<div data-hint>Each later request no longer reads the cleared tokens: <code>cleared * read</code>.</div>
</py-cell>

The formula and the simulated bills agree. Cleared at request 4, the log pays back after 3 requests, 4 are left, and the run gets cheaper: 0.877 against 0.900 cents. One request later it needs 5 and has 3, and the run gets dearer. At these prices the rule is short: 24 × (tokens behind the cut) ÷ (tokens cleared).

<figure class="hand-note">
<svg viewBox="0 0 450 116" role="img" aria-label="A request as a bar: the start stays cached, the cleared part is large, the part behind it is written again.">
  <path class="ink" d="M12 30 L110 30 L110 58 L12 58 Z"/>
  <path class="ink no" d="M110 30 L320 30 L320 58 L110 58 Z"/>
  <path class="ink hl" d="M320 30 L430 30 L430 58 L320 58 Z"/>
  <text x="18" y="84" font-size="16" class="soft">still cached</text>
  <text x="160" y="84" font-size="16" class="soft">cleared: saves each time</text>
  <text x="346" y="84" font-size="16" class="soft">behind it:</text>
  <text x="346" y="104" font-size="16" class="soft">paid again</text>
</svg>
</figure>

Two things follow. Clear what is large and has little behind it. And do not clear near the end of a run. Money is also not the only reason: when the window is full, you clear at any price, and a model may read a shorter window better.

### A result can say what was cut

The short log in this run is just the last 10 lines. The model sees no sign that 35 lines are missing. It might report "the log shows only two batches". A good short result says so: `[35 earlier lines not shown. read_log(job, from_line=1) returns them.]` [Tool design 2](#/l/10-agents/tool-design-inputs-and-errors) builds such results.

"The last 10 lines" is also a guess about logs. It fits a job that dies with a stack trace. If the cause is a warning in line 12, the tail hides it, and your facts test on this one run would never tell you. Collect failed runs of several kinds and write the needed facts for each.

### Write the facts test for your own agent

You have no script that says what the next step needs. You have [traces](#/l/12-production/traces) of runs that ended well. Look at each tool request in them and ask where its arguments came from. If the model sent `path: export/config.py`, that text stood somewhere in its window.

That can be automated in part. Write the search: for each argument of the request that follows, which results held it, and how old was the youngest?

<py-cell id="d2-origin" title="Exercise · how far back does a step reach?" uses="context_run,trim_run">
<script type="text/x-python" data-part="starter">
def reach(results, value):
    """1 if the newest result holds the value, 2 for the one before, ... None if no result does."""
    for back, text in enumerate(____, start=1):   # the newest first
        if ____:
            return back
    return None

seen = []                                         # results so far, oldest first
for step in STEPS:
    for name, value in step["input"].items():
        for line in value.splitlines():
            print(f"{step['name']:12}{name:8}{line[:44]:46}{reach(seen, line)}")
    seen.append(step["result"])
</script>
<script type="text/x-python" data-part="solution">
def reach(results, value):
    """1 if the newest result holds the value, 2 for the one before, ... None if no result does."""
    for back, text in enumerate(reversed(results), start=1):      # the newest first
        if value in text:
            return back
    return None

seen = []                                         # results so far, oldest first
for step in STEPS:
    for name, value in step["input"].items():
        for line in value.splitlines():
            print(f"{step['name']:12}{name:8}{line[:44]:46}{reach(seen, line)}")
    seen.append(step["result"])
</script>
<script type="text/x-python" data-part="check">
assert reach(["a log", "a file", "a test"], "log") == 3, f"The log is the oldest of three results, so the answer is 3. Yours: {reach(['a log', 'a file', 'a test'], 'log')}. Go through reversed(results), and test value in text."
assert reach(["x here", "y", "x again"], "x") == 1, "When several results hold the value, the newest counts: 1."
assert reach([], "x") is None and reach(["a"], "b") is None, "Return None when no result holds the value."
</script>
<div data-hint><code>reversed(results)</code> gives the newest first.</div>
<div data-hint><code>value in text</code></div>
</py-cell>

The largest number is 3: the path of the settings file, from the search. But the path also stands in the agent's own earlier request, and clearing leaves requests alone. The text to replace stands only in a result, 2 back. So 2 is what this run needs, as step 2 found. For your agent, take the largest reach over many good runs and add some room. `None` means that no result held the value: it came from the user, or the model wrote it.

The limit of this search: it finds copied text only. The new timeout, 60, was computed from a rule in one place and a number in another, and no search for "60" leads there.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The API refuses the request after trimming | A tool request lost its result, or the other way round | Count ids on both sides. Drop pairs |
| Tokens went down and the bill went up | Something near the start changes on every request | Compare two requests in a row with `shared_prefix` |
| The agent reads the same file again and again | Its result is cleared before it is used | Count repeated tool requests before and after the cut |
| The agent ignores a rule the user gave | The first message was dropped | Search the last request for the user's words |
| It says that a tool does not exist | It was put behind a search, and the instructions do not mention it | Name the hidden groups in one line of the prompt |
| Trimming works in tests and fails in long runs | Test runs never reach the trigger | Lower the trigger in one test, so that it fires |

### In production

- **Trim a copy.** Keep the full history in your store, and build each request from it. Then a bad rule can be changed, and a run can be replayed.
- **Log each cut**: what was removed, how many tokens, at which request. Without it, a wrong answer after a cut looks like a bad model.
- **Watch repeated tool requests.** A rise after a release is the first sign that you clear too early.
- **Count the whole job.** A cut that causes one extra step has to earn back that step's request and its output. The measure is [cost per successful task](#/l/12-production/cost-per-successful-task).

### Harder exercises

1. Write `clear_when(requests, limit, keep)`: clear only when a request is over `limit` tokens, and leave cleared results cleared. Compare its bill with experiment 2.
2. The attached file is read again in step 4 of the run. Replace the second copy by a note that points to the first. What does it save, and what does it do to the cache?
3. Protect one tool: results of `read_file` are never cleared. Which `keep` is now safe for the rest?

### Interview questions

**An agent's requests are too long. What do you cut first?**
I look at which part is largest over the run. Then I cut at the source: a limit on what a tool returns, and fewer tools for the task. That is cheap and does not disturb the cache. Clearing old results comes next, then a summary. What the user said stays.

**You removed old tool results and the bill went up. Why?**
The change was near the start of the request, so everything behind it was no longer a cache hit and was written again. If that happens on every request, the cache never helps. I clear rarely and in large pieces, when enough requests are left to pay for it.

**How do you know that a cut did no harm?**
Two tests. In code: for known runs, is each fact that the next step used still in the window? Then with the model: the same tasks before and after, comparing solved tasks and cost per solved task. The first is free and finds clear losses. Only the second sees what the model does.

**Clear or summarise?**
Clearing costs no model call and keeps the agent's own words. In a study on coding agents it solved about as many tasks as a summary for most models, at similar or lower cost. A summary is needed when the history itself, not the results, fills the window.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

You clear old tool results. What stays in their place, and why is each part needed?

<div slot="answer">

The request that asked for the result, the result block with its id, and a short note as its text. The id is needed because every tool request must have a result. The note tells the model that something was removed and can be fetched again.

</div>
</recall-q>
<recall-q id="r2">

Clearing a little before every request sent 27% fewer tokens and cost 19% more. Explain it.

<div slot="answer">

Each cut changed the request near its start. The cache only matches from the start, so everything after the cut was written again at the high price instead of being read at the low one. Clear rarely, a lot at once, and with enough requests left.

</div>
</recall-q>
<recall-q id="r3">

Why is "send the newest messages" a dangerous rule for an agent?

<div slot="answer">

The user's task and limits are in the oldest message, so they go first. The run carries on without an error and may do what the user forbade. Cut by what is used up, not by age.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-effective-context-engineering,anthropic-context-editing,lindenbauer-complexity-trap,anthropic-tool-search-tool,anthropic-advanced-tool-use,anthropic-prompt-caching"></res-list>
