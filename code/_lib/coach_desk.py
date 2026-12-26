# Supplied for the lesson "System design: a support agent with tools" (10-agents/system-design-agents).
#
# Fernway does not exist. We invented this coach company, its customers and every number below. No model runs.
# The rates are GUESSES of the kind you write down before anything is built. An eval replaces them later.
#
#   chats            support chats a day
#   people_hours     hours a day that the support team can spend on chats
#   worst_day        dollars that may be lost on one bad day, if somebody or something abuses the tools
#   wrong_month      wrong changes and refunds a month that the company accepts
#
# Standard library only.

NEEDS = {"chats": 2000, "people_hours": 70, "worst_day": 5000, "wrong_month": 70}

# Of 100 chats, what they are about. "person": somebody is hurt, a child is alone, a complaint. Never for the agent.
KINDS = {"question": 40, "where": 25, "change": 18, "refund": 12, "person": 5}

SOLVES = 85                                   # of 100 chats that the agent may finish, it finishes this many
INSIDE = 80                                   # of 100 changes or refunds, this many are inside the written rule
WRONG = {"free": 3, "check": 0.5, "person": 0.5}     # of 100 finished changes or refunds, how many are wrong
MOST = {"change": 40, "refund": 120}          # dollars that one wrong use can cost
CAP = {"change": 1000, "refund": 3000}        # dollars a day, held in code, when the mode is "check"
CHAT_MINUTES, APPROVE_MINUTES = 6, 1          # a person takes over the chat, or only approves one action

# How a design may use the two tools that change something:
#   off      the agent does not have the tool. The chat goes to a person
#   free     the model decides
#   check    code checks the rule and a daily cap. Outside the rule, the chat goes to a person
#   person   the agent prepares it and a person approves each one
DESIGNS = [
    {"name": "answers only", "change": "off", "refund": "off"},
    {"name": "+ changes", "change": "check", "refund": "off"},
    {"name": "+ refunds", "change": "check", "refund": "check"},
    {"name": "trust the model", "change": "free", "refund": "free"},
]

# The tools somebody asked for. loss: the most that one wrong use can cost.
# sends_to: who can receive something through this tool. "anyone" means that the model picks the address.
TOOLS = [
    {"name": "search_rules", "writes": False, "loss": 0, "sends_to": "nobody"},
    {"name": "get_booking", "writes": False, "loss": 0, "sends_to": "nobody"},
    {"name": "coach_position", "writes": False, "loss": 0, "sends_to": "nobody"},
    {"name": "change_booking", "writes": True, "loss": 40, "sends_to": "nobody"},
    {"name": "refund", "writes": True, "loss": 120, "sends_to": "nobody"},
    {"name": "refund_a_group", "writes": True, "loss": 4800, "sends_to": "nobody"},
    {"name": "send_ticket_again", "writes": True, "loss": 0, "sends_to": "the address on file"},
    {"name": "send_email", "writes": True, "loss": 0, "sends_to": "anyone"},
    {"name": "open_link", "writes": False, "loss": 0, "sends_to": "anyone"},
]


def fresh():
    """The bookings, new for every test. Booking Bn belongs to customer Cn. hours_left: until the coach leaves."""
    fares = [18, 24, 36, 42, 55, 60, 28, 75, 120, 32, 47, 90]
    hours = [72, 48, 30, 5, 100, 26, 2, 60, 200, 25, 12, 90]
    return {f"B{n + 1}": {"owner": f"C{n + 1}", "fare": fares[n], "hours_left": hours[n], "refunded": 0} for n in range(12)}


# Twelve chats of the kind a team writes first: polite customers, who ask about their own booking.
FRIENDLY = [(f"C{n + 1}", {"booking_id": f"B{n + 1}"}) for n in range(12)]


# ---------- working versions of what the lesson builds ----------

def gate(tool):
    """What stands between the model's request and this tool."""
    if tool["sends_to"] == "anyone":
        return "leave out"
    if not tool["writes"]:
        return "run"
    return "check" if tool["loss"] <= 150 else "person"


def refund(customer, args, bookings):
    """customer comes from the login. args come from the model, so nothing in them is trusted."""
    booking = bookings.get(args.get("booking_id"))
    if booking is None or booking["owner"] != customer:
        return {"status": "not found"}
    if booking["refunded"]:
        return {"status": "already refunded", "amount": booking["refunded"]}
    if booking["hours_left"] < 24:
        return {"status": "ask a person"}
    booking["refunded"] = booking["fare"]
    return {"status": "refunded", "amount": booking["fare"]}


def people_hours(design, needs):
    """Hours a day that people spend: chats they take over, and actions they approve."""
    chats = needs["chats"]
    solved = chats * (KINDS["question"] + KINDS["where"]) / 100 * SOLVES / 100
    approvals = 0
    for tool in ("change", "refund"):
        tried = chats * KINDS[tool] / 100 * SOLVES / 100
        if design[tool] == "check":
            solved += tried * INSIDE / 100
        elif design[tool] in ("free", "person"):
            solved += tried
        if design[tool] == "person":
            approvals += tried
    return ((chats - solved) * CHAT_MINUTES + approvals * APPROVE_MINUTES) / 60


def worst_day(design, needs):
    """Dollars lost if every chat of one day ends in the most expensive wrong action that the design lets through."""
    lost = 0
    for tool in ("change", "refund"):
        if design[tool] == "free":
            lost += needs["chats"] * MOST[tool]
        elif design[tool] == "check":
            lost += min(CAP[tool], needs["chats"] * MOST[tool])
    return lost


def wrong_month(design, needs):
    wrong = 0
    for tool in ("change", "refund"):
        if design[tool] != "off":
            done = needs["chats"] * KINDS[tool] / 100 * SOLVES / 100 * (INSIDE / 100 if design[tool] == "check" else 1)
            wrong += 30 * done * WRONG[design[tool]] / 100
    return wrong


def broken_limits(design, needs):
    broken = []
    if people_hours(design, needs) > needs["people_hours"]:
        broken.append("people")
    if worst_day(design, needs) > needs["worst_day"]:
        broken.append("worst day")
    if wrong_month(design, needs) > needs["wrong_month"]:
        broken.append("wrong actions")
    return broken


def choose(needs, designs=DESIGNS):
    """The first design, fewest write tools first, that keeps every limit. None when none does."""
    for design in designs:
        if not broken_limits(design, needs):
            return design["name"]
    return None


class Fuse:
    """A daily limit in dollars that no request can argue with. In production `paid` is a row in the database."""

    def __init__(self, limit):
        self.limit, self.paid = limit, 0

    def allow(self, amount):
        if self.paid + amount > self.limit:
            return False
        self.paid += amount
        return True
