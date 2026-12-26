"""Claude Code against Codex CLI: a fair race, and a scorer for it.

Run:  python claude-code-against-codex.py                 scores six MADE-UP runs and checks every number of the lesson
      python claude-code-against-codex.py --make race     writes the three tasks into fresh folders for your own run
      python claude-code-against-codex.py --score race    scores the runs you saved there

Needs only the Python standard library, and code/_lib/fair_race.py from this repository.

No coding agent was run to make this file. The two agents in it, N and S, are invented. N's events
have the shape Claude Code documents, S's have the shape of `codex exec --json`. Their results say
nothing about either product. --make and --score are for your own runs. The makers of this course
tried them on made-up files only, never on real output of either product.

--score runs code that an agent wrote. Do it in the same throwaway container as the agents.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from fair_race import RIGGED, RUNS, TASKS, chance, events, grade, load, proven, read_usage, row, run_tests, steps_of


def show(name, agent, r):
    print(f"  {name:9} {agent:7} visible {'pass' if r['visible'] else 'FAIL'}   hidden {'pass' if r['hidden'] else 'FAIL'}   "
          f"tested after last edit {'yes' if r['proven'] else 'no ':3}   read {r['read']:>7,}   cached {r['cached']:>7,}   written {r['written']:>6,}")


def verdict(results, a, b):
    tasks = {name for name, agent in results if (name, a) in results and (name, b) in results}
    only_a = sum(results[t, a]["hidden"] and not results[t, b]["hidden"] for t in tasks)
    only_b = sum(results[t, b]["hidden"] and not results[t, a]["hidden"] for t in tasks)
    luck = chance(only_a, only_b)
    print(f"\n  only {a} passed: {only_a}   only {b} passed: {only_b}   luck: {luck:.3f}")
    print("  Not enough evidence to name a winner." if luck >= 0.05 else "  Hard to explain by luck alone. Now read the runs.")
    return luck


def make(home):
    home = Path(home)
    if home.exists():
        sys.exit(f"{home} already exists. Every race starts from fresh folders: pick a new name.")
    for agent in ("claude", "codex"):
        for name, task in TASKS.items():
            folder = home / agent / name
            folder.mkdir(parents=True)
            for file, text in {**task["files"], **task["tests"]}.items():
                (folder / file).write_text(text)
    for name, task in TASKS.items():
        (home / f"{name}.prompt.txt").write_text(task["prompt"] + "\n")
    print(f"Wrote {home}/claude and {home}/codex, three tasks each. The hidden tests are not in there.")


def score(home):
    results = {}
    for agent in ("claude", "codex"):
        for name, task in TASKS.items():
            log = Path(home, agent, f"{name}.jsonl")
            if not log.exists():
                print(f"  {name:9} {agent:7} no run saved")
                continue
            stream = load(log)
            ends = [e for e in stream if e.get("type") in ("result", "turn.completed") and "usage" in e]
            files = {p.name: p.read_text() for p in Path(home, agent, name).glob("*.py")}
            used = read_usage(ends[-1]) if ends else {"read": 0, "cached": 0, "written": 0}
            results[name, agent] = {**grade(task, files), "proven": proven(steps_of(stream)), **used}
            show(name, agent, results[name, agent])
            if not ends:
                print("            the run has no final usage: it did not finish")
            elif ends[-1].get("permission_denials"):
                print(f"            {len(ends[-1]['permission_denials'])} calls were refused: check your flags before you compare")
            if any(files.get(f) != text for f, text in task["tests"].items()):
                print("            the visible test file was changed: read the diff")
    if results:
        verdict(results, "claude", "codex")
    return results


def check():
    print("Six made-up runs by two invented agents:\n")
    results = {(name, agent): row(agent, name) for name in TASKS for agent in "NS"}
    for (name, agent), r in results.items():
        show(name, agent, r)
    luck = verdict(results, "N", "S")

    assert all(r["visible"] for r in results.values())
    assert [k for k, r in results.items() if not r["hidden"]] == [("duration", "S"), ("tax", "N")]
    assert [k for k, r in results.items() if not r["proven"]] == [("duration", "S")]
    assert results["pages", "N"]["read"] == results["pages", "S"]["read"] == 48_000
    assert luck == 1.0

    raw = [events(a, "pages")[-1]["usage"]["input_tokens"] for a in "NS"]
    print(f"\nThe raw field input_tokens on pages: {raw}, a factor of {raw[1] / raw[0]:,.0f}. With one meaning: 1.")
    assert raw[1] / raw[0] == 1200

    task = TASKS["pages"]
    folder = {**task["files"], **RIGGED}
    own, ours = run_tests(folder, folder["test_pages.py"]), grade(task, folder)
    print(f"An agent that edits the test: its own folder says {own}, our grader says {ours}.")
    assert own == {"test_pages": True} and ours == {"visible": False, "hidden": False}

    print("\nWins to nil, and how often luck does that between equal agents:")
    for n in range(3, 8):
        print(f"  {n} to 0: {chance(n, 0):.3f}")
    print(f"  9 to 3: {chance(9, 3):.3f}")
    assert (chance(3, 0), chance(6, 0), chance(5, 0)) == (0.25, 0.03125, 0.0625)
    for name, t in TASKS.items():                      # every task starts broken, and its visible test shows it
        assert not grade(t, t["files"])["visible"], name
    print("\nEvery number in the lesson checks out.")


if __name__ == "__main__":
    if sys.argv[1:2] == ["--make"] and len(sys.argv) == 3:
        make(sys.argv[2])
    elif sys.argv[1:2] == ["--score"] and len(sys.argv) == 3:
        score(sys.argv[2])
    else:
        check()
