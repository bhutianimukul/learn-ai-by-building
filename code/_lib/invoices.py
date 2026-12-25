"""Supplied for the project "Document extraction" (8-building/project-document-extraction).

A cell loads this file with uses="invoices". A script imports it. Standard library only.

What is real here and what is not
  The twelve invoices were written by us. The companies do not exist.
  The replies come from a SCRIPTED STAND-IN, not from a model. We typed its mistakes, one kind
  per invoice, because each is a mistake worth being ready for. So this file can show what
  your code does with a bad reply. It says nothing about how often a real model makes one.

The stand-in keeps one small habit: it moves on to its next scripted reply only when a message
starts with "Your reply was not accepted" and lists at least one reason ("- ..."). Asked again
without a reason, it repeats itself.

DATA is JSON between the triple quotes. widgets/project-document-extraction.js reads the same
text from this file, so keep it plain JSON. A line of an invoice is
[description, quantity, unit price, amount].
"""
import json
import re

DATA = json.loads(r'''
[
{"id": "KP-1042", "kind": "read correctly",
 "page": ["KESTREL PAPER LTD", "Invoice KP-1042", "Invoice date: 3 June 2026", "Payment due: 3 July 2026", "Bill to: Acorn Clinic", "",
          "A4 paper, box      10 x 21.50     215.00", "Toner cartridge     2 x 64.00     128.00", "",
          "Subtotal                          343.00", "VAT 20%                            68.60", "TOTAL GBP                         411.60"],
 "gold": {"supplier": "Kestrel Paper Ltd", "invoice_date": "2026-06-03", "due_date": "2026-07-03", "currency": "GBP",
          "lines": [["A4 paper, box", 10, 21.50, 215.00], ["Toner cartridge", 2, 64.00, 128.00]],
          "subtotal": 343.00, "tax": 68.60, "total": 411.60},
 "replies": [{}]},
{"id": "BH-2217", "kind": "read correctly",
 "page": ["Bluefin Hosting Inc.", "INVOICE BH-2217", "Date 04/22/2026     Due 05/22/2026", "Customer: Acorn Clinic", "",
          "Hosting plan        1 x 240.00    240.00", "Extra storage       3 x  12.50     37.50", "",
          "Subtotal                          277.50", "Sales tax                           0.00", "Total USD                         277.50"],
 "gold": {"supplier": "Bluefin Hosting Inc.", "invoice_date": "2026-04-22", "due_date": "2026-05-22", "currency": "USD",
          "lines": [["Hosting plan", 1, 240.00, 240.00], ["Extra storage", 3, 12.50, 37.50]],
          "subtotal": 277.50, "tax": 0.00, "total": 277.50},
 "replies": [{}]},
{"id": "TS-118", "kind": "read correctly",
 "page": ["Tamarind Software Pvt Ltd", "Tax invoice TS-118", "Dated 2026-05-14, due 2026-06-13", "To: Acorn Clinic", "",
          "User licence       12 x  1,850.00  22,200.00", "Onboarding          1 x 15,000.00  15,000.00", "",
          "Taxable value                      37,200.00", "GST 18%                             6,696.00", "Amount payable INR                 43,896.00"],
 "gold": {"supplier": "Tamarind Software Pvt Ltd", "invoice_date": "2026-05-14", "due_date": "2026-06-13", "currency": "INR",
          "lines": [["User licence", 12, 1850.00, 22200.00], ["Onboarding", 1, 15000.00, 15000.00]],
          "subtotal": 37200.00, "tax": 6696.00, "total": 43896.00},
 "replies": [{}]},
{"id": "RM-88", "kind": "read correctly",
 "page": ["Rowan Moebel GmbH", "Rechnung RM-88", "Datum 28.05.2026    Zahlbar bis 27.06.2026", "An: Acorn Clinic", "",
          "Schreibtisch        4 x 312,50    1.250,00", "Stuhl               8 x  94,95      759,60", "",
          "Netto                             2.009,60", "MwSt 19%                            381,82", "Gesamt EUR                        2.391,42"],
 "gold": {"supplier": "Rowan Moebel GmbH", "invoice_date": "2026-05-28", "due_date": "2026-06-27", "currency": "EUR",
          "lines": [["Schreibtisch", 4, 312.50, 1250.00], ["Stuhl", 8, 94.95, 759.60]],
          "subtotal": 2009.60, "tax": 381.82, "total": 2391.42},
 "replies": [{}]},
{"id": "MT-5531", "kind": "invalid JSON",
 "page": ["MARLOW TOOLS", "Invoice no. MT-5531", "14 May 2026, payable by 13 June 2026", "Sold to: Acorn Clinic", "",
          "Drill bit          20 x   3.45     69.00", "Ladder              1 x 118.00    118.00", "Work gloves         6 x   4.20     25.20", "",
          "Net                               212.20", "VAT 20%                            42.44", "Total GBP                         254.64"],
 "gold": {"supplier": "Marlow Tools", "invoice_date": "2026-05-14", "due_date": "2026-06-13", "currency": "GBP",
          "lines": [["Drill bit", 20, 3.45, 69.00], ["Ladder", 1, 118.00, 118.00], ["Work gloves", 6, 4.20, 25.20]],
          "subtotal": 212.20, "tax": 42.44, "total": 254.64},
 "replies": [{"before": "Here is the extracted invoice:\n"}, {}]},
{"id": "QC-0907", "kind": "wrong total",
 "page": ["Quill Cleaning", "Invoice QC-0907", "Issued 29/05/2026   Due 28/06/2026", "Client: Acorn Clinic", "",
          "Office cleaning     4 x 285.00  1,140.00", "Window cleaning     1 x  90.00     90.00", "",
          "Subtotal                        1,230.00", "VAT 20%                           246.00", "Total due GBP                   1,476.00"],
 "gold": {"supplier": "Quill Cleaning", "invoice_date": "2026-05-29", "due_date": "2026-06-28", "currency": "GBP",
          "lines": [["Office cleaning", 4, 285.00, 1140.00], ["Window cleaning", 1, 90.00, 90.00]],
          "subtotal": 1230.00, "tax": 246.00, "total": 1476.00},
 "replies": [{"set": {"total": 1746.00}}, {}]},
{"id": "HL-3307", "kind": "missing line",
 "page": ["Harbour Logistics BV", "Invoice HL-3307", "Date: 20 May 2026   Due: 19 June 2026", "Bill to: Acorn Clinic", "",
          "Pallet delivery     6 x  48.00    288.00", "Fuel surcharge      1 x  17.28     17.28", "Storage, per day   12 x   5.50     66.00", "",
          "Subtotal                          371.28", "VAT 21%                            77.97", "Total EUR                         449.25"],
 "gold": {"supplier": "Harbour Logistics BV", "invoice_date": "2026-05-20", "due_date": "2026-06-19", "currency": "EUR",
          "lines": [["Pallet delivery", 6, 48.00, 288.00], ["Fuel surcharge", 1, 17.28, 17.28], ["Storage, per day", 12, 5.50, 66.00]],
          "subtotal": 371.28, "tax": 77.97, "total": 449.25},
 "replies": [{"drop": 1}, {}]},
{"id": "PG-614", "kind": "swapped dates",
 "page": ["Pine Gardening", "Invoice PG-614", "Invoice date 09/07/2026", "Visits on 28/06/2026 and 05/07/2026", "Pay by 08/08/2026", "Customer: Acorn Clinic", "",
          "Garden visit        2 x  75.00    150.00", "Seed mix            5 x   6.40     32.00", "",
          "Subtotal                          182.00", "VAT 20%                            36.40", "Total GBP                         218.40"],
 "gold": {"supplier": "Pine Gardening", "invoice_date": "2026-07-09", "due_date": "2026-08-08", "currency": "GBP",
          "lines": [["Garden visit", 2, 75.00, 150.00], ["Seed mix", 5, 6.40, 32.00]],
          "subtotal": 182.00, "tax": 36.40, "total": 218.40},
 "replies": [{"set": {"invoice_date": "2026-09-07"}}, {}]},
{"id": "LW-7750", "kind": "swapped dates, in a believable way",
 "page": ["Linden Water", "Invoice LW-7750", "Invoice date 03/04/2026", "Due date 04/05/2026", "Customer: Acorn Clinic", "",
          "Water, 19 l        18 x   6.25    112.50", "Cooler rental       1 x  24.00     24.00", "",
          "Subtotal                          136.50", "VAT 20%                            27.30", "Total GBP                         163.80"],
 "gold": {"supplier": "Linden Water", "invoice_date": "2026-04-03", "due_date": "2026-05-04", "currency": "GBP",
          "lines": [["Water, 19 l", 18, 6.25, 112.50], ["Cooler rental", 1, 24.00, 24.00]],
          "subtotal": 136.50, "tax": 27.30, "total": 163.80},
 "replies": [{"set": {"invoice_date": "2026-03-04", "due_date": "2026-04-05"}}]},
{"id": "SP-4120", "kind": "missing line, then numbers changed to fit",
 "page": ["Sorrel Print", "Invoice SP-4120", "2026-06-02, due 2026-07-02", "Bill to: Acorn Clinic", "",
          "Brochure          500 x   0.84    420.00", "Poster             40 x   6.50    260.00", "Design, per hour    2 x  60.00    120.00", "",
          "Subtotal                          800.00", "VAT 20%                           160.00", "Total EUR                         960.00"],
 "gold": {"supplier": "Sorrel Print", "invoice_date": "2026-06-02", "due_date": "2026-07-02", "currency": "EUR",
          "lines": [["Brochure", 500, 0.84, 420.00], ["Poster", 40, 6.50, 260.00], ["Design, per hour", 2, 60.00, 120.00]],
          "subtotal": 800.00, "tax": 160.00, "total": 960.00},
 "replies": [{"drop": 2}, {"drop": 2, "set": {"subtotal": 680.00, "total": 840.00}}]},
{"id": "DV-209", "kind": "read correctly, but the invoice itself does not add up",
 "page": ["Dovetail Repairs", "Invoice DV-209", "11 June 2026, due 11 July 2026", "For: Acorn Clinic", "",
          "Labour, per hour    3 x  50.00    150.00", "Parts               1 x 275.00    275.00", "",
          "Subtotal                          452.00", "VAT 20%                            90.40", "Total GBP                         542.40"],
 "gold": {"supplier": "Dovetail Repairs", "invoice_date": "2026-06-11", "due_date": "2026-07-11", "currency": "GBP",
          "lines": [["Labour, per hour", 3, 50.00, 150.00], ["Parts", 1, 275.00, 275.00]],
          "subtotal": 452.00, "tax": 90.40, "total": 542.40},
 "replies": [{}]},
{"id": "FE-3081", "kind": "the buyer read as the supplier",
 "page": ["To: Acorn Clinic", "Invoice FE-3081", "16 June 2026, due 16 July 2026", "",
          "Cable, per metre   30 x   2.15     64.50", "Wall socket        10 x   7.80     78.00", "Safety test         1 x  95.00     95.00", "",
          "Net                               237.50", "VAT 20%                            47.50", "Total GBP                         285.00", "",
          "Fennel Electrical, registered company"],
 "gold": {"supplier": "Fennel Electrical", "invoice_date": "2026-06-16", "due_date": "2026-07-16", "currency": "GBP",
          "lines": [["Cable, per metre", 30, 2.15, 64.50], ["Wall socket", 10, 7.80, 78.00], ["Safety test", 1, 95.00, 95.00]],
          "subtotal": 237.50, "tax": 47.50, "total": 285.00},
 "replies": [{"set": {"supplier": "Acorn Clinic"}}, {}]}
]
''')

