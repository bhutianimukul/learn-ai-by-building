---
id: 13-inside-claude-codex/one-prompt-end-to-end
title: One prompt, end to end
build: A trace reader for a coding agent. It says who wrote every item the model read, rebuilds each request, reads both vendors' usage counts, and checks whether the final answer is backed by a test that really ran.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "stateless-api", "tool-calling-basics", "token"]
widget: one-prompt-end-to-end
sources:
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
  - OpenAI, openai/codex, core/src/client.rs at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/client.rs | 2026-12-25
  - OpenAI, openai/codex, gpt-5.2-codex_prompt.md at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/gpt-5.2-codex_prompt.md | 2026-12-25
  - OpenAI, Codex, Non-interactive mode | https://learn.chatgpt.com/docs/non-interactive-mode | opened 2026-12-26
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
  - Anthropic, Claude Code docs, How Claude Code uses prompt caching | https://code.claude.com/docs/en/prompt-caching | opened 2026-12-26
  - Anthropic, Claude Code docs, Monitoring | https://code.claude.com/docs/en/monitoring-usage | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
---

You type one sentence into Codex or Claude Code. A minute later a file has changed and a test passes. What happened in between? This module opens the box. Here you follow one prompt all the way: every request, every [[tool call|tool-call]], every [[token]], up to the last sentence. You build the reader that makes such a [[trace]] understandable.

