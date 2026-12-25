# Supplied for the lesson "Testing code that calls a model" (8-building/testing-code-that-calls-a-model).
#
# Four kinds of thing live here, and the lesson keeps them apart:
#
#   1. REAL REPLIES, copied from code/_lib/json_runs.py, the recording made for the lesson
#      "Structured output". Nothing here calls a model, and nothing here was invented.
#        SmolLM2-135M-Instruct   HuggingFaceTB/SmolLM2-135M-Instruct at commit 12fd25f7,
#                                onnx/model_q4f16.onnx, in a desktop browser on WebGPU
#                                (Transformers.js 4.3.2), 2026-12-25
#        SmolLM2-1.7B-Instruct   HuggingFaceTB/SmolLM2-1.7B-Instruct at commit 31b70e2e,
#                                onnx/model_q4f16.onnx, on a GitHub Actions runner (CPU), 2026-12-25
#      Both: greedy decoding, at most 48 new tokens, one run per message. The copies are the
#      first 20 of that file's 100 support messages, in the file's order, under its two
#      prompts ("plain": one user message; "turns": the two examples as earlier turns), and
#      one extra reply (EXTRA) picked by us because it lacks a key.
#      The two models were recorded on DIFFERENT machines. Do not read the pair as a
#      benchmark. Here it only shows that a reply changes when what is behind the API changes.
#      A local model has no API, so the recording has no stop reason. It has a flag `cut`:
#      the run reached 48 tokens before the model stopped. real_reply() reports a cut run as
#      stop_reason "max_tokens" and every other run as "end". That mapping is ours.
#   2. Two DOCUMENTED EXAMPLES copied exactly from Anthropic's public docs on 2026-12-25:
#      DOC_TOOL_RESPONSE and DOC_TOOL_STREAM. Nobody ran a model to make them for this course.
#   3. The product under test: triage(), about twenty lines of ordinary Python, and four
#      broken copies of it (MUTANTS).
#   4. Working versions of what the lesson builds: FakeModel, request_key, Recorder, Replay.
#
# Standard library only.
import copy
import hashlib
import json
import re

# ---------- 1. real replies ----------

MODEL_SMALL = "SmolLM2-135M-Instruct"
MODEL_LARGE = "SmolLM2-1.7B-Instruct"

INSTRUCTIONS = '''Turn each support message into JSON with exactly these keys:
"category": one of "billing", "bug", "account", "shipping"
"order_id": the order number in the message, or null if there is none
"urgent": true or false
Reply with the JSON object only.'''

EXAMPLES = [
    ("I was charged twice for order K2210. Please refund one payment today, it is urgent.",
     '{"category": "billing", "order_id": "K2210", "urgent": true}'),
    ("The app closes when I open the settings page.",
     '{"category": "bug", "order_id": null, "urgent": false}'),
]

