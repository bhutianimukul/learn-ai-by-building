---
id: 13-inside-claude-codex/tools-of-a-coding-agent
title: The tools of a coding agent
build: Both ways to edit a file, side by side. An exact replacement as in Claude Code, a patch reader as in Codex, and the cases in which one refuses while the other changes the wrong line.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics", "json-schema"]
widget: tools-of-a-coding-agent
sources:
  - Anthropic, Claude Code docs, Tools reference | https://code.claude.com/docs/en/tools-reference | opened 2026-12-26
  - Anthropic, Claude Code docs, Code Mode | https://code.claude.com/docs/en/code-mode | opened 2026-12-26
  - Anthropic, Text editor tool | https://platform.claude.com/docs/en/agents-and-tools/tool-use/text-editor-tool | opened 2026-12-26
  - OpenAI, openai/codex, core/src/tools/spec_plan.rs at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/tools/spec_plan.rs | 2026-12-25
  - OpenAI, openai/codex, apply-patch/src at commit f8cc658 | https://github.com/openai/codex/tree/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/apply-patch/src | 2026-12-25
  - OpenAI, Apply patch | https://developers.openai.com/api/docs/guides/tools-apply-patch | opened 2026-12-26
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
---

A coding agent can do nothing but ask for tools. So its list of tools says a lot about it: what it can do at all, what a rule can forbid, and in which way an edit goes wrong. Here you put the lists of Claude Code and Codex next to each other, and you build the most interesting tool of each: the one that changes a file.

