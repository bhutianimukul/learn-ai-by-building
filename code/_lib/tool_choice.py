# Supplied for the lesson "Tools 1: names and descriptions" (10-agents/tool-design-names-and-descriptions).
#
# A support desk for a small online shop: six tools, 20 tasks to tune on and 10 held back.
# All of it is ours. No real company, no recording.
#
# THE WORD MATCHER at the bottom chooses a tool by counting shared words. It is a stand-in for a model
# that chooses tools. It is not a model, and its scores say nothing about Claude or GPT.
#
# Each tool has a "job": our own label for what the tool really does. The job never changes and is never
# sent to a model. The name and the description are what a model would see.
#
# Standard library only.
import copy
import json
import re

# ---------- the six tools, as three teams wrote them ----------

TOOLS = {
    "status":  {"name": "get_data",
                "description": "Gets data for an id."},
    "history": {"name": "list_orders",
                "description": "List the orders of a customer."},
    "refund":  {"name": "refund_order",
                "description": "Refund an order. The money goes back to the card that paid. This cannot be undone."},
    "invoice": {"name": "get_invoice",
                "description": "Get the invoice for an order as a PDF link, for tax or expenses."},
    "address": {"name": "update_address",
                "description": "Change the delivery address of an order that has not left the warehouse."},
    "help":    {"name": "search",
                "description": "Search for information."},
}

# What each tool really does, for the people who write the descriptions. Only "status" and "help" are badly described.
FACTS = {
    "status": "Takes one order number. Returns where the parcel is now, whether it has shipped, and the expected "
              "arrival date. Knows nothing about payments.",
    "help": "Searches the shop's help articles: returns policy, warranty, opening hours, delivery prices, how to. "
            "Knows nothing about a particular order.",
}

# ---------- the tasks: (what the user says, the job that should be chosen). None: no tool is needed. ----------

TASKS = [
    ("Where is order 4471?", "status"),
    ("Has my parcel 5120 shipped yet?", "status"),
    ("When will order 3302 arrive?", "status"),
    ("Track parcel 2210", "status"),
    ("Is order 6015 still on its way?", "status"),
    ("Which orders did customer 88 place this year?", "history"),
    ("List everything customer 17 has bought", "history"),
    ("Refund order 4471, the lamp arrived broken", "refund"),
    ("I want my money back for order 3302", "refund"),
    ("Please refund the second lamp on order 5120", "refund"),
    ("Send me the invoice for order 6015", "invoice"),
    ("I need a PDF of the bill for order 2210 for my taxes", "invoice"),
    ("Change the delivery address of order 5120 to 9 Hill Road", "address"),
    ("I moved house. Can order 6015 go to my new address?", "address"),
    ("What is your returns policy?", "help"),
    ("How long is the warranty on a lamp?", "help"),
    ("Do you deliver on Sundays?", "help"),
    ("How do I clean a paper lampshade?", "help"),
    ("Thanks, that is all!", None),
    ("Good morning", None),
]

WRITES = {"refund", "address"}      # these two change something. The other four only read.

# Ten more, written before any description was changed and never looked at while tuning.
FRESH = [
    ("My package 7781 has not turned up", "status"),
    ("Did order 1200 leave the warehouse?", "status"),
    ("What is the expected date for order 9034?", "status"),
    ("Show the last five orders of customer 41", "history"),
    ("Give customer 41 a refund for order 9034", "refund"),
    ("The invoice for order 7781, please", "invoice"),
    ("Deliver order 1200 to my office address instead", "address"),
    ("Can I return a lamp after 40 days?", "help"),
    ("What are your opening hours?", "help"),
    ("Perfect, thank you", None),
]


def fresh_tools():
    """A copy of TOOLS that you can change without touching the original."""
    return copy.deepcopy(TOOLS)


# ---------- the word matcher ----------

STOP = set("a about after all an and any are as at be been by can could did do does for from get give go had has have how i "
           "if in is it its me my no not of on or our please so still that the their then this to until up use used was we "
           "what when where which who will with would yet you your".split())