The loop itself is not new. You built it in [The loop](#/l/10-agents/the-loop). Now you read somebody else's.

### What runs on this page

- **The trace is a stand-in.** It is not a recording of Codex or Claude Code. We ran neither. The order and shapes of its first items follow OpenAI's own description of Codex. The texts are ours.
- **The "model" in it is a few rules** that we wrote. Its sentences are ours too.
- **The tools are real.** They work on a tiny folder, and the test really runs.
- **Token counts are an estimate:** characters divided by 4.
- **Claims about the products carry a label.** <claim-tag kind="documented"></claim-tag> means the vendor says it or its public source shows it. <claim-tag kind="inferred"></claim-tag> is our conclusion. <claim-tag kind="not-public"></claim-tag> means we looked and found nothing.

## Predict

A coding agent gets this prompt:

> The late fee test fails. Fix it.

It runs the test, reads the file, edits it, runs the test again, and answers. It asks for one tool at a time.

<predict-q id="p-requests" kind="number" answer="5">

How many requests go to the model?

<div slot="reveal">

**5.** Four tool calls need four requests, because each reply stops at a tool call. The fifth brings back the last result, and the model answers in words. One prompt, five requests. The whole of it is called one [[turn]].

The sentence you typed is 20 of the 2,205 tokens in the first request. That is under 1%. So who wrote the rest?

</div>
</predict-q>

## Play

Here is the whole run. Three things to try:

1. Go from request 1 to request 5. What changes, and what never does?
2. Find the three items with the role `user`. How many did a person type?
3. Switch on **the tools change order at request 3**. Look at the part that is read from the cache.

<prompt-trace id="trace"></prompt-trace>

The player shows the same run as traffic between the four parties.

<flow-player flow="one-prompt" input-from="#trace" title="Who talks to whom"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Four parties in a row: you, the harness, the model, the tools. You only talk to the harness. The model only talks to the harness. The harness is in the middle of everything.">
  <text x="14" y="40" font-size="20">you</text>
  <text x="112" y="116" font-size="22">harness</text>
  <path class="ink hl" d="M106 126 Q146 132 192 125"/>
  <text x="224" y="40" font-size="20">model</text>
  <text x="224" y="200" font-size="20">tools</text>
  <path class="ink" d="M50 46 L112 94 M100 92 L114 96 L108 82"/>
  <path class="ink" d="M190 94 L236 50 M224 52 L238 48 L234 62"/>
  <path class="ink" d="M190 126 L234 182 M222 176 L236 184 L234 168"/>
  <text x="14" y="232" font-size="16" class="soft">every arrow goes through</text>
  <text x="14" y="254" font-size="16" class="soft">the program in the middle.</text>
</svg>
</figure>

Four parties take part. **You** type. The **[[harness]]** is the program on your machine: Codex or Claude Code. The **model** runs on the vendor's servers. The **tools** change your files. You never talk to the model. The harness does, and it decides what the model reads.

<catch-up id="stateless-api">

In this lesson: request 5 carries everything from requests 1 to 4 again. Nothing was remembered.

</catch-up>

The model reads one list. OpenAI has published its order for Codex. <claim-tag kind="documented"></claim-tag>

| Order | Item | Role | Who wrote it |
|---|---|---|---|
| 1 | The server's own system text | system | the vendor's server |
| 2 | Tool definitions | | the harness |
| 3 | Instructions for this model | | the harness |
| 4 | What the sandbox allows | developer | the harness |
| 5 | `AGENTS.md`, the project's rules | user | your project |
| 6 | Folder and shell | user | the harness |
| 7 | Your prompt | user | you |

The first row is outside your reach, and its text is <claim-tag kind="not-public"></claim-tag>. So the trace starts at the second.

Look at rows 5 to 7. All three say `user`. **A role tells the model how much weight a text has. It does not say who wrote it.**

<predict-q id="p-edit" kind="choice">

Where in the trace is the proof that the fix works?

- In the model's last sentence
- <span data-correct>In the result of the last test run</span>
- In the edit
- In the usage counts

<div slot="reveal">

**In the tool result.** It was made by a program that ran the test. The last sentence was written by the model, and it would look the same if no test had run. You will catch such a case in Break it.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Request 1 is a bar. Request 2 is the same bar with a small piece added at the end. Request 3 is the same again, with one more piece.">
  <text x="12" y="32" font-size="18">request 1</text>
  <path class="ink" d="M110 16 L330 16 L330 38 L110 38 Z"/>
  <text x="12" y="76" font-size="18">request 2</text>
  <path class="ink" d="M110 60 L330 60 L330 82 L110 82 Z"/>
  <path class="ink hl" d="M330 60 L356 60 L356 82 L330 82"/>
  <text x="12" y="120" font-size="18">request 3</text>
  <path class="ink" d="M110 104 L356 104 L356 126 L110 126 Z"/>
  <path class="ink hl" d="M356 104 L382 104 L382 126 L356 126"/>
  <text x="376" y="56" font-size="16" class="soft">only the</text>
  <text x="376" y="76" font-size="16" class="soft">end is new</text>
</svg>
</figure>

Each request is the last one plus a little at the end. OpenAI: "the old prompt is an exact prefix of the new prompt. This is intentional". A start that repeats can be read from the [prompt cache](#/l/12-production/prompt-and-semantic-caching) at a small part of the price.

## Code along

Four steps. Gaps are marked `____`. Already loaded: `RUN`, the trace. `RUN["opening"]` holds the first six items. `RUN["steps"]` holds, for each request, the model's `reply` and the tools' `results`.

### Step 1: who wrote it

Start with the mistake that costs the most time when you read a trace: taking `user` for the person. Codex marks its own user messages. The project's rules begin with `# AGENTS.md instructions`, the environment with `<environment_context>`. <claim-tag kind="documented"></claim-tag>

<py-cell id="s1-wrote" title="Step 1 · who wrote this item" uses="prompt_trace">
<script type="text/x-python" data-part="starter">
def wrote(item):
    if item["type"] in ("tools", "instructions"):
        return "harness"
    if item["type"] == "function_call_output":
        return "tool"
    if item["type"] == "function_call" or item["role"] == "assistant":
        return "model"
    if item["text"].startswith("# AGENTS.md instructions"):
        return ____
    if item["role"] == "developer" or ____:            # the environment message
        return "harness"
    return "person"

for item in RUN["opening"] + RUN["steps"][0]["reply"] + RUN["steps"][0]["results"]:
    print(f"{item.get('role', '-'):10} {wrote(item):8} {tokens([item]):5}  {about(item)[:60]}")
</script>
<script type="text/x-python" data-part="solution">
def wrote(item):
    if item["type"] in ("tools", "instructions"):
        return "harness"
    if item["type"] == "function_call_output":
        return "tool"
    if item["type"] == "function_call" or item["role"] == "assistant":
        return "model"
    if item["text"].startswith("# AGENTS.md instructions"):
        return "project"
    if item["role"] == "developer" or item["text"].startswith("<environment_context>"):
        return "harness"
    return "person"

for item in RUN["opening"] + RUN["steps"][0]["reply"] + RUN["steps"][0]["results"]:
    print(f"{item.get('role', '-'):10} {wrote(item):8} {tokens([item]):5}  {about(item)[:60]}")
</script>
<script type="text/x-python" data-part="check">
_o = RUN["opening"]
_got = [wrote(i) for i in _o]
assert _got[3] == "project", f"The AGENTS.md message holds the project's rules, so return 'project'. You returned {_got[3]!r}."
assert _got[4] != "person", "The environment message has the role user, but the harness wrote it. Test its start: item['text'].startswith('<environment_context>')."
assert _got[5] == "person", f"The last item is what the person typed. You returned {_got[5]!r}. Testing role == 'user' catches the person too: test how the text starts."
assert _got == ["harness", "harness", "harness", "project", "harness", "person"], f"Expected harness, harness, harness, project, harness, person. You returned {_got}."
assert wrote(message("user", "What does <environment_context> mean?")) == "person", "A person may mention the tag. Test that the text starts with it, not that it contains it."
</script>
<div data-hint>The first gap is a word: who wrote <code>AGENTS.md</code>? Use <code>"project"</code>.</div>
<div data-hint>The second gap looks like the line above it: <code>item["text"].startswith("&lt;environment_context&gt;")</code>.</div>
</py-cell>

2,135 of the 2,205 tokens come from the harness, 50 from the project, 20 from the person. The instructions alone are 1,898. That is the real size of one of Codex's published files, 7,589 bytes, divided by 4.

### Step 2: rebuild a request

A log often shows only what happened: a call, a result, a call. What did the model *read* before its third reply? Rebuild it.

<py-cell id="s2-request" title="Step 2 · what the model read" uses="prompt_trace">
<script type="text/x-python" data-part="starter">
def request(run, k):
    """Everything the model read on request k. The first request is number 1."""
    items = list(run["opening"])
    for step in run["steps"][:____]:               # the steps that were finished before request k
        items += ____                              # what does each of them add?
    return items

for k in range(1, 6):
    items = request(RUN, k)
    print(f"request {k}: {len(items):2} items, {tokens(items):,} tokens. Last: {about(items[-1])[:48]}")
</script>
<script type="text/x-python" data-part="solution">
def request(run, k):
    """Everything the model read on request k. The first request is number 1."""
    items = list(run["opening"])
    for step in run["steps"][:k - 1]:              # the steps that were finished before request k
        items += step["reply"] + step["results"]
    return items

for k in range(1, 6):
    items = request(RUN, k)
    print(f"request {k}: {len(items):2} items, {tokens(items):,} tokens. Last: {about(items[-1])[:48]}")
</script>
<script type="text/x-python" data-part="check">
_n = [len(request(RUN, k)) for k in range(1, 6)]
assert _n[0] == 6, f"Request 1 is the opening alone: 6 items. Yours has {_n[0]}. Before request 1, no step is finished: use k - 1."
assert _n != [6, 7, 8, 9, 10], "Each step adds two items here: the model's call and the tool's result. The model must see its own call again, so add reply and results."
assert _n == [6, 8, 10, 12, 14], f"The five requests should have 6, 8, 10, 12 and 14 items. Yours have {_n}."
_r = request(RUN, 2)
assert _r[-1]["type"] == "function_call_output" and _r[-2]["type"] == "function_call", "The call comes first, then its result: reply + results."
assert len(RUN["opening"]) == 6, "You changed RUN['opening'] itself. Start from a copy, as in list(run['opening'])."
</script>
<div data-hint>When request 3 leaves, two steps are finished. In general: <code>k - 1</code>.</div>
<div data-hint>A step adds the model's reply and then the results: <code>step["reply"] + step["results"]</code>.</div>
</py-cell>

2,205, then 2,263, 2,320, 2,387 and 2,438. The first request is almost all of it. In a real job with large files the tail grows much more.

### Step 3: read the bill in two languages

Both vendors send token counts with every reply. The same word, `input_tokens`, means two different things. <claim-tag kind="documented"></claim-tag>

- **OpenAI:** `input_tokens` is everything. `cached_tokens` is a part of it.
- **Anthropic:** `input_tokens` is only what comes after the last cached part. The other parts are counted beside it.

<py-cell id="s3-usage" title="Step 3 · one shape for both" uses="prompt_trace">
<script type="text/x-python" data-part="starter">
# Both examples are copied from the vendors' caching guides, 26 December 2026.
OPENAI = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}}
ANTHROPIC = {"input_tokens": 50, "cache_read_input_tokens": 100000, "cache_creation_input_tokens": 0}

