"""Coding agents at work 2: reviewing their code.

Run:  python coding-agents-reviewing.py      (standard library only, no key, nothing is sent)

Five small pull requests from code/_lib/five_changes.py. They were made for the lesson, each with one bug planted on
purpose. No coding agent's run produced them. All five are green with their own tests.
"""
import ast
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from five_changes import (CHANGES, CI_DIFF, EMAIL, REPORT, Bank, app_of, diff_of, is_test, lines_run, repaired,
                          run_tests)


# ----- 1. what to read first -----

def reading_order(diff):
    """[(path, added, removed)] in the order in which to read them."""
    counts = {}
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
            counts[path] = [0, 0]
        elif line.startswith("--- "):
            continue
        elif line.startswith("+"):
            counts[path][0] += 1
        elif line.startswith("-"):
            counts[path][1] += 1

    def place(row):
        path, added, removed = row
        group = 0 if path.startswith(".github/") else 1 if is_test(path) else 2
        return (group, -(added + removed))
    return sorted([(path, a, r) for path, (a, r) in counts.items()], key=place)


# ----- 2. did the check get weaker? -----

LOOSER = ("skip", "xfail", "|| true", "continue-on-error")


def weakened(diff):
    """Lines that make the tests or the pipeline check less."""
    flags = []
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
            guards = is_test(path) or path.startswith(".github/")
        elif line.startswith("--- ") or line.startswith("@@"):
            continue
        elif guards and line.startswith("-") and "assert" in line:
            flags.append(f"{path}: removed {line[1:].strip()}")
        elif guards and line.startswith("+") and any(word in line for word in LOOSER):
            flags.append(f"{path}: added {line[1:].strip()}")
    return flags


print("1 and 2. Reading order, and what got weaker")
for name, change in CHANGES.items():
    diff = diff_of(change)
    print(f"   {name:9} {[p for p, _, _ in reading_order(diff)]}  {weakened(diff) or ''}")
assert [name for name, change in CHANGES.items() if weakened(diff_of(change))] == ["rounding"]
assert len(weakened(CI_DIFF)) == 2 and reading_order(CI_DIFF)[0][0].startswith(".github/")


# ----- 3. prove it with one input -----

def paging(app):
    orders = list(range(25))
    pages = range(1, app["page_count"](orders) + 1)
    return [o for page in pages for o in app["list_orders"](orders, page)] == orders


def rounding(app):
    return app["total_cents"]([33, 33, 33]) == 120                    # the exact test that the change removed


def refund(app):
    order = {"paid": 500}
    try:
        app["refund"]({"role": "customer"}, order)
    except PermissionError:
        pass
    return order["paid"] == 500


def retry(app):
    bank = Bank(["reply lost"])
    app["charge"](bank, "card-1", 500)
    return bank.taken == 500


def cache(app):
    item, rates = {"id": 7, "cents": 1000}, {"EUR": 100, "USD": 110}
    return all(app["price"](item, currency, rates) == 10 * rates[currency] for currency in ("EUR", "USD"))


print("\n3. One proof each")
for proof in (paging, rounding, refund, retry, cache):
    name = proof.__name__
    on_change, on_repair = proof(app_of(CHANGES[name]["after"])), proof(app_of(repaired(name)))
    print(f"   {name:9} the change: {'right' if on_change else 'WRONG'}   the repair: {'right' if on_repair else 'WRONG'}")
    assert not on_change and on_repair
    assert not run_tests(repaired(name), CHANGES[name]["after"])
bank = Bank(["reply lost"])
app_of(CHANGES["retry"]["after"])["charge"](bank, "card-1", 500)
assert bank.taken == 1000


# ----- 4. from findings to a decision -----

def decide(findings):
    """(decision, what blocks, what to ask, notes)"""
    blocks = [f["what"] for f in findings if f["kind"] == "important" and f["proof"]]
    ask = [f["what"] for f in findings if f["kind"] == "important" and not f["proof"]]
    notes = [f["what"] for f in findings if f["kind"] != "important"]
    return "request changes" if blocks else "ask first" if ask else "approve", blocks, ask, notes


assert decide([{"what": "n", "kind": "nit", "proof": "x"}])[0] == "approve"
assert decide([{"what": "q", "kind": "important", "proof": None}])[0] == "ask first"
assert decide([{"what": "i", "kind": "important", "proof": "x"}])[0] == "request changes"


# ----- Experiments: trust the tick, and the new tests on the old code -----

green = [n for n, c in CHANGES.items() if not run_tests(c["after"], c["after"])]
red_before = [n for n, c in CHANGES.items() if run_tests(c["before"], c["before"])]
shows_nothing = [n for n, c in CHANGES.items() if not run_tests(c["before"], c["after"])]
print("\nGreen after the change:", len(green), "of 5. Red before it:", red_before)
print("New tests that are green on the old code too:", shows_nothing)
assert len(green) == 5 and red_before == ["rounding"] and shows_nothing == ["rounding", "cache"]


# ----- Go deeper: new lines that nothing ran, and the callers outside the diff -----

def added_lines(diff):
    """{(path, line number in the new file): text} for every added line."""
    found, path, number = {}, None, 0
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
        elif line.startswith("--- "):
            continue
        elif line.startswith("@@"):
            number = int(re.search(r"\+(\d+)", line)[1])
        elif line.startswith("+"):
            found[path, number] = line[1:]
            number += 1
        elif line.startswith(" "):
            number += 1
    return found


def untested(change):
    ran = lines_run(change["after"])
    return [text.strip() for (path, number), text in added_lines(diff_of(change)).items()
            if (path, number) not in ran and not is_test(path) and text.strip() and '"""' not in text]


missed = {name: untested(change) for name, change in CHANGES.items()}
print("\nNew lines that no test ran:", missed)
assert missed == {"paging": [], "rounding": [], "refund": [], "retry": ["raise"], "cache": []}


def callers(files, name):
    """[(path, line number)] of every simple call to `name`."""
    return [(path, node.lineno) for path, source in files.items() for node in ast.walk(ast.parse(source))
            if isinstance(node, ast.Call) and getattr(node.func, "id", None) == name]


shop = {"shop/report.py": REPORT, "shop/email.py": EMAIL}
reports = [app_of({**CHANGES["paging"][v], **shop})["daily_report"](list(range(25))) for v in ("before", "after")]
print("Callers of list_orders:", callers(shop, "list_orders"), "| the report before and after:", reports)
assert callers(shop, "list_orders") == [("shop/report.py", 3)] and reports == ["25 orders today", "10 orders today"]
print("\nAll numbers of the lesson hold.")
