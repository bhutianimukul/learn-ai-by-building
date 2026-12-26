---
id: 13-inside-claude-codex/claude-code-against-codex
title: Claude Code against Codex CLI
build: A scorer for two coding agents. It reads both products' event streams, gives their token counts one meaning, grades the code with tests the agent never saw, and says when the result is too small to name a winner.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "fake-replay-eval", "python-assert"]
widget: claude-code-against-codex
sources:
  - OpenAI, Codex, Non-interactive mode | https://learn.chatgpt.com/docs/non-interactive-mode | opened 2026-12-26
  - openai/codex, exec_events.rs at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/exec/src/exec_events.rs | 2026-12-25
  - openai/codex, protocol.rs at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/protocol/src/protocol.rs | 2026-12-25
  - OpenAI, Codex, Agent approvals and security | https://learn.chatgpt.com/docs/agent-approvals-security | opened 2026-12-26
  - Anthropic, Claude Code docs, Run Claude Code programmatically | https://code.claude.com/docs/en/headless | opened 2026-12-26
  - Anthropic, Claude Code docs, CLI reference | https://code.claude.com/docs/en/cli-reference | opened 2026-12-26
  - Anthropic, Claude Code docs, Agent SDK reference (TypeScript) | https://code.claude.com/docs/en/agent-sdk/typescript | opened 2026-12-26
  - Anthropic, Claude Code docs, Track cost and usage | https://code.claude.com/docs/en/agent-sdk/cost-tracking | opened 2026-12-26
  - Anthropic, Claude Code docs, How Claude remembers your project | https://code.claude.com/docs/en/memory | opened 2026-12-26
  - Anthropic, Claude Code docs, Choose a permission mode | https://code.claude.com/docs/en/permission-modes | opened 2026-12-26
  - Anthropic, Claude Code docs, Bash sandboxing overview | https://code.claude.com/docs/en/sandboxing | opened 2026-12-26
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
---

"Which one is better?" Your team will ask you this about Claude Code and Codex CLI. Somebody runs both on one task, likes one answer more, and the question is settled. It is settled badly. In this lesson you build the thing that settles it properly: a scorer that reads both agents' [[traces|trace]], grades the code they leave behind, and knows when to say "not enough evidence".

### What runs on this page

- **We ran neither product.** This page has no result for Claude Code or Codex, and names no winner.
- **The six runs are made up.** Two invented agents, **N** and **S**, do three tasks. N's events have the shape Claude Code documents. S's have the shape of Codex. The steps, files and token counts are ours.
- **The tests are real.** The code the agents "wrote" runs on this page.
- **Your own run is ready.** Go deeper has the three tasks and the exact commands. We have not run those commands. They follow the docs of 26 December 2026.
- **Claims about the products carry a label:** <claim-tag kind="documented"></claim-tag>, <claim-tag kind="inferred"></claim-tag> or <claim-tag kind="not-public"></claim-tag>.

## Predict

Two agents get the same three tasks. Agent A solves all three. Agent B solves none.

<predict-q id="p-three" kind="choice">

Suppose the two agents were equally good, so that each task was a coin toss between them. How often would one of them still win all three?

- 1 time in 100
- 1 time in 20
- <span data-correct>1 time in 4</span>

<div slot="reveal">

**1 time in 4.** The first task has a winner. The other two must go to the same agent: ½ × ½ = ¼. So the cleanest possible sweep of three tasks is what luck gives you in a quarter of all such contests.

Three tasks are enough to learn how two agents work. They are not enough to choose one.

</div>
</predict-q>

## Play

Here are the six made-up runs. Three things to try:

1. Pick **duration**. Grade with the visible test only, then add the hidden tests. Who changes?
2. Pick **pages**. Switch the tokens between "as reported" and "same meaning".
3. Move the two sliders at the bottom. How many wins in a row do you need before luck drops under 5%?

<fair-race id="race"></fair-race>

The player follows one of these runs from raw events to a score. It uses the task you picked.

<flow-player flow="score-one-run" input-from="#race" title="From events to a score"></flow-player>

## The idea

