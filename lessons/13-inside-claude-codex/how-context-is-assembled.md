---
id: 13-inside-claude-codex/how-context-is-assembled
title: How the context is assembled
build: An assembler that turns a folder into the opening of a coding agent's first request, with the file rules of Codex and of Claude Code, and a list of what was left out and why.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["system-prompt", "messages-list", "context-window", "agent-loop"]
widget: how-context-is-assembled
sources:
  - OpenAI, Unrolling the Codex agent loop | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23
  - OpenAI, openai/codex, core/src/agents_md.rs at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/agents_md.rs | 2026-12-25
  - OpenAI, openai/codex, core/src/session/mod.rs at commit f8cc658 | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/session/mod.rs | 2026-12-25
  - OpenAI, Codex, AGENTS.md | https://learn.chatgpt.com/docs/agent-configuration/agents-md | opened 2026-12-26
  - Anthropic, Claude Code docs, How Claude remembers your project | https://code.claude.com/docs/en/memory | opened 2026-12-26
  - Anthropic, Claude Code docs, How Claude Code uses prompt caching | https://code.claude.com/docs/en/prompt-caching | opened 2026-12-26
  - Anthropic, Claude Code docs, Explore the context window | https://code.claude.com/docs/en/context-window | opened 2026-12-26
---

You wrote a rule into your project's `AGENTS.md`. The agent ignores it. Did it read the rule and not follow it, or did the rule never arrive? These are two different bugs, and from the outside they look the same.

