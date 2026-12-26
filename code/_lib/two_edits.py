"""Supplied for the lesson "The tools of a coding agent": the tool lists of two agents, and both ways to edit a file.

`replace_once` follows the documented rules of Claude Code's Edit tool: exact text, found exactly once. The two error
texts come from Anthropic's page on its API text editor tool. How Claude Code words them is not in its docs.
`apply_patch` is our short Python port of openai/codex, codex-rs/apply-patch/src, commit f8cc658 of 25 December 2026.
Left out of the port: shell wrappers around the patch, file permissions, and the report that goes back to the model.
"""

# Read on 26 December 2026. Claude Code: the tools reference. Codex: the source at commit f8cc658.
TOOLS = {
    "Claude Code": {"run a command": "Bash", "read a file": "Read", "look at an image": "Read", "change part of a file": "Edit",
                    "write a new file": "Write", "search the web": "WebSearch", "start a helper": "Agent",
                    "ask the person": "AskUserQuestion", "find more tools": "ToolSearch"},
    "Codex": {"run a command": "exec_command", "look at an image": "view_image", "change part of a file": "apply_patch",
              "write a new file": "apply_patch", "delete a file": "apply_patch", "search the web": "web_search",
              "start a helper": "spawn_agent", "ask the person": "request_user_input", "find more tools": "tool_search"},
}
JOBS = ["run a command", "read a file", "search in files", "find a file", "change part of a file", "write a new file",
        "delete a file", "look at an image", "search the web", "start a helper", "ask the person", "find more tools"]

SHOP = '''def order_price(total, member):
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
'''
FILES = {"shop.py": SHOP, "README.md": "# Shop\n\nMembers save 10.\n"}


class EditError(Exception):
    pass


def attempt(function, *args, **options):
    """Runs an edit. Returns (new content, None) or (None, the error text)."""
    try:
        return function(*args, **options), None
    except EditError as error:
        return None, str(error)


def call(source, expression):
    """Runs the file and then one expression in it. Only for this lesson's own files. An error comes back as text."""
    scope = {}
    try:
        exec(source, scope)
        return eval(expression, scope)
    except Exception as error:
        return f"{type(error).__name__}: {error}"


def changed(before, after):
    """The lines that differ, for files with the same number of lines."""
    pairs = zip(before.splitlines(), after.splitlines())
    return [(number, old, new) for number, (old, new) in enumerate(pairs, 1) if old != new]


# ---------- Claude Code's way ----------

def replace_once(text, old, new, replace_all=False):
    count = text.count(old) if old else 0
    if count == 0:
        raise EditError("Error: No match found for replacement. Please check your text and try again.")
    if count > 1 and not replace_all:
        raise EditError(f"Error: Found {count} matches for replacement text. Please provide more context to make a unique match.")
    return text.replace(old, new)


# ---------- Codex's way ----------

DASHES, SINGLE, DOUBLE = "\u2010\u2011\u2012\u2013\u2014\u2015\u2212", "\u2018\u2019\u201a\u201b", "\u201c\u201d\u201e\u201f"
SPACES = "\u00a0\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000"
PLAIN = str.maketrans({**dict.fromkeys(DASHES, "-"), **dict.fromkeys(SINGLE, "'"), **dict.fromkeys(DOUBLE, '"'), **dict.fromkeys(SPACES, " ")})
LOOKS = [("exact", lambda line: line), ("ignoring spaces at the end", str.rstrip), ("ignoring spaces on both sides", str.strip),
         ("with plain punctuation", lambda line: line.strip().translate(PLAIN))]


def look_for(lines, wanted, start=0, at_end=False):
    """The first place of `wanted` at or after `start`, and the name of the look that found it. (None, None) if nowhere."""
    if not wanted:
        return start, "exact"
    last = len(lines) - len(wanted)
    if at_end and last >= 0:
        start = max(start, last)
    for name, clean in LOOKS:
        for place in range(start, last + 1):
            if [clean(line) for line in lines[place:place + len(wanted)]] == [clean(line) for line in wanted]:
                return place, name
    return None, None