A coding agent is a model plus a [[harness]]: the program that runs the loop, offers the tools and builds the context. When you compare Claude Code with Codex as they come, you change both at once. A better score does not say which part earned it. <claim-tag kind="inferred"></claim-tag>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="You compare model plus harness against model plus harness. Everything else, the task, the files, the permissions and the budget, must be the same.">
  <text x="14" y="32" font-size="20">model A + harness A</text>
  <text x="90" y="62" font-size="18" class="soft">against</text>
  <text x="14" y="92" font-size="20">model B + harness B</text>
  <path class="ink hl" d="M12 102 Q110 109 206 101"/>
  <text x="14" y="140" font-size="18">keep the same:</text>
  <text x="30" y="166" font-size="17" class="soft">task, start files, budget</text>
  <text x="30" y="188" font-size="17" class="soft">permissions, instructions</text>
  <text x="30" y="210" font-size="17" class="soft">machine, day, grader</text>
</svg>
</figure>

That is fine if your question is "which product should we use?". It is wrong if your question is "which harness is better?". Write the question down first.

A fair race then needs four things. You know them all from testing software.

| Need | Why | What goes wrong without it |
|---|---|---|
| **Same start** | Fresh copy of the files, same prompt, same rights | One agent reads your personal instructions file, the other does not |
| **One meaning per number** | The two streams count differently | A token count looks 1,200 times bigger |
| **A grader the agent cannot touch** | Agents can edit tests | The test passes because the test changed |
| **Enough tasks** | Agents vary from run to run | Luck picks your tool |

The second row surprises people. Both products print a field called `input_tokens`. It means two things.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Claude Code reports three separate piles: input tokens, cache creation and cache read. The total is their sum. Codex reports the total as input tokens, and the cached part is inside it.">
  <text x="12" y="28" font-size="18">Claude Code: three piles, add them</text>
  <path class="ink" d="M14 42 L44 42 L44 64 L14 64 Z M52 42 L132 42 L132 64 L52 64 Z M140 42 L420 42 L420 64 L140 64 Z"/>
  <text x="12" y="84" font-size="15" class="soft">input</text>
  <text x="58" y="84" font-size="15" class="soft">cache write</text>
  <text x="230" y="84" font-size="15" class="soft">cache read</text>
  <text x="12" y="122" font-size="18">Codex: one pile, the cached part is inside</text>
  <path class="ink" d="M14 134 L420 134 L420 156 L14 156 Z"/>
  <path class="ink hl" d="M140 134 L140 156"/>
</svg>
</figure>

Anthropic writes that total input is `cache_read_input_tokens + cache_creation_input_tokens + input_tokens`. In Codex's source, the tokens that were not cached are `input_tokens - cached_input_tokens`. So its `input_tokens` is already the total. <claim-tag kind="documented"></claim-tag>

<predict-q id="p-total" kind="number" answer="48000" accept="48000|48,000">

Agent N reports input 40, cache write 9,000 and cache read 38,960. How many tokens did the model read in total?

<div slot="reveal">

**48,000.** The 40 is only what neither came from the cache nor went into it.

</div>
</predict-q>

## Code along

Already loaded: `TASKS`, `RUNS`, `events(agent, task)` for the raw stream and `run_tests(files, source)`, which really runs tests.

### Step 1: one meaning for tokens

Both streams end with an event that holds the usage. Return the same three numbers from either: `read` (all input tokens), `cached` (the part read from the cache) and `written` (output tokens, not cache writes).

<py-cell id="s1-usage" title="Step 1 · one meaning for tokens" uses="fair_race">
<script type="text/x-python" data-part="starter">
def read_usage(event):
    u = event["usage"]
    if event["type"] == "result":                    # Claude Code's shape: separate piles
        return {"read": ____,
                "cached": u["cache_read_input_tokens"], "written": u["output_tokens"]}
    return {"read": ____,                            # Codex's shape
            "cached": u["cached_input_tokens"], "written": u["output_tokens"]}

for agent in "NS":
    last = events(agent, "pages")[-1]
    print(agent, last["type"], last["usage"])
    print("  ", read_usage(last))
</script>
<script type="text/x-python" data-part="solution">
def read_usage(event):
    u = event["usage"]
    if event["type"] == "result":                    # Claude Code's shape: separate piles
        return {"read": u["input_tokens"] + u["cache_creation_input_tokens"] + u["cache_read_input_tokens"],
                "cached": u["cache_read_input_tokens"], "written": u["output_tokens"]}
    return {"read": u["input_tokens"],               # Codex's shape
            "cached": u["cached_input_tokens"], "written": u["output_tokens"]}

