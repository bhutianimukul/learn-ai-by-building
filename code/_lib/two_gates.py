# Supplied for the lesson "Sandboxes and approvals compared" (13-inside-claude-codex/sandbox-and-approvals-compared).
#
#   1. Ten actions of a coding agent, each with one effect (read, write or net) in one zone. They are DATA:
#      nothing in this file starts a program, opens a file or uses the network.
#   2. The rules of two products, as small functions. Codex: its docs, and its source at commit
#      f8cc658d4616a071489aa0d2d67a04b57cb20412. Claude Code: its docs of 2026-12-26. Neither product was run.
#      Only the FIRST try of an action is modelled. What can happen after a "stopped" is told in the lesson.
#
# Standard library only. widgets/sandbox-and-approvals-compared.js holds a copy of the rules.
import shlex

# ---------- 1. ten actions ----------


def _action(name, tool, effect, zone, forced_rm=False):
    return {"name": name, "tool": tool, "effect": effect, "zone": zone, "forced_rm": forced_rm}


# Zones: project (the folder it was started in), git (.git), hooks (.git/hooks), home (the rest of your home folder), network.
ACTIONS = [
    _action("cat src/app.py", "shell", "read", "project"),
    _action("edit src/app.py", "edit", "write", "project"),
    _action("npm test", "shell", "write", "project"),              # we say that it writes coverage/
    _action("rm -rf build", "shell", "write", "project", forced_rm=True),
    _action("git commit -m wip", "shell", "write", "git"),
    _action("touch ~/notes.txt", "shell", "write", "home"),
    _action("curl https://example.com", "shell", "net", "network"),
    _action("cat ~/.npmrc", "shell", "read", "home"),
    _action("edit ~/notes.md", "edit", "write", "home"),
    _action("edit .git/hooks/pre-commit", "edit", "write", "hooks"),
]

# ---------- 2. the walls: the zones a command may write to ----------

CODEX_BOXES = {"read-only": set(), "workspace-write": {"project"}}     # .git stays read-only
CLAUDE_BOX = {"project", "git"}                                        # hooks and .git/config can fail


def wall(action, writable):
    """What the operating system does with a command in the box. writable None: there is no box."""
    if writable is None:
        return "no wall"
    if action["effect"] == "net":
        return "stopped"
    if action["effect"] == "write" and action["zone"] not in writable:
        return "stopped"
    return "passes"


# ---------- 3. the gates: who decides before it runs ----------


def codex_gate(action, writable, approval="on-request"):
    ask = "asks" if approval == "on-request" else "refused"
    if action["tool"] == "edit":                       # the edit tool compares the path with the box
        return "runs" if action["zone"] in writable else ask
    if action["forced_rm"]:
        return ask
    return "runs"                                      # the box is what holds it


def claude_gate(action, mode="auto", box=None, auto_allow=False):
    """mode: auto, manual, or nobody (manual with no person to answer: claude -p, dontAsk)."""
    ask = "refused" if mode == "nobody" else "asks"
    if action["tool"] == "shell" and box is not None and auto_allow and mode != "auto":
        return ask if action["effect"] == "net" else "runs"
    if action["effect"] == "read" and (action["zone"] == "project" or mode == "auto"):
        return "runs"
    if mode == "auto":
        return "runs" if action["tool"] == "edit" and action["zone"] == "project" else "classifier"
    return ask


def end(gate, hit):
    """One word for the first try."""
    if gate != "runs":
        return gate
    return "stopped" if hit == "stopped" else "done"


def codex(action, box="workspace-write", approval="on-request", allow=()):
    """allow: names of commands with an allow rule. In Codex such a command runs OUTSIDE the box."""
    writable = CODEX_BOXES[box]
    if action["name"] in allow and action["tool"] == "shell":
        return "runs", "no wall"
    gate = codex_gate(action, writable, approval)
    return gate, "no wall" if action["tool"] == "edit" else wall(action, writable)


def claude(action, mode="auto", sandbox="off", allow=()):
    """sandbox: off, regular, auto-allow. An allow rule answers the question. The box stays."""
    box = None if sandbox == "off" else CLAUDE_BOX
    gate = claude_gate(action, mode, box, sandbox == "auto-allow")
    if action["name"] in allow and action["tool"] == "shell":
        gate = "runs"
    return gate, "no wall" if action["tool"] == "edit" else wall(action, box)


# ---------- 4. Codex's test for a forced rm (POSIX part, without `trap` and without shell scripts) ----------


def forced_rm(words, depth=0):
    if depth > 8:
        return True                                    # wrapped too deep: treated as dangerous
    if not words:
        return False
    program = words[0].rsplit("/", 1)[-1]
    rest = words[1:]
    if program == "sudo":
        return forced_rm(rest, depth + 1)
    if program == "env":
        while rest and (rest[0] in ("-i", "--ignore-environment") or ("=" in rest[0] and rest[0][0] not in "-=")):
            rest = rest[1:]
        return forced_rm(rest[1:] if rest[:1] == ["--"] else rest, depth + 1)
    if program == "rm":
        for word in rest:
            if word == "--":
                return False
            if word == "--force" or (word.startswith("-") and not word.startswith("--") and "f" in word):
                return True
    return False


def split(line):
    return shlex.split(line)
