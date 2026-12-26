---
id: 10-agents/checkpoints-and-resuming
title: Long-running 1: checkpoints and resuming
build: An agent run that survives being killed at any moment. It saves after every step, goes on in a new process, and refunds the customer once, tested by killing it at all 18 moments where it can die.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["agent-loop", "tool-calling-basics", "messages-list"]
widget: checkpoints-and-resuming
sources:
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
  - Stripe, API reference, Idempotent requests | https://docs.stripe.com/api/idempotent_requests | opened 2026-12-26
  - Temporal, Activity Definition | https://docs.temporal.io/activity-definition | opened 2026-12-26
  - LangChain, LangGraph Checkpointers | https://docs.langchain.com/oss/python/langgraph/checkpointers | opened 2026-12-26
  - LangChain, LangGraph Functional API | https://docs.langchain.com/oss/python/langgraph/functional-api | opened 2026-12-26
  - Anthropic, Agent SDK, Work with sessions | https://code.claude.com/docs/en/agent-sdk/sessions | opened 2026-12-26
---

An [[agent]] may work for minutes or hours. In that time your server is redeployed, runs out of memory, or loses its machine. The run dies in the middle. Starting again costs the same model calls twice, and it may do something else twice too: pay a customer.

In this lesson you save the run after every step, kill it, and go on in a new process. Then you kill it at every moment where it can die and count the refunds.

### What runs on this page

- **The model is a scripted stand-in.** It is a list of five replies that we wrote: read the order, read the policy, refund 60 euros, send the email, then a closing sentence. No model runs. Like a real API, it gives each reply a new request id.
- **The rest is real code.** The file is written and read, and the shop's tools really change its records. It is the shop from [the lessons on agent evals](#/l/11-evals/agent-evals-final-result).
- **A crash is an exception** that nothing in the loop catches. The variables are gone. The file and the shop's database stay.

## Predict

A customer's lamp arrived broken. An agent has four tools to run: read the order, read the policy, refund 60 euros, send an email. Your loop saves the conversation to a file after every step.

The refund tool pays the 60 euros. Before the loop can save the result, the process is killed. A new process loads the file and carries on.

<predict-q id="p-refunds" kind="number" answer="2" tolerance="0">

How many refunds of 60 euros does the customer get?

<div slot="reveal">

**2.** The file ends with the model's request for a refund and no result. The new process sees a request that nobody has answered, and runs it.

Saving more often does not help. The refund happens in one system and the save in another, and the process can always die between the two.

</div>
</predict-q>

## Play

The run has 18 moments at which it can die. Each square is one of them. The number in it says how many refunds the customer has at the end. Three things to try:

1. Choose **saves nothing** and click a late square. What does a restart repeat?
2. Choose **saves every step**. Two squares are still red. What had just happened there?
3. Compare squares 10 and 11 under the same setting. What does the file hold in each?

<crash-lab id="cl"></crash-lab>

The player shows your crash slowly: the file on one side, the shop on the other.

<flow-player flow="crash-and-resume" input-from="#cl" title="Killed, then started again"></flow-player>

## The idea

<catch-up id="messages-list">

In this lesson: the conversation starts with the customer's message and grows by two messages per tool, the request and its result. At the end it holds 10.

</catch-up>

