---
id: 13-inside-claude-codex/other-harnesses
title: Other harnesses: Google's command-line agent and open-source agents
build: Four small ports of real harness code: when the loop stops, how an edit is written, when the history is shortened. Then the same repair through two of the loops.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics", "context-window"]
widget: other-harnesses
sources:
  - google-gemini/gemini-cli at commit 6506765 | https://github.com/google-gemini/gemini-cli/tree/65067659da4db7a7f354379b7aa118b3cf2b749a | 2026-12-24
  - Google, Transitioning Gemini CLI to Antigravity CLI | https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/ | 2026-05-19
  - google-antigravity/antigravity-cli at commit d7c413c | https://github.com/google-antigravity/antigravity-cli/tree/d7c413c43d8e5c2f995c7e4181aa473fb46fc652 | 2026-12-24
  - SWE-agent/mini-swe-agent at commit eea7bc9 | https://github.com/SWE-agent/mini-swe-agent/tree/eea7bc9f9c5eed05a176203c4eb8734c95d26e1e | 2026-12-18
  - anomalyco/opencode at commit d31628b | https://github.com/anomalyco/opencode/tree/d31628b0d7cfbd9cb68dad2ad7cdec9c70736371 | 2026-12-26
  - Aider-AI/aider at commit 5dc9490 | https://github.com/Aider-AI/aider/tree/5dc9490bb35f9729ef2c95d00a19ccd30c26339c | 2026-05-22
  - Aider, Repository map | https://aider.chat/docs/repomap.html | opened 2026-12-26
---

Next month somebody on your team will find a new coding agent. It has a new name, a new website and forty features. Do you need to learn it from zero? No. You built the parts already. Ask four questions, find four places in its source, and you know what kind of machine it is. In this lesson you do that with Google's Gemini CLI and three open-source agents: OpenCode, mini-SWE-agent and Aider.

### What runs on this page

- **Rules ported from public source.** Each is a short Python copy of one rule, from one named commit. The whole products are much larger, and none of them runs here.
- **The model is scripted.** We wrote its replies. They show what the code around a model does, and nothing about how good any product is.
- **We ran none of the four products.** The commands for your own run are in Go deeper.
- <claim-tag kind="documented"></claim-tag> means the project's source or docs show it. <claim-tag kind="inferred"></claim-tag> is our conclusion. <claim-tag kind="not-public"></claim-tag> means we looked and found nothing.

## Predict

mini-SWE-agent has one tool, `bash`. When the model is done, it must run this command:

```bash
echo COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT
```

The harness looks at the **output** of each command. If the first line is that long word, and the command succeeded, the run is over.

<predict-q id="p-sentinel" kind="choice">

The model runs `cat NOTES.md`. The first line of that file happens to be the same long word. What happens?

- Nothing. Only `echo` counts
- The harness warns and goes on
- <span data-correct>The run ends as if the work were done</span>

<div slot="reveal">

**The run ends.** The check reads output. It does not know which command printed it. You will run a copy of that check in Break it.

This is what reading a harness gives you. The README tells you what an agent can do. The source tells you what makes it stop.

</div>
</predict-q>

## Play

Pick a harness and move the sliders. Three things to try:

1. Set the window to 200,000 tokens and the history to 110,000. Which harnesses have already shortened it?
2. Set the window to 64,000. Which one changes most, as a share of the window?
3. Pick **Aider**. Its line hardly moves. What do you think it counts?

<harness-lab id="lab"></harness-lab>

The player sends the same small repair through the harness you picked.

<flow-player flow="harness-turns" input-from="#lab" title="One repair, one harness"></flow-player>

## The idea

