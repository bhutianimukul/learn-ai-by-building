# Supplied for the lesson "Patterns 4: planning" (10-agents/pattern-planning).
#
# The job: arrange a training for 8 people. A day everyone has free, a room, lunch, one invitation.
#
#   1. World: a small office made up by us, with six tools. Its name decides what goes wrong.
#   2. ask_planner(), ask_writer(): STAND-INS for two model calls. Rules, not a neural network.
#      The planner sees only what is passed to it: the finished steps and the failures.
#   3. Working versions of what the lesson builds.
#   4. The bill. Tokens are characters / 4 of the text a program would send and get back.
#
# widgets/pattern-planning.js holds a copy of this logic. Standard library only.
import json

GOAL = ("Arrange a training for 8 people: Ana, Ben, Caro, Dev and four guests. Find a day they all have free, "
        "a room, and lunch for at most 200 euros. Then send one invitation.")
SEATS, BUDGET = 8, 200

# ---------- the office ----------

TOOLS = {
    "first_free_day": {"needs": ["not_on"], "what": "The first day everyone has free, leaving out the days in not_on."},
    "find_room": {"needs": ["day", "seats", "not_rooms"], "what": "A room that looks free on that day, leaving out not_rooms."},
    "order_lunch": {"needs": ["day", "seats", "menu"], "what": "Order lunch, warm or cold. Returns the order and its price."},
    "cancel_lunch": {"needs": ["order"], "what": "Cancel a lunch order."},
    "book_room": {"needs": ["room", "day"], "what": "Book a room for a day."},
    "send_invite": {"needs": ["day", "room"], "what": "Send the invitation to everyone."},
}
# What goes wrong in each office. The planner is never told.
WORLDS = {
    "calm": "nothing goes wrong",
    "taken": "somebody books Birch for Tuesday just before you",
    "full": "as taken, and no other room is free on Tuesday",
    "dear": "a warm lunch on Tuesday costs 240 euros",
    "hopeless": "every booking fails",
}


class ToolError(Exception):
    pass


class World:
    """The office. It remembers what was really done, whatever the program believes."""

    def __init__(self, name="calm"):
        if name not in WORLDS:
            raise ValueError(f"No world is called {name!r}. The names are {', '.join(WORLDS)}.")
        self.name, self.lunches, self.bookings, self.invites, self.log, self.orders = name, {}, [], [], [], 0

    def use(self, tool, args):
        """Run one tool. Returns text, or raises ToolError."""
        self.log.append(tool)
        return getattr(self, tool)(**args)

    def first_free_day(self, not_on):
        for day in ("Tue", "Thu"):
            if day not in not_on:
                return day
        raise ToolError("no other day is free for everyone")

    def find_room(self, day, seats, not_rooms):
        for room in ("Birch", "Cedar"):
            if room not in not_rooms and not (self.name == "full" and day == "Tue" and room == "Cedar"):
                return room
        raise ToolError(f"no room for {seats} on {day}")

    def order_lunch(self, day, seats, menu):
        price = seats * (12 if menu == "cold" else 30 if self.name == "dear" and day == "Tue" else 20)
        self.orders += 1
        self.lunches[f"L-{self.orders}"] = {"day": day, "euros": price}
        return f"L-{self.orders} for {price} euros"

    def cancel_lunch(self, order):
        if order not in self.lunches:
            raise ToolError(f"there is no order {order}")
        del self.lunches[order]
        return f"{order} cancelled"

    def book_room(self, room, day):
        if self.name == "hopeless" or (self.name in ("taken", "full") and (room, day) == ("Birch", "Tue")):
            raise ToolError(f"{room} was booked for {day} a minute ago")
        self.bookings.append(f"{room} on {day}")
        return f"{room} booked for {day}"

    def send_invite(self, day, room):
        self.invites.append(f"{day}, {room}")
        return "sent"

    def state(self):
        lunches = [f"{k} {v['day']} {v['euros']}" for k, v in self.lunches.items()]
        return {"booked": self.bookings, "lunches": lunches, "invites": self.invites}


# ---------- the stand-ins for a model ----------

SYSTEM = "You arrange meetings. Reply with the steps that are still to do, as JSON. Write $s1 for the result of step s1. Tools: " + json.dumps(TOOLS)
CALLS = []                                       # one entry per model call: what went in and came out


def reset():
    CALLS.clear()