[The loop](#/l/10-agents/the-loop) keeps everything it knows in one list of messages. So a [[checkpoint|run-checkpoint]] of a run is small: that list, written somewhere that survives the process. To resume, load it and look at its end.

| The list ends with | What was going on | What to do |
|---|---|---|
| A user message or tool results | The model was about to be called | Call the model |
| A request without a result | A tool was about to run, **or had just run** | Run the tool |
| Plain text from the model | The run was finished | Return the answer |

The middle row is the whole problem. From the file alone, "about to refund" and "has just refunded" look the same. In the other two rows no tool is waiting, so nothing in the shop is in doubt.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Two crashes leave the same file. In the first the process died before the refund, in the second just after it. The file says in both cases: refund requested, no result.">
  <text x="12" y="34" font-size="18">saved request</text>
  <path class="ink" d="M126 28 L156 28 M147 21 L158 28 L147 35"/>
  <text x="168" y="34" font-size="18">REFUND</text>
  <path class="ink" d="M238 28 L268 28 M259 21 L270 28 L259 35"/>
  <text x="282" y="34" font-size="18">save result</text>
  <path class="ink no" d="M140 48 L134 78"/>
  <path class="ink no" d="M256 48 L250 78"/>
  <text x="92" y="102" font-size="17">dies here</text>
  <text x="222" y="102" font-size="17">or here</text>
  <text x="12" y="146" font-size="19">the file is the same both times</text>
  <path class="ink hl" d="M10 155 Q130 162 262 154"/>
  <text x="12" y="180" font-size="16" class="soft">so the file cannot tell you whether the money went out</text>
</svg>
</figure>

For a lookup that does not matter. Run it again. For a refund you have to repeat the request in such a way that a second one does nothing. You know the tool for that: an [[idempotency key|idempotency-key]]. The caller names the action, and the shop answers a repeated name from memory. [Tool calling](#/l/8-building/tool-calling~the-right-idempotency-key) introduced it. Here the key has a new job: it must come out the same in a process that knows nothing but the file.

<predict-q id="p-key" kind="choice">

Which of these can be the key of the refund?

- A random id, made just before the tool is called
- <span data-correct>The run's name and the id of the model's request, both in the saved list</span>
- The time at which the process started

<div slot="reveal">

**The run's name and the request's id.** The new process reads both from the file and builds the same key. A random id or a time would be new after the restart, and the shop would see a second action.

</div>
</predict-q>

A database does the same with its write-ahead log: it writes down what it is about to do, does it, and replays the log after a crash. The comparison stops at the border of the database. A log can replay its own pages as often as it likes. It cannot replay an email.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 206" role="img" aria-label="The order that survives a crash: save the request, act with a key taken from it, save the result.">
  <text x="12" y="32" font-size="19">1  save the request</text>
  <text x="12" y="68" font-size="19">2  act, with its key</text>
  <text x="12" y="104" font-size="19">3  save the result</text>
  <path class="ink hl" d="M10 40 Q90 47 176 39"/>
  <text x="12" y="146" font-size="16" class="soft">died after 1 or 2?</text>
  <text x="12" y="168" font-size="16" class="soft">do 2 again. same key,</text>
  <text x="12" y="190" font-size="16" class="soft">one effect</text>
</svg>
</figure>

## Code along

Four steps. Fill the gaps marked `____` and press **Run**.

Already loaded: `ask_model(messages)`, the stand-in. `run_tool(world, request)`, which runs one request in the shop. `waiting(messages)`, the requests without a result, and `finished(messages)`. `tick(name)` marks a moment at which the process may die.

### Step 1: a save that cannot leave half a file

A crash can hit the save itself. If you open the old file and write over it, you may end with half a conversation. Write a new file beside it, then swap: on one disk, `os.replace` puts the new file in place in one step.

<py-cell id="s1-save" title="Step 1 · save and load" uses="shop_world,checkpoints">
<script type="text/x-python" data-part="starter">
import json, os

def save(path, messages):
    with open(____, "w", encoding="utf-8") as f:       # not the real file
        json.dump(messages, f)
    ____                                               # the new file takes the place of the old one

def load(path):
    """What the last process left behind. None when there is nothing."""
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)

start_clean()
save(PATH, [{"role": "user", "content": REQUEST}])
print(load(PATH))
try:                                                   # a save that dies half way
    save(PATH, [{"role": "user", "content": REQUEST}, object()])
except TypeError as error:
    print("the save failed:", error)
print("still readable:", load(PATH) is not None)
</script>
<script type="text/x-python" data-part="solution">
import json, os

def save(path, messages):
    with open(path + ".tmp", "w", encoding="utf-8") as f:       # not the real file
        json.dump(messages, f)
    os.replace(path + ".tmp", path)                    # the new file takes the place of the old one

def load(path):
    """What the last process left behind. None when there is nothing."""
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)

start_clean()
save(PATH, [{"role": "user", "content": REQUEST}])
print(load(PATH))
try:                                                   # a save that dies half way
    save(PATH, [{"role": "user", "content": REQUEST}, object()])
except TypeError as error:
    print("the save failed:", error)
print("still readable:", load(PATH) is not None)
</script>
<script type="text/x-python" data-part="check">
start_clean()
assert load(PATH) is None, "With no file, load should return None. Leave load as it was."
_m = [{"role": "user", "content": "one"}]
save(PATH, _m)
assert os.path.exists(PATH), f"After save there is no file at {PATH}. The second gap moves the new file there: os.replace(path + '.tmp', path)"
assert load(PATH) == _m, f"load should give back what was saved. It gave {load(PATH)!r}."
try:
    save(PATH, _m + [object()])
except TypeError:
    pass
try:
    _after = load(PATH)
except ValueError:
    raise AssertionError("A save died half way, and now the file holds half a conversation: json cannot read it. You wrote over the real file. Open path + '.tmp' and swap at the end.") from None
assert _after == _m, "After a failed save the old conversation must still be there. Write to path + '.tmp' first."
save(PATH, _m + _m)
assert len(load(PATH)) == 2, "A second save should replace the first. os.replace does that even when the file exists."
start_clean()
</script>
<div data-hint>Open another name in the same folder: <code>path + ".tmp"</code>.</div>
<div data-hint>The swap is <code>os.replace(path + ".tmp", path)</code>. <code>os.rename</code> does the same here, but on Windows it fails when the file exists.</div>
</py-cell>

A swap like this is an [[atomic write|atomic-write]]: a reader sees the old file or the new one, never a mixture.

### Step 2: save after every step, and start from the file

One line loads and one line saves. Look at where the save stands: each turn of the loop does **one** thing, a model call or the tools, and saves before the next.

<py-cell id="s2-run" title="Step 2 · the loop that can be killed" uses="shop_world,checkpoints" needs="s1-save">
<script type="text/x-python" data-part="starter">
def run(path, world, tool=run_tool):
    messages = ____ or [{"role": "user", "content": REQUEST}]      # what the last process left, or a new run
    while not finished(messages):
        asked = waiting(messages)
        if asked:                                                  # answer what is waiting first
            messages.append({"role": "user", "content": [tool(world, r) for r in asked]})
            tick("tool ran")
        else:
            messages.append(ask_model(messages))
            tick("reply arrived")
        ____                                                       # before anything else happens
        tick("saved")
    return answer_of(messages)