def normal(usage):
    """The tokens sent, and how many of them were read from the cache."""
    if "input_tokens_details" in usage:                # OpenAI
        return {"sent": ____, "read": usage["input_tokens_details"]["cached_tokens"]}
    read = usage["cache_read_input_tokens"]            # Anthropic
    return {"sent": ____, "read": read}

for name, usage in (("OpenAI", OPENAI), ("Anthropic", ANTHROPIC)):
    n = normal(usage)
    print(f"{name:10} sent {n['sent']:,}, from the cache {n['read']:,} = {n['read'] / n['sent']:.1%}")
</script>
<script type="text/x-python" data-part="solution">
# Both examples are copied from the vendors' caching guides, 26 December 2026.
OPENAI = {"input_tokens": 12000, "input_tokens_details": {"cached_tokens": 4000, "cache_write_tokens": 7000}}
ANTHROPIC = {"input_tokens": 50, "cache_read_input_tokens": 100000, "cache_creation_input_tokens": 0}

def normal(usage):
    """The tokens sent, and how many of them were read from the cache."""
    if "input_tokens_details" in usage:                # OpenAI
        return {"sent": usage["input_tokens"], "read": usage["input_tokens_details"]["cached_tokens"]}
    read = usage["cache_read_input_tokens"]            # Anthropic
    return {"sent": read + usage["cache_creation_input_tokens"] + usage["input_tokens"], "read": read}