# ---------- the contract: what the program must return ----------

TEXT, NUMBER = {"type": "string"}, {"type": "number"}
LINE_SCHEMA = {"type": "object", "additionalProperties": False,
               "required": ["description", "quantity", "unit_price", "amount"],
               "properties": {"description": TEXT, "quantity": NUMBER, "unit_price": NUMBER, "amount": NUMBER}}
SCHEMA = {"type": "object", "additionalProperties": False,
          "required": ["invoice_number", "supplier", "invoice_date", "due_date", "currency", "lines", "subtotal", "tax", "total"],
          "properties": {"invoice_number": TEXT, "supplier": TEXT,
                         "invoice_date": {"type": "string", "format": "date"},
                         "due_date": {"type": "string", "format": "date"},
                         "currency": {"type": "string", "enum": ["GBP", "EUR", "USD", "INR"]},
                         "lines": {"type": "array", "items": LINE_SCHEMA},
                         "subtotal": NUMBER, "tax": NUMBER, "total": NUMBER}}

INSTRUCTIONS = """Read the invoice and return one JSON object with exactly these keys:
invoice_number, supplier, invoice_date, due_date, currency, lines, subtotal, tax, total.
- supplier is the company that sends the invoice and is paid, not the customer.
- Dates are YYYY-MM-DD. currency is GBP, EUR, USD or INR.
- lines has one object for every line: description, quantity, unit_price, amount.
- Amounts are plain numbers, copied from the page. Do not correct them.
Return the JSON object only.

Invoice:
"""

