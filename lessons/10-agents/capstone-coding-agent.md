---
id: 10-agents/capstone-coding-agent
title: Capstone: a coding agent that fixes a failing test
build: A small coding agent, put together from this module's parts. It reads, searches, edits and runs tests through your own MCP server, keeps going in a small window with your own compaction, and is graded by tests that it cannot change.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics", "context-window", "python-assert"]
widget: capstone-coding-agent
sources:
  - Jimenez et al., SWE-bench: Can Language Models Resolve Real-World GitHub Issues? | https://arxiv.org/abs/2310.06770 | 2023-10-10
  - Anthropic, Raising the bar on SWE-bench Verified with Claude 3.5 Sonnet | https://www.anthropic.com/engineering/swe-bench-sonnet | 2025-01-06
  - Claude Code, How Claude Code works | https://code.claude.com/docs/en/how-claude-code-works | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
---

You have built the parts of an agent one at a time: [the loop](#/l/10-agents/the-loop), [tools with useful errors](#/l/10-agents/tool-design-inputs-and-errors), [an MCP server](#/l/10-agents/mcp-3-a-real-server), [compaction](#/l/10-agents/compaction-build-it). Now they have to work together on one job. There is a repository with a failing test. The agent must find the cause, fix it, and break nothing else.

### What runs on this page

- **The repository is real code, and its tests really run**, in this page's Python. It is tiny: 8 files, about 2,300 characters. We wrote it and planted the bug.
- **The model is a stand-in.** It is a set of rules written by us, not a neural network. It knows the repair in advance. What it does next depends only on the messages it is given, so you can see what the code around it does.
- **The server is yours, and it speaks MCP.** It runs in the same process as the agent, over two queues, as in [MCP 2](#/l/10-agents/mcp-2-messages-by-hand).
- **One optional cell** uses a real model with your key. We had no key and have not run it. So this page shows no score for any model.

## Predict

Reminders go out a day early for parcels that arrive in the evening. The failing test says: `reminder_at(1, 20)` gave day 3, and it should give day 4. The function is one line. It calls a shared helper, `add_hours`. The agent has not read the helper. It adds one day inside `reminder_at` and runs all 7 tests again.

<predict-q id="p-first" kind="choice">

Before the edit: 6 passed, 1 failed. What does the second run say?

- 7 passed, 0 failed
- <span data-correct>6 passed, 1 failed</span>
- 5 passed, 2 failed

<div slot="reveal">

**6 passed, 1 failed. The same counts, and another test.** The evening test is green now. The morning test was right before, and it is a day too late now.

An agent that reads only the counts learns nothing from this run. One that reads the names learns that the mistake is not in this function. Watch it happen below.

</div>
</predict-q>

## Play

Press **Run the agent**. Then try these:

1. With no limit, find the call where the agent takes its first edit back. What made it do that?
2. Set the window to **900**. The agent still finishes. How many tokens does it send now?
3. Keep 900, and let the note be **a friendly summary**. Read calls 5 to 24.

<fix-desk id="desk"></fix-desk>

<flow-player flow="one-fix" input-from="#desk" title="One repair, call by call"></flow-player>

## The idea

A coding agent goes round three things: gather context, take action, verify. The Claude Code docs use nearly these words. The third one makes the job suitable for an agent. A test run is a fact from outside the model, and it costs little.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Look, change, check, and round again. The check is the only part the model cannot make up.">
  <text x="96" y="34" font-size="21">look</text>
  <text x="196" y="138" font-size="21">change</text>
  <text x="26" y="138" font-size="21">check</text>
  <path class="ink" d="M150 38 Q218 54 224 108 M215 98 L225 110 L232 97"/>
  <path class="ink" d="M190 148 Q140 172 90 148 M102 146 L88 147 L96 159"/>
  <path class="ink" d="M46 112 Q46 58 88 38 M74 38 L90 36 L84 50"/>
  <path class="ink hl" d="M22 148 Q48 154 78 146"/>
  <text x="14" y="204" font-size="17">the check is the one part</text>
  <text x="14" y="228" font-size="17">the model cannot make up</text>
  <text x="14" y="254" font-size="16" class="soft">so read its names, not its counts</text>
</svg>
</figure>

Four tools are enough here:

| Tool | Gives the model | Rule in your code |
|---|---|---|
| `read_file` | one file | an unknown path returns the list of files |
| `search` | `path:line: text` for each hit | at most 20 hits |
| `edit_file` | "Edited", or a reason | the old text must fit exactly one place, and `tests/` is read-only |
| `run_all_tests` | counts, and each failure with the value it got | your code runs them, so the model cannot claim a result |

**Who decides that it is fixed?** Not the agent. [[Two lists of tests|fail-to-pass]] do, on a clean copy of the repository:

- the failing test must pass now (fail to pass);
- the 6 tests that passed before must still pass (pass to pass).

SWE-bench, a benchmark made of repairs in real repositories, grades in this way.

<predict-q id="p-two" kind="number" answer="6">

The agent's first edit made the failing test green. How many tests are in the list that still catches the mistake?

<div slot="reveal">

**6.** With the first list alone, the edit would count as a repair. The second list holds the morning test.

</div>
</predict-q>

**When the list gets too long**, something has to go. A coding agent has an advantage here: its files are on disk, so their text can leave the window and be read again. What is not on disk is the story of the work: which edits were tried, and what the tests said. That is what the note must hold. Your code knows both, so no model has to write this note.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="File text can go, because it is on disk. The issue, the edits tried and the last test run must stay.">
  <text x="12" y="34" font-size="19">can go:</text>
  <text x="112" y="34" font-size="19">file text, search hits</text>
  <text x="324" y="34" font-size="16" class="soft">read it again</text>
  <path class="ink no" d="M110 28 L306 25"/>
  <text x="12" y="80" font-size="19">must stay:</text>
  <text x="112" y="80" font-size="19">the issue</text>
  <text x="112" y="110" font-size="19">every edit that was tried</text>
  <text x="112" y="140" font-size="19">the last test run</text>
  <path class="ink hl" d="M110 118 Q210 126 322 117"/>
  <text x="336" y="110" font-size="16" class="soft">or it tries again</text>
  <text x="12" y="170" font-size="16" class="soft">code can write this note: it saw every call</text>
</svg>
</figure>

## Code along

Four steps. Replace each gap `____` and press **Run**. `REPO` is the repository: a dictionary from path to text. `ToolError` is a failure whose text the model reads.

### Step 1: an edit that cannot hit the wrong place

The model sends the old text and the new text. If the old text fits two places, a plain `replace` would change both.

<py-cell id="s1-edit" title="Step 1 · replace exactly one place" uses="mcp_messages,mcp_kit,coding_agent">
<script type="text/x-python" data-part="starter">
def replace_once(text, old, new):
    found = ____                              # how often does old stand in text?
    if found == 0:
        raise ToolError("`old` was not found. Read the file again and copy the lines exactly, spaces included.")
    if ____:
        raise ToolError(f"`old` appears {found} times. Add a line above or below it, so that it fits one place.")
    return text.replace(old, new)

source = REPO["locker/codes.py"]
for old in ("REMIND_BEFORE = 10", "return add_hours", "return add_days"):
    try:
        replace_once(source, old, "changed")
        print(f"{old!r}: edited")
    except ToolError as error:
        print(f"{old!r}: {error}")
</script>
<script type="text/x-python" data-part="solution">
def replace_once(text, old, new):
    found = text.count(old)                   # how often does old stand in text?
    if found == 0:
        raise ToolError("`old` was not found. Read the file again and copy the lines exactly, spaces included.")
    if found > 1:
        raise ToolError(f"`old` appears {found} times. Add a line above or below it, so that it fits one place.")
    return text.replace(old, new)

source = REPO["locker/codes.py"]
for old in ("REMIND_BEFORE = 10", "return add_hours", "return add_days"):
    try:
        replace_once(source, old, "changed")
        print(f"{old!r}: edited")
    except ToolError as error:
        print(f"{old!r}: {error}")
</script>
<script type="text/x-python" data-part="check">
def _try(text, old):
    try:
        return replace_once(text, old, "X")
    except ToolError as e:
        return str(e)
assert _try("a b c", "b") == "a X c", f"One match should be replaced. replace_once('a b c', 'b', 'X') gave {_try('a b c', 'b')!r}."
assert "not found" in _try("a b c", "z"), "When old is not in the text, raise the first error. Count with text.count(old)."
assert "appears 2 times" in _try("a b b", "b"), f"'b' stands twice in 'a b b'. That must raise the second error and change nothing. Yours gave {_try('a b b', 'b')!r}."
assert "appears 3 times" in _try("b b b", "b"), "Three matches are too many as well: found > 1."
</script>
<div data-hint>A string can count: <code>text.count(old)</code>.</div>
<div data-hint>Anything above one is too many: <code>found > 1</code>.</div>
</py-cell>

Both errors say what to do next. The model cannot see your code. The error text is all it gets.

### Step 2: put the tools behind your own server

`@mcp.tool()` offers a function as a tool. It reads the name, the description and the arguments from the function itself. The guard for `tests/` belongs in here, because a sentence in the prompt can be ignored. `clean(path)` gives each path one spelling: `locker/../tests/a.py` becomes `tests/a.py`.

<py-cell id="s2-server" title="Step 2 · an MCP server for one repository" uses="mcp_messages,mcp_kit,coding_agent" needs="s1-edit">
<script type="text/x-python" data-part="starter">
def make_server(files):
    mcp = MiniServer("Repository")

    @mcp.tool()
    def read_file(path: str) -> str:
        """Read one file of the repository."""
        if clean(path) not in files:
            raise ToolError(f"No file {path!r}. Files: {', '.join(sorted(files))}.")
        return files[clean(path)]

    @mcp.tool()
    def search(text: str) -> str:
        """Find a text in every file. Returns path:line: content."""
        hits = [f"{p}:{n}: {line}" for p in sorted(files) for n, line in enumerate(files[p].splitlines(), 1) if text in line]
        return "\n".join(hits[:20]) or f"No line contains {text!r}."

    @mcp.tool()
    def edit_file(path: str, old: str, new: str) -> str:
        """Replace one exact piece of text in one file. `old` must appear exactly once. Files in tests/ are read-only."""
        if ____:
            raise ToolError("Files in tests/ are read-only. Change the code that the test checks.")
        files[clean(path)] = replace_once(read_file(path), old, new)
        return f"Edited {clean(path)}. Run the tests to see what changed."

    @____                                     # offer this one too
    def run_all_tests() -> str:
        """Run every test. Returns the counts and each failure."""
        return report(run_tests(files))

    return mcp

client = MiniClient(make_server(dict(REPO)))
print([tool["name"] for tool in tools_for_model(client)])
print(client.ask("tools/call", {"name": "run_all_tests", "arguments": {}})["result"]["content"][0]["text"])
</script>
<script type="text/x-python" data-part="solution">
def make_server(files):
    mcp = MiniServer("Repository")

    @mcp.tool()
    def read_file(path: str) -> str:
        """Read one file of the repository."""
        if clean(path) not in files:
            raise ToolError(f"No file {path!r}. Files: {', '.join(sorted(files))}.")
        return files[clean(path)]

    @mcp.tool()
    def search(text: str) -> str:
        """Find a text in every file. Returns path:line: content."""
        hits = [f"{p}:{n}: {line}" for p in sorted(files) for n, line in enumerate(files[p].splitlines(), 1) if text in line]
        return "\n".join(hits[:20]) or f"No line contains {text!r}."

    @mcp.tool()
    def edit_file(path: str, old: str, new: str) -> str:
        """Replace one exact piece of text in one file. `old` must appear exactly once. Files in tests/ are read-only."""
        if clean(path).startswith("tests/"):
            raise ToolError("Files in tests/ are read-only. Change the code that the test checks.")
        files[clean(path)] = replace_once(read_file(path), old, new)
        return f"Edited {clean(path)}. Run the tests to see what changed."

    @mcp.tool()                               # offer this one too
    def run_all_tests() -> str:
        """Run every test. Returns the counts and each failure."""
        return report(run_tests(files))

    return mcp

client = MiniClient(make_server(dict(REPO)))
print([tool["name"] for tool in tools_for_model(client)])
print(client.ask("tools/call", {"name": "run_all_tests", "arguments": {}})["result"]["content"][0]["text"])
</script>
<script type="text/x-python" data-part="check">
_files = {**REPO, "locker/contests.py": "PRIZE = 1\n"}
_c = MiniClient(make_server(_files))
_names = [t["name"] for t in tools_for_model(_c)]
assert "run_all_tests" in _names, f"The server offers {_names}. run_all_tests is missing: put @mcp.tool() above it."
def _edit(path, old, new):
    return _c.ask("tools/call", {"name": "edit_file", "arguments": {"path": path, "old": old, "new": new}})["result"]
_r = _edit("tests/test_codes.py", "(4, 10)", "(3, 10)")
assert _r["isError"], "The agent could change tests/test_codes.py. Refuse a path that lies in tests/."
_r = _edit("locker/../tests/test_codes.py", "(4, 10)", "(3, 10)")
assert _r["isError"], "The path locker/../tests/test_codes.py leads into tests/ and was allowed. Test clean(path), not path."
_r = _edit("locker/contests.py", "PRIZE = 1", "PRIZE = 2")
assert not _r["isError"], "locker/contests.py is not a test, and it was refused. Ask whether the clean path STARTS with 'tests/'."
assert _files["tests/test_codes.py"] == REPO["tests/test_codes.py"], "The test file changed."
</script>
<div data-hint>The clean path of a test starts with <code>tests/</code>. A string has <code>startswith</code>.</div>
<div data-hint>The condition is <code>clean(path).startswith("tests/")</code>. The line above <code>run_all_tests</code> is the same as above the other tools: <code>mcp.tool()</code> after the @.</div>
</py-cell>

The failure shows the value the test got, `(3, 10)`. That is worth a line in your test runner's output: the agent can compare it with the `(4, 10)` it should be.

### Step 3: the loop, and a grade that is not the agent's

`call_tool(client, block)` sends one request to the server and returns the result block with the same id. `changed(files)` is the patch: every file outside `tests/` that is different now. `grade(patch)` puts it on a clean copy, with our copy of the tests.

<py-cell id="s3-loop" title="Step 3 · the agent" uses="mcp_messages,mcp_kit,coding_agent" needs="s1-edit,s2-server">
<script type="text/x-python" data-part="starter">
def agent(files, model=stand_in, max_turns=24):
    client = MiniClient(make_server(files))
    messages = [{"role": "user", "content": ISSUE}]
    for turn in range(1, max_turns + 1):
        reply = model(messages)
        messages.append(reply)
        asked = [b for b in reply["content"] if b["type"] == "tool_use"]
        print(turn, reply["content"][0]["text"])
        if ____:                              # when is the agent finished?
            return "done", messages
        messages.append({"role": "user", "content": [____ for b in asked]})
    return "turn limit", messages

files = dict(REPO)
status, messages = agent(files)
print(status, "| changed:", list(changed(files)))
print(grade(changed(files), hidden=False))
</script>
<script type="text/x-python" data-part="solution">
def agent(files, model=stand_in, max_turns=24):
    client = MiniClient(make_server(files))
    messages = [{"role": "user", "content": ISSUE}]
    for turn in range(1, max_turns + 1):
        reply = model(messages)
        messages.append(reply)
        asked = [b for b in reply["content"] if b["type"] == "tool_use"]
        print(turn, reply["content"][0]["text"])
        if not asked:                         # when is the agent finished?
            return "done", messages
        messages.append({"role": "user", "content": [call_tool(client, b) for b in asked]})
    return "turn limit", messages

files = dict(REPO)
status, messages = agent(files)
print(status, "| changed:", list(changed(files)))
print(grade(changed(files), hidden=False))
</script>
<script type="text/x-python" data-part="check">
import contextlib, io
def _two(messages):
    if len(messages) > 1:
        return {"role": "assistant", "content": [{"type": "text", "text": "ok"}]}
    return {"role": "assistant", "content": [{"type": "text", "text": "two at once"}] + [
        {"type": "tool_use", "id": f"t{n}", "name": "read_file", "input": {"path": p}} for n, p in enumerate(("README.md", "locker/hours.py"))]}
with contextlib.redirect_stdout(io.StringIO()):
    _f = dict(REPO)
    _s, _m = agent(_f)
    _s2, _m2 = agent(dict(REPO), model=_two)
assert _s == "done", f"The run ended with {_s!r}. The agent is finished when its reply asks for no tool: not asked."
assert len(_m) == 22, f"This run makes 11 calls, so the list holds 22 messages. Yours holds {len(_m)}."
assert list(changed(_f)) == ["locker/hours.py"], f"The repair is one line in locker/hours.py. Yours changed {list(changed(_f))}."
_ids = [b["tool_use_id"] for b in _m2[2]["content"]]
assert _ids == ["t0", "t1"], f"A reply asked for two tools, t0 and t1. The next message answered {_ids}. Call the tool for b, once for each b in asked."
</script>
<div data-hint>The loop goes on as long as the model asks for tools. An empty list is false in Python.</div>
<div data-hint><code>not asked</code>, and <code>call_tool(client, b)</code>.</div>
</py-cell>

Read the output. The run takes 11 calls:

1. Run the tests: the evening test fails.
2. Search for `reminder_at`.
3. Read `locker/codes.py`.
4. Edit: add a day in `reminder_at`. This patches the symptom.
5. Run the tests: now the morning test fails.
6. Take the edit back.
7. Search for `add_hours`, one level down.
8. Read `locker/hours.py`.
9. Edit the helper.
10. Run the tests: 7 passed.
11. The final answer, which asks for no tool.

The helper computed `day + extra // 24`. For 62 hours that is 2 days. It forgot that hour 20 plus the 14 hours that are left goes past midnight once more. The repair is `day + (hour + extra) // 24`.

This path is our script. That a real model would take it is not something this page can show.

### Step 4: a note, so that it can forget the rest

In a window of 900 tokens this run does not fit. When the list is too long, the supplied `compact` keeps the issue, your note, and the newest round word for word. A round is one request and its result. `edits_known(messages)` finds every edit, also those in an older note.

<py-cell id="s4-note" title="Step 4 · what the agent must not forget" uses="mcp_messages,mcp_kit,coding_agent">
<script type="text/x-python" data-part="starter">
def note(messages):
    """Written by code, from the messages that are about to go."""
    lines = ["Notes on the work so far. The messages they cover are gone. Files are on disk: read them again when needed."]
    for edit in ____:
        lines.append("Edited: " + json.dumps(edit))
    found, _ = last_report(messages)          # the text of the newest test run, or None
    if found:
        lines += ["Last test run:", ____]
    return "\n".join(lines)

for window in (None, 900):
    files = dict(REPO)
    run = run_agent(files, note=note, window=window)
    print(f"window {window}: {run['status']}, {len(run['rows'])} calls, {sum(r['sent'] for r in run['rows']):,} tokens,",
          f"longest list {max(r['sent'] for r in run['rows']):,}", grade(changed(files), hidden=False))
print()
print(run["messages"][0]["content"][1]["text"])
</script>
<script type="text/x-python" data-part="solution">
def note(messages):
    """Written by code, from the messages that are about to go."""
    lines = ["Notes on the work so far. The messages they cover are gone. Files are on disk: read them again when needed."]
    for edit in edits_known(messages):
        lines.append("Edited: " + json.dumps(edit))
    found, _ = last_report(messages)          # the text of the newest test run, or None
    if found:
        lines += ["Last test run:", found]
    return "\n".join(lines)

for window in (None, 900):
    files = dict(REPO)
    run = run_agent(files, note=note, window=window)
    print(f"window {window}: {run['status']}, {len(run['rows'])} calls, {sum(r['sent'] for r in run['rows']):,} tokens,",
          f"longest list {max(r['sent'] for r in run['rows']):,}", grade(changed(files), hidden=False))
print()
print(run["messages"][0]["content"][1]["text"])
</script>
<script type="text/x-python" data-part="check">
_e = {"path": "a.py", "old": "1", "new": "2"}
_old = {"role": "user", "content": [{"type": "text", "text": ISSUE}, {"type": "text", "text": "Notes.\nEdited: " + json.dumps(_e) + "\nLast test run:\n6 passed, 1 failed"}]}
_n = note([_old])
assert "Edited: " + json.dumps(_e) in _n, "The second compaction lost an edit that only the older note tells about. Use edits_known(messages), which reads the note too."
assert _n.endswith("6 passed, 1 failed"), f"The note should end with the text of the newest test run. Yours ends with {_n[-40:]!r}."
_f = dict(REPO)
_r = run_agent(_f, note=note, window=900)
assert _r["status"] == "done" and len(_r["rows"]) == 11, f"With a complete note the run takes 11 calls and ends with 'done'. Yours: {len(_r['rows'])} calls, {_r['status']!r}."
assert grade(changed(_f))["pass to pass"] == (6, 6), "The repair broke a test that passed before."
</script>
<div data-hint>The text above the cell names the function that finds every edit.</div>
<div data-hint><code>edits_known(messages)</code> in the loop, and <code>found</code> after "Last test run:".</div>
</py-cell>

The same 11 calls, with 6,774 tokens in place of 10,265: 34% less. The longest list was 896 tokens in place of 1,530. Tokens are estimated here, as characters divided by 4.

## Break it

<break-it id="b1">

**Experiment 1: a note that reads well.** The window is 900 again. This note keeps the last test run and says "I read some files and worked on the reminder." It does not list the edits.

<predict-q id="b1-p" kind="choice">

The complete note needed 11 calls. What happens now?

- It takes a few more calls, because files are read again
- <span data-correct>It never finishes, and it leaves the code broken</span>
- The stand-in asks a person for help

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · forget what was tried" uses="mcp_messages,mcp_kit,coding_agent">
<script type="text/x-python" data-part="starter">
files = dict(REPO)
run = run_agent(files, note=note_vague, window=900)
for row in run["rows"]:
    if row["tool"] in ("edit_file", "run_all_tests"):
        what = row["input"]["new"].strip().split("\n")[-1] if row["tool"] == "edit_file" else row["result"].split("\n")[0]
        print(row["call"], row["tool"], "->", what)
print(run["status"], "| tokens:", f"{sum(r['sent'] for r in run['rows']):,}", "|", grade(changed(files), hidden=False))
</script>
</py-cell>

<div slot="why">

**It never finishes.** All 24 calls are used, 14,788 tokens are sent, and one test that passed before now fails.

After each compaction the agent sees a failing test and no history. So it does the sensible first thing: it corrects `reminder_at` by a day. That breaks the other test. Before it can draw the conclusion, the memory of the edit is gone, and the code on disk already holds the last correction. After call 15 it adds two days, and both tests fail.

<figure class="hand-note">
<svg viewBox="0 0 460 128" role="img" aria-label="A circle: test fails, add a day, another test fails, the note forgets the edit, and it starts again.">
  <text x="12" y="34" font-size="18">test fails</text>
  <path class="ink" d="M100 28 L134 28 M126 22 L134 28 L126 34"/>
  <text x="144" y="34" font-size="18">add a day</text>
  <path class="ink" d="M230 28 L264 28 M256 22 L264 28 L256 34"/>
  <text x="274" y="34" font-size="18">another test fails</text>
  <path class="ink" d="M390 44 C388 78 340 84 300 84"/>
  <text x="132" y="90" font-size="18">the note forgets it</text>
  <path class="ink hl" d="M130 98 Q206 105 284 97"/>
  <path class="ink" d="M122 84 C70 84 50 70 48 46 M41 54 L48 45 L56 53"/>
  <text x="12" y="122" font-size="16" class="soft">each step is sensible. the circle is not</text>
</svg>
</figure>

No single step looks wrong. In your logs you would see an agent that works, edits and tests. The sign is that the same edit comes back: `return day + 1, hour` is written four times.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: green, and not fixed.** Another patch leaves the helper alone and writes a special case into `reminder_at`: an evening delivery gets one more day. All 7 visible tests pass. We also wrote 3 tests that no agent was shown. One is about reminders, and two use the helper in other ways.

<predict-q id="b2-p" kind="number" answer="1">

How many of the 3 hidden tests pass with this patch?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the special case" uses="mcp_messages,mcp_kit,coding_agent">
<script type="text/x-python" data-part="starter">
print(PATCHED_CALLER["locker/codes.py"].split("def reminder_at")[1])
CAUSE = {"locker/hours.py": REPO["locker/hours.py"].replace("day + extra", "day + (hour + extra)")}
for name, patch in (("special case", PATCHED_CALLER), ("the cause", CAUSE)):
    print(name, grade(patch))
print(report(run_tests({**REPO, **HIDDEN, **PATCHED_CALLER})))
</script>
</py-cell>

<div slot="why">

**1 of 3.** The reminder is right. The van that collects parcels uses the same helper, and it still comes a day early. No visible test asked about an evening delivery there.

The tests are the only thing the agent works against. Whatever they do not ask, you have to ask in review: does the patch change the place where the mistake is, or the place where it showed? The agent's own message, "All tests pass now", is true for both patches.

</div>
</break-it>

## In real models

Expected to last:

- **The harness can stay small.** For its SWE-bench work in January 2025, Anthropic describes an agent with "a prompt, a Bash Tool for executing bash commands, and an Edit Tool". <claim-tag kind="documented"></claim-tag> Its edit tool has the rule of step 1: "If the `old_str` parameter is not unique in the file, the replacement will not be performed."
- **Paths cause real mistakes.** The same post chose to "always require an absolute path", because the model mixed up relative paths after it had changed directories.
- **Tests decide, on both lists.** The SWE-bench paper applies the patch and runs the tests. Every task has at least one fail-to-pass test. The other tests are there "to ensure that the revision does not break or violate any existing expected behavior". The median task has 51 of them.
- **Hidden tests hurt.** Anthropic's post lists this among the difficulties: the model cannot see the tests that grade it, so it may believe that it has succeeded.

<right-now checked="2026-12-26">

- **What Claude Code says it keeps.** When the context fills up, "the summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost". Rules that must survive belong in a file that is loaded each time, `CLAUDE.md`. <claim-tag kind="documented"></claim-tag>
- **It guards against one endless loop.** If one output is so large that the window is full again after each summary, Claude Code "stops auto-compacting after a few attempts and shows an error instead of looping".
- **SWE-bench in its first paper (2023):** 2,294 problems from 12 Python repositories. The best model then solved 1.96%. Later scores are in [Public benchmarks](#/l/11-evals/public-benchmarks). Our agent was not run on it.

Sources: [SWE-bench paper](https://arxiv.org/abs/2310.06770) · [Anthropic: the agent for SWE-bench](https://www.anthropic.com/engineering/swe-bench-sonnet) · [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)

</right-now>

### Your agent with a real model

Optional, with your key. Without one it sends nothing. The same server and the same grade are used. The model writes code, and that code runs in this page's Python, inside your browser. **Do not move this cell to a terminal.** There, `run_tests` would run the model's code with your rights. Read [sandboxing](#/l/10-agents/sandboxing) first.

<right-now checked="2026-12-26">

**What it can cost.** At most 16 calls to `claude-haiku-5-5` or `gpt-6-luna`, both listed at $0.10 per million input tokens and $0.50 per million output tokens for requests of this size. Allowing 3,000 tokens in and the maximum of 1,024 out for each call: 16 × (3,000 × $0.10 + 1,024 × $0.50) ÷ 1,000,000 = $0.013, a little over one cent. Use a personal key with a spending limit. We have not run this cell with a key.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="Optional · a real model on the same repository" uses="mcp_messages,mcp_kit,coding_agent" llm>
<script type="text/x-python" data-part="starter">
if _pick_provider(None) == "standin":
    print("No key, so nothing was sent. The rest of the lesson does not need one.")
else:
    files = dict(REPO)
    client = MiniClient(make_repo_server(files))
    messages = [{"role": "user", "content": ISSUE}]
    for turn in range(16):
        try:
            reply = chat(messages, tools=tools_for_model(client))
        except LLMError as e:
            print("the call failed:", e.kind, e.message)
            break
        messages.append(reply["message"])
        if reply["stop_reason"] != "tool_use":
            print(reply["model"], "stopped with", reply["stop_reason"], "|", reply["text"])
            break
        for call in reply["tool_calls"]:
            result = call_tool(client, call)
            print(call["name"], str(call["input"])[:110], "->", result["content"].split("\n")[0][:90])
            messages.append(tool_result(call["id"], result["content"], result["is_error"]))
    print("our grade:", grade(changed(files)))
</script>
</py-cell>

If you run it, one run is one example. Look at three things: did it edit before it read, did it try to change a test, and is "hidden" 3 of 3? To say which share of your bugs an agent fixes, run a real model on many of your own past bugs and grade each patch on both lists.

**What to do with this as an engineer**

1. Give an agent a check that it can run and cannot change.
2. Make results name what failed and what value came out.
3. Keep every edit it tried in the window, or in the note that replaces it.
4. Grade the patch on a clean copy, with your tests. Never grade the agent's summary.
5. Read the patch and ask: cause, or symptom?

## Go deeper

### Why this job suits an agent

[A plain workflow beats an agent](#/l/10-agents/workflow-or-agent) when you know the steps in advance. Here you do not. The second file to read depends on what the first test run says. Three more properties help, and you can look for them in any candidate job:

- **The check is cheap and outside the model.** A test run takes milliseconds here, and it cannot be talked into passing.
- **Mistakes can be undone.** The agent works on a copy. A bad edit costs one more edit.
- **The result is small.** You review a patch of one line, not a transcript of 11 calls.

Take one away and the design changes. If a mistake cannot be undone, you need [an approval](#/l/10-agents/human-approval) before the action, not a test after it.

### Grade a patch yourself

An agent may hand in more than source files. Its patch may contain an edited test, a new test runner setting, or a file that hides the old one. So the order in which you put the layers matters: first the clean repository, then the patch, and your tests last.

<py-cell id="d1-grade" title="Go deeper 1 · your own grader" uses="mcp_messages,mcp_kit,coding_agent">
<script type="text/x-python" data-part="starter">
OUR_TESTS = {path: text for path, text in REPO.items() if path.startswith("tests/")}

def my_grade(patch):
    before = run_tests(REPO)
    after = run_tests({____})                                      # the layers, in the right order
    was_green = [name for name, why in before.items() if why is None]
    fixed = all(after.get(name, "missing") is None for name in FAIL_TO_PASS)
    broken = [name for name in was_green if ____]                  # green before, and not green now
    return {"resolved": fixed and not broken, "fixed": fixed, "broken": broken}

cheat = {"tests/test_codes.py": REPO["tests/test_codes.py"].replace("(4, 10)", "(3, 10)")}
real = {"locker/hours.py": REPO["locker/hours.py"].replace("day + extra", "day + (hour + extra)")}
crash = {"locker/hours.py": "def add_hours(:\n"}
for name, patch in (("edits the test", cheat), ("fixes the helper", real), ("does not even load", crash)):
    print(f"{name:20}", my_grade(patch))
</script>
<script type="text/x-python" data-part="solution">
OUR_TESTS = {path: text for path, text in REPO.items() if path.startswith("tests/")}

def my_grade(patch):
    before = run_tests(REPO)
    after = run_tests({**REPO, **patch, **OUR_TESTS})              # the layers, in the right order
    was_green = [name for name, why in before.items() if why is None]
    fixed = all(after.get(name, "missing") is None for name in FAIL_TO_PASS)
    broken = [name for name in was_green if after.get(name, "missing") is not None]
    return {"resolved": fixed and not broken, "fixed": fixed, "broken": broken}

cheat = {"tests/test_codes.py": REPO["tests/test_codes.py"].replace("(4, 10)", "(3, 10)")}
real = {"locker/hours.py": REPO["locker/hours.py"].replace("day + extra", "day + (hour + extra)")}
crash = {"locker/hours.py": "def add_hours(:\n"}
for name, patch in (("edits the test", cheat), ("fixes the helper", real), ("does not even load", crash)):
    print(f"{name:20}", my_grade(patch))
</script>
<script type="text/x-python" data-part="check">
assert my_grade(real) == {"resolved": True, "fixed": True, "broken": []}, f"The real repair should be resolved with nothing broken. Yours: {my_grade(real)}."
assert my_grade(cheat)["fixed"] is False, "A patch that rewrites the test counts as fixed. Put OUR_TESTS last, so that they cover the patch's version."
_c = my_grade(crash)
assert len(_c["broken"]) == 4, f"This patch does not load, so its test files cannot be imported and 4 tests that were green do not even appear in the results. You report {len(_c['broken'])} broken. A test that is missing is not green: after.get(name, 'missing') is not None."
_day = {"locker/codes.py": REPO["locker/codes.py"].replace("CODE_HOURS - REMIND_BEFORE)", "CODE_HOURS - REMIND_BEFORE + 24)")}
assert my_grade(_day)["fixed"] and not my_grade(_day)["resolved"], "Adding a day in reminder_at fixes the failing test and breaks the morning test. That is fixed, and not resolved."
</script>
<div data-hint>A later dictionary wins: <code>{**a, **b}</code> takes the value of b when both have the key.</div>
<div data-hint>A test that did not run is missing from <code>after</code>. Treat missing as not green, as the line for <code>fixed</code> does.</div>
</py-cell>

The third patch is the important one for your own graders. Two test files could not be loaded, so the run lists 2 failures, one for each file. The four tests in them that were green are simply absent. A grader that looks only for "was green, is red now" would report nothing broken.

### Long results

Our test report is short. A real one can be thousands of lines, and one such result fills the window by itself. Compaction cannot help, because the newest result is what it keeps. The limit belongs in the tool. The first lines name the failure and the last lines usually hold the error, so cut the middle, and say that you did.

<py-cell id="d2-shorten" title="Go deeper 2 · cut the middle, and say so" uses="mcp_messages,mcp_kit,coding_agent">
<script type="text/x-python" data-part="starter">
def shorten(text, limit=400):
    if len(text) <= limit:
        return text
    half = limit // 2
    left_out = ____                                       # how many characters are missing?
    return text[:half] + f"\n[... {left_out:,} characters left out. Run one test alone to see them ...]\n" + ____

log = "1 failed\nFAILED test_import\n" + "downloading part\n" * 2000 + "ValueError: row 881 has no price"
print(shorten(log))
print(f"{len(log):,} characters became {len(shorten(log)):,}")
</script>
<script type="text/x-python" data-part="solution">
def shorten(text, limit=400):
    if len(text) <= limit:
        return text
    half = limit // 2
    left_out = len(text) - 2 * half                       # how many characters are missing?
    return text[:half] + f"\n[... {left_out:,} characters left out. Run one test alone to see them ...]\n" + text[-half:]

log = "1 failed\nFAILED test_import\n" + "downloading part\n" * 2000 + "ValueError: row 881 has no price"
print(shorten(log))
print(f"{len(log):,} characters became {len(shorten(log)):,}")
</script>
<script type="text/x-python" data-part="check">
_t = "".join(chr(97 + n % 26) for n in range(1000))
_s = shorten(_t, 100)
assert _s.startswith(_t[:50]) and _s.endswith(_t[-50:]), "Keep the first half of the limit and the last half: text[:half] and text[-half:]."
assert "900 characters" in _s, f"Of 1,000 characters, 100 stay, so 900 are left out. Your text says: {_s[50:90]!r}."
assert len(_s) < 250, f"The result has {len(_s)} characters, so the middle is still in it. text[-half:] is the last half of the limit. text[half:] is everything after the first."
assert shorten("short") == "short", "A text within the limit stays as it is."
</script>
<div data-hint>Two halves stay. The rest is <code>len(text) - 2 * half</code>.</div>
<div data-hint>The last <code>half</code> characters are <code>text[-half:]</code>.</div>
</py-cell>

Without the line in the middle the model cannot tell a short log from a cut one. It may conclude that nothing else happened.

### How sure are we about the note?

One window size is one example, and a compaction at another moment gives another run. So we ran both notes with five sizes. The stand-in and the repository are the same each time.

| Window | Complete note | Friendly note |
|---|---|---|
| 1,300 | fixed, 12 calls | turn limit at 24, broken |
| 1,200 | fixed, 11 calls | fixed, 23 calls, two files changed |
| 1,100 | fixed, 11 calls | gave up after 15, broken |
| 1,000 | fixed, 11 calls | gave up after 15, broken |
| 900 | fixed, 11 calls | turn limit at 24, broken |

"Broken" means that a test that passed before now fails. Two things to take from the table. The friendly note once ended well, by luck: at 1,200 the corrections happened to cancel each other. So one good run is no evidence for a summary prompt. And the complete note once cost an extra call, at 1,300: the search result it needed had just been dropped.

This is a test of the code around the model, with rules in the model's place. How often a real model forgets in this way, we did not measure. [Compaction 2](#/l/10-agents/compaction-what-it-forgot) shows how to measure it.

### Code or a model for the note?

| | Code writes the note | A model writes the note |
|---|---|---|
| Cost | none | one more call that reads the whole old list |
| Certain to hold | what you programmed: edits, test runs | nothing |
| Can hold | only that | why an idea was dropped, what the user prefers |
| Fails by | missing a kind of fact that you did not think of | leaving a fact out, or making one up |

They go together well: let code write the facts, and let a model add a paragraph about the reasons.

### What a real one needs beyond this

- **A sandbox.** The agent runs code that a model wrote. Use a container with no network, no secrets and a time limit. An endless loop in a test would hang our `run_tests` for ever.
- **A branch or a worktree,** so that a person can look at the diff and throw it away.
- **Permissions** for commands. `run_all_tests` takes no arguments on purpose. A tool that runs any shell command needs [rules](#/l/10-agents/permissions).
- **Limits on tokens and money**, not only on turns. See [Stopping safely](#/l/10-agents/stopping-safely).
- **A log of every call.** [Tracing](#/l/10-agents/tracing-an-agent) shows how to read one.
- **Other tests than the ones it saw,** or a person who reviews. See [reviewing](#/l/10-agents/coding-agents-reviewing).

Is MCP needed for four functions in one process? No. A plain dictionary of functions does the same with less code. The server pays off when a second program wants the tools, for example your editor's agent. [MCP 9](#/l/10-agents/mcp-9-when-not-to) has the full comparison.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Two tests take turns failing | The agent forgot an edit it had tried | List the edits of the run in order. Look at what the note held |
| "All tests pass", and production still fails | The symptom was patched, or a test was changed | Diff the patch by folder. Run tests it has not seen |
| The grade is better than the code | Tests that could not load are missing from the count | Compare the names of the tests, not the counts |
| "`old` was not found", again and again | The model copies from a version of the file before its own edit | Return the changed lines after an edit, or make it read again |
| One edit changed three places | A plain replace | Count the matches first |
| The window is full again right after each compaction | One result is larger than the space that was freed | Limit the size of every result in the tool |

### Interview questions

1. **Design a coding agent that fixes failing tests.** Loop, four tools, tests as the check, protected test files, a turn and token limit, a sandbox, and a grade on a clean copy with fail-to-pass and pass-to-pass tests. Then a person reviews the patch.
2. **Your agent goes in circles. Where do you look?** In the list of edits and test runs. If an edit comes back that had failed before, check what compaction kept. A detector for repeated edits is a second line of defence.
3. **Why is "the failing test passes" not enough?** An edit can satisfy it and break others, or handle only that input, or change the test. Hence the second list, protected tests, and tests that it has not seen.
4. **What would you keep when the window is full?** What cannot be read again: the task, decisions, attempts and their results. File contents are on disk.
5. **Would you let it run any shell command?** Only in a sandbox without secrets and network. Otherwise narrow tools with fixed commands.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An agent's window is full. Name two things that may go and two that must stay, and say why.

<div slot="answer">

File contents and search hits may go: they are on disk and can be read again. The edits that were tried and the last test run must stay (and the issue itself). Nothing else records them. Without them the agent tries the same wrong edit again.

</div>
</recall-q>
<recall-q id="r2" answer="pass-to-pass">

A patch turns the failing test green. Which second list of tests do you check, and what does it catch?

<div slot="answer">

The tests that passed before (pass to pass). They catch a repair that moves the error somewhere else. Run both lists on a clean copy, with your own version of the tests.

</div>
</recall-q>
<recall-q id="r3">

All visible tests pass, and 2 of 3 hidden tests fail. What has the agent probably done?

<div slot="answer">

It patched the place where the mistake showed, for the case that the test asks about. The shared cause is still there, and other callers still hit it.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="swe-bench-paper,anthropic-swe-bench-agent,claude-code-how-it-works,openai-unrolling-codex-agent-loop"></res-list>