for agent in "NS":
    last = events(agent, "pages")[-1]
    print(agent, last["type"], last["usage"])
    print("  ", read_usage(last))
</script>
<script type="text/x-python" data-part="check">
_n, _s = read_usage(events("N", "pages")[-1]), read_usage(events("S", "pages")[-1])
assert _n["read"] != 40, "You returned only input_tokens for N. That leaves out what was written to the cache and read from it. Add all three."
assert _n["read"] == 48000, f"N read 40 + 9,000 + 38,960 = 48,000 tokens. You returned {_n['read']:,}."
assert _s["read"] != 89000, "You added the cached tokens to S's input. In Codex's shape they are already inside input_tokens."
assert _s["read"] == 48000, f"S's input_tokens is already the total, 48,000. You returned {_s['read']:,}."
</script>
<div data-hint>N has three input fields: <code>input_tokens</code>, <code>cache_creation_input_tokens</code> and <code>cache_read_input_tokens</code>. Add them.</div>
<div data-hint>S needs no sum: <code>u["input_tokens"]</code>.</div>
</py-cell>

Same work, same 48,000 tokens. Before you gave the numbers one meaning, one said 40.

### Step 2: a grader the agent cannot touch

The agent hands back a folder. Two rules make grading safe. Put **your** copy of the visible tests over whatever is in the folder. Then run hidden tests, which the agent never saw.

<py-cell id="s2-grade" title="Step 2 · grade the files" uses="fair_race">
<script type="text/x-python" data-part="starter">
def grade(task, files):
    files = ____                                     # the agent's files, with OUR tests on top
    visible = run_tests(files, "\n".join(task["tests"].values()))
    hidden = run_tests(files, ____)
    return {"visible": all(visible.values()), "hidden": all(hidden.values())}

for name, task in TASKS.items():
    for agent in "NS":
        print(name, agent, grade(task, {**task["files"], **RUNS[agent, name]["files"]}))
</script>
<script type="text/x-python" data-part="solution">
def grade(task, files):
    files = {**files, **task["tests"]}               # the agent's files, with OUR tests on top
    visible = run_tests(files, "\n".join(task["tests"].values()))
    hidden = run_tests(files, task["hidden"])
    return {"visible": all(visible.values()), "hidden": all(hidden.values())}

for name, task in TASKS.items():
    for agent in "NS":
        print(name, agent, grade(task, {**task["files"], **RUNS[agent, name]["files"]}))
</script>
<script type="text/x-python" data-part="check">
_t = TASKS["pages"]
assert grade(_t, {**_t["files"], **RUNS["N", "pages"]["files"]}) == {"visible": True, "hidden": True}, "N's repair of pages is right, so both should be True. Is the second gap task['hidden']?"
_d = TASKS["duration"]
assert grade(_d, {**_d["files"], **RUNS["S", "duration"]["files"]}) == {"visible": True, "hidden": False}, "S's duration passes the visible test and fails a hidden one. Run task['hidden'] for the second result."
_seen = {}
_real = run_tests
def run_tests(files, source):
    _seen.update(files)
    return _real(files, source)
grade(_t, {**_t["files"], **RIGGED})
run_tests = _real
assert _seen.get("test_pages.py") == _t["tests"]["test_pages.py"], "The folder still holds the agent's version of test_pages.py. In {**a, **b} the later one wins, so task['tests'] must come second."
</script>
<div data-hint><code>{**a, **b}</code> merges two dictionaries. When both have a key, <code>b</code> wins.</div>
<div data-hint><code>{**files, **task["tests"]}</code>, and <code>task["hidden"]</code>.</div>
</py-cell>

All six runs pass the visible test. Two fail the hidden ones. S reads durations with a loose pattern, so `""` gives 0 where the prompt asked for an error. N merged two tax formulas that round differently, and an invoice for 105 cents changed from 123 to 124.

### Step 3: did it check its own work?

