---
id: 13-inside-claude-codex/caching-in-the-loop
title: Caching inside the loop
build: A cache meter for a ten-turn coding session. It says how many tokens each turn reads, writes and costs, shows what each change in the middle does to the bill, and tells a mode change to the model without breaking the cache.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "stateless-api", "token-pricing", "token"]
widget: caching-in-the-loop
sources:
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - Anthropic, Claude Code docs, How Claude Code uses prompt caching | https://code.claude.com/docs/en/prompt-caching | opened 2026-12-26
  - Anthropic, Claude Code docs, Manage costs | https://code.claude.com/docs/en/costs | opened 2026-12-26
  - Anthropic, Lessons from building Claude Code, Prompt caching is everything | https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything | 2026-04-30
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
  - OpenAI, Codex, Non-interactive mode | https://learn.chatgpt.com/docs/non-interactive-mode | opened 2026-12-26
---

A coding agent sends its whole conversation again with every request. That sounds ruinous, and without a cache it would be. With one, a long session is cheap until somebody changes one word in the wrong place. Here you build the meter that shows both.

You know the [prompt cache](#/l/12-production/prompt-and-semantic-caching) already: a vendor keeps its work on the start of a request, and a later request with exactly the same start reads it at a small part of the price. [One prompt, end to end](#/l/13-inside-claude-codex/one-prompt-end-to-end) showed it for one task. This lesson is about a long session, where things change while it runs.

### What runs on this page

- **A model of the cache, not a real one.** It is Python that follows the rules in Anthropic's guide. No request is sent and no tokens are bought.
- **The session is invented.** Ten turns with sizes we chose. In our session every turn is one request. A real turn often holds many, and the same rules apply to each of them.
- **The prices are real**, from 26 December 2026.
- **We did not run Claude Code or Codex.** Further down are commands to measure your own session.
- <claim-tag kind="documented"></claim-tag> means the vendor says it or its public source shows it. <claim-tag kind="inferred"></claim-tag> is our conclusion. <claim-tag kind="not-public"></claim-tag> means we looked and found nothing.

## Predict

A session of ten turns. The first request has 18,600 [[tokens|token]], the last one 45,200. Everything goes well, except once: before turn 6, one tool gets a new description. A single line changes.

<predict-q id="p-one-line" kind="choice">

How much more does the input of the whole session cost?

- About 1%. It is one line
- About 10%. It is one turn of ten
- <span data-correct>More than 50%</span>
- Nothing. The conversation is the same

<div slot="reveal">

**56% more.** Tool definitions stand at the very front. The changed line moves everything behind it out of the cache: 33,000 tokens of finished work are paid again, at the price for writing. You will compute it in step 3.

</div>
</predict-q>

## Play

Each bar is one request. Green was read from the cache, blue was written to it.

1. Leave **nothing changes** and click through the bars. Where does the blue part sit?
2. Choose **a tool changes**, then **a message tells it**. Compare the two bills.
3. Choose **a clock in the system prompt**. What do you save against no cache at all?

<loop-cache id="meter"></loop-cache>

The player takes the turn you clicked and shows how the cache decides.

<flow-player flow="cache-walk" input-from="#meter" title="One request looks for its start"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A request as a column of blocks: tools, system, project, then turns. An arrow at the side says: a change here reaches everything below it.">
  <path class="ink" d="M20 20 L150 20 L150 210 L20 210 Z M20 58 L150 58 M20 96 L150 96 M20 134 L150 134"/>
  <text x="34" y="46" font-size="19">tools</text>
  <text x="34" y="84" font-size="19">system</text>
  <text x="34" y="122" font-size="19">project</text>
  <text x="34" y="178" font-size="19">turns…</text>
  <path class="ink no" d="M176 38 L176 206 M168 194 L176 208 L184 194"/>
  <text x="194" y="46" font-size="17">a change</text>
  <text x="194" y="68" font-size="17">up here</text>
  <text x="194" y="176" font-size="17" class="soft">reaches all</text>
  <text x="194" y="198" font-size="17" class="soft">of this</text>
</svg>
</figure>

A request is a list of **blocks**: the tool definitions, the system prompt, the project's rules, then the conversation. Three rules decide what the cache does with it. <claim-tag kind="documented"></claim-tag>

1. **Only an exact start counts.** One different character, and everything from there on is new.
2. **An entry exists only at a mark.** The request carries marks, called [[breakpoints|cache-breakpoint]]. Everything up to a mark is stored as one entry. No mark, no entry.
3. **Entries die.** An entry lives for five minutes or for an hour. Each use starts the time again.

So every token of a request has one of three fates:

| Fate | Price for a million tokens, Claude Opus 5.6 |
|---|---|
| **Read** from the cache | $0.20 |
| **Written** to it, for 5 minutes | $5.00 |
| **Fresh**: neither read nor stored | $4.00 |

<catch-up id="token-pricing">

In this lesson we count only input. Output costs $20 for a million tokens on the same model, and a cache does not change that.

</catch-up>

<predict-q id="p-ratio" kind="number" answer="25" tolerance="0.5">

A token that was read costs $0.20. The same token written again costs $5. How many turns of reading does one write cost?

<div slot="reveal">

**25.** This is why breaks matter more than sizes. Carrying a large conversation is cheap. Paying for it twice is not.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Turn five is a long bar. Turn six is the same bar with a new piece at its end. Below it, turn six with a change at the front: the whole bar is new.">
  <text x="12" y="34" font-size="18">turn 5</text>
  <path class="ink" d="M84 18 L330 18 L330 40 L84 40 Z"/>
  <text x="12" y="86" font-size="18">turn 6</text>
  <path class="ink" d="M84 70 L330 70 L330 92 L84 92 Z"/>
  <path class="ink hl" d="M330 70 L354 70 L354 92 L330 92"/>
  <text x="366" y="88" font-size="16" class="soft">3,000 new</text>
  <text x="12" y="138" font-size="18">or</text>
  <path class="ink no" d="M84 122 L354 122 L354 144 L84 144 Z M96 122 L96 144"/>
  <text x="366" y="140" font-size="16" class="soft">36,000 new</text>
  <text x="76" y="164" font-size="15" class="soft">one word changed here</text>
</svg>
</figure>

An agent's loop fits these rules well, because it only adds at the end. Claude Code's docs: "On a normal turn, the prefix is the entire previous request and only the latest exchange is new." The **prefix** is the start of the request.

## Code along

Four steps. Gaps are marked `____`. A block is a small tuple: `("tools", "v1", 12000)` is a name, a text and a number of tokens. `session()` gives you the ten requests.

### Step 1: find the longest known start

The cache is a set of starts. A request asks for its longest one: first all its blocks, then all but the last, and so on.

<py-cell id="s1-match" title="Step 1 · how many blocks are known" uses="loop_cache">
<script type="text/x-python" data-part="starter">
def match(stored, blocks):
    """How many blocks from the start of this request are in the cache?"""
    for end in range(len(blocks), 0, -1):
        if tuple(____) in stored:                   # the first `end` blocks
            return end
    return 0

requests = session()
stored = {tuple(requests[4])}                       # turn 5 was sent and stored
turn6 = requests[5]
known = match(stored, turn6)
print("turn 6 has", len(turn6), "blocks,", known, "are known")
print("read", f"{size(turn6[:known]):,}", "tokens, write", f"{size(turn6[known:]):,}")
</script>
<script type="text/x-python" data-part="solution">
def match(stored, blocks):
    """How many blocks from the start of this request are in the cache?"""
    for end in range(len(blocks), 0, -1):
        if tuple(blocks[:end]) in stored:           # the first `end` blocks
            return end
    return 0

requests = session()
stored = {tuple(requests[4])}                       # turn 5 was sent and stored
turn6 = requests[5]
known = match(stored, turn6)
print("turn 6 has", len(turn6), "blocks,", known, "are known")
print("read", f"{size(turn6[:known]):,}", "tokens, write", f"{size(turn6[known:]):,}")
</script>
<script type="text/x-python" data-part="check">
_r = session()
_got = match({tuple(_r[4])}, _r[5])
assert _got != 0, "Nothing was found, but turn 5 is a start of turn 6. Take the first `end` blocks: blocks[:end]."
assert _got == 8, f"8 blocks are known: three at the front and five turns. You found {_got}."
assert match({("a",), ("a", "b")}, ["a", "b", "c"]) == 2, "Two starts are known here. The longest one should win."
assert match({("b", "c")}, ["a", "b", "c"]) == 0, "The end of a request does not count. Only a start can be read: blocks[:end], not blocks[-end:]."
</script>
<div data-hint>A slice from the beginning: <code>blocks[:end]</code>.</div>
</py-cell>

33,000 read, 3,000 written. At today's prices this turn costs 2 cents, and 14 without a cache.

### Step 2: ten turns

Now the loop. After each request, its marks become entries. We set two: one after the system prompt, one at the very end.

<py-cell id="s2-meter" title="Step 2 · the meter" uses="loop_cache" needs="s1-match">
<script type="text/x-python" data-part="starter">
def meter(requests):
    """One row for each request: (tokens sent, read, written)."""
    stored, rows = set(), []
    for blocks in requests:
        known = match(stored, blocks)
        rows.append((size(blocks), size(blocks[:known]), ____))
        for mark in (2, len(blocks)):               # after the system prompt, and at the end
            stored.add(tuple(____))
    return rows

rows = meter(session())
for turn, (sent, read, written) in enumerate(rows, 1):
    print(f"turn {turn:2}: sent {sent:6,}  read {read:6,}  written {written:6,}")
sent, read, written = (sum(column) for column in zip(*rows))
print(f"all: sent {sent:,}, read {read:,} = {read / sent:.1%}, written {written:,}")
</script>
<script type="text/x-python" data-part="solution">
def meter(requests):
    """One row for each request: (tokens sent, read, written)."""
    stored, rows = set(), []
    for blocks in requests:
        known = match(stored, blocks)
        rows.append((size(blocks), size(blocks[:known]), size(blocks[known:])))
        for mark in (2, len(blocks)):               # after the system prompt, and at the end
            stored.add(tuple(blocks[:mark]))
    return rows

rows = meter(session())
for turn, (sent, read, written) in enumerate(rows, 1):
    print(f"turn {turn:2}: sent {sent:6,}  read {read:6,}  written {written:6,}")
sent, read, written = (sum(column) for column in zip(*rows))
print(f"all: sent {sent:,}, read {read:,} = {read / sent:.1%}, written {written:,}")
</script>
<script type="text/x-python" data-part="check">
_rows = meter(session())
assert _rows[1][1] != 0, "Turn 2 read nothing. After each request store its starts: blocks[:mark]."
assert all(s == r + w for s, r, w in _rows), "In each row, sent = read + written. The written part is what comes after the known blocks: size(blocks[known:])."
assert _rows[5] == (36000, 33000, 3000), f"Turn 6 should be (36000, 33000, 3000). You have {_rows[5]}."
_e = meter(edited(session(), "project"))
assert _e[5][1] == 16000, f"When the project's rules change, the mark after the system prompt still helps: 16,000 are read. You have {_e[5][1]:,}. Store both marks."
</script>
<div data-hint>What is not known is written: <code>size(blocks[known:])</code>.</div>
<div data-hint>An entry is a start again: <code>blocks[:mark]</code>.</div>
</py-cell>

| Turn | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| sent | 18,600 | 22,800 | 23,700 | 31,500 | 33,000 | 36,000 | 36,500 | 41,700 | 42,800 | 45,200 |
| written | 18,600 | 4,200 | 900 | 7,800 | 1,500 | 3,000 | 500 | 5,200 | 1,100 | 2,400 |

331,800 tokens were sent, but the last request has only 45,200. Everything else was repetition, and 86.4% of the total was read. That share is the session's **[[cache hit rate|cache-hit-rate]]**. OpenAI describes the same effect for Codex: the data sent grows with the square of the length, but "When we get cache hits, sampling the model is linear rather than quadratic." <claim-tag kind="documented"></claim-tag>

### Step 3: what a change costs

Now something changes at turn 6. `edited(requests, "tools")` gives one block another text from turn 6 on. `clock(requests)` puts the time of day in the system prompt of every request.

<py-cell id="s3-bill" title="Step 3 · five sessions, five bills" uses="loop_cache" needs="s2-meter">
<script type="text/x-python" data-part="starter">
READ, WRITE, FRESH = 0.20, 5.00, 4.00               # dollars for a million tokens, Claude Opus 5.6

def bill(rows):
    return sum(____ for sent, read, written in rows) / 1e6

s = session()
SESSIONS = {"nothing changes": s, "the project's rules change": edited(s, "project"),
            "a tool changes": edited(s, "tools"), "a clock in the system prompt": clock(s)}
for name, requests in SESSIONS.items():
    rows = meter(requests)
    print(f"{name:29} turn 6 reads {rows[5][1]:6,}   session ${bill(rows):.3f}")
print(f"{'no cache at all':29} {'':19}   session ${sum(size(r) for r in s) * FRESH / 1e6:.3f}")
</script>
<script type="text/x-python" data-part="solution">
READ, WRITE, FRESH = 0.20, 5.00, 4.00               # dollars for a million tokens, Claude Opus 5.6

def bill(rows):
    return sum(read * READ + written * WRITE for sent, read, written in rows) / 1e6

s = session()
SESSIONS = {"nothing changes": s, "the project's rules change": edited(s, "project"),
            "a tool changes": edited(s, "tools"), "a clock in the system prompt": clock(s)}
for name, requests in SESSIONS.items():
    rows = meter(requests)
    print(f"{name:29} turn 6 reads {rows[5][1]:6,}   session ${bill(rows):.3f}")
print(f"{'no cache at all':29} {'':19}   session ${sum(size(r) for r in s) * FRESH / 1e6:.3f}")
</script>
<script type="text/x-python" data-part="check">
_b = bill([(1000000, 900000, 100000)])
assert _b < 4, "You priced the tokens sent as well. They are the read ones plus the written ones, so they are counted already."
assert abs(_b - 0.58) > 0.001, "You priced the written tokens as fresh ones. A token that is stored costs WRITE."
assert abs(_b - 0.68) < 1e-9, f"900,000 read and 100,000 written should cost 0.18 + 0.50 = $0.68. You have ${_b:.3f}."
assert round(bill(meter(s)), 3) == 0.283, f"The calm session should cost $0.283. You have {bill(meter(s)):.3f}."
</script>
<div data-hint>Two products and a plus: tokens read at <code>READ</code>, tokens written at <code>WRITE</code>.</div>
</py-cell>

Read the table from the top. $0.283, then $0.365, then $0.442. **The nearer to the front a change is, the more it costs.** The project's rules come after the first mark, so 16,000 tokens survive. A tool change leaves nothing.

The clock is the worst: $1.659, against $1.327 without any cache. Every request writes everything and nobody ever reads it. The extra 25% is the write price.

### Step 4: tell it, do not edit it

Things do have to change during a session. You switch to a mode in which the agent may only plan. The model must learn that. The obvious way is to edit the system prompt. The cheap way is a new message.

But where exactly? The note must be in every request from turn 6 on.

<py-cell id="s4-announce" title="Step 4 · a note that keeps the cache" uses="loop_cache" needs="s3-bill">
<script type="text/x-python" data-part="starter">
FRONT = 3                                           # tools, system prompt, project's rules

def announce(blocks, turn, note, at):
    """The request of this turn, with the note that was added just before turn `at`."""
    if turn < at:
        return blocks
    place = ____                                    # how many blocks stand before the note?
    return blocks[:place] + [note] + blocks[place:]

noted_session = [announce(r, turn, NOTE, 6) for turn, r in enumerate(session(), 1)]
for turn in (6, 7, 8):
    print(f"turn {turn}:", [b[0] for b in noted_session[turn - 1]][-4:], f"read {meter(noted_session)[turn - 1][1]:,}")
print(f"edit the system prompt ${bill(meter(edited(session(), 'system'))):.3f}, add a note ${bill(meter(noted_session)):.3f}")
</script>
<script type="text/x-python" data-part="solution">
FRONT = 3                                           # tools, system prompt, project's rules

def announce(blocks, turn, note, at):
    """The request of this turn, with the note that was added just before turn `at`."""
    if turn < at:
        return blocks
    place = FRONT + at - 1                          # the front, and the turns before `at`
    return blocks[:place] + [note] + blocks[place:]

noted_session = [announce(r, turn, NOTE, 6) for turn, r in enumerate(session(), 1)]
for turn in (6, 7, 8):
    print(f"turn {turn}:", [b[0] for b in noted_session[turn - 1]][-4:], f"read {meter(noted_session)[turn - 1][1]:,}")
print(f"edit the system prompt ${bill(meter(edited(session(), 'system'))):.3f}, add a note ${bill(meter(noted_session)):.3f}")
</script>
<script type="text/x-python" data-part="check">
_s = [announce(r, t, NOTE, 6) for t, r in enumerate(session(), 1)]
_rows = meter(_s)
_places = [r.index(NOTE) for r in _s if NOTE in r]
assert len(_places) == 5, "The note must be in the requests of turns 6 to 10, and in no other."
assert len(set(_places)) == 1, f"The note moves: it stands at places {_places}. The start of turn 7 is then not the request of turn 6, so turn 7 reads only {_rows[6][1]:,} tokens. Let the place depend on `at`, not on the length of the request."
assert _places[0] > 2, "The note stands in front of the conversation. That changes the start, so everything after it is written again."
assert _places[0] == 8, f"Before turn 6 there are 3 blocks at the front and 5 turns: place 8. You used {_places[0]}."
assert _rows[5][1] == 33000 and _rows[6][1] == 36100, f"Turn 6 should read 33,000 and turn 7 should read 36,100. You have {_rows[5][1]:,} and {_rows[6][1]:,}."
</script>
<div data-hint>Before turn 6 stand the three blocks of the front and turns 1 to 5.</div>
<div data-hint>In general: <code>FRONT + at - 1</code>. Not <code>len(blocks)</code>: that moves with every turn.</div>
</py-cell>

$0.442 against $0.284. The same information, a different place. A note that moves to the end on every turn fails too: turn 7 reads only 33,000, because turn 6's request is not its start.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="On the left, a note crossed out in the system prompt. On the right, the same note added at the end of the list, where it stays.">
  <text x="12" y="30" font-size="19">edit the front</text>
  <path class="ink no" d="M12 46 L190 46 L190 70 L12 70 Z M40 46 L40 70"/>
  <text x="12" y="96" font-size="16" class="soft">33,000 paid again</text>
  <text x="250" y="30" font-size="19">add at the end</text>
  <path class="ink" d="M250 46 L410 46 L410 70 L250 70 Z"/>
  <path class="ink hl" d="M410 46 L432 46 L432 70 L410 70"/>
  <text x="250" y="96" font-size="16" class="soft">100 new. and it stays there</text>
  <text x="12" y="138" font-size="17">history is a log: append, never rewrite</text>
  <path class="ink hl" d="M12 145 Q150 150 296 143"/>
</svg>
</figure>

Both agents work this way. OpenAI on Codex: "we handle configuration changes that happen mid-conversation by appending a *new* message to `input` … rather than modifying an earlier message". In Claude Code, plan mode and skills "append their instructions as conversation messages, so the cached prefix stays intact". <claim-tag kind="documented"></claim-tag>

## Break it

<break-it id="b1">

**Experiment 1: a coffee.** Nothing changes at all. You only stop for ten minutes before turn 6. The entries live for five.

<predict-q id="b1-p" kind="number" answer="0">

How many of the 33,000 tokens does turn 6 read?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · ten minutes away" uses="loop_cache">
<script type="text/x-python" data-part="starter">
s = session()
for name, options in {"no break, 5 minutes": {}, "a break,  5 minutes": {"pause": 10},
                      "no break, 1 hour": {"lifetime": 60}, "a break,  1 hour": {"pause": 10, "lifetime": 60}}.items():
    rows = run(s, **options)                       # the full version of your meter, with a clock
    print(f"{name:20} turn 6 reads {rows[5]['read']:6,}   hit rate {hit_rate(rows):.1%}   ${total(rows, 'dollars'):.3f}")
</script>
</py-cell>

<div slot="why">

**0.** Waiting costs exactly as much as changing a tool: $0.442. Nothing in your code or your prompt shows it.

You have two choices. Keep five minutes and pay for the break when it comes: $0.442. Or give the entries an hour of life, at $8 for a write and not $5: $0.419, break or not. Without a break the hour is money lost, since the calm session costs $0.283.

Compare rows 1 and 3: the same hit rate of 86.4%, and a bill that is 48% higher. **A hit rate is not a bill.**

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a cheaper model for an easy turn.** Turn 6 is trivial. Claude Sonnet 5.6 costs half as much as Claude Opus 5.6, so you switch for this one turn and then back.

<predict-q id="b2-p" kind="choice">

What happens to the input cost of turn 6?

- It halves
- It stays about the same
- <span data-correct>It is about four times as high</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one turn elsewhere" uses="loop_cache">
<script type="text/x-python" data-part="starter">
s = session()
for model in ("Opus 5.6", "Sonnet 5.6", "Haiku 5.5"):
    rows = run(s, models={6: model})               # only turn 6 goes to this model
    print(f"turn 6 on {model:10}: read {rows[5]['read']:6,}  written {rows[5]['written']:6,}  "
          f"turn 6 ${rows[5]['dollars']:.4f}  session ${total(rows, 'dollars'):.3f}")
</script>
</py-cell>

<div slot="why">

**4.2 times: $0.09 against $0.0216.** Each model has its own cache. For Sonnet the conversation is new, so it writes all 36,000 tokens. The cheap model at its write price loses against the dear one at its read price.

Now the third row. Haiku 5.5 costs $0.0045, a fifth of the Opus turn. In April 2026 a post from the Claude Code team said that, 100,000 tokens into a session with Opus, a switch to Haiku for an easy question would be *more* expensive. By December's prices it is not, up to 100,000 tokens. **The rule "do not switch" is a sum, and its numbers move.** Do the sum.

What this does not show: how good each answer is, and the output.

</div>
</break-it>

## In real models

What we expect to last:

- **Put what changes last.** Order by how often each part changes.
- **Append, never rewrite.** Tell a change in a new message that stays where it is.
- **Choose tools and model before you start.** Both sit in front of everything.
- **Watch reads and writes, not only a rate.**

<right-now checked="2026-12-26">

**Claude Code** has three layers: system prompt with tool definitions, project context, conversation. <claim-tag kind="documented"></claim-tag>

| You do this in a session | The cache |
|---|---|
| Switch the model, or turn on fast mode | All lost |
| Change the effort level | Lost on many models. Kept on Opus 5.5 and later, among others |
| Connect an MCP server | Kept when its tools are loaded on demand, the default on supported models. Lost when all definitions are sent up front |
| `/compact` | The system layer is still read. The rest is new |
| Edit a file of the project | Kept: the old text stays in the conversation, news comes at the end |
| Edit `CLAUDE.md` | Kept: the old text stays. The agent does not see your edit before `/clear`, `/compact` or a restart |
| `/rewind` | Kept: the shorter conversation is an earlier start |

Lifetime of the main conversation: one hour on a subscription within its limits, otherwise five minutes. Subagents have a cache of their own, at five minutes by default.

**Codex.** OpenAI's post of January 2026 names what causes a miss: changing the tools, the model, the sandbox settings, the approval mode or the working folder. For the last three Codex appends a message. <claim-tag kind="documented"></claim-tag> OpenAI's API keeps an entry for at least 30 minutes by default since GPT-5.6 and charges 1.25 times for writing it. Reading costs 0.1 times the normal price, and 0.05 on some models, `gpt-6.2-sol` among them.

**Prices for a million tokens**

| | normal | write, 5 min | write, 1 hour | read |
|---|---|---|---|---|
| Claude Opus 5.6 | $4 | $5 | $8 | $0.20 |
| Claude Sonnet 5.6 | $2 | $2.50 | $4 | $0.10 |
| Claude Haiku 5.5, prompt up to 100,000 tokens | $0.10 | $0.125 | $0.20 | $0.01 |

**What we could not find.** Where exactly Claude Code sets its marks. Its docs say what survives, not how. Our two marks fit the table above. <claim-tag kind="inferred"></claim-tag>

Sources: [Claude Code: prompt caching](https://code.claude.com/docs/en/prompt-caching) · [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [OpenAI: the loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [OpenAI: prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Claude Code team, April 2026](https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything)

</right-now>

### Measure your own session

**We have not run these commands.** They follow the vendors' docs, and each one except `/usage` starts a real run on your account.

```bash
# Claude Code, inside a session: look for the line "Prompt cache (main)"
/usage

# Claude Code: the counts of a single run. Then the same conversation again
claude -p "Which files are in this folder?" --output-format json | jq .usage
claude -p "Which of them is the largest?" --continue --output-format json | jq .usage

# Codex: the counts of a run, then of the next one in the same session
codex exec --json "Which files are in this folder?" | jq 'select(.type=="turn.completed").usage'
codex exec resume --last --json "Which of them is the largest?" | jq 'select(.type=="turn.completed").usage'
```

Then break it on purpose: wait longer than the lifetime, or change the model, and run the last line again. What you should look for: in Claude Code, `cache_read_input_tokens` falls and `cache_creation_input_tokens` jumps. In Codex, `cached_input_tokens` falls.

**What to do with this as an engineer**

1. In your own agent, log tokens read, written and fresh for every request.
2. Alert on *written tokens per turn*. One large write in the middle of a session is a break.
3. Write a test that builds two following requests and checks that the first is a start of the second.

<wild-card id="claude-code-cache-incidents" ask></wild-card>

## Go deeper

### Twenty steps back

There is a fourth rule. From each mark a request looks back over at most 20 positions, and the mark itself is the first. <claim-tag kind="documented"></claim-tag> One turn that adds many blocks can push the last entry out of sight. Nothing changed, and nothing is found.

Anthropic's own example: turn 2 ended at block 15. Turn 3 has 35 blocks. It looks at 35 down to 16 and misses the entry by one. The fix is a second mark, at the old end.

Write that fix. At most four marks are allowed. On Claude's API a row of tool calls counts as one position, and so does a row of results, so parallel calls do not cause this. Long chains do.

<py-cell id="d1-marks" title="Exercise · a mark on the way" uses="loop_cache">
<script type="text/x-python" data-part="starter">
def marks(blocks, last_end):
    """Where this request sets its marks. The previous request ended at block number last_end."""
    wanted = [2, len(blocks)]                       # after the system prompt, and at the end
    if ____:                                        # is the last entry out of sight?
        wanted.append(____)
    return wanted

def grown(n):
    return HEAD + [(f"step {i}", "v1", 500) for i in range(1, n - 2)]        # n blocks in all

for now in (25, 34, 35, 60):
    cache = Cache()
    cache.send(grown(15), minute=0)
    read, _ = cache.send(grown(now), minute=1, marks=marks(grown(now), 15))
    print(f"15 blocks, then {now}: marks {sorted(marks(grown(now), 15))}, {read} blocks read")
</script>
<script type="text/x-python" data-part="solution">
def marks(blocks, last_end):
    """Where this request sets its marks. The previous request ended at block number last_end."""
    wanted = [2, len(blocks)]                       # after the system prompt, and at the end
    if len(blocks) - last_end >= LOOK_BACK:         # is the last entry out of sight?
        wanted.append(last_end)
    return wanted

def grown(n):
    return HEAD + [(f"step {i}", "v1", 500) for i in range(1, n - 2)]        # n blocks in all

for now in (25, 34, 35, 60):
    cache = Cache()
    cache.send(grown(15), minute=0)
    read, _ = cache.send(grown(now), minute=1, marks=marks(grown(now), 15))
    print(f"15 blocks, then {now}: marks {sorted(marks(grown(now), 15))}, {read} blocks read")
</script>
<script type="text/x-python" data-part="check">
for _n in (25, 34, 35, 60):
    _c = Cache()
    _c.send(grown(15), 0)
    _m = marks(grown(_n), 15)
    assert len(_m) <= 4 and max(_m) == _n, f"Keep a mark at the end, block {_n}. You set {_m}."
    _read, _ = _c.send(grown(_n), 1, marks=_m)
    assert not (_n == 35 and _read < 15), "35 blocks: the request looks at 35 down to 16 and misses 15. The mark itself is the first of the 20, so the distance 20 is already too far: use >=."
    assert _read == 15, f"With {_n} blocks, {_read} were read and not 15. Set the extra mark where the last entry is: last_end."
assert len(marks(grown(25), 15)) == 2, "At 25 blocks the entry is in sight. You have only four marks, so do not spend one here."
assert len(marks(grown(34), 15)) == 2, "At 34 blocks the request looks at 34 down to 15 and finds it. No extra mark is needed."
</script>
<div data-hint>The request looks at <code>len(blocks)</code>, <code>len(blocks) - 1</code>, … 20 places in all. The farthest is <code>len(blocks) - 19</code>.</div>
<div data-hint><code>len(blocks) - last_end &gt;= LOOK_BACK</code>, and the new mark is <code>last_end</code>.</div>
</py-cell>

Without the extra mark, the request with 35 blocks still reads 2 blocks: the mark after the system prompt saves those. That is why a break of this kind looks like compaction in the counts.

### Where did it break? Read it from the counts

You often cannot see the prompt, only the usage. The number of tokens read is a clue, because reads end only at entries. In our session, at turn 6:

| Read | Written | Suspects |
|---|---|---|
| 33,000 | 3,000 | None. A normal turn |
| 16,000 | 20,000 | Project's rules changed |
| 16,000 | 6,500 | Compaction: the request itself is smaller |
| 0 | 36,000 | A tool, the system prompt, the model, or the time |

The last row has four causes that look alike. Split them with the log: model name, minutes since the last request, and a hash of the tools and of the system prompt. Anthropic's API also has a cache diagnosis that compares two requests and names the place where they differ. <claim-tag kind="documented"></claim-tag>

### Does compaction save money?

[Compaction](#/l/10-agents/compaction-build-it) replaces the conversation by a summary. The requests get shorter. But reading was cheap, and the summary is output, which is not. When does it pay?

You pay once: read everything one more time, write the summary, store the new start. You save on every later turn: the tokens that are gone, at the read price.

<py-cell id="d2-payback" title="Exercise · turns until compaction pays" uses="loop_cache">
<script type="text/x-python" data-part="starter">
P = PRICES["Opus 5.6"]
SYSTEM, PROJECT = 16_000, 2_000                     # the two parts before the conversation
ASK = 200                                           # the request for a summary

def payback(conversation, summary):
    """After how many turns has a compaction paid for itself? Counted in dollars per million."""
    once = (SYSTEM + PROJECT + conversation) * P["read"] + ASK * P["write_5m"]     # one more look at everything
    once += summary * ____                          # the model writes the summary
    once += ____ * P["write_5m"]                    # what must be stored again? Not the system prompt
    each_turn = ____ * P["read"]                    # what no longer has to be read
    return once / each_turn

for conversation, summary in ((15_000, 1_500), (100_000, 3_000), (300_000, 3_000)):
    print(f"{conversation:7,} tokens -> {summary:5,}: pays after {payback(conversation, summary):.1f} turns")
</script>
<script type="text/x-python" data-part="solution">
P = PRICES["Opus 5.6"]
SYSTEM, PROJECT = 16_000, 2_000                     # the two parts before the conversation
ASK = 200                                           # the request for a summary

def payback(conversation, summary):
    """After how many turns has a compaction paid for itself? Counted in dollars per million."""
    once = (SYSTEM + PROJECT + conversation) * P["read"] + ASK * P["write_5m"]     # one more look at everything
    once += summary * P["output"]                   # the model writes the summary
    once += (PROJECT + summary) * P["write_5m"]     # the project's rules and the summary are a new start
    each_turn = (conversation - summary) * P["read"]                               # what no longer has to be read
    return once / each_turn

for conversation, summary in ((15_000, 1_500), (100_000, 3_000), (300_000, 3_000)):
    print(f"{conversation:7,} tokens -> {summary:5,}: pays after {payback(conversation, summary):.1f} turns")
</script>
<script type="text/x-python" data-part="check">
_p = payback(15000, 1500)
assert not 11 < _p < 12.5, "You priced the summary as input. The model writes it, so it costs P['output']."
assert abs(_p - 16.70) > 0.05, "You left out the project's rules. After compaction they are stored again, together with the summary."
assert abs(_p - 50.04) > 0.05, "You stored the system prompt again. Its entry is still there."
assert abs(_p - 18.37) > 0.05, "The summary itself still has to be read on every turn. You save conversation - summary."
assert abs(_p - 20.41) < 0.02, f"For 15,000 tokens and a summary of 1,500 the answer is 20.4 turns. You have {_p:.1f}."
</script>
<div data-hint>The summary is written by the model: <code>P["output"]</code>.</div>
<div data-hint>Stored again: <code>PROJECT + summary</code>. No longer read: <code>conversation - summary</code>.</div>
</py-cell>

20.4 turns for our small session, 5.6 for 100,000 tokens, 2.5 for 300,000. So while the cache is warm, compacting a short conversation is not a way to save money. Do it for room in the window, for a fresh task, or because old material distracts the model.

After a long break the sum changes: there is nothing to read, and the summary request pays for the whole history. Claude Code's docs say that is when `/compact` costs the most.

### Keep the front still while tools come and go

An agent wants different tools at different times. Three ways to do that without touching the front:

- **Refuse in code.** Keep the definition, and let the harness say no. The model sees the refusal as a result.
- **Make the mode a tool.** The Claude Code team did this for plan mode: entering and leaving it are tools, so the list never changes. <claim-tag kind="documented"></claim-tag>
- **Load on demand.** Send short stubs, and let a [[tool search|tool-search]] add the full definition to the conversation when it is needed.

And keep the order fixed. Sort tools by name, and write JSON with stable keys. OpenAI had this bug in Codex: tools from MCP servers came in no fixed order.

### Several agents, several caches

A [subagent](#/l/10-agents/subagents) starts with its own system prompt and its own tools, so it has its own cache and pays its first write. A **fork** starts with an exact copy of the parent's conversation and reads the parent's entries. Many children with the same start can share one entry, but only after the first of them has begun to answer: an entry is available only then. Start one, wait for its first token, then start the rest.

### Trade-offs

| Choice | You win | You pay |
|---|---|---|
| Lifetime of one hour | Breaks of 5 to 60 minutes are harmless | Writes cost 2 times the normal price and not 1.25 |
| All tools from the start | The front never changes | Their tokens are read on every turn, and a long list can confuse the model |
| Tell changes in messages | No break | The old text is still there. The model must understand that the newer one counts |
| Remove old tool results | A smaller window | Everything after the first removal is written again. So do it rarely, and a lot at once |

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Nothing is ever read | A clock, a request number or a random order near the front | Compare two following requests as text. Find the first difference |
| One large write in the middle of a session | Model, tools or effort changed, or a break | Log these four with every request |
| Reads stop at the system prompt after a long tool chain | More than 20 positions since the last entry | Count the blocks a turn adds. Set another mark |
| Hit rate fine, bill high | The one-hour price for sessions without breaks | Multiply the counts by the prices |
| It works in one service and not in another | JSON keys in another order. Anthropic warns that Swift and Go shuffle them | Compare the bytes, not the objects |
| A short test prompt is never cached | Below the minimum: 512 tokens on Claude's current models, 1,024 at OpenAI. No error | Test with a realistic front |
| A gateway in between, nothing cached | It removes the marks | Look at the usage with and without it |

### Harder exercises

1. Add the change of a mode *back* at turn 9 with a second note. What does the session cost? Why is it wrong to delete the first note instead?
2. Find the turn from which a one-hour lifetime pays, when you take one break of ten minutes before turn k. Use `run(..., pause=10, at=k)`.
3. Take the prices of `gpt-6.2-sol`: $2 normal, $2.50 to write for 30 minutes, $0.10 to read. Does any conclusion of this lesson change?

### Interview questions

**Your agent's bill doubled overnight and the traffic is flat. Where do you look?**
At tokens read, written and fresh for each request, before and after. If reads fell and writes rose, the start of the request changed: a deployment that edits the system prompt, a new tool, an unstable order, a time stamp. I would take two following requests from one session and find the first byte that differs. If the counts look the same, the price changed: another model, or another lifetime.

**A mode change must reach the model. Where do you put it?**
In a new message at the end, and it stays at that place in all later requests. Editing the system prompt breaks everything after it. Moving the note to the end each time is also a break, because the last request is then no longer a start of the next. If it is a security rule, the message only informs. Code enforces it.

**Is a hit rate of 90% good?**
It depends on what the rest costs. Ten percent written for an hour at twice the price can cost more than all the reads together. I would look at dollars per turn, and at single large writes. A session that is short, or full of new material, has a lower rate with nothing wrong.

**When would you switch to a cheaper model in the middle of a session?**
When its price for writing the whole conversation is below the price for reading it with the current model, or when enough turns follow. Otherwise I start a subagent with a short brief: it does not need the conversation, so there is little to write.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A tool's description changes at turn 6 of a session. What is paid again, and why does the same change cost more at turn 10?

<div slot="answer">

Everything in the request: tools stand first, and only an exact start can be read. At turn 10 the conversation is longer, so more tokens are written again at $5 where they would have been read at $0.20.

</div>
</recall-q>
<recall-q id="r2">

You must tell the model about a new mode in the middle of a session. Name the right place and two wrong ones.

<div slot="answer">

Right: a new message at the end, which then stays at that place in every later request. Wrong: inside the system prompt, which breaks everything after it. Also wrong: a note that is moved to the end on every turn, because the last request is then not a start of the next one.

</div>
</recall-q>
<recall-q id="r3">

Two sessions have the same hit rate of 86.4%. One costs 48% more. How is that possible?

<div slot="answer">

The rate counts tokens, not prices. The dearer one writes with a lifetime of one hour, at $8 for a million tokens instead of $5. It pays for itself only if a break of more than five minutes happens.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-prompt-caching,claude-code-caching-is-everything,openai-unrolling-codex-agent-loop,anthropic-prompt-caching,openai-prompt-caching,claude-code-costs"></res-list>
