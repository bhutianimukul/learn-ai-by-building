"""Testing code that calls a model: a fake, a recording, and where a test stops and an eval starts.

Run:  python testing-code-that-calls-a-model.py      no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/model_tests.py from this repository.

The idea. Code that calls a model has two halves, and they need different checks.
Your half is ordinary code: it builds a request, reads a stop reason, parses, validates,
falls back. It has one right behaviour for each reply, so it gets unit tests, with the model
replaced by something that answers from a script (a FAKE) or from a file (a REPLAY).
The model's half is not yours and not fixed: how often its answer is right is a rate, and a
rate is measured by an EVAL on many inputs. A green test suite says nothing about that rate.
In one line each: a fake tests your code. A replay tests your code against the model as it
answered on recording day. Only an eval says anything about the model.

Where the replies in this file come from. Every model reply is a COPY of a recording that is
already in this repository (code/_lib/json_runs.py): two small open models, SmolLM2-135M-Instruct
in a desktop browser and SmolLM2-1.7B-Instruct on a GitHub Actions runner, 2026-12-25, greedy,
at most 48 new tokens, one run per message, the first 20 of 100 support messages. The two
were recorded on different machines, so this file never compares their quality. The tool
request and the stream in steps 8 and 9 are Anthropic's documented examples. Everything typed
by us is marked "made up". Nothing here says what Claude or GPT would do.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, and the rest in Go deeper:
  1. a fake model, and two tests of the code around the model
  2. four mutants, and the three tests that kill the ones a happy-path test lets live
  3. record and replay, with a key made of the whole request, and a miss that fails
  4. a stale cassette: the prompt is edited, and a key without the prompt keeps the suite green
  5. a green suite and a broken product: the line between a test and an eval
  6. exact text against a property, when the model changes
  7. secrets and personal data in a recording
  8. tool dispatch, tested with a documented reply as the fake's script
  9. a stream cut short, tested at every possible cut
"""

import copy
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import model_tests as lib
from model_tests import (BASE_TESTS, DOC_ERROR_EVENT, DOC_TOOL_RESPONSE, EXTRA, MODEL_LARGE, MODEL_SMALL, MUTANTS,
                         NETWORK, RECORDED, STREAM_EVENTS, TICKET, TICKETS, CassetteMiss, ModelError, NotRecorded,
                         Recorder, build_request, calls_to_run, human, mask_emails, mutant_runs_closed_blocks,
                         mutation_score, problem, read_stream, real_reply, recorded_reply, reply, run_all, run_suite,
                         show, ticket_of, triage, wire_entry)


# ----- 0. the copies are still equal to the recording they were copied from -------------------

def check_copies():
    """If the source recording is here, every copied reply must equal it. Returns what was compared."""
    try:
        import json_runs as source
    except ImportError:
        return "json_runs.py is not beside model_tests.py, so the copies were not compared"
    assert lib.INSTRUCTIONS == source.INSTRUCTIONS and lib.EXAMPLES == source.EXAMPLES
    assert TICKETS == source.INPUTS[:20], "the 20 tickets are no longer the first 20 inputs of the recording"
    for (model, style), copies in RECORDED.items():
        runs = (source.RUNS if model == MODEL_SMALL else source.RUNNER)[style]["ask"][:20]
        assert copies == [(run["reply"], run["cut"]) for run in runs], f"the copies for {model}, {style} differ"
        for ticket in TICKETS:                           # and the prompt is the recording's prompt
            builder = source.prompt_turns if style == "turns" else source.prompt_plain
            assert build_request(ticket["text"], model, style)["messages"] == builder(ticket["text"])
    index = [item["id"] for item in source.INPUTS].index(EXTRA["id"])
    run = source.RUNS["turns"]["ask"][index]
    assert (EXTRA["text"], EXTRA["reply"], EXTRA["cut"]) == (source.INPUTS[index]["text"], run["reply"], run["cut"])
    return "81 copied replies equal the recording in json_runs.py"


# ----- 1. a fake model ------------------------------------------------------------------------

class FakeModel:
    """Stands where the model's API would be. It answers from a script and keeps what it was sent.

    A fake is a copy of what YOU believe the model sends. It can produce any reply on demand,
    including the failures a live model will not produce when you ask. It cannot tell you
    whether the model ever writes the reply you scripted.
    """

    def __init__(self, *script):
        self.script = list(script)      # replies to give, in order. An exception in the script is raised
        self.requests = []              # every request the code under test sent

    def __call__(self, request):
        self.requests.append(copy.deepcopy(request))
        # A call nobody scripted must fail the test. A fake that answers anything hides a loop.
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


