---
id: 8-building/testing-code-that-calls-a-model
title: Testing code that calls a model
build: A test suite for code that calls a model. A fake model that answers from a script, tests that kill four planted bugs, a recorder and a replay with a key made of the whole request, and a count that shows what none of them can see.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["api-request", "stop-reason", "eval-basics"]
widget: testing-code-that-calls-a-model
sources:
  - Vercel, AI SDK, Testing | https://ai-sdk.dev/docs/ai-sdk-core/testing | opened 2026-12-25
  - Pydantic AI, Unit testing | https://pydantic.dev/docs/ai/guides/testing/ | opened 2026-12-25
  - OpenAI Agents SDK (Python), Testing | https://openai.github.io/openai-agents-python/testing/ | opened 2026-12-25
  - OpenAI Agents SDK (TypeScript), Testing | https://openai.github.io/openai-agents-js/guides/testing/ | opened 2026-12-25
  - Anthropic, Rust SDK | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/rust | opened 2026-12-25
  - Anthropic, Claude Models on Google Cloud (Google managed) | https://platform.claude.com/docs/en/build-with-claude/claude-models-on-google-cloud/google-managed | opened 2026-12-25
  - LangChain, Test | https://docs.langchain.com/oss/python/langchain/test | opened 2026-12-25
  - LangChain, Unit testing | https://docs.langchain.com/oss/python/langchain/test/unit-testing | opened 2026-12-25
  - LangChain, Integration testing | https://docs.langchain.com/oss/python/langchain/test/integration-testing | opened 2026-12-25
  - VCR.py, Usage | https://vcrpy.readthedocs.io/en/latest/usage.html | opened 2026-12-25
  - VCR.py, Configuration | https://vcrpy.readthedocs.io/en/latest/configuration.html | opened 2026-12-25
  - VCR.py, Advanced features | https://vcrpy.readthedocs.io/en/latest/advanced.html | opened 2026-12-25
  - Anthropic, Model IDs and versioning | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions | opened 2026-12-25
  - Anthropic, Glossary | https://platform.claude.com/docs/en/about-claude/glossary | opened 2026-12-25
  - Anthropic, Handling stop reasons | https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons | opened 2026-12-25
  - Anthropic, Strict tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use | opened 2026-12-25
  - Anthropic, Streaming messages | https://platform.claude.com/docs/en/build-with-claude/streaming | opened 2026-12-25
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-25
  - Anthropic, Define success criteria and build evaluations | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | opened 2026-12-25
  - OpenAI, Evaluation best practices | https://developers.openai.com/api/docs/guides/evaluation-best-practices | opened 2026-12-25
  - Block, Testing Pyramid for AI Agents | https://engineering.block.xyz/blog/testing-pyramid-for-ai-agents | 2026-01-12
  - Chip Huyen, AI Engineering (2025), table of contents | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | 2025
---

You know how to test code that calls a payment API: put a fake in its place, or replay a recorded response. Code that calls a model takes the same two tools, and each one tells you less than it did before.

- A **fake** tests your code.
- A **recording** tests your code against the model as it answered on the day of the recording.
- Neither says whether the model's answers are right. Only an **eval** does: a count of right answers over many inputs.

So a green suite can sit on a broken product. In this lesson you build the fake and the recording, and find where each stops. The code under test is `triage`: it sends a support ticket to a model, reads the JSON that comes back, and picks a queue.

### What runs on this page

- **Every model reply is a recording that was already in this course.** Two small open models answered 20 support messages on 25 December 2026: SmolLM2-135M-Instruct (in a desktop browser) and SmolLM2-1.7B-Instruct (on a GitHub Actions runner). This page calls them the 135M and the 1.7B model, after their sizes in [[parameters|parameter]]. Each answered every message once under each of two prompts, always taking the most likely next [[token]] (a word or a piece of one), with at most 48 new tokens. The two were recorded on different machines, so this page does not compare their quality.
- **Replies we typed ourselves are marked "made up"**, in the code and in the text.
- **No model runs here and no key is used.** Nothing on this page says what Claude or GPT would do.

## Predict

`FakeModel` stands where the model's API would be. It returns whatever the test gives it. This test passes.

```python
def test_routes_a_good_reply():
    fake = FakeModel(reply('{"category": "billing", "order_id": "H5623", "urgent": false}'))   # made up
    ticket = triage("I was charged twice for order H5623.", fake)
    assert ticket["queue"] == "billing"
```

<predict-q id="p-green" kind="choice">

What has the green test shown?

- The model writes valid JSON for this ticket
- <span data-correct>When the reply is exactly that JSON, `triage` picks the billing queue</span>
- The prompt works
- A ticket about a double charge reaches billing in production

<div slot="reveal">

**Only the second.** We typed that reply. No model wrote it.

Here is what the 135M model really wrote for the same ticket, in our recording:

```json
{"category": "shipping", "order_id": null, "urgent": false}
```

With that model behind it, the product sends this ticket to shipping, and the test stays green. The test is about your code. Whether the model's answer is right is a different question, and it needs a different kind of check.

</div>
</predict-q>

## Play

A replay test answers from a file of recorded replies. To find the right one it makes a key from the request, as a cache does.

The request in the box has four parts: the model's name, `max_tokens` (the most tokens the reply may hold), the [[prompt]] (our instructions and two worked examples) and the ticket. The box holds one real recording of it. You choose what goes into the key, and what has changed since the recording was made.

1. Leave only **the ticket** ticked. Choose **the prompt was put into one message**. Is it a hit? Compare the two replies under it.
2. Tick all four and keep the same change. What does the test see now?
3. Untick **the model** alone, and choose **the model was swapped**.

<replay-key id="rk"></replay-key>

The player walks through one lookup with your settings. It stops once or twice to ask you a question.

<flow-player flow="replay-lookup" input-from="#rk" title="One test call, through the replay"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="Your code on one side of a line and the model on the other. A fake or a replay takes the model's place. What your code does with a reply is tested. How often the model's reply is right is measured by an eval.">
  <text x="14" y="30" font-size="20">your code</text>
  <text x="196" y="30" font-size="20">the model</text>
  <path class="ink" d="M160 10 L160 150"/>
  <text x="14" y="62" font-size="16" class="soft">build the request</text>
  <text x="14" y="84" font-size="16" class="soft">read the stop reason</text>
  <text x="14" y="106" font-size="16" class="soft">parse, validate</text>
  <text x="14" y="128" font-size="16" class="soft">fall back</text>
  <text x="182" y="72" font-size="16" class="soft">writes a reply</text>
  <text x="182" y="94" font-size="16" class="soft">not yours</text>
  <text x="182" y="116" font-size="16" class="soft">not fixed</text>
  <path class="ink hl" d="M178 128 Q230 136 284 127"/>
  <text x="14" y="186" font-size="18">one right behaviour</text>
  <text x="14" y="208" font-size="18">per reply: TEST it</text>
  <text x="14" y="252" font-size="18">right how often?</text>
  <text x="14" y="274" font-size="18">a rate: MEASURE it</text>
</svg>
</figure>

<catch-up id="api-request">

In this lesson: `triage` sends `{"model": "SmolLM2-135M-Instruct", "max_tokens": 48, "messages": [...]}`. The messages hold the instructions, two worked examples and the ticket. Every one of those fields can change the reply.

</catch-up>

Code that calls a model has two halves. Your half builds the request, reads the [[stop reason|stop-reason]] (the field of the reply that says why the model stopped: it finished, or it hit the length limit), parses, validates and falls back. For each reply it has one right behaviour, so it gets ordinary tests. The model's half is not yours and not fixed. How often its answer is right is a rate, and a rate is measured on many inputs.

So there are three checks, and each one answers a different question.

| Check | What takes the model's place | The question it answers | What it cannot tell you |
|---|---|---|---|
| Unit test with a [[fake model|fake-model]] | A script you typed | Is my code right for this reply? | Whether the model ever writes that reply |
| Replay test | A file of replies the model wrote once | Does my code handle what the model really sent, that day? | Whether it would send the same today |
| [[Eval|eval]] | Nothing. The live model, on many inputs | How often is the answer right? | Which line of your code is wrong |

<catch-up id="eval-basics">

In this lesson: 20 tickets, each with the answer a person wrote down. An eval counts how many of the model's answers match. A later lesson in this module builds one. Here you only need to know where a test stops and an eval starts.

</catch-up>

The first two run on every commit: no network, no cost, the same result each time. The third is slow, costs money and gives a number, not a pass.

<predict-q id="p-which" kind="choice">

A teammate rewrites the prompt. Every unit test and every replay test was written before the edit. Which check can say whether the model's answers got better or worse?

- The unit tests with a fake
- The replay tests
- <span data-correct>Only an eval</span>
- All three

<div slot="reveal">

**Only an eval.** A fake's replies were typed by a person, so a prompt edit cannot reach them. A unit test can still go red if it asserts on words of the request that the edit changed. That says the request changed, not whether the answers got better. The replay's replies are the model's answers to the old prompt. The best a replay can do is fail and say that the request changed. Break it runs this case on real recordings.

</div>
</predict-q>

