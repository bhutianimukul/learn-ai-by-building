---
id: 10-agents/pattern-planning
title: Patterns 4: planning
build: An agent that writes its whole plan first. Your code checks the plan, runs it, and asks for a new one when a step fails. Then a fair comparison with an agent that decides one step at a time.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["tool-calling-basics", "stateless-api"]
widget: pattern-planning
sources:
  - Xu et al., ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models | https://arxiv.org/abs/2305.18323 | 2023-05-23
  - Kim et al., An LLM Compiler for Parallel Function Calling | https://arxiv.org/abs/2312.04511 | 2023-12-07
  - Kambhampati et al., LLMs Can't Plan, But Can Help Planning in LLM-Modulo Frameworks | https://arxiv.org/abs/2402.01817 | 2024-02-02
  - Anthropic, Claude Code docs, Permission modes | https://code.claude.com/docs/en/permission-modes | opened 2026-12-26
  - UC Berkeley, Large Language Model Agents (course, fall 2024) | https://rdi.berkeley.edu/llm-agents/f24 | opened 2026-12-26
---

An agent that decides one step at a time calls the model before every action. If the steps are easy to foresee, that is a lot of calls to decide the obvious. The other way is to ask once for the whole list, let your code run it, and go back to the model only when something breaks. That is the planning pattern. It is cheaper, and it is blind between the calls. In this lesson you build it and measure both sides.

### What runs on this page

- **The planner is a stand-in made of rules**, not a model. It sees only what your code sends it: the finished steps and the failures. So the page shows what the code around a planner must do. It cannot show how good a model's plans are.
- **The office is made up by us**: six small tools, and five versions of what goes wrong.
- **Calls and actions are counted.** Tokens are an estimate: characters ÷ 4 of the text your code would send.

## Predict

The job: arrange a training for eight people. It takes five actions: find a day, find a room, order lunch, book the room, send an invitation.

An agent that picks one step at a time needs six model calls: one before each action, and one that writes the answer.

<predict-q id="p-calls" kind="number" answer="2">

Another agent writes the whole plan first, and no step fails. How many model calls does it need?

<div slot="reveal">

**2.** One for the plan and one for the answer. Your code runs the five actions in between.

Something is missing from this plan, though. The model wrote "book the room" before anybody had looked for one. So what does it write in the place of the room's name? And what happens if the room is gone by then? Those two questions are the lesson.

</div>
</predict-q>

## Play

Pick what happens in the office and how the agent works, then press **Run**. Four things to try:

1. Nothing goes wrong. Compare **one step at a time** with **plan first**. The actions are the same. What is not?
2. Somebody books Birch just before you. With **plan first, new plan for the rest**, which steps are in the second plan?
3. Same office, but **start again on failure**. Look at the lunch.
4. A warm lunch costs 240 euros, and the limit is 200. Which way of working notices?

<plan-board id="board"></plan-board>

The player shows your last run. The boxes are the current plan.

<flow-player flow="plan-and-replan" input-from="#board" title="Plan, run, plan again"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 260" role="img" aria-label="Plan, check, run. When a step fails, go back to plan with the finished steps and the error. When all steps are done, answer.">
  <text x="14" y="32" font-size="20">model: plan</text>
  <path class="ink" d="M50 42 L50 62 M43 54 L50 64 L57 54"/>
  <text x="14" y="88" font-size="20">code: check, run</text>
  <path class="ink" d="M50 98 L50 118 M43 110 L50 120 L57 110"/>
  <text x="14" y="144" font-size="20">model: answer</text>
  <path class="ink hl" d="M172 82 Q232 74 222 46 Q214 22 134 26 M146 18 L132 26 L146 34"/>
  <text x="172" y="112" font-size="16" class="soft">a step failed:</text>
  <text x="172" y="132" font-size="16" class="soft">done + error</text>
  <text x="14" y="198" font-size="17" class="soft">no model call while</text>
  <text x="14" y="220" font-size="17" class="soft">the plan holds</text>
</svg>
</figure>

A plan is a list of steps that a model writes before the first one runs. Each step names a tool and its arguments. Your code runs the list. This is also called [[plan and execute|plan-and-execute]].

<catch-up id="tool-calling-basics">

In this lesson: a plan is several tool requests at once. As with one request, nothing has happened until your code runs it.

</catch-up>

**The unknown room name.** The plan uses a placeholder. Step 2 finds a room, and step 4 says `"room": "$s2"`: the result of step 2, whatever it will be. The first papers on this wrote `#E2` or `$2`. You know the idea from shell scripts and build files: a variable that is filled at run time.

```json
{"id": "s2", "tool": "find_room", "input": {"day": "$s1", "seats": 8, "not_rooms": []}}
{"id": "s4", "tool": "book_room", "input": {"room": "$s2", "day": "$s1"}}
```

**The room that is gone.** A plan is a guess about the world, made at one moment. When a step fails, the steps after it rest on a guess that was wrong. So your code stops, and sends the model two things: what is finished, with results, and what failed, with the error. The model writes a plan for the rest. That is [[re-planning|re-planning]].