# `gold` is the answer a person wrote down for the message.
TICKETS = [
    {'id': 'acco3a', 'text': 'I want to delete my account once order N7303 is complete.', 'gold': {'category': 'account', 'order_id': 'N7303', 'urgent': False}},
    {'id': 'ship4b', 'text': 'The tracking page says order W8357 was delivered, but I have nothing. I need an answer right now.', 'gold': {'category': 'shipping', 'order_id': 'W8357', 'urgent': True}},
    {'id': 'bill1a', 'text': 'I was charged twice for order H5623.', 'gold': {'category': 'billing', 'order_id': 'H5623', 'urgent': False}},
    {'id': 'acco2c', 'text': 'Please change the email address on my account. I used the old one for order T1796.', 'gold': {'category': 'account', 'order_id': 'T1796', 'urgent': False}},
    {'id': 'ship2b', 'text': 'Order N6378 arrived with a broken screen. I need an answer right now.', 'gold': {'category': 'shipping', 'order_id': 'N6378', 'urgent': True}},
    {'id': 'ship3a', 'text': 'Please send order S4619 to my new address instead.', 'gold': {'category': 'shipping', 'order_id': 'S4619', 'urgent': False}},
    {'id': 'acco2e', 'text': 'Please change the email address on my account. This is urgent.', 'gold': {'category': 'account', 'order_id': None, 'urgent': True}},
    {'id': 'bill5d', 'text': 'My discount code was not applied at checkout.', 'gold': {'category': 'billing', 'order_id': None, 'urgent': False}},
    {'id': 'ship5e', 'text': 'You sent me the wrong size. It is urgent, please help today.', 'gold': {'category': 'shipping', 'order_id': None, 'urgent': True}},
    {'id': 'bug1a', 'text': 'The page for order L2584 shows an error when I open it.', 'gold': {'category': 'bug', 'order_id': 'L2584', 'urgent': False}},
    {'id': 'bill1c', 'text': 'I was charged twice for order T3607.', 'gold': {'category': 'billing', 'order_id': 'T3607', 'urgent': False}},
    {'id': 'bug4d', 'text': 'Every item appears twice in my list after the update.', 'gold': {'category': 'bug', 'order_id': None, 'urgent': False}},
    {'id': 'bug2d', 'text': 'The app crashes when I open the search screen.', 'gold': {'category': 'bug', 'order_id': None, 'urgent': False}},
    {'id': 'bug1c', 'text': 'The page for order N3045 shows an error when I open it.', 'gold': {'category': 'bug', 'order_id': 'N3045', 'urgent': False}},
    {'id': 'ship3b', 'text': 'Please send order J4484 to my new address instead. This is urgent.', 'gold': {'category': 'shipping', 'order_id': 'J4484', 'urgent': True}},
    {'id': 'ship2a', 'text': 'Order Y8599 arrived with a broken screen.', 'gold': {'category': 'shipping', 'order_id': 'Y8599', 'urgent': False}},
    {'id': 'bill5e', 'text': 'My discount code was not applied at checkout. This is urgent.', 'gold': {'category': 'billing', 'order_id': None, 'urgent': True}},
    {'id': 'ship3e', 'text': 'Please send my next parcel to my new address. It is urgent, please help today.', 'gold': {'category': 'shipping', 'order_id': None, 'urgent': True}},
    {'id': 'acco3e', 'text': 'I want to delete my account and all my data. I need an answer right now.', 'gold': {'category': 'account', 'order_id': None, 'urgent': True}},
    {'id': 'bug2e', 'text': 'The app crashes when I open the search screen. It is urgent, please help today.', 'gold': {'category': 'bug', 'order_id': None, 'urgent': True}},
]

# The text of a ticket by its id, for tests:  TICKET["ship3a"]
TICKET = {t["id"]: t["text"] for t in TICKETS}