start_clean()
world = fresh_world()
plan_crash(6)                                 # the process will die at its 6th moment
try:
    run(PATH, world)
except Killed as moment:
    print("killed at:", moment, "- messages in the file:", len(load(PATH)))
plan_crash(None)
print(run(PATH, world))                       # a new process
print("model calls in all:", len(CALLS))
</script>
<script type="text/x-python" data-part="solution">
def run(path, world, tool=run_tool):
    messages = load(path) or [{"role": "user", "content": REQUEST}]      # what the last process left, or a new run
    while not finished(messages):
        asked = waiting(messages)
        if asked:                                                  # answer what is waiting first
            messages.append({"role": "user", "content": [tool(world, r) for r in asked]})
            tick("tool ran")
        else:
            messages.append(ask_model(messages))
            tick("reply arrived")
        save(path, messages)                                       # before anything else happens
        tick("saved")
    return answer_of(messages)

start_clean()
world = fresh_world()
plan_crash(6)                                 # the process will die at its 6th moment
try:
    run(PATH, world)
except Killed as moment:
    print("killed at:", moment, "- messages in the file:", len(load(PATH)))
plan_crash(None)
print(run(PATH, world))                       # a new process
print("model calls in all:", len(CALLS))
</script>
<script type="text/x-python" data-part="check">
def _go(crash):
    start_clean()
    w = fresh_world()
    plan_crash(crash)
    try:
        run(PATH, w)
    except Killed:
        pass
    return w
_go(2)
_left = load(PATH)
assert _left is not None, "The process died after its first save and there is no file. The second gap is save(path, messages)."
assert isinstance(_left, list) and len(_left) == 2, f"After the first save the file should hold 2 messages: the customer's and the model's reply. Yours holds {len(_left)}. Save the whole list, messages."
plan_crash(None)
_w = fresh_world()
run(PATH, _w)
assert len(CALLS) == 5, f"Killed after the first save and started again, the run should need 5 model calls in all. Yours needed {len(CALLS)}. If the new process begins from the customer's message, it repeats work: the first gap is load(path)."
start_clean()
run(PATH, fresh_world())
_n = len(CALLS)
run(PATH, fresh_world())
assert len(CALLS) == _n, "A finished run was started again and called the model again. load(path) should find the finished list, and the loop should end at once."
start_clean()
</script>
<div data-hint>You wrote <code>load</code> in step 1. It returns <code>None</code> for a new run, and <code>None or [...]</code> gives the list on the right.</div>
<div data-hint>The save is <code>save(path, messages)</code>, the whole list.</div>
</py-cell>

Killed in the middle, and still 5 model calls in all. A restart from the beginning would have needed 7: the two already made, and all five again.

### Step 3: kill it everywhere

One lucky test proves little. The run has 18 moments, so kill it 18 times and count what the customer sees.

<py-cell id="s3-matrix" title="Step 3 · 18 crashes" uses="shop_world,checkpoints" needs="s1-save,s2-run">
<script type="text/x-python" data-part="starter">
def kill_and_resume(loop, point, tool=run_tool):
    start_clean()
    world = fresh_world()
    plan_crash(point)
    died = None
    try:
        loop(PATH, world, tool)
    except Killed as moment:
        died = str(moment)
        plan_crash(None)
        loop(PATH, ____, tool)                # a new process. Which shop does it meet?
    return {"point": point, "died": died, "refunds": len(world["refunds"]), "emails": len(world["emails"]), "calls": len(CALLS)}

def paid_twice(rows):
    return [row["point"] for row in rows if ____]

for title, loop in [("saves nothing", run_unsaved), ("saves every step", run)]:
    rows = [kill_and_resume(loop, point) for point in range(1, 19)]
    print(f"{title:17} refunds {[r['refunds'] for r in rows]}")
    print(f"{'':17} model calls {sum(r['calls'] for r in rows)}, paid twice at {paid_twice(rows)}")
</script>
<script type="text/x-python" data-part="solution">
def kill_and_resume(loop, point, tool=run_tool):
    start_clean()
    world = fresh_world()
    plan_crash(point)
    died = None
    try:
        loop(PATH, world, tool)
    except Killed as moment:
        died = str(moment)
        plan_crash(None)
        loop(PATH, world, tool)               # a new process. Which shop does it meet?
    return {"point": point, "died": died, "refunds": len(world["refunds"]), "emails": len(world["emails"]), "calls": len(CALLS)}

def paid_twice(rows):
    return [row["point"] for row in rows if row["refunds"] > 1]

for title, loop in [("saves nothing", run_unsaved), ("saves every step", run)]:
    rows = [kill_and_resume(loop, point) for point in range(1, 19)]
    print(f"{title:17} refunds {[r['refunds'] for r in rows]}")
    print(f"{'':17} model calls {sum(r['calls'] for r in rows)}, paid twice at {paid_twice(rows)}")
