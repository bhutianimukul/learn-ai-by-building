"""Coding agents at work 3: several at once, and where they fail. Split the work, isolate it, merge it one by one.

Run:  python coding-agents-in-parallel.py

Standard library only. NO CODING AGENT RUNS HERE. The five tasks and their results are in code/_lib/split_shop.py and were
written for the lesson, with one clash built in on purpose. The last part repeats the merges with real git worktrees in a
temporary folder. It needs git, and is skipped without it.

The steps, as in the lesson:
  1. plan        which tasks may run at the same time
  2. merge       a three-way merge, file by file
  3. gate        merge one branch at a time, and run every test each time
  4. watch       four warning signs in an agent's log
then two experiments (one shared folder; the order of merging) and two parts of Go deeper: hidden coupling, and the time that
your own review takes.
"""
import ast
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from split_shop import BASE, LOGS, TASKS, failing, files_of, merge3, one_folder, rounds, work_alone

ORDER = list(TASKS)

# ----- before anything: green, and green alone ---------------------------------------------------------------

assert failing(BASE) == []
alone = {name: failing(work_alone(BASE, name)) for name in TASKS}
assert alone == {"euros": [], "shipping": [], "thanks": [], "links": [], "banner": ["test_banner"]}, alone
print("alone, only banner is red (it needs shipping):", alone)

# ----- 1: the plan -------------------------------------------------------------------------------------------


def same_files(a, b):
    return bool(files_of(a) & files_of(b))


plan = rounds(ORDER, same_files)
assert plan == [["euros", "shipping", "links"], ["thanks", "banner"]], plan
print("1. by files:", plan)

# ----- 2: merge ----------------------------------------------------------------------------------------------

merged, conflicts = merge3(BASE, work_alone(BASE, "euros"), work_alone(BASE, "shipping"))
assert (conflicts, failing(merged)) == ([], ["test_shipping"])
_, both = merge3(BASE, work_alone(BASE, "euros"), work_alone(BASE, "thanks"))
assert both == ["shop/receipt.py", "tests/test_receipt.py"]
print("2. euros + shipping: no conflict, and red:", failing(merged), "| euros + thanks: conflicts in", both)

# ----- 3: the gate -------------------------------------------------------------------------------------------


def integrate(names):
    main, notes = BASE, {}
    for name in names:
        merged, conflicts = merge3(BASE, main, work_alone(BASE, name))
        red = [] if conflicts else failing(merged)
        if conflicts or red:
            notes[name] = conflicts or red
        else:
            main, notes[name] = merged, "merged"
    return main, notes


main, notes = integrate(["euros", "shipping", "links", "thanks"])
assert notes == {"euros": "merged", "shipping": ["test_shipping"], "links": "merged", "thanks": both} and failing(main) == []
print("3.", notes)

# ----- 4: warning signs --------------------------------------------------------------------------------------


def watch(log, mine):
    flags, tested, last_error, repeats = [], False, None, 0
    for what, detail in log:
        if what == "edit":
            tested = False
            if detail not in mine:
                flags.append(f"outside its files: {detail}")
            if last_error and detail.startswith("tests/"):
                flags.append(f"changed a test while red: {detail}")
        elif what == "test":
            tested = True
            passed = detail.endswith("passed")
            repeats = 0 if passed else repeats + 1 if detail == last_error else 1
            last_error = None if passed else detail
            if repeats == 3:
                flags.append(f"same error 3 times: {detail}")
        elif what == "done" and not tested:
            flags.append("says done, and the last edit was never tested")
    return flags


seen = {name: watch(log, files_of(name)) for name, log in LOGS.items()}
assert seen == {"euros": [], "shipping": ["same error 3 times: NameError: total", "outside its files: shop/price.py"],
                "links": ["says done, and the last edit was never tested"], "thanks": ["changed a test while red: tests/test_receipt.py"]}, seen
print("4.", seen)

# ----- experiments -------------------------------------------------------------------------------------------


def show(files):
    space = {}
    for path in sorted(files):
        exec(compile(files[path], path, "exec"), space)
    return space["receipt"]([2000, 3000])


folder = one_folder(["euros", "thanks"])
assert failing(folder) == [] and show(folder) == "Total: 50.0 cents\nThank you!"
assert failing(one_folder(["thanks", "euros"])) == [] and show(one_folder(["thanks", "euros"])) == "Total: 50.00 euros"
print("experiment 1: one folder, all green, and the receipt says", repr(show(folder)))
assert integrate(["shipping", "euros"])[1] == {"shipping": "merged", "euros": ["test_shipping"]}
print("experiment 2: shipping first, then euros:", integrate(["shipping", "euros"])[1])