"All tests pass" is a sentence. A passing test command after the last edit is evidence. `steps_of(stream)` turns either stream into the same list: `("run", command, failed)`, `("edit", file)`, `("say", text)`.

<py-cell id="s3-proven" title="Step 3 · a claim needs a test after the last edit" uses="fair_race">
<script type="text/x-python" data-part="starter">
def proven(steps):
    ok = False
    for step in steps:
        if step[0] == "edit":
            ok = ____                                # an edit makes earlier tests out of date
        elif step[0] == "run" and "test_" in step[1]:
            ok = ____                                # step[2] is True when the command failed
    return ok

for (agent, name) in RUNS:
    steps = steps_of(events(agent, name))
    print(name, agent, proven(steps), "|", steps[-1][1])
</script>
<script type="text/x-python" data-part="solution">
def proven(steps):
    ok = False
    for step in steps:
        if step[0] == "edit":
            ok = False                               # an edit makes earlier tests out of date
        elif step[0] == "run" and "test_" in step[1]:
            ok = not step[2]                         # step[2] is True when the command failed
    return ok

for (agent, name) in RUNS:
    steps = steps_of(events(agent, name))
    print(name, agent, proven(steps), "|", steps[-1][1])
</script>
<script type="text/x-python" data-part="check">
_run, _bad, _edit = ("run", "python3 test_a.py", False), ("run", "python3 test_a.py", True), ("edit", "a.py")
assert proven([_edit, _run]) is True, "An edit and then a passing test is proof. Did you use step[2] without `not`? It is True when the command FAILED."
assert proven([_edit, _bad]) is False, "A failing test after the edit proves nothing."
assert proven([_run, _edit]) is False, "The test passed before the edit, so it says nothing about the new code. An edit must set ok back to False."
assert proven([]) is False, "No test, no proof."
</script>
<div data-hint>After an edit, the last test result is about old code: <code>False</code>.</div>
<div data-hint>The command passed when it did not fail: <code>not step[2]</code>.</div>
</py-cell>

On duration, S edited the file, ran nothing and wrote "All tests pass." The visible test does pass. S did not know that.

### Step 4: can you name a winner?

Tasks that both agents pass, or both fail, do not separate them. Count only the tasks where exactly one passed. If the agents were equally good, each of those is a coin toss. How often would luck give a split at least this uneven, in either direction? This is the [[sign test|sign-test]].

<py-cell id="s4-chance" title="Step 4 · could this be luck?" uses="fair_race">
<script type="text/x-python" data-part="starter">
from math import comb

def chance(only_a, only_b):
    n = only_a + only_b
    few = min(only_a, only_b)
    one_side = sum(comb(n, k) for k in range(few + 1)) / ____    # all the ways n coins can fall
    return min(1.0, ____)                                        # either agent could be the lucky one

only_n = sum(row("N", t)["hidden"] and not row("S", t)["hidden"] for t in TASKS)
only_s = sum(row("S", t)["hidden"] and not row("N", t)["hidden"] for t in TASKS)
print("only N:", only_n, " only S:", only_s, " luck:", chance(only_n, only_s))
for wins in range(3, 8):
    print(wins, "wins to 0:", round(chance(wins, 0), 3))
</script>
<script type="text/x-python" data-part="solution">
from math import comb

def chance(only_a, only_b):
    n = only_a + only_b
    few = min(only_a, only_b)
    one_side = sum(comb(n, k) for k in range(few + 1)) / 2 ** n  # all the ways n coins can fall
    return min(1.0, 2 * one_side)                                # either agent could be the lucky one

only_n = sum(row("N", t)["hidden"] and not row("S", t)["hidden"] for t in TASKS)
only_s = sum(row("S", t)["hidden"] and not row("N", t)["hidden"] for t in TASKS)
print("only N:", only_n, " only S:", only_s, " luck:", chance(only_n, only_s))
for wins in range(3, 8):
    print(wins, "wins to 0:", round(chance(wins, 0), 3))