</script>
<script type="text/x-python" data-part="check">
_r = kill_and_resume(run_unsaved, 18)
assert _r["refunds"] == 2, f"Without a file, a crash at the last moment repeats the whole run, so the customer has 2 refunds. You counted {_r['refunds']}. The new process must meet the same shop, not a fresh one: loop(PATH, world, tool)"
_rows = [kill_and_resume(run, p) for p in range(1, 19)]
_p = paid_twice(_rows)
assert _p != list(range(1, 19)), "paid_twice names every moment. Once is right. Twice is more than 1."
assert _p == [11], f"With a save after every step, exactly one moment pays twice: 11, when the tool has run and the save has not. You named {_p}. The test is row['refunds'] > 1."
assert paid_twice([{"point": 3, "refunds": 0}, {"point": 4, "refunds": 3}]) == [4], "Count more than one refund as paid twice, not zero."
start_clean()
</script>
<div data-hint>The shop did not crash. It still has the refund in its records. That shop is <code>world</code>.</div>
<div data-hint>Paid twice means <code>row["refunds"] > 1</code>.</div>
</py-cell>

Saving takes the double refunds from 8 moments to 1, and the bill for all 18 crashes from 140 model calls to 95. (Without any crash it would be 90.) The last moment stays: the tool has run and the save has not. No order of these two lines removes it.

### Step 4: a key that survives the restart

The shop now remembers. `run_tool_once` stands for its side: it stores the key together with the effect. There is no `tick` between the two, because in a database they are one [[transaction]]: both happen or neither does.

<py-cell id="s4-key" title="Step 4 · the same key, one effect" uses="shop_world,checkpoints" needs="s1-save,s2-run,s3-matrix">
<script type="text/x-python" data-part="starter">
def key_of(request):
    return ____                                    # the same after a restart, another for another request

def run_tool_once(world, request):
    if request["name"] not in WRITES:              # reading twice hurts nobody
        return run_tool(world, request)
    seen = world.setdefault("keys", {})            # a table in the shop's own database
    key = key_of(request)
    if key in seen:
        return ____                                # what we answered the first time
    result = run_tool(world, request)
    if not result["is_error"]:
        seen[key] = result                         # in the same transaction as the effect
    return result

rows = [kill_and_resume(run, point, run_tool_once) for point in range(1, 19)]
print("refunds", [r["refunds"] for r in rows])
print("emails ", [r["emails"] for r in rows])
</script>
<script type="text/x-python" data-part="solution">
def key_of(request):
    return f"{RUN_ID}:{request['id']}"             # the same after a restart, another for another request

def run_tool_once(world, request):
    if request["name"] not in WRITES:              # reading twice hurts nobody
        return run_tool(world, request)
    seen = world.setdefault("keys", {})            # a table in the shop's own database
    key = key_of(request)
    if key in seen:
        return seen[key]                           # what we answered the first time
    result = run_tool(world, request)
    if not result["is_error"]:
        seen[key] = result                         # in the same transaction as the effect
    return result

rows = [kill_and_resume(run, point, run_tool_once) for point in range(1, 19)]
print("refunds", [r["refunds"] for r in rows])
print("emails ", [r["emails"] for r in rows])
</script>
<script type="text/x-python" data-part="check">
def _q(i, order="A-1042", amount=60):
    return {"type": "tool_use", "id": i, "name": "refund_order", "input": {"order_id": order, "amount": amount}}
assert key_of(_q("toolu_03")) == key_of(_q("toolu_03")), "Asked twice about the same request, key_of gave two keys. Nothing random and no time in it: a new process must build the same key from the file."
assert key_of(_q("toolu_03")) != key_of(_q("toolu_04", "A-1043", 35)), "Two different refunds got the same key, so the second customer would never be paid. Put the request's id in the key."
assert RUN_ID in str(key_of(_q("toolu_03"))), "Put the run's name in the key as well: f\"{RUN_ID}:{request['id']}\". The shop hears from many runs, and it should not depend on ids that others chose."
_w = fresh_world()
_a = run_tool_once(_w, _q("toolu_03"))
_b = run_tool_once(_w, _q("toolu_03"))
assert len(_w["refunds"]) == 1, f"The same request arrived twice and the shop paid {len(_w['refunds'])} times. When the key is known, answer from seen and do not run the tool."
assert _b == _a, f"The repeat must get the first answer, a full result block: seen[key]. Yours got {_b!r}. Without it the model never learns that the refund worked."
run_tool_once(_w, _q("toolu_04", "A-1043", 35))
assert len(_w["refunds"]) == 2, "A refund for another order must go through."
_rows = [kill_and_resume(run, p, run_tool_once) for p in range(1, 19)]
assert all(r["refunds"] == 1 and r["emails"] == 1 for r in _rows), f"Killed at every moment, the customer should always have 1 refund and 1 email. Yours: {[(r['refunds'], r['emails']) for r in _rows]}"
start_clean()
</script>
<div data-hint>The new process has the saved list. The request's id is in it: <code>request["id"]</code>. Put the run in front: <code>f"{RUN_ID}:{request['id']}"</code>.</div>
<div data-hint>The stored answer is <code>seen[key]</code>.</div>
</py-cell>

Killed at 18 moments, the customer has one refund and one email each time. The tool may still be **called** twice. It **acts** once.

## Break it

<break-it id="b1">

**Experiment 1: save half as often.** A teammate finds two saves per round wasteful. Their loop calls the model, runs the tools, and then saves once. The key from step 4 stays in place.

<predict-q id="b1-p" kind="number" answer="2" tolerance="0">

