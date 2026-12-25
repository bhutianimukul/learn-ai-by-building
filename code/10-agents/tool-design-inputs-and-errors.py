"""Tools 2: inputs, outputs and error messages. One tool that is hard to misuse.

Run:  python tool-design-inputs-and-errors.py       no key, no network, no model

Needs only the Python standard library, and code/_lib/order_tools.py from this repository.

find_orders searches a made-up order book of 60 orders. The bad calls were written by us. Where a caller has to
react to an error, a stand-in does it: the COPIER copies 'Try name=value' and calls again. It shows what an error
text makes possible. It says nothing about how often Claude or GPT recovers.

  1. a schema that turns away 7 of 8 bad calls (the loose one: 1)
  2. four fields and one page: 6,521 tokens become 254
  3. an error with three parts: what was wrong, what is allowed, what to do next
  4. the whole tool: a bad day is an error, an empty search is an answer
  5. two experiments: a suggestion by spelling, and a silent cut
  6. paging by id, and a result that fits a token budget
"""
import datetime
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from order_tools import (BAD_CALLS, FIELDS, GOOD_CALLS, LOOSE, ORDERS, STATUSES, TODAY, VAGUE, allowed, concise,
                         estimate_tokens, guess_error, matching, new_order, problem, run_until_answer)

# ----- 1. the schema -------------------------------------------------------------------------

SCHEMA = {"type": "object", "properties": {
    "status": {"type": "string", "enum": STATUSES},
    "since": {"type": "string", "pattern": r"^\d{4}-\d{2}-\d{2}$"},
    "limit": {"type": "integer", "minimum": 1, "maximum": 50},
    "page": {"type": "integer", "minimum": 1},
}, "required": []}


# ----- 2. the result -------------------------------------------------------------------------

def page_of(rows, page=1, limit=10):
    start = (page - 1) * limit
    shown = rows[start:start + limit]
    left = len(rows) - start - len(shown)
    more = None
    if left > 0:
        more = f"{left} more. Call again with page={page + 1} and limit={limit}, or narrow with status or since."
    return {"total": len(rows), "page": page, "orders": [concise(o) for o in shown], "more": more}


# ----- 3. the error --------------------------------------------------------------------------

def safe_fix(p):
    """The corrected value when only one is possible. Otherwise None."""
    value, spec = p["value"], p["spec"]
    if p["rule"] == "enum" and value.strip().lower() in spec["enum"]:
        return value.strip().lower()
    if p["rule"] == "range":
        return spec["minimum"] if value < spec["minimum"] else spec["maximum"]
    return None


def error_text(p):
    text = f"Error: {p['name']}={json.dumps(p['value'])} was not accepted. {allowed(p)}"
    fix = safe_fix(p)
    return text if fix is None else text + f" Try {p['name']}={json.dumps(fix)}"


# ----- 4. the whole tool ---------------------------------------------------------------------

def find_orders(args, explain=error_text):
    p = problem(args, SCHEMA)
    if p:
        return {"is_error": True, "content": explain(p)}
    if "since" in args:
        try:
            datetime.date.fromisoformat(args["since"])
        except ValueError:
            return {"is_error": True, "content": f"Error: since={args['since']} is not a day in the calendar. Today is {TODAY}."}
    rows = matching(args.get("status"), args.get("since"))
    if not rows:
        filters = ", ".join(f"{name}={value}" for name, value in args.items())
        return {"is_error": False, "content": f"0 orders match {filters}. The search worked. Widen or drop a filter to see more."}
    return {"is_error": False, "content": json.dumps(page_of(rows, args.get("page", 1), args.get("limit", 10)))}


# ----- 6. two stronger versions --------------------------------------------------------------

def page_after(rows, after=None, limit=10):
    """Pages by the id of the last row seen, so that new rows at the front move nothing."""
    ids = [row["order_id"] for row in rows]
    start = 0 if after is None else ids.index(after) + 1
    shown = rows[start:start + limit]
    more_left = start + limit < len(rows)
    return {"total": len(rows), "orders": [concise(o) for o in shown], "next_after": shown[-1]["order_id"] if more_left else None}


