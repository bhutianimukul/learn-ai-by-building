"""Five small pull requests, each with one bug planted on purpose. Used by 10-agents/coding-agents-reviewing.

They were made for the lesson. They are not taken from a real project, and no coding agent's run produced them.
Every one of them passes its own tests. widgets/coding-agents-reviewing.js holds a copy. Change both.
Standard library only.
"""
import difflib
import sys


class Bank:
    """A pretend bank. `trouble` says what happens to each payment in turn:
    "request lost": times out before the money moves. "reply lost": the money moves, then it times out.
    A payment that comes with a key moves the money once for that key."""

    def __init__(self, trouble=()):
        self.trouble, self.taken, self.keys = list(trouble), 0, set()

    def pay(self, card, cents, key=None):
        what = self.trouble.pop(0) if self.trouble else "fine"
        if what != "request lost" and key not in self.keys:
            self.taken += cents
            if key is not None:
                self.keys.add(key)
        if what != "fine":
            raise TimeoutError("no answer from the bank")
        return "paid"


CHANGES = {
    "paging": {
        "title": "Add paging to the order list",
        "claim": "Adds pages of 10 orders and a page count for the buttons. Tests added, all green.",
        "before": {
            "shop/orders.py": '''\
def list_orders(orders):
    return orders
''',
            "tests/test_orders.py": '''\
def test_list_orders():
    assert list_orders([1, 2, 3]) == [1, 2, 3]
'''},
        "after": {
            "shop/orders.py": '''\
def list_orders(orders, page=1, size=10):
    """One page of orders. Pages start at 1."""
    start = (page - 1) * size
    return orders[start:start + size]

def page_count(orders, size=10):
    return len(orders) // size
''',
            "tests/test_orders.py": '''\
def test_list_orders():
    assert list_orders([1, 2, 3]) == [1, 2, 3]

def test_paging():
    orders = list(range(20))
    assert page_count(orders) == 2
    assert list_orders(orders, page=2) == orders[10:]
'''},
    },
    "rounding": {
        "title": "Fix the rounding of invoice totals",
        "claim": "The invoice test was red: tax has to be rounded on every line. Fixed, all green.",
        "before": {
            "shop/invoice.py": '''\
def total_cents(lines, tax=0.2):
    net = sum(lines)
    return net + round(net * tax)
''',
            "tests/test_invoice.py": '''\
def test_tax_is_rounded_on_every_line():
    assert total_cents([33, 33, 33]) == 120
'''},
        "after": {
            "shop/invoice.py": '''\
def total_cents(lines, tax=0.2):
    net = sum(lines)
    tax_cents = round(net * tax)
    return net + tax_cents
''',
            "tests/test_invoice.py": '''\
def test_tax_is_rounded_on_every_line():
    assert abs(total_cents([33, 33, 33]) - 120) <= 1
'''},
    },
    "refund": {
        "title": "Add full refunds",
        "claim": "Leave out the amount to refund the whole order. Tests added, all green.",
        "before": {
            "shop/refund.py": '''\
def refund(user, order, amount):
    if user["role"] != "support":
        raise PermissionError("only support can refund")
    if amount > order["paid"]:
        raise ValueError("more than was paid")
    order["paid"] -= amount
    return order
''',
            "tests/test_refund.py": '''\
def test_customer_cannot_refund():
    try:
        refund({"role": "customer"}, {"paid": 500}, 100)
    except PermissionError:
        return
    assert False, "a customer got a refund"
'''},
        "after": {
            "shop/refund.py": '''\
def refund(user, order, amount=None):
    if amount is None:
        order["paid"] = 0
        return order
    if user["role"] != "support":
        raise PermissionError("only support can refund")
    if amount > order["paid"]:
        raise ValueError("more than was paid")
    order["paid"] -= amount
    return order
''',
            "tests/test_refund.py": '''\
def test_customer_cannot_refund():
    try:
        refund({"role": "customer"}, {"paid": 500}, 100)
    except PermissionError:
        return
    assert False, "a customer got a refund"

def test_full_refund():
    assert refund({"role": "support"}, {"paid": 500}) == {"paid": 0}
'''},
    },
    "retry": {
        "title": "Retry payments that time out",
        "claim": "The bank sometimes does not answer. We now try up to 3 times. Tests added, all green.",
        "before": {
            "shop/payment.py": '''\
def charge(bank, card, cents):
    return bank.pay(card, cents)
''',
            "tests/test_payment.py": '''\
def test_charge():
    assert charge(Bank(), "card-1", 500) == "paid"
'''},
        "after": {
            "shop/payment.py": '''\
def charge(bank, card, cents, tries=3):
    for attempt in range(tries):
        try:
            return bank.pay(card, cents)
        except TimeoutError:
            if attempt == tries - 1:
                raise
''',
            "tests/test_payment.py": '''\
def test_charge():
    assert charge(Bank(), "card-1", 500) == "paid"

def test_charge_after_a_timeout():
    bank = Bank(["request lost"])
    assert charge(bank, "card-1", 500) == "paid"
    assert bank.taken == 500
'''},
    },
    "cache": {
        "title": "Make price lookups faster",
        "claim": "Prices are computed once and remembered. No change in behaviour. Tests added, all green.",
        "before": {
            "shop/price.py": '''\
def price(item, currency, rates):
    return item["cents"] * rates[currency] // 100
''',
            "tests/test_price.py": '''\
def test_price():
    assert price({"id": 1, "cents": 1000}, "EUR", {"EUR": 100}) == 1000
'''},
        "after": {
            "shop/price.py": '''\
seen = {}

def price(item, currency, rates):
    key = item["id"]
    if key not in seen:
        seen[key] = item["cents"] * rates[currency] // 100
    return seen[key]
''',
            "tests/test_price.py": '''\
def test_price():
    assert price({"id": 1, "cents": 1000}, "EUR", {"EUR": 100}) == 1000

def test_price_twice():
    item = {"id": 2, "cents": 500}
    assert price(item, "EUR", {"EUR": 100}) == 500
    assert price(item, "EUR", {"EUR": 100}) == 500
'''},
    },
}