One habit from ordinary tests does not carry over. A recorded reply invites you to assert on its text. Do not. When we swapped one recorded model for the other, not one of the 20 replies kept its text. Yet the code could use 19 of the 20 replies, that is, send the ticket to a queue, both before the swap and after it. Go deeper has the count, under "Exact text is a trap".

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A common mistake, crossed out: assert that the reply's text equals a recorded string. The right version: assert what your code did with the reply, or a property the reply must have.">
  <text x="12" y="34" font-size="20">assert reply.text == "{"category": …}"</text>
  <path class="ink no" d="M6 30 L396 20"/>
  <text x="408" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 48 L40 72 M33 63 L40 74 L47 63"/>
  <text x="12" y="104" font-size="20">assert ticket.queue == "human"</text>
  <text x="12" y="132" font-size="20">assert usable(reply)</text>
  <path class="ink hl" d="M10 140 Q110 147 214 139"/>
  <text x="12" y="162" font-size="15" class="soft">your code's decision, or a property. never the model's wording.</text>
</svg>
</figure>

A recording has a second trap. It is a cache of the model's reply, and you know what a cache needs: a key that holds everything the value depends on. Play showed what happens when it does not. Step 3 builds the key.

## Code along

Three steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `triage(text, call)`, the code under test. `call` is anything that takes a request and returns `{"text", "stop_reason"}`. When `triage` cannot use a reply it returns `human(why)`: the ticket goes to a person, with a code that says why. `reply(text)` makes a reply for a script. `run_suite` and `show` run tests and print the result.

### Step 1: a fake model

A fake does two jobs. It answers from a script, so a test can produce any reply on demand. And it keeps every request it was sent, so a test can check what your code asked for.

<py-cell id="s1-fake" title="Step 1 · a fake that answers from a script" uses="model_tests">
<script type="text/x-python" data-part="starter">
class FakeModel:
    def __init__(self, *script):
        self.script = list(script)      # replies to give, in order. An exception in the script is raised
        self.requests = []              # every request the code under test sent

    def __call__(self, request):
        ____                            # keep the request, so a test can look at it later
        assert self.script, "the code called the model more often than the test expected"
        item = self.script.pop(0)
        if isinstance(item, Exception):
            ____                        # the scripted failure happens now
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

tests = [test_routes_a_good_reply, test_model_down]
show("two tests", run_suite(tests, triage), len(tests))
</script>
<script type="text/x-python" data-part="solution">
class FakeModel:
    def __init__(self, *script):
        self.script = list(script)      # replies to give, in order. An exception in the script is raised
        self.requests = []              # every request the code under test sent

    def __call__(self, request):
        self.requests.append(request)   # keep the request, so a test can look at it later
        assert self.script, "the code called the model more often than the test expected"
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item                  # the scripted failure happens now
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

tests = [test_routes_a_good_reply, test_model_down]
show("two tests", run_suite(tests, triage), len(tests))
</script>
<script type="text/x-python" data-part="check">
def _ask(fake, request):
    try:
        return "returned", fake(request)
    except UnboundLocalError as error:
        raise AssertionError(f"Your first gap reads a name that is set further down ({error}). At that point only `request` exists. Keep it: self.requests.append(request)") from None
    except NameError as error:
        if "____" in str(error):
            raise AssertionError("Replace both ____ in FakeModel.__call__. The first keeps the request. The second makes the scripted failure happen.") from None
        raise AssertionError(f"{error}. Inside __call__ the names you have are self, request and, after the pop, item.") from None
    except ModelError as error:
        return "raised", error
    except AssertionError:
        return "refused", None
    except Exception as error:
        raise AssertionError(f"The script held a ModelError, and your fake raised {type(error).__name__}: {error}. Raise the scripted exception itself: raise item") from None

_f = FakeModel(reply("one"), ModelError("timeout"), reply("three"))
_how, _got = _ask(_f, {"n": 1})
assert (_how, _got) == ("returned", reply("one")), f"The first call should return the first item of the script. Yours: {_how} {_got!r}."
assert isinstance(_f.requests, list) and _f.requests == [{"n": 1}], f"After one call, fake.requests should be the list [{{'n': 1}}]. Yours is {_f.requests!r}. Add the request to the list: self.requests.append(request)"
_how, _got = _ask(_f, {"n": 2})
assert _how != "returned", f"The second item of the script is an exception, and your fake returned it like a reply: {_got!r}. The code under test would try to read it as one. A scripted failure must happen: raise item"
assert _how == "raised" and _got.kind == "timeout", f"Raise the exception that is in the script, unchanged: raise item. Yours raised a different one ({_got!r}), so the test's own failure was lost."
assert _f.requests != [{"n": 2}], "After two calls fake.requests holds only the second request, so each call threw the earlier ones away. A test that counts calls would see one. Add to the list: self.requests.append(request)"
assert _f.requests == [{"n": 1}, {"n": 2}], f"A call that fails was still a call. fake.requests should now hold two requests. Yours: {_f.requests!r}. Keep the request on the first line, before anything can raise."
assert _ask(_f, {"n": 3}) == ("returned", reply("three")), "After a scripted failure, the next call should get the next item of the script."
assert _ask(_f, {"n": 4})[0] == "refused", "Keep the line `assert self.script, ...`. A call that no test scripted must fail the test."
_fail = run_suite([test_routes_a_good_reply, test_model_down], triage)
assert _fail == [], f"With a working fake, both tests pass on triage. Yours: {_fail}"
</script>
<div data-hint>The first gap adds to a list: <code>self.requests.append(request)</code>. Writing <code>self.requests = request</code> would keep only the last one.</div>
<div data-hint>The second gap is <code>raise item</code>. The item is already an exception object, so there is nothing to build. <code>return item</code> would hand the exception to the code under test as if it were a reply.</div>
</py-cell>