def parse_patch(patch):
    """A list of steps, one for each file."""
    lines = patch.strip().splitlines()
    if not lines or lines[0].strip() != "*** Begin Patch":
        raise EditError("The first line of the patch must be '*** Begin Patch'")
    if lines[-1].strip() != "*** End Patch":
        raise EditError("The last line of the patch must be '*** End Patch'")
    steps = []
    for line in lines[1:-1]:
        for start, kind in (("*** Add File: ", "add"), ("*** Delete File: ", "delete"), ("*** Update File: ", "update")):
            if line.startswith(start):
                steps.append({"kind": kind, "path": line[len(start):].strip(), "move": None, "text": [], "hunks": []})
                break
        else:
            step = steps[-1] if steps else None
            if step is None or step["kind"] == "delete":
                raise EditError(f"'{line}' is not a valid hunk header")
            if step["kind"] == "add":
                if not line.startswith("+"):
                    raise EditError(f"In a new file every line starts with +. Got: '{line}'")
                step["text"].append(line[1:])
            elif line.startswith("*** Move to: ") and not step["hunks"]:
                step["move"] = line[len("*** Move to: "):].strip()
            elif line == "@@" or line.startswith("@@ "):
                step["hunks"].append({"context": line[3:] or None, "lines": [], "at_end": False})
            elif line == "*** End of File" and step["hunks"]:
                step["hunks"][-1]["at_end"] = True
            elif line[:1] in ("+", "-", " ", ""):
                if not step["hunks"]:
                    step["hunks"].append({"context": None, "lines": [], "at_end": False})
                step["hunks"][-1]["lines"].append((line[:1] or " ", line[1:]))
            else:
                raise EditError(f"A changed line starts with +, - or a space. Got: '{line}'")
    for step in steps:
        if step["kind"] == "update" and not step["hunks"] and not step["move"]:
            raise EditError(f"Update file hunk for path '{step['path']}' is empty")
    return steps


def update(text, path, hunks):
    """The new content of one file. Hunks are searched from top to bottom."""
    lines, position, edits = text.splitlines(), 0, []
    for hunk in hunks:
        if hunk["context"] is not None:
            place, _ = look_for(lines, [hunk["context"]], position)
            if place is None:
                raise EditError(f"Failed to find context '{hunk['context']}' in {path}")
            position = place + 1
        old = [line for sign, line in hunk["lines"] if sign != "+"]
        if not old:
            edits.append((len(lines), 0, [line for _, line in hunk["lines"]]))
            continue
        place, _ = look_for(lines, old, position, hunk["at_end"])
        if place is None:
            raise EditError(f"Failed to find expected lines in {path}:\n" + "\n".join(old))
        now = place
        for sign, line in hunk["lines"]:
            if sign == "+":
                edits.append((now, 0, [line]))             # written as the patch has it
            else:
                if sign == "-":
                    edits.append((now, 1, []))
                now += 1                                   # a context line stays as the file has it
        position = place + len(old)
    out, now = [], 0
    for place, removed, added in sorted(edits, key=lambda edit: edit[0]):
        out += lines[now:place] + added
        now = max(now, place + removed)
    return "\n".join(out + lines[now:]) + "\n"


def apply_patch(files, patch):
    """New contents for all files. Everything is worked out first, so an error leaves `files` as it was."""
    after, seen = dict(files), set()
    for step in parse_patch(patch):
        path = step["path"]
        if path in seen:
            raise EditError(f"multiple operations target {path}")
        seen.add(path)
        if step["kind"] == "add":
            after[path] = "\n".join(step["text"]) + "\n"
            continue
        if path not in files:
            raise EditError(f"Failed to read file to update {path}: No such file or directory")
        text = after.pop(path)
        if step["kind"] == "update":
            after[step["move"] or path] = update(text, path, step["hunks"])
    return after


def patch_for(path, old, new, context=None):
    """A patch that replaces the lines `old` by the lines `new`. Lines that both share at the start or end become context."""
    old, new = old.splitlines(), new.splitlines()
    first = 0
    while first < min(len(old), len(new)) and old[first] == new[first]:
        first += 1
    last = 0
    while last < min(len(old), len(new)) - first and old[-1 - last] == new[-1 - last]:
        last += 1
    body = [f" {line}" for line in old[:first]]
    body += [f"-{line}" for line in old[first:len(old) - last]] + [f"+{line}" for line in new[first:len(new) - last]]
    body += [f" {line}" for line in old[len(old) - last:]]
    head = "@@" if context is None else f"@@ {context}"
    return "\n".join(["*** Begin Patch", f"*** Update File: {path}", head, *body, "*** End Patch"])
