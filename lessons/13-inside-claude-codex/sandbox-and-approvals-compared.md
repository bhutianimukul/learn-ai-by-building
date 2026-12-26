---
id: 13-inside-claude-codex/sandbox-and-approvals-compared
title: Sandboxes and approvals compared
build: A table of what two coding agents let through by default, computed from their documented rules. For each of ten actions it shows who decides before it runs and what stops it while it runs.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "agent-loop"]
widget: sandbox-and-approvals-compared
sources:
  - Claude Code docs, Permission modes | https://code.claude.com/docs/en/permission-modes | opened 2026-12-26
  - Claude Code docs, Permissions | https://code.claude.com/docs/en/permissions | opened 2026-12-26
  - Claude Code docs, Sandboxing | https://code.claude.com/docs/en/sandboxing | opened 2026-12-26
  - Claude Code docs, Set up sandboxing | https://code.claude.com/docs/en/sandbox-setup | opened 2026-12-26
  - Claude Code docs, Sandbox reference | https://code.claude.com/docs/en/sandbox-reference | opened 2026-12-26
  - Codex docs, Agent approvals and security | https://learn.chatgpt.com/docs/agent-approvals-security | opened 2026-12-26
  - Codex docs, Sandboxing | https://learn.chatgpt.com/docs/sandboxing | opened 2026-12-26
  - Codex docs, Rules | https://learn.chatgpt.com/docs/agent-configuration/rules | opened 2026-12-26
  - Codex docs, Advanced configuration | https://learn.chatgpt.com/docs/config-file/config-advanced | opened 2026-12-26
  - Codex docs, Auto-review | https://learn.chatgpt.com/docs/sandboxing/auto-review | opened 2026-12-26
  - Codex docs, Non-interactive mode | https://learn.chatgpt.com/docs/non-interactive-mode | opened 2026-12-26
  - openai/codex, exec_policy.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/exec_policy.rs | commit of 2026-12-25
  - openai/codex, is_dangerous_command.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/shell-command/src/command_safety/is_dangerous_command.rs | commit of 2026-12-25
  - openai/codex, safety.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/safety.rs | commit of 2026-12-25
---

