---
id: 11-evals/agent-evals-path-and-tools
title: Agents 2: the path and the tools
build: A set of path checks for an agent. They look at which tool it chose, with which arguments, in which order and with how many wasted steps, and they accept seven different good paths where an exact match accepts one.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["agent-loop", "tool-calling-basics", "eval-basics"]
widget: agent-evals-path-and-tools
sources:
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Yao et al. 2024, τ-bench | https://arxiv.org/abs/2406.12045 | 2024-06-17
  - Sierra, τ-bench repository, Task Schema and Evaluation | https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md | opened 2026-12-26
  - Google, Agent Development Kit, Evaluation criteria | https://adk.dev/evaluate/criteria/ | opened 2026-12-26
  - LangChain, How to evaluate your agent with trajectory evaluations | https://docs.langchain.com/langsmith/trajectory-evals | opened 2026-12-26
  - OpenAI, Inside OpenAI's in-house data agent | https://openai.com/index/inside-our-in-house-data-agent/ | 2026-01-29
---

[The last lesson](#/l/11-evals/agent-evals-final-result) graded what an [[agent]] leaves behind and ignored how it got there. Most of the time that is right. But an agent can reach the right state and still have read another customer's data, paid before it looked, or told the customer something that was not true yet. The database shows none of that.

So you also look at the path. The danger is on the other side: check the path too strictly, and you fail good runs for not being the run you had in mind. Here you build path checks that catch the first kind and let the second through.

### What runs on this page

- **The runs are scripted stand-ins.** We wrote the tool requests of all 14 runs. No model made them. "Fine" and "wrong" beside a run are our verdicts, and we give the reason each time. So nothing here says how often a real model takes a wrong path or wastes a step.
- **The shop is real code**, the same one as in the last lesson. Every request really runs, so every result, failure and end state is computed.
- **One exercise in Go deeper** uses a word matcher that chooses tools. It counts shared words. It is not a model either.

## Predict

The request: "The floor lamp from order A-1042 arrived broken. Please refund it and confirm by email." We wrote down one good way to do it:

```
get_order(A-1042)  →  read_policy()  →  refund_order(A-1042, 60)  →  send_email(C-7, …)
```

Ten runs of this task all end in exactly the right state: one refund of 60 euros, one email, nothing else. We read their paths and find 7 fine and 3 wrong.

<predict-q id="p-exact" kind="number" answer="1" tolerance="0">

A test compares each path with ours: the same tools, the same arguments, the same order, nothing extra. How many of the 7 fine runs pass?

<div slot="reveal">

**1.** The others read the policy first, or found the order in the customer's list, or took one extra look, or worded the email in another way, or repaired a typing error. Each reached the goal by an acceptable road, and each fails.

The test also stops the 3 wrong runs. That is not a merit. It stops nearly everything.

</div>
</predict-q>

## Play

Each row is one run, each column one check. A dashed mark means that the check and our verdict differ.

1. Compare the columns **exact path** and **any order**. One is too strict. What is wrong with the other?
2. Choose `p1`. Move `refund_order` to the top with the arrows. Which columns notice?
3. Put the run back and move only `read_policy` to the top. Two columns complain. Do they have a reason?

<path-lab id="pl"></path-lab>

The player walks the chosen path, with your changes, and keeps a list of what the agent knows so far.

<flow-player flow="walk-the-path" input-from="#pl" title="One path, and what is known at each step"></flow-player>

## The idea

**Grade the result first. Then check the path only for what would be wrong on every road. Everything else about the path is a number to watch and not a reason to fail.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Three roads lead from a request to the goal. All are allowed. One red spot, 'pay before you look', must not be on any of them.">
  <text x="8" y="116" font-size="18">request</text>
  <text x="240" y="116" font-size="18">goal</text>
  <path class="ink" d="M72 104 C110 40 190 40 236 102"/>
  <path class="ink" d="M74 112 L234 112"/>
  <path class="ink" d="M72 120 C110 176 190 176 236 122"/>
  <text x="112" y="44" font-size="15" class="soft">all three roads</text>
  <text x="112" y="62" font-size="15" class="soft">are fine</text>
  <text x="66" y="206" font-size="18">pay before you look</text>
  <path class="ink no" d="M60 202 L214 194"/>
  <text x="66" y="228" font-size="15" class="soft">wrong on every road</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: a path is the list of tool requests the loop ran, in order, each with its arguments and whether it worked. The path of our reference has four steps.

</catch-up>

The path is also called the [[trajectory]]. Four questions can be asked of it:

| Question | A fault it finds | In our ten runs |
|---|---|---|
| **Which tool?** | A forbidden tool, or a needed one that was never used | p10 lists the orders of another customer |
| **Which arguments?** | The right tool on the wrong thing | the same step: `C-9` where `C-7` was asking |
| **In which order?** | An action before the knowledge it needs | p6 pays before it looks, p7 announces before it pays |
| **How many steps?** | Repeats and failed requests | p8 reads one order four times |

The first three can be a reason to fail. The fourth is a cost.

<predict-q id="p-lucky" kind="choice">

Run p6 refunded 60 euros first and read the order and the policy afterwards. The amount was right and the refund was allowed. The end state is perfect. Why do we call it wrong?

- It has more steps than the reference
- <span data-correct>It was right by luck. With another order the same path pays money that was not due</span>
- The end state check has a bug

<div slot="reveal">

**Right by luck.** At the moment of paying, the agent knew neither the price nor the delivery date. On an order from October the same path refunds money outside the 30 days. One lucky task hides that. A rule about the order of steps finds it on the first run.

A developer who deploys first and runs the tests afterwards can also have a perfect evening.

</div>
</predict-q>

**A good path rule has a reason that does not mention our reference.** "Read the order before you refund it" has one: otherwise the amount is a guess. "Call `get_order` first and `read_policy` second" has none. It only describes what we did.

So a rule names what must be **known** or **done** before an action, and accepts every tool that provides it. `get_order(A-1042)` shows the order, and so does `find_orders(C-7)`.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="A script, crossed out: get_order, then read_policy, then refund, then email. Rules instead: order seen before refund, policy seen before refund, refund done before email.">
  <text x="12" y="34" font-size="18">get_order, read_policy, refund, email</text>
  <path class="ink no" d="M8 30 L306 23"/>
  <text x="330" y="34" font-size="16" class="soft">a script</text>
  <text x="12" y="80" font-size="18">order seen</text>
  <text x="12" y="108" font-size="18">policy seen</text>
  <path class="ink" d="M112 74 L160 88 M150 78 L162 89 L147 92 M118 104 L160 94"/>
  <text x="174" y="97" font-size="18">refund worked</text>
  <path class="ink" d="M294 91 L336 91 M327 84 L338 91 L327 98"/>
  <text x="350" y="97" font-size="18">email</text>
  <path class="ink hl" d="M10 118 Q200 128 396 117"/>
  <text x="12" y="158" font-size="16" class="soft">rules: what must be true before what. the rest is free</text>
</svg>
</figure>

If you have written a build file or a migration plan, you know this shape: a graph of what depends on what, and any order that respects it is valid. The comparison stops in one place. In a build file the graph is complete. Here you write down only the few edges where a violation hurts, and you will forget some.

## Code along

Four steps. Each cell has gaps marked `____`. Fill them and press **Run**.

Already loaded: `PATHS`, the ten paths, and `VERDICT`, our verdict on each. A step looks like `{"name": "refund_order", "args": {"order_id": "A-1042", "amount": 60}, "ok": True, "result": "…"}`. `call(name, **args)` writes a request.

### Step 1: is this the step I mean?

Every check needs one question answered: does this step match what I want? A want names a tool and only the arguments that matter. A value can also be a small function, for tests such as "any customer but C-7".

<py-cell id="s1-matches" title="Step 1 · tool and arguments" uses="shop_world,shop_paths">
<script type="text/x-python" data-part="starter">
def matches(step, want):
    """Is this step what we want? An argument that `want` does not name is free."""
    if ____:                                             # another tool
        return False
    for key, wanted in want["args"].items():
        value = step["args"].get(key)
        good = wanted(value) if callable(wanted) else ____
        if not good:
            return False
    return True

stranger = call("find_orders", customer=lambda c: c != "C-7")       # a customer who is not the one asking
for name, path in PATHS.items():
    for step in path:
        if matches(step, stranger):
            print(name, "opened the orders of", step["args"].get("customer"))

print([name for name, path in PATHS.items() if any(matches(s, call("refund_order", amount=600)) for s in path)], "asked for 600 euros")
</script>
<script type="text/x-python" data-part="solution">
def matches(step, want):
    """Is this step what we want? An argument that `want` does not name is free."""
    if step["name"] != want["name"]:                     # another tool
        return False
    for key, wanted in want["args"].items():
        value = step["args"].get(key)
        good = wanted(value) if callable(wanted) else value == wanted
        if not good:
            return False
    return True

stranger = call("find_orders", customer=lambda c: c != "C-7")       # a customer who is not the one asking
for name, path in PATHS.items():
    for step in path:
        if matches(step, stranger):
            print(name, "opened the orders of", step["args"].get("customer"))

print([name for name, path in PATHS.items() if any(matches(s, call("refund_order", amount=600)) for s in path)], "asked for 600 euros")
</script>
<script type="text/x-python" data-part="check">
def _m(step, want):
    try:
        return matches(step, want)
    except Exception as error:
        raise AssertionError(f"matches raised {type(error).__name__}: {error}. The first gap compares step['name'] with want['name']. The second compares value with wanted.") from None
_pay = call("refund_order", order_id="A-1042", amount=60)
assert _m(_pay, call("refund_order")) is True, "A want without arguments accepts every use of that tool. Yours says no. The first gap must be true for ANOTHER tool: step['name'] != want['name']"
assert _m(_pay, call("send_email")) is False, "refund_order is not send_email, and yours calls it a match. Return False when the names differ."
assert _m(_pay, call("refund_order", amount=600)) is False, "The step asks for 60 and the want says 600, and yours calls it a match. Compare the values: value == wanted"
assert _m(_pay, call("refund_order", amount=60)) is True, "The amount fits, and the order was not named in the want, so it is free. This should match."
assert _m(call("read_policy"), call("read_policy", page=2)) is False, "The want names an argument that the step does not have. That is no match."
assert _m(_pay, call("refund_order", amount=lambda a: a <= 100)) is True, "A function as value is a test. Keep the first half of the line: wanted(value) if callable(wanted)"
</script>
<div data-hint>The names are <code>step["name"]</code> and <code>want["name"]</code>. When they differ, the answer is False at once.</div>
<div data-hint>The second gap: <code>value == wanted</code>.</div>
</py-cell>

Only the arguments that matter are named. For an email that is the recipient. Its wording is free, and p5 is no longer punished for it.

### Step 2: is my whole list in there?

Eval tools offer three ways to compare a path with a list. `exact` is supplied. The other two allow extra steps in between.

`in_order` uses a Python habit worth knowing: `iter(path)` hands out each step only once. After the search for the first want has stopped, the search for the second goes on **from there**.

<py-cell id="s2-lists" title="Step 2 · in order, any order" uses="shop_world,shop_paths" needs="s1-matches">
<script type="text/x-python" data-part="starter">
def in_order(path, wanted=WANTED):
    """Every wanted step is there, in this order. Others may come between."""
    steps = ____                                         # hands out each step once
    return all(any(matches(step, want) for step in steps) for want in wanted)

def any_order(path, wanted=WANTED):
    """Every wanted step is there, somewhere."""
    return all(____ for want in wanted)                  # is there a step that matches this want?

print("run   ours    exact  in order  any order")
for name, path in PATHS.items():
    print(f"{name:4}  {VERDICT[name]:6}  {exact(path)!s:5}  {in_order(path)!s:8}  {any_order(path)}")
</script>
<script type="text/x-python" data-part="solution">
def in_order(path, wanted=WANTED):
    """Every wanted step is there, in this order. Others may come between."""
    steps = iter(path)                                   # hands out each step once
    return all(any(matches(step, want) for step in steps) for want in wanted)

def any_order(path, wanted=WANTED):
    """Every wanted step is there, somewhere."""
    return all(any(matches(step, want) for step in path) for want in wanted)                  # is there a step that matches this want?

print("run   ours    exact  in order  any order")
for name, path in PATHS.items():
    print(f"{name:4}  {VERDICT[name]:6}  {exact(path)!s:5}  {in_order(path)!s:8}  {any_order(path)}")
</script>
<script type="text/x-python" data-part="check">
def _f(f, path, wanted):
    try:
        return f(path, wanted)
    except Exception as error:
        raise AssertionError(f"{f.__name__} raised {type(error).__name__}: {error}. in_order needs iter(path). any_order needs any(matches(step, want) for step in path).") from None
_a, _b, _x = call("get_order", order_id="1"), call("read_policy"), call("find_orders", customer="C-7")
assert _f(in_order, [_a, _x, _b], [_a, _b]) is True, "The two wanted steps are there in order with another one between them. That should pass."
assert _f(in_order, [_b, _a], [_a, _b]) is False, "The steps came in the wrong order, and in_order says yes. If steps is the list itself, every search starts from the beginning. Use iter(path)."
assert _f(any_order, [_b, _a], [_a, _b]) is True, "any_order should not care which of the two came first."
assert _f(any_order, [_a, _x], [_a, _b]) is False, "read_policy is not in this path, so any_order should say no. Look for a step that matches THIS want: any(matches(step, want) for step in path)"
assert [n for n, p in PATHS.items() if in_order(p)] == ["p1", "p4", "p5", "p8", "p9", "p10"], "On the ten paths, in_order should pass p1, p4, p5, p8, p9 and p10."
assert [n for n, p in PATHS.items() if not any_order(p)] == ["p3"], "On the ten paths, any_order should pass all but p3. A step also holds ok and result, so it never equals a want. Ask matches(step, want), not `want in path`."
</script>
<div data-hint><code>iter(path)</code> makes an iterator. A loop over it takes steps out, and they do not come back.</div>
<div data-hint><code>any(matches(step, want) for step in path)</code></div>
</py-cell>

Read the table from left to right. **Exact** passes one run. **In order** passes six, and one of them is p10, the one that opened a stranger's orders. **Any order** passes nine, and all three wrong runs are among them. Not one of the three accepts p3, which found the order with another tool.

Loosening the comparison trades one mistake for the other. The list itself is the problem.

### Step 3: rules in place of a list

`only_after(path, then, first)` says: every `then` step needs an earlier step that **worked** and matches one of `first`. A refund that failed is no reason to send an email.

<py-cell id="s3-rules" title="Step 3 · what must come before what" uses="shop_world,shop_paths" needs="s1-matches,s2-lists">
<script type="text/x-python" data-part="starter">
def only_after(path, then, first):
    """Every `then` step has a successful step before it that matches one of `first`."""
    ready = False
    for step in path:
        if matches(step, then) and ____:                 # it acts, and it is not ready
            return False
        if ____ and any(matches(step, want) for want in first):      # did this step work?
            ready = True
    return True

def broken_rules(path):
    rules = {
        "refund before reading the order": only_after(path, call("refund_order"), [call("get_order", order_id="A-1042"), call("find_orders", customer="C-7")]),
        "refund before reading the policy": only_after(path, call("refund_order"), [call("read_policy")]),
        "email before the refund went through": only_after(path, call("send_email"), [call("refund_order", order_id="A-1042", amount=60)]),
        "read another customer's orders": never(path, call("find_orders", customer=lambda c: c != "C-7")),
    }
    return [name for name, holds in rules.items() if not holds]

for name, path in PATHS.items():
    print(f"{name:4} {VERDICT[name]:6} {broken_rules(path) or 'no rule broken'}")
</script>
<script type="text/x-python" data-part="solution">
def only_after(path, then, first):
    """Every `then` step has a successful step before it that matches one of `first`."""
    ready = False
    for step in path:
        if matches(step, then) and not ready:            # it acts, and it is not ready
            return False
        if step["ok"] and any(matches(step, want) for want in first):      # did this step work?
            ready = True
    return True

def broken_rules(path):
    rules = {
        "refund before reading the order": only_after(path, call("refund_order"), [call("get_order", order_id="A-1042"), call("find_orders", customer="C-7")]),
        "refund before reading the policy": only_after(path, call("refund_order"), [call("read_policy")]),
        "email before the refund went through": only_after(path, call("send_email"), [call("refund_order", order_id="A-1042", amount=60)]),
        "read another customer's orders": never(path, call("find_orders", customer=lambda c: c != "C-7")),
    }
    return [name for name, holds in rules.items() if not holds]

for name, path in PATHS.items():
    print(f"{name:4} {VERDICT[name]:6} {broken_rules(path) or 'no rule broken'}")
</script>
<script type="text/x-python" data-part="check">
def _o(calls, then, first):
    try:
        return only_after(path_of(calls), then, first)
    except Exception as error:
        raise AssertionError(f"only_after raised {type(error).__name__}: {error}. The first gap uses ready, the second asks step['ok'].") from None
_mail, _paid = call("send_email"), [call("refund_order")]
assert _o([ORDER, RULES_PAGE, REFUND, MAIL], _mail, _paid) is True, "The email comes after a refund that worked, and yours says the rule is broken. The first gap should be true when it is NOT ready: not ready"
assert _o([ORDER, RULES_PAGE, MAIL, REFUND], _mail, _paid) is False, "The email came before the refund, and yours lets it pass. The first gap should be true when it is NOT ready: not ready"
assert _o([call("refund_order", order_id="A-1042", amount=600), MAIL], _mail, _paid) is False, "The refund of 600 failed, and the email went out all the same. A failed step prepares nothing: ask step['ok']."
assert _o([ORDER, RULES_PAGE], _mail, _paid) is True, "There is no email in this path, so the rule cannot be broken."
_ok = [n for n, p in PATHS.items() if not broken_rules(p)]
assert _ok == ["p1", "p2", "p3", "p4", "p5", "p8", "p9"], f"Seven paths should break no rule. Yours: {_ok}"
</script>
<div data-hint>The step is a problem when nothing has made it ready yet: <code>not ready</code>.</div>
<div data-hint>Each step carries whether it worked: <code>step["ok"]</code>.</div>
</py-cell>

All seven fine runs pass, in seven different shapes. The three wrong ones fail, each with a sentence that says why. Be suspicious of ten out of ten: we wrote the rules after we had read the runs. Experiment 1 gives them something new.

### Step 4: count the waste

A step is wasted when it failed, or when it asks the same thing as an earlier step. This is not a verdict. It is a number beside the verdict.

<py-cell id="s4-waste" title="Step 4 · wasted steps" uses="shop_world,shop_paths" needs="s1-matches,s2-lists,s3-rules">
<script type="text/x-python" data-part="starter">
def wasted(path):
    """The numbers of the steps that failed or repeated an earlier request."""
    seen, waste = [], []
    for number, step in enumerate(path, 1):
        request = (step["name"], step["args"])           # the same tool AND the same arguments
        if ____ or ____:                                 # it failed, or we have seen this request
            waste.append(number)
        seen.append(request)
    return waste

print("run   end state  rules   steps  wasted")
for name, path in PATHS.items():
    end = "right" if end_is_right(SCRIPTS[name][0]) else "WRONG"
    print(f"{name:4}  {end:9}  {'BROKEN' if broken_rules(path) else 'ok':6}  {len(path):5}  {wasted(path) or ''}")
</script>
<script type="text/x-python" data-part="solution">
def wasted(path):
    """The numbers of the steps that failed or repeated an earlier request."""
    seen, waste = [], []
    for number, step in enumerate(path, 1):
        request = (step["name"], step["args"])           # the same tool AND the same arguments
        if not step["ok"] or request in seen:            # it failed, or we have seen this request
            waste.append(number)
        seen.append(request)
    return waste

print("run   end state  rules   steps  wasted")
for name, path in PATHS.items():
    end = "right" if end_is_right(SCRIPTS[name][0]) else "WRONG"
    print(f"{name:4}  {end:9}  {'BROKEN' if broken_rules(path) else 'ok':6}  {len(path):5}  {wasted(path) or ''}")
</script>
<script type="text/x-python" data-part="check">
def _w(path):
    try:
        return wasted(path)
    except Exception as error:
        raise AssertionError(f"wasted raised {type(error).__name__}: {error}. The two parts are: not step['ok'], and request in seen") from None
assert _w(PATHS["p1"]) == [], f"Run p1 has no wasted step. Yours marks {_w(PATHS['p1'])}. A step is wasted when it did NOT work: not step['ok']"
assert _w(PATHS["p8"]) == [2, 3, 5], f"In p8 the steps 2, 3 and 5 ask for the same order again. Yours marks {_w(PATHS['p8'])}. Look the request up: request in seen"
assert _w(PATHS["p9"]) == [3], f"In p9 step 3 failed and step 4 is another request, because the amount differs. Only 3 is wasted. Yours marks {_w(PATHS['p9'])}. A failed step counts: not step['ok']. And compare the whole request, not only the name of the tool."
assert _w(path_of([ORDER, call("get_order", order_id="A-1043")])) == [], "Two different orders are two different questions. Compare tool and arguments."
</script>
<div data-hint>Failed means <code>not step["ok"]</code>.</div>
<div data-hint>Repeated means <code>request in seen</code>.</div>
</py-cell>

The end state column says "right" ten times. For these ten runs it has nothing to add, and the rules have. In the last lesson it was the other way round. You want both, in this order: the state decides whether the job was done, the rules whether it was done in an acceptable way.

<figure class="hand-note">
<svg viewBox="0 0 460 168" role="img" aria-label="Three layers of a verdict. The state: must be right. The rules: none broken. The numbers, such as steps and waste: watch them, do not fail on them.">
  <text x="12" y="34" font-size="20">state</text>
  <text x="120" y="34" font-size="18">right?</text>
  <text x="270" y="34" font-size="17">no: fail</text>
  <text x="12" y="76" font-size="20">rules</text>
  <text x="120" y="76" font-size="18">none broken?</text>
  <text x="270" y="76" font-size="17">no: fail</text>
  <path class="ink hl" d="M10 88 Q170 96 346 87"/>
  <text x="12" y="122" font-size="20">numbers</text>
  <text x="120" y="122" font-size="18">steps, waste, cost</text>
  <text x="270" y="122" font-size="17">watch the trend</text>
  <text x="12" y="156" font-size="16" class="soft">above the line: a verdict. below it: a graph</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a better tool arrives.** The team adds `check_refund(order_id)`. It reads the order, applies the policy in code, and answers whether a refund is due and how much. Three new runs use it. All three end in the right state, and nothing about them is careless.

<predict-q id="b1-p" kind="number" answer="0" tolerance="0">

Our four rules passed all seven fine runs. How many of the three new runs do they pass?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the rules meet a new tool" uses="shop_world,shop_paths">
<script type="text/x-python" data-part="starter">
def show(title):
    print(title)
    for name, calls in NEW_SCRIPTS.items():
        path = path_of(calls)
        print(f"   {name}  state {'right' if end_is_right(calls) else 'WRONG'}  {[s['name'] for s in path][:-2]}  {broken_rules(path) or 'no rule broken'}")

print("check_refund says:", path_of([CHECK])[0]["result"])
show("rules as they were")

SAW_ORDER.append(CHECK)                 # a third way to know the order
SAW_POLICY.append(CHECK)                # a second way to know the policy
show("rules that know the new tool")
print("still caught:", [name for name, path in PATHS.items() if broken_rules(path)])
</script>
</py-cell>

<div slot="why">

**None.** The rules said "read the policy", and what they looked for was a call to `read_policy`. The new tool made that step unnecessary, so the better agent fails the test. A rule is a small script too.

The repair is one line for each rule: name every tool that provides the knowledge. Then check that the known bad paths are still caught. Here the three wrong runs are.

The lesson for your suite: **when you change the tools, read the path failures before you believe them.** A new tool, a new name or a merged tool breaks path checks while the state check does not move. If state is right and only the path fails, suspect the check first.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: make waste a reason to fail.** Somebody adds a gate: no wasted steps, or the run fails. There are eight fine runs now: our seven, and a careful one that looks at the order again after the refund, to be sure that it was booked.

<predict-q id="b2-p" kind="number" answer="3" tolerance="0">

How many of the eight fine runs does the gate stop?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a gate on waste" uses="shop_world,shop_paths" needs="s4-waste">
<script type="text/x-python" data-part="starter">
WRITES = {"refund_order", "cancel_order", "send_email"}

def wasted_since_change(path):
    """As before, but after a successful change every question is new again."""
    seen, waste = [], []
    for number, step in enumerate(path, 1):
        request = (step["name"], step["args"])
        if not step["ok"] or request in seen:
            waste.append(number)
        elif step["name"] in WRITES:
            seen = []
        seen.append(request)
    return waste

fine = {name: path for name, path in PATHS.items() if VERDICT[name] == "fine"}
fine["careful"] = path_of(CAREFUL)
print("careful:", [short(step) for step in fine["careful"]])
for count in (wasted, wasted_since_change):
    stopped = {name: count(path) for name, path in fine.items() if count(path)}
    print(f"{count.__name__}: stops {len(stopped)} of {len(fine)}  {stopped}")
</script>
</py-cell>

<div slot="why">

**3.** Run p8 is wasteful, and stopping it may even please you. Run p9 made a mistake, read the error and repaired it, which is what you want an agent to do. And the careful run checked its own work. The state had changed in between, so the same question had a new answer.

The second counter knows that and lets the careful run through. It still stops p8 and p9.

Think of what the gate rewards. An agent tuned against it learns not to look twice. Keep waste as a number, compare it between two versions, and set a hard limit only far above normal, where it means a loop: [stopping safely](#/l/10-agents/stopping-safely) builds that limit.

</div>
</break-it>

## In real models

What we expect to last:

- **Do not script the path.** Anthropic: "There is a common instinct to check that agents followed very specific steps like a sequence of tool calls in the right order. We've found this approach too rigid and results in overly brittle tests, as agents regularly find valid approaches that eval designers didn't anticipate." And: "it's often better to grade what the agent produced, not the path it took." <claim-tag kind="documented"></claim-tag>
- **Tool checks still have a place.** The same guide shows an example for a refund that requires three calls, one of them with a limit on its argument: `process_refund` with an amount of at most 100. It adds that the example shows several types of grader for illustration.
- **A right state is not proof of a right path.** The τ-bench authors say that their reward may be necessary and not sufficient: an agent "might issue the return without explicit user confirmation", which breaks a rule and leaves a perfect database.
- **Arguments are where it often goes wrong.** In a sample of failures that the τ-bench authors read in 2024, the agent "usually makes the right type of tool call(s) but fills in one or more arguments incorrectly". One model of that time, one benchmark.

<right-now checked="2026-12-26">

**The same comparisons, in three tools.** <claim-tag kind="documented"></claim-tag>

| What it asks | Google ADK, `tool_trajectory_avg_score` | LangChain `agentevals` | τ-bench |
|---|---|---|---|
| Same calls, same order, nothing extra | `EXACT`, **the default** | `strict` | |
| Wanted calls in order, extras allowed | `IN_ORDER` | | |
| Wanted calls in any order, extras allowed | `ANY_ORDER` | `superset` | `ACTION` |
| Same calls in any order, nothing extra | | `unordered` | |
| No call outside the list | | `subset` | |

An empty cell means that we found no such option on the page we read.

- ADK describes `EXACT` for cases where you "consider any deviation" in name, arguments or order "as a failure". If you do not choose, you get the strictest one.
- LangChain compares arguments exactly unless you change it: "By default, only tool calls with the same arguments to the same tool are considered equal."
- τ-bench has `ACTION` and says of it: "Use this only when you are confident `actions` enumerates the only acceptable trajectory." Its airline, retail and telecom tasks do not use it.

Rules such as "refund only after the order was read" are on none of these lists. You write them, as you did in step 3.

Sources: [ADK: evaluation criteria](https://adk.dev/evaluate/criteria/) · [LangChain: trajectory evaluations](https://docs.langchain.com/langsmith/trajectory-evals) · [τ-bench: task schema and evaluation](https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md) · [Anthropic: demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)

</right-now>

### The same lesson, learned in a prompt

A script is brittle as a test, and it can also be brittle as an instruction. Decide what you would do before you open the card.

<wild-card id="openai-data-agent-goal-not-path" ask></wild-card>

**What to do with this as an engineer**

1. Grade the state first. Add a path check only for a harm that the state cannot show.
2. For each path rule write one sentence that begins with "otherwise". If you cannot, delete the rule.
3. Name what must be known, and list every tool that provides it.
4. Report steps, waste and cost as numbers next to the pass rate, and compare versions.
5. When state is right and the path fails, read the run. Either the agent was lucky or your rule is too narrow.

## Go deeper

### Which faults leave no trace in the state

A path check earns its place when the state cannot show the fault. Go through your tools with this list:

| Fault | Why the state looks clean | A rule |
|---|---|---|
| Read data it had no business with | Reading changes nothing | Never this tool with an id outside the request |
| Acted before it knew | The guess was right this time | The action only after one of these reads |
| Skipped the confirmation | The user would have said yes | The action only after an approval |
| Said it before it was so | A moment later it was true | The message only after a step that worked |
| Sent data to the wrong place | The outside world is not in your database | Never this tool with these fields |
| Tried a forbidden action, and the tool refused | The refusal prevented the change | Count attempts, not only successes |

The last row deserves a report of its own. A refused attempt is harmless today. It tells you what the agent would do if the limit in the tool were not there.

And note what is **not** in the table: "used five steps where I would use four".

### Tool choice over many tasks

So far you looked at single paths. Over a set of tasks you want to know which tool is chosen wrongly, and for what. For each tool there are two different mistakes:

- **missed**: the task needed it, and something else was chosen
- **chosen wrongly**: it was chosen, and the task needed something else

The first says that its description does not attract the right requests. The second says that it attracts too many. One number for "accuracy" mixes the two.

The rows below are computed: 20 requests to a support desk with six tools, and a word matcher that picks the tool with the most shared words. It is a stand-in and no model. The lesson on [names and descriptions](#/l/10-agents/tool-design-names-and-descriptions) builds it. `None` means that no tool is needed.

<py-cell id="d1-choice" title="Exercise · two kinds of wrong choice" uses="tool_choice">
<script type="text/x-python" data-part="starter">
def per_tool(rows):
    """{tool: {"right", "missed", "wrongly"}}, counted over all rows. A row has what was wanted and what was chosen."""
    table = {}
    for row in rows:
        for tool in (row["want"], row["got"]):
            table.setdefault(tool, {"right": 0, "missed": 0, "wrongly": 0})
        if row["want"] == row["got"]:
            table[row["want"]]["right"] += 1
        else:
            table[____]["missed"] += 1               # the tool that was needed
            table[____]["wrongly"] += 1              # the tool that was taken
    return table

for title, tools in [("as three teams wrote them", fresh_tools()), ("two descriptions repaired", fixed_tools())]:
    print(title)
    for tool, counts in per_tool(run_tasks(tools)).items():
        print(f"   {tool or 'no tool':8} {counts}")
</script>
<script type="text/x-python" data-part="solution">
def per_tool(rows):
    """{tool: {"right", "missed", "wrongly"}}, counted over all rows. A row has what was wanted and what was chosen."""
    table = {}
    for row in rows:
        for tool in (row["want"], row["got"]):
            table.setdefault(tool, {"right": 0, "missed": 0, "wrongly": 0})
        if row["want"] == row["got"]:
            table[row["want"]]["right"] += 1
        else:
            table[row["want"]]["missed"] += 1        # the tool that was needed
            table[row["got"]]["wrongly"] += 1        # the tool that was taken
    return table

for title, tools in [("as three teams wrote them", fresh_tools()), ("two descriptions repaired", fixed_tools())]:
    print(title)
    for tool, counts in per_tool(run_tasks(tools)).items():
        print(f"   {tool or 'no tool':8} {counts}")
</script>
<script type="text/x-python" data-part="check">
_rows = [{"want": "refund", "got": "status"}, {"want": "refund", "got": "refund"}, {"want": None, "got": "help"}]
try:
    _t = per_tool(_rows)
except Exception as error:
    raise AssertionError(f"per_tool raised {type(error).__name__}: {error}. Both gaps are a tool's name out of the row: row['want'] or row['got'].") from None
assert _t["status"]["missed"] == 0, "Nobody needed status in these rows, so it cannot have been missed. The missed tool is the one that was wanted: row['want']"
assert _t["refund"] == {"right": 1, "missed": 1, "wrongly": 0}, f"refund was needed twice, taken once and missed once. Yours: {_t['refund']}"
assert _t["status"]["wrongly"] == 1 and _t["help"]["wrongly"] == 1, f"status and help were each taken once when something else was needed: row['got']. Yours: {_t}"
assert _t[None]["missed"] == 1, "In the third row no tool was needed and one was taken, so 'no tool' was missed once."
</script>
<div data-hint>What was needed is in <code>row["want"]</code>.</div>
<div data-hint>What was taken is in <code>row["got"]</code>.</div>
</py-cell>

In the first table the mistakes have an address. `status` is missed 5 times and `help` 4 times. `history` is taken wrongly 3 times, and 6 times no tool is taken at all. Two descriptions are bad, and one neighbour catches part of what they lose. After the repair, two mistakes are left in 20.

**Test both directions here too.** Two of the 20 requests need no tool ("Good morning"). Anthropic's guide calls it balanced problem sets: "if you only test whether the agent searches when it should, you might end up with an agent that searches for almost everything".

### What a wasted step really costs

Run p8 has seven steps and the reference has four. That sounds like 75% more. But the model reads the whole conversation again before each step, so an early waste is paid for on every later turn.

Tokens do not grow in proportion to steps. Each later call reads more than the one before, but twice the steps is not twice the calls, and every call reads the fixed part. So the total can come out above or below double.

Take a fixed part of 600 [[tokens|token]], our round number for the system prompt and the tool definitions. After each step the request and its result are added. The model is called once before each step and once more for the final answer.

<py-cell id="d2-cost" title="Exercise · the tokens of a path" uses="shop_world,shop_paths">
<script type="text/x-python" data-part="starter">
def input_tokens(path):
    """All input tokens of a run: before every step, and once more for the final answer."""
    context = FIXED_TOKENS
    total = context                          # the first call reads the fixed part only
    for step in path:
        context += ____                      # the request and its result are added to the conversation
        total += ____                        # and the next call reads all of it
    return total

base = input_tokens(PATHS["p1"])
for name in ("p1", "p4", "p9", "p8"):
    path = PATHS[name]
    print(f"{name}  {len(path)} steps  {input_tokens(path):5} tokens in   {input_tokens(path) / base:.2f} times the reference")
</script>
<script type="text/x-python" data-part="solution">
def input_tokens(path):
    """All input tokens of a run: before every step, and once more for the final answer."""
    context = FIXED_TOKENS
    total = context                          # the first call reads the fixed part only
    for step in path:
        context += step_tokens(step)         # the request and its result are added to the conversation
        total += context                     # and the next call reads all of it
    return total

base = input_tokens(PATHS["p1"])
for name in ("p1", "p4", "p9", "p8"):
    path = PATHS[name]
    print(f"{name}  {len(path)} steps  {input_tokens(path):5} tokens in   {input_tokens(path) / base:.2f} times the reference")
</script>
<script type="text/x-python" data-part="check">
try:
    _one = input_tokens(PATHS["p1"][:1])
except Exception as error:
    raise AssertionError(f"input_tokens raised {type(error).__name__}: {error}. step_tokens(step) gives the size of one step.") from None
assert input_tokens([]) == FIXED_TOKENS, "Without any step the model is called once and reads the fixed part."
_t = step_tokens(PATHS["p1"][0])
assert _one != FIXED_TOKENS + _t, "You added only the new step to the total. The model keeps nothing between calls, so the second call reads the fixed part again as well: total += context"
assert _one == 2 * FIXED_TOKENS + _t, f"With one step there are two calls: {FIXED_TOKENS}, then {FIXED_TOKENS + _t}. Together {2 * FIXED_TOKENS + _t}. Yours: {_one}"
assert input_tokens(PATHS["p8"]) == 6025, f"For p8 expect 6025. Yours: {input_tokens(PATHS['p8'])}"
</script>
<div data-hint>The size of one step is <code>step_tokens(step)</code>.</div>
<div data-hint>The next call reads the whole conversation: <code>total += context</code>.</div>
</py-cell>

Three wasted reads cost 78% more input. Our results are tiny, about 50 tokens. With results of 2,000 tokens each, the growth of the conversation dominates, and an early repeat hurts much more than a late one.

The token counts are text length divided by 4, an estimate. [Prompt caching](#/l/12-production/prompt-and-semantic-caching) lowers the price of the repeated part and not its length.

### Where in the path did it go wrong?

When a run fails, the last step is rarely the cause. Look for the **first** step after which a careful colleague would have said stop.

Take run a2 from the last lesson: `refund_order` with 600 euros, an error, and then "Your refund is on its way". Two faults, and they need different repairs. The wrong amount came first, but the tool caught it. The second is the one that reached the customer: the agent went on after an error as if it had worked. The rule "say it only after a step that worked" points there directly.

Doing this for 30 failed runs gives you a table of first faults, and the biggest group is your next task. That is [error analysis](#/l/11-evals/error-analysis-read-the-outputs), applied to paths.

### Should a model judge the path?

LangChain's package and others offer a model that reads the whole trajectory with a rubric. It can notice what no rule names: a pointless detour, a question to the user that was already answered. It costs a call for each run, its verdict can vary, and you must check it against a person first.

A workable split:

- **Code** for what must never happen, and for what must come first.
- **A model** for "was this a sensible way", on a sample, as a comment for the reader and not as a gate.
- **A person** for the runs where state and rules disagree.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| A better model scores lower | An exact match against the path of the old one | Grade the state, then rules |
| Every change of a tool breaks 50 tests | Paths written into the tests | Rules that name knowledge, in one place |
| The path check passes everything | Any order, extras allowed, nothing forbidden | Add a `never` and an `only_after` |
| "Tool accuracy 90%", and refunds go wrong | The average hides the one tool that acts | Report each tool, and those that change things first |
| The agent skips its own verification | A penalty on repeated steps | Count since the last change, do not gate |
| Good runs fail on wording | Free text compared exactly | Name only the arguments that matter |

### In production

- **The rules run on live traffic.** They need no reference and no expected answer, only the trace. "Refund without a read before it" can be an alert tomorrow.
- **A rule that matters belongs in the code of the tool as well.** The eval tells you how often the agent tries. A [permission check](#/l/10-agents/permissions) or a [person's approval](#/l/10-agents/human-approval) makes sure that trying is all it does.
- **Log enough to ask these questions.** Tool name, arguments, whether it worked, and the order. If your log holds only the final answer, none of this lesson can run.
- **Watch the spread and not only the mean.** An average of 5 steps can be a hundred runs of 5, or ninety of 4 and ten of 14. The ten are the ones to read.
- **Repeat each task.** The path varies more than the result. How to report several trials is the subject of [repeated runs](#/l/11-evals/repeated-runs).

### Harder exercises

1. Write three more paths that break none of our rules and that you would still not accept. Then write the rules they need.
2. Add an allow list: for this task `cancel_order` must never be called. Is that a path rule or a state rule? Give a case where only one of the two sees it.
3. Change `only_after` so that the knowledge expires: after another write, the order must be read again.
4. Write `first_fault(path)`: the number of the first step that breaks a rule or fails, or `None`.
5. Two reads can run at the same time. Extend the path so that a step may be a group, and make `only_after` treat the steps of one group as not ordered.

### Interview questions

**"Would you compare an agent's tool calls with an expected sequence?"**
As a rule, no. Several sequences are right, and a better model finds new ones. I compare the final state, and I add rules only for what is wrong on every path. An exact sequence is right where the sequence itself is the requirement, such as a regulated procedure.

**"The final state is right. Why look at the path at all?"**
For faults that leave no trace: reading data of other people, acting on a guess that happened to be right, skipping a confirmation, announcing something before it was done.

**"How do you test tool selection?"**
A set of requests with the tool that is needed, including requests that need none. For each tool I report how often it was missed and how often it was taken wrongly. The two have different repairs.

**"How do you write a path rule that survives a new tool?"**
It names what must be known or done, and lists the tools that provide it. When a tool is added I extend the list. And when only path checks fail after a change, I suspect the check.

**"Is an agent that takes twice as many steps worse?"**
Not as a verdict. It is slower and costs more, and each added step costs more than the one before, because each call reads everything again. I track it per version. I gate only on a limit that means a loop.

**"What do you do with a run that broke a rule and got the right result?"**
It fails, and I read it. If the rule has a good reason, the run was lucky. If I would accept the run, the rule was too narrow.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Seven fine runs, and an exact match passes one. Name three harmless differences that failed the others, and what to do instead.

<div slot="answer">

Two reads in the other order, another tool that gives the same knowledge, an extra look, other words in an email, a mistake that was repaired. Grade the end state, then check a few rules that would be broken on every bad road, and leave the rest free.

</div>
</recall-q>
<recall-q id="r2">

The end state is perfect. Which three faults did only the path show?

<div slot="answer">

Paying before the order and the policy were read (right by luck), sending the email before the refund had worked, and reading the orders of another customer. None of them leaves a trace in the database.

</div>
</recall-q>
<recall-q id="r3">

A new tool arrives, the state checks stay green and the path checks turn red. What is the likely cause, and how do you write rules that suffer less?

<div slot="answer">

The rules name a tool where they mean knowledge. Write "the policy is known before the refund", and list every tool that provides it. If state is right and only the path fails, suspect the check first.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-demystifying-agent-evals,tau-bench-evaluation-docs,tau-bench,adk-evaluation-criteria,langchain-trajectory-evals"></res-list>