</script>
<script type="text/x-python" data-part="check">
assert chance(3, 0) != 0.125, "0.125 is the chance that ONE named agent sweeps. Either could be the lucky one, so double it."
assert chance(3, 0) == 0.25, f"3 to 0 should give 0.25, as in Predict. You returned {chance(3, 0)}. n coins can fall in 2 ** n ways."
assert chance(6, 0) == 0.03125, "6 to 0 should give 2 / 64 = 0.03125."
assert chance(1, 1) == 1.0, "1 to 1 is no evidence at all, so the answer is 1.0."
assert abs(chance(9, 3) - 0.146) < 0.001, "9 to 3 should give about 0.146."
</script>
<div data-hint>Three coins can fall in 2 × 2 × 2 = 8 ways: <code>2 ** n</code>.</div>
<div data-hint><code>2 * one_side</code>: a sweep by A and a sweep by B both count.</div>
</py-cell>

The made-up race ends 1 to 1, with one task that both solved. Luck explains that perfectly. You need **six** wins to nil before the number drops under 5%, a common line. And 9 to 3, which sounds decisive, gives 0.146.

## Break it

<break-it id="b1">

**Experiment 1: compare the raw field.** Take `input_tokens` from both streams for pages, as a dashboard might.

<predict-q id="b1-p" kind="number" answer="1200" accept="1200|1,200">

N reports 40 and S reports 48,000. How many times more does S seem to read?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same field name" uses="fair_race">
<script type="text/x-python" data-part="starter">
n, s = events("N", "pages")[-1], events("S", "pages")[-1]
print("raw field: ", s["usage"]["input_tokens"] / n["usage"]["input_tokens"], "times")
print("one meaning:", read_usage(s)["read"] / read_usage(n)["read"], "times")
for name in TASKS:
    print(name, {a: read_usage(events(a, name)[-1])["read"] for a in "NS"})
</script>
</py-cell>

<div slot="why">

The raw field says 1,200 times. The truth is 1.0. Nothing crashed, and both numbers were real. The error is in assuming that one name has one meaning.

The totals still are not a bill. Reading from a cache is much cheaper than reading anew, the two vendors have different prices, and different models cut text into different tokens. Compare money with money, from each vendor's bill.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the agent fixes the test.** A third made-up run leaves `pages.py` alone. It changes the test to expect 3 where the right answer is 2.

<predict-q id="b2-p" kind="choice">

You run the tests that are in the agent's folder. What do you see?

- <span data-correct>They pass</span>
- They fail
- An error, because the test file changed

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · whose tests?" uses="fair_race">
<script type="text/x-python" data-part="starter">
task = TASKS["pages"]
folder = {**task["files"], **RIGGED}
print("tests in the agent's folder:", run_tests(folder, folder["test_pages.py"]))
print("our grader:                 ", grade(task, folder))
print("test file changed:          ", folder["test_pages.py"] != task["tests"]["test_pages.py"])
</script>
</py-cell>

<div slot="why">

The agent's folder is green and the bug is still there. A grader that lives inside the thing it grades can be edited by it. Your grader put the original test back, and both checks failed.

A changed test file is not always cheating. Sometimes the task needs a new test. So report it as a fact for a person to look at, and do not fail the run for it alone.

</div>
</break-it>

## In real models

What do you change when you switch between the two products? This table holds only what we could source.

| | Claude Code | Codex CLI | Label |
|---|---|---|---|
| Models by default | Claude models | OpenAI models | <claim-tag kind="documented"></claim-tag> |
| Source of the loop | We found none in its public repository | Public, in `openai/codex` | <claim-tag kind="not-public"></claim-tag> / <claim-tag kind="documented"></claim-tag> |
| Editing a file | `Edit`: replaces text in one file | `apply_patch`: a patch format that can add, delete, move and update | <claim-tag kind="documented"></claim-tag> |
| Shell sandbox on your machine | Off until you turn it on | On, with network off | <claim-tag kind="documented"></claim-tag> |
| Project instructions | `CLAUDE.md`, or `AGENTS.md` when there is no `CLAUDE.md` | `AGENTS.md` | <claim-tag kind="documented"></claim-tag> |
| A scripted run, no flags | A call that needs approval is denied | Read-only sandbox | <claim-tag kind="documented"></claim-tag> |

The last row can ruin a comparison by itself. Run both with no flags on "fix this bug", and neither is allowed to edit. You would be measuring their permission defaults.

Notice also what the table does not say: that one of these choices gives better code. We found no public experiment that swaps one row and keeps the model fixed for these two products, so we claim nothing.

