"""Project: document extraction. The whole program, and every number the lesson prints.

    python3 code/8-building/project-document-extraction.py              the eval, stage by stage
    python3 code/8-building/project-document-extraction.py QC-0907      one invoice, attempt by attempt

The replies come from the scripted stand-in in code/_lib/invoices.py. No model is called.
Standard library only.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from invoices import (BY_ID, INVOICES, ambiguous_dates, arithmetic, cents, extract, find_problems, known_supplier,
                      parse, printed, run_eval, show, stand_in)


def no_checks(page):
    """What you have before this project: take any reply that parses."""
    return extract(page, stand_in, rules=[], max_attempts=1)


def with_arithmetic(page, max_attempts=3):
    return extract(page, stand_in, [arithmetic], max_attempts)


def with_printed(page, max_attempts=3):
    return extract(page, stand_in, [arithmetic, printed], max_attempts)


def pipeline(page):
    """The finished pipeline. A page nobody can read for certain goes to a person before a model is called."""
    unsure = ambiguous_dates(page)
    if unsure:
        return {"status": "review", "data": None, "attempts": 0, "problems": [f"day or month first? {d}" for d in unsure]}
    return extract(page, stand_in, [arithmetic, printed, known_supplier])


def float_refusals():
    """The written answers that == on floats refuses, although every one of them adds up or is copied correctly."""
    refused = []
    for e in INVOICES:
        g = e["gold"]
        exact = (all(l["quantity"] * l["unit_price"] == l["amount"] for l in g["lines"])
                 and sum(l["amount"] for l in g["lines"]) == g["subtotal"] and g["subtotal"] + g["tax"] == g["total"])
        if not exact and not arithmetic(g, e["page"]):
            refused.append(e["id"])
    return refused


def highest_rate(n, confidence=0.95):
    """No error in n documents. The highest error rate that would still show a clean run once in 20 tries."""
    return 1 - (1 - confidence) ** (1 / n)


def one(invoice_id):
    e, messages = BY_ID[invoice_id], []

    def ask(sent):
        messages[:] = sent
        return stand_in(sent)

    print(e["page"], "\n")
    result = extract(e["page"], ask, [arithmetic, printed, known_supplier])
    for m in messages[1:]:
        print(f"[{m['role']}] {m['content']}\n")
    print(result["status"], "after", result["attempts"], "attempts", result["problems"])


def main():
    stages = [("any reply that parses", no_checks), ("+ arithmetic, 3 attempts", with_arithmetic),
              ("+ amounts are printed", with_printed), ("+ supplier and date rules", pipeline)]
    boards = []
    for name, run in stages:
        print(name)
        boards.append(run_eval(run))
        show(boards[-1])
    counts = [(len(b["right"]), len(b["wrong"]), len(b["review"]), b["calls"]) for b in boards]
    assert counts == [(5, 6, 1, 12), (8, 3, 1, 19), (8, 2, 2, 20), (9, 0, 3, 20)], counts
    assert boards[1]["wrong"] == ["LW-7750", "SP-4120", "FE-3081"] and boards[1]["review"] == ["DV-209"]
    assert boards[3]["review"] == ["LW-7750", "SP-4120", "DV-209"]

    ten = run_eval(lambda page: with_printed(page, 10))
    print("ten attempts instead of three")
    show(ten)
    assert (len(ten["right"]), len(ten["wrong"]), len(ten["review"]), ten["calls"]) == (8, 2, 2, 34)

    refused = float_refusals()
    print("correct answers refused by == on floats:", refused)
    print(f"0 wrong in 12 still allows a rate of {highest_rate(12):.1%}; in 100, {highest_rate(100):.1%}; in 300, {highest_rate(300):.1%}")
    assert math.isclose(highest_rate(12), 0.2209, abs_tol=1e-4)

    # Every written answer has the right shape and is printed on its page. Only DV-209 does not add up.
    for e in INVOICES:
        assert find_problems(e["gold"], e["page"], [printed, known_supplier]) == [], e["id"]
        assert bool(arithmetic(e["gold"], e["page"])) == (e["id"] == "DV-209"), e["id"]
        for line in e["gold"]["lines"]:
            assert f"{line['amount']:,.2f}" in e["page"] or e["id"] == "RM-88", (e["id"], line)
    assert parse("Here: {}")[0] is None and cents(0.1 + 0.2) == 30
    return refused


if __name__ == "__main__":
    if len(sys.argv) > 1:
        one(sys.argv[1])
    else:
        main()