# ----- 2. three tests that use what the model really wrote --------------------------------------

def test_unknown_category(triage):
    # REAL reply: the 135M model, ticket ship3a. It invented the category "suspension".
    fake = FakeModel(recorded_reply("ship3a"))
    ticket = triage(TICKET["ship3a"], fake)
    assert ticket["queue"] == "human", f"'suspension' is not one of our queues. Got {ticket}"


def test_cut_reply(triage):
    # REAL reply: the 135M model, one-message prompt, ticket acco3a. It stopped at the 48-token limit.
    fake = FakeModel(recorded_reply("acco3a", style="plain"))
    ticket = triage(TICKET["acco3a"], fake)
    assert ticket["why"] == "cut_off", f"on-call must see that the reply was cut off. Got {ticket}"


def test_sends_whole_ticket(triage):
    text = TICKET["ship4b"]                            # 97 characters
    fake = FakeModel(recorded_reply("ship4b"))
    triage(text, fake)
    sent = fake.requests[0]["messages"][-1]["content"]
    assert text in sent, f"the model was sent {sent!r}"


SUITE = [test_routes_a_good_reply, test_model_down, test_unknown_category, test_cut_reply, test_sends_whole_ticket]


# ----- 3. record and replay ---------------------------------------------------------------------

def request_key(request):
    """A short id for a request. Two requests share it only if EVERYTHING that is sent is the same.

    Hash the whole body. Any field you leave out is a field that can change without a miss.
    Where a platform puts the model's name in the URL, or a version flag in a header, add those too.
    """
    text = json.dumps(request, sort_keys=True)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]


class Replay:
    """Answers from the cassette and never calls a model."""

    def __init__(self, cassette, key=request_key):
        self.cassette, self.key, self.hits = cassette, key, 0

    def __call__(self, request):
        k = self.key(request)
        if k not in self.cassette:
            # Never fall through to the real API here: that is a paid, slow call inside a unit test,
            # and it makes the test pass without the recording.
            raise CassetteMiss(f"no recording under key {k}. Something that is sent has changed. "
                               "Look at the difference, then record again.")
        self.hits += 1
        return self.cassette[k]["reply"]


def record_all(key, build=build_request):
    """Run the 20 tickets once against the recorded replies and return the cassette."""
    cassette = {}
    recorder = Recorder(real_reply, cassette, key=key)
    for ticket in TICKETS:
        triage(ticket["text"], recorder, build)
    return cassette


# ----- 4. the tempting key ----------------------------------------------------------------------

def ticket_key(request):
    """The bug: only the ticket goes into the key, because only the ticket differs between calls."""
    return request_key(ticket_of(request))


def one_message(text):
    """The prompt after an edit: someone tidied it into one message. (The recording's "plain" prompt.)"""
    return build_request(text, style="plain")


def larger_model(text):
    """The request after the model was swapped."""
    return build_request(text, model=MODEL_LARGE)


# ----- 6. exact text against a property ---------------------------------------------------------

def usable(answer):
    """A property of a reply: it is finished, it parses, and it is a ticket our code can use."""
    if answer["stop_reason"] != "end":
        return False
    try:
        return problem(json.loads(answer["text"])) is None
    except ValueError:
        return False


# ----- 7. secrets and personal data -------------------------------------------------------------

SECRET_HEADERS = {"authorization", "x-api-key"}


def scrub(entry):
    """A copy of one recorded exchange that is safe to commit."""
    entry = copy.deepcopy(entry)
    for name in entry["request"]["headers"]:
        if name.lower() in SECRET_HEADERS:
            entry["request"]["headers"][name] = "<removed>"
    entry["request"]["body"] = mask_emails(entry["request"]["body"])      # what the customer typed
    entry["response"]["body"] = mask_emails(entry["response"]["body"])    # what the model wrote back
    return entry


def scrubbed_key(request):
    """The key is made from the scrubbed request, when recording AND when replaying."""
    return request_key(mask_emails(request))


# ----- 8. tool dispatch -------------------------------------------------------------------------

def dispatch(response, functions):
    """Run the tool requests of one Anthropic response. One result per request, failures included."""
    if response["stop_reason"] != "tool_use":
        return []
    results = []
    for block in response["content"]:
        if block["type"] != "tool_use":
            continue
        try:
            content, is_error = str(functions[block["name"]](**block["input"])), False
        except Exception as error:                      # a missing tool and a failing tool are results too
            content, is_error = f"Error: {type(error).__name__}: {error}", True
        results.append({"type": "tool_result", "tool_use_id": block["id"], "content": content, "is_error": is_error})
    return results


