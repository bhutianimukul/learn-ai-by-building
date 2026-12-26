"""How the context is assembled: from a folder to the opening of a coding agent's first request.

Run:  python how-context-is-assembled.py                       the lesson's small folder
      python how-context-is-assembled.py /path/to/repo a/b     which instruction files lie on the way from the
                                                               repository's root down to a/b, for both agents.
                                                               Prints names and sizes, never the texts

Needs only the Python standard library, and code/_lib/context_build.py from this repository.

This is OUR assembler, not Codex and not Claude Code. The makers of this course ran neither for it. The
rules for Codex were read in its public source at commit f8cc658 (25 December 2026), the rules for Claude
Code in its docs on 26 December 2026. Both can change with any release. context_build.py says what is left out.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. Codex: at most one file for each folder, from the root down
  2. a budget in bytes for all of them together
  3. the messages, with their roles
  4. Claude Code: both CLAUDE files, and AGENTS.md only without them
  5. a root file that eats the budget
  6. one private file that switches the team's rules off
  7. an empty override: in a project folder and at home
  8. a rule changes: append, do not replace
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from context_build import (BASE, CLAUDE_REPO, HOME, LIMIT, PERMISSIONS, PROMPT, REPLACED, REPO, claude_files, claude_later,
                           codex_doc, codex_files, codex_input, folders, join, load, size, wrap)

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


def update(history, old_doc, new_doc, cwd):
    if new_doc == old_doc:
        return history
    return history + [("user", [wrap(REPLACED + "\n\n" + new_doc, cwd)])]


def title(text):
    print(f"\n----- {text}")


def inspect(root, cwd):
    """The two walks over a real repository. Only the instruction files on the way are opened."""
    root = Path(root)
    names = (*NAMES, "CLAUDE.md", "CLAUDE.local.md")
    files = {join(f, n): (root / f / n).read_text(encoding="utf-8", errors="replace")
             for f in folders(cwd.strip("/")) for n in names if (root / f / n).is_file()}
    loaded = dict(load(files, codex_files(files, cwd.strip("/"))))
    for path in codex_files(files, cwd.strip("/")):
        print(f"Codex        {path}: {size(loaded.get(path, '')):,} of {size(files[path]):,} bytes")
    for path in claude_files(files, cwd.strip("/")):
        print(f"Claude Code  {path}: {size(files[path]):,} bytes")
    if not files:
        print("No instruction file on the way.")


def main():
    cwd = "services/payments"
    title("1. which files Codex reads")
    for start in ("", "services/search", cwd):
        print(f"start in {start or 'the root':18} {codex_files(REPO, start)}")
    paths = codex_files(REPO, cwd)
    assert paths == ["AGENTS.md", "services/payments/AGENTS.override.md"] and codex_files(REPO, "") == ["AGENTS.md"]

    title("2. the budget")
    for limit in (LIMIT, 100, 57):
        print(f"limit {limit:6,}:", [(p, size(t)) for p, t in load(REPO, paths, limit)])
    assert [size(t) for _, t in load(REPO, paths)] == [57, 71] and [size(t) for _, t in load(REPO, paths, 100)] == [57, 43]
    assert len(load(REPO, paths, 57)) == 1

    title("3. the opening")
    opening = codex_input(BASE, [PERMISSIONS], codex_doc(HOME, load(REPO, paths)), cwd, PROMPT)
    for role, parts in opening:
        print(f"===== {role}\n" + "\n".join(parts))
    assert [role for role, _ in opening] == ["developer", "developer", "user", "user"]

    title("4. which files Claude Code reads")
    print("CLAUDE files:", claude_files(CLAUDE_REPO, cwd))
    print("later       :", claude_later(CLAUDE_REPO, cwd))
    print("only AGENTS :", claude_files(REPO, cwd))
    assert len(claude_files(CLAUDE_REPO, cwd)) == 3 and claude_later(CLAUDE_REPO, cwd) == ["services/payments/tests/CLAUDE.md"]
    assert claude_files(REPO, cwd) == ["AGENTS.md", "services/payments/AGENTS.md"]

    title("5. a root file that grew")
    arrives = {}
    for length in (57, 32_700, 33_000):
        near = dict(load({**REPO, "AGENTS.md": ("- One more rule.\n" * 2000)[:length]}, paths)).get(paths[-1], "")
        arrives[length] = size(near)
        print(f"root {length:6,} bytes -> payments rules: {size(near)} of {size(REPO[paths[-1]])} bytes, end {near[-24:]!r}")
    assert arrives == {57: 71, 32_700: 68, 33_000: 0} and 33_000 - LIMIT == 232

    title("6. one private file")
    after = claude_files({**REPO, "CLAUDE.local.md": "- My sandbox is on port 8081."}, cwd)
    print("after:", after)
    assert after == ["CLAUDE.local.md"]

    title("7. an empty override")
    folder = {"AGENTS.override.md": "", "AGENTS.md": "- Never log a card number."}
    print("project:", pick_project(folder), "| home:", pick_home(folder))
    assert pick_project(folder) is None and pick_home(folder)

    title("8. a rule changes in the middle")
    history = codex_input(BASE, [PERMISSIONS], "- Use `make test`.", cwd, PROMPT) + [("assistant", ["Which status should a refund have?"])]
    longer = update(history, "- Use `make test`.", "- Use `make check`.", cwd)
    print(longer[-1][1][0])
    assert longer[:len(history)] == history and len(longer) == len(history) + 1 == 6

    print("\nAll numbers of the lesson hold.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        inspect(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "")
    else:
        main()