In [One prompt, end to end](#/l/13-inside-claude-codex/one-prompt-end-to-end) you saw that the program around the model, the [[harness]], writes nearly all of the first request. Here you build that part: from a folder on disk to the list the model reads.

### What runs on this page

- **The assembler is ours.** Its rules for Codex are taken from the public source at commit `f8cc658` of 25 December 2026. Its rules for Claude Code come from the docs, opened on 26 December 2026. We did not run either program.
- **The folder and all its texts are ours.** Where the vendor's instructions belong, you see a placeholder.
- **No model runs.** This lesson shows what a model is given, not what it does with it.
- **Labels:** <claim-tag kind="documented"></claim-tag> means the vendor says it or its public source shows it. <claim-tag kind="inferred"></claim-tag> is our conclusion. <claim-tag kind="not-public"></claim-tag> means we looked and found nothing.

## Predict

Your project has a `CLAUDE.md` with the rule "Never commit to main". You start Claude Code in that folder.

<predict-q id="p-role" kind="choice">

Where does the text of `CLAUDE.md` go?

- Into the system prompt
- Into the tool definitions
- <span data-correct>Into a message with the role user</span>
- Nowhere, until Claude decides to read it

<div slot="reveal">

**Into a user message.** Anthropic's docs: "CLAUDE.md content is delivered as a user message after the system prompt, not as part of the system prompt itself. Claude reads it and tries to follow it, but there's no guarantee of strict compliance". <claim-tag kind="documented"></claim-tag>

Codex does the same with `AGENTS.md`. So your rule is text that the model reads. It is not a lock.

</div>
</predict-q>

## Play

A small shop project. Choose the agent and the folder you start in, and switch files on and off. Below you see what is sent, and what is left out, with the reason.

Three things to try:

1. Codex, started in `services/payments`. Two files lie there. Which one is read?
2. Make the root file 33,000 bytes long. What happens to the payments rules?
3. Claude Code, with only `AGENTS.md` files. Then add a `CLAUDE.local.md`.

<context-builder id="builder"></context-builder>

The player goes through the same assembly step by step.

<flow-player flow="context-assembly" input-from="#builder" title="From a folder to a request"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="Four layers from top to bottom: tools, the vendor's instructions, your project's rules, the conversation. The top two are the same for every project. The bottom grows.">
  <path class="ink" d="M20 30 L200 30 L200 70 L20 70 Z"/>
  <text x="32" y="57" font-size="18">tools</text>
  <path class="ink" d="M20 82 L200 82 L200 122 L20 122 Z"/>
  <text x="32" y="109" font-size="18">instructions</text>
  <path class="ink hl" d="M20 134 L200 134 L200 174 L20 174 Z"/>
  <text x="32" y="161" font-size="18">your project</text>
  <path class="ink" d="M20 186 L200 186 L200 250 L20 250"/>
  <text x="32" y="213" font-size="18">conversation</text>
  <path class="ink" d="M110 224 L110 272 M102 262 L110 274 L118 262"/>
  <text x="212" y="78" font-size="16" class="soft">same for</text>
  <text x="212" y="98" font-size="16" class="soft">everyone</text>
  <text x="212" y="160" font-size="16" class="soft">yours</text>
  <text x="128" y="272" font-size="16" class="soft">grows</text>
</svg>
</figure>

A coding agent's request has four layers, from the most stable to the least:

1. **Tools and the vendor's instructions.** The same in every project.
2. **Rules for this machine and this project.** Your home file, then `AGENTS.md` or `CLAUDE.md`.
3. **Facts about now.** The folder, the shell, what is allowed.
4. **The conversation.** It grows with every step.

The two agents draw the lines a little differently, but both keep what changes at the end. The reason is the cache: a start that repeats is cheap.

<catch-up id="messages-list">

In this lesson: the list holds more than a conversation. The harness puts messages of its own at the front, with the roles `developer` and `user`.

</catch-up>

[[AGENTS.md|agents-md]] is a file of instructions for coding agents. It lies in the repository, next to the code. `CLAUDE.md` is Claude Code's own name for the same idea. Larger projects have several: one at the root, and one in a folder with special rules. So the harness has to answer three questions. **Which files? In which order? How much of them?**

<predict-q id="p-order" kind="choice">

The root says "Use `make test`". The payments folder says "Use `make test-payments`". You start in the payments folder. What does the model read?

- Only the payments rule
- Only the root rule
- <span data-correct>Both, the root rule first</span>
- Both, the payments rule first

<div slot="reveal">

**Both, the root rule first.** Nothing is overwritten. The texts are put one after the other, and the closest file comes last. OpenAI's docs: "Files closer to your current directory override earlier guidance because they appear later in the combined prompt." So "override" happens in the model's reading, not in code. If two rules conflict, the model has to sort it out.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 470 170" role="img" aria-label="Three folders as steps going down: the root, services, payments. An arrow walks down the steps. The root file is read first and the payments file last. The last one is closest to the prompt.">
  <path class="ink" d="M20 40 L130 40 L130 80 L240 80 L240 120 L370 120"/>
  <text x="26" y="30" font-size="18">root</text>
  <text x="140" y="70" font-size="18">services</text>
  <text x="250" y="110" font-size="18">payments</text>
  <path class="ink hl" d="M60 52 Q80 96 126 98 Q180 102 226 138 M212 136 L228 140 L222 124"/>
  <text x="26" y="154" font-size="17" class="soft">read first</text>
  <text x="250" y="154" font-size="17" class="soft">read last, so closest to your prompt</text>
</svg>
</figure>

## Code along

Four steps. Gaps are marked `____`. Already loaded: `REPO`, a dictionary from path to text, and `folders`, which gives the way down: `folders("services/payments")` is `["", "services", "services/payments"]`.

### Step 1: which files

Codex walks from the project's root to the folder you start in. In each folder it takes **at most one** file: `AGENTS.override.md` if there is one, otherwise `AGENTS.md`. <claim-tag kind="documented"></claim-tag>

<py-cell id="s1-files" title="Step 1 · which files Codex reads" uses="context_build">
<script type="text/x-python" data-part="starter">
def codex_files(files, cwd):
    found = []
    for folder in ____:                                # from the root down to where you started
        for name in ("AGENTS.override.md", "AGENTS.md"):
            path = join(folder, name)
            if path in files:
                found.append(path)
                ____                                   # one file for each folder is enough
    return found

for cwd in ("", "services/search", "services/payments"):
    print(f"start in {cwd or 'the root':18} {codex_files(REPO, cwd)}")
</script>
<script type="text/x-python" data-part="solution">
def codex_files(files, cwd):
    found = []
    for folder in folders(cwd):                        # from the root down to where you started
        for name in ("AGENTS.override.md", "AGENTS.md"):
            path = join(folder, name)
            if path in files:
                found.append(path)
                break                                  # one file for each folder is enough
    return found

for cwd in ("", "services/search", "services/payments"):
    print(f"start in {cwd or 'the root':18} {codex_files(REPO, cwd)}")
</script>
<script type="text/x-python" data-part="check">
_p = codex_files(REPO, "services/payments")
assert "AGENTS.md" in _p, "The root's file is missing. Walk over every folder on the way down: folders(cwd)."
assert "services/payments/AGENTS.md" not in _p, "You took two files from the payments folder. After the first one that exists, stop looking in this folder: break."
assert _p == ["AGENTS.md", "services/payments/AGENTS.override.md"], f"Expected the root file, then the payments override. You returned {_p}."
assert codex_files(REPO, "") == ["AGENTS.md"], "Started in the root, only the root file counts. Files further down are not read."
</script>
<div data-hint>The helper gives the way down: <code>folders(cwd)</code>.</div>
<div data-hint>To leave the inner loop after the first hit, write <code>break</code>.</div>
</py-cell>

The old payments rules were not read. That is the purpose of an override: it hides its neighbour, and only its neighbour. Note the first line too. Started in the root, the agent does not get the payments rules at all, even if it works on a payments file later.

### Step 2: how much of them

Codex has a budget for all project files together: 32 KiB, which is 32,768 bytes, unless you change `project_doc_max_bytes`. <claim-tag kind="documented"></claim-tag> The files are read in the order of step 1 until it is used up.

<py-cell id="s2-load" title="Step 2 · a budget in bytes" uses="context_build">
<script type="text/x-python" data-part="starter">
def load(files, paths, limit=LIMIT):
    """Read the files in order until the budget is used up. Returns [(path, text)]."""
    loaded, room = [], limit
    for path in paths:
        raw = files[path].encode("utf-8")[:____]       # not more than what is left
        text = raw.decode("utf-8", "replace")
        if text.strip():
            loaded.append((path, text))
            room -= ____                               # bytes, not letters
    return loaded

paths = codex_files(REPO, "services/payments")
for limit in (LIMIT, 100, 57):
    print(f"limit {limit:6,}:", [(path, size(text)) for path, text in load(REPO, paths, limit)])
</script>
<script type="text/x-python" data-part="solution">
def load(files, paths, limit=LIMIT):
    """Read the files in order until the budget is used up. Returns [(path, text)]."""
    loaded, room = [], limit
    for path in paths:
        raw = files[path].encode("utf-8")[:room]       # not more than what is left
        text = raw.decode("utf-8", "replace")
        if text.strip():
            loaded.append((path, text))
            room -= len(raw)                           # bytes, not letters
    return loaded

paths = codex_files(REPO, "services/payments")
for limit in (LIMIT, 100, 57):
    print(f"limit {limit:6,}:", [(path, size(text)) for path, text in load(REPO, paths, limit)])
</script>
<script type="text/x-python" data-part="check">
_f = {"AGENTS.md": "a" * 60, "x/AGENTS.md": "b" * 60}
_r = load(_f, ["AGENTS.md", "x/AGENTS.md"], 100)
assert sum(size(t) for _, t in _r) <= 100, f"The budget is for all files together. You loaded {sum(size(t) for _, t in _r)} bytes with a limit of 100. Cut at room, not at limit, and make room smaller after each file."
assert [size(t) for _, t in _r] == [60, 40], f"With 60 + 60 bytes and a limit of 100, the second file keeps its first 40. You have {[size(t) for _, t in _r]}."
_e = load({"AGENTS.md": "é" * 40, "x/AGENTS.md": "b" * 60}, ["AGENTS.md", "x/AGENTS.md"], 100)
assert [size(t) for _, t in _e] == [80, 20], "Count bytes, not letters: é is one letter and two bytes. Use len(raw)."
assert load(_f, ["AGENTS.md", "x/AGENTS.md"], 60) == [("AGENTS.md", "a" * 60)], "When nothing is left, the next file must not appear at all."
</script>
<div data-hint>What is left is in <code>room</code>. Use it to cut: <code>[:room]</code>.</div>
<div data-hint>The bytes you just used: <code>len(raw)</code>.</div>
</py-cell>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="A box of fixed size, the budget. The root file fills most of it. The payments file is put in last and sticks out at the right. The part that sticks out is crossed.">
  <path class="ink" d="M14 50 L220 50 L220 110 L14 110 Z"/>
  <text x="14" y="36" font-size="18">32,768 bytes</text>
  <path class="ink" d="M22 60 L176 60 L176 100 L22 100 Z"/>
  <text x="70" y="86" font-size="18">root</text>
  <path class="ink hl" d="M182 60 L272 60 L272 100 L182 100 Z"/>
  <path class="ink no" d="M224 64 L268 96 M268 64 L224 96"/>
  <text x="150" y="138" font-size="17">payments</text>
  <text x="14" y="172" font-size="16" class="soft">last in, first cut</text>
</svg>
</figure>

Look at the line with limit 100. The payments override, which Codex reads there, has 71 bytes, and 43 arrive. The cut can fall in the middle of a rule. And the file that loses is the last one: the closest, with the most special rules.

### Step 3: put the list together

Now the request itself. In December's source, the opening has four messages. <claim-tag kind="documented"></claim-tag>

| | Role | Parts |
|---|---|---|
| 1 | developer | the vendor's instructions |
| 2 | developer | permissions, and other settings |
| 3 | user | the project's rules, then the environment |
| 4 | user | your prompt |

The home file and the project files become one text. Between home and project stands a separator line, `--- project-doc ---`.

<py-cell id="s3-input" title="Step 3 · the opening of the request" uses="context_build">
<script type="text/x-python" data-part="starter">
def codex_doc(home, loaded):
    project = "\n\n".join(text for path, text in loaded)
    return SEPARATOR.join(part for part in (____, ____) if part)

def codex_input(base, developer, doc, cwd, prompt):
    """Each message is (role, [parts])."""
    return [
        ("developer", [base]),
        ("developer", developer),
        (____, [wrap(doc, cwd), environment(cwd)]),    # which role do the project's rules get?
        ("user", [prompt]),
    ]

cwd = "services/payments"
doc = codex_doc(HOME, load(REPO, codex_files(REPO, cwd)))
for role, parts in codex_input(BASE, [PERMISSIONS], doc, cwd, PROMPT):
    print(f"===== {role}")
    print("\n".join(parts))
</script>
<script type="text/x-python" data-part="solution">
def codex_doc(home, loaded):
    project = "\n\n".join(text for path, text in loaded)
    return SEPARATOR.join(part for part in (home, project) if part)

def codex_input(base, developer, doc, cwd, prompt):
    """Each message is (role, [parts])."""
    return [
        ("developer", [base]),
        ("developer", developer),
        ("user", [wrap(doc, cwd), environment(cwd)]),  # which role do the project's rules get?
        ("user", [prompt]),
    ]

cwd = "services/payments"
doc = codex_doc(HOME, load(REPO, codex_files(REPO, cwd)))
for role, parts in codex_input(BASE, [PERMISSIONS], doc, cwd, PROMPT):
    print(f"===== {role}")
    print("\n".join(parts))
</script>
<script type="text/x-python" data-part="check">
_d = codex_doc("HOME", [("AGENTS.md", "ROOT"), ("a/AGENTS.md", "NEAR")])
assert _d.find("HOME") < _d.find("ROOT") < _d.find("NEAR") and "HOME" in _d, f"The order is home, root, closest folder. Yours is {_d!r}."
assert _d == "HOME" + SEPARATOR + "ROOT\n\nNEAR", f"The separator stands once, between the home file and the project. You built {_d!r}."
assert codex_doc("", [("AGENTS.md", "ROOT")]) == "ROOT", "Without a home file there is no separator."
_m = codex_input("B", ["P"], "D", "a", "Q")
assert [r for r, _ in _m] == ["developer", "developer", "user", "user"], f"The project's rules travel with the role user, like your prompt. Your roles: {[r for r, _ in _m]}."
</script>
<div data-hint>The two parts are <code>home</code> and <code>project</code>, in this order.</div>
<div data-hint>The rules come from the user's side, not from the vendor: the role is <code>"user"</code>.</div>
</py-cell>

Read the output from top to bottom. This is what the model gets before it does anything. Two rules about tests stand in it, and the word that connects them, "not `make test`", was written by us in the payments file. That is good practice: **a close rule should name the rule it replaces.**

Why `developer` for one part and `user` for the other? The post lists the roles by weight: system, developer, user, assistant. The vendor's instructions and the permissions stand above your project's rules. Your project's rules stand on the same level as your prompt.

### Step 4: the other agent

Claude Code walks through the same folders with other rules. <claim-tag kind="documented"></claim-tag>

- In each folder it takes **both** `CLAUDE.md` and `CLAUDE.local.md`, in this order.
- It reads `AGENTS.md` only if it finds no such file on its way.

<py-cell id="s4-claude" title="Step 4 · which files Claude Code reads" uses="context_build">
<script type="text/x-python" data-part="starter">
def claude_files(files, cwd):
    found = []
    for folder in folders(cwd):
        for name in ____:                              # both names, in the right order
            if join(folder, name) in files:
                found.append(join(folder, name))
    if ____:                                           # when does AGENTS.md get its turn?
        found = [join(f, "AGENTS.md") for f in folders(cwd) if join(f, "AGENTS.md") in files]
    return found

print("CLAUDE files:", claude_files(CLAUDE_REPO, "services/payments"))
print("only AGENTS :", claude_files(REPO, "services/payments"))
</script>
<script type="text/x-python" data-part="solution">
def claude_files(files, cwd):
    found = []
    for folder in folders(cwd):
        for name in ("CLAUDE.md", "CLAUDE.local.md"):  # both names, in the right order
            if join(folder, name) in files:
                found.append(join(folder, name))
    if not found:                                      # when does AGENTS.md get its turn?
        found = [join(f, "AGENTS.md") for f in folders(cwd) if join(f, "AGENTS.md") in files]
    return found

print("CLAUDE files:", claude_files(CLAUDE_REPO, "services/payments"))
print("only AGENTS :", claude_files(REPO, "services/payments"))
</script>
<script type="text/x-python" data-part="check">
_c = claude_files(CLAUDE_REPO, "services/payments")
assert _c[-2:] != ["services/payments/CLAUDE.local.md", "services/payments/CLAUDE.md"], "Your private file comes after the shared one in the same folder: CLAUDE.md, then CLAUDE.local.md."
assert _c == ["CLAUDE.md", "services/payments/CLAUDE.md", "services/payments/CLAUDE.local.md"], f"Expected three files, from the root down. You returned {_c}."
assert claude_files(REPO, "services/payments") == ["AGENTS.md", "services/payments/AGENTS.md"], "Without any CLAUDE file, the AGENTS.md files count. Claude Code does not read AGENTS.override.md."
assert claude_files({"CLAUDE.md": "a", "x/AGENTS.md": "b"}, "x") == ["CLAUDE.md"], "One CLAUDE file on the way is enough to switch AGENTS.md off, also in other folders. Test `not found` after the loop."
assert claude_files({"AGENTS.md": "a", "x/CLAUDE.local.md": "b"}, "x") == ["x/CLAUDE.local.md"], "A CLAUDE.local.md counts too. Do not look for one name: test whether the list is empty, `not found`."
</script>
<div data-hint>The names go into a tuple: <code>("CLAUDE.md", "CLAUDE.local.md")</code>.</div>
<div data-hint>AGENTS.md is the way out when nothing was found: <code>if not found:</code></div>
</py-cell>

Compare the last line with step 1. In the same folder Codex reads the payments *override*, and Claude Code reads the old payments file. Same repository, different rules in front of the model.

## Break it

<break-it id="b1">

**Experiment 1: a root file that grew.** Over a year, everybody added a rule at the root. It now has 33,000 bytes. You start Codex in `services/payments`.

<predict-q id="b1-p" kind="number" answer="0">

How many bytes of the payments rules reach the model?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the root file eats the budget" uses="context_build">
<script type="text/x-python" data-part="starter">
paths = codex_files(REPO, "services/payments")

for length in (57, 32_700, 33_000):
    files = {**REPO, "AGENTS.md": ("- One more rule.\n" * 2000)[:length]}
    loaded = dict(load(files, paths))
    near = loaded.get(paths[-1], "")
    print(f"root {length:6,} bytes -> payments rules: {size(near)} of {size(REPO[paths[-1]])} bytes")
    print("   the last words that arrive:", repr(near[-24:]))
</script>
</py-cell>

<div slot="why">

**0.** The root file fills the budget of 32,768 bytes, even though 232 of its own bytes are lost too. With 32,700 bytes it is worse in a way: 68 of 71 bytes arrive, and the last rule ends in "Never log a card numb".

The order is root first, and the cut is at the end. So the most special rules die first. Codex writes a warning when it cuts or skips a file. <claim-tag kind="documented"></claim-tag> The model does not know that something is missing. The repair is a short root file. Anthropic's docs give a number for `CLAUDE.md`: aim for under 200 lines.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one private file.** A project has only `AGENTS.md` files, and Claude Code reads them. You add a `CLAUDE.local.md` with one line about your own port.

<predict-q id="b2-p" kind="number" answer="0">

How many `AGENTS.md` files does Claude Code read now?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one more file, fewer rules" uses="context_build">
<script type="text/x-python" data-part="starter">
cwd = "services/payments"
before = claude_files(REPO, cwd)
after = claude_files({**REPO, "CLAUDE.local.md": "- My sandbox is on port 8081."}, cwd)
print("before:", before)
print("after: ", after)
</script>
</py-cell>

<div slot="why">

**0.** A single `CLAUDE.local.md` counts as a CLAUDE file, so the team's rules are gone. The docs warn of it: adding one "stops Claude from reading `AGENTS.md` for you". <claim-tag kind="documented"></claim-tag> No error appears, and it happens on one person's machine only.

The docs give two repairs. Write a `CLAUDE.md` that contains the line `@AGENTS.md`, which imports the file. Or set "Project instructions" to read both kinds.

</div>
</break-it>

## In real models

What we expect to last:

- **Rules in files are text for the model.** They arrive as a message, not as a setting.
- **General first, special last.** Later text is closer to the task.
- **There is always a limit**, in the harness or in the model's attention.
- **What changes goes behind what stays.**

<right-now checked="2026-12-26">

Where each piece travels. <claim-tag kind="documented"></claim-tag>

| Piece | Codex, source of 25 December | Claude Code, docs |
|---|---|---|
| Tools | For most listed models the first item of `input`, otherwise the field `tools` | In the system prompt layer |
| Vendor's instructions | First `developer` message | System prompt |
| Permissions, modes | `developer` message | A change of the permission mode does not touch the cached start |
| Project rules | `user` message | `user` message after the system prompt |
| Folder, shell | The same `user` message, after the rules | At the start of the conversation |
| Home file | First **non-empty** of `AGENTS.override.md`, `AGENTS.md` in Codex's home | `~/.claude/CLAUDE.md`, before the project's |
| Limit | 32 KiB for the project files. The home file is not counted | Advice: under 200 lines for each file |
| Folders further down | Not read at the start | Read when Claude works with a file there |

**What your Claude walk leaves out.** Claude Code reads a file managed by your company first. It also looks above the repository, in the folders that contain it. And a project's file may lie in `.claude/CLAUDE.md` too.

**How big is it?** Anthropic shows an example session. Before you type: system prompt 4,200 tokens, your home file 320, the project's `CLAUDE.md` 1,800, the notes Claude wrote itself 680, skill descriptions 450, environment 280, tool names from MCP 120. Together 7,850. The prompt in it has 45. The numbers are an illustration by the vendor, not a measurement of ours.

**What we could not find:** the text of Claude Code's system prompt, on the docs pages we read. <claim-tag kind="not-public"></claim-tag> You can log your own requests, as [the lesson before](#/l/13-inside-claude-codex/one-prompt-end-to-end~in-real-models) shows. Codex's instructions are in its repository, one text for each model. The server's own system message for OpenAI's models is <claim-tag kind="not-public"></claim-tag>.

Sources: [Codex: agents_md.rs](https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/agents_md.rs) · [Codex: AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Claude Code: memory](https://code.claude.com/docs/en/memory) · [Claude Code: context window](https://code.claude.com/docs/en/context-window)

</right-now>

### See your own context

**We have not run these.** They come from the vendors' docs.

```bash
# Codex: print what the model would read, as JSON
codex debug prompt-input "Add a refund endpoint." > opening.json

# Codex: the same from another folder. Compare the two files
cd services/payments && codex debug prompt-input "Add a refund endpoint." > ../../opening-payments.json
```

In a Claude Code session, type `/context all`. It shows the size of each part, and under "Memory files" the files that were loaded. The outputs hold your private rules and paths. Do not paste them into a public issue.

**What to do with this as an engineer**

1. When a rule is ignored, first check whether it arrived.
2. Keep the root file short. Move special rules into the folder they are about.
3. If your team uses two agents, keep one source and import it from the other.
4. A rule that must hold belongs in code: a hook, a permission, a test in CI. See [Permissions](#/l/10-agents/permissions) and [Hooks](#/l/10-agents/hooks).

## Go deeper

### Empty is not the same as missing

A detail that you find only in source code. In a **project** folder, December's Codex takes the first name that *exists*, and afterwards drops it if it is empty. In its **home** folder it takes the first file that is *not empty*. <claim-tag kind="documented"></claim-tag> Write both rules, and see what an empty override does.

<py-cell id="d1-empty" title="Exercise · an empty override" uses="context_build">
<script type="text/x-python" data-part="starter">
NAMES = ("AGENTS.override.md", "AGENTS.md")

def pick_project(folder):
    """The first name that exists. Its text may be empty: then the folder gives nothing."""
    for name in NAMES:
        if ____:
            return folder[name].strip() or None
    return None

def pick_home(folder):
    """The first name whose text is not empty."""
    for name in NAMES:
        if ____:
            return folder[name].strip()
    return None

folder = {"AGENTS.override.md": "", "AGENTS.md": "- Never log a card number."}
print("as a project folder:", pick_project(folder))
print("as the home folder: ", pick_home(folder))
</script>
<script type="text/x-python" data-part="solution">
NAMES = ("AGENTS.override.md", "AGENTS.md")

def pick_project(folder):
    """The first name that exists. Its text may be empty: then the folder gives nothing."""
    for name in NAMES:
        if name in folder:
            return folder[name].strip() or None
    return None

def pick_home(folder):
    """The first name whose text is not empty."""
    for name in NAMES:
        if folder.get(name, "").strip():
            return folder[name].strip()
    return None

folder = {"AGENTS.override.md": "", "AGENTS.md": "- Never log a card number."}
print("as a project folder:", pick_project(folder))
print("as the home folder: ", pick_home(folder))
</script>
<script type="text/x-python" data-part="check">
_f = {"AGENTS.override.md": "  \n", "AGENTS.md": "- A rule."}
assert pick_project(_f) is None, "In a project folder an empty override still wins, and then gives nothing. Test only whether the name exists: name in folder."
assert pick_home(_f) == "- A rule.", "At home an empty file is passed over, also one with only spaces. Test the text: folder.get(name, '').strip()."
assert pick_project({"AGENTS.md": "- A rule."}) == "- A rule." and pick_home({"AGENTS.md": "- A rule."}) == "- A rule.", "With only AGENTS.md there, both must return its text."
assert pick_project({}) is None and pick_home({}) is None, "An empty folder gives nothing, and no error."
</script>
<div data-hint>Exists: <code>name in folder</code>.</div>
<div data-hint>Not empty: <code>folder.get(name, "").strip()</code>. The get avoids an error when the file is missing.</div>
</py-cell>

An empty `AGENTS.override.md` in a project hides the real rules, and no text arrives. The docs say that Codex "skips empty files", which is true and does not tell you this. We read it in the code and did not try it in the program. Do not build on such a detail, since it can change in any release. But remember the method: when the docs are silent and the source is public, read the source at a named commit.

### A rule changes in the middle of a session

You edit `AGENTS.md` while the agent works. The old text stands near the front of the list. To replace it there would change the start, and everything after it would lose its cache. So December's Codex appends a new message with this first line: "These AGENTS.md instructions replace all previously provided AGENTS.md instructions." <claim-tag kind="documented"></claim-tag>

<py-cell id="d2-update" title="Exercise · replace a rule without touching the start" uses="context_build">
<script type="text/x-python" data-part="starter">
def update(history, old_doc, new_doc, cwd):
    """Returns the list for the next request."""
    if new_doc == old_doc:
        return ____                                    # nothing to say
    notice = REPLACED + "\n\n" + new_doc
    return ____                                        # the old text stays where it is

cwd = "services/payments"
old = "- Use `make test`."
new = "- Use `make check`."
history = codex_input(BASE, [PERMISSIONS], old, cwd, PROMPT) + [("assistant", ["Which status should a refund have?"])]
after = update(history, old, new, cwd)

same = sum(a == b for a, b in zip(history, after))
print(f"{same} of {len(history)} old messages are unchanged, {len(after) - len(history)} is new")
print(after[-1][1][0])
</script>
<script type="text/x-python" data-part="solution">
def update(history, old_doc, new_doc, cwd):
    """Returns the list for the next request."""
    if new_doc == old_doc:
        return history                                 # nothing to say
    notice = REPLACED + "\n\n" + new_doc
    return history + [("user", [wrap(notice, cwd)])]   # the old text stays where it is

cwd = "services/payments"
old = "- Use `make test`."
new = "- Use `make check`."
history = codex_input(BASE, [PERMISSIONS], old, cwd, PROMPT) + [("assistant", ["Which status should a refund have?"])]
after = update(history, old, new, cwd)

same = sum(a == b for a, b in zip(history, after))
print(f"{same} of {len(history)} old messages are unchanged, {len(after) - len(history)} is new")
print(after[-1][1][0])
</script>
<script type="text/x-python" data-part="check">
_h = [("user", [wrap("OLD", "a")]), ("user", ["Q"])]
assert update(_h, "OLD", "OLD", "a") == _h, "The text did not change, so the list must not change either: return history."
_u = update(_h, "OLD", "NEW", "a")
assert isinstance(_u, list) and _u[:2] == _h, "The old messages must stay as they are, also the old rules. Add the new message at the end."
assert len(_u) == 3 and _u[2][0] == "user", "Add exactly one message, with the role user, like the first version of the rules."
assert REPLACED in _u[2][1][0] and "NEW" in _u[2][1][0], "The new message needs the notice and the new text: wrap(notice, cwd)."
assert _u[2][1][0].startswith("# AGENTS.md instructions"), "Put the notice into the same frame as the first time: wrap(notice, cwd)."
</script>
<div data-hint>Without a change, return the list as it is: <code>history</code>.</div>
<div data-hint>One more message at the end: <code>history + [("user", [wrap(notice, cwd)])]</code>.</div>
</py-cell>

The model now reads both versions, and one sentence that says which counts. That is the price for the cheap start.

Claude Code chose another way: an edit of the project's root `CLAUDE.md` or your home one in the middle of a session does nothing until `/clear`, `/compact` or a restart. The start stays the same, and so do the old rules. <claim-tag kind="documented"></claim-tag> Both designs protect the cache. One pays with a contradiction in the text, the other with a surprise for the person who edited. More on this in [Caching in the loop](#/l/13-inside-claude-codex/caching-in-the-loop).

### Weight is not force

The order system, developer, user, assistant is something models are trained to respect. No code compares the roles and removes the weaker sentence. <claim-tag kind="inferred"></claim-tag> We infer this from what is public: the harness sends all texts, and nothing in the client resolves a conflict. What happens inside the vendor's server is not visible to us. The same holds between a rule and your prompt: both have the role `user`, the prompt comes later, and nothing here measures which one a model follows when they disagree.

So sort your rules into three kinds:

| Kind | Example | Where it belongs |
|---|---|---|
| Knowledge | "Payments has its own test command" | `AGENTS.md` or `CLAUDE.md` |
| Preference | "Short commit messages" | The same file, few of them |
| Must hold | "No push to main", "no card numbers in logs" | A permission, a hook, a check in CI. A sentence in the file only explains it |

Anthropic's docs say the same: "To block an action regardless of what Claude decides, use a PreToolUse hook".

### Somebody else's rules

You clone a repository and start an agent in it. Its `AGENTS.md` goes into the list with the role `user`, on the same level as your own words. Whoever can write that file can talk to your agent. This is prompt injection with a good seat.

December's Codex has a guard: in a project that you marked as not trusted, it loads no project files. <claim-tag kind="documented"></claim-tag> The rest is up to you. Read these files in a foreign repository before the first run, review changes to them like code, and keep the sandbox on. [Sandboxing](#/l/10-agents/sandboxing) shows why that last wall matters.

### What else fills the front

- **Imports.** `@docs/testing.md` in a `CLAUDE.md` pulls in the file at the start, up to four steps deep. An import is tidy. It does not save tokens.
- **Comments.** Claude Code removes HTML comments that stand alone, before the text is sent. Notes for people cost nothing there. We found no such rule in Codex's loader.
- **Skills.** Only names and descriptions stand in front. The text comes when it is needed. See [Skills](#/l/10-agents/skills).
- **Notes by the agent.** Claude Code loads the first 200 lines or 25 KB of its own `MEMORY.md`. See [Memory](#/l/10-agents/memory).

How much each part should get is the topic of [What fills the window](#/l/10-agents/context-engineering-what-fills-the-window).

### After compaction

[Compaction](#/l/10-agents/compaction-build-it) replaces the conversation by a summary. What about the front? In Claude Code, the project's root `CLAUDE.md` is read again from disk. A rule that you only typed into the chat survives only if the summary keeps it. That is the best reason to write a rule into a file. The two agents are compared in [Compaction in Claude Code and Codex](#/l/13-inside-claude-codex/compaction-in-claude-code-and-codex).

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The rule for one folder is ignored | The agent was started in the root, and Codex read only the root file | Look at the opening from both folders |
| Special rules vanish after months | The root file used up the 32 KiB | Add up the bytes on the way down |
| One colleague's Claude ignores the team's rules | A `CLAUDE.local.md` on that machine | `/context all`, under "Memory files" |
| Codex and Claude behave differently | `AGENTS.override.md` is read only by Codex | Run the two walks of this lesson over the repository |
| The new rule has no effect | It was edited in the middle of a Claude Code session | `/clear` or a new session, then ask again |
| The agent knows both test commands and takes the wrong one | Two rules, and none names the other | Write "X, not Y" into the closer file |

### Trade-offs

- **One long file or many small ones?** One is easy to find and always read. Many cost less for each task, but a rule in the wrong folder never arrives.
- **Always in front or fetched when needed?** In front it costs a little on every request, and it is seen. Fetched, it costs nothing until the model decides to look, and it may not look.
- **Commit the override?** An override that is shared hides rules for everybody. Use it for a short time, and write into its first line why it exists.

### Harder exercises

1. Write `explain(files, cwd)`: for every instruction file in the repository, return "read", "cut at n bytes", "hidden by its override", "not on the way" or "no budget left".
2. Give each rule its own line and write a check for CI. It fails when the files on any path in the repository add up to more than 32,768 bytes.
3. Change `load` so that the budget goes to the closest file first, while the order of the text stays root first. Which failure do you get instead?
4. Write `claude_later(files, cwd)`: the CLAUDE files that load only when the agent works in a folder further down.

### Interview questions

**Your agent ignores a rule in AGENTS.md. How do you debug it?**
First: did it arrive? Print the opening. Check the start folder, an override next to it, the byte budget, and for Claude Code whether a CLAUDE file switched AGENTS.md off. Only if the rule is there, work on the wording, or move it into code.

**Why does a harness put project rules into a user message and not into the system prompt?**
What we can say: both do it, and the vendor's part stays the same for all projects, so its cached start can be shared. The rules also get no more weight than the user. The vendors' full reasons are not something we found in writing.

**A file closer to the code "overrides" the root. How?**
By position. Both texts are sent, the closer one later. The model resolves the conflict. The exception is Codex's `AGENTS.override.md`, which really removes its neighbour in the same folder.

**How do you support two coding agents in one repository?**
One source, `AGENTS.md`, and a `CLAUDE.md` that imports it. No important rule in an override. A check in CI for the total size. Everything that must hold goes into hooks or CI, which work for both.

**What is the risk of an instruction file in a repository you did not write?**
It is untrusted text in a position of trust. Read it first, do not mark the project as trusted by habit, and limit what the agent can do.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

With which role do `AGENTS.md` and `CLAUDE.md` reach the model, and what follows from it?

<div slot="answer">

As a user message, after the vendor's instructions. They are text that the model tries to follow. A rule that must hold needs code: a hook, a permission or a check in CI.

</div>
</recall-q>
<recall-q id="r2">

A root file of 33,000 bytes, and a payments file of 71. Codex starts in payments. What arrives?

<div slot="answer">

The first 32,768 bytes of the root file and nothing from payments. The files are read from the root down, and the closest one loses first.

</div>
</recall-q>
<recall-q id="r3">

A team has only `AGENTS.md`. One person adds `CLAUDE.local.md`. What changes for that person's Claude Code?

<div slot="answer">

It no longer reads any `AGENTS.md`. Repair: a `CLAUDE.md` with `@AGENTS.md`, or the setting that reads both.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="codex-agents-md,claude-code-memory,openai-unrolling-codex-agent-loop,openai-codex-repo,claude-code-context-window,claude-code-prompt-caching"></res-list>
