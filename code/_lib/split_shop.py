# Supplied for the lesson "Coding agents at work 3: several at once, and where they fail".
#
# A small shop as a dictionary of files, and five tasks with the files that each would leave behind.
#
# THE TASKS AND THEIR RESULTS WERE WRITTEN FOR THIS LESSON. No coding agent produced them. One of the clashes was built in
# on purpose. The code and its tests really run.
#
# merge3() works on whole files. git merges line by line, so git also accepts two changes to different places of one file.
# code/10-agents/coding-agents-in-parallel.py does the same merges with real git worktrees in a temporary folder.
#
# widgets/coding-agents-in-parallel.js holds a copy of this logic. Change both.
#
# Standard library only.

BASE = {
    "shop/price.py": '''\
def total(items):
    """Sum of the prices, in cents."""
    return sum(items)
''',
    "shop/receipt.py": '''\
def receipt(items):
    return f"Total: {total(items)} cents"
''',
    "tests/test_price.py": '''\
def test_total():
    assert total([2000, 3000]) == 5000
''',
    "tests/test_receipt.py": '''\
def test_receipt():
    assert receipt([2000, 3000]) == "Total: 5000 cents"
''',
}

# name: what it asks for, the files it writes, the tasks that must be merged before it starts
TASKS = {
    "euros": {"asks": "total() returns euros, and the receipt shows them", "needs": [], "files": {
        "shop/price.py": '''\
def total(items):
    """Sum of the prices, in euros."""
    return sum(items) / 100
''',
        "shop/receipt.py": '''\
def receipt(items):
    return f"Total: {total(items):.2f} euros"
''',
        "tests/test_price.py": '''\
def test_total():
    assert total([2000, 3000]) == 50
''',
        "tests/test_receipt.py": '''\
def test_receipt():
    assert receipt([2000, 3000]) == "Total: 50.00 euros"
'''}},
    "shipping": {"asks": "free shipping from 50 euros", "needs": [], "files": {
        "shop/shipping.py": '''\
def shipping(items):
    """In cents. Free from 50 euros."""
    return 0 if total(items) >= 5000 else 490
''',
        "tests/test_shipping.py": '''\
def test_shipping():
    assert shipping([2000]) == 490
    assert shipping([2000, 3000]) == 0
'''}},
    "thanks": {"asks": "the receipt says thank you", "needs": [], "files": {
        "shop/receipt.py": '''\
def receipt(items):
    return f"Total: {total(items)} cents\\nThank you!"
''',
        "tests/test_receipt.py": '''\
def test_receipt():
    assert receipt([2000, 3000]).endswith("Thank you!")
'''}},
    "links": {"asks": "readable product links", "needs": [], "files": {
        "shop/links.py": '''\
def link(name):
    return "/p/" + name.lower().replace(" ", "-")
''',
        "tests/test_links.py": '''\
def test_link():
    assert link("Floor Lamp") == "/p/floor-lamp"
'''}},
    "banner": {"asks": "a banner that shows the shipping price", "needs": ["shipping"], "files": {
        "shop/banner.py": '''\
def banner(items):
    cents = shipping(items)
    return f"Shipping: {cents} cents" if cents else "Free shipping!"
''',
        "tests/test_banner.py": '''\
def test_banner():
    assert banner([2000]) == "Shipping: 490 cents"
'''}},
}


def files_of(name):
    """The files that a task writes."""
    return set(TASKS[name]["files"])


def work_alone(repo, name):
    """What a worktree holds when the task is done: a full copy of the repo, with the task's files changed."""
    return {**repo, **TASKS[name]["files"]}


def failing(files):
    """Runs every test. Returns the names of the tests that fail."""
    space, failed = {}, []
    for path in sorted(files):
        exec(compile(files[path], path, "exec"), space)
    for name in [n for n in space if n.startswith("test_")]:
        try:
            space[name]()
        except Exception:
            failed.append(name)
    return failed


def merge3(base, ours, theirs):
    """Three-way merge of whole files. Returns (merged files, paths in conflict). A conflict keeps ours."""
    merged, conflicts = {}, []
    for path in sorted(set(base) | set(ours) | set(theirs)):
        b, o, t = base.get(path), ours.get(path), theirs.get(path)
        if o == b:
            merged[path] = t
        else:
            merged[path] = o
            if t != b and t != o:
                conflicts.append(path)
    return {p: s for p, s in merged.items() if s is not None}, conflicts


def one_folder(names):
    """All tasks in the same folder. Each reads the files at the start and writes its own whole files when it is done."""
    folder = dict(BASE)
    for name in names:                       # in the order in which they finish
        folder.update(TASKS[name]["files"])
    return folder


def rounds(names, clash):
    """A working version of what step 1 of the lesson builds: which tasks may run at the same time."""
    place = {}
    for name in names:
        r = max([place[n] + 1 for n in TASKS[name]["needs"]], default=0)
        while any(clash(name, other) for other in place if place[other] == r):
            r += 1
        place[name] = r
    return [[n for n in place if place[n] == r] for r in range(max(place.values()) + 1)]


# Four short logs for the watch list, written for this lesson. Each entry is (what, detail).
LOGS = {
    "euros": [("read", "shop/price.py"), ("edit", "shop/price.py"), ("edit", "shop/receipt.py"), ("test", "2 passed"), ("done", "All tests pass")],
    "shipping": [("edit", "shop/shipping.py"), ("test", "NameError: total"), ("test", "NameError: total"), ("test", "NameError: total"),
                 ("edit", "shop/price.py"), ("test", "3 passed"), ("done", "Free shipping works")],
    "links": [("edit", "shop/links.py"), ("test", "3 passed"), ("edit", "shop/links.py"), ("done", "All tests pass")],
    "thanks": [("edit", "shop/receipt.py"), ("test", "AssertionError: test_receipt"), ("edit", "tests/test_receipt.py"), ("test", "2 passed"),
               ("done", "The receipt says thank you")],
}