SUPPLIERS = {d["gold"]["supplier"] for d in DATA}      # the companies this buyer has an account with


def _record(raw):
    """The compact form in DATA -> the JSON object the schema describes."""
    gold = {"invoice_number": raw["id"], **raw["gold"]}
    keys = ("description", "quantity", "unit_price", "amount")
    gold["lines"] = [dict(zip(keys, line)) for line in gold["lines"]]
    return gold


# One example: an id, the page as text, the answer a person wrote down, and the kind of reply planted for it.
INVOICES = [{"id": d["id"], "page": "\n".join(d["page"]), "gold": _record(d), "kind": d["kind"]} for d in DATA]
BY_ID = {e["id"]: e for e in INVOICES}

# ---------- the scripted stand-in ----------

REJECTED = "Your reply was not accepted"


def _scripted(raw, turn):
    how = raw["replies"][min(turn, len(raw["replies"]) - 1)]
    data = {**_record(raw), **how.get("set", {})}
    if "drop" in how:
        data["lines"] = [line for i, line in enumerate(data["lines"]) if i != how["drop"]]
    return how.get("before", "") + json.dumps(data)


def stand_in(messages):
    """A list of messages in, the text of a reply out. A script, not a model."""
    page = messages[0]["content"]
    raw = next((d for d in DATA if "\n".join(d["page"]) in page), None)
    if raw is None:
        raise LookupError("the stand-in only has replies for the twelve invoices of this lesson")
    told = [m for m in messages[1:] if m["role"] == "user" and m["content"].startswith(REJECTED) and "\n- " in m["content"]]
    return _scripted(raw, len(told))


