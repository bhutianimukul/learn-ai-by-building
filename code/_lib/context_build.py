# Supplied for the lesson "How the context is assembled" (13-inside-claude-codex/how-context-is-assembled).
#
# It rebuilds the opening of a coding agent's first request from a small folder. It does NOT run Codex or Claude Code.
#
#   Codex rules        read in openai/codex at commit f8cc658d4616a071489aa0d2d67a04b57cb20412 (25 December 2026):
#                      core/src/agents_md.rs, core/src/client.rs, core/src/session/mod.rs, core/src/session/world_state.rs,
#                      core/src/context/user_instructions.rs, core/src/context/world_state/agents_md.rs
#   Claude Code rules  read in its public docs on 26 December 2026: "How Claude remembers your project"
#   every text         in the folder is written by us. BASE stands for the vendor's instructions, which are not here
#
# Left out on purpose: several environments, untrusted projects (Codex then loads no project file), fallback file names,
# skills, plugins, modes, rules with paths, imports, auto memory. Paths are relative to the repository's root, "" is the
# root itself, and the repository's root is where both walks begin. Claude Code really looks above it too.
# Standard library only.

LIMIT = 32 * 1024                                     # Codex: project_doc_max_bytes, 32 KiB unless you change it
SEPARATOR = "\n\n--- project-doc ---\n\n"             # Codex: between your home file and the first project file
REPLACED = "These AGENTS.md instructions replace all previously provided AGENTS.md instructions."     # Codex, word for word

BASE = "(the vendor's instructions for this model)"
HOME = "- Answer in short sentences."
PERMISSIONS = "<permissions instructions>\nYou may write files in /work/shop. The network is off.\n</permissions instructions>"
PROMPT = "Add a refund endpoint."

REPO = {
    "AGENTS.md": "- Run `make lint` before every commit.\n- Use `make test`.",
    "services/payments/AGENTS.md": "- Old payments rules. Kept for reference.",
    "services/payments/AGENTS.override.md": "- Use `make test-payments`, not `make test`.\n- Never log a card number.",
    "services/payments/refund.py": "def refund(order):\n    ...\n",
    "services/search/AGENTS.md": "- Rebuild the index after a schema change.",
}

CLAUDE_REPO = {
    "CLAUDE.md": "- Run `make lint` before every commit.",
    "services/payments/CLAUDE.md": "- Use `make test-payments`.",
    "services/payments/CLAUDE.local.md": "- My sandbox is on port 8081.",
    "services/payments/tests/CLAUDE.md": "- Never call the real bank.",
    "services/search/CLAUDE.md": "- Rebuild the index after a schema change.",
}


def size(text):
    return len(text.encode("utf-8"))


def folders(cwd):
    """From the root down to the folder you started in: folders("a/b") is ["", "a", "a/b"]."""
    parts = cwd.split("/") if cwd else []
    return ["/".join(parts[:n]) for n in range(len(parts) + 1)]


def join(folder, name):
    return f"{folder}/{name}" if folder else name


# ---------- Codex ----------

def codex_files(files, cwd):
    """At most one file for each folder, from the root down. The override wins."""
    found = []
    for folder in folders(cwd):
        for name in ("AGENTS.override.md", "AGENTS.md"):
            path = join(folder, name)
            if path in files:
                found.append(path)
                break
    return found


def load(files, paths, limit=LIMIT):
    """Read the files in order until the budget is used up. Returns [(path, text)]."""
    loaded, room = [], limit
    for path in paths:
        text = files[path].encode("utf-8")[:room].decode("utf-8", "replace")
        if text.strip():
            loaded.append((path, text))
            room -= size(text)
    return loaded


def codex_doc(home, loaded):
    """The home file, then the project files, as one text."""
    project = "\n\n".join(text for _, text in loaded)
    return SEPARATOR.join(part for part in (home, project) if part)


def wrap(doc, cwd):
    folder = join("/work/shop", cwd) if cwd else "/work/shop"
    return f"# AGENTS.md instructions for {folder}\n\n<INSTRUCTIONS>\n{doc}\n</INSTRUCTIONS>"


def environment(cwd):
    folder = join("/work/shop", cwd) if cwd else "/work/shop"
    return f"<environment_context>\n  <cwd>{folder}</cwd>\n  <shell>zsh</shell>\n</environment_context>"


def codex_input(base, developer, doc, cwd, prompt):
    """The `input` list of the first request. Each message is (role, [parts])."""
    return [
        ("developer", [base]),
        ("developer", developer),
        ("user", [wrap(doc, cwd), environment(cwd)]),
        ("user", [prompt]),
    ]


# ---------- Claude Code ----------

def claude_files(files, cwd):
    """Loaded at launch, in this order. AGENTS.md only when no CLAUDE file is on the way down."""
    found = [join(folder, name) for folder in folders(cwd) for name in ("CLAUDE.md", "CLAUDE.local.md")
             if join(folder, name) in files]
    if found:
        return found
    return [join(folder, "AGENTS.md") for folder in folders(cwd) if join(folder, "AGENTS.md") in files]


def claude_later(files, cwd):
    """CLAUDE files below the start folder. Each loads when Claude first works with a file in its folder."""
    below = f"{cwd}/" if cwd else ""
    at_launch = claude_files(files, cwd)
    return [p for p in files if p.startswith(below) and p.rsplit("/", 1)[-1] in ("CLAUDE.md", "CLAUDE.local.md")
            and p not in at_launch]