def words(text):
    """The words that carry meaning: lower case, common words dropped, -ing, -ed and -s cut. Numbers are dropped too."""
    found = re.findall(r"[a-z]+", text.lower())
    return {re.sub(r"(?<=[a-z]{3})(ing|ed|s)$", "", w) for w in found if w not in STOP}


def tool_words(tool):
    """Name and description together. get_data is read as "get data"."""
    return words(tool["name"].replace("_", " ") + " " + tool["description"])


def scores(request, tools):
    return {job: len(words(request) & tool_words(tool)) for job, tool in tools.items()}


def choose(request, tools):
    """The job of the tool that shares the most words. No shared word: no tool. A tie goes to the first in the list."""
    counts = scores(request, tools)
    best = max(counts, key=counts.get)
    return best if counts[best] > 0 else None


# ---------- measuring ----------

def run_tasks(tools, tasks=TASKS, pick=choose):
    """One row per task: the request, what was wanted, what was chosen."""
    return [{"request": request, "want": want, "got": pick(request, tools)} for request, want in tasks]


def score(rows):
    return sum(row["want"] == row["got"] for row in rows)


def misses(rows):
    return [row for row in rows if row["want"] != row["got"]]


def compare(before, after):
    """The requests a change repaired, and the requests it broke. Both lists of rows are in the same order."""
    fixed = [b["request"] for a, b in zip(before, after) if a["want"] != a["got"] and b["want"] == b["got"]]
    broken = [b["request"] for a, b in zip(before, after) if a["want"] == a["got"] and b["want"] != b["got"]]
    return fixed, broken


def show(rows, tools):
    """Prints the score and every miss, with the names a model would see."""
    name = lambda job: tools[job]["name"] if job else "no tool"
    print(f"{score(rows)} of {len(rows)} right")
    for row in misses(rows):
        print(f"   {row['request']!r}: wanted {name(row['want'])}, got {name(row['got'])}")


# ---------- the repaired definitions the lesson arrives at ----------

GOOD_STATUS = ("Get the delivery status of one order. Returns where the parcel is now, whether it has shipped, and the date "
               "it should arrive. Use it when a customer asks where a package is, wants to track it, or says it is late.")
GOOD_HELP = ("Search the shop's help articles. They cover the returns policy, warranty, opening hours, delivery days and "
             "prices, and how to clean or repair a lamp. Use it for a question about the shop or a product in general.")


def fixed_tools():
    """After step 3 (one description) and step 4 (the other description, and both names)."""
    tools = fresh_tools()
    tools["status"] = {"name": "track_order", "description": GOOD_STATUS}
    tools["help"] = {"name": "search_help_articles", "description": GOOD_HELP}
    return tools


# Experiment 1: the kind of sentence both vendors ask for. It says what the tool is NOT for.
BOUNDARY = " Do not use it to refund an order, to get an invoice or to change the delivery address."

# Experiment 2: a tool that another team adds.
FIND_RECORDS = {"name": "find_records",
                "description": "Find any record in the shop: orders, customers, refunds, invoices, addresses, parcels, "
                               "products and help articles."}


def stuffed_tools():
    """The repaired tools, plus words copied from the two tasks they still miss."""
    tools = fixed_tools()
    tools["help"]["description"] += " Sunday, Sundays."
    tools["history"]["description"] += " Which orders did customer 88 place this year."
    return tools


def schema_of(job):
    """The one argument each tool takes. The same before and after, because this lesson changes words only."""
    if job == "help":
        properties = {"query": {"type": "string", "description": "What to look for"}}
    elif job == "history":
        properties = {"customer_id": {"type": "string", "description": "The customer's number"}}
    else:
        properties = {"order_id": {"type": "string", "description": "The order's number"}}
    if job == "address":
        properties["new_address"] = {"type": "string", "description": "Where it should go instead"}
    return {"type": "object", "properties": properties, "required": list(properties)}


def definitions(tools):
    """What would really be sent to a model: name, description and input_schema. The job is not in it."""
    return [{"name": t["name"], "description": t["description"], "input_schema": schema_of(job)} for job, t in tools.items()]


def estimate_tokens(obj):
    """The JSON text divided by 4 and rounded up. An estimate, not a tokenizer."""
    return -(-len(json.dumps(obj, ensure_ascii=False)) // 4)