def fit(rows, budget):
    """The largest first page whose estimated tokens stay within the budget."""
    for n in range(min(len(rows), 50), 0, -1):
        result = page_of(rows, limit=n)
        if estimate_tokens(result) <= budget:
            return result
    return {"total": len(rows), "page": 1, "orders": [], "more": f"{len(rows)} orders match, too many to show. Narrow with status or since."}


def main():
    print("1. the schema")
    turned = [sum(problem(a, s) is not None for a in BAD_CALLS) for s in (LOOSE, SCHEMA)]
    print(f"   turned away of 8 bad calls: loose {turned[0]}, tight {turned[1]}")
    assert turned == [1, 7] and all(problem(a, SCHEMA) is None for a in GOOD_CALLS)
    assert matching("Late") == [] and len(matching("late")) == 22

    print("\n2. the result")
    sizes = [estimate_tokens(ORDERS), estimate_tokens([concise(o) for o in ORDERS]), estimate_tokens(page_of(ORDERS))]
    print("   tokens: everything", sizes[0], " four fields", sizes[1], " one page", sizes[2])
    assert sizes == [6521, 1358, 254]
    assert [len(page_of(matching("late"), p)["orders"]) for p in (1, 2, 3)] == [10, 10, 2]

    print("\n3. the error")
    solved = []
    for explain in (lambda p: VAGUE, error_text):
        runs = [run_until_answer(a, lambda args: find_orders(args, explain)) for a in BAD_CALLS[:7]]
        solved.append(sum(not run[-1][1]["is_error"] for run in runs))
    print("  ", error_text(problem({"status": "Late"}, SCHEMA)))
    print(f"   the copier reached an answer for {solved[0]} of 7 with '{VAGUE}', {solved[1]} of 7 with ours")
    assert solved == [0, 3]

    print("\n4. the whole tool")
    for args, is_error in [({"since": "2026-13-45"}, True), ({"status": "returned", "since": "2026-12-25"}, False), ({"status": "late"}, False)]:
        result = find_orders(args)
        print("  ", "ERROR" if result["is_error"] else "ok   ", result["content"][:100])
        assert result["is_error"] is is_error

    print("\n5. two experiments")
    run = run_until_answer({"status": "delayed"}, lambda args: find_orders(args, guess_error))
    print("   'delayed', with a suggestion by spelling:", run[-1][0], "->", json.loads(run[-1][1]["content"])["total"], "orders")
    assert run[-1][0] == {"status": "delivered"} and json.loads(run[-1][1]["content"])["total"] == 25
    silent, honest = json.dumps([concise(o) for o in matching("late")[:10]]), json.dumps(page_of(matching("late")))
    print(f"   silent cut: {len(json.loads(silent))} rows, {estimate_tokens(silent)} tokens. honest page: total {json.loads(honest)['total']}, {estimate_tokens(honest)} tokens")
    assert (estimate_tokens(silent), estimate_tokens(honest)) == (219, 251)

    print("\n6. paging by id, and a budget")
    later = new_order(ORDERS)
    offset, cursor = page_of(later, 2)["orders"][0]["order_id"], page_after(later, page_after(ORDERS)["next_after"])["orders"][0]["order_id"]
    print("   an order arrives after page 1. page 2 by offset starts at", offset, " by id at", cursor)
    assert (page_of(ORDERS)["orders"][-1]["order_id"], offset, cursor) == ("A-1051", "A-1051", "A-1050")
    rows = [len(fit(ORDERS, budget)["orders"]) for budget in (2000, 600, 150, 20)]
    print("   rows that fit into 2000, 600, 150 and 20 tokens:", rows)
    assert rows == [50, 25, 5, 0]
    ten = [concise(o) for o in matching("late")[:10]]
    table = "\n".join([",".join(FIELDS)] + [",".join(row.values()) for row in ten])
    print("   ten rows: JSON", estimate_tokens(json.dumps(ten)), " CSV", estimate_tokens(table))
    assert (estimate_tokens(json.dumps(ten)), estimate_tokens(table)) == (219, 91)
    print("\nall checks passed")


if __name__ == "__main__":
    main()