def main():
    print("0. THE COPIES")
    print("  ", check_copies())

    print("\n1. A FAKE MODEL")
    show("   two tests", run_suite([test_routes_a_good_reply, test_model_down], triage), 2)
    assert run_suite(BASE_TESTS, triage) == [], "the supplied copies of the two tests pass too"
    fake = FakeModel(reply("a"), ModelError("timeout"))
    assert fake({"n": 1}) == reply("a") and fake.requests == [{"n": 1}]
    try:
        fake({"n": 2})
        raise SystemExit("the scripted error was not raised")
    except ModelError as error:
        assert error.kind == "timeout"
    try:
        fake({"n": 3})
        raise SystemExit("an unscripted call was answered")
    except AssertionError:
        print("   a third, unscripted call fails the test")

    print("\n2. MUTANTS")
    for label, tests in (("happy path only", [test_routes_a_good_reply]), ("the first two tests", SUITE[:2]),
                         ("all five tests", SUITE)):
        score = mutation_score(tests)
        killed = sum(v is not None for v in score.values())
        print(f"   {label}: killed {killed} of {len(score)}")
        for name, by in score.items():
            print(f"      {name:34} {'killed by ' + by if by else 'SURVIVED'}")
    assert run_suite(SUITE, triage) == [], "the suite must pass on the real code"
    assert sum(v is not None for v in mutation_score([test_routes_a_good_reply]).values()) == 0
    assert sum(v is not None for v in mutation_score(SUITE[:2]).values()) == 1
    assert all(mutation_score(SUITE).values())
    assert len(TICKET["ship4b"]) == 97 and len("I was charged twice for order H5623.") == 36

    print("\n3. RECORD AND REPLAY")
    NETWORK.clear()
    cassette = record_all(request_key)
    print(f"   recorded {len(cassette)} requests with {len(NETWORK)} calls to the model")
    assert len(cassette) == 20 and len(NETWORK) == 20
    NETWORK.clear()
    replay = Replay(cassette)
    result = run_all(replay)
    print(f"   replayed: {replay.hits} hits, {len(NETWORK)} calls to the model, routed {result['routed']} of 20")
    assert (replay.hits, len(NETWORK), result["routed"]) == (20, 0, 19)
    try:
        triage("A ticket nobody recorded.", replay)                      # made up by us
        raise SystemExit("a miss did not fail")
    except CassetteMiss as miss:
        print("   a new ticket:", miss)
    a, b = build_request("x"), build_request("x", model=MODEL_LARGE)
    assert request_key(a) != request_key(b) and request_key(a) == request_key(json.loads(json.dumps(a)))
    assert request_key(a) != request_key(build_request("x", max_tokens=96))
    assert request_key(a) != request_key(build_request("x", style="plain"))
    print("   key of the first ticket's request:", request_key(build_request(TICKETS[0]["text"])))

    print("\n4. A STALE CASSETTE")
    for edit_name, edited in (("the prompt is put into one message", one_message),
                              ("the model is swapped for the 1.7B one", larger_model)):
        print("  ", edit_name)
        for key_name, key in (("ticket only", ticket_key), ("whole request", request_key)):
            replay = Replay(record_all(key), key=key)                    # recorded BEFORE the edit
            try:
                after = run_all(replay, build=edited)                    # replayed AFTER the edit
                first = after["results"][0]["queue"]
                print(f"      key = {key_name:14} replay says: routed {after['routed']} of 20, first ticket -> {first}")
                assert key is ticket_key and after["routed"] == 19 and replay.hits == 20
            except CassetteMiss:
                print(f"      key = {key_name:14} MISS on the first request: the suite is red, and it says why")
                assert key is request_key
        truth = run_all(real_reply, build=edited)
        print(f"      the model, asked today:  routed {truth['routed']} of 20, first ticket -> {truth['results'][0]['queue']}")
        if edited is one_message:
            assert truth["routed"] == 0 and truth["results"][0]["why"] == "cut_off"
        else:
            assert truth["routed"] == 19 and truth["results"][0]["queue"] == "account"

    print("\n5. A GREEN SUITE AND A BROKEN PRODUCT")
    show("   the suite", run_suite(SUITE, triage), len(SUITE))
    shipped = run_all(real_reply)
    print(f"   the product on 20 real tickets (135M model, examples as turns): "
          f"routed {shipped['routed']}, right {shipped['right']}")
    queues = sorted({r['queue'] for r in shipped['results']})
    print("   queues used:", queues)
    assert (shipped["routed"], shipped["right"]) == (19, 0) and queues == ["human", "shipping"]
    for label, build in (("135M model, one message", one_message), ("1.7B model, examples as turns", larger_model),
                         ("1.7B model, one message", lambda text: build_request(text, MODEL_LARGE, "plain"))):
        other = run_all(real_reply, build=build)
        print(f"   {label}: routed {other['routed']}, right {other['right']}")
    assert run_all(real_reply, build=one_message)["routed"] == 0
    assert run_all(real_reply, build=larger_model)["right"] == 5
    cut = sum(c for _, c in RECORDED[(MODEL_SMALL, "plain")])
    print(f"   of the 20 one-message replies of the 135M model, {cut} were cut off at 48 tokens")
    assert cut == 13

    print("\n6. EXACT TEXT AGAINST A PROPERTY")
    before = [recorded_reply(t["id"]) for t in TICKETS]                               # the 135M model
    after = [recorded_reply(t["id"], model=MODEL_LARGE) for t in TICKETS]             # the 1.7B model
    same_text = sum(x["text"] == y["text"] for x, y in zip(before, after))
    print(f"   asserts on the exact text recorded from the 135M model, run against the 1.7B model: "
          f"{same_text} of 20 pass")
    print(f"   asserts on a property (finished, parses, is a ticket): "
          f"{sum(map(usable, before))} of 20 before, {sum(map(usable, after))} of 20 after")
    assert same_text == 0 and sum(map(usable, before)) == 19 and sum(map(usable, after)) == 19

    print("\n7. SECRETS AND PERSONAL DATA")
    entry = wire_entry()
    raw, clean = json.dumps(entry), json.dumps(scrub(entry))
    print("   before: key in file:", "sk-made-up" in raw, "  addresses:", len(lib.EMAIL.findall(raw)))
    print("   after:  key in file:", "sk-made-up" in clean, "  addresses:", len(lib.EMAIL.findall(clean)))
    assert "sk-made-up" in raw and len(lib.EMAIL.findall(raw)) == 2
    assert "sk-made-up" not in clean and lib.EMAIL.findall(clean) == []
    assert scrub(entry)["response"]["body"]["text"].count("<email>") == 1 and entry == wire_entry()
    body = entry["request"]["body"]
    cassette = {scrubbed_key(body): {"request": mask_emails(body), "reply": entry["response"]["body"]}}
    assert Replay(cassette, key=scrubbed_key)(body)["stop_reason"] == "end"
    try:
        Replay(cassette, key=request_key)(body)
        raise SystemExit("a key made before scrubbing matched a cassette keyed after it")
    except CassetteMiss:
        print("   replay finds the scrubbed entry only if it scrubs the request before it makes the key")

    print("\n8. TOOL DISPATCH")
    ran = []

    def get_weather(location, unit="celsius"):
        ran.append(location)
        return f"15 degrees {unit}"

    results = dispatch(DOC_TOOL_RESPONSE, {"get_weather": get_weather})
    print("  ", results)
    assert ran == ["San Francisco, CA"] and results[0]["tool_use_id"] == "toolu_01A09q90qw90lq917835lq9"
    assert results[0]["is_error"] is False
    failed = dispatch(DOC_TOOL_RESPONSE, {})                              # the tool does not exist
    assert len(failed) == 1 and failed[0]["is_error"] is True
    not_asked = dict(DOC_TOOL_RESPONSE, stop_reason="max_tokens")         # made up by us: the same reply, cut off
    assert dispatch(not_asked, {"get_weather": get_weather}) == [] and ran == ["San Francisco, CA"]

    print("\n9. A STREAM CUT SHORT")
    total = len(STREAM_EVENTS)
    whole = read_stream(STREAM_EVENTS)
    print(f"   {total} events. The whole stream:", calls_to_run(whole))
    assert total == 27 and whole["text"] == "Okay, let's check the weather for San Francisco, CA:"
    assert calls_to_run(whole) == [{"id": "toolu_01T1x1fJ34qAmk2tNTrN7Up6", "name": "get_weather",
                                    "input": {"location": "San Francisco, CA"}}]
    ours = [n for n in range(total) if calls_to_run(read_stream(STREAM_EVENTS[:n]))]
    theirs = [n for n in range(total) if mutant_runs_closed_blocks(read_stream(STREAM_EVENTS[:n]))]
    print("   cuts after which calls_to_run runs a tool:", ours)
    print("   cuts after which the mutant runs a tool:  ", theirs)
    assert ours == [] and theirs == [25, 26]
    with_error = read_stream(STREAM_EVENTS[:25] + [DOC_ERROR_EVENT])
    assert calls_to_run(with_error) == [] and with_error["error"] == "overloaded_error"

    try:
        real_reply(build_request("Never recorded."))                      # made up by us
        raise SystemExit("real_reply invented a reply")
    except NotRecorded:
        pass
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
