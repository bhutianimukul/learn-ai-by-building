# Supplied for the lesson "System design: an extraction service" (8-building/system-design-building).
#
# Oakmere, a hotel group, does not exist. We invented it, its invoices and every number below. No model runs.
# The rates are GUESSES of the kind you write down before anything is built. A labelled sample replaces them later.
#
# NEEDS is what the company asks for:
#   docs            invoices on a working day
#   people_hours    hours a day that people may spend on them
#   wrong_money     dollars a month on invoices that were read wrongly and paid without anybody noticing. This is the
#                   amount on those invoices, not the loss: a wrong payment can often be corrected later
#
# A DESIGN has two settings:
#   checks          "shape": the reply has the right fields and types. "rules": also sums, supplier and duplicates
#   person_from     a person also confirms every invoice of this many dollars or more. None: nobody does
#
# The widget has a port of this file: change both together. Standard library only.
import re

NEEDS = {"docs": 3000, "people_hours": 40, "wrong_money": 500_000}
DAYS = 22                                    # working days in a month
SIZES = [(150, 60), (1200, 30), (8000, 9), (60000, 1)]       # (typical amount, how many of 100 invoices)

WRONG = 10                                   # of 100 invoices, how many have a wrong field after the model has read them
CAUGHT = {"shape": 0, "rules": 90}           # of 100 wrong ones, how many the checks notice
FALSE_ALARM = {"shape": 0, "rules": 4}       # of 100 right ones, how many the checks stop all the same
REPAIR_MINUTES = 4                           # a person gets an invoice with a reason, and repairs it
CONFIRM_MINUTES = 1                          # a person compares the amount and the account with the page
CONFIRM_FINDS = 80                           # of 100 wrong ones among them, how many that person notices

DESIGNS = [
    {"name": "nobody looks", "checks": "shape", "person_from": None},
    {"name": "rules", "checks": "rules", "person_from": None},
    {"name": "rules, from $50,000", "checks": "rules", "person_from": 50_000},
    {"name": "rules, from $5,000", "checks": "rules", "person_from": 5_000},
    {"name": "rules, from $500", "checks": "rules", "person_from": 500},
    {"name": "a person confirms all", "checks": "shape", "person_from": 0},
]

# Seven invoices as they come out of the reading step. `known` = the supplier is on our list. `adds_up` = the lines,
# the tax and the total agree. `seen` = this supplier's invoice number was already processed.
READ = [
    {"id": "A", "total": 180, "known": True, "adds_up": True, "seen": False},
    {"id": "B", "total": 1240, "known": True, "adds_up": False, "seen": False},
    {"id": "C", "total": 9400, "known": True, "adds_up": True, "seen": False},
    {"id": "D", "total": 410, "known": False, "adds_up": True, "seen": False},
    {"id": "E", "total": 180, "known": True, "adds_up": True, "seen": True},
    {"id": "F", "total": 5000, "known": True, "adds_up": True, "seen": False},
    {"id": "G", "total": 7200, "known": True, "adds_up": False, "seen": True},
]


# ---------- working versions of what the lesson builds ----------

def door(doc, person_from=5000):
    """Where an invoice goes after it was read."""
    if doc["seen"]:
        return "stop"
    if not doc["known"] or not doc["adds_up"]:
        return "repair"
    if doc["total"] >= person_from:
        return "confirm"
    return "pay"


def flagged(design):
    """Of 100 invoices, how many the checks send to a person."""
    checks = design["checks"]
    return WRONG * CAUGHT[checks] / 100 + (100 - WRONG) * FALSE_ALARM[checks] / 100


def confirmed(design):
    """Of 100 invoices, how many are large enough that a person confirms them."""
    limit = design["person_from"]
    return sum(share for amount, share in SIZES if limit is not None and amount >= limit)


def people_hours(design, needs):
    """Hours of people on one day."""
    stopped = needs["docs"] * flagged(design) / 100
    large = (needs["docs"] - stopped) * confirmed(design) / 100
    return (stopped * REPAIR_MINUTES + large * CONFIRM_MINUTES) / 60


def slips(design):
    """Of 100 invoices, how many are wrong and pass the checks."""
    return WRONG * (100 - CAUGHT[design["checks"]]) / 100


def wrong_money(design, needs):
    """Dollars a month on invoices that were read wrongly and that nobody noticed."""
    total = 0
    for amount, share in SIZES:
        count = needs["docs"] * DAYS * share / 100 * slips(design) / 100
        if design["person_from"] is not None and amount >= design["person_from"]:
            count = count * (100 - CONFIRM_FINDS) / 100
        total += count * amount
    return total


def broken_limits(design, needs):
    broken = []
    if people_hours(design, needs) > needs["people_hours"]:
        broken.append("people")
    if wrong_money(design, needs) > needs["wrong_money"]:
        broken.append("wrong money")
    return broken


def choose(needs, designs=DESIGNS):
    """The design with the fewest hours that keeps every limit. None when no design does."""
    fits = [d for d in designs if not broken_limits(d, needs)]
    return min(fits, key=lambda d: people_hours(d, needs))["name"] if fits else None


def pay_key(doc):
    """One key for one debt: the supplier's id and its invoice number, whatever the scan looks like."""
    return doc["supplier"] + "/" + re.sub(r"[^A-Z0-9]", "", doc["number"].upper())


def month_end(arrivals, capacity):
    """Work that still waits at the end of each day. Both arguments are hours of people's work on one day."""
    waiting, out = 0, []
    for new in arrivals:
        waiting = max(0, waiting + new - capacity)
        out.append(waiting)
    return out