Killed at every moment, what is the highest number of refunds the customer gets?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one save per round" uses="shop_world,checkpoints">
<script type="text/x-python" data-part="starter">
def by_work(request):                     # names the work, not the request
    return f"{RUN_ID}:{request['name']}:{request['input'].get('order_id') or request['input'].get('customer')}"

def once_by_work(world, request):
    return run_tool_once(world, request, key=by_work)

for title, loop, tool in [("save before the tools", run, run_tool_once),
                          ("one save per round", run_per_round, run_tool_once),
                          ("one save, key names the work", run_per_round, once_by_work)]:
    rows = crash_everywhere(loop, tool)
    worst = max(rows, key=lambda r: r["refunds"])
    print(f"{title:29} {len(rows)} moments, most refunds {worst['refunds']}, most emails {max(r['emails'] for r in rows)}")

kill_and_resume(run_per_round, 8, run_tool_once)          # the moment that goes wrong
print([b["id"] for m in load(PATH) for b in m["content"] if isinstance(b, dict) and b["type"] == "tool_use"])
</script>
</py-cell>

<div slot="why">

**2.** The process died after the refund. The model's reply was only in memory, so it is lost, and the new process asks the model again. The new reply asks for the same refund under a **new id**, `toolu_04` in place of `toolu_03`. New id, new key, second refund.

So the first save is not a waste. It fixes the request before anything acts on it. **Save what you are about to do, then do it.**

A key that names the work, "refund A-1042 in this run", survives this too. It has a price: a second, legitimate refund on the same order in the same run would be swallowed.

Our stand-in at least asked for the same thing again. A real model that is asked twice may word it differently, or choose another amount.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: keep the list of finished work yourself.** Suppose the shop's API takes no key. You add a notebook of your own, a table in your database: "request toolu_03 is done". You can write in it before the refund or after it.

<predict-q id="b2-p" kind="choice">

You write the note **before** you call the refund tool. What is the worst that a crash can do?

- Two refunds
- <span data-correct>No refund, and an email that says it was paid</span>
- Nothing. The note closes the gap

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a notebook of your own" uses="shop_world,checkpoints">
<script type="text/x-python" data-part="starter">
for title, tool in [("note first, then act", note_first), ("act first, then note", note_last), ("the shop keeps the key", run_tool_once)]:
    rows = crash_everywhere(run, tool)
    odd = [(r["point"], r["died"], f"{r['refunds']} refunds, {r['emails']} emails") for r in rows if (r["refunds"], r["emails"]) != (1, 1)]
    print(f"{title}: {len(rows)} moments")
    for line in odd or ["always 1 refund and 1 email"]:
        print("    ", line)
</script>
</py-cell>

<div slot="why">

**No refund, and a cheerful email.** The note says "done", so the new process skips the refund and goes on to tell the customer about it. Writing the note afterwards gives the other error: two refunds.

These are the two classic promises. Note first is **at most once**. Note last is [[at least once|at-least-once]]. As long as the note and the effect live in two systems, there is a moment between them, and you only choose which error you prefer.

<figure class="hand-note">
<svg viewBox="0 0 460 132" role="img" aria-label="Note first, then act: maybe never done. Act first, then note: maybe done twice. Key and effect written together: one effect.">
  <text x="12" y="32" font-size="18">note, then act</text>
  <text x="190" y="32" font-size="17" class="soft">maybe never done</text>
  <text x="12" y="66" font-size="18">act, then note</text>
  <text x="190" y="66" font-size="17" class="soft">maybe done twice</text>
  <text x="12" y="104" font-size="18">key + act, together</text>
  <text x="190" y="104" font-size="17">one effect</text>
  <path class="ink hl" d="M188 112 Q230 118 274 111"/>
</svg>
</figure>

The third line has no such moment, because the key and the refund are written by the same database in one transaction. That is why the key belongs to the side that acts.

</div>
</break-it>

## In real models

What we expect to last:

- **Resume, do not restart.** Anthropic, on its research agents: "When errors occur, we can't just restart from the beginning: restarts are expensive and frustrating for users. Instead, we built systems that can resume from where the agent was when the errors occurred." The same post names "regular checkpoints" as one of its safeguards. <claim-tag kind="documented"></claim-tag>
- **A step that did not report will run again.** Temporal, a service that keeps long jobs alive through crashes, says it plainly: if a step "fails to report to the server at all, it will be retried". So it "recommends that Activities be idempotent". An Activity is its name for a step that touches the outside world. <claim-tag kind="documented"></claim-tag>
- **The checkpoint holds the conversation, not the world.** Anthropic's Agent SDK saves sessions for you and warns: "Sessions persist the **conversation**, not the filesystem." <claim-tag kind="documented"></claim-tag>

<right-now checked="2026-12-26">

**The same decisions, in three products.** <claim-tag kind="documented"></claim-tag>

| | What it documents |
|---|---|
| **LangGraph**, when to save | `"sync"` writes each checkpoint before the next step starts. `"async"` writes while the next step runs, with "a small risk" that a crash loses it. `"exit"` writes only at the end, so "you cannot recover from system failures (like process crashes) mid-execution" |
| **LangGraph**, on resume | Finished tasks are restored. One that "started but did not finish may run again, so use idempotency keys or check existing results before writing" |
| **Stripe**, the key | An `Idempotency-Key` header, up to 255 characters. In API v1 a repeat returns the saved response, and keys can be removed once they are at least 24 hours old. After that the request counts as new |
| **Claude Agent SDK**, where | A JSONL file on the machine that ran the session. "Session files are local to the machine that created them." To resume elsewhere, move the file or attach a session store |