A [[harness]] is the program around the model. The [agent loop](#/l/10-agents/the-loop) at its centre is about forty lines, and it is nearly the same everywhere. What differs is the answer to four questions.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Four questions for any harness: what ends the loop, how does the model act, what is dropped when the context fills, and who says yes.">
  <text x="14" y="32" font-size="21">four questions</text>
  <path class="ink hl" d="M12 40 Q70 46 146 39"/>
  <text x="14" y="76" font-size="19">1 what ends the loop?</text>
  <text x="14" y="110" font-size="19">2 how does it act?</text>
  <text x="14" y="144" font-size="19">3 what gets dropped?</text>
  <text x="14" y="178" font-size="19">4 who says yes?</text>
  <text x="14" y="208" font-size="15" class="soft">the rest is mostly screens</text>
</svg>
</figure>

| | Gemini CLI | OpenCode | mini-SWE-agent | Aider |
|---|---|---|---|---|
| **1. Ends when** | a reply has no [[tool call\|tool-call]] | a reply has no tool call | a command prints the stop word | the edit applied and nothing failed |
| **2. Acts by** | many tools | many tools; the edit tool depends on the model | one tool, `bash` | text blocks in its reply |
| **3. Shortens at** | 50% of the window | window less 15%, or less 16,000 tokens if that is more | 90% | finished chat over 1/16 of the window (1,024 to 8,192 tokens) |
| **4. Asks before** | edits and commands | depends on the agent and your rules | every command, when interactive | commands it suggests |

All sixteen cells come from source or docs. <claim-tag kind="documented"></claim-tag> They are defaults, and most can be changed.

Aider stands apart. In its normal mode the model does not explore. **You** choose the files, Aider adds a map of the repository, and the model answers with edits written as text:

```text
pages.py
<<<<<<< SEARCH
    return total // size + 1
=======
    return (total + size - 1) // size
>>>>>>> REPLACE
```

Aider's code reads the block and changes the file. If the block does not fit, the error goes back to the model as the next message. Aider calls that a reflection, and allows three.

<predict-q id="p-aider" kind="number" answer="4">

You send Aider one message. Every edit it gets back fails to apply. How many replies does it ask the main model for before it gives up?

<div slot="reveal">

**4.** The first answer, and then three reflections. The other three harnesses have no such small limit: their loop goes on while the model keeps acting. By default Gemini CLI sets no limit on the turns in a session, and mini-SWE-agent stops at 3 dollars of spending.

</div>
</predict-q>

## Code along

Already loaded: small ports of each rule, the broken `pages.py` as `BUG`, and two scripts of replies.

### Step 1: what ends the loop?

`turn` describes what just happened. Write the three rules.

<py-cell id="s1-stop" title="Step 1 · three ways to stop" uses="harness_parts">
<script type="text/x-python" data-part="starter">
def should_stop(name, turn):
    if name in ("Gemini CLI", "OpenCode"):
        return ____                                      # turn["calls"]: the tool calls in the reply
    if name == "mini-SWE-agent":
        lines = turn["output"].lstrip().splitlines()     # what the command printed
        return bool(lines) and ____ and turn["code"] == 0
    if name == "Aider":                                  # turn["error"]: what failed, or None
        return not turn["error"] or ____                 # turn["reflections"]: how many so far

print(should_stop("OpenCode", {"calls": ["read"]}), should_stop("OpenCode", {"calls": []}))
print(should_stop("mini-SWE-agent", {"output": SENTINEL + "\n", "code": 0}))
print(should_stop("Aider", {"error": "SEARCH block failed", "reflections": 1}))
</script>
<script type="text/x-python" data-part="solution">
def should_stop(name, turn):
    if name in ("Gemini CLI", "OpenCode"):
        return not turn["calls"]                         # turn["calls"]: the tool calls in the reply
    if name == "mini-SWE-agent":
        lines = turn["output"].lstrip().splitlines()     # what the command printed
        return bool(lines) and lines[0].strip() == SENTINEL and turn["code"] == 0
    if name == "Aider":                                  # turn["error"]: what failed, or None
        return not turn["error"] or turn["reflections"] >= MAX_REFLECTIONS

print(should_stop("OpenCode", {"calls": ["read"]}), should_stop("OpenCode", {"calls": []}))
print(should_stop("mini-SWE-agent", {"output": SENTINEL + "\n", "code": 0}))
print(should_stop("Aider", {"error": "SEARCH block failed", "reflections": 1}))
</script>
<script type="text/x-python" data-part="check">
assert should_stop("Gemini CLI", {"calls": []}) is True, "A reply without tool calls ends the loop: not turn['calls']."
assert should_stop("Gemini CLI", {"calls": ["read_file"]}) is False, "While the model asks for tools, the loop goes on."
assert should_stop("mini-SWE-agent", {"output": "ok\n" + SENTINEL, "code": 0}) is False, "The stop word counts only on the FIRST line of the output: lines[0].strip() == SENTINEL."
assert should_stop("mini-SWE-agent", {"output": SENTINEL + "\n", "code": 0}) is True, "The stop word on line one, exit code 0: that is the end."
assert should_stop("Aider", {"error": "x", "reflections": 2}) is False, "After two reflections, a third is still allowed."
assert should_stop("Aider", {"error": "x", "reflections": 3}) is True, "MAX_REFLECTIONS is 3. With 3 used and an error left, Aider stops: turn['reflections'] >= MAX_REFLECTIONS."
</script>
<div data-hint>An empty list is false in Python, so <code>not turn["calls"]</code> is true when there are none.</div>
<div data-hint><code>lines[0].strip() == SENTINEL</code>, and <code>turn["reflections"] &gt;= MAX_REFLECTIONS</code>.</div>
</py-cell>

Three different ideas of "done": the model falls silent, the model says a password, or nothing is broken any more.

### Step 2: how does it write an edit?

Most harnesses replace old text with new text. They disagree about a small thing: what if the old text appears twice? OpenCode refuses unless it is there exactly once. Aider compares whole lines and takes the **first** match.

<py-cell id="s2-edit" title="Step 2 · exactly once, or first match" uses="harness_parts">
<script type="text/x-python" data-part="starter">
def edit_once(text, old, new):
    found = text.count(old)
    if ____:
        raise ValueError(f"old text found {found} times, need exactly 1")
    return text.replace(old, new)

def edit_first(text, old, new):
    lines, part = text.splitlines(True), old.splitlines(True)
    for i in range(len(lines) - len(part) + 1):
        if ____:                                     # do these lines equal part?
            return "".join(lines[:i] + new.splitlines(True) + lines[i + len(part):])
    raise ValueError("SEARCH block failed to match")

path, old, new = read_blocks(TEXT_REPLIES[1])[0]     # the text block, parsed
print(edit_first(BUG, old, new))
print(edit_once(BUG, old, new) == edit_first(BUG, old, new))
</script>
<script type="text/x-python" data-part="solution">
def edit_once(text, old, new):
    found = text.count(old)
    if found != 1:
        raise ValueError(f"old text found {found} times, need exactly 1")
    return text.replace(old, new)

def edit_first(text, old, new):
    lines, part = text.splitlines(True), old.splitlines(True)
    for i in range(len(lines) - len(part) + 1):
        if lines[i:i + len(part)] == part:           # do these lines equal part?
            return "".join(lines[:i] + new.splitlines(True) + lines[i + len(part):])
    raise ValueError("SEARCH block failed to match")

path, old, new = read_blocks(TEXT_REPLIES[1])[0]     # the text block, parsed
print(edit_first(BUG, old, new))
print(edit_once(BUG, old, new) == edit_first(BUG, old, new))
</script>
<script type="text/x-python" data-part="check">
def _raises(f, *a):
    try:
        f(*a)
    except ValueError:
        return True
    return False
assert edit_once("a\nb\n", "b\n", "c\n") == "a\nc\n", "One match must be replaced. Is the test found != 1?"
assert _raises(edit_once, "a\na\n", "a\n", "b\n"), "The old text is there twice, so edit_once must refuse. Test for found != 1, not only found == 0."
assert _raises(edit_once, "a\n", "z\n", "b\n"), "The old text is missing, so edit_once must refuse."
assert edit_first("x\na\na\n", "a\n", "b\n") == "x\nb\na\n", "edit_first changes the first match only. Compare a slice of the right length: lines[i:i + len(part)] == part."
assert edit_first("q\nz\nq\nr\n", "q\nr\n", "s\n") == "q\nz\ns\n", "A block can have several lines. Compare len(part) lines, not one."
</script>
<div data-hint>"Exactly once" fails for 0 and for 2: <code>found != 1</code>.</div>
<div data-hint><code>lines[i:i + len(part)] == part</code></div>
</py-cell>

A tool call and a text block end as the same change. The difference is who parses. With a tool call, the API hands you fields. With text, the harness needs a parser, and it works with models that have no tool calling.

### Step 3: when does it drop something?

Every request carries the whole history, so it grows until something gives. Write the default limits.

<py-cell id="s3-limit" title="Step 3 · where the history is shortened" uses="harness_parts">
<script type="text/x-python" data-part="starter">
def compact_at(name, window):
    if name == "Gemini CLI":            # half of the window
        return window // 2
    if name == "OpenCode":              # keeps 15% free, and at least 16,000 tokens
        return window - ____
    if name == "mini-SWE-agent":        # 90% of the window
        return window * 9 // 10
    if name == "Aider":                 # 1/16 of the window, but never under 1,024 or over 8,192
        return ____

for window in (64_000, 200_000):
    for name in ("Gemini CLI", "OpenCode", "mini-SWE-agent", "Aider"):
        at = compact_at(name, window)
        print(f"{window:>9,}  {name:15} {at:>8,}  {at / window:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def compact_at(name, window):
    if name == "Gemini CLI":            # half of the window
        return window // 2
    if name == "OpenCode":              # keeps 15% free, and at least 16,000 tokens
        return window - max(window * 15 // 100, 16_000)
    if name == "mini-SWE-agent":        # 90% of the window
        return window * 9 // 10
    if name == "Aider":                 # 1/16 of the window, but never under 1,024 or over 8,192
        return min(max(window // 16, 1_024), 8_192)

for window in (64_000, 200_000):
    for name in ("Gemini CLI", "OpenCode", "mini-SWE-agent", "Aider"):
        at = compact_at(name, window)
        print(f"{window:>9,}  {name:15} {at:>8,}  {at / window:.0%}")
</script>
<script type="text/x-python" data-part="check">
assert compact_at("OpenCode", 200_000) == 170_000, f"15% of 200,000 is 30,000, more than 16,000, so the limit is 170,000. You returned {compact_at('OpenCode', 200_000):,}."
assert compact_at("OpenCode", 64_000) == 48_000, "15% of 64,000 is 9,600. That is less than 16,000, so 16,000 stay free: 48,000. Use max, not min."
assert compact_at("Aider", 64_000) == 4_000, "64,000 / 16 = 4,000."
assert compact_at("Aider", 200_000) == 8_192, "200,000 / 16 = 12,500, which is over the cap of 8,192."
assert compact_at("Aider", 8_000) == 1_024, "8,000 / 16 = 500, which is under the floor of 1,024."
</script>
<div data-hint>"15%, and at least 16,000" is the larger of the two: <code>max(window * 15 // 100, 16_000)</code>.</div>
<div data-hint>A floor and a cap: <code>min(max(window // 16, 1_024), 8_192)</code>.</div>
</py-cell>

Same model, same window of 200,000: Gemini CLI's rule would summarise at 100,000 and mini-SWE-agent's at 180,000. Aider's 8,192 counts something else: only finished exchanges. The files you added and the current exchange are outside it.

### Step 4: one repair, two loops

`pages(4, 2)` returns 3 and should return 2. Send the repair through both kinds of loop and count the requests. The replies are our script. In the text script the first SEARCH block has a wrong space.

<py-cell id="s4-loops" title="Step 4 · the same repair, twice" uses="harness_parts" needs="s1-stop,s2-edit">
<script type="text/x-python" data-part="starter">
def test(source):
    scope = {}
    exec(source, scope)
    return "ok" if scope["pages"](4, 2) == 2 else "FAILED: pages(4, 2) should be 2"

def tool_loop(replies):
    source, sent = BUG, 0
    for reply in replies:
        sent += 1
        if should_stop("OpenCode", ____):
            break
        for name, args in reply["calls"]:
            if name == "edit":
                source = edit_once(source, args["old"], args["new"])
            print(f"  tools {sent}: {name:5}", test(source) if name == "shell" else "")
    return sent, test(source)

def text_loop(replies):
    source, sent, reflections = BUG, 0, 0
    for reply in replies:
        sent += 1
        error = None
        try:
            for path, old, new in read_blocks(reply):
                source = edit_first(source, old, new)
        except ValueError as problem:
            error = ____                             # this text goes back to the model
        print(f"  text  {sent}: {error or 'applied'}")
        if should_stop("Aider", {"error": error, "reflections": reflections}):
            break
        reflections += 1
    return sent, test(source)

print(tool_loop(TOOL_REPLIES))
print(text_loop(TEXT_REPLIES))
</script>
<script type="text/x-python" data-part="solution">
def test(source):
    scope = {}
    exec(source, scope)
    return "ok" if scope["pages"](4, 2) == 2 else "FAILED: pages(4, 2) should be 2"

def tool_loop(replies):
    source, sent = BUG, 0
    for reply in replies:
        sent += 1
        if should_stop("OpenCode", reply):
            break
        for name, args in reply["calls"]:
            if name == "edit":
                source = edit_once(source, args["old"], args["new"])
            print(f"  tools {sent}: {name:5}", test(source) if name == "shell" else "")
    return sent, test(source)

def text_loop(replies):
    source, sent, reflections = BUG, 0, 0
    for reply in replies:
        sent += 1
        error = None
        try:
            for path, old, new in read_blocks(reply):
                source = edit_first(source, old, new)
        except ValueError as problem:
            error = str(problem)                     # this text goes back to the model
        print(f"  text  {sent}: {error or 'applied'}")
        if should_stop("Aider", {"error": error, "reflections": reflections}):
            break
        reflections += 1
    return sent, test(source)

print(tool_loop(TOOL_REPLIES))
print(text_loop(TEXT_REPLIES))
</script>
<script type="text/x-python" data-part="check">
assert tool_loop(TOOL_REPLIES) == (5, "ok"), "The tool script needs 5 requests and ends with a passing test. Pass the whole reply to should_stop: it has the key 'calls'."
assert text_loop(TEXT_REPLIES) == (2, "ok"), "The text script needs 2 requests: one failed block and one that fits. Is error the text of the exception, str(problem)?"
assert text_loop([TEXT_REPLIES[0]] * 9)[0] == 4, "With a block that never fits, the loop must stop after 4 replies: 1 answer and 3 reflections."
</script>
<div data-hint><code>should_stop</code> reads <code>turn["calls"]</code>, and each scripted reply already has that key.</div>
<div data-hint><code>str(problem)</code></div>
</py-cell>

Five requests against two. Do not conclude that text is better: we wrote both scripts. But the shape is real. Tool loops spend requests on looking around and testing. Aider skips the looking because you chose the file, and by default it does not run your tests (`--auto-test` is off).

Requests are not cost either. Each one carries the history so far, so its size and the price per token count too. To compare two harnesses, give both the same model and the same tasks, more than a few of them, and record tokens, cost and whether the tests pass.

## Break it

<break-it id="b1">

**Experiment 1: the stop word in a file.** The question from Predict, on a port of the real check.

<predict-q id="b1-p" kind="choice">

A third command prints `ok` first and the stop word second. Does that end the run?

- Yes
- <span data-correct>No</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a file that says done" uses="harness_parts">
<script type="text/x-python" data-part="starter">
outputs = {
    "echo " + SENTINEL:              SENTINEL + "\n",
    "cat NOTES.md":                  SENTINEL + "\nis the word that ends a run.\n",
    "python3 test.py && echo " + SENTINEL: "ok\n" + SENTINEL + "\n",
}
for command, output in outputs.items():
    print(should_stop("mini-SWE-agent", {"output": output, "code": 0}), "|", command)
</script>
</py-cell>

<div slot="why">

`cat NOTES.md` ends the run and nothing was repaired. The combined command does not end it, although the model meant to finish. That is why the project's prompt tells the model not to combine the stop command with any other.

The signal travels in the same channel as the data, so data can imitate it. You know this problem from SQL injection. A separate `finish` tool avoids it, because no file can make a tool call. The project trades that for having one tool only. In interactive use it also asks you to confirm the exit by default. <claim-tag kind="documented"></claim-tag>

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the same line twice.** The model wants to change the refund, and sends one line as the old text.

<predict-q id="b2-p" kind="choice">

Which rule changes the wrong function without any error?

- Exactly once
- <span data-correct>First match</span>
- Both

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · which 900?" uses="harness_parts">
<script type="text/x-python" data-part="starter">
SHOP = """def price(kg):
    return 900

def refund(kg):
    return 900
"""
for edit in (edit_once, edit_first):
    try:
        print(edit.__name__, "->\n" + edit(SHOP, "    return 900\n", "    return 450\n"))
    except ValueError as error:
        print(edit.__name__, "->", error)
</script>
</py-cell>

<div slot="why">

"First match" halved the price instead of the refund, and reported success. "Exactly once" cost one more request and changed nothing by mistake. An error that the model can read is often worth more than an edit that goes through.

Aider's prompt asks for enough lines to make a block unique. A prompt is a request. The rule in the code is what holds when the model forgets.

</div>
</break-it>

## In real models

Google's own agent has moved. This is the state on the day we looked.

<right-now checked="2026-12-26">

- **Gemini CLI** is open source under Apache-2.0. Its README now says it is for organisations with Gemini Code Assist Standard or Enterprise, plus older paid API and Vertex keys. Free use and the Google AI Pro and Ultra plans moved to **Antigravity CLI** on 18 June 2026. <claim-tag kind="documented"></claim-tag>
- **Antigravity CLI** has a public repository. At the commit we read, it holds a README, a changelog and examples, and no source for the agent. So we cannot map its loop. <claim-tag kind="not-public"></claim-tag>
- **Aider's** newest commit on its main branch was from 22 May 2026. The other three had commits in December.

</right-now>

The Gemini CLI README adds a warning that belongs in this lesson: "Don't use Gemini CLI to benchmark Gemini models—its harness isn't tuned for Gemini 4+ and produces unrepresentative scores." A vendor says in public that the harness changes the score.

You can see such tuning in OpenCode's source. It looks at the model's name and decides which editing tools to offer. Most GPT models get `patch`. Every other model gets `edit` and `write`. <claim-tag kind="documented"></claim-tag> The likely reason is that a model edits best in the format it was trained on. <claim-tag kind="inferred"></claim-tag>

And read the source even when the README is clear. mini-SWE-agent's README says it has "a completely linear history" in which every step just appends. At this commit the default is different: at 90% of the window, a summary written by the model replaces everything after the task. The README describes `context_class: full`, which you now have to ask for. <claim-tag kind="documented"></claim-tag>

## Go deeper

### Where to look in each project

Paths are at the commits in the sources. Start with the loop. Everything else is called from there. For an agent that is not in this table, write down the commit you read, and find the same files yourself, again starting with the loop.

| | Loop | Tools | Context |
|---|---|---|---|
| **Gemini CLI** (`packages/core/src/`) | `core/client.ts`, `core/turn.ts` | `tools/`, `policy/policies/*.toml` | `context/chatCompressionService.ts` |
| **OpenCode** (`packages/core/src/`) | `session/runner/llm.ts` | `tool/plugin/`, `tool/model-policy.ts` | `session/compaction.ts` |
| **mini-SWE-agent** (`src/minisweagent/`) | `agents/default.py` | `models/utils/actions_toolcall.py` | `context/compact.py` |
| **Aider** (`aider/`) | `coders/base_coder.py`, `run_one` | `coders/editblock_coder.py` | `history.py`, `repomap.py` |

mini-SWE-agent is the best first read. Its whole agent class is under 200 lines, and you will recognise every one from [The loop](#/l/10-agents/the-loop).

### Mapped onto what you built

| You built | Closest match | What the real one adds |
|---|---|---|
| [The loop](#/l/10-agents/the-loop) | mini-SWE-agent's `run`, `step`, `query` | A cost limit, a stop after 3 badly formed replies in a row, a saved trace |
| [Permissions](#/l/10-agents/permissions) | Gemini CLI's policy files | Rules with a priority; without a person, edits and commands are denied |
| [Compaction](#/l/10-agents/compaction-build-it) | OpenCode's `compaction.ts` | A summary prepared in the background before it is needed |
| [Trimming](#/l/10-agents/context-engineering-trimming) | Gemini CLI's output masking | Old tool output goes to a file and leaves a marker |

### Four kinds of context

**Gemini CLI** summarises at half the window and keeps about the last 30% of the history. It also hides old tool output: the newest 50,000 tokens of it are safe, and it acts only when at least 30,000 can go. Instructions come from `GEMINI.md` files. <claim-tag kind="documented"></claim-tag>

**OpenCode** keeps the newest 15,000 tokens of messages by default and summarises what came before. It reads `AGENTS.md`, and `CLAUDE.md` in the same folder only when there is no `AGENTS.md`. <claim-tag kind="documented"></claim-tag>

**mini-SWE-agent** keeps the system prompt and the task word for word and replaces the rest. So the task cannot be lost in a summary. <claim-tag kind="documented"></claim-tag>

**Aider** does not fill the window by exploring. It sends a repository map, a list of files with their most important classes and functions, and the full text of the files in the chat. By default the map gets one eighth of the window, but at least 1,024 and at most 4,096 tokens. The files are read again for every request, so the model sees the current version. <claim-tag kind="documented"></claim-tag>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Tool loops let the model look for context. Aider lets you choose the files and adds a map.">
  <text x="12" y="34" font-size="19">tool loop: the model looks around</text>
  <text x="30" y="58" font-size="16" class="soft">more requests, less work for you</text>
  <text x="12" y="98" font-size="19">Aider: you pick the files, it adds a map</text>
  <text x="30" y="122" font-size="16" class="soft">fewer requests, wrong files are your fault</text>
  <path class="ink hl" d="M12 132 Q180 140 350 131"/>
</svg>
</figure>

### Exercise: catch an agent that goes in circles

Gemini CLI looks for repeated tool calls. A cycle of 1 to 5 calls, seen 5 times in a row, counts as a loop. So `A A A A A` is one, and `A B` five times is one. Return the length of the cycle, or 0.

<py-cell id="d1-repeats" title="Exercise · going in circles" uses="harness_parts">
<script type="text/x-python" data-part="starter">
def repeats(calls):
    for k in range(1, 6):                 # k: the length of the cycle
        need = ____                       # how many calls are five rounds?
        if len(calls) >= need and calls[-need:] == ____:
            return k
    return 0

print(repeats(["read a"] * 5), repeats(["read a", "test"] * 5), repeats(["read a", "test"] * 4))
</script>
<script type="text/x-python" data-part="solution">
def repeats(calls):
    for k in range(1, 6):                 # k: the length of the cycle
        need = 5 * k                      # how many calls are five rounds?
        if len(calls) >= need and calls[-need:] == calls[-k:] * 5:
            return k
    return 0

print(repeats(["read a"] * 5), repeats(["read a", "test"] * 5), repeats(["read a", "test"] * 4))
</script>
<script type="text/x-python" data-part="check">
assert repeats(list("AAAAA")) == 1, "Five equal calls are a cycle of length 1."
assert repeats(list("AAAA")) == 0, "Four are not enough: five rounds of k calls are 5 * k."
assert repeats(list("ABABABABAB")) == 2, "A B five times is a cycle of length 2. Compare with the last k calls, repeated 5 times: calls[-k:] * 5."
assert repeats(list("XYABCABCABCABCABC")) == 3, "Only the end of the list matters. What came before the cycle is ignored."
assert repeats(list("ABCDEFGHIJKLMNOPQRSTUVWXY")) == 0, "Twenty-five different calls are no cycle."
</script>
<div data-hint>Five rounds of <code>k</code> calls: <code>5 * k</code>.</div>
<div data-hint>A list times 5 repeats it: <code>calls[-k:] * 5</code>.</div>
</py-cell>

What does this miss? An agent that reads a different file each time and never gets anywhere. Gemini CLI has two more checks, one for repeated text and one that asks a model. So you also need plain limits on steps, money or time, which need no cleverness: see [Stopping safely](#/l/10-agents/stopping-safely).

### Exercise: the tool depends on the model

Write OpenCode's rule. A model whose name contains `gpt-` gets `patch`. Two exceptions get `edit` and `write` like everyone else: names with `oss` and names with `gpt-4`.

<py-cell id="d2-policy" title="Exercise · which edit tool?" uses="harness_parts">
<script type="text/x-python" data-part="starter">
def edit_tools(model_id):
    name = model_id.lower()
    patch = ____
    return ["patch"] if patch else ["edit", "write"]

for model in ("gpt-6-luna", "gpt-oss-120b", "gpt-4o", "claude-haiku-5-5"):
    print(model, edit_tools(model))
</script>
<script type="text/x-python" data-part="solution">
def edit_tools(model_id):
    name = model_id.lower()
    patch = "gpt-" in name and "oss" not in name and "gpt-4" not in name
    return ["patch"] if patch else ["edit", "write"]

for model in ("gpt-6-luna", "gpt-oss-120b", "gpt-4o", "claude-haiku-5-5"):
    print(model, edit_tools(model))
</script>
<script type="text/x-python" data-part="check">
assert edit_tools("gpt-6-luna") == ["patch"], "gpt-6-luna contains gpt- and neither exception, so it gets patch."
assert edit_tools("GPT-6-Luna") == ["patch"], "Capitals must not matter. Test `name`, which is already lower case."
assert edit_tools("gpt-oss-120b") == ["edit", "write"], "Names with oss are an exception."
assert edit_tools("GPT-4o") == ["edit", "write"], "Names with gpt-4 are an exception, in capitals too. Test `name`, which is already lower case."
assert edit_tools("claude-haiku-5-5") == ["edit", "write"], "Every other model gets edit and write."
</script>
<div data-hint>Three tests joined by <code>and</code>: one <code>in</code> and two <code>not in</code>.</div>
</py-cell>

A rule on names is easy to read and easy to surprise. Rename a model at your gateway to `team-coder`, and it gets the other tools. If you compare two models in one harness, check first that they were offered the same tools.

### Run one more harness yourself

**We did not run this.** Take one task of [the last lesson](#/l/13-inside-claude-codex/claude-code-against-codex) and give it to one more agent, in a throwaway container. Installation is in each project's README. The options are from their docs and source.

```bash
# Gemini CLI: a stream of JSON events on standard output, inside its sandbox
gemini -s --approval-mode auto_edit -p "$(cat pages.prompt.txt)" \
  --output-format stream-json > pages.gemini.jsonl

# Aider: one message, then exit. You name the file.
aider --message "$(cat pages.prompt.txt)" --no-auto-commits pages.py
```

`-p` gives the prompt and runs without a chat, so nobody is there to approve anything. `auto_edit` lets Gemini CLI edit. Its policy still denies shell commands when nobody can answer, so the agent cannot run the test. That is a result too: note it.

Then fill in four lines from what you saw: what ended the run, how each edit was written, what was dropped, and what was refused. If a line is empty, go to the source file in the table above.

### Trade-offs

- **One tool or many.** With `bash` alone, there is one schema to send and the harness stays small. But every edit is a shell command, so a rule such as "may edit, may not run" has nothing to hold on to. No "exactly once" check stands in the way either: what happens to a line that is there twice depends on the command. <claim-tag kind="inferred"></claim-tag>
- **Early or late summaries.** Early keeps requests small, and loses detail sooner. Late keeps detail, and leaves less room for one huge test log.
- **Exact or forgiving edits.** Gemini CLI tries exact text first, then ignores spaces at the line ends and starts, then uses looser matches. <claim-tag kind="documented"></claim-tag> Fewer edits fail. More land somewhere the model did not mean.
- **Open source.** You can read it, pin it and change it. You then own the upgrades.

### Common bugs, and how to find them

| Symptom | Likely cause | Where to look |
|---|---|---|
| The agent stops halfway, no error | The stop rule fired by accident, or a limit did | The last output, and the saved exit status |
| It forgets a rule after an hour | The rule was in the chat and was summarised | Put it in the instructions file |
| The same edit fails again and again | The model works from an old copy of the file | Is the file read again after each edit? |
| In CI it only reads | Without a person, the default approval mode denies edits | The policy files, the approval mode |

### Interview questions

**"How would you evaluate a coding agent you have never seen?"** Four questions: what ends the loop, how it acts, what it drops, who approves. Find each in the source, or mark it not public. Then run your own task set.

**"Same model, two harnesses, different scores. Why?"** The model saw different tools, different instructions and a different part of the history, and it got a different number of tries. In this lesson, one rule would shorten the history at 100,000 tokens and another at 180,000, for the same window.

**"Why would anyone use a harness with only bash?"** It is short enough to read in one sitting, it works with any model that can write a command, and the harness adds little that could explain a score. That makes it a good baseline. For daily work you give up fine permissions and guarded edits.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="what ends the loop, how it acts, what gets dropped, who says yes">

Which four questions tell you what kind of harness you are looking at?

<div slot="answer">

What ends the loop? How does the model act? What is dropped when the context fills? Who approves an action?

</div>
</recall-q>
<recall-q id="r2">

mini-SWE-agent can stop by accident. How, and which design avoids it?

<div slot="answer">

A command that prints the stop word on its first line ends the run, even `cat` on a file. The signal is in the same channel as the data. A separate finish tool avoids it.

</div>
</recall-q>
<recall-q id="r3" answer="170,000 and 48,000">

OpenCode keeps 15% of the window free, and at least 16,000 tokens. When does it shorten a history with a window of 200,000, and of 64,000?

<div slot="answer">

At 170,000, because 15% is 30,000. At 48,000, because 15% would be only 9,600.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mini-swe-agent-repo,gemini-cli-repo,opencode-repo,aider-repo,gemini-cli-to-antigravity,openai-codex-repo"></res-list>