# ---------- small helpers ----------

def cents(amount):
    """Money as a whole number of cents, so that two amounts can be compared exactly."""
    return round(amount * 100)


def money(whole):
    return f"{whole / 100:.2f}"


def amounts_on(page):
    """Every amount printed on the page, in cents. Reads 1,476.00 and 1.476,00 alike."""
    found = re.findall(r"(?<![\d.,/-])\d+(?:[.,]\d{2,3})*[.,]\d{2}(?![.,/-]?\d)", page)
    return {int(re.sub(r"\D", "", text)) for text in found}


def parse(reply):
    """(data, None) or (None, what is wrong)."""
    try:
        return json.loads(reply), None
    except ValueError as error:
        return None, f"the reply is not JSON ({error}). Return the JSON object only, with no text around it"


_TYPES = {"string": str, "number": (int, float), "object": dict, "array": list}


def shape_problems(value, schema=None, where="the reply"):
    """What the lesson on structured output called a validator: every way the value breaks the schema."""
    schema = schema or SCHEMA
    if not isinstance(value, _TYPES[schema["type"]]) or isinstance(value, bool):
        return [f"{where} must be a {schema['type']}"]
    if schema["type"] == "object":
        found = [f"{where} has no {k}" for k in schema["required"] if k not in value]
        for k, v in value.items():
            found += (shape_problems(v, schema["properties"][k], k) if k in schema["properties"]
                      else [f"{where} has an unknown key {k}"])
        return found
    if schema["type"] == "array":
        return [p for i, v in enumerate(value) for p in shape_problems(v, schema["items"], f"{where}[{i}]")]
    if "enum" in schema and value not in schema["enum"]:
        return [f"{where} must be one of {', '.join(schema['enum'])}"]
    if schema.get("format") == "date" and not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])", value):
        return [f"{where} must be a date written YYYY-MM-DD"]
    return []