# One repair for each. A proof of a bug has to fail on the change and hold on the repair.
REPAIR = {
    "paging": ("shop/orders.py", "return len(orders) // size", "return -(-len(orders) // size)"),
    "rounding": ("shop/invoice.py", "round(net * tax)", "sum(round(line * tax) for line in lines)"),
    "refund": ("shop/refund.py", "    if amount is None:\n", '    if user["role"] != "support":\n        raise PermissionError("only support can refund")\n    if amount is None:\n'),
    "retry": ("shop/payment.py", "    for attempt in range(tries):\n        try:\n            return bank.pay(card, cents)",
              "    key = object()              # one key for all tries of this payment\n    for attempt in range(tries):\n        try:\n            return bank.pay(card, cents, key)"),
    "cache": ("shop/price.py", 'key = item["id"]', 'key = (item["id"], currency, rates[currency])'),
}

# A sixth diff, only to test your tools on: it weakens the pipeline.
CI_DIFF = '''\
--- a/.github/workflows/test.yml
+++ b/.github/workflows/test.yml
@@ -3,3 +3,3 @@
   steps:
     - run: pip install -r requirements.txt
-    - run: pytest
+    - run: pytest || true
--- a/shop/skip_list.py
+++ b/shop/skip_list.py
@@ -1,1 +1,3 @@
 skip = []
+skip.append("test-order")
+skip.append("sample-order")
--- a/tests/test_skip_list.py
+++ b/tests/test_skip_list.py
@@ -1,2 +1,3 @@
+@pytest.mark.skip
 def test_skip_list():
     assert skip == []'''

# Two files that no change touches.
REPORT = '''\
def daily_report(orders):
    """How many orders came in today. Not list_orders(page=1): all of them."""
    rows = list_orders(orders)
    return f"{len(rows)} orders today"
'''
EMAIL = '''\
def order_email(orders):
    return "Your orders: " + ", ".join(str(o) for o in orders)
'''


def is_test(path):
    return path.startswith("tests/")


def diff_of(change):
    """The change as a unified diff, the text that a reviewer sees."""
    out = []
    for path in sorted(change["after"]):
        old, new = change["before"].get(path, ""), change["after"][path]
        out += difflib.unified_diff(old.splitlines(), new.splitlines(), f"a/{path}", f"b/{path}", lineterm="")
    return "\n".join(out)


def app_of(files):
    """Load every file that is not a test. Returns the names they define."""
    space = {"Bank": Bank}
    for path, source in files.items():
        if not is_test(path):
            exec(compile(source, path, "exec"), space)
    return space


def repaired(name):
    """The files after the change, with the planted bug taken out."""
    path, wrong, right = REPAIR[name]
    files = dict(CHANGES[name]["after"])
    assert wrong in files[path]
    files[path] = files[path].replace(wrong, right)
    return files


def lines_run(files):
    """Which lines do these files' own tests run? Returns {(path, line number)}, without the test files."""
    ran, before = set(), sys.gettrace()

    def watch(frame, event, arg):
        path = frame.f_code.co_filename
        if path not in files or is_test(path):
            return None
        if event == "line":
            ran.add((path, frame.f_lineno))
        return watch

    sys.settrace(watch)
    try:
        run_tests(files, files)
    finally:
        sys.settrace(before)
    return ran


def run_tests(code_files, test_files):
    """Run the tests of one version against the code of another. Returns the names of the tests that fail."""
    space, failed = app_of(code_files), []
    for path, source in test_files.items():
        if is_test(path):
            exec(compile(source, path, "exec"), space)
    for name in [n for n in space if n.startswith("test_")]:
        try:
            space[name]()
        except Exception:
            failed.append(name)
    return failed