def _record(kind, done, failures, reply):
    sent = SYSTEM + GOAL + json.dumps(done) + json.dumps(failures)
    CALLS.append({"kind": kind, "input": -(-len(sent) // 4), "output": -(-len(reply) // 4)})


def _plan(done, failures, lunch_last):
    ids = [int(s["id"][1:]) for s in done]
    n, steps = max(ids, default=0), []

    def add(tool, **args):
        nonlocal n
        n += 1
        steps.append({"id": f"s{n}", "tool": tool, "input": args})
        return f"$s{n}"

    of = lambda tool: [s for s in done if s["tool"] == tool]
    lost_days = [f["input"]["day"] for f in failures if f["tool"] == "find_room"]
    days = [s for s in of("first_free_day") if s["result"] not in lost_days]
    cancelled = [s["input"]["order"] for s in of("cancel_lunch")]
    orders = [s for s in of("order_lunch") if s["result"].split()[0] not in cancelled]
    price = lambda s: int(s["result"].split()[2])

    if days:
        today, day = days[-1]["result"], f"${days[-1]['id']}"
    for s in orders:                             # a lunch for a lost day, or one that is too dear
        if not days or s["input"]["day"] != today or price(s) > BUDGET:
            add("cancel_lunch", order=s["result"].split()[0])
    good = [s for s in orders if days and s["input"]["day"] == today and price(s) <= BUDGET]
    if not days:
        today, day = None, add("first_free_day", not_on=lost_days)

    lost_rooms = [f["input"]["room"] for f in failures if f["tool"] == "book_room" and f["input"]["day"] == today]
    booked = [s for s in of("book_room") if s["input"]["day"] == today]
    rooms = [s for s in of("find_room") if s["input"]["day"] == today and s["result"] not in lost_rooms]
    room = f"${rooms[-1]['id']}" if rooms else None if booked else add("find_room", day=day, seats=SEATS, not_rooms=lost_rooms)

    def lunch():
        if not good:
            dear = any(price(s) > BUDGET for s in of("order_lunch"))
            add("order_lunch", day=day, seats=SEATS, menu="cold" if dear else "warm")
    if not lunch_last:
        lunch()
    if not booked:
        add("book_room", room=room, day=day)
    if lunch_last:
        lunch()
    if not of("send_invite"):
        add("send_invite", day=day, room=room)
    return steps


def ask_planner(done=(), failures=(), first_only=False, lunch_last=False):
    """STAND-IN for a model that plans. Returns the steps still to do: [] when nothing is left.

    first_only=True asks for the next step alone, as a step-by-step agent does.
    """
    done, failures = list(done), list(failures)
    steps = _plan(done, failures, lunch_last)[:1 if first_only else None]
    _record("next step" if first_only else "plan", done, failures, json.dumps(steps))
    return steps


def ask_writer(done):
    """STAND-IN for the last call, which tells the user what was done."""
    invite = next((s for s in done if s["tool"] == "send_invite"), None)
    text = f"The training is on {invite['input']['day']} in {invite['input']['room']}." if invite else "I could not arrange the training."
    _record("answer", done, [], text)
    return text


def bill(calls=None):
    calls = CALLS if calls is None else calls
    return {"calls": len(calls), "input": sum(c["input"] for c in calls), "output": sum(c["output"] for c in calls)}


# ---------- working versions of what the lesson builds ----------

def check_plan(plan, done=()):
    problems, known = [], {s["id"] for s in done}
    for step in plan:
        if step["tool"] not in TOOLS:
            problems.append(f"{step['id']}: no tool named {step['tool']}")
        else:
            for name in TOOLS[step["tool"]]["needs"]:
                if name not in step["input"]:
                    problems.append(f"{step['id']}: {name} is missing")
        for value in step["input"].values():
            if isinstance(value, str) and value.startswith("$") and value[1:] not in known:
                problems.append(f"{step['id']}: {value} is not known yet")
        known.add(step["id"])
    return problems


def fill(args, done):
    results = {f"${s['id']}": s["result"] for s in done}
    return {name: results.get(v, v) if isinstance(v, str) else v for name, v in args.items()}


def execute(world, plan, done, expect=None):
    """Run the steps in order. Adds each finished step to `done`. Returns the failure, or None."""
    for step in plan:
        args = fill(step["input"], done)
        try:
            result = world.use(step["tool"], args)
        except ToolError as error:
            return {"tool": step["tool"], "input": args, "error": str(error)}
        done.append({"id": step["id"], "tool": step["tool"], "input": args, "result": result})
        problem = expect(step, result) if expect else None
        if problem:
            return {"tool": step["tool"], "input": args, "error": problem}
    return None


def plan_and_run(world, max_plans=4, expect=None, lunch_last=False):
    done, failures = [], []
    for _ in range(max_plans):
        plan = ask_planner(done, failures, lunch_last=lunch_last)
        if check_plan(plan, done):
            break
        failed = execute(world, plan, done, expect)
        if failed is None:
            return ask_writer(done)
        failures.append(failed)
    return "stopped: " + (failures[-1]["error"] if failures else "the plan was not valid")


def step_by_step(world, max_steps=20):
    done, failures = [], []
    for _ in range(max_steps):
        steps = ask_planner(done, failures, first_only=True)
        if not steps:                            # this call found nothing left to do: it is the answer
            return "done"
        failed = execute(world, steps, done)
        if failed:
            failures.append(failed)
    return "stopped: too many steps"


# ---------- time ----------

SECONDS = {"first_free_day": 4, "find_room": 2, "order_lunch": 4, "book_room": 3, "send_invite": 1, "cancel_lunch": 1}
