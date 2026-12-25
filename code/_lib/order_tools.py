# Supplied for the lesson "Tools 2: inputs, outputs and error messages" (10-agents/tool-design-inputs-and-errors).
#
# One tool of a small online shop, find_orders, and everything around it: a made-up order book of 60 orders,
# a schema, a validator, error texts and paging. All of it is ordinary code. No model is needed or used.
#
# THE COPIER near the end is a stand-in for the caller. It reads an error text and does one thing: if the text
# says 'Try name=value', it copies that into the arguments and calls again. It shows what a text makes possible.
# It says nothing about how often Claude or GPT would recover.
#
# Standard library only.
import datetime
import difflib
import json
import re

TODAY = "2026-12-26"       # fixed, so that every run gives the same answers
STATUSES = ["placed", "shipped", "late", "delivered", "returned"]

# ---------- the order book: 60 orders, newest first ----------

_ITEMS = ["desk lamp", "floor lamp", "paper shade", "wall light", "bulb pack", "cable kit"]
_STATUS_OF = "pplspllsplslllslldlsldllrdlldlldlrldldlddrddlddddrdddddddddd"
_WORD = {"p": "placed", "s": "shipped", "l": "late", "d": "delivered", "r": "returned"}


def _order(i):
    """What the database holds for one order: a few fields a reader needs, and many it does not."""
    placed = datetime.date.fromisoformat(TODAY) - datetime.timedelta(days=i // 2)
    code = f"{(i + 1) * 2654435761 % 2**32:08x}"
    return {"order_id": f"A-{1060 - i}", "status": _WORD[_STATUS_OF[i]], "placed": placed.isoformat(),
            "item": _ITEMS[i * 5 % 6 if i % 4 else 1], "customer_id": str(10 + i * 7 % 31), "total": 900 + i * 137 % 4000,
            "uuid": f"{code}-4b1d-4c5e-9a7f-{code}{code[:4]}", "etag": f"W/\"{code[::-1]}\"",
            "warehouse_bin": f"R{i % 9}-S{i % 14}-{code[:3]}", "carrier_code": f"CR{i % 3}X{code[3:6]}",
            "image_256px_url": f"https://img.shop.example/256/{code}.webp", "mime_type": "image/webp",
            "created_by_service": "checkout-writer-v3", "row_version": 1 + i % 5, "tax_class": "GST-18"}


ORDERS = [_order(i) for i in range(60)]


def estimate_tokens(obj):
    """The text divided by 4 and rounded up. An estimate, not a tokenizer."""
    text = obj if isinstance(obj, str) else json.dumps(obj, ensure_ascii=False)
    return -(-len(text) // 4)


# ---------- two schemas for the same tool ----------

LOOSE = {"type": "object",
         "properties": {"status": {"type": "string"}, "since": {"type": "string"},
                        "limit": {"type": "integer"}, "page": {"type": "integer"}},
         "required": []}

TIGHT = {"type": "object",
         "properties": {
             "status": {"type": "string", "enum": STATUSES, "description": "Only orders in this state."},
             "since": {"type": "string", "pattern": r"^\d{4}-\d{2}-\d{2}$",
                       "description": "Only orders placed on or after this day, as YYYY-MM-DD."},
             "limit": {"type": "integer", "minimum": 1, "maximum": 50, "description": "Orders per page. Default 10."},
             "page": {"type": "integer", "minimum": 1, "description": "Which page. Default 1."}},
         "required": []}

# Three calls that make sense, and eight that do not. We wrote all of them. No model did.
GOOD_CALLS = [{}, {"status": "late"}, {"status": "late", "since": "2026-12-01", "limit": 5}]
BAD_CALLS = [
    {"status": "Late"},                 # a capital letter
    {"status": "delayed"},              # another word for it
    {"since": "last week"},             # words where a date belongs
    {"since": "12/01/2026"},            # 12 January or 1 December?
    {"limit": 5000},                    # everything, please
    {"limit": 0},                       # nothing, please
    {"state": "late"},                  # an argument that does not exist
    {"since": "2026-13-45"},            # the right shape, and not a date
]

PYTHON_TYPES = {"string": str, "integer": int}


def problem(args, schema):
    """The first way the arguments break the schema, or None. {"name", "value", "rule", "spec"}"""
    for name, value in args.items():
        spec = schema["properties"].get(name)
        found = lambda rule: {"name": name, "value": value, "rule": rule, "spec": spec or {}}
        if spec is None:
            return found("unknown")
        if not isinstance(value, PYTHON_TYPES[spec["type"]]) or isinstance(value, bool):
            return found("type")
        if "enum" in spec and value not in spec["enum"]:
            return found("enum")
        if "pattern" in spec and not re.search(spec["pattern"], value, re.ASCII):
            return found("pattern")
        if value < spec.get("minimum", value) or value > spec.get("maximum", value):
            return found("range")
    return None


# ---------- the lookup ----------

def matching(status=None, since=None):
    """Every order that fits, newest first. A status nobody uses gives an empty list and no error."""
    return [o for o in ORDERS if (status is None or o["status"] == status) and (since is None or o["placed"] >= since)]


FIELDS = ["order_id", "status", "placed", "item"]


def concise(order):
    return {name: order[name] for name in FIELDS}


def page_of(rows, page=1, limit=10):
    """One page, the total, and what to do for more. "more" is None on the last page."""
    start = (page - 1) * limit
    shown = rows[start:start + limit]
    left = max(0, len(rows) - start - len(shown))
    more = f"{left} more. Call again with page={page + 1} and limit={limit}, or narrow with status or since." if left else None
    return {"total": len(rows), "page": page, "orders": [concise(o) for o in shown], "more": more}


# ---------- error texts ----------

VAGUE = "Error: invalid input"


def safe_fix(p):
    """A corrected value, only where there is one possible reading. Otherwise None."""
    spec, value = p["spec"], p["value"]
    if p["rule"] == "enum" and isinstance(value, str) and value.strip().lower() in spec["enum"]:
        return value.strip().lower()
    if p["rule"] == "range":
        return spec["minimum"] if value < spec["minimum"] else spec["maximum"]
    return None


def allowed(p):
    """What would be accepted, in words."""
    spec = p["spec"]
    if p["rule"] == "unknown":
        return "The arguments are: " + ", ".join(TIGHT["properties"]) + "."
    if p["rule"] == "enum":
        return "Allowed: " + ", ".join(spec["enum"]) + "."
    if p["rule"] == "pattern":
        return f"Write a day as YYYY-MM-DD. Today is {TODAY}."
    if p["rule"] == "range":
        return f"Allowed: {spec['minimum']} to {spec['maximum']}." if "maximum" in spec else f"Allowed: {spec['minimum']} or more."
    return f"It must be of type {spec['type']}."


def error_text(p):
    """What was wrong, what is allowed, and the corrected argument when only one is possible."""
    text = f"Error: {p['name']}={json.dumps(p['value'], ensure_ascii=False)} was not accepted. {allowed(p)}"
    fix = safe_fix(p)
    if fix is not None:
        text += f" Try {p['name']}={json.dumps(fix)}"
    return text


def guess_error(p):
    """Experiment 1. The same text, but the suggestion is the allowed value with the most similar SPELLING."""
    if p["rule"] != "enum":
        return error_text(p)
    near = difflib.get_close_matches(p["value"].lower(), p["spec"]["enum"], n=1, cutoff=0.0)[0]
    return f"Error: {p['name']}={json.dumps(p['value'])} was not accepted. Try {p['name']}={json.dumps(near)}"


# ---------- the whole tool ----------

def find_orders(args, explain=error_text):
    """Always returns {"content", "is_error"}. The content is text, ready to go into a tool result."""
    p = problem(args, TIGHT)
    if p:
        return {"is_error": True, "content": explain(p)}
    if "since" in args:
        try:
            datetime.date.fromisoformat(args["since"])
        except ValueError:
            return {"is_error": True, "content": f"Error: since={json.dumps(args['since'])} is not a day in the calendar. {allowed({'rule': 'pattern', 'spec': {}})}"}
    rows = matching(args.get("status"), args.get("since"))
    result = page_of(rows, args.get("page", 1), args.get("limit", 10))
    if not rows:
        used = ", ".join(f"{k}={v}" for k, v in args.items() if k in ("status", "since"))
        return {"is_error": False, "content": f"0 orders match {used}. The search worked. Widen or drop a filter to see more."}
    if not result["orders"]:
        last = -(-len(rows) // args.get("limit", 10))
        return {"is_error": True, "content": f"Error: page={args['page']} is past the end. {len(rows)} orders match, on {last} pages. Try page={last}"}
    return {"is_error": False, "content": json.dumps(result, ensure_ascii=False)}


# ---------- the copier, a stand-in for the caller ----------

def copier(args, error):
    """Copies 'Try name=value' from an error into the arguments. Without such a hint it has no idea: None."""
    hint = re.search(r'Try (\w+)=("[^"]*"|\d+)', error)
    if not hint:
        return None
    return {**args, hint[1]: json.loads(hint[2])}


def run_until_answer(args, tool, tries=4):
    """Calls the tool, lets the copier repair the arguments, and stops at an answer, at no idea, or after `tries`."""
    calls = []
    for _ in range(tries):
        result = tool(args)
        calls.append((args, result))
        if not result["is_error"]:
            break
        args = copier(args, result["content"])
        if args is None:
            break
    return calls


# ---------- paging while orders arrive ----------

def new_order(rows):
    """A customer orders while you are reading: a new list with one more order at the front."""
    number = int(rows[0]["order_id"][2:]) + 1
    return [{**rows[0], "order_id": f"A-{number}", "status": "placed", "placed": TODAY}] + rows