Look at the 24 hours. A run that waits three days for a person and then repeats a payment with its old key may pay twice.

Sources: [LangGraph: checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers) · [LangGraph: functional API](https://docs.langchain.com/oss/python/langgraph/functional-api) · [Stripe: idempotent requests](https://docs.stripe.com/api/idempotent_requests) · [Claude Agent SDK: sessions](https://code.claude.com/docs/en/agent-sdk/sessions)

</right-now>

LangGraph's own words and tools, such as threads and time travel, have a lesson later in this module.

**What to do with this as an engineer**

1. Save after every step: once when the reply has arrived, once when the results have.
2. Sort your tools into reads and writes. Every write needs a key that the other side stores, or a way to look up whether it happened.
3. Build the key from what is in the checkpoint. Never from a clock or a random number.
4. Put a test in CI that kills the run at every moment and counts the effects.
5. Compare the life of the key with the longest time a run may sleep.

## Go deeper

### When the tool takes no key

Many services do not store keys. After a crash you hold a request that may have run. There are three honest answers, and they depend on the tool:

| The tool | After the crash |
|---|---|
| Only reads | Run it again |
| Writes, and you can ask what it wrote | Look first. Run it only when nothing is there |
| Writes, and nothing can be asked | Do not guess. Give the case to a person |

Only the requests that were waiting **when the process started** are in doubt. Later ones are new.

<py-cell id="d1-settle" title="Exercise · settle a request that may have run" uses="shop_world,checkpoints">
<script type="text/x-python" data-part="starter">
def block(request, text, failed=False):
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}

def settle(world, request):
    """This request was waiting when we started. Maybe it ran, maybe not."""
    if ____:                                               # safe to repeat
        return run_tool(world, request)
    if request["name"] == "refund_order":                  # the shop can tell us
        want = request["input"]
        there = [r for r in world["refunds"] if ____]      # this order AND this amount
        return block(request, f"already refunded: {there[0]['id']}") if there else run_tool(world, request)
    return block(request, "Unknown whether this ran before a crash. A person has to check.", failed=True)

def run_careful(path, world, tool=run_tool):
    messages = load(path)
    if messages and waiting(messages):                     # left over from the last process
        messages.append({"role": "user", "content": [settle(world, r) for r in waiting(messages)]})
        save(path, messages)
    return run(path, world, tool)

for row in crash_everywhere(run_careful):
    if (row["refunds"], row["emails"]) != (1, 1):
        print(row)
print("refunds, over all crashes:", {row["refunds"] for row in crash_everywhere(run_careful)})
</script>
<script type="text/x-python" data-part="solution">
def block(request, text, failed=False):
    return {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}

def settle(world, request):
    """This request was waiting when we started. Maybe it ran, maybe not."""
    if request["name"] not in WRITES:                      # safe to repeat
        return run_tool(world, request)
    if request["name"] == "refund_order":                  # the shop can tell us
        want = request["input"]
        there = [r for r in world["refunds"] if r["order"] == want["order_id"] and r["amount"] == want["amount"]]      # this order AND this amount
        return block(request, f"already refunded: {there[0]['id']}") if there else run_tool(world, request)
    return block(request, "Unknown whether this ran before a crash. A person has to check.", failed=True)

def run_careful(path, world, tool=run_tool):
    messages = load(path)
    if messages and waiting(messages):                     # left over from the last process
        messages.append({"role": "user", "content": [settle(world, r) for r in waiting(messages)]})
        save(path, messages)
    return run(path, world, tool)

for row in crash_everywhere(run_careful):
    if (row["refunds"], row["emails"]) != (1, 1):
        print(row)
print("refunds, over all crashes:", {row["refunds"] for row in crash_everywhere(run_careful)})
</script>
<script type="text/x-python" data-part="check">
def _q(name, **args):
    return {"type": "tool_use", "id": "t1", "name": name, "input": args}
_w = fresh_world()
_r = settle(_w, _q("read_policy"))
assert not _r["is_error"] and "Refunds" in _r["content"], f"read_policy changes nothing, so run it again. Yours answered: {_r['content']!r}. The first gap: request['name'] not in WRITES"
_pay = _q("refund_order", order_id="A-1042", amount=60)
settle(_w, _pay)
assert len(_w["refunds"]) == 1, f"The refund had not happened, so it should run now. The shop has {len(_w['refunds'])} refunds."
settle(_w, _pay)
assert len(_w["refunds"]) == 1, "The refund was already there and you paid again. Compare r['order'] with want['order_id'] and r['amount'] with want['amount']."
settle(_w, _q("refund_order", order_id="A-1043", amount=35))
assert len(_w["refunds"]) == 2, "Another order has a refund, and you took it for this one. The order must match too."
_w2 = fresh_world()
_w2["refunds"].append({"id": "R-1", "order": "A-1042", "amount": 10})
settle(_w2, _pay)
assert len(_w2["refunds"]) == 2, "A refund of 10 euros is not the refund of 60 that was asked for. Compare the amount as well."
settle(_w2, _q("send_email", customer="C-7", text="hi"))
assert _w2["emails"] == [], "Nobody can tell whether the email went out, and you sent it. Leave the last line as it was."
</script>
<div data-hint>The set <code>WRITES</code> holds the tools that change something.</div>
<div data-hint>A refund in the shop looks like <code>{"id": "R-1", "order": "A-1042", "amount": 60}</code>. The request calls the order <code>order_id</code>.</div>
</py-cell>

