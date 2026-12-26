# Supplied for the lesson "From a one-line request to a design" (12-production/ai-system-design).
#
# Larkfield Homes does not exist. We invented this landlord, its traffic and every number below. No model runs.
# The four designs carry GUESSES of the kind you write down before anything is built. An eval replaces them later.
#
# NEEDS is what the product asks for. Each number is an answer that somebody at the company could give:
#   messages        repair messages a day
#   urgent          of 100 messages, how many are urgent (gas, water through the ceiling, no heating in winter)
#   staff_hours     hours a day that people can spend on these messages
#   reply_within    minutes in which a tenant should have an answer
#   wrong_allowed   of 100 messages, how many may send the wrong tradesperson
#   late_allowed    urgent messages a month that may wait in the normal queue
#   budget          dollars a month for model calls
#   price           the model price, as a multiple of today's
#
# A DESIGN has what one message costs and how often it goes wrong. Simplest first:
#   wrong           of 100 messages, how many send the wrong tradesperson
#   late            of 100 URGENT messages, how many are taken for normal ones
#   person          minutes of a person per message, on average
#   reply           minutes until the tenant has an answer
#   dollars         model calls for one message. 0.003 is 500 tokens in at $2 and 200 out at $10 per million
#   weeks           a guess of the time to build it
#
# Standard library only.

NEEDS = {"messages": 300, "urgent": 3, "staff_hours": 8, "reply_within": 60,
         "wrong_allowed": 8, "late_allowed": 3, "budget": 500, "price": 1}

DESIGNS = [
    {"name": "form", "what": "a form with fixed choices, no model. A person reads every message",
     "wrong": 6, "late": 8, "person": 4.0, "reply": 45, "dollars": 0, "weeks": 2},
    {"name": "draft", "what": "one model call sorts the message and drafts the answer. A person confirms every one",
     "wrong": 4, "late": 1, "person": 1.5, "reply": 45, "dollars": 0.003, "weeks": 5},
    {"name": "auto", "what": "the same call, and code sends the answer. A person sees only the doubtful ones",
     "wrong": 8, "late": 3, "person": 0.3, "reply": 1, "dollars": 0.003, "weeks": 9},
    {"name": "agent", "what": "a model in a loop that also calls the tradesperson and books the visit",
     "wrong": 7, "late": 3, "person": 0.2, "reply": 1, "dollars": 0.04, "weeks": 16},
]

# What we do not know yet: the lowest and the highest answer we would believe.
UNKNOWN = {"messages": (250, 320), "urgent": (2, 6), "staff_hours": (8, 12), "reply_within": (5, 120),
           "wrong_allowed": (5, 15), "late_allowed": (3, 10), "price": (1, 10)}

QUESTIONS = {"messages": "How many messages come in on a normal day?",
             "urgent": "Of 100 messages, how many are urgent?",
             "staff_hours": "How many hours a day can your people spend on this?",
             "reply_within": "How soon must a tenant have an answer?",
             "wrong_allowed": "How many wrong visits in 100 can you live with?",
             "late_allowed": "How many urgent messages a month may wait too long?",
             "price": "Which model will it be, and at what price?"}


# ---------- working versions of what the lesson builds ----------

def month(design, needs):
    """What a design means at this traffic."""
    a_month = needs["messages"] * 30
    return {"staff_hours": needs["messages"] * design["person"] / 60,                      # a day
            "late": a_month * needs["urgent"] / 100 * design["late"] / 100,
            "dollars": a_month * design["dollars"] * needs["price"]}


def broken_limits(design, needs):
    """The names of the limits this design does not keep. An empty list means that it fits."""
    m = month(design, needs)
    broken = []
    if m["staff_hours"] > needs["staff_hours"]:
        broken.append("staff hours")
    if m["late"] > needs["late_allowed"]:
        broken.append("late urgent")
    if design["wrong"] > needs["wrong_allowed"]:
        broken.append("wrong visits")
    if design["reply"] > needs["reply_within"]:
        broken.append("reply time")
    if m["dollars"] > needs["budget"]:
        broken.append("budget")
    return broken


def choose(needs, designs=DESIGNS):
    """The first design, simplest first, that keeps every limit. None when no design does."""
    for design in designs:
        if not broken_limits(design, needs):
            return design["name"]
    return None


def questions_that_matter(needs, unknown=UNKNOWN):
    """The unknowns whose lowest or highest answer leads to another design than today's guess."""
    now = choose(needs)
    return [name for name, ends in unknown.items() if any(choose({**needs, name: end}) != now for end in ends)]