<catch-up id="stateless-api">

In this lesson: the planner does not remember its first plan. If you do not send it the finished steps, then for the planner they never happened.

</catch-up>

<predict-q id="p-rest" kind="choice">

The day is Tuesday, a warm lunch for Tuesday is ordered, and booking Birch fails. Another room is free on Tuesday. What should the second plan hold?

- All five steps again, with another room
- Only `book_room`, with another room name
- <span data-correct>`find_room` without Birch, `book_room`, `send_invite`</span>
- Nothing. The job has failed

<div slot="reveal">

**Three steps.** The day and the lunch still hold, so they stay. Doing them again would order a second lunch. The planner does not know the name of the other room, so it has to look first.

If no other room were free on Tuesday, the plan would have to change more: cancel the lunch, take another day, and start from there. A good second plan depends on what is already done.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 450 130" role="img" aria-label="Forget what is done: four lunches. Send done plus the error: a plan for the rest.">
  <text x="12" y="34" font-size="19">"fresh plan, please"</text>
  <path class="ink no" d="M8 29 L190 23"/>
  <text x="206" y="34" font-size="17" class="soft">lunch is ordered again</text>
  <text x="12" y="82" font-size="19">goal + done + failures</text>
  <path class="ink hl" d="M10 91 Q100 98 200 90"/>
  <text x="216" y="82" font-size="17" class="soft">a plan for the rest</text>
</svg>
</figure>