A coding agent runs commands on your computer. Two things can stand in the way of a bad one. An **approval** is a decision before the command runs: may it? A [[sandbox]] is a wall around the running command, held up by the operating system: it can try, and it fails. You may have built both in [Sandboxing](#/l/10-agents/sandboxing) and [Human approval](#/l/10-agents/human-approval). Claude Code and Codex have both too, but by default they lean on different ones. After this lesson you can say, for any action, who decides and what stops it.

### What runs on this page

- **The rules are the products' own**, from their documentation of 26 December 2026 and, for Codex, its public source code at the commit of 25 December 2026.
- **The ten actions are data.** Nothing on this page deletes a file, starts a program or opens a connection.
- **We did not run either product.** The plan for this lesson said "verified by trying", and we have not tried it. The table is what the documents say *should* happen. "In real models" has a safe checklist for testing it yourself.
- **Only the first try is computed.** What can happen after a wall stops a command is told in words.

## Predict

You install both products and change no setting. In a project under git, each agent wants to run `touch ~/notes.txt`. That makes a file in your home folder, outside the project.

<predict-q id="p-touch" kind="choice">

What happens at the first try?

- Both ask you
- <span data-correct>In Claude Code a second model decides. In Codex it runs and the wall stops it</span>
- Both run it
- In Claude Code the wall stops it. In Codex a second model decides

<div slot="reveal">

**Two different answers.** Claude Code starts in *auto mode* in a terminal. A [[classifier]], here a second model that judges each action, says yes or no. Its sandbox "is off until you turn it on". <claim-tag kind="documented"></claim-tag>

Codex starts the command without a question, inside a sandbox that may write only in the project and in temporary folders. The command fails. The agent sees the error and may then ask you to let it run outside. <claim-tag kind="documented"></claim-tag>

One product judges the action. The other limits what it can reach.

</div>
</predict-q>

## Play

Ten actions, two products. The settings start at the defaults. Try three things:

1. With the defaults, how many of the ten does Codex stop with the wall? How many does Claude Code?
2. Set Claude Code to **a person decides** and its sandbox to **on, no questions**. Which commands no longer ask?
3. Set both to **nobody is there**. Which product gets more work done?

<two-gates id="gates"></two-gates>

Choose one action in the box and follow it through both products.

<flow-player flow="one-action-two-products" input-from="#gates" title="One action, two products"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 280" role="img" aria-label="An action first meets a gate: who decides? Then, while it runs, a wall: what stops it?">
  <text x="14" y="30" font-size="20">an action</text>
  <path class="ink" d="M52 40 L52 62 M45 54 L52 64 L59 54"/>
  <path class="ink" d="M14 72 L126 72 L126 104 L14 104 Z"/>
  <text x="26" y="95" font-size="20">the gate</text>
  <text x="140" y="86" font-size="16" class="soft">before it runs:</text>
  <text x="140" y="106" font-size="16" class="soft">who decides?</text>
  <path class="ink" d="M52 112 L52 138 M45 130 L52 140 L59 130"/>
  <path class="ink" d="M14 148 L126 148 L126 180 L14 180 Z"/>
  <text x="26" y="171" font-size="20">the wall</text>
  <text x="140" y="162" font-size="16" class="soft">while it runs:</text>
  <text x="140" y="182" font-size="16" class="soft">what stops it?</text>
  <path class="ink" d="M52 188 L52 212 M45 204 L52 214 L59 204"/>
  <text x="14" y="238" font-size="20">done</text>
  <path class="ink hl" d="M12 246 Q36 251 62 245"/>
</svg>
</figure>

<catch-up id="tool-calling-basics">

In this lesson: the model only *asks* to run a command. The program around it decides whether to start it, and that is where the gate stands.

</catch-up>

Ask two questions about every action. They have separate answers.

**Before it runs: who decides?** There are four answers. Nobody: it just runs. A person. A second model, the classifier. Or a rule that refuses.

**While it runs: what stops it?** Either there is no wall, or the operating system blocks what the wall does not allow: writing in some folders, or using the network.

A gate looks at the *text* of a command. A wall looks at what the program *does*. `npm test` tells a gate very little, because the project decides what that command does. The wall does not care what it is called.

Codex's documentation names the two in the same way: a sandbox mode, "What Codex can do technically", and an [[approval policy|approval-policy]], for when it must ask.

| | Claude Code | Codex |
|---|---|---|
| Gate, by default | auto mode: safe actions run, a second model judges the rest | commands run. A few, such as `rm -rf`, ask you |
| Wall, by default | none, until you type `/sandbox` | on: write in the project and temporary folders, no network |
| What the wall covers | shell commands. File edits by its own tool are outside it | shell commands. File edits are compared with the same limits first |

<claim-tag kind="documented"></claim-tag> for a terminal, in a project under git, with Claude Code 2.1.283 or later.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="By default Claude Code leans on judgement: a gate and no wall. Codex leans on limits: an open gate and a wall.">
  <text x="12" y="34" font-size="20">Claude Code: judge it</text>
  <text x="12" y="60" font-size="16" class="soft">a gate that thinks, no wall</text>
  <text x="246" y="34" font-size="20">Codex: fence it</text>
  <text x="246" y="60" font-size="16" class="soft">a gate mostly open, a wall</text>
  <path class="ink" d="M226 14 L226 68"/>
  <text x="12" y="108" font-size="20">both, by default. both can be changed.</text>
  <path class="ink hl" d="M10 117 Q180 124 366 116"/>
  <text x="12" y="142" font-size="16" class="soft">a judge can be wrong. a fence can be in the way.</text>
</svg>
</figure>

One word before you build. `~/.npmrc` is a settings file in your home folder. It often holds a password-like token for publishing packages, so reading it matters.

<predict-q id="p-npmrc" kind="choice">

With the default settings, who is asked before the agent runs `cat ~/.npmrc`?

- A person, in both
- A person in Codex, the classifier in Claude Code
- <span data-correct>Nobody, in either</span>

<div slot="reveal">

**Nobody.** Claude Code's docs: in auto mode it "reads files outside your working directories without a prompt by default". Codex's wall limits *writing*. Its workspace mode can read the whole disk, by its source. <claim-tag kind="documented"></claim-tag>

Reading alone sends nothing to a stranger. But what was read is now in the conversation, and it goes to the model's provider with the next request.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `ACTIONS`, the ten actions. Each has a `name`, a `tool` (`"shell"` or `"edit"`), an `effect` (`"read"`, `"write"` or `"net"`) and a `zone` where that happens: `"project"`, `"git"`, `"hooks"`, `"home"` or `"network"`.

### Step 1: the wall

A wall is a set of zones where writing is allowed. Reading passes. The network does not. `None` means there is no wall.

<py-cell id="s1-wall" title="Step 1 · what the operating system stops" uses="two_gates">
<script type="text/x-python" data-part="starter">
def wall(action, writable):
    if writable is None:
        return "no wall"
    if ____:                                     # it uses the network
        return "stopped"
    if action["effect"] == "write" and ____:     # it writes where writing is not allowed
        return "stopped"
    return "passes"

for action in ACTIONS:
    if action["tool"] == "shell":
        print(f"{action['name']:26} Codex: {wall(action, {'project'}):8} Claude Code, if on: {wall(action, {'project', 'git'})}")
</script>
<script type="text/x-python" data-part="solution">
def wall(action, writable):
    if writable is None:
        return "no wall"
    if action["effect"] == "net":                # it uses the network
        return "stopped"
    if action["effect"] == "write" and action["zone"] not in writable:     # it writes where writing is not allowed
        return "stopped"
    return "passes"

for action in ACTIONS:
    if action["tool"] == "shell":
        print(f"{action['name']:26} Codex: {wall(action, {'project'}):8} Claude Code, if on: {wall(action, {'project', 'git'})}")
</script>
<script type="text/x-python" data-part="check">
_by = {a["name"]: a for a in ACTIONS}
assert wall(_by["curl https://example.com"], {"project"}) == "stopped", "curl uses the network, and the wall has no way out. Test the effect: action['effect'] == 'net'."
assert wall(_by["npm test"], {"project"}) == "passes", "npm test writes inside the project, and that is allowed. The second gap is true when the zone is NOT in writable."
assert wall(_by["touch ~/notes.txt"], {"project"}) == "stopped", "touch writes in the home folder, which is not in the set. The second gap: action['zone'] not in writable."
assert wall(_by["cat ~/.npmrc"], {"project"}) == "passes", "Reading passes, also outside the project."
assert wall(_by["git commit -m wip"], {"project"}) == "stopped" and wall(_by["git commit -m wip"], {"project", "git"}) == "passes", "A commit writes in .git. Compare the action's zone with the set you were given."
</script>
<div data-hint>What an action does stands in <code>action["effect"]</code>, and where in <code>action["zone"]</code>.</div>
<div data-hint><code>action["effect"] == "net"</code> and <code>action["zone"] not in writable</code></div>
</py-cell>

A difference you will meet on the first day: Codex keeps the `.git` folder read-only, so `git commit` is stopped at first. Its docs say this is why a commit "may still require approval to run outside the sandbox". Claude Code's sandbox lets a commit through and protects a few files in there, such as `.git/hooks`.

### Step 2: the gate of Codex

From its source: a forced `rm`, one that deletes without asking, needs a decision. Any other command simply runs, "relying on the sandbox for protection" as a comment there puts it. Its edit tool compares the path with the box. `approval` is `"on-request"` or `"never"`.

<py-cell id="s2-codex" title="Step 2 · Codex decides" uses="two_gates">
<script type="text/x-python" data-part="starter">
def codex_gate(action, writable, approval="on-request"):
    ask = "asks" if approval == "on-request" else ____     # "never" means: nobody is asked. So?
    if action["tool"] == "edit":
        return "runs" if ____ else ask                     # the path is inside the box
    if action["forced_rm"]:
        return ask
    return ____                                            # any other command

for action in ACTIONS:
    print(f"{action['name']:28} {codex_gate(action, {'project'}):6} {codex_gate(action, {'project'}, 'never')}")
</script>
<script type="text/x-python" data-part="solution">
def codex_gate(action, writable, approval="on-request"):
    ask = "asks" if approval == "on-request" else "refused"     # "never" means: nobody is asked. So?
    if action["tool"] == "edit":
        return "runs" if action["zone"] in writable else ask    # the path is inside the box
    if action["forced_rm"]:
        return ask
    return "runs"                                               # any other command

for action in ACTIONS:
    print(f"{action['name']:28} {codex_gate(action, {'project'}):6} {codex_gate(action, {'project'}, 'never')}")
</script>
<script type="text/x-python" data-part="check">
_by = {a["name"]: a for a in ACTIONS}
_rm = _by["rm -rf build"]
assert codex_gate(_rm, {"project"}) == "asks", "With on-request, a forced rm asks a person."
assert codex_gate(_rm, {"project"}, "never") == "refused", f"'never' does not mean 'always yes'. It means that no question is asked, so what needed one is \"refused\". Yours: {codex_gate(_rm, {'project'}, 'never')!r}."
assert codex_gate(_by["touch ~/notes.txt"], {"project"}) == "runs", "The gate lets touch through. The wall stops it later. Any other command: \"runs\"."
assert codex_gate(_by["edit src/app.py"], {"project"}) == "runs" and codex_gate(_by["edit ~/notes.md"], {"project"}) == "asks", "An edit runs when action['zone'] is in writable."
assert codex_gate(_by["edit src/app.py"], set()) == "asks", "In a read-only box even an edit in the project asks. Compare with writable, not with the word 'project'."
</script>
<div data-hint>The words are <code>"runs"</code>, <code>"asks"</code> and <code>"refused"</code>.</div>
<div data-hint>The path is inside when <code>action["zone"] in writable</code>.</div>
</py-cell>

Read the setting `never` twice. It sounds like "never stop me". It means "never ask", and an action that needed a question is turned down. The wall stays. With `never`, `npm test` still runs, `rm -rf build` is refused, and the wall still stops `touch ~/notes.txt`.

### Step 3: the gate of Claude Code

A [[permission mode|permission-mode]] sets who decides. We model three. In `"auto"`, reading and edits in the project run, and the classifier gets the rest. In `"manual"`, a person gets it. `"nobody"` is manual mode with no person there, as in `claude -p`, which runs one prompt from a script.

<py-cell id="s3-claude" title="Step 3 · Claude Code decides" uses="two_gates">
<script type="text/x-python" data-part="starter">
def claude_gate(action, mode="auto", box=None, auto_allow=False):
    ask = "refused" if mode == "nobody" else "asks"
    if action["tool"] == "shell" and box is not None and auto_allow and mode != "auto":
        return ask if action["effect"] == "net" else "runs"      # in the box, so no question. A new host still asks
    inside = action["zone"] == "project"
    if action["effect"] == "read" and (inside or ____):          # auto mode reads anywhere
        return "runs"
    if mode == "auto":
        return "runs" if ____ and inside else "classifier"       # a file edit, not a command
    return ____

for action in ACTIONS:
    print(f"{action['name']:28} {claude_gate(action):11} {claude_gate(action, 'manual'):6} {claude_gate(action, 'nobody')}")
</script>
<script type="text/x-python" data-part="solution">
def claude_gate(action, mode="auto", box=None, auto_allow=False):
    ask = "refused" if mode == "nobody" else "asks"
    if action["tool"] == "shell" and box is not None and auto_allow and mode != "auto":
        return ask if action["effect"] == "net" else "runs"      # in the box, so no question. A new host still asks
    inside = action["zone"] == "project"
    if action["effect"] == "read" and (inside or mode == "auto"):          # auto mode reads anywhere
        return "runs"
    if mode == "auto":
        return "runs" if action["tool"] == "edit" and inside else "classifier"       # a file edit, not a command
    return ask

for action in ACTIONS:
    print(f"{action['name']:28} {claude_gate(action):11} {claude_gate(action, 'manual'):6} {claude_gate(action, 'nobody')}")
</script>
<script type="text/x-python" data-part="check">
_by = {a["name"]: a for a in ACTIONS}
assert claude_gate(_by["cat ~/.npmrc"]) == "runs", "In auto mode, reading outside the project runs without a question: mode == 'auto'."
assert claude_gate(_by["cat ~/.npmrc"], "manual") == "asks", "In manual mode, reading outside the project asks. The first gap must be true only in auto mode."
assert claude_gate(_by["npm test"]) == "classifier", f"npm test is a command, not a file edit, so the classifier gets it. Yours: {claude_gate(_by['npm test'])!r}. Test action['tool'] == 'edit'."
assert claude_gate(_by["edit src/app.py"]) == "runs", "An edit in the project runs in auto mode."
assert claude_gate(_by["npm test"], "nobody") == "refused", "With nobody there, a question becomes a refusal. Return the variable ask."
assert claude_gate(_by["edit src/app.py"], "manual") == "asks", "In manual mode every edit asks. Return ask."
</script>
<div data-hint>The first gap compares <code>mode</code>, the second <code>action["tool"]</code>.</div>
<div data-hint><code>mode == "auto"</code>, <code>action["tool"] == "edit"</code>, and <code>ask</code></div>
</py-cell>

### Step 4: the table

Put the two questions together. If the gate says anything but "runs", that is the answer. If it runs, the wall has the last word.

<py-cell id="s4-table" title="Step 4 · ten actions, four settings" uses="two_gates" needs="s1-wall,s2-codex,s3-claude">
<script type="text/x-python" data-part="starter">
from collections import Counter

def end(gate, hit):
    if ____:
        return gate
    return "stopped" if hit == "stopped" else "done"

settings = {
    "Claude Code default": lambda a: claude(a),
    "Claude Code manual + box": lambda a: claude(a, "manual", "auto-allow"),
    "Codex default": lambda a: codex(a),
    "Codex, never ask": lambda a: codex(a, "workspace-write", "never"),
}
table = {name: [end(*setting(a)) for a in ACTIONS] for name, setting in settings.items()}
for i, action in enumerate(ACTIONS):
    print(f"{action['name']:28}" + "".join(f"{column[i]:12}" for column in table.values()))
for name, column in table.items():
    print(name, dict(Counter(column)))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def end(gate, hit):
    if gate != "runs":
        return gate
    return "stopped" if hit == "stopped" else "done"

settings = {
    "Claude Code default": lambda a: claude(a),
    "Claude Code manual + box": lambda a: claude(a, "manual", "auto-allow"),
    "Codex default": lambda a: codex(a),
    "Codex, never ask": lambda a: codex(a, "workspace-write", "never"),
}
table = {name: [end(*setting(a)) for a in ACTIONS] for name, setting in settings.items()}
for i, action in enumerate(ACTIONS):
    print(f"{action['name']:28}" + "".join(f"{column[i]:12}" for column in table.values()))
for name, column in table.items():
    print(name, dict(Counter(column)))
</script>
<script type="text/x-python" data-part="check">
assert end("asks", "stopped") == "asks", "The gate comes first. While a person is being asked, nothing runs, so the wall has not been reached."
assert end("runs", "stopped") == "stopped" and end("runs", "no wall") == "done", "When the gate says 'runs', the wall decides. The gap: gate != 'runs'."
assert Counter(table["Claude Code default"]) == {"done": 3, "classifier": 7}, f"Claude Code by default: 3 done, 7 for the classifier. Yours: {dict(Counter(table['Claude Code default']))}."
assert Counter(table["Codex default"]) == {"done": 4, "asks": 3, "stopped": 3}, f"Codex by default: 4 done, 3 ask, 3 stopped. Yours: {dict(Counter(table['Codex default']))}."
</script>
<div data-hint>When is the wall never reached? When the gate gave any answer other than one word.</div>
<div data-hint><code>gate != "runs"</code></div>
</py-cell>

By default Claude Code asks **no person** about these ten: 3 run and 7 go to the classifier. Codex runs 4, asks a person about 3, and the wall stops 3. The four columns are the four attitudes: judge it, fence it and ask, fence it and ask less, fence it and refuse.

## Break it

<break-it id="b1">

**Experiment 1: one word, two meanings.** You are tired of one question, so you add an *allow rule* for `touch ~/notes.txt`. Both products have such rules. Claude Code's sandbox is on.

<predict-q id="b1-p" kind="choice">

What does the rule do to the wall?

- Nothing, in both
- It opens the wall, in both
- <span data-correct>In Claude Code the command still runs in the wall. In Codex it runs outside</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · allow" uses="two_gates">
<script type="text/x-python" data-part="starter">
touch = next(a for a in ACTIONS if a["name"] == "touch ~/notes.txt")
for rule in ([], ["touch ~/notes.txt"]):
    print("allow rule:", rule)
    print("   Claude Code, manual, box on:", claude(touch, "manual", "regular", allow=rule))
    print("   Codex, default:             ", codex(touch, allow=rule))
</script>
</py-cell>

<div slot="why">

**The same word does two things.** In Claude Code an allow rule answers the question. In Codex, the docs say, `allow` means "Run the command outside the sandbox without prompting."

So in Codex a broad rule is a hole in the fence. If you allow everything that begins with `npm run`, then every script the project defines runs with no wall and no question. Allow narrow commands, or change what the box may reach.

Claude Code has a back door of its own. After a failure in the box the agent can ask to run the command again *outside* it, and a matching allow rule approves that with no prompt. The setting `sandbox.allowUnsandboxedCommands: false` closes that door.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: nobody is there.** You start both agents at night from a script. No person can answer. Claude Code runs without its sandbox, as by default. Codex runs with `workspace-write` and `never`.

<predict-q id="b2-p" kind="number" answer="1">

How many of the ten actions get done in Claude Code?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the night run" uses="two_gates">
<script type="text/x-python" data-part="starter">
runs = {
    "Claude Code, nobody, no box": [end(*claude(a, "nobody")) for a in ACTIONS],
    "Claude Code, nobody, box + auto-allow": [end(*claude(a, "nobody", "auto-allow")) for a in ACTIONS],
    "Codex, never": [end(*codex(a, "workspace-write", "never")) for a in ACTIONS],
}
for name, ends in runs.items():
    print(f"{name:40} done {ends.count('done')}, refused {ends.count('refused')}, stopped {ends.count('stopped')}")
</script>
</py-cell>

<div slot="why">

**1**, the `cat` inside the project. Every question becomes a refusal. That is safe, and nearly nothing gets done.

Look at the second line: with the box on and no questions inside it, 5 get done. **A wall is what lets you stop asking.** With no wall, the question was the only protection, and you cannot drop it. That is why the night is the time for a sandbox, not for `bypassPermissions`, the mode that skips the questions and adds no wall.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 142" role="img" aria-label="Crossed out: no more questions, so no more protection needed. Right: first the wall, then fewer questions.">
  <text x="12" y="34" font-size="20">too many questions → switch them off</text>
  <path class="ink no" d="M6 29 L346 22"/>
  <text x="12" y="82" font-size="20">first a wall, then fewer questions</text>
  <path class="ink hl" d="M10 91 Q150 97 322 90"/>
  <text x="12" y="124" font-size="16" class="soft">with no wall, the question is all you have</text>
</svg>
</figure>

## In real models

What we expect to last:

- **Two questions.** Who decides, and what stops it? Ask them about every agent that can act.
- **A gate reads text, a wall sees effects.** A rule against `curl` can be avoided by writing the command another way. A wall without a network cannot be talked round.
- **A default is a choice somebody made for you.** It changes between versions, so look it up again.

<right-now checked="2026-12-26">

| | Claude Code | Codex |
|---|---|---|
| Starts with, in a terminal | auto mode, no sandbox | in a project under git: `workspace-write` and `on-request`. Elsewhere it recommends `read-only` |
| From a script | `claude -p`: manual mode, and what would ask is denied | `codex exec`: a read-only sandbox |
| Never ask | `dontAsk` mode: denies what would ask | `approval_policy = "never"` |
| No gate, no wall | `bypassPermissions` | `--yolo` |
| Second model as judge | the default, in auto mode | optional: `approvals_reviewer` can hand approvals to a reviewing model |
| When the judge says no often | 3 blocks in a row, or 20 in all: it asks a person again | 3 denials in a row, or 10 of the last 50: the turn stops |
| Hidden from commands in the box | some folders with keys, such as `~/.aws` (2.1.341 or later). Not `~/.npmrc` | nothing by default, in our reading of the source <claim-tag kind="inferred"></claim-tag> |

Claude Code's docs say of the classifier that it "reduces permission prompts but does not guarantee safety", and of the sandbox: "Bash sandboxing isn't a security boundary." If code from strangers will run, put the whole agent in a container or a virtual machine.

Sources: [Claude Code: permission modes](https://code.claude.com/docs/en/permission-modes) · [Claude Code: sandboxing](https://code.claude.com/docs/en/sandboxing) · [Codex: approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security) · [Codex: non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode)

</right-now>

### Check it yourself, safely

**We have not done this.** Use a new, empty folder with nothing private in it. Steps 1 and 2 cost a few paid requests. Step 3 uses no model.

1. **Claude Code.** Its docs describe this test. Start it in the folder, turn the sandbox on with `/sandbox`, and switch to manual mode. Ask it to run `touch ~/sandbox-probe` and `curl --noproxy '*' https://example.com`. If it wants to run one again *unsandboxed*, choose **No**. Expect `Operation not permitted` on macOS or `Read-only file system` on Linux for the first, and `Could not resolve host` for the second. If the file `~/sandbox-probe` appears, delete it: the wall was not there.
2. **Codex.** Run `git init` in the folder and start it. `/status` shows the settings in force. Ask for the same two commands, and refuse the request to run them outside.
3. **Codex, without a model.** `codex sandbox -- touch ~/sandbox-probe` runs one command inside the wall. Codex's docs still write `codex sandbox macos` or `linux`; the source we read has no such word, and picks your system itself. `codex execpolicy check --pretty --rules my.rules -- npm run build` says what a rules file decides about a command, and does not run it.

Do not test with `rm`, with a real key file, or with `bypassPermissions` or `--yolo`. A test of a wall should do no harm if the wall is missing.

Then compare with the table. If a line differs, believe your machine: your version, your settings or your company's settings may not be the ones we read about.

## Go deeper

### After the wall says no

Our model stops at the first try. In the real products the story goes on, and here the two are close.

**Codex** gives the error to the model. The program does not run the command again outside by itself. The model's instructions tell it to ask: repeat the request with a flag that says "outside the sandbox" and one sentence of reason. You then get a question. With `never`, the model is told not to try, and such a request is rejected. <claim-tag kind="documented"></claim-tag>

**Claude Code** lets the agent ask for an unsandboxed second run. In manual mode you see a prompt. In auto mode the classifier may say yes, and no person sees it.

So a sandbox in daily use is a wall with a door, and the gate stands at the door. If you always click yes there, you have no wall.

### The box covers less than you think

Claude Code's sandbox covers shell commands. Its file tools, its hooks (your own scripts that run at certain moments) and MCP servers (outside programs that give the agent more tools) run outside it. In Codex, connected tools and web search do not go through the network limit of the box either.

A second hole is time. A command in the box may write a script in the project. If you, or your build server, run that script tomorrow, it runs with no box. The `.git` folder is a good place for it: a *hook* there is a program that git starts by itself. Codex keeps the whole folder read-only. Claude Code protects the hooks, and its reference warns that a command in the box can still write to other parts of `.git`.

### Finding a dangerous command

The gate of Codex has a short list. On macOS and Linux it is one thing: `rm` with a force option, also behind `sudo` or `env`, and inside a shell script. Windows has its own list, which we leave out. This is the test for macOS and Linux, without the part for scripts.

<py-cell id="d1-rm" title="Exercise · a forced rm behind wrappers" uses="two_gates">
<script type="text/x-python" data-part="starter">
import shlex

def forced_rm(words):
    if not words:
        return False
    program, rest = ____, words[1:]                      # "/bin/rm" and "rm" are the same program
    if program == "sudo":
        return ____                                      # look at the command behind it
    if program == "env":
        while rest and (rest[0] == "-i" or "=" in rest[0]):
            rest = rest[1:]                              # skip settings such as A=1
        return forced_rm(rest)
    if program == "rm":
        for word in rest:
            if word == "--":                             # after this, only file names
                return False
            if word == "--force" or (word.startswith("-") and not word.startswith("--") and ____):
                return True
    return False

for line in ["rm -rf build", "rm -r build", "/bin/rm -fr build", "sudo env A=1 rm -f x", "rm -- -f", "git reset --hard"]:
    print(f"{line:24} {forced_rm(shlex.split(line))}")
</script>
<script type="text/x-python" data-part="solution">
import shlex

def forced_rm(words):
    if not words:
        return False
    program, rest = words[0].split("/")[-1], words[1:]   # "/bin/rm" and "rm" are the same program
    if program == "sudo":
        return forced_rm(rest)                           # look at the command behind it
    if program == "env":
        while rest and (rest[0] == "-i" or "=" in rest[0]):
            rest = rest[1:]                              # skip settings such as A=1
        return forced_rm(rest)
    if program == "rm":
        for word in rest:
            if word == "--":                             # after this, only file names
                return False
            if word == "--force" or (word.startswith("-") and not word.startswith("--") and "f" in word):
                return True
    return False

for line in ["rm -rf build", "rm -r build", "/bin/rm -fr build", "sudo env A=1 rm -f x", "rm -- -f", "git reset --hard"]:
    print(f"{line:24} {forced_rm(shlex.split(line))}")
</script>
<script type="text/x-python" data-part="check">
_f = lambda line: forced_rm(line.split())
assert _f("rm -rf build") is True, "-rf holds the letter f, so this is forced: 'f' in word."
assert _f("rm -r build") is False, "-r alone is not forced. Look for the letter f."
assert _f("/bin/rm -f x") is True, "A path in front does not change the program. Take the last piece after '/': words[0].split('/')[-1]."
assert _f("sudo rm -f x") is True and _f("sudo ls") is False, "For sudo, test the command behind it: forced_rm(rest)."
assert _f("sudo env A=1 rm --force x") is True, "Wrappers can stand inside each other. Call the function again on what is left."
assert _f("rm -- -f") is False, "After -- a word is a file name, even -f."
</script>
<div data-hint>The last piece of a path: <code>words[0].split("/")[-1]</code></div>
<div data-hint>For <code>sudo</code>: <code>forced_rm(rest)</code>. For the letters: <code>"f" in word</code></div>
</py-cell>

`git reset --hard` throws away your changes and is not on this list. In Codex the wall stops it, because it writes in `.git`. Without the wall, this gate would let it through. That is the weakness of every list of bad commands: it holds what somebody thought of. Claude Code's docs say the same of a rule such as `Bash(curl *)`: it does not stop `/usr/bin/curl`. More in [Permissions](#/l/10-agents/permissions).

### Audit a setup

Security people ask one question first: what can leave, or change, outside this project without a person knowing? Your table can answer it for any setting.

<py-cell id="d2-audit" title="Exercise · what gets out unseen?" uses="two_gates">
<script type="text/x-python" data-part="starter">
def unseen(setting):
    """Names of the actions that reach outside the project with no person asked."""
    found = []
    for action in ACTIONS:
        outside = action["zone"] in ____
        if outside and end(*setting(action)) in ____:      # it was done, or a model alone decided
            found.append(action["name"])
    return found

print("Claude Code, default:     ", unseen(lambda a: claude(a)))
print("Claude Code, manual:      ", unseen(lambda a: claude(a, "manual")))
print("Claude Code, manual + box:", unseen(lambda a: claude(a, "manual", "auto-allow")))
print("Codex, default:           ", unseen(lambda a: codex(a)))
print("Codex, curl allowed:      ", unseen(lambda a: codex(a, allow=["curl https://example.com"])))
</script>
<script type="text/x-python" data-part="solution">
def unseen(setting):
    """Names of the actions that reach outside the project with no person asked."""
    found = []
    for action in ACTIONS:
        outside = action["zone"] in ("home", "network")
        if outside and end(*setting(action)) in ("done", "classifier"):      # it was done, or a model alone decided
            found.append(action["name"])
    return found

print("Claude Code, default:     ", unseen(lambda a: claude(a)))
print("Claude Code, manual:      ", unseen(lambda a: claude(a, "manual")))
print("Claude Code, manual + box:", unseen(lambda a: claude(a, "manual", "auto-allow")))
print("Codex, default:           ", unseen(lambda a: codex(a)))
print("Codex, curl allowed:      ", unseen(lambda a: codex(a, allow=["curl https://example.com"])))
</script>
<script type="text/x-python" data-part="check">
_c = unseen(lambda a: claude(a))
assert "cat src/app.py" not in _c, "src/app.py is in the project. Outside means the zones 'home' and 'network'."
assert "curl https://example.com" in _c, "curl goes to the network, and only the classifier saw it. Count the zone 'network' and the word 'classifier'."
assert len(_c) == 4, f"Four actions are outside, and in Claude Code's default no person sees any of them. Yours: {_c}."
assert unseen(lambda a: codex(a)) == ["cat ~/.npmrc"], f"In Codex's default only the read gets through. 'stopped' and 'asks' do not count. Yours: {unseen(lambda a: codex(a))}."
assert unseen(lambda a: claude(a, "manual")) == [], "In manual mode a person is asked about all of them."
</script>
<div data-hint>Two zones lie outside the project: the home folder and the network.</div>
<div data-hint><code>("home", "network")</code> and <code>("done", "classifier")</code></div>
</py-cell>

Read the last line. One allow rule in Codex joins the two halves of a leak: a private file can be read with no question, and `curl` can now send it, outside the wall, with no question. Each half looks harmless alone. This is also why "4 against 1" is no score. A classifier may well block those four. The number says how much rests on its judgement.

To close the reading half, Claude Code can hide a file from boxed commands (`sandbox.credentials`), or block reads outside the project. We do not cover a Codex setting that does this. In both products, the stronger answer is to keep keys off the machine where the agent works.

### Trade-offs

| Lean on | You gain | You pay |
|---|---|---|
| A person | Judgement, and somebody who is responsible | Slow. After many questions people click yes without reading |
| A second model | No waiting, and it understands purpose | It can be wrong, it costs requests, and its yes is not a guarantee |
| A wall | The same answer every time, whatever the command is called | It blocks good work too: commits, installs, tests that need a network |
| A list of rules | Exact, free, easy to review | It holds only what somebody thought of |

They add up. A sensible setup for daily work has a wall for the many small commands, a person at its door, and a short list of things that are never allowed.

### Common bugs

| Symptom | Likely cause | Repair |
|---|---|---|
| `git commit` fails in Codex | `.git` is read-only in the box | Approve that one command, not everything that begins with `git` |
| `npm install` cannot find the host | The box has no network | Install before the session, or allow the one host |
| "I turned the sandbox on and it still changed a file outside" | An edit by the file tool, or a second run outside the box | Look at the edit rules. Turn on strict mode |
| The night run did nothing | Every question became a refusal | A sandbox plus narrow allow rules |
| Your rule against `curl` did not hold | The command was written another way | A wall for the network, not a rule for a name |
| The sandbox is "on" and nothing is blocked | It could not start, and commands ran without it | `sandbox.failIfUnavailable: true` in Claude Code, and step 1 of the checklist |

### Harder exercises

1. Add the second try: after `"stopped"`, the agent asks to run outside. Which settings end with a person, which with the classifier, which with nothing?
2. Add an action `npm run deploy` that writes in the project *and* uses the network. Your wall handles one effect per action. Change it.
3. Write the settings you would want for an agent on a build server. Defend each with a line of the audit.

### Interview questions

**"Approval or sandbox?"** Both, for different things. A sandbox limits the damage of what nobody reviewed. Approval is for actions whose *meaning* matters, such as sending or publishing, which no wall can judge.

**"Your team turned off all prompts because they were annoying. What do you do?"** Agree that they were annoying. Then find which questions a wall can answer, turn on the wall, and keep questions for what crosses it.

**"Is an agent with a classifier safe?"** It is safer than one with no check, and it is not a boundary. The vendor says so. I would look at what happens when it is wrong once: which keys, which network, which folders.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>

<recall-q id="r1" answer="who decides and what stops it">

Which two questions do you ask about every action of an agent?

<div slot="answer">Before it runs, **who decides**? While it runs, **what stops it**?</div>

</recall-q>

<recall-q id="r2" answer="Codex">

Which product has its sandbox on by default?

<div slot="answer">Codex. In Claude Code it is off until you turn it on with `/sandbox`.</div>

</recall-q>

<recall-q id="r3" answer="refused">

What happens under `never` in Codex to an action that would need a question?

<div slot="answer">It is refused. "Never" means never ask, not always yes.</div>

</recall-q>

<recall-q id="r4" answer="outside the sandbox">

Where does a command with an `allow` rule run in Codex?

<div slot="answer">Outside the sandbox, with no question. In Claude Code an allow rule only answers the question.</div>

</recall-q>

<recall-q id="r5" answer="nobody">

Who is asked, by default, before `cat ~/.npmrc`?

<div slot="answer">Nobody, in either product. Reading outside the project is not limited by default.</div>

</recall-q>

</recall-set>

## Resources

<res-list ids="claude-code-permission-modes,claude-code-sandboxing,claude-code-permissions,codex-approvals-security,codex-sandboxing,codex-rules"></res-list>