# Each item is (the reply as the model wrote it, cut). The order is the order of TICKETS.
_SMALL_PLAIN = [
    ('{\n  "category": "billing",\n  "order_id": "K7303",\n  "urgent": false,\n  "delete_account": true,\n  "settings_page": null,\n  "re', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "tracking_page": "W8357",\n  "error": "no', True),
    ('{\n  "category": "billing",\n  "order_id": "K5623",\n  "urgent": false,\n  "replies": null,\n  "replies_count": 0,', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "settings_page": null,\n  "app_close": false,\n  "app', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "replies": null,\n  "replies_with_json": true', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "sending": null,\n  "sending_at": null,\n  "s', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "email": "email@gmail.com"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "discount_code": "123456"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "sending_at": null,\n  "sending_at_now": null', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "error": "The app closes when I open the settings page"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "replies": null,\n  "settings_page": null,\n  "re', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": true,\n  "update": "01/01/2022"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "sending_to": null,\n  "sending_to_null": null', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "error": "The app closed when I open the settings page"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K4484",\n  "urgent": false,\n  "reply": "no refund"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "screen_broken": null,\n  "app_closed": false,\n  "app', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "discount_code": "123456"\n}', False),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": true,\n  "sending_at": "2022-01-01"', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "delete_account": true,\n  "settings_page": null,\n  "app', True),
    ('{\n  "category": "billing",\n  "order_id": "K2210",\n  "urgent": false,\n  "sending_to": null,\n  "sending_to_sending":', True),
]
_SMALL_TURNS = [
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": "T1796", "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "suspension", "order_id": "S4619", "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": "K2210", "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": "K2210", "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": "J4484", "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": "K2210", "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
    ('{"category": "shipping", "order_id": null, "urgent": false}', False),
]
_LARGE_PLAIN = [
    ('{"category": "account", "order_id": "N7303", "urgent": true}', False),
    ('{"category": "account", "order_id": "W8357", "urgent": true}', False),
    ('{"category": "billing", "order_id": "H5623", "urgent": true}', False),
    ('{"category": "account", "order_id": "T1796", "urgent": true}', False),
    ('{"category": "account", "order_id": "N6378", "urgent": true}', False),
    ('{"category": "account", "order_id": "S4619", "urgent": false}', False),
    ('{"category": "account", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": false}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": false}', False),
    ('{"category": "billing", "order_id": "T3607", "urgent": true}', False),
    ('{"category": "account", "order_id": null, "urgent": false}', False),
    ('{"category": "bug", "order_id": null, "urgent": false}', False),
    ('{"category": "bug", "order_id": null, "urgent": false}', False),
    ('{"category": "account", "order_id": "J4484", "urgent": true}', False),
    ('{"category": "bug", "order_id": "Y8599", "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
    ('{"category": "account", "order_id": null, "urgent": true}', False),
    ('{"category": "account", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
]
_LARGE_TURNS = [
    ('{"category": "account", "order_id": "N7303", "urgent": true}', False),
    ('{"category": "account", "order_id": "W8357", "urgent": true}', False),
    ('{"category": "billing", "order_id": "H5623", "urgent": true}', False),
    ('{"category": "account", "order_id": "T1796", "urgent": false}', False),
    ('{"category": "bug", "order_id": "N6378", "urgent": true}', False),
    ('{"category": "account", "order_id": "S4619", "urgent": false}', False),
    ('{"category": "account", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": false}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": "L2584", "urgent": true}', False),
    ('{"category": "billing", "order_id": "T3607", "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": false}', False),
    ('{"category": "bug", "order_id": "N3045", "urgent": true}', False),
    ('{"category": "account", "order_id": "J4484", "urgent": true}', False),
    ('{"category": "bug", "order_id": "Y8599", "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
    ('{"category": "urgent", "order_id": null, "urgent": true}', False),
    ('{"category": "account", "order_id": null, "urgent": true}', False),
    ('{"category": "bug", "order_id": null, "urgent": true}', False),
]
RECORDED = {
    (MODEL_SMALL, "plain"): _SMALL_PLAIN, (MODEL_SMALL, "turns"): _SMALL_TURNS,
    (MODEL_LARGE, "plain"): _LARGE_PLAIN, (MODEL_LARGE, "turns"): _LARGE_TURNS,
}

# One more real reply, outside the first 20: message ship5c, the 135M model, the "turns" prompt.
# We picked it because the model left a key out.
EXTRA = {"id": "ship5c", "text": "You sent the wrong size in order R7491.",
         "gold": {"category": "shipping", "order_id": "R7491", "urgent": False},
         "model": MODEL_SMALL, "style": "turns",
         "reply": '{"category": "shipping", "order_id": "R7491"}', "cut": False}
TICKET[EXTRA["id"]] = EXTRA["text"]


def build_request(text, model=MODEL_SMALL, style="turns", max_tokens=48):
    """The request our product sends for one ticket. The prompt lives here.

    style "turns": the two examples are earlier turns of the conversation.
    style "plain": instructions, examples and the ticket in one user message.
    Both are the prompts of the recording, character for character.
    """
    if style == "turns":
        messages = []
        for i, (message, answer) in enumerate(EXAMPLES):
            start = INSTRUCTIONS + "\n\n" if i == 0 else ""
            messages.append({"role": "user", "content": f"{start}Message: {message}"})
            messages.append({"role": "assistant", "content": answer})
        messages.append({"role": "user", "content": f"Message: {text}"})
    elif style == "plain":
        lines = ["Turn the support message into JSON with exactly these keys:"] + INSTRUCTIONS.split("\n")[1:] + [""]
        for message, answer in EXAMPLES:
            lines += [f"Message: {message}", f"JSON: {answer}", ""]
        lines += [f"Message: {text}", "JSON:"]
        messages = [{"role": "user", "content": "\n".join(lines)}]
    else:
        raise ValueError(f"style is 'turns' or 'plain', not {style!r}")
    return {"model": model, "max_tokens": max_tokens, "messages": messages}


def ticket_of(request):
    """The ticket text inside a request made by build_request."""
    last = request["messages"][-1]["content"]
    line = [l for l in last.split("\n") if l.startswith("Message: ")][-1]
    return line[len("Message: "):]


def canonical(request):
    """One fixed spelling of a request: keys sorted, so two equal requests give equal text."""
    return json.dumps(request, sort_keys=True, ensure_ascii=False)


def reply(text, stop_reason="end"):
    """A reply in the shape our product reads. Use it to write a fake's script."""
    return {"text": text, "stop_reason": stop_reason}


_TABLE = {}
for (_model, _style), _runs in RECORDED.items():
    for _ticket, (_text, _cut) in zip(TICKETS, _runs):
        _TABLE[canonical(build_request(_ticket["text"], _model, _style))] = (_text, _cut)
_TABLE[canonical(build_request(EXTRA["text"], EXTRA["model"], EXTRA["style"]))] = (EXTRA["reply"], EXTRA["cut"])


class NotRecorded(LookupError):
    """We never ran this exact request, so there is no real reply to give."""


NETWORK = []        # every request that reached real_reply. On this page it stands for calls to the API


def real_reply(request):
    """What the model named in the request really wrote for exactly these messages.

    It is a table of 81 recorded replies, not a model. It raises NotRecorded for any
    request we never ran, and it never invents a reply.
    """
    NETWORK.append(copy.deepcopy(request))
    try:
        text, cut = _TABLE[canonical(request)]
    except KeyError:
        raise NotRecorded("We never ran this exact request (model, max_tokens and every message), "
                          "so there is no real reply for it.") from None
    return reply(text, "max_tokens" if cut else "end")


def recorded_reply(ticket_id, model=MODEL_SMALL, style="turns"):
    """The real reply to one ticket, for a test's script. It does not count as a call."""
    text, cut = _TABLE[canonical(build_request(TICKET[ticket_id], model, style))]
    return reply(text, "max_tokens" if cut else "end")


# ---------- 3. the product under test ----------

CATEGORIES = ["billing", "bug", "account", "shipping"]


class ModelError(Exception):
    """The call to the model failed: overloaded, timed out, rate limited."""

    def __init__(self, kind="error", message=""):
        super().__init__(f"{kind}: {message}" if message else kind)
        self.kind = kind


def problem(data, categories=CATEGORIES):
    """None when the parsed reply is a ticket we can use. Otherwise one line that says what is wrong."""
    if not isinstance(data, dict):
        return "it is not a JSON object"
    if sorted(data) != ["category", "order_id", "urgent"]:
        return "the keys must be exactly category, order_id and urgent"
    if not isinstance(data["category"], str) or (categories is not None and data["category"] not in categories):
        return "category must be one of billing, bug, account, shipping"
    oid = data["order_id"]
    if not (oid is None or (isinstance(oid, str) and re.fullmatch(r"[A-Z][0-9]{4}", oid))):
        return "order_id must be null or one capital letter and four digits"
    if not isinstance(data["urgent"], bool):
        return "urgent must be true or false"
    return None


def human(why):
    """The fallback: a person reads the ticket. `why` is a code for the dashboard and for on-call."""
    return {"queue": "human", "order_id": None, "urgent": None, "why": why}


def _triage(text, call, build, *, catch=True, check_stop=True, categories=CATEGORIES, cut_at=None):
    request = build(text if cut_at is None else text[:cut_at])
    if catch:
        try:
            answer = call(request)
        except ModelError:
            return human("model_error")
    else:
        answer = call(request)
    if check_stop and answer["stop_reason"] != "end":
        return human("cut_off" if answer["stop_reason"] == "max_tokens" else "not_finished")
    try:
        data = json.loads(answer["text"])
    except ValueError:
        return human("not_json")
    if problem(data, categories) is not None:
        return human("bad_shape")
    return {"queue": data["category"], "order_id": data["order_id"], "urgent": data["urgent"], "why": None}


def triage(text, call, build=build_request):
    """Send one support ticket to the model and decide which queue gets it. It never raises.

    `call` is anything that takes a request and returns {"text", "stop_reason"}:
    the real API, a fake, a recorder or a replay. `build` makes the request.
    """
    return _triage(text, call, build)


# Four broken copies of triage. Each differs from it in one small, realistic way.
def mutant_trusts_the_category(text, call, build=build_request):
    """Does not check the category against the list of queues."""
    return _triage(text, call, build, categories=None)


def mutant_ignores_the_stop_reason(text, call, build=build_request):
    """Parses the text without looking at the stop reason first."""
    return _triage(text, call, build, check_stop=False)


def mutant_lets_errors_escape(text, call, build=build_request):
    """Has no try around the call, so a failed call crashes the caller."""
    return _triage(text, call, build, catch=False)


def mutant_cuts_the_ticket(text, call, build=build_request):
    """Sends only the first 40 characters of the ticket, "to save tokens"."""
    return _triage(text, call, build, cut_at=40)


MUTANTS = {
    "trusts the category": mutant_trusts_the_category,
    "ignores the stop reason": mutant_ignores_the_stop_reason,
    "lets errors escape": mutant_lets_errors_escape,
    "cuts the ticket at 40 characters": mutant_cuts_the_ticket,
}


# ---------- a test runner small enough to read ----------

def run_suite(tests, impl=None):
    """Run each test function on one implementation. Returns [(test name, what went wrong)]."""
    impl = triage if impl is None else impl
    failures = []
    for test in tests:
        try:
            test(impl)
        except AssertionError as error:
            failures.append((test.__name__, str(error) or "an assert failed"))
        except Exception as error:                      # a crash in the code under test fails the test too
            failures.append((test.__name__, f"{type(error).__name__}: {error}"))
    return failures


def show(label, failures, total):
    """Print one line for a suite, and one line for each failure."""
    if failures:
        print(f"{label}: RED, {len(failures)} of {total} failed")
        for name, why in failures:
            print(f"   {name}: {why}")
    else:
        print(f"{label}: GREEN, {total} of {total} passed")


def mutation_score(tests):
    """For each mutant: the name of the first test that fails on it, or None if it survived."""
    killed = {}
    for name, mutant in MUTANTS.items():
        failures = run_suite(tests, mutant)
        killed[name] = failures[0][0] if failures else None
    return killed


def run_all(call, build=build_request, impl=None):
    """Triage the 20 tickets. `routed`: not sent to a person. `right`: equal to what a person wrote down."""
    impl = triage if impl is None else impl
    results = [impl(t["text"], call, build) for t in TICKETS]
    routed = sum(r["queue"] != "human" for r in results)
    right = sum({"category": r["queue"], "order_id": r["order_id"], "urgent": r["urgent"]} == t["gold"]
                for r, t in zip(results, TICKETS))
    return {"routed": routed, "right": right, "results": results}


# ---------- 4. working versions of what the lesson builds ----------

class FakeModel:
    """Stands where the model's API would be. It answers from a script and keeps what it was sent."""

    def __init__(self, *script):
        self.script = list(script)      # replies to give, in order. An exception in the script is raised
        self.requests = []              # every request the code under test sent

    def __call__(self, request):
        self.requests.append(copy.deepcopy(request))
        assert self.script, "the code called the model more often than the test expected"
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def test_routes_a_good_reply(triage):
    fake = FakeModel(reply('{"category": "billing", "order_id": "H5623", "urgent": false}'))   # made up by us
    ticket = triage("I was charged twice for order H5623.", fake)
    assert ticket["queue"] == "billing" and ticket["order_id"] == "H5623", ticket
    assert len(fake.requests) == 1, "one ticket should be one call to the model"


def test_model_down(triage):
    fake = FakeModel(ModelError("overloaded"))        # made up by us: a failure on demand
    ticket = triage("I was charged twice for order H5623.", fake)
    assert ticket == human("model_error"), ticket


def test_unknown_category(triage):
    fake = FakeModel(recorded_reply("ship3a"))        # real: the 135M model invented a category
    ticket = triage(TICKET["ship3a"], fake)
    assert ticket["queue"] == "human", ticket


def test_cut_reply(triage):
    fake = FakeModel(recorded_reply("acco3a", style="plain"))     # real: cut off at 48 tokens
    ticket = triage(TICKET["acco3a"], fake)
    assert ticket["why"] == "cut_off", ticket


def test_sends_whole_ticket(triage):
    text = TICKET["ship4b"]
    fake = FakeModel(recorded_reply("ship4b"))
    triage(text, fake)
    sent = fake.requests[0]["messages"][-1]["content"]
    assert text in sent, f"the model was sent {sent!r}"


BASE_TESTS = [test_routes_a_good_reply, test_model_down]
FULL_TESTS = BASE_TESTS + [test_unknown_category, test_cut_reply, test_sends_whole_ticket]


def request_key(request):
    """A short id for a request. Two requests share it only if everything that is sent is the same."""
    return hashlib.sha256(json.dumps(request, sort_keys=True).encode("utf-8")).hexdigest()[:12]


class CassetteMiss(LookupError):
    """The code sent a request that is not in the recording."""


class Recorder:
    """Passes each request on to `call` and files the reply in the cassette under the request's key."""

    def __init__(self, call, cassette, key=request_key):
        self.call, self.cassette, self.key = call, cassette, key

    def __call__(self, request):
        answer = self.call(request)
        self.cassette[self.key(request)] = {"request": copy.deepcopy(request), "reply": answer}
        return answer


class Replay:
    """Answers from the cassette and never calls a model. A request that is not there is an error."""

    def __init__(self, cassette, key=request_key):
        self.cassette, self.key, self.hits = cassette, key, 0

    def __call__(self, request):
        k = self.key(request)
        if k not in self.cassette:
            raise CassetteMiss(f"no recording under key {k}. Something that is sent has changed. "
                               "Look at the difference, then record again.")
        self.hits += 1
        return self.cassette[k]["reply"]


# ---------- 2. Anthropic's documented examples ----------

# Anthropic, "Handle tool calls", the example under
# "Example API response with a tool_use content block".
# https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
DOC_TOOL_RESPONSE = {
    "id": "msg_01Aq9w938a90dw8q",
    "model": "claude-opus-5-6",
    "stop_reason": "tool_use",
    "role": "assistant",
    "content": [
        {"type": "text", "text": "I'll check the current weather in San Francisco for you."},
        {"type": "tool_use", "id": "toolu_01A09q90qw90lq917835lq9", "name": "get_weather",
         "input": {"location": "San Francisco, CA", "unit": "celsius"}},
    ],
}

# Anthropic, "Streaming messages", the response under "Streaming request with tool use".
# https://platform.claude.com/docs/en/build-with-claude/streaming
DOC_TOOL_STREAM = r'''event: message_start
data: {"type":"message_start","message":{"id":"msg_014p7gG3wDgGV9EUtLvnow3U","type":"message","role":"assistant","model":"claude-opus-5","stop_sequence":null,"usage":{"input_tokens":472,"output_tokens":2},"content":[],"stop_reason":null}}

event: content_block_start
data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}

event: ping
data: {"type": "ping"}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Okay"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":","}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" let"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"'s"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" check"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" the"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" weather"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" for"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" San"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" Francisco"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":","}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" CA"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":":"}}

event: content_block_stop
data: {"type":"content_block_stop","index":0}

event: content_block_start
data: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_01T1x1fJ34qAmk2tNTrN7Up6","name":"get_weather","input":{}}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":""}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\"location\":"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" \"San"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" Francisc"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"o,"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" CA\"}"}}

event: content_block_stop
data: {"type":"content_block_stop","index":1}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"tool_use","stop_sequence":null},"usage":{"output_tokens":89}}

event: message_stop
data: {"type":"message_stop"}

'''

# The documented stream as a list of parsed events, in order: 27 dictionaries.
STREAM_EVENTS = [json.loads(line[len("data: "):]) for line in DOC_TOOL_STREAM.split("\n") if line.startswith("data: ")]

# The error event from the same page ("Example error"), for a stream that fails after it began.
DOC_ERROR_EVENT = {"type": "error", "error": {"type": "overloaded_error", "message": "Overloaded"}}


def read_stream(events):
    """Add up the events of a stream, however many arrived.

    Returns {"text", "tool_calls", "stop_reason", "finished", "error"}.
    A tool call is listed once its block has closed and its arguments parse.
    `finished` is True only if the message_stop event arrived.
    """
    text, blocks, calls = "", {}, []
    out = {"stop_reason": None, "finished": False, "error": None}
    for event in events:
        kind = event["type"]
        if kind == "content_block_start" and event["content_block"]["type"] == "tool_use":
            block = event["content_block"]
            blocks[event["index"]] = {"id": block["id"], "name": block["name"], "json": ""}
        elif kind == "content_block_delta":
            delta = event["delta"]
            if delta["type"] == "text_delta":
                text += delta["text"]
            elif delta["type"] == "input_json_delta":
                blocks[event["index"]]["json"] += delta["partial_json"]
        elif kind == "content_block_stop" and event["index"] in blocks:
            block = blocks[event["index"]]
            try:
                calls.append({"id": block["id"], "name": block["name"], "input": json.loads(block["json"] or "{}")})
            except ValueError:
                pass
        elif kind == "message_delta":
            out["stop_reason"] = event["delta"].get("stop_reason")
        elif kind == "message_stop":
            out["finished"] = True
        elif kind == "error":
            out["error"] = event["error"]["type"]
    return {"text": text, "tool_calls": calls, **out}


def calls_to_run(result):
    """The tool calls that are safe to run: all of them, or none.

    Anthropic's rule: run them only if the stream ended with message_stop and the stop reason is tool_use.
    """
    if result["finished"] and result["stop_reason"] == "tool_use" and result["error"] is None:
        return result["tool_calls"]
    return []


def mutant_runs_closed_blocks(result):
    """A broken calls_to_run: it runs any call whose block has closed, finished stream or not."""
    return result["tool_calls"]


# ---------- for the exercise on secrets ----------

# One cassette entry at the level of HTTP, as a recording library would store it.
# The key and the customer's address are MADE UP by us. The reply's text is REAL: it is what the
# 135M model wrote for ticket acco2e with the "plain" prompt, and it holds an address the model made up.
def wire_entry():
    body = build_request("Please change the email address on my account to customer4821@example.com. This is urgent.",
                         style="plain")
    return {
        "request": {"method": "POST", "url": "https://api.example.com/v1/messages",
                    "headers": {"x-api-key": "sk-made-up-0000-not-a-real-key", "content-type": "application/json"},
                    "body": body},
        "response": {"status": 200,
                     "headers": {"request-id": "req_made_up_01", "content-type": "application/json"},
                     "body": recorded_reply("acco2e", style="plain")},
    }


EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def mask_emails(value):
    """Replace every email address in a string, or in every string inside a list or dictionary."""
    if isinstance(value, str):
        return EMAIL.sub("<email>", value)
    if isinstance(value, list):
        return [mask_emails(v) for v in value]
    if isinstance(value, dict):
        return {k: mask_emails(v) for k, v in value.items()}
    return value
