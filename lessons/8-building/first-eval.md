---
id: 8-building/first-eval
title: Your first eval
build: An eval you run before every prompt change. 20 labelled support messages, one check written as code, a pass rate with its failures, a comparison of two prompts message by message, and a release step that runs the eval itself.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "fake-replay-eval"]
widget: first-eval
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Hamel Husain, Your AI Product Needs Evals | https://hamel.dev/blog/posts/evals/ | 2024-03-29
  - Hamel Husain, A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | 2025-03-24
  - Shreya Shankar and Hamel Husain, Evals for AI Engineers (O'Reilly, 2026), catalogue page | https://books.google.co.in/books/about/Evals_for_AI_Engineers.html?id=J0Tx0QEACAAJ | 2026-10-23
  - Anthropic, Define success criteria and build evaluations | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | opened 2026-12-26
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Anthropic, Glossary | https://platform.claude.com/docs/en/about-claude/glossary | opened 2026-12-26
  - Anthropic, An update on recent Claude Code quality reports | https://www.anthropic.com/research/april-23-postmortem | 2026-04-23
  - OpenAI, Evaluation best practices | https://developers.openai.com/api/docs/guides/evaluation-best-practices | opened 2026-12-26
  - GitHub, How we evaluate AI models and LLMs for GitHub Copilot | https://github.blog/ai-and-ml/generative-ai/how-we-evaluate-models-for-github-copilot/ | 2025-01-17
  - Evan Miller, Adding Error Bars to Evals | https://arxiv.org/abs/2411.00640 | 2024-11-01
---

[Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model) ended with a green test suite and a product that got 5 of 20 support tickets right. Tests could not see that. Only a count of right answers could, and that count is an [[eval]].

In this lesson you build the count: 20 examples, one check, one number. Then you find out how little one number on 20 examples tells you, and what to put beside it. You end with a rule and the code that enforces it: no [[prompt]] change ships without running the eval.

### What runs on this page

- **Every model reply is a recording that was already in this course.** One small open model, SmolLM2-1.7B-Instruct, answered 100 support messages on 25 December 2026 on one GitHub Actions runner (a server CPU). It always took the most likely next [[token]] (a word or a piece of one).
- **It answered each message under two prompts.** Prompt A puts the instructions, two worked examples and the message in one user message. Prompt B moves the two examples into earlier turns of the conversation. Nothing else differs.
- **We wrote the messages, from 20 templates.** They are not a sample of a real inbox.
- **No model runs here and no key is used.** This model is far smaller than any hosted one, and its scores say nothing about Claude or GPT. The method carries over.

## Predict

The task: a support message goes in, and one JSON object comes out, with a `category` (billing, bug, account or shipping), an `order_id` and `urgent`. A person wrote down the right answer for each message.

You run 20 messages through both prompts and count the replies that match the written answer.

| | Right, of 20 | Pass rate |
|---|---|---|
| Prompt A | 4 | 20% |
| Prompt B | 5 | 25% |

A teammate writes in the pull request: "B is 5 points better. Shipping it."

<predict-q id="p-five" kind="choice">

What do these two numbers show?

- B is the better prompt
- B is better, by about 5 points
- <span data-correct>One message of the 20 got a different result. That is too little to rank the two prompts</span>
- The two prompts are equally good

<div slot="reveal">

**One message changed.** With 20 examples, one message is 5 points. The message `acco2c` was wrong under A and right under B. The other 19 got the same result under both.

"Equally good" is not shown either. We have 100 recorded messages, not 20. On all of them A gets 24 right and B gets 32. But draw a different 20 from the hundred and B can come out behind. You will draw them yourself in Play.

</div>
</predict-q>

## Play

The board holds the 100 messages. Each square is one message: filled when the reply matched the written answer, empty when it did not. The upper half of each square is prompt A, the lower half prompt B. Click a square to read the message, the written answer and both replies.

1. Press **Draw 20** ten times. Each press picks 20 messages at random and scores both prompts on them. What is the lowest and the highest score you see for prompt A?
2. Watch the tally under the board. In how many of your draws did B score higher than A?
3. Choose **Urgent, no order number**. That is a set of 20 chosen by a rule. Note both scores, then choose **All 100** and compare.

<eval-board id="eb"></eval-board>

The player runs one eval on the set you chose, one message at a time. It stops twice to ask you a question.

<flow-player flow="eval-run" input-from="#eb" title="One eval run: examples, check, count, compare"></flow-player>

## The idea

**An eval is a set of examples, a check and a count. You cannot write the check before you have read real replies, and the count means little until you look at which examples are behind it.**

<catch-up id="eval-basics">

In this lesson: the examples are 20 support messages, each with the JSON a person wrote down. The check is "the reply equals that JSON". Prompt A passes 4 of 20, so its pass rate is 20%.

</catch-up>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The loop of a first eval: read replies, write a check, count, compare two prompts on the same examples, then ship or not. Every prompt change goes round again.">
  <text x="14" y="30" font-size="19">1 read real replies</text>
  <text x="14" y="70" font-size="19">2 write a check</text>
  <text x="14" y="110" font-size="19">3 count: 4 of 20</text>
  <text x="14" y="150" font-size="19">4 compare, same 20</text>
  <text x="14" y="190" font-size="19">5 ship, or do not</text>
  <path class="ink" d="M26 36 L26 50 M26 76 L26 90 M26 116 L26 130 M26 156 L26 170"/>
  <path class="ink hl" d="M210 186 C282 170 286 50 210 26 M220 18 L208 26 L221 35"/>
  <text x="14" y="232" font-size="15" class="soft">every prompt change: round again</text>
</svg>
</figure>

**1. Read before you measure.** Here are three real replies of prompt A.

| Message | Reply | What is wrong |
|---|---|---|
| I was charged twice for order H5623. | `{"category": "billing", "order_id": "H5623", "urgent": true}` | Nothing in the message is urgent |
| Please send order S4619 to my new address instead. | `{"category": "account", "order_id": "S4619", "urgent": false}` | It is a shipping request |
| The page for order L2584 shows an error when I open it. | `{"category": "bug", "order_id": null, "urgent": false}` | The order number is missing |

Three replies, three different mistakes, and every one is well-formed JSON. Reading outputs to find out how they fail is called [[error analysis|error-analysis]]. It comes first because it tells you what the check must catch.

<predict-q id="p-format" kind="number" answer="20">

Suppose you had not read them. You write the check an engineer writes first: "the reply is a JSON object with the three keys". How many of prompt A's 20 replies pass it?

<div slot="reveal">

**20 of 20.** That check measures something this model never gets wrong. Only 4 of the 20 replies are right. A check written before reading can score 100% on a product that is wrong four times in five. Hamel Husain and Shreya Shankar, who teach evals to engineers, put it this way in their free public guide: "Write evaluators for errors you discover, not errors you imagine."

</div>
</predict-q>

**2. A check a program can decide.** Ours parses the reply and compares it with the written answer: pass or fail, nothing in between. It looks like a unit test's `assert`. The difference is what happens next. A test's assert must pass. An eval's check runs on every example, and the passes are counted.

**3. The examples decide what the number can see.** Take them from real inputs, and have a person write each answer. Include the kinds of input that fail. A set of only easy ones gives a high number and hides the failure you most need to see. Break it shows one.

**4. A [[pass rate|pass-rate]] on 20 is rough.** One message is 5 points. You saw in Play how far the score moves from one draw of 20 to the next.

**5. Compare two prompts on the same examples, one by one.** Two pass rates hide what changed. The useful count is how many examples the change **fixed** and how many it **broke**.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A common mistake, crossed out: 20 percent became 25 percent, so B is 5 points better. The right version: on the same 20 messages, 1 fixed, 0 broke, 19 unchanged.">
  <text x="12" y="34" font-size="20">20% → 25%: “B is 5 points better”</text>
  <path class="ink no" d="M6 30 L366 20"/>
  <text x="380" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 48 L40 72 M33 63 L40 74 L47 63"/>
  <text x="12" y="104" font-size="20">same 20 messages:</text>
  <text x="12" y="132" font-size="20">1 fixed · 0 broke · 19 unchanged</text>
  <path class="ink hl" d="M10 140 Q160 148 318 139"/>
  <text x="12" y="162" font-size="15" class="soft">count what changed, message by message</text>
</svg>
</figure>

**6. Then make it a rule.** The release step runs the eval. Nobody ships a prompt on a feeling. It is CI for prompts, with one difference: a test proves its case, and an eval result is a measurement that a person still has to read.

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `FIRST20`, the 20 examples, each with an `id`, a `text` and the written answer `gold`. `INBOX` holds all 100. `ask(prompt, example)` returns the model's reply under prompt `"A"` or `"B"`. It stands where a call to a model's API would be, and here it reads the recording. A few small helpers that only count or print, such as `rate` and `show_failures`, are supplied too. You do not need to read them.

### Step 1: the check

<py-cell id="s1-check" title="Step 1 · passes" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
def passes(reply, gold):
    """True when the reply is JSON and every value equals the written answer."""
    try:
        data = json.loads(reply)
    except ValueError:
        return ____                 # the reply is not JSON at all: pass or fail?
    return ____                     # compare what the model wrote with the written answer

for e in FIRST20[:3]:
    reply = ask("A", e)
    print(e["text"])
    print("   wanted", json.dumps(e["gold"]))
    print("   got   ", reply, "->", "pass" if passes(reply, e["gold"]) else "FAIL")

replies = [ask("A", e) for e in FIRST20]
print()
print("well formed:", sum(well_formed(r) for r in replies), "of 20")
print("right:      ", sum(passes(r, e["gold"]) for r, e in zip(replies, FIRST20)), "of 20")
</script>
<script type="text/x-python" data-part="solution">
def passes(reply, gold):
    """True when the reply is JSON and every value equals the written answer."""
    try:
        data = json.loads(reply)
    except ValueError:
        return False                # the reply is not JSON at all: a fail, never a crash
    return data == gold             # compare what the model wrote with the written answer

for e in FIRST20[:3]:
    reply = ask("A", e)
    print(e["text"])
    print("   wanted", json.dumps(e["gold"]))
    print("   got   ", reply, "->", "pass" if passes(reply, e["gold"]) else "FAIL")

replies = [ask("A", e) for e in FIRST20]
print()
print("well formed:", sum(well_formed(r) for r in replies), "of 20")
print("right:      ", sum(passes(r, e["gold"]) for r, e in zip(replies, FIRST20)), "of 20")
</script>
<script type="text/x-python" data-part="check">
_gold = {"category": "bug", "order_id": None, "urgent": False}

def _try(reply):
    try:
        return passes(reply, dict(_gold))
    except Exception as error:
        raise AssertionError(f"passes raised {type(error).__name__} on the reply {reply!r}. A check must never crash on a reply. A reply it cannot read is a fail: return False in the except branch, and compare with data == gold.") from None

_got = _try("Sure! Here is the JSON you asked for.")
assert _got is False, f"A reply that is not JSON must fail, and yours returned {_got!r}. In the except branch: return False"
_got = _try('{"category": "bug", "order_id": null, "urgent": false}')
assert _got is True, f"A reply equal to the written answer should pass, and yours returned {_got!r}. `reply` is text and `gold` is a dictionary, so compare the parsed reply: return data == gold"
assert _try('{"category": "bug", "order_id": null, "urgent": true}') is False, "This reply has the right category and the wrong urgency, and your check passed it. Every value must match: return data == gold"
assert _try('{"category": "billing", "order_id": null, "urgent": false}') is False, "This reply has the wrong category and your check passed it. Compare the whole object: return data == gold"
assert _try('{"category": "bug", "order_id": null, "urgent": false, "note": "x"}') is False, "This reply has an extra key, note, and your check passed it. Compare the whole object, not three values picked out of it: return data == gold"
assert _try('{"urgent": false, "order_id": null, "category": "bug"}') is True, "The same answer with its keys in another order should pass. Compare the parsed objects, not the text: return data == gold"
_n = sum(passes(ask("A", e), e["gold"]) for e in FIRST20)
assert _n == 4, f"Prompt A gets 4 of the 20 right. Your check counts {_n}."
</script>
<div data-hint>A reply that cannot be parsed is a failed example. The first gap is <code>False</code>. If the check crashed there, one bad reply would stop the whole run.</div>
<div data-hint>The second gap is <code>data == gold</code>. Python compares two dictionaries key by key, so the order of the keys does not matter and an extra key makes them unequal.</div>
</py-cell>

Well formed: 20 of 20. Right: 4 of 20. The format check and the real check disagree on 16 messages.

### Step 2: the eval

Run every example through the model and the check. Keep the ids that failed: they are what you read next.

<py-cell id="s2-run" title="Step 2 · run_eval" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
def run_eval(prompt, examples):
    """Every example goes through the model and the check. A count, and the ids that failed."""
    failed = []
    for e in examples:
        reply = ____                       # the model's reply to this example, under this prompt
        if not passes(reply, e["gold"]):
            ____                           # remember WHICH example failed: its id
    return {"prompt": prompt, "ids": [e["id"] for e in examples], "total": len(examples),
            "passed": len(examples) - len(failed), "failed": failed}

a = run_eval("A", FIRST20)
print("prompt A:", rate(a))
print("failed:", a["failed"])
show_failures("A", a, limit=2)
print()
for kind, (passed, total) in by_kind(a).items():
    print(f"  {kind:9} {passed} of {total}")
</script>
<script type="text/x-python" data-part="solution">
def run_eval(prompt, examples):
    """Every example goes through the model and the check. A count, and the ids that failed."""
    failed = []
    for e in examples:
        reply = ask(prompt, e)             # the model's reply to this example, under this prompt
        if not passes(reply, e["gold"]):
            failed.append(e["id"])         # remember WHICH example failed: its id
    return {"prompt": prompt, "ids": [e["id"] for e in examples], "total": len(examples),
            "passed": len(examples) - len(failed), "failed": failed}

a = run_eval("A", FIRST20)
print("prompt A:", rate(a))
print("failed:", a["failed"])
show_failures("A", a, limit=2)
print()
for kind, (passed, total) in by_kind(a).items():
    print(f"  {kind:9} {passed} of {total}")
</script>
<script type="text/x-python" data-part="check">
def _run(prompt, examples):
    try:
        return run_eval(prompt, examples)
    except LookupError as error:
        raise AssertionError(f"ask could not find a recording: {error}. The first gap is ask(prompt, e): the prompt this function was given, and the example itself.") from None
    except Exception as error:
        raise AssertionError(f"run_eval raised {type(error).__name__}: {error}. `failed` is a list of ids. Add to it with failed.append(e[\"id\"]).") from None

_a = _run("A", FIRST20)
assert isinstance(_a["failed"], list), "Keep `failed` a list: failed.append(e[\"id\"])"
assert not _a["failed"] or isinstance(_a["failed"][0], str), f"`failed` should hold ids such as 'bill1a'. Yours holds {type(_a['failed'][0]).__name__} values. Append the id, not the example or the reply: failed.append(e[\"id\"])"
assert _a["passed"] == 4, f"Prompt A passes 4 of the first 20. Yours says {_a['passed']}. Is every failing example added to `failed`, and only those?"
assert _a["failed"][:3] == ["acco3a", "ship4b", "bill1a"], f"The first three failures of prompt A are acco3a, ship4b and bill1a, in the order of the examples. Yours start {_a['failed'][:3]}."
_b = _run("B", FIRST20)
assert _b["passed"] == 5, f"Prompt B passes 5 of the first 20. Yours says {_b['passed']}. If it says 4, the first gap asks prompt \"A\" whatever prompt was passed in: write ask(prompt, e)."
assert _run("B", INBOX)["passed"] == 32, "On all 100 messages prompt B passes 32. Your run_eval may be reading FIRST20 where it should read `examples`."
</script>
<div data-hint>The first gap calls the model: <code>ask(prompt, e)</code>. Use the <code>prompt</code> argument, not a fixed <code>"A"</code>.</div>
<div data-hint>The second gap is <code>failed.append(e["id"])</code>. An id is enough to find the message again, and it makes two runs easy to compare. If Python says <code>'int' object is not iterable</code>, you wrote <code>failed += 1</code>: <code>failed</code> is a list, not a counter.</div>
</py-cell>

The pass rate is 20%. The lines under it say more. Shipping: 0 of 7. Billing: 0 of 4. An average of 20% does not tell you that two whole queues got nothing right. It is a reason to look, not yet a rate: on all 100 messages shipping gets 3 of 25 right and billing still gets none. Print the failures with every pass rate, and group them by the kind of input.

### Step 3: compare, message by message

Both prompts ran on the same examples, so each example has a before and an after.

<py-cell id="s3-compare" title="Step 3 · compare" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
def compare(before, after):
    """Two runs on the same examples, example by example."""
    was, now = set(before["failed"]), set(after["failed"])
    fixed = [i for i in before["ids"] if ____]        # failed before, passes now
    broke = [i for i in before["ids"] if ____]        # passed before, fails now
    return {"fixed": fixed, "broke": broke}

a, b = run_eval("A", FIRST20), run_eval("B", FIRST20)
d = compare(a, b)
print("the 20: ", rate(a), "->", rate(b), "| fixed", d["fixed"], "| broke", d["broke"])

a100, b100 = run_eval("A", INBOX), run_eval("B", INBOX)
d = compare(a100, b100)
print("all 100:", rate(a100), "->", rate(b100), "| fixed", len(d["fixed"]), "| broke", len(d["broke"]))
print()
print("wrong values per field, on all 100")
print("  A:", field_errors("A", INBOX))
print("  B:", field_errors("B", INBOX))
</script>
<script type="text/x-python" data-part="solution">
def compare(before, after):
    """Two runs on the same examples, example by example."""
    was, now = set(before["failed"]), set(after["failed"])
    fixed = [i for i in before["ids"] if i in was and i not in now]        # failed before, passes now
    broke = [i for i in before["ids"] if i not in was and i in now]        # passed before, fails now
    return {"fixed": fixed, "broke": broke}

a, b = run_eval("A", FIRST20), run_eval("B", FIRST20)
d = compare(a, b)
print("the 20: ", rate(a), "->", rate(b), "| fixed", d["fixed"], "| broke", d["broke"])

a100, b100 = run_eval("A", INBOX), run_eval("B", INBOX)
d = compare(a100, b100)
print("all 100:", rate(a100), "->", rate(b100), "| fixed", len(d["fixed"]), "| broke", len(d["broke"]))
print()
print("wrong values per field, on all 100")
print("  A:", field_errors("A", INBOX))
print("  B:", field_errors("B", INBOX))
</script>
<script type="text/x-python" data-part="check">
def _cmp(before, after):
    try:
        return compare(before, after)
    except Exception as error:
        raise AssertionError(f"compare raised {type(error).__name__}: {error}. Each gap is a condition on the id `i`, built from `i in was` and `i in now`.") from None

_ids = ["w", "x", "y", "z"]
_before = {"ids": _ids, "failed": ["x", "z"]}          # made up: a tiny case to test your function. w passes both times
_after = {"ids": _ids, "failed": ["y", "z"]}
_d = _cmp(_before, _after)
assert _d["fixed"] != ["x", "z"], "Your `fixed` holds every example that failed before. z failed before and still fails, so it is not fixed. Add the second half: i in was and i not in now"
assert _d["fixed"] != ["y"], "Your `fixed` holds y, which passed before and fails now. That is the other list. Fixed means: i in was and i not in now"
assert _d["fixed"] != ["w", "x"], "Your `fixed` holds w, which passed before and passes now. Nothing about it changed. Fixed needs both halves: i in was and i not in now"
assert _d["fixed"] == ["x"], f"In the tiny case x failed before and passes now, so fixed should be ['x']. Yours: {_d['fixed']}. The condition is: i in was and i not in now"
assert _d["broke"] == ["y"], f"In the tiny case y passed before and fails now, so broke should be ['y']. Yours: {_d['broke']}. The condition is: i not in was and i in now"
_d = _cmp(run_eval("A", FIRST20), run_eval("B", FIRST20))
assert _d == {"fixed": ["acco2c"], "broke": []}, f"From A to B on the 20: fixed ['acco2c'], broke []. Yours: {_d}"
_d = _cmp(run_eval("A", INBOX), run_eval("B", INBOX))
assert (len(_d["fixed"]), len(_d["broke"])) == (14, 6), f"From A to B on all 100: 14 fixed and 6 broke. Yours: {len(_d['fixed'])} and {len(_d['broke'])}."
</script>
<div data-hint><code>was</code> is the set of ids that failed before, and <code>now</code> the set that fail after. Fixed: <code>i in was and i not in now</code>.</div>
<div data-hint>Broke is the mirror image: <code>i not in was and i in now</code>. An example that fails in both runs belongs in neither list.</div>
</py-cell>

On the 20 the change fixed one message and broke none. On all 100 it fixed 14 and broke 6. "24% to 32%" is eight more right answers, and it hides that 20 messages changed, in both directions.

The last two lines show what the single number hides.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="One number went up, from 24 to 32 of 100. Under it, two changes: missing order numbers went from 21 to 0, and calm messages marked urgent went from 21 to 38.">
  <text x="12" y="32" font-size="20">right answers: 24 → 32 of 100</text>
  <path class="ink hl" d="M10 40 Q150 47 300 39"/>
  <text x="12" y="78" font-size="18">under the number:</text>
  <text x="30" y="108" font-size="18">order number missing   21 → 0</text>
  <text x="30" y="136" font-size="18">calm marked urgent     21 → 38</text>
  <path class="ink" d="M14 102 L24 102 M14 130 L24 130"/>
  <path class="ink no" d="M392 120 L436 140 M436 120 L392 140"/>
  <text x="12" y="174" font-size="15" class="soft">one failure gone, another nearly doubled. the total shows neither.</text>
</svg>
</figure>

Prompt A left out the order number on 21 messages. Prompt B never does. Prompt A marked 21 calm messages as urgent. Prompt B marks 38. If `urgent` pages a person, B's better total comes with almost twice the false alarms. Whether that is a good trade is a product decision, and nobody can make it from "32%".

### Step 4: the release step

Now the rule. The release step runs the eval itself, on the same examples for the prompt that is live and for the candidate. A prompt that was never run cannot pass it.

<py-cell id="s4-release" title="Step 4 · release" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
def release(candidate, current, examples=FIRST20):
    """The release step. It runs the eval itself, so nobody can skip it."""
    old = run_eval(current, examples)
    new = run_eval(candidate, examples)             # the same examples, so each one can be compared
    diff = compare(____, ____)                      # which run is "before"?
    ship = ____                                     # our rule: it must not break more than it fixes
    return {"ship": ship, "old": old, "new": new, "fixed": diff["fixed"], "broke": diff["broke"]}

def report(candidate, current):
    r = release(candidate, current)
    print(f"{current} -> {candidate}: {rate(r['old'])} -> {rate(r['new'])} | fixed {r['fixed']} | broke {r['broke']} |",
          "SHIP" if r["ship"] else "BLOCKED")

report("B", "A")
print("model calls so far:", len(CALLS), "| input tokens for A's 20:", tokens("A", FIRST20)[0])
report("A", "B")
try:
    report("C", "B")                                # a prompt nobody has run
except LookupError as error:
    print("B -> C: BLOCKED |", error)
</script>
<script type="text/x-python" data-part="solution">
def release(candidate, current, examples=FIRST20):
    """The release step. It runs the eval itself, so nobody can skip it."""
    old = run_eval(current, examples)
    new = run_eval(candidate, examples)             # the same examples, so each one can be compared
    diff = compare(old, new)                        # the live prompt is "before"
    ship = len(diff["broke"]) <= len(diff["fixed"]) # our rule: it must not break more than it fixes
    return {"ship": ship, "old": old, "new": new, "fixed": diff["fixed"], "broke": diff["broke"]}

def report(candidate, current):
    r = release(candidate, current)
    print(f"{current} -> {candidate}: {rate(r['old'])} -> {rate(r['new'])} | fixed {r['fixed']} | broke {r['broke']} |",
          "SHIP" if r["ship"] else "BLOCKED")

report("B", "A")
print("model calls so far:", len(CALLS), "| input tokens for A's 20:", tokens("A", FIRST20)[0])
report("A", "B")
try:
    report("C", "B")                                # a prompt nobody has run
except LookupError as error:
    print("B -> C: BLOCKED |", error)
</script>
<script type="text/x-python" data-part="check">
def _rel(candidate, current, examples=FIRST20):
    try:
        return release(candidate, current, examples)
    except Exception as error:
        raise AssertionError(f"release raised {type(error).__name__}: {error}. The first two gaps are the two results, old and new. The third is a comparison of two lengths.") from None

_r = _rel("B", "A")
assert not (_r["fixed"] == [] and _r["broke"] == ["acco2c"]), "From A to B your step reports acco2c as broken. It was fixed. The two results are in the wrong order: the live prompt is before, so write compare(old, new)."
assert (_r["fixed"], _r["broke"]) == (["acco2c"], []), f"From A to B on the 20: fixed ['acco2c'], broke []. Yours: fixed {_r['fixed']}, broke {_r['broke']}."
assert isinstance(_r["ship"], bool), f"`ship` should be True or False. Yours is {_r['ship']!r}. Compare two lengths: len(diff[\"broke\"]) <= len(diff[\"fixed\"])"
assert _r["ship"] is True, "From A to B, one message is fixed and none is broken. That is not worse, so the step should let it ship."
_r = _rel("A", "B")
assert _r["ship"] is False, "From B back to A, one message breaks and none is fixed. The step should block that. The rule: len(diff[\"broke\"]) <= len(diff[\"fixed\"])"
_r = _rel("B", "A", INBOX)
assert _r["ship"] is True, "On all 100 messages B fixes 14 and breaks 6. Our rule lets that ship, and yours blocked it. Did you require that nothing breaks? That is a stricter rule than the one asked for here: len(diff[\"broke\"]) <= len(diff[\"fixed\"])"
_r = _rel("B", "B")
assert _r["ship"] is True, "A candidate that fixes nothing and breaks nothing is not worse than what is live, so our rule lets it through. Use <= and not <."
</script>
<div data-hint><code>compare(before, after)</code>: the live prompt's result is before. So the gaps are <code>old</code> and <code>new</code>, in that order.</div>
<div data-hint>The rule compares two counts: <code>len(diff["broke"]) &lt;= len(diff["fixed"])</code>.</div>
</py-cell>

A to B ships. B back to A is blocked. Prompt C was never run, so there is no result and no release. On this page a new prompt cannot reach a model. In your pipeline the same line would call it.

Be honest about the first line. The step let B through on one fixed message. That does not show B is better. It shows that both prompts ran on the same 20 messages, and it puts the pass rates and the changed messages in front of a reviewer. That is the whole rule. It cost 40 model calls.

## Break it

<break-it id="b1">

**Experiment 1: an easy set.** A teammate writes the 20 examples from memory. They remember the angry tickets: short, urgent, no order number. `URGENT_NO_ORDER` is exactly such a set, taken from our hundred.

<predict-q id="b1-p" kind="number" answer="0">

On all 100 messages, prompt B wrongly marks 38 calm messages as urgent. How many of those 38 mistakes can this set of 20 show?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · twenty easy ones" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
easy = URGENT_NO_ORDER
print(len(easy), "messages. Every one is urgent, and none has an order number.")
for p in "AB":
    print(f"  {p}: {rate(run_eval(p, easy))}  wrong values: {field_errors(p, easy)}")
print("All 100 messages.")
for p in "AB":
    print(f"  {p}: {rate(run_eval(p, INBOX))}  wrong values: {field_errors(p, INBOX)}")
</script>
</py-cell>

<div slot="why">

**0.** Every message in the set is urgent, so "urgent" is always the right answer and a model that says it too often is never caught. No message has an order number, so a dropped order number cannot show either. On this set both prompts score 11 of 20, 55%. On all 100 they score 24% and 32%, and they differ in 20 messages.

A field that never varies in your examples cannot fail in your eval. Build the set so that every field takes each of its values, and every kind of input appears, the awkward ones included.

We chose this set after seeing the results, to show how far the make-up of a set can move the number. A set written from memory is skewed in the same way: towards the cases its author thinks of first.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: another 20.** Your 20 examples are one draw from the messages you could have collected. Draw 20 different messages from the hundred, 10,000 times, and score both prompts on each draw.

<predict-q id="b2-p" kind="number" answer="74" tolerance="8">

On all 100 messages B beats A, 32 to 24. Out of every 100 draws of 20, in about how many does B score higher than A?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · ten thousand sets of 20" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
import random

ok = {p: {e["id"]: passes(ask(p, e), e["gold"]) for e in INBOX} for p in "AB"}    # 200 verdicts, computed once
rng = random.Random(0)                       # change the 0 and run again: the counts move a little
ahead = tie = behind = 0
a_scores = []
for _ in range(10000):
    twenty = rng.sample(INBOX, 20)           # 20 different messages
    a = sum(ok["A"][e["id"]] for e in twenty)
    b = sum(ok["B"][e["id"]] for e in twenty)
    a_scores.append(a)
    ahead += b > a
    tie += b == a
    behind += b < a

a_scores.sort()
print("prompt A on 20 messages: from", a_scores[0], "to", a_scores[-1], "right")
print("the middle 95 of every 100 draws: from", a_scores[250], "to", a_scores[9749])
print("B ahead:", ahead, "| tie:", tie, "| A ahead:", behind)
</script>
</py-cell>

<div slot="why">

**About 74.** B scored higher in 7,355 of the 10,000 draws. The two tied in 1,541, and A scored higher in 1,104. With 20 examples, about one draw in four shows no gain or a loss for a change that helps on the larger set.

Prompt A alone ran from 0 to 11 right. Sort the draws by score, cut off the lowest and highest 2.5 in every 100, and the rest run from 2 to 8. The same prompt and model: 10% on one set of 20, 40% on another.

So 20 examples can show a large effect, such as a queue where almost nothing is right, and they show which failures to read. They cannot show whether a change of a few points is real. That takes more examples, and module 11 works out how many. These draws come from 100 messages made from templates, so they show the idea, not the noise of your own inbox.

</div>
</break-it>

## In real models

**What lasts.** The loop you built is the one the people who do this for a living describe. Read outputs first, write a check for a failure you saw, run it on a fixed set, compare versions on the same inputs, and run it again on every change.

Three things change when the model is a hosted one.

- **A rerun can differ.** Ours is a recording, so it always repeats. A hosted model may not. Temperature is the setting for how much chance goes into picking each token, and 0 means as little as possible. Anthropic's glossary says: "Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls." <claim-tag kind="documented"></claim-tag> So one example can flip between two runs of the same prompt. Run each example several times before you trust a difference of one or two.
- **The eval costs money.** Ours used 4,189 input tokens for prompt A's 20 messages, measured on the recording. With a hosted model, count the tokens of one run and multiply by its price before you put the eval in a pipeline.
- **Free text needs another kind of check.** A JSON object can be compared with `==`. A summary cannot. Module 11 covers checks for text, including a model that judges.

<right-now checked="2026-12-26">

**What the guides say today.** Read on their pages on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Topic | What the page says |
|---|---|
| Read first | Husain and Shankar: "Error analysis is the most important activity in evals." and "Start with error analysis, not infrastructure." |
| Checks from real failures | Husain and Shankar: "Write evaluators for errors you discover, not errors you imagine." |
| Code before a judge | Husain and Shankar: "First check whether you can test the condition with code assertions." Anthropic: "Code-based grading: Fastest and most reliable, extremely scalable, but also lacks nuance for more complex judgments that require less rule-based rigidity." |
| Pass or fail | Husain and Shankar: "Binary evaluations force clearer thinking and more consistent labeling." |
| Where examples come from | Anthropic: "Design evals that mirror your real-world task distribution. Don’t forget to factor in edge cases!" OpenAI lists as an anti-pattern: "Biased design: Creating eval datasets that don't faithfully reproduce production traffic patterns." |
| How many to start | Anthropic, for agents: "In reality, 20-50 simple tasks drawn from real failures is a great start." Husain and Shankar: "A purpose-built eval set often grows to 100 or more examples." |
| A perfect score | Anthropic: "An eval at 100% tracks regressions but provides no signal for improvement." Husain and Shankar: "If you're passing 100% of your evals, you're likely not challenging your system enough." |
| The pass rate you need | Husain: "Your pass rate is a product decision, depending on the failures you are willing to tolerate." |
| Run it on every change | OpenAI's steps end with "Continuously evaluate", and it names the opposite: "Vibe-based evals: Using "it seems like it's working" as an evaluation strategy". |

Shankar and Husain also have a book, *Evals for AI Engineers* (O'Reilly Media, 23 October 2026, 225 pages). We opened its catalogue page and not its text, so nothing in this lesson is taken from the book. Quotations marked "Husain and Shankar" are from their free public guide, and the one marked "Husain" is from Husain's own essay.

</right-now>

### One team that runs it before every change

Decide first: what would you run before a prompt or model change reaches users, and what would you run every day?

<wild-card id="github-copilot-offline-evals" ask></wild-card>

A second story shows the limit. In April 2026 Anthropic added an instruction to the system prompt of its coding tool, Claude Code, to make its answers shorter. They write that it showed "no regressions in the set of evaluations we ran". Later they ran a broader set of evaluations, and one of them showed "a 3% drop for both Opus 4.6 and 4.7". The prompt was reverted four days after the change. <claim-tag kind="documented"></claim-tag> The evals ran, and they did not show the failure. It is the same kind of blind spot as in Experiment 1. Their fix is the rule of this lesson, made wider: "We will run a broad suite of per-model evals for every system prompt change".

**What to do with this as an engineer**

1. Read 20 to 50 real outputs before you write any check. Write down each kind of failure you see.
2. Write a check a program can decide, for a failure you saw. Test the check as you test any code.
3. Collect at least 20 real inputs with written answers. Cover every kind of input and every value of every field.
4. Report the pass rate with the failures, grouped by kind.
5. Compare prompts on the same examples, and report fixed and broken.
6. Put the run in the release step. Grow the set every time production shows you a new failure.

## Go deeper

### The whole loop, and where each part goes wrong

An eval has four moving parts: the examples, the written answers, the check and the model call. A change in any of them changes the number, so each can make a result mean something other than you think.

| Part | What it must be | How it goes wrong |
|---|---|---|
| Examples | A fair picture of your inputs, hard ones included | Written from memory, or all of one kind |
| Written answers | What a careful person would decide | Two people would disagree, or the policy changed since |
| Check | A program that agrees with that person | Too strict (fails a right answer) or too loose (passes a wrong one) |
| Model call | The request your product really sends | The eval uses another prompt, model or setting than production |

The pass rate is only as good as the weakest of the four. When a number surprises you, read ten failures and ten passes before you touch the prompt. The fault may be in the eval.

<catch-up id="fake-replay-eval">

In this lesson: the tests of the earlier lesson replaced the model and checked the code around it. Here nothing replaces the model. Its replies are what is being measured, and the check only counts them.

</catch-up>

### Where the examples come from

In order of value:

1. **Real inputs that went wrong.** A support ticket that was routed badly, a bug report, a complaint. Anthropic's guide for agent evals says to start from "the manual checks you run during development", and once you are in production to "look at your bug tracker and support queue".
2. **Real inputs, sampled.** A random sample of logs shows you how common each kind is. Remove personal data before a log line becomes a test file.
3. **Inputs you write along the dimensions that matter.** For this task: the queue, whether there is an order number, whether it is urgent. Twenty templates times five variants gave our hundred.
4. **Inputs a model writes.** Useful before you have traffic. Husain and Shankar: "Use synthetic data to start error analysis before you have enough production traffic." And the limit: "Synthetic data cannot tell you how common a failure is in production."

Ours are of the third kind, so our pass rates describe our templates. They would not predict a rate on real tickets even for this model.

Two more rules. Keep the examples you tune a prompt on apart from the ones you judge it on, or the score flatters the prompt ([Prompting 1](#/l/8-building/prompting-clear-instructions) shows a [[held-out set|held-out-set]]). And store the set in the repository, with an id that changes when a text or an answer changes, so that a result always says which set it is for. `set_id(FIRST20)` in the supplied code is such an id.

[Golden datasets](#/l/11-evals/golden-datasets) and [Synthetic test inputs](#/l/11-evals/synthetic-eval-data) build these properly.

### Exercise: the pass rate by kind

Step 2 printed the pass rate for each queue with a supplied function. Write it.

<py-cell id="d1-kinds" title="Exercise · by_kind" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
def by_kind(result):
    """{kind: (passed, total)}. BY_ID[i]["kind"] is the queue a person chose for example i."""
    table = {}
    for i in result["ids"]:
        kind = BY_ID[i]["kind"]
        passed, total = table.get(kind, (0, 0))
        table[kind] = ____          # one more example of this kind, and one more pass if it did not fail
    return table

for p in "AB":
    r = run_eval(p, INBOX)
    print(p, rate(r))
    for kind, (passed, total) in by_kind(r).items():
        print(f"   {kind:9} {passed:2} of {total}")
</script>
<script type="text/x-python" data-part="solution">
def by_kind(result):
    """{kind: (passed, total)}. BY_ID[i]["kind"] is the queue a person chose for example i."""
    table = {}
    for i in result["ids"]:
        kind = BY_ID[i]["kind"]
        passed, total = table.get(kind, (0, 0))
        table[kind] = (passed + (i not in result["failed"]), total + 1)
    return table

for p in "AB":
    r = run_eval(p, INBOX)
    print(p, rate(r))
    for kind, (passed, total) in by_kind(r).items():
        print(f"   {kind:9} {passed:2} of {total}")
</script>
<script type="text/x-python" data-part="check">
try:
    _t = by_kind(run_eval("B", INBOX))
except Exception as error:
    raise AssertionError(f"by_kind raised {type(error).__name__}: {error}. The gap is a pair: (passed + (i not in result[\"failed\"]), total + 1)") from None
assert all(isinstance(v, tuple) and len(v) == 2 for v in _t.values()), f"Each value should be a pair (passed, total). Yours: {_t}"
assert all(v[1] == 25 for v in _t.values()), f"Each queue has 25 of the 100 messages. Your totals: { {k: v[1] for k, v in _t.items()} }. Add 1 to total for every example."
assert _t["billing"][0] != 25, "Your table says every billing message passed, and none did. Add 1 to `passed` only when the example's id is NOT in result[\"failed\"]."
assert _t == {"account": (14, 25), "shipping": (5, 25), "billing": (0, 25), "bug": (13, 25)}, f"For prompt B on all 100: account 14, shipping 5, billing 0, bug 13, each of 25. Yours: {_t}"
</script>
<div data-hint>The new value is a pair, in brackets: <code>(passed + (i not in result["failed"]), total + 1)</code>. In Python, <code>True</code> adds as 1. If Python says <code>cannot unpack non-iterable int object</code>, you stored one number where the pair belongs.</div>
</py-cell>

Billing: 0 of 25 under both prompts. The model wrote the category `bug` for 21 of the 25 billing messages under prompt A, and for 23 under prompt B. No rewording between A and B touched that, and no total showed it. A failure that takes out a whole kind of input is the first thing to fix, and it is found by grouping, not by averaging.

Which groups? Any property of the input you can compute or label: the queue, the language, the length, whether a field is empty, the customer tier. A group needs enough examples to mean something. Four billing messages with none right are a reason to look, not a rate: a queue that is right one time in four would still show 0 of 4 in about 32 sets of every 100 (0.75 × 0.75 × 0.75 × 0.75). It took 25 billing messages with none right to make the case.

### How sure is 14 against 6?

On all 100 messages the change fixed 14 and broke 6. Is that a real gain, or what luck looks like?

One way to ask, with no formula. Suppose the change did nothing useful, and each of the 20 messages that changed was as likely to break as to be fixed. That is 20 coin flips. How often do 20 flips come out as lopsided as 14 to 6?

<py-cell id="d2-coin" title="Exercise · twenty coin flips" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
import random

def as_lopsided(fixed, broke, times=10000, seed=0):
    """Share of runs in which fair coin flips split at least as unevenly as fixed against broke."""
    rng = random.Random(seed)
    n, gap = fixed + broke, abs(fixed - broke)
    hits = 0
    for _ in range(times):
        heads = sum(rng.random() < 0.5 for _ in range(n))
        tails = n - heads
        if ____:                    # this run is at least as uneven, in either direction
            hits += 1
    return hits / times

print("14 against 6:", as_lopsided(14, 6))
print(" 1 against 0:", as_lopsided(1, 0))
print("28 against 12:", as_lopsided(28, 12))
</script>
<script type="text/x-python" data-part="solution">
import random

def as_lopsided(fixed, broke, times=10000, seed=0):
    """Share of runs in which fair coin flips split at least as unevenly as fixed against broke."""
    rng = random.Random(seed)
    n, gap = fixed + broke, abs(fixed - broke)
    hits = 0
    for _ in range(times):
        heads = sum(rng.random() < 0.5 for _ in range(n))
        tails = n - heads
        if abs(heads - tails) >= gap:      # this run is at least as uneven, in either direction
            hits += 1
    return hits / times

print("14 against 6:", as_lopsided(14, 6))
print(" 1 against 0:", as_lopsided(1, 0))
print("28 against 12:", as_lopsided(28, 12))
</script>
<script type="text/x-python" data-part="check">
try:
    _s = as_lopsided(14, 6)
    _one = as_lopsided(1, 0)
except Exception as error:
    raise AssertionError(f"as_lopsided raised {type(error).__name__}: {error}. The gap is a comparison: abs(heads - tails) >= gap") from None
assert _one == 1.0, f"With one flip, every run is as uneven as 1 against 0, so the share is 1.0. Yours: {_one}. Use >= and count both directions: abs(heads - tails) >= gap"
assert _s < 0.2, f"14 against 6 came out as {_s}. That is too many. Are you counting runs that are LESS uneven? The condition is abs(heads - tails) >= gap"
assert _s > 0.08, f"14 against 6 came out as {_s}. That is too few. If you wrote heads - tails >= gap, you count only runs with more heads. A split of 6 heads to 14 tails is just as uneven: use abs(...)."
assert abs(_s - 0.1144) < 1e-9, f"With seed 0 and 10,000 runs the share is 0.1144. Yours: {_s}"
</script>
<div data-hint>A run is as uneven when the distance between heads and tails is at least the distance between fixed and broke: <code>abs(heads - tails) &gt;= gap</code>.</div>
</py-cell>

About 11 runs in 100. Coin flips alone give a split like 14 to 6 that often, so this recording does not settle whether B is better. The last line shows what stronger evidence looks like: the same proportion on twice as many changed messages comes up in about 2 runs in 100.

And 1 against 0, the result on our 20, happens in every run. It is no evidence at all.

Even the 11 in 100 flatters us. Coin flips assume that each changed message is separate evidence. Ours are not: every template appears five times with small changes, so its five messages tend to succeed or fail together. Count templates instead of messages. Of the 20 templates, 8 gained right answers, 3 lost some and 9 came out even. Run `as_lopsided(8, 3)`: about 23 runs in 100 are that uneven. When your examples come in families, such as many tickets from one customer, count families.

This is a sign test, done by simulation. [Is B really better than A?](#/l/11-evals/comparing-two-versions) builds it properly, and [Sample size and confidence intervals](#/l/11-evals/sample-size-and-confidence) answers how many examples a given difference needs. Miller's paper in Resources has the formulas.

One more measurement from the same recording. The lesson that made it chose its wording on ten other messages. On those ten, prompt A gets 4 right and prompt B gets 3: the opposite order. Ten messages, so it proves nothing, and that is the point of quoting it.

### The check is code. Test it

A check has bugs like any function, and a bug in it moves every number you report. Ours has one.

<py-cell id="d3-strict" title="A reply our check should not pass" uses="json_runs,first_eval">
<script type="text/x-python" data-part="starter">
gold = {"category": "bug", "order_id": None, "urgent": True}
odd = '{"category": "bug", "order_id": null, "urgent": 1}'      # made up by us: 1 where true belongs
print("passes:", passes(odd, gold))

def passes_strict(reply, gold):
    try:
        data = json.loads(reply)
    except ValueError:
        return False
    return data == gold and all(type(data[k]) is type(gold[k]) for k in gold)

print("strict:", passes_strict(odd, gold))
agree = sum(passes(ask(p, e), e["gold"]) == passes_strict(ask(p, e), e["gold"]) for p in "AB" for e in INBOX)
print("the two checks agree on", agree, "of the 200 recorded replies")
</script>
</py-cell>

In Python `1 == True`, so a reply with `"urgent": 1` equals the written answer. The model never wrote that in 200 replies, so every number in this lesson stands. Another model might.

How to test a check:

- **Feed it replies you made up**, one for each way of being wrong: not JSON, a missing key, an extra key, a wrong type, the right answer with other spacing. Step 1's own check did this to your function.
- **Read what it passes and what it fails.** Take ten of each and decide yourself. A check that disagrees with you is wrong, or your written answer is.
- **Prefer a check that is too strict.** A strict check that fails a right answer shows up when you read failures. A loose check that passes a wrong one hides in the pass rate.

Too strict has a cost as well. Anthropic's guide on agent evals lists it as the weakness of checks written as code: "Brittle to valid variations that don't match expected patterns exactly." If a reply of `"order_id": "h5623"` is fine for your product, the check should lower-case before it compares.

### One number or several

Our check asks for everything at once: three fields right. That is the right first check, because it is the question the product asks. But it gave billing 0 of 25 even where the order number and the urgency were right.

When you start fixing, split it:

| Check | Prompt A, of 100 | Prompt B, of 100 |
|---|---|---|
| All three fields right | 24 | 32 |
| Category wrong | 52 | 51 |
| Order number wrong | 21 | 0 |
| Urgency wrong | 21 | 38 |

Each row is one failure you can name, and a fix moves one row. Keep each of them pass or fail. A score from 1 to 5 looks finer and is harder to act on. [Code checks before model checks](#/l/11-evals/code-checks-first) builds a set of such checks.

### Wiring it into a pipeline

`release` returns a decision. A pipeline needs an exit code. The lesson's full script has the step as a command, `python first-eval.py --gate B A`, and its core is three lines:

```python
result = release(candidate, current)
print(report_text(result))            # pass rates, fixed, broke: this goes into the pull request
sys.exit(0 if result["ship"] else 1)  # a non-zero exit code stops the pipeline
```

Three decisions you make when you wire it.

- **When it runs.** On every change to the prompt, the model name, a setting or the code that builds the request. Not on every commit: it costs money and minutes. A path filter on the prompt files is the usual way.
- **What it compares with.** The prompt that is live, run again today on today's set. Comparing with a number stored last month compares two different sets, or two different days of a model.
- **What blocks.** Ours blocks when more examples break than are fixed. [Prompts are code: versioning](#/l/8-building/prompt-versioning) blocks any example that passed and now fails, and discusses how strict to be. Whatever the rule, the report goes to a person.

[Regression gates in CI](#/l/11-evals/regression-gates-in-ci) builds the real job.

### When a model is not greedy

Our replies repeat because the recording always took the most likely token. A hosted model may give two different replies to one request. Then a single run per example mixes two things: how good the prompt is, and the luck of that run.

The first defence is cheap: run each example three or five times and record every result. An example that passes sometimes is its own category, and often the most useful one to read. [Repeated runs](#/l/11-evals/repeated-runs) builds the measures.

### Common bugs, and how to find them

| Symptom | Likely cause | How to find it |
|---|---|---|
| The pass rate is 100% from the first day | The check is too loose, or the set is too easy | Feed the check a wrong reply. Add the inputs that failed in production |
| The pass rate is 0% | The check is too strict, or the eval sends a different request than the product | Print three replies beside their written answers |
| The pass rate moved and nobody changed the prompt | The model, a setting, the set or the check changed | Store the set id and the model name with every result |
| A change "improved" the score and users complain | One failure went down and another went up | Count failures per field and per kind, before and after |
| Two people report different scores for one prompt | They ran different sets, or a sampled model | Compare the set ids. Run each example several times |
| The eval passes and production fails | Production inputs are not in the set | Sample logs and add them, with written answers |
| The score rises with each prompt edit, and production does not | The prompt was tuned on the eval set | Keep a set you do not tune on |

### In production

- **Cost and time.** An eval is examples times calls. Keep the set a pull request runs small enough to finish in minutes, and run a larger one nightly.
- **Cache the model calls**, keyed on the whole request, so that an unchanged prompt costs nothing to compare against. [Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model) builds that key. Do not cache a sampled model if you want to see its variation.
- **Rerun on a schedule.** The vendor can change what serves your model id. A weekly run of an unchanged prompt on an unchanged set is how you notice.
- **Grow the set.** Every production failure becomes an example. [The feedback loop](#/l/12-production/the-feedback-loop) builds that pipeline.
- **Version the eval.** A result names its prompt, model, set id and check version. Without those, two numbers cannot be compared.

### Harder exercises

1. Write `must_pass(result, ids)` and add it to `release`: the step blocks when any id in a short list fails, whatever the totals say. Choose three ids from `FIRST20` that you would never want to break.
2. Change Experiment 2 to draw 50 messages. How often is B ahead now? Then explain why you cannot draw "100 different messages" from this recording and learn anything.
3. Write a check for the urgency field alone, and a release rule that blocks when its failures rise by more than two. Does it let A to B through on the 20? On the 100?
4. Take 20 outputs of any model feature you own. Read them and write down each failure in one line before you write a single check.

### Interview questions

**"You inherit an LLM feature with no evals. What do you do in the first week?"**
Read 50 to 100 real outputs and note each failure in a line. Group the notes and count them. Write a code check for the most common failure that code can decide. Collect 20 or more real inputs with written answers, including the failing kinds. Run it, report the pass rate with the failures, and put the run in the release step.

**"The new prompt scores 82% and the old one 78%. Ship?"**
Not on that alone. Ask how many examples: on 50, four points are two examples. Ask for the comparison on the same examples: how many fixed, how many broke. Ask which failures moved, by kind and by field. Ask whether the set was used to tune the prompt.

**"Why not use a model to grade everything?"**
A code check is free, fast and gives the same answer every time, and for anything with a right answer it is exact. A judging model costs money, can be wrong, and has to be checked against people before its numbers mean anything. Use code where code can decide.

**"Your eval says 95% and users are unhappy. What is wrong?"**
The set does not look like production, or the check passes answers users dislike, or the eval sends a different request than the product. Read production failures, add them to the set, and check the check against your own judgment on a sample.

**"How is an eval different from a test suite?"**
A test replaces the model and proves what your code does with one reply. An eval calls the model on many inputs and measures a rate. A test must pass. An eval's number is a measurement: it moves with the set, the check and the run, and a person decides what to do with it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why read real replies before you write a check? Give the lesson's own example.

<div slot="answer">

Because the check has to catch the failures that really happen, and you do not know them until you look. The check "is it a JSON object with the three keys" passed 20 of 20 replies of prompt A, while only 4 of the 20 were right. Reading three replies showed three different mistakes, all in well-formed JSON.

</div>
</recall-q>
<recall-q id="r2">

Prompt A scores 4 of 20 and prompt B scores 5 of 20. What should the report say instead of "B is 5 points better", and what can 20 examples not tell you?

<div slot="answer">

On the same 20 messages the change fixed 1 and broke 0, and 19 were unchanged. One message is 5 points. Twenty examples can show a large effect, such as a queue where almost nothing is right, and which failures to read. They cannot show whether a change of a few points is real: in 10,000 draws of 20 from the hundred, B scored higher than A in about 74 of every 100.

</div>
</recall-q>
<recall-q id="r3">

Name two things a single pass rate hid in this lesson, and how each was found.

<div slot="answer">

A whole kind of input failing: billing got 0 right, found by grouping the results by kind. And a trade between failures: from A to B missing order numbers went from 21 to 0 while calm messages marked urgent went from 21 to 38, found by counting wrong values per field. A third: an easy set, where every message was urgent, could not show the urgency failure at all.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,husain-your-ai-product-needs-evals,husain-field-guide,shankar-husain-evals-book,anthropic-develop-tests,anthropic-demystifying-agent-evals,openai-evaluation-best-practices,github-copilot-model-evals,miller-error-bars,anthropic-claude-code-quality-postmortem"></res-list>