Two tests, green. The second is something only a fake can give you. A live model will not be overloaded when you ask it to be. A fake fails on demand, in the same way every run. [Errors, timeouts and retries](#/l/8-building/errors-and-retries) builds a whole fake server on that idea.

Look at the line `assert self.script`. A fake that answers any number of calls would hide a loop that calls the model twice.

### Step 2: tests that catch a planted bug

How good is that suite? Plant a bug and see whether a test goes red. A copy of the code with one planted bug is called a [[mutant]]. `MUTANTS` holds four copies of `triage`, each wrong in one realistic way:

- it **trusts the category** the model wrote, without checking it against the list of queues
- it **ignores the stop reason** and parses whatever text arrived
- it **lets errors escape**: no `try` around the call
- it **cuts the ticket at 40 characters** before sending, "to save tokens"

<catch-up id="stop-reason">

In this lesson: `triage` reads the stop reason before the text. When the reply was cut off at the output limit it returns `human("cut_off")`. On-call then knows to raise the limit, and does not go looking for a broken prompt.

</catch-up>

The two tests from Step 1 kill one mutant of four. The cell adds three tests. The first is written. `BASE_TESTS`, already loaded, is a list of the two tests from Step 1. Write the assert of the other two. The replies in them are real: `recorded_reply(id)` gives what the 135M model wrote for that ticket, and `TICKET[id]` is the ticket's text. With `style="plain"` you get its reply to our other prompt, the one with everything in a single message.

<py-cell id="s2-mutants" title="Step 2 · kill the mutants" uses="model_tests">
<script type="text/x-python" data-part="starter">
invented = recorded_reply("ship3a")                    # real: the model invented a category
cut_off = recorded_reply("acco3a", style="plain")      # real: the reply hit the 48-token limit
print("ship3a:", invented["text"])
print("acco3a:", cut_off["stop_reason"], repr(cut_off["text"][-24:]))
print()

def test_unknown_category(triage):
    ticket = triage(TICKET["ship3a"], FakeModel(invented))
    assert ticket["queue"] == "human", f"'suspension' is not one of our queues. Got {ticket}"

def test_cut_reply(triage):
    ticket = triage(TICKET["acco3a"], FakeModel(cut_off))
    assert ____, f"on-call must see that the reply was cut off. Got {ticket}"

def test_sends_whole_ticket(triage):
    text = TICKET["ship4b"]                            # 97 characters
    fake = FakeModel(recorded_reply("ship4b"))
    triage(text, fake)
    sent = fake.requests[0]["messages"][-1]["content"]     # the last message your code sent
    assert ____, f"the model was sent {sent!r}"

tests = BASE_TESTS + [test_unknown_category, test_cut_reply, test_sends_whole_ticket]
red = run_suite(tests, triage)
show("on the real code", red, len(tests))
print()
if red:
    print("No verdict on the mutants yet: a test that is red on correct code is red on anything.")
else:
    for name, killed_by in mutation_score(tests).items():
        print(f"{name:34}", "killed by " + killed_by if killed_by else "SURVIVED")
</script>
<script type="text/x-python" data-part="solution">
invented = recorded_reply("ship3a")                    # real: the model invented a category
cut_off = recorded_reply("acco3a", style="plain")      # real: the reply hit the 48-token limit
print("ship3a:", invented["text"])
print("acco3a:", cut_off["stop_reason"], repr(cut_off["text"][-24:]))
print()

def test_unknown_category(triage):
    ticket = triage(TICKET["ship3a"], FakeModel(invented))
    assert ticket["queue"] == "human", f"'suspension' is not one of our queues. Got {ticket}"

def test_cut_reply(triage):
    ticket = triage(TICKET["acco3a"], FakeModel(cut_off))
    assert ticket["why"] == "cut_off", f"on-call must see that the reply was cut off. Got {ticket}"

def test_sends_whole_ticket(triage):
    text = TICKET["ship4b"]                            # 97 characters
    fake = FakeModel(recorded_reply("ship4b"))
    triage(text, fake)
    sent = fake.requests[0]["messages"][-1]["content"]     # the last message your code sent
    assert text in sent, f"the model was sent {sent!r}"

tests = BASE_TESTS + [test_unknown_category, test_cut_reply, test_sends_whole_ticket]
red = run_suite(tests, triage)
show("on the real code", red, len(tests))
print()
if red:
    print("No verdict on the mutants yet: a test that is red on correct code is red on anything.")
else:
    for name, killed_by in mutation_score(tests).items():
        print(f"{name:34}", "killed by " + killed_by if killed_by else "SURVIVED")
</script>
<script type="text/x-python" data-part="check">
_tests = BASE_TESTS + [test_unknown_category, test_cut_reply, test_sends_whole_ticket]
_real = run_suite(_tests, triage)
_score = mutation_score(_tests)
assert not any("____" in why for _, why in _real), "Replace the two ____. Each is the condition of one assert."
_note = {"test_unknown_category": "The right outcome for an invented category is the human queue: ticket['queue'] == 'human'",
         "test_cut_reply": "The right outcome for a cut-off reply is the reason code: ticket['why'] == 'cut_off'",
         "test_sends_whole_ticket": "The message your code sends starts with 'Message: ', so test `text in sent`, not `sent == text`."}
assert _real == [], f"Your suite fails on the correct code, in {_real[0][0]}: {_real[0][1]} A test that is red on correct code tells you nothing. {_note.get(_real[0][0], '')}"
_hint = {
    "trusts the category": "test_unknown_category passes on code that puts the ticket in a queue called 'suspension'. Assert what must be true of the ticket: ticket['queue'] == 'human'",
    "ignores the stop reason": "test_cut_reply passes whether or not the code reads the stop reason. A cut-off reply is also not JSON, so it goes to a person either way, and only the reason differs. Assert the reason: ticket['why'] == 'cut_off'",
    "lets errors escape": "Keep BASE_TESTS in the list: test_model_down is the test that kills it.",
    "cuts the ticket at 40 characters": "test_sends_whole_ticket passes when only 40 characters were sent. Checking for the order number is not enough: it sits inside the first 40. Assert that the whole text went out: text in sent",
}
for _name, _by in _score.items():
    assert _by is not None, f"The mutant that {_name} SURVIVED: every test is green on the broken code. {_hint[_name]}"
# Three more broken copies, made by this check. Each catches an assert that kills the mutant above by luck.
def _to_shipping(text, call, build=build_request):
    t = triage(text, call, build)
    return dict(t, queue="shipping", why=None) if t["why"] == "bad_shape" else t
def _other_reason(text, call, build=build_request):
    t = triage(text, call, build)
    return human("other") if t["why"] == "cut_off" else t
def _same_length(text, call, build=build_request):
    return triage("x" * len(text), call, build)
def _red(impl):
    return dict(run_suite(_tests, impl))
assert "test_unknown_category" in _red(_to_shipping), "This check tried a broken triage that sends a reply with an invented category to the shipping queue, and test_unknown_category is green on it. Saying where the ticket must NOT go leaves every other wrong queue open. Say where it must go: ticket['queue'] == 'human'"
assert "test_cut_reply" in _red(_other_reason), "This check tried a broken triage that sends a cut-off reply to a person with the reason 'other', and test_cut_reply is green on it. On-call reads that code to learn what to fix. Assert the one right reason: ticket['why'] == 'cut_off'"
assert "test_sends_whole_ticket" in _red(_same_length), "This check tried a broken triage that sends 97 letters x in place of the ticket, and test_sends_whole_ticket is green on it. The length is not the text. Assert that the text itself went out: text in sent"
</script>
<div data-hint>Each gap is a condition, like the one in the first test. <code>ticket</code> is what <code>triage</code> returned, not the model's reply: its keys are <code>queue</code>, <code>order_id</code>, <code>urgent</code> and <code>why</code>. A ticket that goes to a person has <code>ticket["queue"] == "human"</code>, and <code>ticket["why"]</code> holds the reason code. The code for a cut-off reply is <code>"cut_off"</code>. The last gap compares <code>text</code> with <code>sent</code>.</div>
<div data-hint>The two conditions: <code>ticket["why"] == "cut_off"</code> and <code>text in sent</code>. If a mutant survives, the message under the cell names it and says which assert is too weak.</div>
</py-cell>

Four of four. Two things made the difference.

The replies were real. Nobody typing a fake would have thought of the category `suspension`, and the model wrote it. Use a fake for the failures you can imagine, and put recorded replies in its script for the ones you cannot.

And the last test never looked at a reply. It looked at the request. The fake kept it, so a test can see what your code sent.

One assert needed care. A cut-off reply is not valid JSON either, so code that ignores the stop reason also sends it to a person. Only the reason differs, so `test_cut_reply` has to assert `why`.

### Step 3: record once, replay forever

Collecting real replies by hand does not scale. [[Record and replay|record-and-replay]] does it for you: run the code once against the real model and file each reply under a key made from its request. Later runs answer from the file, which is called a [[cassette]].

Two decisions matter. What goes into the [[replay key|replay-key]], and what happens on a miss. On this page `real_reply` plays the part of the API. It is the table of what the model really wrote, and it raises for any request we never ran. `NETWORK` lists every request that reached it, so its length is the number of calls to the model.

<py-cell id="s3-replay" title="Step 3 · a key and a replay" uses="model_tests">
<script type="text/x-python" data-part="starter">
import hashlib, json

def request_key(request):
    # Two requests may share a key only if EVERYTHING that is sent is the same.
    text = json.dumps(____, sort_keys=True)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]

class Replay:
    def __init__(self, cassette, key=request_key):
        self.cassette, self.key, self.hits = cassette, key, 0

    def __call__(self, request):
        k = self.key(request)
        if k not in self.cassette:
            ____                                   # a miss. What must happen here?
        self.hits += 1
        return self.cassette[k]["reply"]

# Record once. Recorder (given) passes each request on and files the reply under its key.
NETWORK.clear()
cassette = {}
recorder = Recorder(real_reply, cassette, key=request_key)
for t in TICKETS:
    triage(t["text"], recorder)
print("recorded:", len(cassette), "requests,", len(NETWORK), "calls to the model")

# Replay as often as you like.
NETWORK.clear()
replay = Replay(cassette, key=request_key)
result = run_all(replay)                           # triage on all 20 tickets
print("replayed:", replay.hits, "hits,", len(NETWORK), "calls to the model, routed", result["routed"], "of 20")

try:
    print("a new ticket:", triage("A ticket nobody recorded.", replay))    # made up by us
except CassetteMiss as miss:
    print("a new ticket: MISS.", miss)
except Exception as error:
    print("a new ticket:", type(error).__name__, error)
</script>
<script type="text/x-python" data-part="solution">
import hashlib, json

def request_key(request):
    # Two requests may share a key only if EVERYTHING that is sent is the same.
    text = json.dumps(request, sort_keys=True)
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]

class Replay:
    def __init__(self, cassette, key=request_key):
        self.cassette, self.key, self.hits = cassette, key, 0

    def __call__(self, request):
        k = self.key(request)
        if k not in self.cassette:
            raise CassetteMiss(f"no recording under key {k}. Something that is sent has changed.")   # a miss
        self.hits += 1
        return self.cassette[k]["reply"]

# Record once. Recorder (given) passes each request on and files the reply under its key.
NETWORK.clear()
cassette = {}
recorder = Recorder(real_reply, cassette, key=request_key)
for t in TICKETS:
    triage(t["text"], recorder)
print("recorded:", len(cassette), "requests,", len(NETWORK), "calls to the model")

# Replay as often as you like.
NETWORK.clear()
replay = Replay(cassette, key=request_key)
result = run_all(replay)                           # triage on all 20 tickets
print("replayed:", replay.hits, "hits,", len(NETWORK), "calls to the model, routed", result["routed"], "of 20")

try:
    print("a new ticket:", triage("A ticket nobody recorded.", replay))    # made up by us
except CassetteMiss as miss:
    print("a new ticket: MISS.", miss)
except Exception as error:
    print("a new ticket:", type(error).__name__, error)
</script>
<script type="text/x-python" data-part="check">
_a = build_request("x")
try:
    _ka = request_key(_a)
except NameError:
    raise AssertionError("Replace both ____. The first is what goes into the key. The second is what happens on a miss.") from None