The customer never gets two refunds. Look at the one line that is printed. At moment 14 the email had not gone out, and now nobody sends it. At moment 15 it had gone out, so the count is right. The new process gave the same answer to both, because it cannot tell them apart. That is the price without a key: a person looks, or an email is lost.

The look-up has a hole of its own. Another agent, or a clerk, may have refunded the same amount on the same order yesterday. "There is one" does not prove that it is yours. If the service lets you attach a free text or a reference to a record, put your key there, and search for that.

### A log in place of a file

`save` writes the whole list at every step, and a long run's list keeps growing. The alternative appends one line per message and never rewrites. In exchange, the last line may be torn: an append can be cut in the middle.

<py-cell id="d2-log" title="Exercise · append, and survive a torn line" uses="shop_world,checkpoints">
<script type="text/x-python" data-part="starter">
import json

def load_log(text):
    """(the messages, the text to go on from). A line counts only when its newline is there."""
    kept = text[:____]                                   # up to and including the last newline
    return [json.loads(line) for line in kept.splitlines()], kept

def written(messages):
    """Characters written over the whole run: (whole list after each message, one line per message)."""
    whole = sum(len(json.dumps(messages[:n])) for n in range(1, len(messages) + 1))
    lines = ____                                         # each message once, plus its newline
    return whole, lines

start_clean()
run(PATH, fresh_world())
ours = load(PATH)
log = "".join(json.dumps(m) + "\n" for m in ours)
for cut in (len(log), len(log) - 1, len(log) - 40):      # complete, then torn in two places
    messages, kept = load_log(log[:cut])
    print(f"{cut} characters on disk: {len(messages)} messages, {cut - len(kept)} characters thrown away")
print("our run:", written(ours))
print("200 messages of 2,000 characters:", written([{"role": "user", "content": "x" * 2000}] * 200))
</script>
<script type="text/x-python" data-part="solution">
import json

def load_log(text):
    """(the messages, the text to go on from). A line counts only when its newline is there."""
    kept = text[:text.rfind("\n") + 1]                   # up to and including the last newline
    return [json.loads(line) for line in kept.splitlines()], kept

def written(messages):
    """Characters written over the whole run: (whole list after each message, one line per message)."""
    whole = sum(len(json.dumps(messages[:n])) for n in range(1, len(messages) + 1))
    lines = sum(len(json.dumps(m)) + 1 for m in messages)                                         # each message once, plus its newline
    return whole, lines

start_clean()
run(PATH, fresh_world())
ours = load(PATH)
log = "".join(json.dumps(m) + "\n" for m in ours)
for cut in (len(log), len(log) - 1, len(log) - 40):      # complete, then torn in two places
    messages, kept = load_log(log[:cut])
    print(f"{cut} characters on disk: {len(messages)} messages, {cut - len(kept)} characters thrown away")