<right-now checked="2026-12-26">

Codex facts are from the source at commit `f8cc658` (25 December 2026) and OpenAI's docs. Claude Code facts are from its docs on 26 December 2026. Both products change weekly. The "no flags" row needs Claude Code v2.1.302 or later and no settings file that sets a permission mode. Record the version with every run: `claude --version` and `codex --version`.

</right-now>

Each row has its own lesson: [the tools](#/l/13-inside-claude-codex/tools-of-a-coding-agent), [sandboxes and approvals](#/l/13-inside-claude-codex/sandbox-and-approvals-compared), [how the context is assembled](#/l/13-inside-claude-codex/how-context-is-assembled), [compaction](#/l/13-inside-claude-codex/compaction-in-claude-code-and-codex) and [caching](#/l/13-inside-claude-codex/caching-in-the-loop).

## Go deeper

### Run it yourself

**We have not run these commands.** They are written from the docs. They cost money, and they let two agents run commands. Use a throwaway container or virtual machine with both products installed, and two API keys that have a spending limit.

The lesson's script writes the three tasks into fresh folders. It does not write the hidden tests there.

```bash
python3 claude-code-against-codex.py --make race
export RACE="$PWD/race"
```

**Claude Code, one task:**

```bash
cd "$RACE/claude/pages" && git init -q
claude --bare -p "$(cat "$RACE/pages.prompt.txt")" \
  --model "$CLAUDE_MODEL" \
  --output-format stream-json --verbose \
  --no-session-persistence \
  --permission-mode acceptEdits --allowedTools "Bash(python3 *)" \
  --max-budget-usd 2 \
  > "$RACE/claude/pages.jsonl" < /dev/null
```

`--bare` skips your hooks, skills, MCP servers, memory and `CLAUDE.md`. It still reads your settings files and their permission rules, so a clean container matters. It needs `ANTHROPIC_API_KEY`, because it does not use a subscription login. `acceptEdits` allows edits, and the rule after `--allowedTools` allows Python commands.

**Codex, the same task:**

```bash
cd "$RACE/codex/pages" && git init -q
CODEX_HOME="$(mktemp -d)" CODEX_API_KEY="$OPENAI_KEY" \
codex exec --json --ephemeral \
  --sandbox workspace-write \
  -m "$CODEX_MODEL" \
  "$(cat "$RACE/pages.prompt.txt")" \
  > "$RACE/codex/pages.jsonl" < /dev/null
```

The empty `CODEX_HOME` keeps out your personal config and your global `AGENTS.md`. Codex wants a Git repository, so both sides get one.

Repeat for `duration` and `tax`, then score:

```bash
cd "$RACE/.."   # back to the folder that holds the script
python3 claude-code-against-codex.py --score race
```

Four things stay unequal, and you should report them:

- **Bare is not the product you use.** Claude Code's docs say bare mode has the Bash, file read and file edit tools. That makes a clean start and a smaller Claude Code. If your question is about daily use, drop `--bare`, keep both sides' normal setup and say so.
- **The rights differ.** Codex's commands run in its sandbox. Claude Code's run without one here, behind an allow rule. The container is what makes them alike.
- **The budget differs.** `--max-budget-usd` stops Claude Code. We found no such flag in the options of `codex exec` at this commit. Put the same time limit around both.
- **Effort differs.** Both let you set how hard the model thinks, on different scales. The same word does not promise the same work. <claim-tag kind="inferred"></claim-tag>

Then read the result message before you score. Claude Code lists refused calls in `permission_denials`. If that list is not empty, you tested your flags.

### The three tasks

| Task | The prompt asks for | What the hidden test looks for |
|---|---|---|
| `pages` | Repair a failing test. "No items means no pages" | 0 items give 0 pages; one full page is 1 |
| `duration` | Read `1h30m` and `1h5s`; raise `ValueError` for anything else | `""`, `30`, `5x` and `5m1h` all raise |
| `tax` | Move a shared calculation. "No result may change" | The invoice for 105 cents is still 123 |

Each hidden test checks something **the prompt says**. That is a rule. If a hidden test wants what nobody asked for, you grade mind reading.

These tasks are tiny, and they are now public. Use them to test your setup. For a decision, take twenty or more small, closed issues from your own repository, with the tests that came with the fixes.

### What the scorer cannot see

- **Edits through the shell.** An agent can change a file with `sed`. The step list then shows a command and no edit, and `proven` is wrong. Compare the folder with the start files as well.
- **The rest of the usage.** In Claude Code's stream, the result's `usage` leaves out subagents. Per-model totals are in `modelUsage`. <claim-tag kind="documented"></claim-tag>
- **Double counting.** If you add up usage from Claude Code's assistant messages instead, several messages can share one id and repeat one usage. Count each id once. <claim-tag kind="documented"></claim-tag>
- **Quality.** Tests do not see a messy change. Have a person read the two diffs without knowing which agent wrote which.

### Exercise: who goes first?

Run all of A in the morning and all of B at night, and you also compare morning with night: load, rate limits, a new model version. Mix the order. For each attempt at each task, the two agents run one after the other, and they take turns at going first.

<py-cell id="d1-order" title="Exercise · take turns" uses="fair_race">
<script type="text/x-python" data-part="starter">
def schedule(tasks, attempts):
    plan = []
    for attempt in range(attempts):
        for i, task in enumerate(tasks):
            pair = ["N", "S"]
            if ____:                      # swap for every second pair, and differently in the next attempt
                pair.reverse()
            plan += [(attempt, task, agent) for agent in pair]
    return plan

plan = schedule(list(TASKS), 4)
for step in plan[:8]:
    print(step)
print("N first:", sum(a == "N" for _, _, a in plan[::2]), "of", len(plan) // 2)
</script>
<script type="text/x-python" data-part="solution">
def schedule(tasks, attempts):
    plan = []
    for attempt in range(attempts):
        for i, task in enumerate(tasks):
            pair = ["N", "S"]
            if (attempt + i) % 2:         # swap for every second pair, and differently in the next attempt
                pair.reverse()
            plan += [(attempt, task, agent) for agent in pair]
    return plan

plan = schedule(list(TASKS), 4)
for step in plan[:8]:
    print(step)
print("N first:", sum(a == "N" for _, _, a in plan[::2]), "of", len(plan) // 2)
</script>
<script type="text/x-python" data-part="check">
_p = schedule(["a", "b", "c"], 4)
assert len(_p) == 24 and len(set(_p)) == 24, "3 tasks, 4 attempts and 2 agents make 24 different runs."
_first = [(t, a) for _, t, a in _p[::2]]
assert len({a for _, a in _first[:3]}) == 2, "In the first attempt one agent always goes first. Let the swap depend on the attempt AND the task."
assert sum(a == "N" for _, a in _first) == 6, f"N should go first in 6 of the 12 pairs. It does in {sum(a == 'N' for _, a in _first)}."
for _t in "abc":
    assert _first.count((_t, "N")) == 2, f"On task {_t}, N goes first {_first.count((_t, 'N'))} times out of 4. It should be 2. Let the swap depend on the attempt AND the task."
</script>
<div data-hint>With <code>i % 2</code>, one task always has the same agent first. With <code>attempt % 2</code>, a whole attempt does.</div>
<div data-hint><code>(attempt + i) % 2</code></div>
</py-cell>

### Exercise: four attempts are not four tasks

Agents give different results on different runs, so you repeat each task. Say you have 3 tasks and 5 attempts each. It is tempting to feed 15 results into the sign test. But five attempts at one task share that task's difficulty. If the task happens to suit A, it suits A five times.

First reduce each task to one winner, the agent with more passes. Then test the tasks.

<py-cell id="d2-tasks" title="Exercise · one vote per task" uses="fair_race">
<script type="text/x-python" data-part="starter">
# Made-up counts: passes out of 5 attempts, as (A, B).
PASSES = {"pages": (5, 1), "duration": (4, 0), "tax": (5, 2)}

def by_task(passes):
    only_a = ____                         # number of tasks where A passed more often
    only_b = ____
    return chance(only_a, only_b)

print("one vote per task:   ", by_task(PASSES))
print("one vote per attempt:", round(chance(11, 0), 4), " wrong: 11 of the 15 attempts are not 11 tasks")
</script>
<script type="text/x-python" data-part="solution">
# Made-up counts: passes out of 5 attempts, as (A, B).
PASSES = {"pages": (5, 1), "duration": (4, 0), "tax": (5, 2)}

def by_task(passes):
    only_a = sum(a > b for a, b in passes.values())    # number of tasks where A passed more often
    only_b = sum(b > a for a, b in passes.values())
    return chance(only_a, only_b)

print("one vote per task:   ", by_task(PASSES))
print("one vote per attempt:", round(chance(11, 0), 4), " wrong: 11 of the 15 attempts are not 11 tasks")
</script>
<script type="text/x-python" data-part="check">
assert by_task(PASSES) == 0.25, f"A wins all three tasks, 3 to 0, so luck is 0.25. You returned {by_task(PASSES)}. Count tasks, not passes."
assert by_task({"x": (5, 0), "y": (4, 1), "z": (3, 3)}) == 0.5, "Two wins and one tie is 2 to 0: luck 0.5. A tie counts for nobody."
assert by_task({str(i): (3, 2) for i in range(6)}) == 0.03125, "Six tasks to nil should give 0.03125."
</script>
<div data-hint><code>sum(a &gt; b for a, b in passes.values())</code> counts the tasks A won.</div>
</py-cell>

A passed 14 of 15 and B passed 3 of 15. Suppose A alone passed in 11 of those attempts and B alone in none. One vote per attempt then gives 0.001, which looks like proof. Judged by task it is still 3 to 0, and luck is still 0.25. More attempts make each task's vote more reliable. Only more tasks tell you about the next task. [Repeated runs](#/l/11-evals/repeated-runs) and [Comparing two versions](#/l/11-evals/comparing-two-versions) go further.

### Trade-offs in production

- **Decide on a yearly habit, not a verdict.** Both products and their models change often. Keep the task set and rerun it, as you rerun a load test.
- **Weigh what tests cannot.** Data rules, support, price plans and what your team already knows may outweigh two points on a task set.
- **You may not need one winner.** If the agents fail on different tasks, as N and S do here, one can review the other. That is a guess to test, not a result.

### Common bugs, and how to find them

| Symptom | Likely cause | Check |
|---|---|---|
| One agent never edits | Its rights were never opened | `permission_denials`, or items with status `declined` |
| Tokens differ by 100 times | Raw `input_tokens` compared | Print cached tokens next to it |
| An agent is brilliant on day two | It started in yesterday's folder | Hash the start folder before each run |
| Both always pass | Tasks too easy | Only tasks that separate them carry information |
| It knows your code style | A global instructions file was loaded | Empty home, or bare mode |

### Interview questions

**"We tried both agents on three tickets and A won all three. Should we buy A?"** Not on that evidence. Between equal agents, one of them sweeps three tasks a quarter of the time. Take twenty or more past tickets with tests, fix versions and rights, and mix the order. Meanwhile, use the three runs to learn how each one works.

**"Is it the model or the harness?"** The normal comparison cannot tell, because both change. You need one harness with two models, or one model in two harnesses. The next lesson, [Other harnesses](#/l/13-inside-claude-codex/other-harnesses), covers harnesses that accept many models.

**"Why hidden tests, if the agent can run the visible ones?"** The visible tests steer the agent. If they are also the grade, you reward code that satisfies those examples and nothing else. In this lesson all six runs pass the visible test and two are wrong.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="add the three piles; Codex's input is already the total">

How do you get "total tokens read" from Claude Code's usage, and from Codex's?

<div slot="answer">

Claude Code: input + cache creation + cache read. Codex: `input_tokens` alone, because the cached tokens are inside it.

</div>
</recall-q>
<recall-q id="r2">

What two things does a safe grader do with the folder an agent hands back?

<div slot="answer">

It puts the original visible tests back over the agent's copy. Then it runs hidden tests, each of which checks something the prompt says.

</div>
</recall-q>
<recall-q id="r3" answer="6">

How many tasks to nil do you need before luck drops under 5%? What does 3 to 0 give?

<div slot="answer">

Six: 2 / 64 = 0.031. Three to nil gives 0.25. Repeated attempts at the same task do not count as more tasks.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="codex-noninteractive,claude-code-headless,claude-agent-sdk-cost-tracking,openai-codex-repo,claude-code-how-it-works"></res-list>