You know how a [[tool call|tool-call]] works from [Tool calling](#/l/8-building/tool-calling), and how to write good definitions from [Tool design](#/l/10-agents/tool-design-names-and-descriptions). Now you look at two lists that many people use every day.

### What runs on this page

- **No agent and no model.** We ran neither Claude Code nor Codex. You play the model: you write the edit.
- **The exact replacement is ours.** It follows the rules in Claude Code's docs. Its error texts are those of Anthropic's [text editor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/text-editor-tool) for the API.
- **The patch reader is a port.** We rewrote OpenAI's public Rust code in short Python, from commit `f8cc658` of 25 December 2026. It reproduces the example patch in Codex's prompt. We did not compare it with the Rust program.
- **The edited files are real**, small and ours. The edited functions really run.
- <claim-tag kind="documented"></claim-tag> means the vendor says it or its public source shows it. <claim-tag kind="inferred"></claim-tag> is our conclusion. <claim-tag kind="not-public"></claim-tag> means we looked and found nothing.

## Predict

A file has the line `fee = 2` in two functions: `guest_price` and `gift_price`. The gift fee must become 3. The model asks for this edit in both agents: replace `fee = 2` by `fee = 3`. It says nothing about the function.

<predict-q id="p-twice" kind="choice">

What happens?

- Both agents refuse
- Both agents change both lines
- <span data-correct>Claude Code refuses. Codex changes the first one</span>
- Claude Code changes the first one. Codex refuses

<div slot="reveal">

**Claude Code refuses, Codex changes the guest fee.** The wrong line, with no error. Claude Code's docs demand that the old text "must appear exactly once". Codex's source takes the first place that fits. You will build both, and see how a patch can say which place it means.

</div>
</predict-q>

## Play

You are the model. The boxes hold your edit. The same edit goes to both tools.

1. Start with **twice in the file**. Then add the function's first line to the patch, with **twice, with a place**.
2. Choose **wrong indentation**. Who refuses, and what does the other one do?
3. Write an edit of your own that both accept.

<two-edits id="edits"></two-edits>

The player shows how each tool searches for your lines.

<flow-player flow="four-looks" input-from="#edits" title="Where is this text?"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Two columns. Left: many small doors, named Read, Edit, Write, Bash. Right: one large door, the shell, and one small door, apply_patch.">
  <text x="14" y="30" font-size="19">Claude Code</text>
  <path class="ink" d="M14 44 L70 44 L70 88 L14 88 Z M80 44 L136 44 L136 88 L80 88 Z M14 98 L70 98 L70 142 L14 142 Z M80 98 L136 98 L136 142 L80 142 Z"/>
  <text x="22" y="72" font-size="16">Read</text>
  <text x="90" y="72" font-size="16">Edit</text>
  <text x="20" y="126" font-size="16">Write</text>
  <text x="88" y="126" font-size="16">Bash</text>
  <text x="180" y="30" font-size="19">Codex</text>
  <path class="ink hl" d="M172 44 L284 44 L284 142 L172 142 Z"/>
  <text x="204" y="98" font-size="19">shell</text>
  <path class="ink" d="M172 154 L284 154 L284 186 L172 186 Z"/>
  <text x="182" y="176" font-size="16">apply_patch</text>
  <text x="14" y="216" font-size="16" class="soft">many small doors, or one</text>
  <text x="14" y="238" font-size="16" class="soft">big one and a special one</text>
</svg>
</figure>

A coding agent needs few abilities: look, change, run. There are two ways to give them.

- **A tool for each job.** Claude Code has `Read`, `Edit` and `Write` beside its shell. Your code sees *what* the model wants: a file name in a field. It can check it, cut long results, and refuse a single file.
- **The shell for nearly everything.** Codex has no tool that reads a file. The model runs `cat` or `rg`, a fast search program. That is one definition instead of many, and the model knows these programs well. But your code sees a line of text that can do anything. That is why a [sandbox](#/l/10-agents/sandboxing) matters so much there.

Both keep a special tool for changes, because an edit from a model is the risky part. A model does not move a cursor. It writes text, from memory of what it read. So the tool must answer a question: **which place does it mean?**

| | Claude Code: `Edit` | Codex: `apply_patch` |
|---|---|---|
| The model writes | the old text and the new text | a patch: lines with `-`, `+` or a space |
| The place is | the only place where the old text occurs | the first place that fits, after an optional heading |
| Spaces must fit | exactly | exactly, or else more and more loosely |
| One call can change | one file | many files |
| The input is | JSON with fields | plain text in a fixed [[grammar|output-grammar]] |

<predict-q id="p-which" kind="choice">

A tool that is strict about the old text refuses more often. What is good about that?

- It saves tokens
- <span data-correct>A refusal is visible, a wrong place is not</span>
- The model never makes a mistake then

<div slot="reveal">

**A refusal comes back as a tool result, and the model tries again.** That costs one more request. An edit in the wrong place comes back as a success. Then only a test or a reader of the [[diff]] can find it.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A file with two equal lines. The exact replacement sees two and stops. The patch goes from the top and takes the first.">
  <path class="ink" d="M170 14 L290 14 L290 156 L170 156 Z"/>
  <text x="186" y="58" font-size="17">fee = 2</text>
  <text x="186" y="128" font-size="17">fee = 2</text>
  <text x="12" y="70" font-size="18">Edit: two?</text>
  <text x="12" y="94" font-size="18">I stop.</text>
  <path class="ink no" d="M112 66 L164 54 M112 74 L164 120"/>
  <text x="326" y="48" font-size="18">patch: from</text>
  <text x="326" y="72" font-size="18">the top. This.</text>
  <path class="ink hl" d="M320 54 L262 54 M272 46 L260 54 L272 62"/>
</svg>
</figure>

## Code along

Four steps. Gaps are marked `____`. Supplied: `TOOLS`, both tool lists sorted by job, and `SHOP`, the text of this file, `shop.py`:

```python
def order_price(total, member):
    shipping = 5
    if member:
        shipping = 0
        total = total - 10
    return total + shipping


def guest_price(total):
    fee = 2
    return total + fee


def gift_price(total):
    fee = 2
    return total + fee + 5
```

### Step 1: which jobs go through the shell

`TOOLS` names the tool for a job, where there is one. Everything else is done in the shell.

<py-cell id="s1-way" title="Step 1 · two lists, side by side" uses="two_edits">
<script type="text/x-python" data-part="starter">
def way(agent, job):
    """The tool for this job, or 'the shell' if the agent has none."""
    return TOOLS[agent].get(job, ____)

print(f"{'':22}{'Claude Code':18}Codex")
for job in JOBS:
    print(f"{job:22}{way('Claude Code', job):18}{way('Codex', job)}")

# the jobs that one agent does in the shell and the other does not
differ = [job for job in JOBS if (way("Claude Code", job) == "the shell") != ____]
print("they differ at:", differ)
</script>
<script type="text/x-python" data-part="solution">
def way(agent, job):
    """The tool for this job, or 'the shell' if the agent has none."""
    return TOOLS[agent].get(job, "the shell")

print(f"{'':22}{'Claude Code':18}Codex")
for job in JOBS:
    print(f"{job:22}{way('Claude Code', job):18}{way('Codex', job)}")

# the jobs that one agent does in the shell and the other does not
differ = [job for job in JOBS if (way("Claude Code", job) == "the shell") != (way("Codex", job) == "the shell")]
print("they differ at:", differ)
</script>
<script type="text/x-python" data-part="check">
assert way("Codex", "read a file") == "the shell", f"Codex has no tool for reading a file. way() should then return 'the shell'. It returned {way('Codex', 'read a file')!r}."
assert way("Claude Code", "read a file") == "Read", "Claude Code has a tool for this: Read. Look it up in TOOLS[agent]."
assert "search in files" not in differ, "Both agents search in the shell, so this job is no difference. Ask the same question about Codex: way('Codex', job) == 'the shell'."
assert differ == ["read a file", "delete a file"], f"Two jobs should differ: reading and deleting a file. You have {differ}."
</script>
<div data-hint>The second value of <code>.get()</code> is what you get when the job is missing: <code>"the shell"</code>.</div>
<div data-hint>Ask the same yes-or-no question about the other agent: <code>(way("Codex", job) == "the shell")</code>.</div>
</py-cell>

Fewer differences than you may expect. Searching goes through the shell in both: on macOS and Linux, Claude Code no longer offers `Glob` and `Grep` by default. The real difference is reading. <claim-tag kind="documented"></claim-tag>

### Step 2: replace, exactly once

The first editor. Three outcomes: the text is missing, it is there once, or it is there several times.

<py-cell id="s2-once" title="Step 2 · Claude Code's rule" uses="two_edits">
<script type="text/x-python" data-part="starter">
def edit(text, old, new, replace_all=False):
    count = text.count(old)
    if count == 0:
        raise EditError("Error: No match found for replacement. Please check your text and try again.")
    if ____:
        raise EditError(f"Error: Found {count} matches for replacement text. Please provide more context to make a unique match.")
    return text.replace(old, new)

old, new = "    fee = 2", "    fee = 3"
print(attempt(edit, SHOP, old, new)[1])                      # attempt gives (new text, error)

# the same edit, with enough text around it to be the only one
old, new = ____, "def gift_price(total):\n    fee = 3"
after, error = attempt(edit, SHOP, old, new)
print(error or changed(SHOP, after))
</script>
<script type="text/x-python" data-part="solution">
def edit(text, old, new, replace_all=False):
    count = text.count(old)
    if count == 0:
        raise EditError("Error: No match found for replacement. Please check your text and try again.")
    if count > 1 and not replace_all:
        raise EditError(f"Error: Found {count} matches for replacement text. Please provide more context to make a unique match.")
    return text.replace(old, new)

old, new = "    fee = 2", "    fee = 3"
print(attempt(edit, SHOP, old, new)[1])                      # attempt gives (new text, error)

# the same edit, with enough text around it to be the only one
old, new = "def gift_price(total):\n    fee = 2", "def gift_price(total):\n    fee = 3"
after, error = attempt(edit, SHOP, old, new)
print(error or changed(SHOP, after))
</script>
<script type="text/x-python" data-part="check">
_two, _e = attempt(edit, SHOP, "    fee = 2", "    fee = 3")
assert _two is None and "Found 2" in _e, "Two places fit, so the edit must be refused. Raise when count is above 1."
_all, _e = attempt(edit, SHOP, "    fee = 2", "    fee = 3", replace_all=True)
assert _e is None, "With replace_all=True both places may change. Refuse only when count > 1 and not replace_all."
assert after is not None, f"Your second edit was refused: {error} Copy the two lines exactly: def gift_price(total): and then the fee line with its four spaces."
assert call(after, "gift_price(100)") == 108 and call(after, "guest_price(100)") == 102, f"The gift should cost 108 and the guest price should stay 102. You have {call(after, 'gift_price(100)')} and {call(after, 'guest_price(100)')}."
</script>
<div data-hint>Refuse when there is more than one place and nobody asked for all of them: <code>count &gt; 1 and not replace_all</code>.</div>
<div data-hint>The old text spans two lines: <code>"def gift_price(total):\n    fee = 2"</code>.</div>
</py-cell>

The error text is part of the design. It says what to do next: "provide more context". The model reads it and sends a longer piece.

### Step 3: four looks

Codex's way. It searches for whole lines from the top. If nothing fits exactly, it looks again with less care: first it ignores spaces at the end of a line, then on both sides, then it treats curly quotes and long dashes as plain ones. <claim-tag kind="documented"></claim-tag>

<py-cell id="s3-looks" title="Step 3 · Codex's search" uses="two_edits">
<script type="text/x-python" data-part="starter">
def plain(line):
    return line.strip().translate(PLAIN)                     # curly quotes and long dashes become plain ones

def find(lines, wanted, start=0):
    """(place, look) of the first fit at or after `start`. The strictest look goes first."""
    for look, clean in enumerate([str, str.rstrip, ____, plain], 1):
        target = [clean(line) for line in wanted]
        for place in range(start, len(lines) - len(wanted) + 1):
            if [clean(line) for line in ____] == target:
                return place, look
    return None

lines = SHOP.splitlines()
print("exact:         ", find(lines, ["    fee = 2"]))
print("from index 13: ", find(lines, ["    fee = 2"], start=13))
print("no indentation:", find(lines, ["fee = 2"]))
print("curly quotes:  ", find(["say(\u201chello\u201d)"], ['say("hello")']))
print("not there:     ", find(lines, ["    fee = 9"]))
</script>
<script type="text/x-python" data-part="solution">
def plain(line):
    return line.strip().translate(PLAIN)                     # curly quotes and long dashes become plain ones

def find(lines, wanted, start=0):
    """(place, look) of the first fit at or after `start`. The strictest look goes first."""
    for look, clean in enumerate([str, str.rstrip, str.strip, plain], 1):
        target = [clean(line) for line in wanted]
        for place in range(start, len(lines) - len(wanted) + 1):
            if [clean(line) for line in lines[place:place + len(wanted)]] == target:
                return place, look
    return None

lines = SHOP.splitlines()
print("exact:         ", find(lines, ["    fee = 2"]))
print("from index 13: ", find(lines, ["    fee = 2"], start=13))
print("no indentation:", find(lines, ["fee = 2"]))
print("curly quotes:  ", find(["say(\u201chello\u201d)"], ['say("hello")']))
print("not there:     ", find(lines, ["    fee = 9"]))
</script>
<script type="text/x-python" data-part="check">
_l = SHOP.splitlines()
assert find(_l, ["    fee = 2"]) == (9, 1), f"The first exact fit is at index 9, with look 1. You found {find(_l, ['    fee = 2'])}. Compare as many lines as are wanted: lines[place:place + len(wanted)]."
assert find(_l, ["fee = 2"]) == (9, 3), f"Without indentation only the third look fits: str.strip removes spaces on both sides. You found {find(_l, ['fee = 2'])}."
assert find(["  a  "], ["a"]) == (0, 3), "The third look must ignore spaces on both sides of a line: str.strip."
assert find(["  a", "b", "a"], ["a"]) == (2, 1), "An exact fit further down wins over a loose one further up. Finish one look over the whole file before the next look begins."
assert find(_l, ["    fee = 2", "    return total + fee + 5"]) == (14, 1), "Two wanted lines must fit one after the other."
</script>
<div data-hint>One look removes spaces at the end, <code>str.rstrip</code>. The next one removes them on both sides: <code>str.strip</code>.</div>
<div data-hint>The piece to compare: <code>lines[place:place + len(wanted)]</code>.</div>
</py-cell>

Index 9 is line 10. Look at the third result: the model forgot the indentation, and the line was still found. That is kind. It has a price, and you will meet it in Break it.

### Step 4: say it as a patch

Now write one. A patch begins and ends with a marker line. For each file, a line says what happens to it. Then the changes: `@@` starts one, and a text behind `@@` names a line to find first. `-` removes, `+` adds, a space keeps. The tool searches for the `-` lines and the kept lines together, as one block, and after a heading it begins on the next line. A change with no `+` line only removes.

<py-cell id="s4-patch" title="Step 4 · the gift fee, as a patch" uses="two_edits">
<script type="text/x-python" data-part="starter">
patch = """*** Begin Patch
*** Update File: shop.py
@@ ____
-    fee = 2
____
*** End Patch"""

files, error = attempt(apply_patch, FILES, patch)            # FILES holds shop.py and README.md
print(error or changed(SHOP, files["shop.py"]))
if files:
    print("gift", call(files["shop.py"], "gift_price(100)"), "| guest", call(files["shop.py"], "guest_price(100)"))
</script>
<script type="text/x-python" data-part="solution">
patch = """*** Begin Patch
*** Update File: shop.py
@@ def gift_price(total):
-    fee = 2
+    fee = 3
*** End Patch"""

files, error = attempt(apply_patch, FILES, patch)            # FILES holds shop.py and README.md
print(error or changed(SHOP, files["shop.py"]))
if files:
    print("gift", call(files["shop.py"], "gift_price(100)"), "| guest", call(files["shop.py"], "guest_price(100)"))
</script>
<script type="text/x-python" data-part="check">
assert error is None, f"The patch was refused: {error} The line behind @@ must be a line of the file, and every other line starts with +, - or a space."
_s = files["shop.py"]
assert "Error" not in str(call(_s, "gift_price(100)")), f"The patch went through, but the file no longer runs: {call(_s, 'gift_price(100)')}. The new line is written as you wrote it. Give it its four spaces."
assert call(_s, "guest_price(100)") == 102, "The guest fee changed. Without a heading the search takes the first fee. Write the first line of gift_price behind @@."
assert call(_s, "gift_price(100)") == 108, f"gift_price(100) should be 108 and is {call(_s, 'gift_price(100)')}. Add the new line with a plus: +    fee = 3."
assert len(_s.splitlines()) == len(SHOP.splitlines()), "One line goes and one line comes, so the length stays the same."
</script>
<div data-hint>The heading is the function's first line: <code>def gift_price(total):</code>.</div>
<div data-hint>The new line needs a plus and its four spaces: <code>+    fee = 3</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="A patch with its parts named: the file, the heading that says where to start, a removed line, an added line.">
  <text x="20" y="34" font-size="17">*** Update File: shop.py</text>
  <text x="20" y="68" font-size="17">@@ def gift_price(total):</text>
  <path class="ink hl" d="M18 76 Q110 82 236 75"/>
  <text x="20" y="104" font-size="17">-    fee = 2</text>
  <text x="20" y="138" font-size="17">+    fee = 3</text>
  <text x="290" y="34" font-size="16" class="soft">which file</text>
  <text x="290" y="68" font-size="16" class="soft">start looking here</text>
  <text x="290" y="104" font-size="16" class="soft">this goes</text>
  <text x="290" y="138" font-size="16" class="soft">this comes</text>
  <text x="20" y="168" font-size="16" class="soft">no line numbers: a model counts badly, and files move</text>
</svg>
</figure>

There are no line numbers anywhere, in both formats. They would be wrong as soon as an earlier edit adds a line.

## Break it

<break-it id="b1">

**Experiment 1: four spaces are missing.** Members get 10 off. It must become 20. The two lines stand inside an `if`, with eight spaces. The model writes them with four.

A non-member with an order of 100 pays 105: no discount, and 5 for shipping.

<predict-q id="b1-p" kind="number" answer="85">

The patch goes through. What does the non-member pay now?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · kind to the search, not to the code" uses="two_edits">
<script type="text/x-python" data-part="starter">
old = "    shipping = 0\n    total = total - 10"                 # the file has eight spaces here
new = "    shipping = 0\n    total = total - 20"

print("Edit: ", attempt(replace_once, SHOP, old, new)[1])
patch = patch_for("shop.py", old, new)                       # the same edit as a patch
files, error = attempt(apply_patch, FILES, patch)
print("patch:", error or "accepted")
print("\n".join(files["shop.py"].splitlines()[:6]))
for member in (False, True):
    print("member" if member else "guest ", call(SHOP, f"order_price(100, {member})"), "->", call(files["shop.py"], f"order_price(100, {member})"))
</script>
</py-cell>

<div slot="why">

**85.** The third look ignored the missing spaces and found the lines. The new line was then written as the patch had it, with four spaces. It slipped out of the `if`. Now everybody gets 20 off.

Python still accepts the file. The member's price is right, 80. A test with a member passes. In a language with braces the same slip would only look ugly.

The strict tool refused. This does not show which agent makes more mistakes: that depends on how often a model writes wrong spaces, and we did not measure it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: two files, one mistake.** A change touches `README.md` and `shop.py`. The part for `shop.py` has a line that does not exist.

<predict-q id="b2-p" kind="choice">

What is on the disk afterwards?

- Both are unchanged, in both agents
- The README is changed, in both agents
- <span data-correct>With two Edit calls the README is changed. With one patch nothing is</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · half a change" uses="two_edits">
<script type="text/x-python" data-part="starter">
edits = [("README.md", "Members save 10.", "Members save 20."), ("shop.py", "total = total - 15", "total = total - 20")]

disk = dict(FILES)                                           # two calls of Edit, one after the other
for path, old, new in edits:
    text, error = attempt(replace_once, disk[path], old, new)
    disk[path] = text or disk[path]
    print("Edit ", path, "|", error or "done")
print("      README:", disk["README.md"].splitlines()[-1])

patch = """*** Begin Patch
*** Update File: README.md
@@
-Members save 10.
+Members save 20.
*** Update File: shop.py
@@
-        total = total - 15
+        total = total - 20
*** End Patch"""
files, error = attempt(apply_patch, FILES, patch)
print("patch |", error)
print("      README:", (files or FILES)["README.md"].splitlines()[-1])
</script>
</py-cell>

<div slot="why">

Codex works out the new text of every file before it writes the first one. One bad part stops the whole patch. With separate edits, the first is done when the second fails: the README promises 20, the code gives 10. The model sees the error and will normally repair it. If the session ends here, nobody does.

Do not call it a transaction, though. Once all parts fit, Codex writes file by file, and a full disk in the middle still leaves half a change. <claim-tag kind="documented"></claim-tag>

</div>
</break-it>

## In real models

What we expect to last:

- **Look, change, run.** The names change, the three needs do not.
- **An edit names its place by content**, not by line number.
- **Strict tools fail loudly, kind tools fail quietly.**
- **A tool list is a design.** It decides what a rule can see.

<right-now checked="2026-12-26">

**Claude Code** has 58 tool names in its reference, and no session has all of them. Many need a setting, a platform or a plan. <claim-tag kind="documented"></claim-tag>

- `Edit` wants the file read first. Newer models may skip this where reading needs no permission.
- `Bash` starts a new process for each command. The folder is kept inside the project, variables are not. Two minutes is the default limit.
- The to-do tools are off by default on newer models. The docs say why: these models keep track without a list, and the definitions take up context.

**Codex** at commit `f8cc658`. <claim-tag kind="documented"></claim-tag>

- `exec_command` runs a command. If it has not finished after 10 seconds, the model gets a session number, and `write_stdin` can type into it or ask for more output.
- `apply_patch` is a *freeform* tool: its input is plain text and no JSON. The text must follow a grammar that is sent with the tool.
- `update_plan`, its to-do list, is off unless it is configured. OpenAI's post of January 2026 still names it among the tools.

**The largest change is one level up.** For every model in Codex's built-in list except `gpt-5.5`, the source sets a mode called *code mode only*. The model then does not call these tools one by one. It writes a small JavaScript program for a tool named `exec`:

```javascript
const [a, b] = await Promise.all([
  tools.exec_command({ cmd: "cat shop.py" }),
  tools.exec_command({ cmd: "rg -n gift_price ." }),
]);
text(b.output);
```

We wrote this example after the tool's description and did not run it. Only what the program hands over goes back to the model: text with `text()`, pictures and sound with helpers of their own. The other output never enters the window. Claude Code has the same idea under the name Code Mode, as an experiment that is off by default. [Code as an action](#/l/10-agents/code-as-action) builds one.

**What we could not find.** Whether OpenAI's servers send Codex another model list than the one in the source. <claim-tag kind="not-public"></claim-tag> And the exact wording of the definitions that Claude Code sends: its reference describes the tools, it does not print the definitions. <claim-tag kind="not-public"></claim-tag>

Sources: [Claude Code: tools](https://code.claude.com/docs/en/tools-reference) · [Claude Code: Code Mode](https://code.claude.com/docs/en/code-mode) · [Codex: tool plan](https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/tools/spec_plan.rs) · [Codex: apply-patch](https://github.com/openai/codex/tree/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/apply-patch/src) · [OpenAI: the loop](https://openai.com/index/unrolling-the-codex-agent-loop/)

</right-now>

### Look at your own

**We have not run these.** In a Claude Code session, ask `What tools do you have access to?`. The docs recommend it and call the answer a summary. `/mcp` lists the exact names of tools from servers. For Codex, `codex exec --json "…"` prints a line for each command and each file change.

**What to do with this as an engineer**

1. After every agent edit, read the diff. A success message says that text was written, not where.
2. If you build an edit tool, start strict: exact text, one place, an error that says what to do.
3. Write rules against what a tool *can* do. A ban on `Read` for a file says nothing about a shell, unless the product covers both. Try it.

## Go deeper

### The shortest piece that is unique

"Provide more context" is easy to say. How much? The least that makes the text unique: longer pieces cost output tokens and offer more places for a slip. Find it for any line.

<py-cell id="d1-unique" title="Exercise · how much context is enough" uses="two_edits">
<script type="text/x-python" data-part="starter">
def unique_piece(text, number):
    """The fewest whole lines around line `number` that occur once in the text."""
    lines = text.splitlines()
    here = number - 1
    for extra in range(len(lines)):                          # 0 lines more, then 1, then 2 ...
        for above in range(extra + 1):                       # and all ways to split them above and below
            first, last = here - above, ____
            if first < 0 or last >= len(lines):
                continue
            piece = "\n".join(lines[first:last + 1])
            if ____:
                return piece
    return None

for number in (5, 10, 15):
    print(f"line {number:2}:", repr(unique_piece(SHOP, number)))
</script>
<script type="text/x-python" data-part="solution">
def unique_piece(text, number):
    """The fewest whole lines around line `number` that occur once in the text."""
    lines = text.splitlines()
    here = number - 1
    for extra in range(len(lines)):                          # 0 lines more, then 1, then 2 ...
        for above in range(extra + 1):                       # and all ways to split them above and below
            first, last = here - above, here + (extra - above)
            if first < 0 or last >= len(lines):
                continue
            piece = "\n".join(lines[first:last + 1])
            if text.count(piece) == 1:
                return piece
    return None

for number in (5, 10, 15):
    print(f"line {number:2}:", repr(unique_piece(SHOP, number)))
</script>
<script type="text/x-python" data-part="check">
_five, _ten = unique_piece(SHOP, 5), unique_piece(SHOP, 10)
assert _five == "        total = total - 10", f"Line 5 occurs once, so it needs no context. You returned {_five!r}."
assert _ten is not None and SHOP.count(_ten) == 1, f"For line 10 you returned {_ten!r}. That is not found exactly once. Ask the text, not the list of lines: text.count(piece) == 1."
assert _ten == "def guest_price(total):\n    fee = 2", f"For line 10, one more line is enough: the one above. You returned {len(_ten.splitlines())} lines. Of the extra lines, extra - above stand below."
assert unique_piece("x\nx\n", 1) == "x\nx", "Two equal lines: only both together are unique."
</script>
<div data-hint>What is not above is below: <code>here + (extra - above)</code>.</div>
<div data-hint>Ask the same question as the tool: <code>text.count(piece) == 1</code>.</div>
</py-cell>

Look at line 10. "The fee line and the one below it" looks unique if you compare lines. It is not: `return total + fee` is also the start of `return total + fee + 5`. `Edit` compares text, not lines. For the same reason a short old text may fit in the middle of a word.

### A patch reads from top to bottom

One patch can hold several changes to a file. Each search begins where the last change ended. This has two effects: the same lines can be changed twice in a row without a heading, and changes in the wrong order fail.

<py-cell id="d2-order" title="Exercise · the position moves on" uses="two_edits">
<script type="text/x-python" data-part="starter">
def change_all(lines, changes):
    """changes: a list of (old lines, new lines). Returns the new lines, or raises EditError."""
    out, position = [], 0
    for old, new in changes:
        place, _ = look_for(lines, old, ____)                # where may the search begin?
        if place is None:
            raise EditError("Failed to find expected lines: " + " / ".join(old))
        out += lines[position:place] + new                   # what lies between stays as it is
        position = ____
    return out + lines[position:]

fee = (["    fee = 2"], ["    fee = 3"])
top = (["    shipping = 5"], ["    shipping = 6"])
lines = SHOP.splitlines()
for name, changes in (("fee, fee", [fee, fee]), ("shipping, fee", [top, fee]), ("fee, shipping", [fee, top])):
    after, error = attempt(change_all, lines, changes)
    print(f"{name:14}", error or [n for n, (a, b) in enumerate(zip(lines, after), 1) if a != b])
</script>
<script type="text/x-python" data-part="solution">
def change_all(lines, changes):
    """changes: a list of (old lines, new lines). Returns the new lines, or raises EditError."""
    out, position = [], 0
    for old, new in changes:
        place, _ = look_for(lines, old, position)            # where may the search begin?
        if place is None:
            raise EditError("Failed to find expected lines: " + " / ".join(old))
        out += lines[position:place] + new                   # what lies between stays as it is
        position = place + len(old)
    return out + lines[position:]

fee = (["    fee = 2"], ["    fee = 3"])
top = (["    shipping = 5"], ["    shipping = 6"])
lines = SHOP.splitlines()
for name, changes in (("fee, fee", [fee, fee]), ("shipping, fee", [top, fee]), ("fee, shipping", [fee, top])):
    after, error = attempt(change_all, lines, changes)
    print(f"{name:14}", error or [n for n, (a, b) in enumerate(zip(lines, after), 1) if a != b])
</script>
<script type="text/x-python" data-part="check">
_l = SHOP.splitlines()
_a, _e = attempt(change_all, _l, [(["    fee = 2"], ["    fee = 3"])] * 2)
assert _e is None, f"Both fees should change. You got: {_e}"
assert _a.count("    fee = 3") == 2, "The second search found the first fee again. Begin it at `position`, and move `position` behind the lines that were just replaced."
assert len(_a) == len(_l), f"The file had {len(_l)} lines and now has {len(_a)}. After a change, go on behind the old lines: place + len(old)."
_a, _e = attempt(change_all, _l, [(["    fee = 2"], ["    fee = 3"]), (["    shipping = 5"], ["    shipping = 6"])])
assert _a is None, "The second change lies above the first one. A search that only goes down must not find it."
_a, _e = attempt(change_all, ["a", "b", "c"], [(["a", "b"], ["x"]), (["c"], ["y", "z"])])
assert _a == ["x", "y", "z"], f"Two old lines became one, one became two: x, y, z. You have {_a}."
</script>
<div data-hint>Begin at <code>position</code>.</div>
<div data-hint>Go on behind the old lines, not behind the new ones: <code>place + len(old)</code>. All places are counted in the old file.</div>
</py-cell>

### How long is an edit?

The model writes every edit as output, the dear kind of token. Our gift fee, measured in characters:

| Format | Characters |
|---|---|
| Patch with a heading | 106 |
| `Edit` with two lines of old and two of new text, as JSON | 130 |
| The whole file again with `Write`, as JSON | 320 |

This file has 16 lines. With 1,000 lines the first two rows stay the same and the last one grows with the file. Two more points for the patch: kept lines are written once and not twice, and code needs no escaping. In JSON every line break becomes `\n` and every quote `\"`.

### What a tool with a grammar cannot promise

With the grammar, the text always has the *form* of a patch. The parser never sees nonsense. But a grammar knows nothing about your file. Both errors of Break it have perfect form. It is the same border as with [structured output](#/l/8-building/structured-output): form is checked, meaning is yours.

### Trade-offs

| Choice | You win | You pay |
|---|---|---|
| A tool for reading | Limits, line numbers, a rule per file | One more definition in every request |
| Reading in the shell | Any program, several files in one line | You must understand shell lines to judge them |
| Exact old text | No silent wrong place | More refusals, each one a new request |
| Loose old text | Fewer refusals | Rare silent errors. Ours was one of them |
| Many files in one call | All parts are checked first | One slip sends the whole patch back |
| Tools called from code | Long outputs stay outside the window | Harder to approve and to log: one call hides many |

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| "No match found", again and again | Tabs in the file, spaces in the edit. Or line numbers copied from the read result into the old text | Print both with `repr()` |
| The edit hit a neighbour function | A repeated line and no heading | Read the diff. Add a heading |
| Code runs, but logic moved | Indentation taken from the patch | A formatter does not help here. A test on the *other* branch does |
| The edit was right, the file is old again | A formatter or a person wrote in between | Compare the file's content before writing |
| A patch fails though every part looks right | Changes are not in the order of the file | Sort them from top to bottom |
| A rule on `Edit` does not stop a change | `sed -i` in the shell | List all ways to write a file. Close them in the sandbox |

### Harder exercises

1. Add a warning to `find`: when a loose look finds a place, count how many places it would find. Refuse when there is more than one.
2. Repair Experiment 1 in `update`: when look 3 finds the lines, compare the spaces of the first old line in the patch and in the file, and move the added lines by the difference. When is this wrong?
3. Delete a file with a patch, and move one. Then try both in one patch for the same file. What does the port say?
4. Write a rule that reads a shell line and says which files it would read. Test it with `cat shop.py`, `cat s*.py` and `python3 -c "print(open('shop.py').read())"`. When do you give up?

### Interview questions

**You design an edit tool for a model. What does it take, and what does it refuse?**
A path, the old text and the new text. It refuses when the old text is missing or occurs more than once, and the error says how to fix it. It checks that the file is allowed and has not changed in a way that matters. I leave out line numbers, because they move with every edit. For changes across files I would check all parts before I write one.

**Codex accepts an edit with wrong indentation, Claude Code refuses. Which is better?**
It depends on what a refusal costs and on what a wrong place costs. Loose matching saves requests. In Python it can move a line out of its block without an error. I would keep the loose search, and then correct the indentation or show the model the lines as they were written. And I would measure how often each case happens with my model.

**Why would an agent have no tool for reading files?**
The model knows `cat`, `sed` and `rg`, one shell covers all jobs, and the list stays short. The price is control: a rule has to understand shell text, and long output must be cut in general and not per file. So the protection moves from the tool to the sandbox.

**A teammate forbids the `Read` tool for a secrets file. Is it safe?**
Not by that alone. The shell can read it too, and so can a script that the agent writes. I would check what the product's rule covers, and block the file in the sandbox. Best is not to have the secret in that folder.

**What changes when tools are called from code?**
The model writes one program and not five requests. Results that only feed the next step stay out of the window. You lose the natural stop between two calls, so approval and logging have to sit inside the tools and not around the model's reply.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A line occurs twice in a file. What does Claude Code's `Edit` do with it, what does Codex's `apply_patch` do, and how does each format name the right place?

<div slot="answer">

`Edit` refuses: the old text must occur exactly once, so you add lines around it. `apply_patch` takes the first place that fits. A heading behind `@@`, such as the function's first line, moves the start of the search down.

</div>
</recall-q>
<recall-q id="r2" answer="exact, end spaces, both sides, punctuation">

Name the four looks of Codex's search in order. Which one let a line slip out of its `if`?

<div slot="answer">

Exact. Ignoring spaces at the end. Ignoring spaces on both sides. With plain quotes and dashes. The third: it found lines with the wrong indentation, and the new line was written as the patch had it.

</div>
</recall-q>
<recall-q id="r3">

Which job has its own tool in Claude Code and goes through the shell in Codex? What follows for your protection?

<div slot="answer">

Reading a file. In the shell a rule sees only a line of text that can do anything, so the limit belongs in the sandbox and not in a rule about a tool's name.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-tools-reference,codex-seek-sequence,codex-tool-plan,openai-apply-patch,anthropic-text-editor-tool,claude-code-code-mode,openai-unrolling-codex-agent-loop"></res-list>