print("our run:", written(ours))
print("200 messages of 2,000 characters:", written([{"role": "user", "content": "x" * 2000}] * 200))
</script>
<script type="text/x-python" data-part="check">
_ms = [{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"}]
_t = "".join(json.dumps(m) + "\n" for m in _ms)
for _cut in range(len(_t) + 1):
    try:
        _got, _kept = load_log(_t[:_cut])
    except ValueError:
        raise AssertionError(f"Cut after {_cut} characters, load_log tried to read half a line. Keep only the text up to the last newline: text.rfind('\\n') + 1") from None
    _want = _t[:_cut].count("\n")
    assert len(_got) == _want, f"Cut after {_cut} characters there are {_want} complete lines, and you returned {len(_got)} messages. rfind gives the position OF the newline. Add 1 to keep it."
    assert _kept + _t[len(_kept):] == _t and _kept[-1:] in ("", "\n"), "The kept text must end with a newline, or the next line is glued to the last one."
try:
    load_log('{"half": \n' + json.dumps(_ms[0]) + "\n")
    raise AssertionError("A broken line in the MIDDLE is no torn append. It means the file is damaged. Let the error through.")
except ValueError:
    pass
assert written(_ms)[1] == len(_t), f"The log of these two messages has {len(_t)} characters. Yours says {written(_ms)[1]}. Add len(json.dumps(m)) + 1 for each message."
</script>
<div data-hint><code>text.rfind("\n")</code> gives the position of the last newline, or -1 when there is none. The slice should include it.</div>
<div data-hint><code>sum(len(json.dumps(m)) + 1 for m in messages)</code></div>
</py-cell>

Our run writes 9,805 characters as a file and 1,723 as a log. At 200 messages of 2,000 characters it is about 40.9 million against 0.4 million, 100 times as much. The whole-list version grows with the square of the length.

Two rules for the torn line. A line without its newline never happened: cut it off before you append again. A broken line in the middle is damage, so stop and say so. In a database you get all of this for free: one row per message, with the run's name and a number that counts up.

### On the disk, or only on its way?

`os.replace` does not promise that the bytes are on the disk when the power fails. For that, call `os.fsync` on the new file before the swap, as the supplied version in `checkpoints.py` does. For a process that is killed, the swap is enough: the operating system still has the data. A database answers this when it confirms a commit.

### Two processes, one run

A supervisor thinks the first process is dead and starts a second. The first was only slow. Now two loops continue the same list, and both call the model.

If each called the model for itself, the request ids differ and the key does not help. So let only one of them write:

- **A version number.** Save with "replace version 6 by 7". The slower process finds version 7 already there, and its save fails. It must stop then, and not load and try again.
- **A lease.** A process claims the run for, say, two minutes and renews the claim. When it dies, the claim runs out.

A lease alone is not enough, because a slow process can wake up after its claim has expired and still act. The version check at the save, and the key at the shop, are the last word. [Human approval](#/l/10-agents/human-approval~two-clicks-one-action) solves the same race for two clicks.

### What belongs in a checkpoint

| Field | Why |
|---|---|
| The messages, whole | Includes ids and any blocks that the vendor wants back unchanged |
| The run's name and a step number | For the key, the log and the version check |
| What has been spent: turns, tokens, time | Otherwise each restart gets a [new budget](#/l/10-agents/stopping-safely), and a run that crashes in a circle has no limit |
| How often it has been resumed | A message that kills the process will kill the next one. After three attempts, stop and tell someone |
| The versions of prompt, tools and model | A run saved on Monday wakes up in Wednesday's code |

Leave out keys and passwords: a checkpoint is a copy of the conversation, with all the personal data in it. Give it the same access rights, and an end date.

### The world has moved on

A run that sleeps for three hours wakes up with old facts in its list. The order may have been cancelled, or refunded by a clerk. The messages still say `delivered`.

So before a write, read again what the write depends on, in code and inside the tool. The tool that pays should check the state of the order itself. Ours does not: `refund_order` pays for an order that is already refunded, which is why this lesson could go wrong at all. [LangGraph's documentation](https://docs.langchain.com/oss/python/langgraph/interrupts) gives the same advice for long pauses: "re-read external state (price, inventory, policy) before the mutating side effect." <claim-tag kind="documented"></claim-tag>

Such a check would have stopped the second payment without any key. Have both: the check cannot tell a repeat from a second legitimate request, and it answers with an error where the key gives the first answer.

### How often to save

| Save | You lose in a crash | It costs |
|---|---|---|
| Never | The whole run, and every write is repeated | Nothing, until the first crash |
| Per round, after the tools | One model call. **And request ids, so keys made from them** | One write per round |
| After every step | One model call, or nothing | Two writes per round |
| At the end only | As "never", for a crash | One write |

A write of a few kilobytes is small next to a model call that takes seconds, so save at every step unless your steps are many, small and cheap.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Customers are paid twice after a deploy | A write without a key, repeated on resume | Kill the run after the tool and before the save, in a test |
| Paid twice **with** a key | The key is new after a restart: random, a clock, or an id from a reply that was never saved | Log the key. Compare the two |
| 400 from the API right after a resume | The list ends with a request that has no result | Answer what is waiting before you call the model |
| The run starts from the beginning, without an error | The checkpoint was in memory, or on a machine that no longer exists | Print where it is stored. Restart on another machine |
| Resumed again and again, for ever | The step itself kills the process | Count the attempts in the checkpoint |

### Harder exercises

1. Kill the run **twice**: at moment `a`, and the new process at moment `b`. Test all pairs with `run_tool_once`. How many pairs are there?
2. Give `refund_order` a check that refuses an order that is already refunded. Run the 18 crashes without a key. What does the model read at moment 11, and what might a real one do with it?
3. Add a version number to `save` and let two runs interleave. Show one of them being refused.
4. Let one reply hold two refunds. Now a crash can fall between them. Save each result on its own, and find out what the list must look like meanwhile.

### Interview questions

**"Can you guarantee that a tool runs exactly once?"**
Not the call. A process can die after the call and before it knows the answer, so it must either risk a repeat or risk a gap. I can guarantee one effect, when the other side stores a key together with the effect.

**"How do you test this?"**
Mark every moment between two outside effects, kill the run at each, resume, and count the effects. For a small run that is a few dozen cases and takes less than a second.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A run was killed. The file ends with a request for a refund and no result. What two things may have happened, and why does the file not tell you which?

<div slot="answer">

The process died before the refund, or after it and before the result was saved. The refund is recorded in the shop and the result in your file. They are two systems, so there is always a moment between them.

</div>
</recall-q>
<recall-q id="r2">

Your loop saves once per round, after the tools. The key is made from the request's id. How does the customer still get two refunds?

<div slot="answer">

The reply was never saved. The new process calls the model again, and the same request comes back with a new id, so the key is new. Save the reply before its tools run.

</div>
</recall-q>
<recall-q id="r3">

You keep your own list of finished requests. What goes wrong when you write to it before the action, and what when you write after it? Where should the key live?

<div slot="answer">

Before: a crash leaves "done" without the effect, so it never happens. After: a crash leaves the effect without the note, so it happens twice. The key belongs with the side that acts, stored in the same transaction as the effect.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="stripe-idempotent-requests,temporal-activity-definition,langgraph-checkpointers,claude-agent-sdk-sessions,anthropic-multi-agent-research-system,stripe-idempotency-post"></res-list>