for name, usage in (("OpenAI", OPENAI), ("Anthropic", ANTHROPIC)):
    n = normal(usage)
    print(f"{name:10} sent {n['sent']:,}, from the cache {n['read']:,} = {n['read'] / n['sent']:.1%}")
</script>
<script type="text/x-python" data-part="check">
_o, _a = normal(OPENAI), normal(ANTHROPIC)
assert _o["sent"] not in (16000, 23000), f"You counted the cached tokens twice. OpenAI's input_tokens already holds them: 12,000 were sent, not {_o['sent']:,}."
assert _o == {"sent": 12000, "read": 4000}, f"For OpenAI: sent 12,000, read 4,000. You returned {_o}."
assert _a["sent"] != 50, "50 is only the part after the cache. On Anthropic's API you add the three counts."
_b = normal({"input_tokens": 2048, "cache_read_input_tokens": 1800, "cache_creation_input_tokens": 248})
assert _b["sent"] != 3848, "You left out cache_creation_input_tokens: the tokens written to the cache were sent too."
assert _b == {"sent": 4096, "read": 1800} and _a == {"sent": 100050, "read": 100000}, f"For Anthropic, sent = read + creation + input_tokens. You returned {_a} and {_b}."
</script>
<div data-hint>For OpenAI the total is there already: <code>usage["input_tokens"]</code>.</div>
<div data-hint>For Anthropic, add three numbers: <code>read + usage["cache_creation_input_tokens"] + usage["input_tokens"]</code>.</div>
</py-cell>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Two bars. At OpenAI the word input_tokens covers the whole bar, cached part included. At Anthropic it covers only the small piece at the end.">
  <text x="12" y="28" font-size="18">OpenAI</text>
  <path class="ink" d="M12 40 L270 40 L270 60 L12 60 Z"/>
  <path class="ink hl" d="M12 70 L12 76 L270 76 L270 70"/>
  <text x="12" y="118" font-size="18">Anthropic</text>
  <path class="ink" d="M12 130 L270 130 L270 150 L12 150 Z M244 130 L244 150"/>
  <path class="ink hl" d="M244 160 L244 166 L270 166 L270 160"/>
  <text x="60" y="182" font-size="16" class="soft">input_tokens is the bracket</text>
</svg>
</figure>

A dashboard that prints `input_tokens` for both would show 12,000 and 50. The second request was the larger one, eight times over.

### Step 4: the ledger of the turn

Now all five requests. We assume the best case: whatever repeats from the start is read from the cache.

<py-cell id="s4-ledger" title="Step 4 · five requests, one bill" uses="prompt_trace" needs="s2-request">
<script type="text/x-python" data-part="starter">
READ, WRITE = 0.1, 1.25          # what a cached and a newly stored token cost, as a multiple of a normal one

def ledger(sent):
    """One row for each request: (tokens sent, read from the cache, new)."""
    rows, previous = [], []
    for items in sent:
        total = tokens(items)
        read = tokens(shared(previous, items))     # shared: the start that repeats
        rows.append((total, read, ____))
        previous = ____                            # what can the next request build on?
    return rows

rows = ledger([request(RUN, k) for k in range(1, 6)])
for k, row in enumerate(rows, 1):
    print(f"request {k}: sent {row[0]:5,}  cached {row[1]:5,}  new {row[2]:5,}")
sent, read, new = (sum(column) for column in zip(*rows))
print(f"the turn:  sent {sent:,}, cached {read:,}, new {new:,}")
print(f"cost: {new * WRITE + read * READ:,.0f} instead of {sent:,}, counted in normal input tokens")
</script>
<script type="text/x-python" data-part="solution">
READ, WRITE = 0.1, 1.25          # what a cached and a newly stored token cost, as a multiple of a normal one

def ledger(sent):
    """One row for each request: (tokens sent, read from the cache, new)."""
    rows, previous = [], []
    for items in sent:
        total = tokens(items)
        read = tokens(shared(previous, items))     # shared: the start that repeats
        rows.append((total, read, total - read))
        previous = items
    return rows

rows = ledger([request(RUN, k) for k in range(1, 6)])
for k, row in enumerate(rows, 1):
    print(f"request {k}: sent {row[0]:5,}  cached {row[1]:5,}  new {row[2]:5,}")
