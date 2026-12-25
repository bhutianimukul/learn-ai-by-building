---
id: 10-agents/context-engineering-what-fills-the-window
title: Context engineering 1: what fills the window
build: A context inspector. It splits every request of an agent run into tool definitions, instructions, files, history and tool results, counts each in tokens, and names the piece that costs the most over the whole run.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["context-window", "stateless-api", "agent-loop", "tool-calling-basics"]
widget: context-inspector
sources:
  - Anthropic, Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025-09-29
  - Anthropic, Claude Code docs, Explore the context window | https://code.claude.com/docs/en/context-window | opened 2026-12-26
  - Anthropic, Claude Code docs, How Claude Code works | https://code.claude.com/docs/en/how-claude-code-works | opened 2026-12-26
  - Anthropic, Token counting | https://platform.claude.com/docs/en/build-with-claude/token-counting | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
---

An agent's request is not the user's question. It is tool definitions, instructions, files, everything said so far and everything the tools returned, with the question somewhere in the middle. [Context window and token limits](#/l/0-start/context-window-and-limits) showed that all of it shares one window. Here you build the tool that says what is in there: a context inspector. It answers two questions about any agent run: what fills the window, and which piece of it costs the most?

### What runs on this page

- **The run is scripted by us.** An agent looks into a failed nightly job in seven requests. We wrote the log, the files, the tool definitions and the model's lines. No model was called.
- **The token counts are real.** They come from `o200k_base`, the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. Python in the browser cannot run it, so the cells look up counts we took with it on 26 December 2026. Another model's tokenizer gives other numbers.
- **We count the text you control.** A vendor adds some tokens of its own around it. Go deeper says how to find out how many.

## Predict

An agent for a code repository has five tools, eight sentences of instructions and one attached file of project rules. A user types:

> The nightly invoice export has failed since Tuesday. Find out why and fix it. Do not change the retry settings.

<predict-q id="p-share" kind="choice">

How much of the first request is the user's question, in tokens?

- About 60%
- About 30%
- About 10%
- <span data-correct>About 3%</span>

<div slot="reveal">

**About 3%.** The question is 23 tokens. The request is 822. The five tool definitions alone are 500, before the agent has done anything.

And this is a small agent. By the last request of the same run the question is less than 1%.

</div>
</predict-q>

## Play

Each column is one request of the same run. Pick one, and the parts below show what is in it. Four things to try:

1. Pick request 1, then request 2. What came in between them?
2. Pick request 7 and find the largest piece in the list. Open it. How much of it does the agent still need?
3. Tick **Connect the issue tracker**. The agent never uses it. Which request gets into trouble?
4. Untick it, and tick **read_log returns only its last 10 lines**. Watch the total for the whole run.

<context-inspector id="inspector"></context-inspector>

The player sends the seven requests one after the other. Faded parts are being sent again.

<flow-player flow="window-fills" input-from="#inspector" title="The window fills, and everything in it is sent again"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="Five things fill the window: tools, instructions and files are there before the user speaks. History and results grow with every step.">
  <text x="14" y="32" font-size="21">what fills the window</text>
  <text x="26" y="72" font-size="19">tools</text>
  <text x="26" y="102" font-size="19">instructions</text>
  <text x="26" y="132" font-size="19">files</text>
  <path class="ink" d="M150 58 Q164 60 164 74 L164 122 Q164 136 150 138"/>
  <text x="176" y="94" font-size="16" class="soft">there before</text>
  <text x="176" y="114" font-size="16" class="soft">anyone asks</text>
  <text x="26" y="182" font-size="19">history</text>
  <text x="26" y="212" font-size="19">results</text>
  <path class="ink hl" d="M24 221 Q56 226 90 220"/>
  <path class="ink" d="M150 168 Q164 170 164 182 L164 204 Q164 216 150 218"/>
  <text x="176" y="188" font-size="16" class="soft">grow with</text>
  <text x="176" y="208" font-size="16" class="soft">every step</text>
  <text x="14" y="266" font-size="17" class="soft">+ room for the reply</text>
</svg>
</figure>

<catch-up id="context-window">

In this lesson: the window is 5,000 tokens and 1,000 of them are kept for the reply, so a request may be 4,000. That is far smaller than a real one, so that you can watch it fill.

</catch-up>

Every token of a request has an owner. Five of them:

| Part | What it is | Who decides its size | When it grows |
|---|---|---|---|
| **Tools** | The name, description and schema of every tool | Whoever connected them | When someone connects more |
| **Instructions** | The system prompt | You | When someone adds a rule |
| **Files** | What your code attaches up front, such as project rules | You, or the user's project | When the file grows |
| **History** | The user's messages, the model's text and its tool requests | The user and the model | Every step |
| **Results** | What the tools returned | The tools, so whoever wrote them | Every step |

The split is ours, and it follows who can fix what. That is why a file your code attaches and a file the model reads with a tool are in different rows. The text may be the same. The first is your decision, and the second is the model's.

Choosing what goes in is called [[context engineering|context-engineering]]. Anthropic's post on it calls it "curating what will go into the limited context window", and says the work repeats "each time we decide what to pass to the model". Before you can curate, you need to see what is there.

<catch-up id="stateless-api">

In this lesson: request 7 carries all the text of requests 1 to 6 again.

</catch-up>

That gives every piece two prices. One is its size in a single request. The other is its size times the number of requests that carry it.

<figure class="hand-note">
<svg viewBox="0 0 470 170" role="img" aria-label="A piece's bill is its tokens times the number of requests that carry it. The log: 1,428 tokens in 6 requests is 8,568. The question: 23 tokens in 7 requests is 161.">
  <text x="12" y="32" font-size="21">bill = tokens × requests that carry it</text>
  <path class="ink hl" d="M10 42 Q180 50 352 41"/>
  <text x="12" y="84" font-size="19">the log        1,428 × 6  =  8,568</text>
  <text x="12" y="116" font-size="19">the question      23 × 7  =  161</text>
  <text x="12" y="154" font-size="17" class="soft">early and large is what hurts</text>
</svg>
</figure>

<predict-q id="p-bill" kind="number" answer="209">

Try the other end. The output of the tests is 209 tokens, and it arrives with the last request. What is its bill?

<div slot="reveal">

**209.** It is sent once. The log is about 7 times as large and its bill is 41 times as large, because it arrived first and stayed. You already know this shape: it is a memory leak. Something is allocated early, used once and never released.

The comparison stops at who notices. A leak ends in a crash. A window that fills with old text keeps working, and you see it on the invoice, or in answers that get worse.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `REQUESTS`, the seven requests of the run, in the shape of Anthropic's API. `count(text)` gives the tokens of a text. `CATEGORIES` holds the five names.

### Step 1: take a request apart

A request has three fields: `tools`, `system` and `messages`. A message holds blocks. Your function turns all of it into one flat list of pieces: a category, a label and the text.

<py-cell id="s1-pieces" title="Step 1 · every piece, with its owner" uses="context_run">
<script type="text/x-python" data-part="starter">
import json

def pieces(request):
    # A definition is sent as JSON, so its JSON text is what fills the window.
    out = [("tools", tool["name"], ____) for tool in request["tools"]]
    out.append(("instructions", "system prompt", request["system"]))
    asked = {}                                    # request id -> name of the tool
    for message in request["messages"]:
        for block in message["content"]:
            if block["type"] == "tool_use":
                asked[block["id"]] = block["name"]
                out.append(("history", f"asks for {block['name']}", as_text(block)))
            elif block["type"] == "tool_result":  # its role is "user", but no user wrote it
                out.append((____, f"result of {asked[block['tool_use_id']]}", block["content"]))
            elif block["text"].startswith("<file "):
                out.append(("files", "conventions.md", block["text"]))
            else:
                out.append(("history", f"{message['role']} says", block["text"]))
    return out

for category, label, text in pieces(REQUESTS[2]):
    print(f"{category:13}{label:24}{count(text):6,}  {text[:38]!r}")
</script>
<script type="text/x-python" data-part="solution">
import json

def pieces(request):
    # A definition is sent as JSON, so its JSON text is what fills the window.
    out = [("tools", tool["name"], json.dumps(tool)) for tool in request["tools"]]
    out.append(("instructions", "system prompt", request["system"]))
    asked = {}                                    # request id -> name of the tool
    for message in request["messages"]:
        for block in message["content"]:
            if block["type"] == "tool_use":
                asked[block["id"]] = block["name"]
                out.append(("history", f"asks for {block['name']}", as_text(block)))
            elif block["type"] == "tool_result":  # its role is "user", but no user wrote it
                out.append(("results", f"result of {asked[block['tool_use_id']]}", block["content"]))
            elif block["text"].startswith("<file "):
                out.append(("files", "conventions.md", block["text"]))
            else:
                out.append(("history", f"{message['role']} says", block["text"]))
    return out

for category, label, text in pieces(REQUESTS[2]):
    print(f"{category:13}{label:24}{count(text):6,}  {text[:38]!r}")
</script>
<script type="text/x-python" data-part="check">
_p = pieces(REQUESTS[2])
assert isinstance(_p[0][2], str), f"The text of a tool is a {type(_p[0][2]).__name__}. The window is filled by text, and a definition travels as JSON: json.dumps(tool)."
assert _p[0][2] != TOOLS[0]["description"], "You counted only the description. The model also receives the name and the schema, and they are sent and billed too: json.dumps(tool)."
assert json.loads(_p[0][2]) == TOOLS[0], "The text of a tool should be its whole definition as JSON: json.dumps(tool)."
assert count(_p[0][2]) == 93, f"read_log's definition should count as 93 tokens. Yours counts as {count(_p[0][2])}. Use json.dumps(tool) as it is, with no extra options."
_r = [x for x in _p if x[1].startswith("result of")]
assert _r and all(x[0] in CATEGORIES for x in _r), f"The category of a tool result must be one of {CATEGORIES}. Yours is {_r[0][0]!r}."
assert all(x[0] == "results" for x in _r), f"A tool result was put under {_r[0][0]!r}. Its message has the role user, but a tool wrote the text. Its category is 'results'."
assert [x[0] for x in _p] == ["tools"] * 5 + ["instructions", "files"] + ["history"] * 3 + ["results"] + ["history"] * 2 + ["results"], "Keep the order in which the pieces are sent, and the other branches as they were."
</script>
<div data-hint><code>json.dumps(tool)</code> turns the whole definition into the text that is sent. <code>AttributeError: 'dict' object has no attribute 'splitlines'</code> means you passed the dictionary itself.</div>
<div data-hint>The category is one of the five names, as a string: <code>"results"</code>.</div>
</py-cell>

Read the line for `result of read_log`. In the API it travels in a message with the role `user`. An inspector that groups by role reports 1,428 tokens of log as something the user said.

### Step 2: add them up

<py-cell id="s2-inspect" title="Step 2 · tokens per category" uses="context_run" needs="s1-pieces">
<script type="text/x-python" data-part="starter">
def inspect(request):
    totals = dict.fromkeys(CATEGORIES, 0)         # every category starts at 0
    for category, label, text in pieces(request):
        ____
    return totals

def share(request, category):
    totals = inspect(request)
    return ____                                   # this category's part of the whole, from 0 to 1

for n in (1, 7):
    print(f"request {n}")
    bars(inspect(REQUESTS[n - 1]))                # bars is given: it prints the table
    print(f"tool results are {share(REQUESTS[n - 1], 'results'):.0%}\n")
</script>
<script type="text/x-python" data-part="solution">
def inspect(request):
    totals = dict.fromkeys(CATEGORIES, 0)         # every category starts at 0
    for category, label, text in pieces(request):
        totals[category] += count(text)
    return totals

def share(request, category):
    totals = inspect(request)
    return totals[category] / sum(totals.values())      # this category's part of the whole, from 0 to 1

for n in (1, 7):
    print(f"request {n}")
    bars(inspect(REQUESTS[n - 1]))                # bars is given: it prints the table
    print(f"tool results are {share(REQUESTS[n - 1], 'results'):.0%}\n")
</script>
<script type="text/x-python" data-part="check">
_t = inspect(REQUESTS[0])
assert _t["tools"] != 82, "The tools count is that of the last tool only. Add to the total instead of replacing it: totals[category] += count(text)."
assert _t["tools"] != 5, "You counted the pieces, not their tokens. Add count(text)."
assert _t["tools"] != 1975, "You added characters. The window is measured in tokens: count(text), not len(text)."
assert _t == {"tools": 500, "instructions": 154, "files": 145, "history": 23, "results": 0}, f"Request 1 should be 500 tools, 154 instructions, 145 files, 23 history and 0 results. Yours is {_t}."
assert sum(inspect(REQUESTS[6]).values()) == 3058, f"Request 7 should be 3,058 tokens in all. Yours is {sum(inspect(REQUESTS[6]).values()):,}."
_s = share(REQUESTS[6], "results")
assert _s <= 1, f"The share is {_s:.1f}, and a share is between 0 and 1. Divide the category's tokens by the sum of all of them, not the other way round and not times 100."
assert abs(_s - 1971 / 3058) < 1e-9, f"Tool results are 1,971 of the 3,058 tokens of request 7, so the share is about 0.64. Yours is {_s:.2f}. Divide by sum(totals.values()), not by the window or by the number of categories."
</script>
<div data-hint><code>totals[category] += count(text)</code></div>
<div data-hint>The whole is <code>sum(totals.values())</code>. Divide <code>totals[category]</code> by it.</div>
</py-cell>

Between request 1 and request 7, the largest part changed. At the start it is tools, 61%. At the end it is tool results, 64%. An inspector run on the first request alone would have sent you to fix the wrong thing.

### Step 3: what is new, and what is sent again

<py-cell id="s3-timeline" title="Step 3 · request by request" uses="context_run" needs="s1-pieces,s2-inspect">
<script type="text/x-python" data-part="starter">
def timeline(requests):
    rows, before = [], 0
    for request in requests:
        total = sum(inspect(request).values())
        rows.append({"total": total, "again": before, "new": ____})
        before = ____                             # what the next request will send again
    return rows

rows = timeline(REQUESTS)
print("request   total   again     new")
for n, row in enumerate(rows, 1):
    print(f"{n:7}{row['total']:8,}{row['again']:8,}{row['new']:8,}")
sent, new = sum(r["total"] for r in rows), sum(r["new"] for r in rows)
print(f"\nThe run sends {sent:,} tokens. {new:,} of them are new. {1 - new / sent:.0%} are repeats.")
</script>
<script type="text/x-python" data-part="solution">
def timeline(requests):
    rows, before = [], 0
    for request in requests:
        total = sum(inspect(request).values())
        rows.append({"total": total, "again": before, "new": total - before})
        before = total                            # what the next request will send again
    return rows

rows = timeline(REQUESTS)
print("request   total   again     new")
for n, row in enumerate(rows, 1):
    print(f"{n:7}{row['total']:8,}{row['again']:8,}{row['new']:8,}")
sent, new = sum(r["total"] for r in rows), sum(r["new"] for r in rows)
print(f"\nThe run sends {sent:,} tokens. {new:,} of them are new. {1 - new / sent:.0%} are repeats.")
</script>
<script type="text/x-python" data-part="check">
_r = timeline(REQUESTS)
assert _r[0] == {"total": 822, "again": 0, "new": 822}, f"Everything in request 1 is new: total 822, again 0, new 822. Yours is {_r[0]}."
assert _r[1]["new"] == 1456, f"Request 2 adds 1,456 tokens: the model's text, its request and the log. Yours says {_r[1]['new']:,}. New is this request's total minus what was there before."
assert _r[2]["again"] == 2278, f"Request 3 sends all 2,278 tokens of request 2 again. Yours says {_r[2]['again']:,}. `before` is the whole of the last request (total), not only its new part, and not a running sum."
assert [x["new"] for x in _r] == [822, 1456, 121, 143, 170, 114, 232], f"The new tokens should be 822, 1456, 121, 143, 170, 114, 232. Yours are {[x['new'] for x in _r]}."
</script>
<div data-hint>New is what this request has and the last one did not: <code>total - before</code>.</div>
<div data-hint>The next request sends this whole request again, so <code>before = total</code>.</div>
</py-cell>

The agent produced 3,058 tokens of context and sent 16,637. Four in five were repeats. That is normal for an agent, and prompt caching makes repeats cheaper. They still take up room.

### Step 4: who runs up the bill

Pieces are only ever added at the end, so piece number 11 of request 3 is also piece number 11 of request 7. That lets you count how many requests carry each piece.

<py-cell id="s4-ledger" title="Step 4 · the bill of every piece" uses="context_run" needs="s1-pieces">
<script type="text/x-python" data-part="starter">
def ledger(requests):
    rows = []
    for request in requests:
        for i, (category, label, text) in enumerate(pieces(request)):
            if i == len(rows):                    # a piece we have not seen before
                rows.append({"label": label, "tokens": count(text), "sent": 0})
            ____                                  # this request carries piece i
    for row in rows:
        row["bill"] = ____
    return sorted(rows, key=lambda row: ____, reverse=True)      # the largest bill first

rows = ledger(REQUESTS)
run = sum(row["bill"] for row in rows)
for row in rows[:5]:
    print(f"{row['label']:22}{row['tokens']:6,} × {row['sent']} = {row['bill']:6,}  {row['bill'] / run:4.0%}")
print(f"the whole run: {run:,}")
</script>
<script type="text/x-python" data-part="solution">
def ledger(requests):
    rows = []
    for request in requests:
        for i, (category, label, text) in enumerate(pieces(request)):
            if i == len(rows):                    # a piece we have not seen before
                rows.append({"label": label, "tokens": count(text), "sent": 0})
            rows[i]["sent"] += 1                  # this request carries piece i
    for row in rows:
        row["bill"] = row["tokens"] * row["sent"]
    return sorted(rows, key=lambda row: row["bill"], reverse=True)      # the largest bill first

rows = ledger(REQUESTS)
run = sum(row["bill"] for row in rows)
for row in rows[:5]:
    print(f"{row['label']:22}{row['tokens']:6,} × {row['sent']} = {row['bill']:6,}  {row['bill'] / run:4.0%}")
print(f"the whole run: {run:,}")
</script>
<script type="text/x-python" data-part="check">
_l = ledger(REQUESTS)
_log = next(r for r in _l if r["label"] == "result of read_log")
assert _log["sent"] != 0, "No piece was counted as sent. For every piece of every request, add 1: rows[i]['sent'] += 1."
assert _log["sent"] != 1, "The log was counted once. The line that adds 1 must run for every request that carries the piece, so it belongs after the if, not inside it."
assert _log["sent"] == 6, f"The log arrives with request 2 and is carried by requests 2 to 7, so sent should be 6. Yours is {_log['sent']}."
assert _log["bill"] == 8568, f"The bill of the log is 1,428 tokens times 6 requests, 8,568. Yours is {_log['bill']:,}."
assert sum(r["bill"] for r in _l) == 16637, f"All bills together should be what the run sent, 16,637. Yours add up to {sum(r['bill'] for r in _l):,}."
assert [r["label"] for r in _l[:3]] == ["result of read_log", "system prompt", "conventions.md"], f"Sorted by bill, the first three are the log, the system prompt and conventions.md. Yours are {[r['label'] for r in _l[:3]]}. Sort by row['bill'], not by row['tokens'] or row['sent']."
</script>
<div data-hint><code>rows[i]["sent"] += 1</code>, outside the <code>if</code>: it must run for every request that carries the piece.</div>
<div data-hint>The bill is <code>row["tokens"] * row["sent"]</code>, and it is also what you sort by.</div>
</py-cell>

One result of one tool is 51% of everything this run sent. All bills together give 16,637 again, the total of step 3. When two ways of adding up agree, you have not lost a piece. When they differ, one sum holds tokens that the other does not. This ledger knows a piece only by its place in the list, so look for the first request where the piece at some place is no longer the one recorded there: something earlier was removed or changed. A total counted some other way, on the whole request, can also hold text that your splitter skips.

That is the inspector. It changes nothing. What to do about the log is the next lesson.

## Break it

<break-it id="b1">

**Experiment 1: connect a server nobody uses.** A teammate connects the company's issue tracker. It brings ten tools, 1,152 tokens of definitions. In this run the agent never calls one.

<predict-q id="b1-p" kind="number" answer="8064">

How many tokens does that add to the whole run?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · ten tools, no calls" uses="context_run">
<script type="text/x-python" data-part="starter">
room = WINDOW - RESERVE                           # 5,000 minus 1,000 for the reply
for tracker in (False, True):
    totals = [sum(inspect(r).values()) for r in make_requests(tracker=tracker)]
    print("with the tracker   " if tracker else "without the tracker", totals, "sum", f"{sum(totals):,}")
    for n, total in enumerate(totals, 1):
        if total > room:
            print(f"   request {n} needs {total:,} and may have {room:,}: over by {total - room}")
</script>
</py-cell>

<div slot="why">

**8,064:** 1,152 tokens in each of 7 requests. The run went from 16,637 to 24,701 tokens, 48% more, for tools that did nothing.

The bill is the smaller problem. Request 7 no longer fits. It fails after all the work is done, at the moment the agent would have reported the fix. And the error appears in a step that has nothing to do with the tracker. A teammate reading the log would look at the test output, which came last.

This is the dependency you added for one function: everybody pays its start-up cost. One thing is worse here. An unused library sits quietly in memory. An unused tool definition is read by the model on every request, and is one more thing it can choose by mistake.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: count only the messages.** A colleague writes a guard that stops the agent before the window overflows. It adds up the tokens of `request["messages"]`, because that is the part that grows.

<predict-q id="b2-p" kind="number" answer="168">

Request 1 is 822 tokens. What does the guard report?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the guard that sees half" uses="context_run">
<script type="text/x-python" data-part="starter">
def guard(request):                               # the bug: tools and system are not messages
    return sum(count(text) for category, label, text in pieces(request)
               if category not in ("tools", "instructions"))

room = WINDOW - RESERVE
for name, requests in [("five tools", REQUESTS), ("with the tracker", make_requests(tracker=True))]:
    for n in (1, 7):
        real = sum(inspect(requests[n - 1]).values())
        says = guard(requests[n - 1])
        print(f"{name:17} request {n}: guard {says:5,} {'ok  ' if says <= room else 'STOP'}   "
              f"real {real:5,} {'ok' if real <= room else 'DOES NOT FIT'}")
</script>
</py-cell>

<div slot="why">

**168:** the attached file, 145, and the question, 23. The guard misses 654 tokens on every request. With the tracker connected it misses 1,806, and it says "2,404, ok" about a request of 4,210 that does not fit.

The error is a constant, so it hides. On a long run the messages dwarf it and the guard looks right. It is wrong by the most when somebody connects a server, which is a change in another file.

The habit: count the request you are about to send, whole. After the reply, compare your count with the number of input tokens the vendor reports. A gap that jumps means that something is filling the window and you are not counting it.

</div>
</break-it>

## In real models

What we expect to last:

- **The question is a small part of the request.** Definitions, instructions and files are in place before the user types.
- **Tool results are what grows.** In our run they were 64% of the last request. That share is ours, not a law. Measure your own.
- **A piece costs its size times the requests that carry it.** Early and large is the expensive corner.
- **The window is a budget even when nothing overflows.** Anthropic's post says context "must be treated as a finite resource with diminishing marginal returns", because recall drops as the input grows. It is the effect called [[context rot|context-rot]].

Anthropic's rule for what belongs in the window: "finding the smallest possible set of high-signal tokens that maximize the likelihood of some desired outcome." Your inspector measures the first half of that sentence, the size. It cannot tell you which tokens are high-signal. That takes a test of the answers.

<right-now checked="2026-12-26">

**The same five parts in two products.** <claim-tag kind="documented"></claim-tag>

Claude Code's documentation has an example session with a token count for each step. It says the counts "are illustrative". Some of them, sorted into our five parts:

| Our part | In the example session | Tokens |
|---|---|---|
| Instructions | System prompt | 4,200 |
| Tools | Names of the tools from outside servers. Their definitions are "deferred by default and loaded on demand" | 120 |
| Files | The project's `CLAUDE.md` | 1,800 |
| History | The user's first prompt | 45 |
| Results | One file read, `src/api/auth.ts` | 2,400 |

- **To see your own session** in Claude Code, `/context` gives "a live breakdown by category with optimization suggestions". It is the product version of what you just built.
- **Codex** starts its input, as OpenAI described it in January 2026, with a message about permissions, then the developer's instructions, then the user's instructions, which include the text of `AGENTS.md` files, up to 32 KiB by default, then a description of the environment. The user's message comes after those.
- **To count for Claude**, use the token counting endpoint. It takes "the same structured list of inputs for creating a message", tools and system prompt included, and is free to use within a rate limit. The docs call the result an estimate.

Sources: [Claude Code: explore the context window](https://code.claude.com/docs/en/context-window) · [Claude Code: how it works](https://code.claude.com/docs/en/how-claude-code-works) · [OpenAI: unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Anthropic: token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting)

</right-now>

### A team that measured its window

<wild-card id="vanta-cache-miss-fewer-tools" ask></wild-card>

**What to do with this as an engineer**

1. Log five numbers with every request, not one total. The total tells you that it grew. The parts tell you whom to ask.
2. Look at the last request of a run, not the first.
3. Rank by bill, not by size.
4. Give each tool a limit on what it returns, and give each connected server an owner.
5. Alert on the gap between your count and the vendor's.

## Go deeper

### The same text twice

Our agent did something that is easy to miss in the list. `conventions.md` was attached to the first message. Later the settings file mentioned it, and the model read it again with a tool. Now it is in the window twice.

Write the check. A piece is a repeat when its whole text is already inside an earlier piece. Very short texts repeat by chance, so ignore those under 20 tokens.

<py-cell id="d1-repeats" title="Exercise · find text that is there twice" uses="context_run">
<script type="text/x-python" data-part="starter">
def repeats(request, at_least=20):
    found, earlier = [], []
    for category, label, text in pieces(request):
        if count(text) >= at_least:
            for old_label, old_text in earlier:
                if ____:                          # this whole text is already inside the old one
                    found.append((label, old_label, count(text)))
                    break
        ____                                      # later pieces are compared with this one too
    return found

for n, request in enumerate(REQUESTS, 1):
    for label, old_label, tokens in repeats(request):
        print(f"request {n}: {label} is already in {old_label}, {tokens} tokens")
print("wasted over the run:", sum(t for r in REQUESTS for _, _, t in repeats(r)))
</script>
<script type="text/x-python" data-part="solution">
def repeats(request, at_least=20):
    found, earlier = [], []
    for category, label, text in pieces(request):
        if count(text) >= at_least:
            for old_label, old_text in earlier:
                if text in old_text:              # this whole text is already inside the old one
                    found.append((label, old_label, count(text)))
                    break
        earlier.append((label, text))             # later pieces are compared with this one too
    return found

for n, request in enumerate(REQUESTS, 1):
    for label, old_label, tokens in repeats(request):
        print(f"request {n}: {label} is already in {old_label}, {tokens} tokens")
print("wasted over the run:", sum(t for r in REQUESTS for _, _, t in repeats(r)))
</script>
<script type="text/x-python" data-part="check">
_last = repeats(REQUESTS[6])
assert _last != [], "Request 7 holds conventions.md twice, and nothing was found. The attached copy is wrapped in <file …> tags, so the two texts are not equal. Test whether the new text is inside the old one: text in old_text. And remember every piece: earlier.append((label, text))."
assert _last == [("result of read_file", "conventions.md", 134)], f"Request 7 should have one repeat: the result of read_file is already in conventions.md, 134 tokens. Yours is {_last}."
assert repeats(REQUESTS[3]) == [], f"In request 4 the file has not been read a second time yet, so nothing repeats. Yours is {repeats(REQUESTS[3])}. The test is `text in old_text`, not the other way round."
_r = {"tools": [], "system": "x", "messages": [{"role": "user", "content": [{"type": "text", "text": "word " * 60}, {"type": "text", "text": "word " * 60}]}]}
assert len(repeats(_r)) == 1, "Two equal user messages should give one repeat. Every piece must be remembered, whatever its category, and only after it was compared."
</script>
<div data-hint>Python's <code>in</code> works on strings: <code>text in old_text</code>. An equality test misses it, because the attached copy has a tag around it.</div>
<div data-hint>At the end of each round: <code>earlier.append((label, text))</code>.</div>
</py-cell>

134 tokens, carried by three requests: 402. Small here, because the file is small. Coding agents read the same file again after each edit, and then the copies are not equal: the old one is out of date. That is worse than waste, because the model can quote the version that no longer exists. Your check does not find those. Matching on the path in the tool request does, and it is a harder exercise below.

### The order decides what can be reused

The run sends 82% repeats. [[Prompt caching|prompt-caching]] makes a repeat cheap when the start of a request is exactly the start of an earlier one. Anthropic's docs give the order in which the start is built: "`tools`, `system`, then `messages`", and "changes at each level invalidate that level and all subsequent levels." OpenAI's post about Codex says "cache hits are only possible for exact prefix matches". <claim-tag kind="documented"></claim-tag>

So a cheap test of your assembly code: how much of the last request is a prefix of this one? Here is an agent whose system prompt tells the model the time.

<py-cell id="d2-prefix" title="Exercise · how much of the start survives" uses="context_run">
<script type="text/x-python" data-part="starter">
def lines(request):
    """Every line of a request, in the order it is sent."""
    return [line for _, _, text in pieces(request) for line in text.splitlines(keepends=True)]

def shared_prefix(old, new):
    """Tokens at the start of `new` that are exactly the start of `old`."""
    tokens = 0
    for a, b in zip(lines(old), lines(new)):
        if ____:
            ____                                  # what comes after a difference cannot be reused
        tokens += count(b)
    return tokens

for clock in (None, "end", "start"):
    run = make_requests(clock=clock)
    whole = sum(inspect(run[6]).values())
    kept = shared_prefix(run[5], run[6])
    print(f"clock at the {clock} of the system prompt:" if clock else "no clock:",
          f"{kept:,} of {whole:,} tokens of request 7 can be reused ({kept / whole:.0%})")
</script>
<script type="text/x-python" data-part="solution">
def lines(request):
    """Every line of a request, in the order it is sent."""
    return [line for _, _, text in pieces(request) for line in text.splitlines(keepends=True)]

def shared_prefix(old, new):
    """Tokens at the start of `new` that are exactly the start of `old`."""
    tokens = 0
    for a, b in zip(lines(old), lines(new)):
        if a != b:
            break                                 # what comes after a difference cannot be reused
        tokens += count(b)
    return tokens

for clock in (None, "end", "start"):
    run = make_requests(clock=clock)
    whole = sum(inspect(run[6]).values())
    kept = shared_prefix(run[5], run[6])
    print(f"clock at the {clock} of the system prompt:" if clock else "no clock:",
          f"{kept:,} of {whole:,} tokens of request 7 can be reused ({kept / whole:.0%})")
</script>
<script type="text/x-python" data-part="check">
_none, _start, _end = make_requests(), make_requests(clock="start"), make_requests(clock="end")
_s = shared_prefix(_start[5], _start[6])
assert _s != 2826, "With a clock at the start you still counted what comes after it. A prefix ends at the first difference: break, not continue."
assert _s == 500, f"With the clock at the start of the system prompt only the 500 tokens of tools come before it. Yours says {_s:,}. Stop at the first line that differs: if a != b: break."
assert shared_prefix(_none[5], _none[6]) == 2826, f"Without a clock, all 2,826 tokens of request 6 are the start of request 7. Yours says {shared_prefix(_none[5], _none[6]):,}."
assert shared_prefix(_end[5], _end[6]) == 654, f"With the clock at the end of the system prompt, tools and instructions survive: 654. Yours says {shared_prefix(_end[5], _end[6]):,}."
</script>
<div data-hint>Compare the two lines: <code>if a != b:</code></div>
<div data-hint>A prefix ends at the first difference, so leave the loop with <code>break</code>. <code>continue</code> skips one line and goes on counting text that no cache can reuse.</div>
</py-cell>

One line of 18 tokens decides whether 92% or 16% of the request can be reused. Moving it to the end of the system prompt hardly helps, 21%, because all the messages still come after it. The place for something that changes on every call is after everything that does not: in the newest message.

We count at the level of whole lines, and real caches have their own rules about block sizes and where an entry may end. The numbers are an upper bound for this run, not a promise about a bill. [Prompt caching](#/l/7-inference/prompt-caching) will cover those rules.

An inspector and a cache pull in different directions. The inspector says: remove the old log. The cache says: do not touch the middle of the request, or you pay the full price for everything after it. The usual way out is to change the past rarely and in large steps. [Compaction 1](#/l/10-agents/compaction-build-it) does exactly that.

### Characters are a poor guide

A common shortcut is to divide characters by 4. Try it per kind of text.

<py-cell id="d3-ratio" title="Characters per token, by kind of text" uses="context_run">
<script type="text/x-python" data-part="starter">
kinds = {"instructions": SYSTEM, "a tool definition": json.dumps(TOOLS[3]), "the log": STEPS[0]["result"],
         "a settings file": STEPS[2]["result"], "test output": STEPS[5]["result"]}
for name, text in kinds.items():
    real, guess = count(text), len(text) / 4
    print(f"{name:18}{len(text):6,} characters{real:6,} tokens{len(text) / real:5.1f} each   ÷4 is off by {guess / real - 1:+.0%}")
</script>
</py-cell>

The shortcut is within about 10% on prose, code and JSON here, and 36% too low on the log. Timestamps, ids and `key=value` pairs break into many small tokens. The log is also the largest piece. So the estimate is worst where it matters most, and a guard built on it lets the window overflow. These are five texts and one tokenizer, so treat the direction as the lesson and not the percentages.

### What you cannot see

Three things are in the window and not in your list.

- **The vendor's own additions.** Roles and boundaries between messages become tokens, and tool use adds a hidden prompt: 286 tokens on Claude Haiku 5.5, by the documentation quoted in [Tool calling](#/l/8-building/tool-calling). To find the total, send a request and subtract your count from the input tokens in the reply. A few short requests of different shapes separate the fixed part from the part per message.
- **The model's thinking.** It takes room while the reply is written, and depending on the model, thinking from earlier turns stays in the window or is removed. Look this up for your model.
- **What the harness adds.** Claude Code's docs say it "adds its own context to the conversation alongside your messages", for example "a note that a file Claude edited earlier has since changed on disk". If you use somebody else's loop, inspect what is really sent, at the network boundary, and not what you passed in.

### Attach it, or let the model fetch it

A file can be in the window from the start or arrive when the model asks. Our numbers show the trade for `conventions.md`:

| | Attached | Fetched with a tool |
|---|---|---|
| Tokens per request | 145 | 134, plus 36 for the sentence and the request around it |
| Requests that carry it in this run | 7 | 3 |
| Bill in this run | 1,015 | 510 |
| If the task never needs it | You pay anyway | 0 |
| If the model does not think of looking | It is there | The rule is broken, silently |

The last row decides it. Rules that must always hold are attached. Reference material is fetched. Anthropic's post describes both in one product: "CLAUDE.md files are naively dropped into context up front", while tools let the agent "navigate its environment and retrieve files just-in-time". The bill in the third column is 134 + 36 = 170 tokens in each of 3 requests.

This run did both and paid for both. One sentence in the instructions, "conventions.md is attached. Do not read it again", might prevent it. We have not tested that on a model.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Requests fail for being too long, and your guard said they fit | The guard counts messages only, or characters ÷ 4 | Compare its count with the reply's input tokens on every call |
| Every run became dearer on the same day | A server was connected, or a description grew | Log the tools part by itself and diff the definitions |
| One user's runs cost ten times the others' | A tool without a limit, on that user's data | The ledger of that run. Look at the top row |
| The user seems to write thousands of tokens | Results are grouped by the role `user` | Group by block type, as in step 1 |
| The cache never hits | A clock, an id or an unsorted list near the start | `shared_prefix` of two requests in a row |
| The model quotes an old version of a file | The file was read before and after an edit | List the paths of all file reads in the window |
| The first request is already half full | Files and tools attached for every task | The inspector on request 1, before any question |

### In production

- **Store the five numbers with the trace**, next to cost and latency. They answer "why was this run dear" without reading the run. Do not store the texts by default: they hold customer data.
- **Alert on the shape, not the size.** "Results over 70% of a request" or "tools changed by more than 200 tokens since the last release" finds a cause. "Over 100,000 tokens" finds a symptom.
- **Test the assembly in CI.** Build the first request from fixed inputs, and assert its parts and its shared prefix. It needs no model.
- **Count with the tokenizer of the model you call.** Anthropic's docs say its models from 4.7 on produce "approximately 30 percent more tokens" for the same text than earlier ones. Your parts keep roughly their proportions, and your limits do not.

### Harder exercises

1. Write `stale_reads(requests)`: for each path read with `read_file`, find an `edit_file` on the same path that came later. The old content is then out of date. Which piece does it report in our run, and how many tokens is it?
2. Add a sixth category, `errors`, for results with `is_error` true. Would you want to know its share? What would a high one mean?
3. Write `turns_left(requests)`: the average growth of the last three requests, and how many more such steps fit in the room. Run it after request 4 and compare with what happened. Why is the average a poor guide when one tool can return a whole log?
4. In the inspector, attach a long file of your own with the real tokenizer loaded. How long must it be before request 7 stops fitting?
5. Change `ledger` so that a cached token counts as a tenth of a fresh one, and every token of the previous request is cached. That is a simplification of real prices. Is the log still first?

### Interview questions

**An agent's cost per task doubled and traffic did not change. How do you find out why?**
Split the input tokens of old and new runs into tools, instructions, files, history and results, and compare the parts. Then rank the pieces of one dear run by tokens times the requests that carry them. A jump in tools points to a new server, a jump in results to a tool that returns more, and more requests per run to a change in behaviour.

**Why can one tool result dominate the cost of a run?**
The model keeps nothing between requests, so everything is sent each time. A large result that arrives early is carried by every later request. In this lesson a log of 1,428 tokens was sent six times and was 51% of the run.

**Your context guard passed and the API still refused the request. Give three causes.**
It counted only the messages. It used characters ÷ 4 on logs or ids. It counted with another model's tokenizer. A fourth: it forgot to keep room for the reply.

**Would you put the project's rules in the system prompt, in an attached file, or behind a tool?**
Rules that must always hold go in on every request, because a model that does not think of looking breaks them silently. Long reference material goes behind a tool. Measure the first group: it is paid on every request of every run.

**Where do you put the current time in an agent's request?**
In the newest message. In the system prompt it changes the start of every request, and nothing after it can be reused from a cache.

**What does a context inspector not tell you?**
Whether a piece was useful. It gives size and cost. To know if something can go, remove it and run your evaluation set again.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="tools, instructions, files, history, results">

Name the five things that fill an agent's window. Which are there before the user types, and which grow with every step?

<div slot="answer">

Tool definitions, instructions and files are there before the user types. History (messages, the model's text and its requests) and tool results grow with every step. Room for the reply has to stay free on top.

</div>
</recall-q>
<recall-q id="r2">

A tool returns 2,000 tokens after the first call of a run with ten requests. What is its bill for the run, and why?

<div slot="answer">

18,000. It is carried by requests 2 to 10, which is nine requests, because the model keeps nothing and everything is sent again each time. The bill of a piece is its tokens times the requests that carry it.

</div>
</recall-q>
<recall-q id="r3">

A guard adds up the tokens of the messages and says the request fits. What is missing, and when is the mistake largest?

<div slot="answer">

The tool definitions and the system prompt, and room for the reply. The mistake is largest when many tools are connected. Count the whole request, and compare with the input tokens the vendor reports.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-effective-context-engineering,claude-code-context-window,anthropic-token-counting,openai-unrolling-codex-agent-loop,chroma-context-rot-report,vanta-cache-miss-post"></res-list>