assert isinstance(_ka, str) and len(_ka) == 12, "Keep the last line of request_key as it was: twelve characters of the hash."
assert _ka == request_key(json.loads(json.dumps(_a))), "The same request must give the same key every time."
_why = "Put the whole request into json.dumps: request"
assert _ka != request_key(build_request("x", model=MODEL_LARGE)), f"Two requests that differ only in the MODEL got the same key. After a model swap, replay would serve the old model's replies and the suite would stay green. {_why}"
assert _ka != request_key(build_request("x", style="plain")), f"Two requests with the same ticket and a different PROMPT got the same key. The instructions and examples are in the earlier messages, and they change the reply. {_why}"
assert _ka != request_key(build_request("x", max_tokens=96)), f"Two requests that differ only in max_tokens got the same key. The limit decides where a reply is cut off. {_why}"
assert _ka != request_key(build_request("y")), f"Two different tickets got the same key. {_why}"
_m = json.loads(json.dumps(_a))
_m["messages"][0]["content"] += " Be brief."
assert _ka != request_key(_m), f"This check added two words to the instructions, in the first message, and the key stayed the same. Every message is sent, so every message belongs in the key. {_why}"
assert _ka != request_key(dict(_a, tools=[{"name": "lookup_order"}])), f"This check added a field your key does not name (tools), and the key stayed the same. A key that lists fields goes stale the day the request gets a new one. {_why}"
assert _ka == request_key(dict(reversed(list(_a.items())))), "The same request with its fields in another order got a different key, so a harmless refactor would make every replay miss. Give json.dumps the dictionary itself, not str(request) or request.items(): sort_keys=True can only sort a dictionary. Put in: request"
NETWORK.clear()
_replay = Replay({}, key=request_key)
try:
    _got = _replay(build_request(TICKETS[0]["text"]))
    _how = "returned"
except CassetteMiss:
    _how = "raised"
except NameError:
    raise AssertionError("Replace the second ____, in Replay.__call__: what must happen on a miss?") from None
except KeyError:
    raise AssertionError("A miss ended in a bare KeyError, which a test report shows as a crash in your code. Make the miss say what it is: raise CassetteMiss(...)") from None
except Exception as _e:
    raise AssertionError(f"On a miss your Replay raised {type(_e).__name__}. Raise CassetteMiss, so that the test report says plainly that a recording is missing.") from None
assert len(NETWORK) == 0, "On a miss your Replay called the model. In CI that is a paid, slow call that can fail for reasons that are not your bug. Worse, the test then passes without the recording, and nobody learns that the request changed. A miss must fail: raise CassetteMiss(...)"
assert _how == "raised", f"On a miss your Replay returned {_got!r}, and the code under test would carry on with it. A miss must fail: raise CassetteMiss(...)"
assert len(cassette) == 20 and replay.hits == 20 and result["routed"] == 19, "Leave the lines under the class as they were: 20 recorded, 20 hits, 19 routed."
</script>
<div data-hint>The first gap is the whole request: <code>request</code>. Not <code>request["messages"]</code>, and not the ticket. The model's name and the token limit are sent too, and both change the reply. Pass the dictionary itself. <code>TypeError: Object of type dict_items is not JSON serializable</code> means you passed <code>request.items()</code>.</div>
<div data-hint>The second gap: <code>raise CassetteMiss(f"no recording under key {k}")</code>. Do not call <code>real_reply</code> there. A replay that quietly calls the model on a miss is a live test that looks like a replay.</div>
</py-cell>

Twenty requests recorded with 20 calls. Twenty replayed with none. The new ticket gets an error that says a recording is missing, and no call is made for it.

What the replay has shown is narrower than it looks: your code handles the 20 replies the model gave on recording day. It has not asked the model anything since.

Of the 20 tickets, 19 are routed to a queue, which means they did not go to a person. Keep that number in mind for Break it.

## Break it

<break-it id="b1">

**Experiment 1: a key that leaves something out.** Only the ticket differs from call to call, so a teammate keys the cassette on the ticket alone. Then someone tidies the prompt: instructions, examples and ticket go into one message. The cassette is not recorded again.

<predict-q id="b1-p" kind="number" answer="19">

Before the edit, replay said 19 of 20 tickets were routed. With the ticket-only key, how many of the 20 does replay say are routed after the edit?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the prompt changes, the cassette does not" uses="model_tests">
<script type="text/x-python" data-part="starter">
def ticket_key(request):                         # the tempting key
    return request_key(ticket_of(request))

def edited(text):                                # the prompt, tidied into one message
    return build_request(text, style="plain")
    # also try:  return build_request(text, model=MODEL_LARGE)      # the model is swapped

for name, key in [("ticket only", ticket_key), ("whole request", request_key)]:
    cassette = {}
    recorder = Recorder(real_reply, cassette, key=key)
    for t in TICKETS:
        triage(t["text"], recorder)                              # recorded BEFORE the edit
    replay = Replay(cassette, key=key)
    try:
        after = run_all(replay, build=edited)                    # replayed AFTER the edit
        print(f"key = {name:14} replay: routed {after['routed']} of 20. First ticket -> {after['results'][0]['queue']}")
    except CassetteMiss as miss:
        print(f"key = {name:14} MISS. {miss}")

truth = run_all(real_reply, build=edited)
first = truth["results"][0]
print(f"the model, asked today:  routed {truth['routed']} of 20. First ticket -> {first['queue']} {first['why'] or ''}")
</script>
</py-cell>

<div slot="why">

**19.** The key did not notice the edit, so replay served the replies to the old prompt and reports the same 19. Asked with the edited prompt, this model's replies route **0 of 20**: 13 were cut off at the 48-token limit, and the other 7 finished but added a key of their own, such as `email` or `discount_code`, which `triage` rejects. The suite is green and every ticket is going to a person.

With the whole request in the key, the first lookup is a miss. The suite is red, and the message says that something sent has changed. Then you record again, and the replay shows what the model does now.

A cassette is a cache, and this is the bug you know: a cache key that leaves out something the value depends on. The difference is what the bug costs. A stale cache serves old data. A stale cassette makes a test pass.

Even with a perfect key, a recording is the model's answer on recording day. Go deeper lists what can change behind the same request, and has the same experiment with the model swapped.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: everything green.** The five tests pass. The cassette was recorded today with the whole request in the key, so the replay is honest. Now count what the product does with the 20 tickets, against the answers a person wrote down.

<predict-q id="b2-p" kind="number" answer="0">

19 of 20 tickets are routed to a queue. How many of the 20 end up as the person said: the right queue, the right order number, the right urgency?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a green suite, and the product" uses="model_tests">
<script type="text/x-python" data-part="starter">
show("the five tests", run_suite(FULL_TESTS, triage), len(FULL_TESTS))

shipped = run_all(real_reply)                     # the 135M model, examples as earlier turns
print("routed:", shipped["routed"], "of 20")
print("right: ", shipped["right"], "of 20")
print("queues used:", sorted({r["queue"] for r in shipped["results"]}))
print()
for t, r in list(zip(TICKETS, shipped["results"]))[:3]:
    print(t["text"])
    print("   wanted:", t["gold"])
    print("   got:   ", {"category": r["queue"], "order_id": r["order_id"], "urgent": r["urgent"]})
</script>
</py-cell>

<div slot="why">

**0.** This model sent every ticket it could to `shipping`. For the second ticket above that is even the right queue, with the order number and the urgency wrong. The tests are right to be green: the code did the correct thing with each reply it was given. Every reply was a wrong answer.

These tests could not catch it: they ask what the code does with a reply, not whether the reply is right. "Right" is not a property of your code. It is a count over many tickets against answers a person wrote down, and that count is an eval. With the 1.7B model, recorded on another machine, the same code gets 5 of 20 right, and the five tests are green there too.

Two cautions. These are two very small models, one run each, on 20 tickets. We would expect a large hosted model to do far better, but we did not run one. And that is the point. Nothing in a green suite tells you which of them you shipped.

</div>
</break-it>

## In real models

What we expect to last:

- **Test your half with the model replaced.** A fake for the replies and failures you can imagine, a recording for the ones you cannot.
- **A fake is a copy of what you believe the model sends.** It is exactly as right as that belief.
- **A recording is a cache of one day's replies.** Its key holds everything that is sent, and a miss is an error.
- **Assert on what your code decided, or on a property of the reply.** Never on the model's wording.
- **A green suite is silent about quality.** How often the answer is right is a rate, measured by an eval.

<right-now checked="2026-12-25">

**What the tools and vendors say today.** Read on their pages on 25 December 2026. <claim-tag kind="documented"></claim-tag> unless a line says otherwise.

| Topic | What the page says |
|---|---|
| Why a fake | Vercel's AI SDK: "Testing language models can be challenging, because they are non-deterministic and calling them is slow and expensive." It ships `MockLanguageModelV4` in `ai/test` |
| Fakes that ship with a library | Pydantic AI: `TestModel` and `FunctionModel`, "to avoid the usage, latency and variability of real LLM calls" (an [[LLM|llm]] is a large language model). LangChain: `GenericFakeChatModel`, which "reads responses from an iterator" |
| Fakes in the vendors' own SDKs | OpenAI's Agents SDK, in Python and TypeScript: `ScriptedModel`. Python page: "An extra model request raises `UnexpectedModelCall`". Anthropic's Rust SDK, behind its `test-util` feature: "Queue responses on the mock, and check the requests that it recorded" |
| Where a vendor says its fake stops | OpenAI, Python page: "Because `ScriptedModel` supplies the tool call, the test cannot tell you when a model would choose to request a refund." TypeScript page: "Model quality, instruction following, and tool-selection quality belong in evaluations or tests that use a real model." |
| What a generated fake reply is worth | Pydantic AI, of `TestModel`: "The resulting data won't look pretty or relevant, but it should pass Pydantic's validation in most cases." |
| Blocking live calls in tests | Pydantic AI: "Set ALLOW_MODEL_REQUESTS=False globally to block any requests from being made to non-test models accidentally" |
| A miss as an error | VCR.py's `none` mode: "Cause an error to be raised for any new requests." |
| The default key of a general HTTP recorder | VCR.py matches on `['method', 'scheme', 'host', 'port', 'path', 'query']`. The body is not in that list. On the Claude API, every call is a `POST` to the same address, with the model, the prompt and the tools in the body, so add `body` to the match. <claim-tag kind="inferred"></claim-tag> for the conclusion: we did not run VCR.py. LangChain's page says tests "will fail" after a prompt change. Check that your match includes the body before you rely on that |
| A stale cassette | LangChain: "Delete the corresponding cassette files and rerun the tests to record fresh interactions." |
| No exact strings | LangChain: "Instead of asserting on exact output strings, verify the structural properties of the response" |
| Is a model id stable? | Anthropic: "the underlying model remains constant for the lifetime of that ID." But "the serving infrastructure around the model can change over time", and such updates can "produce minor differences in observable behavior even when the model ID and weights have not changed". The [[weights]] are the numbers that make up the trained model. The guarantee covers model ids, not the short aliases some earlier models have: an alias "points to the most recent dated snapshot for its minor version", so it can move |
| Same request, same reply? | Anthropic: "identical inputs might produce different outputs across API calls." |