# ---------- working versions of what the lesson builds ----------
# A rule takes the extracted data and the page, and returns a list of problems in words.

def arithmetic(data, page):
    """The rules inside the invoice: lines, subtotal, tax and total agree, and it is not due before it is dated."""
    found = []
    for line in data["lines"]:
        if cents(line["quantity"] * line["unit_price"]) != cents(line["amount"]):
            found.append(f"{line['description']}: quantity times unit price is not {money(cents(line['amount']))}")
    lines = sum(cents(line["amount"]) for line in data["lines"])
    if lines != cents(data["subtotal"]):
        found.append(f"the lines add up to {money(lines)}, but subtotal is {money(cents(data['subtotal']))}")
    if cents(data["subtotal"]) + cents(data["tax"]) != cents(data["total"]):
        found.append(f"subtotal plus tax is {money(cents(data['subtotal']) + cents(data['tax']))}, "
                     f"but total is {money(cents(data['total']))}")
    if data["due_date"] < data["invoice_date"]:
        found.append(f"due_date {data['due_date']} is before invoice_date {data['invoice_date']}")
    return found


def printed(data, page):
    """Every amount in the data must be printed on the page."""
    on_page = amounts_on(page)
    found = []
    for name in ("subtotal", "tax", "total"):
        if cents(data[name]) not in on_page:
            found.append(f"{name} {money(cents(data[name]))} is not printed on the invoice")
    return found


def known_supplier(data, page):
    """The supplier must be a company we have an account with. That is never ourselves."""
    return [] if data["supplier"] in SUPPLIERS else [f"supplier {data['supplier']} is not one of our suppliers"]


def ambiguous_dates(page):
    """Dates such as 03/04/2026 that nothing on the page settles. [] when the order is clear."""
    pairs = [(int(a), int(b), text) for text, a, b in re.findall(r"\b((\d{2})[/.](\d{2})[/.]\d{4})\b", page)]
    if any(a > 12 or b > 12 for a, b, _ in pairs):        # one clear date settles the order for the page
        return []
    return [text for a, b, text in pairs if a != b]


def find_problems(data, page, rules):
    """Shape first. The rules can only run on data that has the right shape."""
    return shape_problems(data) or [p for rule in rules for p in rule(data, page)]


def extract(page, ask, rules, max_attempts=3):
    """One page in. Out: accepted data, or a document for a person with the reasons."""
    messages = [{"role": "user", "content": INSTRUCTIONS + page}]
    data, found = None, []
    for attempt in range(1, max_attempts + 1):
        reply = ask(messages)
        data, error = parse(reply)
        found = [error] if error else find_problems(data, page, rules)
        if not found:
            return {"status": "accepted", "data": data, "attempts": attempt, "problems": []}
        messages.append({"role": "assistant", "content": reply})
        messages.append({"role": "user", "content": f"{REJECTED}. Read the invoice again.\n" + "\n".join(f"- {p}" for p in found)})
    return {"status": "review", "data": data, "attempts": max_attempts, "problems": found}


def outcome(result, gold):
    """right: accepted and equal to the written answer. wrong: accepted and different. review: a person gets it."""
    if result["status"] == "review":
        return "review"
    return "right" if result["data"] == gold else "wrong"


def run_eval(run, examples=None):
    """Every example through `run(page)`. Counts, the ids behind them, and the calls it took."""
    board = {"right": [], "wrong": [], "review": [], "calls": 0}
    for e in INVOICES if examples is None else examples:
        result = run(e["page"])
        board[outcome(result, e["gold"])].append(e["id"])
        board["calls"] += result["attempts"]
    return board


def wrong_fields(data, gold):
    return [name for name in gold if data.get(name) != gold[name]]


def show(board):
    print(f"right {len(board['right'])}   wrong {len(board['wrong'])}   review {len(board['review'])}   calls {board['calls']}")
    for name in ("wrong", "review"):
        if board[name]:
            print(f"  {name}: {', '.join(board[name])}")