# ----- go deeper: hidden coupling, and your review -----------------------------------------------------------


def changes(name):
    """Functions that exist today and that this task rewrites."""
    out = set()
    for path, new in TASKS[name]["files"].items():
        if path in BASE and not path.startswith("tests/"):
            old = {f.name: ast.dump(f) for f in ast.walk(ast.parse(BASE[path])) if isinstance(f, ast.FunctionDef)}
            out |= {f.name for f in ast.walk(ast.parse(new)) if isinstance(f, ast.FunctionDef) and f.name in old and ast.dump(f) != old[f.name]}
    return out


def calls(name):
    """Functions that the files of this task call."""
    return {n.func.id for source in TASKS[name]["files"].values() for n in ast.walk(ast.parse(source))
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)}


def coupled(a, b):
    return same_files(a, b) or bool(changes(a) & calls(b)) or bool(changes(b) & calls(a))


better = rounds(ORDER, coupled)
assert better == [["euros", "links"], ["shipping", "thanks"], ["banner"]], better
print("by files and calls:", better)


def finish(tasks, agents, work, review):
    """Minutes until every task is reviewed. An agent takes a new task when you have reviewed its last one."""
    free, you = [0] * agents, 0
    for _ in range(tasks):
        agent = free.index(min(free))
        ready = free[agent] + work
        you = max(ready, you) + review
        free[agent] = you
    return you


times = {n: finish(12, n, 30, 10) for n in (1, 2, 3, 4, 8, 12)}
print("12 tasks, 30 minutes of work, 10 of review:", times)
assert times == {1: 480, 2: 250, 3: 180, 4: 150, 8: 150, 12: 150}, times
slow = {n: finish(12, n, 30, 20) for n in (1, 2, 3, 4, 8)}
print("the same with 20 minutes of review:", slow)
assert slow == {1: 600, 2: 320, 3: 270, 4: 270, 8: 270}, slow

# ----- the same merges with real git -------------------------------------------------------------------------

if not shutil.which("git"):
    print("git was not found: the last part is skipped")
else:
    with tempfile.TemporaryDirectory() as top:
        repo = Path(top) / "shop"
        env = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")}, "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"}

        def git(*words, at=repo):
            who = ["-c", "user.name=lesson", "-c", "user.email=lesson@example.invalid"]
            return subprocess.run(["git", *who, *words], cwd=at, env=env, capture_output=True, text=True)

        def write(folder, files):
            for path, source in files.items():
                (folder / path).parent.mkdir(parents=True, exist_ok=True)
                (folder / path).write_text(source, encoding="utf-8")

        def tree(folder):
            return {str(p.relative_to(folder).as_posix()): p.read_text(encoding="utf-8") for p in sorted(folder.rglob("*.py"))}

        repo.mkdir()
        git("init", "-b", "main")
        write(repo, BASE)
        (repo / ".gitignore").write_text(".env\n", encoding="utf-8")
        (repo / ".env").write_text("PORT=8000\n", encoding="utf-8")
        git("add", ".")
        git("commit", "-m", "start")
        for name in ("euros", "shipping", "links", "thanks"):
            place = Path(top) / name
            assert git("worktree", "add", str(place), "-b", name).returncode == 0
            assert not (place / ".env").exists()          # an ignored file does not come along
            write(place, TASKS[name]["files"])
            git("add", ".", at=place)
            git("commit", "-m", name, at=place)
            assert failing(tree(place)) == []             # green alone
        assert tree(repo) == BASE                         # the main folder did not move
        assert git("worktree", "add", str(Path(top) / "second"), "euros").returncode != 0     # one branch, one place
        assert git("merge", "--no-edit", "euros").returncode == 0
        assert git("merge", "--no-edit", "shipping").returncode == 0 and failing(tree(repo)) == ["test_shipping"]
        git("reset", "--hard", "HEAD~1")
        assert git("merge", "--no-edit", "links").returncode == 0 and failing(tree(repo)) == []
        clash = git("merge", "--no-edit", "thanks")
        unmerged = git("diff", "--name-only", "--diff-filter=U").stdout.split()
        assert clash.returncode == 1 and unmerged == ["shop/receipt.py", "tests/test_receipt.py"], (clash, unmerged)
        print("real git:", git("--version").stdout.strip(), "| shipping merged without a conflict and turned main red | thanks: conflicts in", unmerged)
print("all checks passed")