How is this different from its neighbours? In a [workflow](#/l/10-agents/workflow-or-agent) you write the steps, once, for every job. An [orchestrator](#/l/10-agents/pattern-orchestrator) splits a job into parts that do not need each other. A plan has steps that build on each other. And [ReAct](#/l/10-agents/react) decides each step after seeing the last result.

| | One step at a time | Plan first |
|---|---|---|
| Model calls for n actions | n + 1 | 2, plus 1 for each new plan |
| Sees each result before it decides | Yes | No |
| Can be checked before anything happens | One step | The whole job |
| Weak when | The steps are obvious | The next step depends on what you find |

The third row is easy to forget. A plan can be read by code, or by a person, before the first action.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `World(name)`, the office, with `world.use(tool, args)`, which returns a text or raises `ToolError`. `ask_planner(done, failures)` is the stand-in and returns the steps still to do. `TOOLS` lists each tool and what it needs. `CALLS` counts the model calls, and `reset()` empties it.

### Step 1: check the plan before you run it

A plan was written by a model, so it is input. One mistake is new compared with a single tool request: a step can use a result that does not exist yet.

<py-cell id="s1-check" title="Step 1 · three questions for a plan" uses="plan_desk">
<script type="text/x-python" data-part="starter">
def check_plan(plan, done=()):
    problems, known = [], {s["id"] for s in done}      # results we already have
    for step in plan:
        if step["tool"] not in TOOLS:
            problems.append(f"{step['id']}: no tool named {step['tool']}")
        else:
            for name in TOOLS[step["tool"]]["needs"]:
                if ____:                               # this argument is not there
                    problems.append(f"{step['id']}: {name} is missing")
        for value in step["input"].values():
            if isinstance(value, str) and value.startswith("$") and ____:      # "$s2" is the result of s2
                problems.append(f"{step['id']}: {value} is not known yet")
        ____                                           # the steps below may use this one
    return problems

print("the stand-in's plan:", check_plan(ask_planner()))
ours = [{"id": "s1", "tool": "book_room", "input": {"room": "$s2", "day": "Tue"}},      # a bad plan, written by us
        {"id": "s2", "tool": "find_room", "input": {"day": "Tue", "seats": 8}},
        {"id": "s3", "tool": "hire_band", "input": {}}]
for problem in check_plan(ours):
    print(problem)
</script>
<script type="text/x-python" data-part="solution">
def check_plan(plan, done=()):
    problems, known = [], {s["id"] for s in done}      # results we already have
    for step in plan:
        if step["tool"] not in TOOLS:
            problems.append(f"{step['id']}: no tool named {step['tool']}")
        else:
            for name in TOOLS[step["tool"]]["needs"]:
                if name not in step["input"]:          # this argument is not there
                    problems.append(f"{step['id']}: {name} is missing")
        for value in step["input"].values():
            if isinstance(value, str) and value.startswith("$") and value[1:] not in known:      # "$s2" is the result of s2
                problems.append(f"{step['id']}: {value} is not known yet")
        known.add(step["id"])                          # the steps below may use this one
    return problems

print("the stand-in's plan:", check_plan(ask_planner()))
ours = [{"id": "s1", "tool": "book_room", "input": {"room": "$s2", "day": "Tue"}},      # a bad plan, written by us
        {"id": "s2", "tool": "find_room", "input": {"day": "Tue", "seats": 8}},
        {"id": "s3", "tool": "hire_band", "input": {}}]
for problem in check_plan(ours):
    print(problem)
</script>
<script type="text/x-python" data-part="check">
_good = ask_planner()
_p = check_plan(_good)
assert not any("not known" in x for x in _p), f"The stand-in's plan is fine: every $ points to a step above it. Yours says {_p}. After each step, add its id: known.add(step['id']). And take the $ off before you compare: value[1:]."
assert _p == [], f"The stand-in's plan is complete, so the list should be empty. Yours is {_p}. Missing means: name not in step['input']. An empty list, such as not_on, is still there."
_bad = [{"id": "s1", "tool": "book_room", "input": {"room": "$s2", "day": "Tue"}}, {"id": "s2", "tool": "find_room", "input": {"day": "Tue", "seats": 8, "not_rooms": []}}]
assert check_plan(_bad) == ["s1: $s2 is not known yet"], f"Step s1 uses the result of s2, which runs later. That is the one problem here. Yours is {check_plan(_bad)}. Add an id to `known` only after its step was checked."
assert check_plan([{"id": "s2", "tool": "find_room", "input": {"day": "Tue", "seats": 8}}]) == ["s2: not_rooms is missing"], "A find_room without not_rooms should give one problem."
_done = [{"id": "s1", "tool": "first_free_day", "input": {}, "result": "Tue"}]
assert check_plan([{"id": "s2", "tool": "send_invite", "input": {"day": "$s1", "room": "Birch"}}], _done) == [], "A step may use the result of a finished step. Start `known` with the ids in done."
</script>
<div data-hint>The first gap: <code>name not in step["input"]</code>. The second compares without the <code>$</code>: <code>value[1:] not in known</code>.</div>
<div data-hint>The last gap: <code>known.add(step["id"])</code>, once per step, after its own arguments were checked.</div>
</py-cell>

Three problems found in our plan, and no tool has run. With one step at a time you would have found the third step only after the first two had happened.

### Step 2: run it, and stop at the first failure

`fill` puts real results in the place of the placeholders. `execute` adds every finished step to `done` and returns the failure, or `None`.

<py-cell id="s2-run" title="Step 2 · fill, run, stop" uses="plan_desk" needs="s1-check">
<script type="text/x-python" data-part="starter">
def fill(args, done):
    results = {"$" + s["id"]: s["result"] for s in done}               # {"$s1": "Tue", ...}
    return {name: ____ if isinstance(value, str) else value            # the result, or the value as it is
            for name, value in args.items()}

def execute(world, plan, done):
    for step in plan:
        args = fill(step["input"], done)
        try:
            result = world.use(step["tool"], args)
        except ToolError as error:
            return ____                                                # the tool, the input, the error
        done.append({"id": step["id"], "tool": step["tool"], "input": args, "result": result})
    return None

world, done = World("taken"), []
failed = execute(world, ask_planner(), done)
for s in done:
    print(s["id"], s["tool"], s["input"], "->", s["result"])
print("failed:", failed)
print("invitations sent:", len(world.invites))
</script>
<script type="text/x-python" data-part="solution">
def fill(args, done):
    results = {"$" + s["id"]: s["result"] for s in done}               # {"$s1": "Tue", ...}
    return {name: results.get(value, value) if isinstance(value, str) else value      # the result, or the value as it is
            for name, value in args.items()}

def execute(world, plan, done):
    for step in plan:
        args = fill(step["input"], done)
        try:
            result = world.use(step["tool"], args)
        except ToolError as error:
            return {"tool": step["tool"], "input": args, "error": str(error)}      # the tool, the input, the error
        done.append({"id": step["id"], "tool": step["tool"], "input": args, "result": result})
    return None

world, done = World("taken"), []
failed = execute(world, ask_planner(), done)
for s in done:
    print(s["id"], s["tool"], s["input"], "->", s["result"])
print("failed:", failed)
print("invitations sent:", len(world.invites))
</script>
<script type="text/x-python" data-part="check">
_d = [{"id": "s1", "tool": "first_free_day", "input": {}, "result": "Tue"}]
try:
    _f = fill({"day": "$s1", "menu": "warm", "seats": 8}, _d)
except KeyError as e:
    raise AssertionError(f"fill failed on {e}, which is an ordinary value and not a placeholder. Use results.get(value, value): the result if there is one, else the value itself.")
assert _f == {"day": "Tue", "menu": "warm", "seats": 8}, f"$s1 should become Tue, and warm and 8 should stay. Yours is {_f}. Use results.get(value, value)."
_w, _done = World("taken"), []
_x = execute(_w, ask_planner(), _done)
assert isinstance(_x, dict) and {"tool", "input", "error"} <= set(_x), f"When a step fails, return a dictionary with tool, input and error, so that the planner can read it. Yours returned {_x!r}."
assert _x["input"] == {"room": "Birch", "day": "Tue"}, f"Return the filled arguments, args. The planner has to learn that Birch on Tue failed. Yours says {_x['input']}."
assert isinstance(_x["error"], str) and "Birch" in _x["error"], "The error should be the tool's own message, as text: str(error)."
assert _w.invites == [] and len(_done) == 3, "After the failure nothing else may run. Return at once, inside the except."
assert execute(World("calm"), ask_planner(), []) is None, "When every step works, execute returns None. Keep the last line."
</script>
<div data-hint>A dictionary's <code>get</code> takes a second value for the case that the key is missing: <code>results.get(value, value)</code>.</div>
<div data-hint><code>{"tool": step["tool"], "input": args, "error": str(error)}</code>. Use <code>args</code> and not <code>step["input"]</code>, which still holds the placeholders.</div>
</py-cell>

The invitation did not go out. It was in the plan, and its arguments were fine: a day and the name Birch. A runner that logs the error and goes on would have invited eight people to a room that somebody else has.

### Step 3: plan again, for the rest

<py-cell id="s3-replan" title="Step 3 · the loop around both" uses="plan_desk" needs="s1-check,s2-run">
<script type="text/x-python" data-part="starter">
def plan_and_run(world, max_plans=4):
    done, failures = [], []
    for _ in range(max_plans):                    # never plan forever
        plan = ask_planner(____)                  # what is finished, and what went wrong
        if check_plan(plan, done):
            return "stopped: the plan was not valid"
        failed = execute(world, plan, done)
        if ____:
            return ask_writer(done)
        ____                                      # the next planner must read about it
    return f"stopped: {failures[-1]['error']}"

for name in ("calm", "taken", "full"):
    reset()
    world = World(name)
    print(f"{name:6}", plan_and_run(world))
    print("       model calls:", len(CALLS), "  actions:", len(world.log), "  left:", world.state())
</script>
<script type="text/x-python" data-part="solution">
def plan_and_run(world, max_plans=4):
    done, failures = [], []
    for _ in range(max_plans):                    # never plan forever
        plan = ask_planner(done, failures)        # what is finished, and what went wrong
        if check_plan(plan, done):
            return "stopped: the plan was not valid"
        failed = execute(world, plan, done)
        if failed is None:
            return ask_writer(done)
        failures.append(failed)                   # the next planner must read about it
    return f"stopped: {failures[-1]['error']}"

for name in ("calm", "taken", "full"):
    reset()
    world = World(name)
    print(f"{name:6}", plan_and_run(world))
    print("       model calls:", len(CALLS), "  actions:", len(world.log), "  left:", world.state())
</script>
<script type="text/x-python" data-part="check">
reset(); _w = World("calm"); _r = plan_and_run(_w)
assert _r == "The training is on Tue in Birch.", f"In the calm office the first plan works, and the function returns ask_writer(done). Yours returned {_r!r}. The test is: failed is None."
assert len(CALLS) == 2, f"The calm office takes 2 model calls, a plan and an answer. Yours made {len(CALLS)}."
reset(); _w = World("taken"); _r = plan_and_run(_w)
assert len(_w.state()["lunches"]) < 2, f"There are {len(_w.state()['lunches'])} lunches on order: {_w.state()['lunches']}. The planner was not told what is finished, so it planned lunch again. Pass done as well: ask_planner(done, failures)."
assert _r == "The training is on Tue in Cedar.", f"When Birch is taken, the second plan should end in Cedar. Yours returned {_r!r}. Did you add the failure to the list, and pass both lists: ask_planner(done, failures)?"
assert len(CALLS) == 3 and len(_w.log) == 7, f"That run takes 3 model calls and 7 actions. Yours took {len(CALLS)} and {len(_w.log)}."
reset(); _w = World("full"); _r = plan_and_run(_w)
assert _r == "The training is on Thu in Birch." and _w.state()["lunches"] == ["L-2 Thu 160"], f"In the full office the training moves to Thursday, and Tuesday's lunch is cancelled. Yours: {_r!r}, {_w.state()['lunches']}. Keep all failures in the list, not only the last one."
reset(); _w = World("hopeless"); assert plan_and_run(_w).startswith("stopped") and len(CALLS) == 4, "When every booking fails, the loop must end after max_plans plans."
assert len(_w.log) == 12, "A later plan tried a room again that had failed before. Keep all failures in the list, not only the last one: failures.append(failed)."
</script>
<div data-hint>The planner needs both lists: <code>ask_planner(done, failures)</code>. <code>execute</code> returned <code>None</code> when every step worked.</div>
<div data-hint>The last gap: <code>failures.append(failed)</code>. All failures stay in the list, or a later plan tries the same room again.</div>
</py-cell>

Look at `full`. The first plan ended when booking Birch failed, and by then the lunch for Tuesday was ordered. The second plan was to look for another room, and that failed too. The third began by cancelling the lunch, because the finished steps told the planner that there was one.

### Step 4: compare with one step at a time

To be fair, both agents use the same planner. The step-by-step agent asks it before every action and takes one step.

<py-cell id="s4-compare" title="Step 4 · same planner, two ways" uses="plan_desk" needs="s1-check,s2-run,s3-replan">
<script type="text/x-python" data-part="starter">
def step_by_step(world, max_steps=20):
    done, failures = [], []
    for _ in range(max_steps):
        steps = ask_planner(done, failures, first_only=True)      # a list with one step, or empty
        if ____:                                  # nothing left to do: this call is the answer
            return "done"
        failed = ____                             # run that one step
        if failed:
            failures.append(failed)
    return "stopped: too many steps"

print("office    one step at a time       plan first")
for name in ("calm", "taken", "full"):
    row = f"{name:8}"
    for way in (step_by_step, plan_and_run):
        reset()
        way(World(name))
        b = bill()                                # adds up CALLS
        row += f"{b['calls']:4} calls {b['input']:6,} tokens"
    print(row)
</script>
<script type="text/x-python" data-part="solution">
def step_by_step(world, max_steps=20):
    done, failures = [], []
    for _ in range(max_steps):
        steps = ask_planner(done, failures, first_only=True)      # a list with one step, or empty
        if not steps:                             # nothing left to do: this call is the answer
            return "done"
        failed = execute(world, steps, done)      # run that one step
        if failed:
            failures.append(failed)
    return "stopped: too many steps"

print("office    one step at a time       plan first")
for name in ("calm", "taken", "full"):
    row = f"{name:8}"
    for way in (step_by_step, plan_and_run):
        reset()
        way(World(name))
        b = bill()                                # adds up CALLS
        row += f"{b['calls']:4} calls {b['input']:6,} tokens"
    print(row)
</script>
<script type="text/x-python" data-part="check">
reset(); _w = World("calm"); _r = step_by_step(_w)
assert _r == "done", f"The calm office should end with 'done'. Yours ended with {_r!r}. An empty list means that nothing is left: if not steps."
assert _w.state()["invites"] == ["Tue, Birch"], f"The invitation should go out for Tue, Birch. Yours: {_w.state()['invites']}. Run the step with execute(world, steps, done)."
assert len(CALLS) == 6, f"Five actions and an answer are 6 calls. Yours made {len(CALLS)}."
reset(); step_by_step(World("full"))
assert len(CALLS) == 12, f"In the full office it takes 12 calls. Yours made {len(CALLS)}. Keep the failures."
</script>
<div data-hint>An empty list is false in Python: <code>if not steps:</code>.</div>
<div data-hint><code>execute</code> takes a list of steps, and <code>steps</code> is a list with one: <code>execute(world, steps, done)</code>.</div>
</py-cell>

In the calm office: 2 calls against 6, and 573 tokens in against 1,710. In the full office: 4 against 12, and 1,360 against 4,385. The actions were the same each time, in the same order. The saving comes from not asking.

## Break it

<break-it id="b1">

**Experiment 1: start again from nothing.** A step failed, so a colleague throws the old plan and its results away and asks for a fresh one. "Clean state, fewer bugs." The planner still gets the list of failures.

<predict-q id="b1-p" kind="number" answer="4">

Birch is taken on Tuesday, Cedar is free. The limit is four plans. How many lunches are on order when the run ends?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a clean start, with side effects" uses="plan_desk">
<script type="text/x-python" data-part="starter">
def start_again(world, max_plans=4):
    failures = []
    for n in range(max_plans):
        done = []                                 # the bug: what was done is forgotten
        failed = execute(world, ask_planner(done, failures), done)
        if failed is None:
            return ask_writer(done)
        failures.append(failed)
        print("plan", n + 1, "failed:", failed["error"])
    return "stopped"

for way in (start_again, plan_and_run):
    world = World("taken")
    print(way.__name__, "->", way(world), world.state(), "\n")
</script>
</py-cell>

<div slot="why">

**Four lunches, 640 euros, and no room.** Your program's memory was clean. The office was not: an order that went out is still there.

The second damage is less obvious. The error says "Birch, Tuesday". A plan that starts from nothing does not know yet that the day will be Tuesday, so our planner cannot use the error, and it walks into the same wall each time. A real model might be cleverer about the room. It could not know about the lunch, because nobody told it.

You know this from retries: running a job again is safe only when its steps can be repeated without harm. Keep `done`. For a restart after a crash, keep it on disk, as in [Checkpoints](#/l/10-agents/checkpoints-and-resuming).

</div>
</break-it>

<break-it id="b2">

**Experiment 2: nothing fails.** The office where a warm lunch on Tuesday costs 240 euros. The goal says at most 200. Every tool returns a normal result.

<predict-q id="b2-p" kind="number" answer="240">

The agent that plans first arranges the training. How many euros does lunch cost at the end?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a success that should have stopped the plan" uses="plan_desk">
<script type="text/x-python" data-part="starter">
for way in (plan_and_run, step_by_step):
    reset()
    world = World("dear")
    end = way(world)
    print(f"{way.__name__:14}{end}")
    print(f"{'':14}{len(CALLS)} calls, actions: {', '.join(world.log)}")
    print(f"{'':14}lunch: {world.state()['lunches']}\n")
</script>
</py-cell>

<div slot="why">

**240, and the user hears only that the training is on Tuesday in Birch.** The price was in the result of step 3. Nobody read it. Your code looks for errors, and this was not one.

The step-by-step agent read the result before its next decision. It cancelled the order and took a cold lunch for 96 euros. It paid for that with 8 calls instead of 2.

This is the real price of planning first. The model decides before it has seen anything, so whatever a result says later goes unread, unless your code reads it. Go deeper adds that.

</div>
</break-it>

## In real models

The pattern was measured early, on older models. Read the direction, not the size.

- **ReWOO (2023)** has a planner that writes all steps with placeholders, workers that run them, and a solver that writes the answer. On HotpotQA, questions that need several look-ups, its table gives 1,986 tokens per question against 9,795 for ReAct, with 42.4% right against 40.8%. The model was GPT-3.5. The authors credit the design: the reasoning is detached from what the tools return, so the model is not asked again after every step. <claim-tag kind="documented"></claim-tag>
- **It breaks differently.** The authors then made every tool answer "No evidence found." ReAct lost 40.8 points, all it had, and ReWOO 29.2. ReAct also used more tokens than before, and ReWOO slightly fewer.
- **It cannot plan what it cannot foresee.** For the task "put some vase in safe", in a room full of drawers, shelves and cabinets, the paper says the planner "has to enumerate all possible plans". The authors call relying fully on foresight "impractical" there.
- **LLMCompiler (2023)** adds two things: steps that do not need each other run at the same time, and re-planning. For branches that are hard to foresee, the paper says "it may be better to do a recompilation or replanning based on the intermediate results". It reports speedups of up to 3.7 times and up to 6.7 times lower cost than ReAct.

**Can a model plan at all?** A 2024 paper with the title "LLMs Can't Plan" argues that such models "cannot, by themselves, do planning or self-verification", and proposes to pair them with checkers outside the model. That is a position, and models have changed since. The advice costs little either way: `check_plan` is a checker outside the model.

<right-now checked="2026-12-26">

**A product where a person checks the plan.** Claude Code has a plan mode. Its docs: "Plan mode tells Claude to research and propose changes before starting the work." It "reads files, runs shell commands to explore, and writes a plan". You approve it, or keep planning and say what to change. Two details matter for your own design. The plan comes after looking around, so it rests on what is there. And the docs warn that a shell command "that runs during planning can change your files". <claim-tag kind="documented"></claim-tag>

Source: [Claude Code: permission modes](https://code.claude.com/docs/en/permission-modes)

</right-now>

**What to do with this as an engineer**

1. Write down five typical runs of your agent. If the steps are always the same, write a workflow. If they differ but can be foreseen, plan first. If each step depends on the last result, go step by step.
2. Mix them: let the agent look around step by step with tools that only read, then plan the part that changes things.
3. Check the plan in code. Let a person approve it when it holds a step that cannot be undone.
4. Send the finished steps with every new plan, and limit the number of plans.

## Go deeper

### Say what you expect from a step

Experiment 2 needs a test after each step, like an assertion. `execute` in our library takes a function `expect(step, result)`. It returns a sentence when the result breaks the goal, and `None` when all is well. A sentence is treated like a failure: stop, and plan again.

<py-cell id="d1-expect" title="Exercise · a result can be wrong without an error" uses="plan_desk">
<script type="text/x-python" data-part="starter">
def expect(step, result):
    """A sentence when the result breaks the goal, else None."""
    if step["tool"] == ____:
        euros = int(result.split()[2])            # "L-1 for 240 euros"
        if ____:                                  # BUDGET is 200, and exactly 200 is allowed
            return f"lunch costs {euros} euros and may cost {BUDGET}"
    return None

for name in ("calm", "dear"):
    reset()
    world = World(name)
    print(name, "->", plan_and_run(world, expect=expect), len(CALLS), "calls,", world.state()["lunches"])
</script>
<script type="text/x-python" data-part="solution">
def expect(step, result):
    """A sentence when the result breaks the goal, else None."""
    if step["tool"] == "order_lunch":
        euros = int(result.split()[2])            # "L-1 for 240 euros"
        if euros > BUDGET:                        # BUDGET is 200, and exactly 200 is allowed
            return f"lunch costs {euros} euros and may cost {BUDGET}"
    return None

for name in ("calm", "dear"):
    reset()
    world = World(name)
    print(name, "->", plan_and_run(world, expect=expect), len(CALLS), "calls,", world.state()["lunches"])
</script>
<script type="text/x-python" data-part="check">
_s = {"id": "s3", "tool": "order_lunch", "input": {}}
assert expect(_s, "L-1 for 240 euros"), "240 euros is over the limit, so expect should return a sentence. Check the tool's name, order_lunch, and compare euros with BUDGET."
assert expect(_s, "L-1 for 200 euros") is None, "The goal says at most 200, so exactly 200 is fine. Use > and not >=."
assert expect(_s, "L-1 for 160 euros") is None, "160 euros is fine. Return None."
assert expect({"id": "s1", "tool": "first_free_day", "input": {}}, "Tue") is None, "Only the lunch is tested here. For other tools return None."
reset(); _w = World("dear"); plan_and_run(_w, expect=expect)
assert _w.state()["lunches"] == ["L-2 Tue 96"] and len(CALLS) == 3, f"In the dear office the run should end with one cold lunch for 96 euros after 3 calls. Yours: {_w.state()['lunches']}, {len(CALLS)} calls."
</script>
<div data-hint>The tool is <code>"order_lunch"</code>. The test is <code>euros > BUDGET</code>.</div>
</py-cell>

Three calls, and the same lunch as the step-by-step agent, which needed eight. One detail is easy to get wrong: the step that disappoints goes into `done` as well as into the failures. The lunch was ordered, even if it was the wrong one, and the new plan has to cancel it.

The limit of this: you can only test what you thought of. A model that reads every result can notice a surprise nobody listed. Where surprises are common, that is worth the calls.

### Order the steps by regret

The stand-in's plan orders lunch before it books the room. Nothing in the placeholders forbids that. But booking is the step most likely to fail, and lunch depends on it, because without a room there is no training on that day.

<py-cell id="d2-order" title="Lunch before or after the booking" uses="plan_desk">
<script type="text/x-python" data-part="starter">
for name in ("calm", "taken", "full", "hopeless"):
    for lunch_last in (False, True):              # True: order lunch after the room is booked
        world = World(name)
        end = plan_and_run(world, lunch_last=lunch_last)
        print(f"{name:9}{'booking first' if lunch_last else 'lunch first':14}{len(world.log):3} actions   lunches: {world.state()['lunches']}   {end[:34]}")
</script>
</py-cell>

In the full office the better order saves two actions: a lunch that is ordered and then cancelled. The hopeless office shows more. With lunch first, the run gives up and leaves a lunch for Thursday on order, with no training. With the booking first, nothing is left behind.

<figure class="hand-note">
<svg viewBox="0 0 450 80" role="img" aria-label="Order: look, then what may fail, then what cannot be undone.">
  <text x="12" y="38" font-size="19">look</text>
  <path class="ink" d="M58 32 L88 32 M78 25 L90 32 L78 39"/>
  <text x="100" y="38" font-size="19">what may fail</text>
  <path class="ink" d="M222 32 L252 32 M242 25 L254 32 L242 39"/>
  <text x="264" y="38" font-size="17.5">what cannot be undone</text>
  <path class="ink hl" d="M262 47 Q350 54 440 46"/>
</svg>
</figure>

Two rules follow. Put steps that can fail before steps that are hard to undo. And when a run gives up, that is a state to handle: read `done`, and undo or report what is still standing. Databases call the steps that undo earlier ones *compensating actions*, and the whole scheme a saga. The comparison stops where an action cannot be undone. An email stays sent.

### What can run at the same time

Placeholders tell you which steps wait for which. The room and the lunch both need the day, and they do not need each other. So they can start together. Suppose the actions take these seconds: day 4, room 2, lunch 4, booking 3, invitation 1. One after another that is 14.

Write `finish_times`. A step starts when the last of the results it uses is ready.

<py-cell id="d3-parallel" title="Exercise · the longest path decides" uses="plan_desk">
<script type="text/x-python" data-part="starter">
def finish_times(plan, seconds):
    ready = {}                                    # step id -> the second at which its result is there
    for step in plan:
        waits_for = [ready[v[1:]] for v in step["input"].values() if isinstance(v, str) and v.startswith("$")]
        start = ____                              # 0 when it waits for nothing
        ready[step["id"]] = ____
    return ready

plan = ask_planner()
times = finish_times(plan, SECONDS)
for step in plan:
    print(f"{step['id']}  {step['tool']:16} done at {times[step['id']]:2} s")
print("one after another:", sum(SECONDS[s["tool"]] for s in plan), "s, together:", max(times.values()), "s")
</script>
<script type="text/x-python" data-part="solution">
def finish_times(plan, seconds):
    ready = {}                                    # step id -> the second at which its result is there
    for step in plan:
        waits_for = [ready[v[1:]] for v in step["input"].values() if isinstance(v, str) and v.startswith("$")]
        start = max(waits_for, default=0)         # 0 when it waits for nothing
        ready[step["id"]] = start + seconds[step["tool"]]
    return ready

plan = ask_planner()
times = finish_times(plan, SECONDS)
for step in plan:
    print(f"{step['id']}  {step['tool']:16} done at {times[step['id']]:2} s")
print("one after another:", sum(SECONDS[s["tool"]] for s in plan), "s, together:", max(times.values()), "s")
</script>
<script type="text/x-python" data-part="check">
_t = finish_times(ask_planner(), SECONDS)
assert _t["s1"] == 4, f"The first step waits for nothing, so it is done after its own 4 seconds. Yours says {_t['s1']}. max(waits_for, default=0) gives 0 for an empty list."
assert _t["s3"] == 8, f"Lunch waits for the day (4) and takes 4, so it is ready at 8. Yours says {_t['s3']}. It does not wait for the room."
assert _t["s4"] == 9, f"The booking uses the day (ready at 4) and the room (ready at 6). It starts at 6 and is done at 9. Yours says {_t['s4']}. Take the max of what it waits for, not the sum and not the min."
assert finish_times([{"id": "s1", "tool": "a", "input": {}}, {"id": "s2", "tool": "b", "input": {"x": 1}}], {"a": 2, "b": 3}) == {"s1": 2, "s2": 3}, "Two steps that use nothing start together at 0."
</script>
<div data-hint>A step can start when the last thing it needs is ready: <code>max(waits_for, default=0)</code>.</div>
<div data-hint>It is done after its own time on top: <code>start + seconds[step["tool"]]</code>.</div>
</py-cell>

9 seconds instead of 14. The chain that decides, day, room, booking, is called the *critical path*. Making lunch faster would not help.

Now read the last two lines again. The invitation is out at 7 seconds, and the booking is done at 9. If the booking then fails, eight people have an invitation to a room you do not have. The order of the list had protected you, and the parallel run threw it away.

Placeholders show which **data** a step needs. The invitation needs the room's name, and that is known at 6. They do not show that it makes sense only if the booking worked. Write that down as well, in a field such as `"after": ["s4"]`, and have your check demand it for everything that cannot be undone.

### How much new plan?

| On failure | Good when | Risk |
|---|---|---|
| Try the same step again | The error is temporary, such as a timeout | Useless for "already booked" |
| Change one step | The error names the fix | Later steps may rest on the old value |
| **Plan the rest again** | The usual choice | One more model call |
| Ask a person | The goal itself cannot be met | They wait |

Try them from the top. A timeout is not news about the world, so do not spend a plan on it. [Rate limits and timeouts](#/l/12-production/rate-limits-and-timeouts) covers retries.

Three plans with the same error mean that the planner cannot use what you send it, as in experiment 1.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Orders or emails appear twice after a failure | The new plan was made without the finished steps | Print what `ask_planner` was sent |
| A tool receives the text `$s2` | A placeholder that was never filled, often inside a longer string or a list | Search tool arguments for `$s`. Our `fill` handles whole values only |
| Every new plan hits the same error | Only the last failure is sent, or the arguments of the failed step are missing | Log the failures with their filled input |
| The run "succeeded" and the goal is not met | No step failed, and nobody read the results | Test the end state against the goal, in code |

### In production

- **Log the plan as its own record**: its number in the run, its steps, and why the last one ended. New plans per run is the number to watch. If most runs need two or more, planning first is not buying much.
- **Give the cost of a plan a place in your comparison.** We counted calls. Your model may think longer over a whole plan than over one step, and output tokens cost more than input. Measure the bill per finished job.
- **Freeze what was approved.** If a person approved a plan, a new plan needs approval again, at least for the steps that change something.
- **Test the runner without a model.** Failures at each step, bad plans and the limit are all plain unit tests.

### Harder exercises

1. Write `undo(world, done)`, called when the run gives up. For each finished step that has an opposite, run it, last step first. Try it in the office `hopeless`.
2. Extend `check_plan` with a rule: no `order_lunch` before a `book_room` in the same plan. Send the problem back to the planner as a failure. What does our stand-in do with it, and what would you need from a model?
3. Let a plan hold a choice: "if s3 costs over 200, run s6 instead". Which of the five offices no longer needs a second plan?

### Interview questions

**When would you have an agent plan first?**
When the steps can be foreseen from the request but differ from job to job. If they never differ, I write a workflow. If each step depends on what the last one found, I go step by step. I also plan first when someone has to approve the job before it starts.

**A step in the middle of a plan fails. What do you do?**
Stop, because the later steps rest on it. Retry if the error is temporary. Otherwise send the planner the goal, the finished steps with results, and all failures with their arguments, and ask for the rest. The number of plans has a limit.

**Your agent gives up after four plans. What is left to do?**
Look at what was really done. Undo what can be undone, and tell the user about the rest. Giving up is a result with side effects.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An agent needs seven actions and nothing fails. How many model calls with one step at a time, and with a plan first? What does the second one give up?

<div slot="answer">

8 and 2: seven decisions and an answer, against one plan and an answer. Planning first gives up seeing each result before the next decision.

</div>
</recall-q>
<recall-q id="r2">

A step fails. What do you send to the planner, and what happens if you leave out the finished steps?

<div slot="answer">

The goal, the finished steps with their results, and every failure with its filled arguments and its error. Without the finished steps the new plan does them again. In the lesson that ordered four lunches.

</div>
</recall-q>
<recall-q id="r3">

Every step of a plan succeeded and the goal was missed. How, and what do you add?

<div slot="answer">

A result was wrong without being an error, such as a lunch over the budget. The code only watched for errors. Add a test on the results that matter and treat a broken one like a failure: stop and plan the rest again.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="rewoo-paper,llmcompiler-paper,kambhampati-llm-modulo,claude-code-permission-modes,berkeley-llm-agents-f24"></res-list>