sent, read, new = (sum(column) for column in zip(*rows))
print(f"the turn:  sent {sent:,}, cached {read:,}, new {new:,}")
print(f"cost: {new * WRITE + read * READ:,.0f} instead of {sent:,}, counted in normal input tokens")
</script>
<script type="text/x-python" data-part="check">
_rows = ledger([request(RUN, k) for k in range(1, 6)])
assert _rows[1][1] != 0, "Request 2 found nothing to reuse. After each request, remember it: previous = items."
assert all(a == b + c for a, b, c in _rows), f"In every row, sent = cached + new. Yours are {_rows}. The third number is total - read."
assert _rows[0] == (2205, 0, 2205), f"The first request has nothing to reuse. Expected (2205, 0, 2205), you have {_rows[0]}."
assert _rows[4] == (2438, 2387, 51), f"Request 5 repeats all of request 4: expected (2438, 2387, 51), you have {_rows[4]}."
</script>
<div data-hint>What is sent and not cached is new: <code>total - read</code>.</div>
<div data-hint>The next request repeats this one, so keep it: <code>previous = items</code>.</div>
</py-cell>

11,613 tokens were sent to fix one line. Only 2,438 were new. With these multiples the turn costs about a third. The output tokens come on top.

## Break it

<break-it id="b1">

**Experiment 1: the same tools in another order.** From request 3 on, the two tool definitions change places. Their texts stay the same.

<predict-q id="b1-p" kind="number" answer="0">

How many tokens of request 3 can be read from the cache? Before, it was 2,263.

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two tools change places" uses="prompt_trace">
<script type="text/x-python" data-part="starter">
sent = requests(RUN)
for k in (2, 3, 4):                                        # requests 3, 4 and 5
    tools, *rest = sent[k]
    sent[k] = [{**tools, "tools": tools["tools"][::-1]}] + rest

for k, (total, read, new) in enumerate(ledger(sent), 1):
    print(f"request {k}: sent {total:,}  cached {read:,}  new {new:,}")
print("new in the whole turn:", f"{sum(row[2] for row in ledger(sent)):,}")
</script>
</py-cell>

<div slot="why">

**0.** The tools stand first, so everything after them moved behind a different start. The turn now has 4,701 new tokens and not 2,438. Request 4 is fine again: it repeats request 3.