We saw no testing section on Anthropic's pages for its other SDKs.

Sources: [AI SDK: testing](https://ai-sdk.dev/docs/ai-sdk-core/testing) · [Pydantic AI: testing](https://pydantic.dev/docs/ai/guides/testing/) · [OpenAI Agents SDK: testing, Python](https://openai.github.io/openai-agents-python/testing/) · [OpenAI Agents SDK: testing, TypeScript](https://openai.github.io/openai-agents-js/guides/testing/) · [Anthropic: Rust SDK](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/rust) · [LangChain: unit testing](https://docs.langchain.com/oss/python/langchain/test/unit-testing) · [LangChain: integration testing](https://docs.langchain.com/oss/python/langchain/test/integration-testing) · [VCR.py: usage](https://vcrpy.readthedocs.io/en/latest/usage.html) · [VCR.py: configuration](https://vcrpy.readthedocs.io/en/latest/configuration.html) · [Anthropic: model IDs and versioning](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions) · [Anthropic: glossary](https://platform.claude.com/docs/en/about-claude/glossary)

</right-now>

### One team's four layers

A team that tests an AI [[agent]] (a program that runs a model in a loop and lets it call tools) wrote down which of its checks run in CI and which do not. Decide what you would run in CI before you open the card.

<wild-card id="block-testing-pyramid-agents" ask></wild-card>

**What to do with this as an engineer**

1. Put a seam in your code where the model is called: one function that takes a request and returns a reply. Everything in this lesson hangs on it.
2. Write a fake that fails on an unscripted call, and use it for errors, cut-off replies and anything you can name.
3. Record real replies. Key them on the whole request. Make a miss an error. Remove secrets before the file is saved.
4. Plant a bug now and then, and see whether a test goes red.
5. Keep a number for quality, measured by an eval, beside the green tick. They are two different facts.

## Go deeper

### Where the comparison with a mocked API stops

A payment API has a contract. For a given request it promises a response of a known shape and a known meaning: charged, declined, or an error. A fake of it is a second implementation of that contract, and a recording of it stays true until the vendor ships a new version.

A model's API has a contract for the envelope: the fields, the stop reasons, the error codes. At most it also has one for the shape of the content, when you use [[structured output|structured-output]], the feature that forces a reply to fit a schema you send. It promises nothing about whether the content is right. The same request may come back in different words. The words may be wrong. And the thing that decides them is not just the vendor's code version. It is the model, your prompt, your examples and your settings, all of which you change far more often than a vendor changes an API.

So the fake and the recording keep their old job, which is to hold the dependency still while you test your code. They lose the second thing they used to give you for free: a reason to believe that the product works.

### What a fake can and cannot tell you

A fake can produce:

- **Any reply, on demand**: a cut-off one, an empty one, one with a category you never listed.
- **Any failure, on demand**: a timeout, an overloaded error, an error in the middle of a stream.
- **A view of the request.** What your code sent is often where the bug is: a ticket cut short, a missing [[system prompt|system-prompt]], the wrong model name.
- **An exact count of calls.** A retry loop that calls three times, or a cache that should have made it zero.

A fake cannot tell you:

- **Whether the model ever writes what you scripted.** You typed it.
- **What the model writes that you did not think of.** `suspension` is the example from Step 2.
- **Whether the envelope is still what you think it is.** Anthropic's page on stop reasons lists nine values today, among them `pause_turn`, `model_context_window_exceeded` and `schema_enforcement_failed`. <claim-tag kind="documented"></claim-tag> A fake written last year knows the ones its author knew. `triage` sends every stop reason it does not expect to a person, and one test with a made-up value, such as `reply("...", "something_new")`, pins that down.

Two habits follow. Build the fake's replies from recorded ones where you can, so their shape comes from the model's API and not from memory. And keep a fake dumb. A fake that grows rules to "answer sensibly" becomes a second system with its own bugs. This course has such a thing for lessons without a key, and calls it a stand-in so that nobody mistakes it for a model. In a test suite, a script is better.

### The vendors' own fakes, and where they stop

You may not need to write `FakeModel`. Two vendors ship one. <claim-tag kind="documented"></claim-tag>

| | What it offers | Where it stops, in the vendor's words or ours |
|---|---|---|
| OpenAI Agents SDK, `ScriptedModel` (Python: `agents.testing`. TypeScript: `@openai/agents/testing`). The quotations and names are from the Python page | A script: "Pass one sequence of normalized output items for each expected model call." A failure on demand: "Use `ModelStep.raise_error()` to fail one model call." A view of each request, such as `call.input` and `call.tools`. And the rule from Step 1: "An extra model request raises `UnexpectedModelCall`" | It replaces the model inside the SDK's own loop, so it does not see the wire: "Do not use these utilities to test Responses API or Chat Completions request serialization, authentication headers, provider defaults, HTTP payloads, provider stream chunks". And it says nothing about the model's choices: "the test cannot tell you when a model would choose to request a refund." |
| Anthropic's Rust SDK, `MockHttpClient` (Cargo feature `test-util`) | "Queue responses on the mock, and check the requests that it recorded". The page's example queues one message and asserts on `max_tokens` in the request that was sent | The page has one short example and states no limits. Ours: a queued reply is typed by you, like any script. We saw no testing section on Anthropic's pages for its other SDKs |

Both are the fake of Step 1: a script, a record of requests, and in OpenAI's case a failure for an unscripted call. Neither records real replies for you, so the replies in the script are still yours to find. And OpenAI's own page draws the line this lesson draws. To learn when the model would ask for the refund, it says to "run each case with a live model" and "Repeat each case to measure how often the model meets your expectations." That is an eval.

The two fakes sit at different seams. `ScriptedModel` stands in for the model object, above the HTTP client, so a test with it never builds a real request. Going by its module (`transport::mock`) and its example, the Rust mock stands in for the HTTP client, below the SDK, so the SDK's own request building runs and you can assert on the JSON that would be sent. <claim-tag kind="inferred"></claim-tag> Pick the seam by what you want tested.

### Exact text is a trap

Three things change a reply's text while your code stays the same.

1. **The same request, sent again.** Anthropic's glossary: "Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls." <claim-tag kind="documented"></claim-tag> [[Temperature|temperature]] is the setting for how much chance goes into choosing each token. At 0 the model takes the most likely one.
2. **What is behind the model id.** The same vendor says the weights behind an id are fixed, and that the serving infrastructure around them is not. A short alias, which some earlier models have, is not even that fixed: it can move to a newer dated version of the model.
3. **Your own edits** to the model name, the prompt, the examples or the limit.

The cell under the question counts the third on our recordings: 20 asserts on exact text, and 20 asserts on a property, across a model swap.

<predict-q id="p-exact" kind="number" answer="0">

You record the 135M model's 20 replies and write 20 asserts, each on the exact text. Then the model behind the API is swapped for the 1.7B one. How many of the 20 asserts still pass?

<div slot="reveal">

**0.** Not one reply is the same text. Yet 19 of the 20 replies were usable tickets before the swap, and 19 of 20 are usable after it: finished, valid JSON, the right keys, a known category. An assert on that property keeps its meaning across the swap. An assert on the text fails 20 times and tells you nothing about your code.

The two models also ran on different machines, so this swap changed both, and we cannot say which of the two caused any one difference. The conclusion does not need to know: the text did not survive, and the property did.

Run the cell to see the count and the first pair of replies.

</div>
</predict-q>

<py-cell id="d1-exact" title="Exact text against a property" uses="model_tests">
<script type="text/x-python" data-part="starter">
import json

def usable(answer):
    """A property: the reply is finished, it parses, and it is a ticket our code can use."""
    if answer["stop_reason"] != "end":
        return False
    try:
        return problem(json.loads(answer["text"])) is None
    except ValueError:
        return False

before = [recorded_reply(t["id"]) for t in TICKETS]                         # the 135M model
after = [recorded_reply(t["id"], model=MODEL_LARGE) for t in TICKETS]       # the 1.7B model

print("exact text still equal:", sum(a["text"] == b["text"] for a, b in zip(before, after)), "of 20")
print("usable before:", sum(map(usable, before)), "of 20    usable after:", sum(map(usable, after)), "of 20")
print()
print("before:", before[0]["text"])
print("after: ", after[0]["text"])
</script>
</py-cell>

The recording these replies were copied from ran the smaller model a second time on the same machine with nothing changed, on all 100 of its messages, and got the same 100 replies. Always taking the most likely token on one machine can repeat. Anthropic's API makes no such promise, as the quotation says.

What to assert instead, from strongest to weakest:

| Assert on | Example | Breaks when |
|---|---|---|
| What your code decided | `ticket["queue"] == "human"` | Your code changes. That is what a test is for |
| The request your code sent | `text in sent`, `request["max_tokens"] == 48` | Your code changes |
| A property of the reply | `usable(reply)`, length under a limit, a field is one of four values | The model stops meeting your contract. Worth a red test |
| The reply's meaning | "the summary mentions the refund" | This is grading. It belongs in an eval |
| The reply's text | `reply["text"] == '{"category": ...'` | Anything. Do not |

Snapshot tests, where a tool stores an output and compares it on the next run, sit on the last row when the output is model text. They are fine for the parts your code produces: the request you built, or the ticket you derived from a recorded reply.

### What a recording freezes, and when it goes stale

A cassette holds the reply to one request, from one model, on one day. It goes stale when any of those changes. Some changes the key can see. Some it cannot.

| What changed | Is it in the request? | What a whole-request key does | What you must do |
|---|---|---|---|
| The model name | Yes | Miss | Record again, then run the eval: a new model is a new product |
| The prompt or the examples | Yes | Miss | Record again. Treat it as a release, as in [Prompt versioning](#/l/8-building/prompt-versioning) |
| `max_tokens`, or another setting | Yes | Miss | Record again |
| The tool list, or an output schema sent to the API | Yes | Miss | Record again |
| The schema in **your** code only, such as a new queue in `CATEGORIES` | No | Hit, and that is correct | Nothing to record. Your validation changed, so the test should now behave differently on the same reply |
| The vendor's serving infrastructure, under the same model id | No | Hit, on a reply that may have drifted | Record again on a schedule, and look at the diff |
| The vendor's envelope: a new field or stop reason | No | Hit, on the old shape | The same schedule can show it, if a new reply happens to hold the new field |
| An input your tests never recorded | No request at all | Nothing | More recordings will not find it. An eval set drawn from real traffic does |

**Try the first row.** Go back to Experiment 1 in Break it. In `edited`, replace the `return` line with the one in the comment, which swaps the model, and run again. The ticket-only key still serves the old replies: the first ticket "goes to shipping". The 1.7B model's own reply, recorded on another machine, sends it to account. The whole-request key misses.

Two more rows deserve a note.

The fifth row is the one people get wrong the other way round. In this lesson the schema is checked in your code and not sent, so it has no place in the key. If you use a vendor's structured output feature, the schema travels in the request, and a whole-request key covers it without your thinking about it. That is the argument for hashing the whole body: you do not have to remember which fields matter. [Structured output](#/l/8-building/structured-output) covers the feature.

The sixth row is why a recording has an age. Write the date and the model into the cassette, and fail a slow nightly job when a cassette is older than the limit you choose. VCR.py has a mode for the refresh: `all`, which "can be temporarily used to force VCR to re-record a cassette (i.e. to ensure the responses are not out of date)". <claim-tag kind="documented"></claim-tag>

When you record again, read the diff before you commit it. A re-recording replaces the test's expectations with whatever the model says today. If the new replies are worse and your tests assert only on properties, everything stays green. The diff is the one moment a person sees the change.

Record modes, in VCR.py's words:

| Mode | What it does | Where to use it |
|---|---|---|
| `none` | "Replay previously recorded interactions." and "Cause an error to be raised for any new requests." | CI, always |
| `once` (the default) | Records when there is no cassette file. With a file: "Cause an error to be raised for new requests" | A developer's machine |
| `new_episodes` | "Record new interactions." Replays the ones it has | Adding a test. Never in CI: a miss becomes a live call |
| `all` | "Never replay previously recorded interactions." | The scheduled refresh |

Step 3's `Replay` is the `none` mode. The second gap of that step, filled with a call to the model, is `new_episodes`.

### What goes in the key, and what stays out

<figure class="hand-note">
<svg viewBox="0 0 460 180" role="img" aria-label="The replay key is a hash of everything that is sent: the model, the limit and every message. Secrets and fields that change on every call stay out. A miss is an error, never a live call.">
  <text x="12" y="30" font-size="20">key = hash( everything that is SENT )</text>
  <path class="ink hl" d="M150 38 Q270 45 392 37"/>
  <text x="30" y="70" font-size="17">model</text>
  <text x="110" y="70" font-size="17">max_tokens</text>
  <text x="236" y="70" font-size="17">every message</text>
  <text x="380" y="70" font-size="17">tools</text>
  <text x="12" y="108" font-size="16" class="soft">out of the key: the API key, request ids, timestamps</text>
  <text x="12" y="142" font-size="19">a miss = an error.</text>
  <text x="12" y="168" font-size="19">never a quiet call to the model.</text>
</svg>
</figure>

In: everything that is sent and can change the reply. In practice that is the whole JSON body, plus whatever else selects behaviour. On some platforms the model's name is not in the body: Anthropic's page for Claude on Google Cloud says "The endpoint URL names the model." <claim-tag kind="documented"></claim-tag> A key made of the body alone would hit there after a model swap. Version and beta flags often travel in headers. Put those in. Never the header that holds your key.

Out, for two different reasons:

- **Fields that change on every call**: a timestamp you put in the prompt, a request id, an idempotency key, a random example order. With these in the key nothing ever hits. Fix them in the test (a frozen clock, a seeded shuffle) and do not strip them from the key if they reach the model. A date in the prompt changes the reply.
- **Secrets.** The API key travels in a header. If you add headers to the key, add them by name, and never that one.

The key in Step 3 uses `json.dumps(..., sort_keys=True)`, so two requests that differ only in the order of their keys are the same request. The order of the messages is kept, because it matters.

One more decision: what to do when the same request is recorded twice with different replies, as a hosted model can produce. A dictionary keeps the last one. For unit tests, one reply per request is enough. If your code's behaviour depends on which of two replies arrives, you want two tests with two scripted fakes, not a replay that picks one for you.

### Secrets and personal data in a recording

A cassette is a file in your repository. Three kinds of thing end up in it.

- **Your API key**, in a request header. VCR.py has a filter for it, and you have to switch it on. LangChain's test guide masks two headers, `authorization` and `x-api-key`. <claim-tag kind="documented"></claim-tag>
- **What users typed.** If you record from production traffic, the request body is customer data: names, addresses, order numbers, whatever they wrote.
- **What the model wrote back.** VCR.py's docs note that "`filter_headers` only filters request headers", and that response filtering is a separate hook you write. <claim-tag kind="documented"></claim-tag> A reply can repeat the user's data. It can also contain an address nobody typed, as one of our recordings does.

`wire_entry()` returns one recorded exchange as an HTTP recorder would store it. The key and the customer's address in it are made up by us. The reply is real: for the ticket "Please change the email address on my account. This is urgent.", with the prompt in one message, the 135M model added a key `email` with an address it made up.

<py-cell id="d2-scrub" title="Exercise · make a cassette safe to commit" uses="model_tests">
<script type="text/x-python" data-part="starter">
import copy, json

def scrub(entry):
    """A copy of one recorded exchange that is safe to commit."""
    entry = copy.deepcopy(entry)
    for name in entry["request"]["headers"]:
        if ____:                                               # this header carries a secret
            entry["request"]["headers"][name] = "<removed>"
    entry["request"]["body"] = mask_emails(entry["request"]["body"])     # what the customer typed
    ____                                                       # one more place can hold an address
    return entry

entry = wire_entry()
clean = scrub(entry)
print("headers:", clean["request"]["headers"])
print("ticket: ", clean["request"]["body"]["messages"][-1]["content"].split("\n")[-2])
print("reply:  ", clean["response"]["body"]["text"].replace("\n", " "))
</script>
<script type="text/x-python" data-part="solution">
import copy, json

def scrub(entry):
    """A copy of one recorded exchange that is safe to commit."""
    entry = copy.deepcopy(entry)
    for name in entry["request"]["headers"]:
        if name.lower() in ("authorization", "x-api-key"):     # this header carries a secret
            entry["request"]["headers"][name] = "<removed>"
    entry["request"]["body"] = mask_emails(entry["request"]["body"])     # what the customer typed
    entry["response"]["body"] = mask_emails(entry["response"]["body"])   # one more place can hold an address
    return entry

entry = wire_entry()
clean = scrub(entry)
print("headers:", clean["request"]["headers"])
print("ticket: ", clean["request"]["body"]["messages"][-1]["content"].split("\n")[-2])
print("reply:  ", clean["response"]["body"]["text"].replace("\n", " "))
</script>
<script type="text/x-python" data-part="check">
_e = wire_entry()
_c = scrub(_e)
_text = json.dumps(_c)
assert _e == wire_entry(), "scrub changed the entry it was given. Keep the deepcopy on the first line, and change only the copy."
assert "sk-made-up" not in _text, f"The API key is still in the file: {_c['request']['headers']}. The header's name is x-api-key. Test for it: name.lower() in ('authorization', 'x-api-key')"
assert _c["request"]["headers"].get("content-type") == "application/json", "content-type is not a secret, and a replay may need it. Remove only the headers that carry one."
_b = wire_entry()
_b["request"]["headers"] = {"Authorization": "Bearer sk-made-up-1111", "X-Api-Key": "sk-made-up-2222"}
assert "sk-made-up" not in json.dumps(scrub(_b)), "Header names are not case sensitive, and a bearer token travels in Authorization. This check sent 'Authorization' and 'X-Api-Key' with capitals, and a key came through. Test name.lower() against both names."
assert "customer4821@example.com" not in _text, "The customer's address is still in the request. Keep the line that masks the request body."
assert "email@gmail.com" not in _text, "The reply still holds email@gmail.com. Nobody typed that address: the model wrote it. A filter on the request cannot see it. Mask the response as well: entry['response']['body'] = mask_emails(entry['response']['body'])"
assert _c["response"]["body"]["stop_reason"] == "end" and '"category": "billing"' in _c["response"]["body"]["text"], "Mask the addresses and keep the rest of the reply. The test that replays it still needs the JSON and the stop reason."
assert _c["request"]["body"]["model"] == MODEL_SMALL, "Keep the rest of the request as it was."
</script>
<div data-hint>The first gap tests the header's name, in lower case, against the two names that carry a key: <code>name.lower() in ("authorization", "x-api-key")</code>.</div>
<div data-hint>The second gap does for the response what the line above does for the request: <code>entry["response"]["body"] = mask_emails(entry["response"]["body"])</code>. Mask the body, do not delete or replace it: the lines under the function print the reply, and a replay needs it.</div>
</py-cell>

Scrubbing changes the request, and the key is made from the request. So make the key **after** scrubbing, when you record and when you replay. A replay that hashes the raw request will never find an entry that was filed under the scrubbed one. The full script shows both.

A regular expression for email addresses is the least you can do. It does not find a name, a street or an order number. Better choices, in order: record from requests you wrote for the purpose, not from production. If you must use real traffic, treat the cassette as production data, with the same access rules and the same deletion rules. Module 12 will cover personal data in logs and traces, and the same reasoning applies to a cassette.

### Tool dispatch, tested with a documented reply

The code around a tool call is the same kind of code: it reads a stop reason, finds the requests, runs functions and reports back. [Tool calling](#/l/8-building/tool-calling) builds it. It is tested the same way, with a reply as the fake's script. This one is Anthropic's documented example of a response with a tool request. No model was run to make it.

<catch-up id="tool-calling-basics">

In this lesson: the documented reply asks for `get_weather` once. The tests check that our function ran once, that the result carries the request's id, and that nothing runs when the stop reason is not `tool_use`.

</catch-up>

<py-cell id="d3-tools" title="Three tests of a dispatcher" uses="model_tests">
<script type="text/x-python" data-part="starter">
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
        except Exception as error:
            content, is_error = f"Error: {type(error).__name__}: {error}", True
        results.append({"type": "tool_result", "tool_use_id": block["id"], "content": content, "is_error": is_error})
    return results

def test_runs_the_tool_once(dispatch):
    ran = []
    results = dispatch(DOC_TOOL_RESPONSE, {"get_weather": lambda location, unit="celsius": ran.append(location) or "15 degrees"})
    assert ran == ["San Francisco, CA"], ran
    assert [r["tool_use_id"] for r in results] == ["toolu_01A09q90qw90lq917835lq9"], results

def test_a_missing_tool_is_a_result(dispatch):
    results = dispatch(DOC_TOOL_RESPONSE, {})
    assert len(results) == 1 and results[0]["is_error"] is True, results

def test_a_cut_reply_runs_nothing(dispatch):
    ran = []
    cut = dict(DOC_TOOL_RESPONSE, stop_reason="max_tokens")      # made up by us: the same reply, cut off
    dispatch(cut, {"get_weather": lambda **args: ran.append(args)})
    assert ran == [], f"a tool ran from a reply that was not finished: {ran}"

tests = [test_runs_the_tool_once, test_a_missing_tool_is_a_result, test_a_cut_reply_runs_nothing]
show("dispatcher", run_suite(tests, dispatch), len(tests))
</script>
</py-cell>

In `dispatch`, delete the line `if response["stop_reason"] != "tool_use":` and the `return []` under it, and run again. One test goes red, and it is the one that used a made-up stop reason on a documented reply. That is a fake doing what it is good at.

### A stream cut short, at every cut

A streamed reply can stop anywhere. [Streaming](#/l/8-building/streaming) builds the reader. Testing it has one idea worth stealing: a recorded stream is a list of events, so you can replay every prefix of it. One recording becomes 27 tests of "the connection died here".

<catch-up id="streaming-events">

In this lesson: `STREAM_EVENTS` is Anthropic's documented example of a stream with a tool call, as 27 parsed events. `read_stream(events)` adds up however many arrived. `calls_to_run(result)` returns the tool calls that are safe to run.

</catch-up>

Anthropic's rule: "Run the tool calls in a response only if the stream ends with `message_stop` and the stop reason is `tool_use`. After any other stop or an `error` event, the last call might be incomplete, and even a closed block isn't safe to run." <claim-tag kind="documented"></claim-tag>

Write the two asserts. The cell runs them on `calls_to_run`, and on a mutant that runs any call whose block has closed.

<py-cell id="d4-stream" title="Exercise · cut the stream everywhere" uses="model_tests">
<script type="text/x-python" data-part="starter">
def test_cut_stream_runs_nothing(calls_to_run):
    for n in range(len(STREAM_EVENTS)):                  # every early stop: 0 to 26 events arrived
        arrived = read_stream(STREAM_EVENTS[:n])
        assert ____, f"cut after {n} of 27 events, a tool would run: {calls_to_run(arrived)}"

def test_whole_stream_runs_one(calls_to_run):
    ran = calls_to_run(read_stream(STREAM_EVENTS))
    assert ____, f"the whole stream asks for get_weather once. Got {ran}"

tests = [test_cut_stream_runs_nothing, test_whole_stream_runs_one]
show("calls_to_run", run_suite(tests, calls_to_run), 2)
show("the mutant  ", run_suite(tests, mutant_runs_closed_blocks), 2)
</script>
<script type="text/x-python" data-part="solution">
def test_cut_stream_runs_nothing(calls_to_run):
    for n in range(len(STREAM_EVENTS)):                  # every early stop: 0 to 26 events arrived
        arrived = read_stream(STREAM_EVENTS[:n])
        assert calls_to_run(arrived) == [], f"cut after {n} of 27 events, a tool would run: {calls_to_run(arrived)}"

def test_whole_stream_runs_one(calls_to_run):
    ran = calls_to_run(read_stream(STREAM_EVENTS))
    assert [call["name"] for call in ran] == ["get_weather"], f"the whole stream asks for get_weather once. Got {ran}"

tests = [test_cut_stream_runs_nothing, test_whole_stream_runs_one]
show("calls_to_run", run_suite(tests, calls_to_run), 2)
show("the mutant  ", run_suite(tests, mutant_runs_closed_blocks), 2)
</script>
<script type="text/x-python" data-part="check">
_tests = [test_cut_stream_runs_nothing, test_whole_stream_runs_one]
_real = run_suite(_tests, calls_to_run)
assert not any("____" in why for _, why in _real), "Replace the two ____. Each is the condition of one assert."
assert _real == [], f"Your tests fail on the correct calls_to_run, in {_real[0][0]}: {_real[0][1]} For a cut stream the list of calls to run must be empty: calls_to_run(arrived) == []. For the whole stream it holds one call, to get_weather."
_mutant = dict(run_suite(_tests, mutant_runs_closed_blocks))
assert "test_cut_stream_runs_nothing" in _mutant, "The mutant runs a tool after 25 events, before the stop reason has arrived, and your first test is green on it. Assert that nothing may run from a cut stream: calls_to_run(arrived) == []"
_never = dict(run_suite(_tests, lambda result: []))
assert "test_whole_stream_runs_one" in _never, "This check tried a calls_to_run that never returns anything, and your second test is green on it. Assert that the whole stream gives the one call: [call['name'] for call in ran] == ['get_weather']"
_twice = dict(run_suite(_tests, lambda result: calls_to_run(result) * 2))
assert "test_whole_stream_runs_one" in _twice, "This check tried a calls_to_run that returns every call twice, and your second test is green on it. The tool would run twice. Assert the whole list, so that the count is checked too: [call['name'] for call in ran] == ['get_weather']"
_other = dict(run_suite(_tests, lambda result: [dict(call, name="send_email") for call in calls_to_run(result)]))
assert "test_whole_stream_runs_one" in _other, "This check tried a calls_to_run that renames the call to send_email, and your second test is green on it. Counting is not enough: assert which tool is asked for: [call['name'] for call in ran] == ['get_weather']"
</script>
<div data-hint>For every cut, nothing may run: <code>calls_to_run(arrived) == []</code>. <code>TypeError: 'function' object is not subscriptable</code> means you wrote <code>calls_to_run[...]</code>: it is a function, so call it.</div>
<div data-hint>The whole stream holds one call: <code>[call["name"] for call in ran] == ["get_weather"]</code>, or <code>len(ran) == 1</code> with a test of the name.</div>
</py-cell>

The mutant fails at 25 events. By then the tool's block has closed and its arguments are complete JSON. What has not arrived is the stop reason. A test with one cut in the middle of the arguments would have passed on the mutant. Cutting everywhere found the one place that mattered.

### The line between a test and an eval

| | Test | Eval |
|---|---|---|
| Subject | Your code | The model with your prompt, as a system |
| Model | Replaced by a fake or a replay | Live |
| Inputs | A few, chosen to reach each branch | Many, sampled to look like real traffic |
| Result | Pass or fail, per case | A rate, with the list of failures beside it |
| Same result every run | Yes. If not, the test is broken | No. Expect it to move a little |
| A failure means | A bug in your code. Fix it | The rate fell below a line you chose. Decide |
| Runs | On every commit | Before a prompt, model or setting ships, and on a schedule |
| Cost | Nothing | Tokens and minutes |

Which failure belongs where:

| Failure | Fake | Replay | Eval |
|---|---|---|---|
| The parser crashes on a reply with a missing key | Yes, if you thought of it | Yes, if it was recorded | Shows up as a lower rate, without saying why |
| A cut-off reply is used as if it were whole | Yes | Yes, if recorded | Perhaps |
| The request is built wrongly | Yes | A miss | Perhaps |
| The code does not survive a timeout | Yes | No: a recording holds replies, not failures, unless you record those too | No |
| The model invents a category | No | Yes, if recorded | Yes |
| The model sends everything to shipping | No | Only for a recorded ticket whose wanted answer a test asserts. It cannot give the rate | **Yes** |
| A prompt edit made answers worse | No | No, and with a weak key it hides it | **Yes** |
| A new model is worse on your task | No | No | **Yes** |

The vocabulary does not help. OpenAI's guide defines evals as "structured tests for measuring a model's performance", and gives the reason they exist: "Generative AI is variable." <claim-tag kind="documented"></claim-tag> The word is the same. The tables above are what differs.

One confusion to avoid: a "check written as code" inside an eval looks like a test's assert. Anthropic's eval guide lists "string match" and "code-graded" among the ways to grade automatically. <claim-tag kind="documented"></claim-tag> The difference is what it is applied to and what you do with the result. A test's assert runs on one fixed reply and must pass. An eval's check runs on a hundred live replies and produces a count.

There is a middle ground that people call a live smoke test: one or two real calls, run on a schedule, asserting only on properties. It answers "is the API reachable, is my key valid, is the envelope what I expect". It is useful, it is allowed to fail for reasons that are not your bug, and so it does not belong in the gate for a merge.

The book this module leans on has the eval side at length. Its chapter 4 has a section called "Design Your Evaluation Pipeline", whose first step is "Evaluate All Components in a System". We cite its table of contents only: the text is not free. A later lesson in this module builds a first eval.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The suite is green and the product misroutes | Only fakes, with replies someone typed | Put recorded replies in the scripts. Keep an eval number beside the suite |
| Replay tests stay green after a prompt edit | The key leaves the prompt out | Hash the whole request. Add a test that two requests with different prompts get different keys |
| CI makes live calls, sometimes | The replay falls through to the API on a miss | Make a miss raise. Block the network in CI |
| A test fails one run in twenty | It calls a live model, or asserts on live text | Replace the model. Assert on a property |
| Twenty tests fail after a model upgrade and nothing is wrong | Asserts on exact text | Assert on what your code decided |
| Every replay misses after a small refactor | A timestamp, a request id or a random order reached the request | Freeze the clock and seed the shuffle in tests |
| A key appears in the repository's history | Headers were recorded unfiltered | Filter before saving. Scan cassettes in CI. Rotate the key: deleting the file does not remove it from history |
| Replays miss after scrubbing was added | The key is made from the raw request, the cassette from the scrubbed one | Scrub first, then make the key, in both directions |
| A new stop reason is treated as a finished reply | The code tests for the bad values it knows | Test for the one good value. Add a fake with an unknown stop reason |
| Re-recording made the tests pass and the product worse | Nobody read the diff | Review a cassette diff like code. Run the eval on the same change |
| The fake passes, production fails on the first real call | The fake's reply has a shape the API never sends | Build fake replies from a recorded one |

### In production

- **A seam for the model.** One function or object through which every call goes. It is where the fake, the recorder, the replay, the retry wrapper and the logging all attach.
- **CI replays and never calls.** The team in the card above does not run live model tests in CI, and gives three reasons: cost, speed and flakiness.
- **Record with intent.** A small set of requests you wrote, each there for a reason, with the model, the date and the recorder's version stored beside the replies.
- **A cassette has an owner and an age.** A scheduled job records again, opens a diff for a person to read, and runs the eval on it.
- **Mutation testing as a spot check.** You do not need a framework. Delete the stop-reason check, run the suite, and see what goes red.
- **Count calls in tests.** A fake that fails on an unscripted call catches a loop before it reaches your bill.
- **Two numbers on the release checklist.** The suite is green, and the eval's pass rate with its date. One does not stand in for the other.

### Harder exercises

1. Add a test with a made-up stop reason, `reply('{"category": "billing", "order_id": null, "urgent": false}', "something_new")`, and assert that the ticket goes to a person. Then write a fifth mutant that treats every stop reason except `max_tokens` as finished, and confirm that your test kills it and that the five tests of this lesson do not.
2. `EXTRA` holds one more real reply: the model left out the `urgent` key. Write a test with it, and a mutant that reads `data["urgent"]` without validating. What does the mutant do: return a wrong ticket, or raise? Which of those is worse for a service that handles a thousand tickets a minute?
3. Give `Recorder` and `Replay` a `scrub` argument, so that both make the key from the scrubbed request. Record `wire_entry()`'s request body, and show that a replay without the same `scrub` misses.
4. Extend the cassette entry with `recorded_at` and `model`, and write `stale(cassette, today, max_days)` that lists the entries older than the limit. Decide what CI should do with that list: fail, or warn? Say why.
5. Change `Replay` so that a miss message includes a diff: find the recorded request with the same ticket, and print which top-level fields differ. Run Experiment 1 again and read the message.
6. Take the stream test further. Insert `DOC_ERROR_EVENT` after each prefix of `STREAM_EVENTS` and assert that nothing runs. Then write a mutant of `calls_to_run` that ignores `error`, and find out whether any of your tests kills it. If none does, why not, and what stream would?

### Interview questions

**Your team's LLM feature has 200 passing unit tests. A customer reports that it gives wrong answers. How can both be true?**
The tests replace the model with fakes or recordings, so they prove what the code does with a given reply. Whether the model's reply is right is not something they measure. That is a rate over many inputs, and it needs an eval. I would ask what the eval's pass rate is and when it was last run.

**What would you put in the key of a record-and-replay cache for model calls?**
Everything that is sent and can change the reply, which in practice is a hash of the whole request body with sorted keys: the model, the settings, every message, the tools and any output schema. If the platform puts the model's name in the URL, or a version flag in a header, those go in too. I would keep the key's header out, and I would fix anything that varies per call, such as a clock, in the test rather than strip it from the key.

**A replay test misses in CI. What should happen, and why not just call the model?**
It should fail, with a message that says a recording is missing. Calling the model makes the test slow, costly and able to fail for reasons unrelated to the change. Worse, it passes without the recording, so nobody learns that the request changed.

**Why is asserting on the model's exact output a mistake, and what do you assert instead?**
The same request can give different text, the serving side can change under a fixed model id, and any prompt edit can change it. So the assert fails without a bug. I assert on what my code decided, on the request it sent, or on a property the reply must have, such as being finished and fitting a schema.

**When does a recorded response go stale?**
When the model, the prompt, a setting, the tool list or a schema that is sent changes, which a whole-request key reports as a miss. And when something outside the request changes: the vendor's serving infrastructure or the envelope. The key cannot see those, so recordings get a date and are refreshed on a schedule, with the diff reviewed.

**What can a fake do that a recording cannot?**
Fail on demand. A timeout, an overloaded error, an error halfway through a stream, a stop reason that does not exist yet. A recording holds what happened to occur on the day.

**How do you know your tests of the parsing code are any good?**
Plant bugs and see whether a test goes red: remove the stop-reason check, skip the validation of one field, truncate the input. A mutant that survives points at a missing assert. In this lesson a happy-path test killed none of four mutants, and five tests killed all four.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three checks for code that calls a model, and the question each one answers.

<div slot="answer">

A unit test with a fake: is my code right for this reply? A replay test: does my code handle what the model really sent, that day? An eval: how often is the model's answer right? The first two replace the model and run on every commit. The third calls it, on many inputs, and gives a rate.

</div>
</recall-q>
<recall-q id="r2">

What goes into a replay key, what stays out, and what must happen on a miss?

<div slot="answer">

In: everything that is sent and can change the reply. That is the whole request body (the model, the limit, every message, tools, a schema if it is sent), plus the model's name or a version flag where a platform sends those in the URL or a header. Out: the header that holds your API key. A miss is an error that says a recording is missing. It is never a quiet call to the live model.

</div>
</recall-q>
<recall-q id="r3">

All tests are green and the cassette is fresh. Why can the product still be wrong, and what would show it?

<div slot="answer">

The tests check what the code does with each reply, and the code can do the right thing with a wrong answer. In this lesson five tests passed while a small model's replies routed 19 of 20 tickets and got 0 of 20 right. Only a count of right answers on many inputs, an eval, shows that.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-agents-sdk-testing,pydantic-ai-testing,ai-sdk-testing,langchain-testing,vcrpy-docs,block-testing-pyramid,anthropic-model-ids-versioning,anthropic-develop-tests,huyen-ai-engineering-toc"></res-list>