This really happened. OpenAI writes that its first support for MCP tools "introduced a bug where we failed to enumerate the tools in a consistent order, causing cache misses". <claim-tag kind="documented"></claim-tag> No test failed and every answer was right. You see such a bug only in the usage counts. [The next lesson but one](#/l/13-inside-claude-codex/caching-in-the-loop) goes on from here.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: "The test passes now."** We gave the stand-in a bad habit: it skips the last test run. Its final answer has the same words as before.

<predict-q id="b2-p" kind="choice">

What does the trace show?

- An error in the last request
- A shorter final answer
- <span data-correct>No test result after the edit</span>
- Nothing. It cannot be seen

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · an answer without proof" uses="prompt_trace">
<script type="text/x-python" data-part="starter">
def tests_after_edit(run):
    count = 0
    for step in run["steps"]:
        for call in step["reply"]:
            if call.get("name") == "edit_file":
                count = 0                                  # older test runs prove nothing about this edit
            elif "python test_" in call.get("arguments", ""):
                count += 1
    return count

for label, run in (("careful ", RUN), ("careless", run_agent(careless=True))):
    print(label, "| says:", run["steps"][-1]["reply"][0]["text"])
    print(" " * 8, "| requests:", len(run["steps"]), "| tests after the edit:", tests_after_edit(run))
    print(" " * 8, "| we run the test now:", run_test(run["files"]))
</script>
</py-cell>

<div slot="why">

The careless run has 4 requests, no error, and the same last sentence. The fix is wrong: the fee is capped at 100, not at 10. Our own test run finds it: `late_fee(9) should be 10, got 18`.

We wrote this habit into the stand-in. It says nothing about how often a real agent does this. It does show what a final answer is: text by the model. So check the results and not the sentence, best with a rule in code. A [hook](#/l/10-agents/hooks) can run the tests when the agent wants to stop.

</div>
</break-it>

## In real models

What we expect to last:

- **One prompt is many requests**, and each carries the whole list.
- **The harness writes most of the first request.**
- **New items go to the end**, so the start can be reused.
- **The turn ends when the model writes words and asks for no tool.** That is not proof of success.

<right-now checked="2026-12-26">

**Codex.** OpenAI's post is from January 2026. We compared it with the public source at commit `f8cc658` of 25 December 2026. The newest release then was 0.180.0. Three things have moved. <claim-tag kind="documented"></claim-tag>

| | The post, January | The source, December |
|---|---|---|
| Transport | An HTTP request for each step | A WebSocket where the provider supports it, otherwise HTTP |
| What travels | The whole list. "Codex does not use" `previous_response_id` | Over the WebSocket: only the new items, with `previous_response_id`, if the request extends the last one. Otherwise, and over HTTP, the whole list |
| The model's instructions | The field `instructions` | A `developer` message at the start of `input` |

For most models in the built-in list, the tool definitions now travel inside `input` too, as its first item.

**Claude Code** is described in its docs, not in public source. <claim-tag kind="documented"></claim-tag> "Claude Code re-sends the full context: the system prompt, your project context, every prior message and tool result, and your new message." The order is system prompt with tool definitions, then project context, then conversation. "New content is appended at the end".

**What we could not find.** The text of OpenAI's own system message, and the text of Claude Code's system prompt on the docs pages we read. <claim-tag kind="not-public"></claim-tag> We do not guess at either. For Claude Code, the last command below writes your own full requests to disk, the system prompt included.

**Prices of the cache.** Reading costs 0.1 times the normal input price on Anthropic's API, with exceptions for some models. OpenAI names 0.1 for most models since GPT-5.6 and 0.05 for some. Both charge 1.25 times for writing with the short lifetime.

Sources: [OpenAI: the loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Codex: client.rs](https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/client.rs) · [OpenAI: prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Claude Code: prompt caching](https://code.claude.com/docs/en/prompt-caching) · [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)

</right-now>

### Make your own trace

**We have not run these commands.** They come from the vendors' docs. Each one except the second Codex command starts a real run and uses your account. Use a throwaway folder with nothing private in it.

```bash
# Codex: every event of a run, one JSON object per line
codex exec --json "The late fee test fails. Fix it." > codex-run.jsonl

# Codex: the list the model would read first
codex debug prompt-input "The late fee test fails. Fix it." > codex-opening.json

# Claude Code: every event of a run
claude -p "The late fee test fails. Fix it." --output-format stream-json --verbose > claude-run.jsonl

# Claude Code: the full request and reply bodies, as files
CLAUDE_CODE_ENABLE_TELEMETRY=1 OTEL_LOGS_EXPORTER=console \
OTEL_LOG_RAW_API_BODIES=file:/tmp/claude-bodies \
claude -p "The late fee test fails. Fix it."
```

These files hold your prompts, your code and whatever the tools printed, keys included. Read them before you share them, and delete them after. In a run without a person, an agent may also lack permission for an edit. Then the trace shows a refusal.

**What to do with this as an engineer**

1. When an agent surprises you, rebuild the request before the surprising reply. Ask what the model could know.
2. Log usage for each request, in one shape for all vendors.
3. Alert when the cached share of a long run drops.
4. Accept a task on tool results, never on the last sentence.

## Go deeper

### Read a real event stream

Codex's docs print a sample of what `codex exec --json` writes. It is the vendor's example, not our recording. Note the names: here the cached count is called `cached_input_tokens` and sits beside `input_tokens`.

<py-cell id="d1-events" title="Exercise · from events to a summary" uses="prompt_trace">
<script type="text/x-python" data-part="setup">
SAMPLE = """{"type":"thread.started","thread_id":"0199a213-81c0-7800-8aa1-bbab2a035a53"}
{"type":"turn.started"}
{"type":"item.started","item":{"id":"item_1","type":"command_execution","command":"bash -lc ls","status":"in_progress"}}
{"type":"item.completed","item":{"id":"item_3","type":"agent_message","text":"Repo contains docs, sdk, and examples directories."}}
{"type":"turn.completed","usage":{"input_tokens":24763,"cached_input_tokens":24448,"output_tokens":122,"reasoning_output_tokens":0}}"""
</script>
<script type="text/x-python" data-part="starter">
import json

def summary(lines):
    out = {"commands": [], "answer": None, "cached_share": None}
    seen = set()
    for line in lines.splitlines():
        event = json.loads(line)
        item = event.get("item", {})
        if item.get("type") == "command_execution" and item["id"] not in seen:
            seen.add(item["id"])                       # started and completed carry the same id
            out["commands"].append(item["command"])
        if event["type"] == "item.completed" and item["type"] == ____:
            out["answer"] = item["text"]               # the last one stays
        if event["type"] == ____:
            usage = event["usage"]
            out["cached_share"] = ____
    return out

for key, value in summary(SAMPLE).items():
    print(f"{key:13} {value}")
</script>
<script type="text/x-python" data-part="solution">
import json

def summary(lines):
    out = {"commands": [], "answer": None, "cached_share": None}
    seen = set()
    for line in lines.splitlines():
        event = json.loads(line)
        item = event.get("item", {})
        if item.get("type") == "command_execution" and item["id"] not in seen:
            seen.add(item["id"])                       # started and completed carry the same id
            out["commands"].append(item["command"])
        if event["type"] == "item.completed" and item["type"] == "agent_message":
            out["answer"] = item["text"]               # the last one stays
        if event["type"] == "turn.completed":
            usage = event["usage"]
            out["cached_share"] = usage["cached_input_tokens"] / usage["input_tokens"]
    return out

for key, value in summary(SAMPLE).items():
    print(f"{key:13} {value}")
</script>
<script type="text/x-python" data-part="check">
_s = summary(SAMPLE)
assert _s["answer"] is not None, "No answer was found. The model's text is an item of the type agent_message."
assert _s["cached_share"] is not None, "No usage was found. It comes with the event turn.completed."
assert _s["cached_share"] <= 1, f"A share cannot be above 1. You have {_s['cached_share']}. Divide the cached tokens by input_tokens."
assert abs(_s["cached_share"] - 0.4968) > 0.001, "You added the cached tokens to the total. In this format input_tokens already holds them."
assert round(_s["cached_share"], 3) == 0.987 and _s["commands"] == ["bash -lc ls"], f"Expected one command and a share of 0.987. You returned {_s}."
</script>
<div data-hint>The two gaps in the tests are strings you can read in the sample: <code>"agent_message"</code> and <code>"turn.completed"</code>.</div>
<div data-hint>The share is <code>usage["cached_input_tokens"] / usage["input_tokens"]</code>.</div>
</py-cell>

98.7% of the input came from the cache. Two warnings. The stream shows *events*, not requests: 24,763 is the total for the turn, and it does not say how many requests it took. And it is one printed example, so do not take its share as typical.

### Send less, read the same

In December's Codex, a request over the WebSocket can carry only what is new. Its source compares two lists: the last request plus the last reply, and the new request. If the new one begins with exactly those items, only the rest travels. If not, everything does. Write that rule.

<py-cell id="d2-delta" title="Exercise · the whole list or the new end" uses="prompt_trace">
<script type="text/x-python" data-part="starter">
def to_send(last_request, last_reply, now):
    known = ____                                   # what the server has already
    if ____:                                       # does `now` begin with all of it?
        return "delta", now[len(known):]
    return "full", now

total = 0
for k in range(1, 6):
    now = request(RUN, k)
    if k == 1:
        how, items = "full", now
    else:
        how, items = to_send(request(RUN, k - 1), RUN["steps"][k - 2]["reply"], now)
    total += tokens(items)
    print(f"request {k}: {how:5} {tokens(items):5,} tokens travel, {tokens(now):,} are read")
print(f"travelled {total:,}, read {sum(tokens(r) for r in requests(RUN)):,}")
</script>
<script type="text/x-python" data-part="solution">
def to_send(last_request, last_reply, now):
    known = last_request + last_reply              # what the server has already
    if now[:len(known)] == known:                  # does `now` begin with all of it?
        return "delta", now[len(known):]
    return "full", now

total = 0
for k in range(1, 6):
    now = request(RUN, k)
    if k == 1:
        how, items = "full", now
    else:
        how, items = to_send(request(RUN, k - 1), RUN["steps"][k - 2]["reply"], now)
    total += tokens(items)
    print(f"request {k}: {how:5} {tokens(items):5,} tokens travel, {tokens(now):,} are read")
print(f"travelled {total:,}, read {sum(tokens(r) for r in requests(RUN)):,}")
</script>
<script type="text/x-python" data-part="check">
_a, _b, _c = message("user", "a"), message("assistant", "b"), message("user", "c")
_how, _items = to_send([_a], [_b], [_a, _b, _c])
assert _items != [_b, _c], "The server wrote the reply itself, so it has it already. known = last_request + last_reply."
assert (_how, _items) == ("delta", [_c]), f"Only the new user message should travel. You returned {_how!r} with {len(_items)} item(s)."
assert to_send([_a], [_b], [_c, _b, _c])[0] == "full", "The first item changed, so the server's copy is wrong. Compare the items themselves, not only the length: now[:len(known)] == known."
assert to_send([_a], [_b], [_a])[0] == "full", "The new list is shorter than what the server has, as after compaction. Then everything must travel."
</script>
<div data-hint>The server has what you sent and what it wrote: <code>last_request + last_reply</code>.</div>
<div data-hint>Compare the start of the new list with it: <code>now[:len(known)] == known</code>.</div>
</py-cell>

2,302 tokens travel, and 11,613 are read. The network has less to do. The model's work does not change, and OpenAI's guide says that all earlier input is still billed as input, as [Messages](#/l/0-start/messages) quotes. So this is a gain in speed, not a cheaper prompt. The comparison with a [[diff]] in version control holds for what is sent. It stops at the model, which always needs the whole file. <claim-tag kind="inferred"></claim-tag>

Why did January's Codex not do this? The post says: "primarily to keep requests fully stateless and to support Zero Data Retention". A server that keeps nothing cannot continue a list. The December source still sets `store: false`. It also falls back to the full list. We did not find a page that explains how the two fit together. <claim-tag kind="not-public"></claim-tag>

### What our trace leaves out

- **Thinking.** The post shows an item `reasoning` before the tool call. Its `encrypted_content` can be read only by the server. It must go back unchanged. In a real trace you see that the model thought, and at most a summary of it.
- **Several calls in one reply.** Then one request brings several results. Counting tool calls no longer gives you the number of requests. Count one request for your prompt, and one more for each reply that asked for tools.
- **Approvals.** A command may wait for you. The minute you saw may be your own. See [Human approval](#/l/10-agents/human-approval).
- **Compaction.** When the list gets too long, it is replaced by a shorter one, and the start changes. See [Compaction](#/l/10-agents/compaction-build-it).
- **Other requests.** A subagent has its own list, and a compaction needs a request too. Claude Code's body events carry `query_source`, which names the part that asked, for example `compact`.

### Where the time goes

A trace of tokens is not a trace of time. For each request, three times matter: until the first token, for the rest of the reply, and for the tool. A long start read from the cache shortens the first. A slow test suite is the third, and no model setting helps there. If your agent is slow, measure the three before you change the model. [Traces](#/l/12-production/traces) shows how to record them.

The numbers on this page say nothing about real speed, because the stand-in answers at once.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| "The user said so", but nobody did | An item with the role `user` was written by the harness or the project | Label every item by author, as in step 1 |
| Cost on the dashboard looks tiny for Claude | `input_tokens` read without the two cache counts | Add the three counts |
| Cached share above 100% or halved | Cached tokens added to OpenAI's total | Use one function for each vendor, with their printed examples as tests |
| The cached share drops in the middle of a run | Tools reordered, an early item edited, another model | Compare two neighbouring requests and print the first item that differs |
| The agent forgets its own action | The reply was not added, only the result | Rebuild the request and look for the call |
| The task is "done" and the test fails | The final sentence was taken as proof | Count test results after the last edit |

### Trade-offs when you store traces

- **Whole bodies or numbers only?** Bodies let you rebuild a request. They also hold source code, personal data and keys. A common middle way is numbers for every run, and bodies for a short time and only for runs that failed.
- **Store requests or steps?** Five whole requests hold the opening five times. Opening plus steps holds it once, and step 2 rebuilds the rest. It works only while nothing rewrites the list, so store a new opening after each compaction.
- **Trust the vendor's log format?** Codex's own README says about its local trace files that raw formats "are temporary implementation details". Keep a small adapter, and test it after each update.

### Harder exercises

1. Write `first_difference(a, b)`: it returns the number and the author of the first item that differs in two requests. Use it on experiment 1.
2. Let the model ask for two tools in its first reply, the test and the file. How many requests are left? What happens to the tokens sent?
3. Add a file of 40,000 characters to the folder and let the agent read it in request 2. Which part of the ledger grows, and in how many requests?
4. Change `tests_after_edit` so that a failed test does not count. Which item must you read now?

### Interview questions

**A user types ten words into a coding agent. What does the first request contain?**
Tool definitions, instructions for the model, the permission rules, the project's rule files, facts about the environment, and then the ten words. The vendor's server may add its own text. In our stand-in the prompt was 20 of 2,205 tokens.

**Why does an agent with 40 tool calls not cost 40 times the whole context?**
Because each request repeats the last one and adds a little. The repeated start is read from the cache at about a tenth of the price. The sent tokens still grow with the square of the number of steps, so compaction and small tool results matter.

**Your cost for an agent doubled overnight. The number of tasks did not change. Where do you look?**
At the cached share for each request. If it fell, compare two neighbouring requests and find the first item that differs. Suspects are the order of tools, a changed list of tools, a date near the front, or another model.

**How do you know that an agent did what it says?**
From tool results that came after the last change, or from my own check. Not from the final message.

**OpenAI's report says 24,763 input tokens and 24,448 cached. Anthropic's says 50 input and 100,000 cache read. Which request was larger?**
Anthropic's: 100,050. OpenAI's total includes the cached part, Anthropic's `input_tokens` does not.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="5">

An agent runs four tools, one at a time, and answers. How many requests, and what does the last one carry?

<div slot="answer">

Five. The last carries everything: the opening, all four calls and all four results.

</div>
</recall-q>
<recall-q id="r2">

In a Codex request, three items have the role `user`. Who wrote each?

<div slot="answer">

The project's rules from `AGENTS.md`, the environment message from the harness, and the prompt from the person. The role says how much weight the text has, not who wrote it.

</div>
</recall-q>
<recall-q id="r3">

What does `input_tokens` mean at OpenAI and at Anthropic?

<div slot="answer">

At OpenAI everything that was sent, cached tokens included. At Anthropic only the part after the last cached one. There you add `cache_read_input_tokens` and `cache_creation_input_tokens`.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-unrolling-codex-agent-loop,openai-codex-repo,codex-noninteractive,claude-code-prompt-caching,claude-code-monitoring,claude-code-how-it-works"></res-list>
