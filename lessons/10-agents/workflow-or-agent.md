---
id: 10-agents/workflow-or-agent
title: When a plain workflow beats an agent
build: One refund desk, three times. As fixed code with one question for the model, as an agent that picks every step, and as a router that uses both. Then a fair comparison over 20 runs: success, cost, and how much both move.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "eval-basics", "token-pricing"]
widget: workflow-or-agent
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
  - Yao et al. 2024, τ-bench | https://arxiv.org/abs/2406.12045 | 2024-06-17
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
---

You can now build an [agent](#/l/10-agents/the-loop) and stop it [safely](#/l/10-agents/stopping-safely). The next question comes up in every design review: does this job need one? You will build the same job as fixed code and as an agent, run both many times, and learn to read the result without fooling yourself.

### What runs on this page

- **The refund desk is made up**: 40 messages, their orders and a policy, all ours.
- **The model is a stand-in, and a very simple one.** It reads nothing. Our script hands it the right next step and one wrong step, and a dice roll picks. We set how often it picks the wrong one: 4% to begin with.
- **So the numbers are not a finding about real models.** They follow from settings that you can change. What you take away is the method: what to count, how often to run, and how to compare.

## Predict

An agent works through a task in 10 steps. At each step the model decides what to do next, and each decision is right 95% of the time. One wrong decision spoils the task.

<predict-q id="p-ten" kind="number" answer="60" tolerance="4">

In how many of 100 tasks does everything go right?

<div slot="reveal">

**About 60.** All ten decisions must be right: 0.95 × 0.95 × … ten times is 0.599.

You know this from services. Ten calls in a row, each up 95% of the time, give a request that works 60% of the time. The comparison is not perfect: a failed call says so, and a wrong decision usually looks like a right one. A real agent also notices and repairs some of its mistakes. Here we assume it does not.

</div>
</predict-q>

## Play

Three systems handle the same 40 refund messages, 20 times each. In 34 messages the customer gives one order number. The other 6 are unusual: no number, or two.

1. Read the three rows. Which system is right most often? Which one makes the fewest wrong refunds?
2. Set **unusual messages** to 0. What does the agent add now? Then set it to 30.
3. Set the error to 1%. How much of the agent's gap is left?

<desk-compare id="desks"></desk-compare>

The player takes one message through both systems. Press **Find a run where the agent is wrong** first, and look for the turn where it happens.

<flow-player flow="two-desks" input-from="#desks" title="One message, two systems"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Workflow: code picks the steps, the model answers one question inside. Agent: the model picks every step. Count the model's decisions.">
  <text x="14" y="32" font-size="20">workflow</text>
  <text x="28" y="58" font-size="16">code, code, model?, code</text>
  <text x="28" y="80" font-size="16" class="soft">1 decision by the model</text>
  <text x="14" y="126" font-size="20">agent</text>
  <text x="28" y="152" font-size="16">model? model? model?</text>
  <text x="28" y="174" font-size="16" class="soft">1 decision per turn</text>
  <text x="14" y="220" font-size="20">count the "?"</text>
  <path class="ink hl" d="M12 229 Q70 236 134 228"/>
</svg>
</figure>

Anthropic draws the line by asking who picks the next step:

- A **[[workflow]]**: "systems where LLMs and tools are orchestrated through predefined code paths".
- An **[[agent]]**: "systems where LLMs dynamically direct their own processes and tool usage".

A workflow can still call a model. Ours asks it one narrow question: was the item damaged, or did the customer change their mind? Code does the rest.

| Step | Workflow | Agent |
|---|---|---|
| Find the order number | code | the model asks for `get_order` |
| Why does the customer want a refund? | **the model** | part of the next decision |
| Refund or decline? | code, from the policy | **the model** |
| Finished? | code | **the model** |

<catch-up id="agent-loop">

In this lesson: a usual message takes the agent three turns. It looks up the order, refunds or declines, and says it is finished.

</catch-up>

Now count the model's decisions. If each is wrong with chance *e*, then *n* of them are all right with chance (1 − *e*)ⁿ. With *e* = 4% and three turns: 0.96 × 0.96 × 0.96 = 0.885.

<predict-q id="p-five" kind="number" answer="82" tolerance="2">

A message with two orders takes the agent five turns. What percentage of those does it get right?

<div slot="reveal">

**About 82%.** 0.96 five times is 0.815. The longer the path, the more chances to leave it.

</div>
</predict-q>

So why use an agent at all? Because the workflow has a path for one kind of message only. A message without an order number stops it. The agent can search by the sender's email address, which comes with every message (`ticket["email"]`), a step that nobody wrote into the sequence.

<figure class="hand-note">
<svg viewBox="0 0 440 142" role="img" aria-label="Workflow: fails where nobody wrote a path. Agent: fails anywhere, a little. Handing over to a person is not the same as being wrong.">
  <text x="12" y="34" font-size="19">workflow: stops where no path was written</text>
  <text x="12" y="68" font-size="19">agent: can go wrong anywhere, a little</text>
  <path class="ink hl" d="M10 77 Q160 84 330 76"/>
  <text x="12" y="112" font-size="17" class="soft">"a person takes this one" is a third result.</text>
  <text x="12" y="132" font-size="17" class="soft">it is not right, and it is not wrong</text>
</svg>
</figure>

That gives three results to count, not two: **right**, **wrong**, and **handed to a person**.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `TICKETS` (40 messages), `ORDERS`, `order_ids(text)`, `policy(days, reason)`, and `StandIn(error, seed)`, the dice in place of a model. The policy refunds a damaged item up to 90 days after delivery, and a change of mind up to 30. A system is a function that takes a ticket and a model. It returns a list of actions such as `[("refund", "A1000")]`, or `None` for "a person takes this one".

### Step 1: the workflow

<py-cell id="s1-workflow" title="Step 1 · code picks the steps" uses="two_desks">
<script type="text/x-python" data-part="starter">
def workflow(ticket, model):
    ids = order_ids(ticket["text"])            # every order number in the message
    if ____:                                   # not exactly one number: no path was written for this
        return None                            # a person takes it
    days = ORDERS[ids[0]]["days"]
    reason = model.reason(ticket)              # the only question for the model
    return [(____, ids[0])]                    # refund or decline? Ask the policy

for n in (1, 7, 14):
    ticket = TICKETS[n - 1]
    print(ticket["text"])
    print("   ->", workflow(ticket, StandIn(error=0, seed=1)))
</script>
<script type="text/x-python" data-part="solution">
def workflow(ticket, model):
    ids = order_ids(ticket["text"])            # every order number in the message
    if len(ids) != 1:                          # not exactly one number: no path was written for this
        return None                            # a person takes it
    days = ORDERS[ids[0]]["days"]
    reason = model.reason(ticket)              # the only question for the model
    return [(policy(days, reason), ids[0])]    # refund or decline? Ask the policy

for n in (1, 7, 14):
    ticket = TICKETS[n - 1]
    print(ticket["text"])
    print("   ->", workflow(ticket, StandIn(error=0, seed=1)))
</script>
<script type="text/x-python" data-part="check">
def _try(n):
    try:
        return workflow(TICKETS[n - 1], StandIn(0, 1))
    except IndexError:
        raise AssertionError(f"Message {n} has no order number, and ids[0] failed. Test the length of the list first: len(ids) != 1.")
assert _try(7) is None, f"Message 7 names no order, so a person should take it: return None. Yours returned {_try(7)}."
assert _try(14) is None, f"Message 14 names two orders. Handling only the first would leave the customer with half an answer and no error anywhere. Yours returned {_try(14)}. Test for exactly one: len(ids) != 1."
assert _try(1) == [("refund", "A1000")], f"Message 1: delivered 5 days ago and damaged, so the policy says refund A1000. Yours returned {_try(1)}. The first gap must be true only when there is NOT exactly one number, and the second is policy(days, reason)."
_bad = [t["n"] for t in TICKETS if t["kind"] == "usual" and workflow(t, StandIn(0, 1)) != t["wants"]]
assert not _bad, f"With a stand-in that is never wrong, every usual message should come out right. Yours is wrong on messages {_bad[:5]}. Do not write 'refund' yourself: policy(days, reason) decides."
</script>
<div data-hint>The list <code>ids</code> must hold exactly one number. The test for "it does not" is <code>len(ids) != 1</code>.</div>
<div data-hint><code>policy(days, reason)</code> returns the text <code>"refund"</code> or <code>"decline"</code>.</div>
</py-cell>

The first `if` is the most important line. A workflow is safe when it knows which messages it was written for.

### Step 2: the agent

The same tools, but now the stand-in picks the step. `model.next_step(ticket, history)` returns a pair such as `("get_order", "A1000")`. When it wants to stop it returns `("finish", "")`.

<py-cell id="s2-agent" title="Step 2 · the model picks the steps" uses="two_desks">
<script type="text/x-python" data-part="starter">
def agent(ticket, model, max_turns=8):
    history = []                                          # pairs: (step, result)
    for _ in range(max_turns):
        step = ____                                       # ask the model, and show it the history
        if step[0] == "finish":
            break
        history.append((step, ____))                      # our code runs the tool
    return [step for step, result in history if step[0] in ("refund", "decline")]

for n in (1, 7, 14):
    model = StandIn(error=0, seed=1)
    print(TICKETS[n - 1]["kind"], "->", agent(TICKETS[n - 1], model), " decisions:", model.calls)
</script>
<script type="text/x-python" data-part="solution">
def agent(ticket, model, max_turns=8):
    history = []                                          # pairs: (step, result)
    for _ in range(max_turns):
        step = model.next_step(ticket, history)           # ask the model, and show it the history
        if step[0] == "finish":
            break
        history.append((step, run_tool(step)))            # our code runs the tool
    return [step for step, result in history if step[0] in ("refund", "decline")]

for n in (1, 7, 14):
    model = StandIn(error=0, seed=1)
    print(TICKETS[n - 1]["kind"], "->", agent(TICKETS[n - 1], model), " decisions:", model.calls)
</script>
<script type="text/x-python" data-part="check">
_m = StandIn(0, 1)
_got = agent(TICKETS[0], _m)
assert _m.calls != 8, f"The agent used all 8 turns on message 1. Does the model see what has happened? Pass the history: model.next_step(ticket, history)."
assert _got == [("refund", "A1000")] and _m.calls == 3, f"Message 1 should take 3 decisions and end in one refund of A1000. Yours took {_m.calls} and did {_got}."
_m = StandIn(0, 1)
try:
    _got = agent(TICKETS[6], _m)
except TypeError as e:
    raise AssertionError(f"Message 7 names no order, so the agent searches by email and needs the search's result. Python said: {e}. The second gap must run the tool: run_tool(step).")
assert _got == TICKETS[6]["wants"] and _m.calls == 4, f"Message 7 should take 4 decisions: find_orders, get_order, refund, finish. Yours took {_m.calls} and did {_got}. The second gap is the tool's result: run_tool(step)."
assert agent(TICKETS[13], StandIn(0, 1)) == TICKETS[13]["wants"], "Message 14 names two orders and needs two actions."
</script>
<div data-hint>The first gap is <code>model.next_step(ticket, history)</code>.</div>
<div data-hint>The second gap is <code>run_tool(step)</code>. It returns what the tool found, and the next decision depends on it.</div>
</py-cell>

This agent handles all three kinds of message, and nobody wrote a path for them. The price is on the right: 3, 4 and 5 decisions.

### Step 3: score it, twenty times

The stand-in was perfect until now. From here on, 4% of its decisions are wrong, so one run proves little. `one_run` sends all 40 messages through a system. You write the grade and the report.

<py-cell id="s3-score" title="Step 3 · three results, twenty runs" uses="two_desks">
<script type="text/x-python" data-part="starter">
def grade(ticket, done):
    if ____:                                   # nobody acted: a person has it
        return "person"
    return "right" if sorted(done) == sorted(ticket["wants"]) else "wrong"

def report(results):
    rights = [r["right"] for r in results]     # one number for each run
    return {"mean": ____, "low": min(rights), "high": max(rights)}

for system in (workflow, agent):
    results = many_runs(system, TICKETS, runs=20, error=0.04)
    s = summary(results)
    print(f"{system.__name__:9} right {report(results)}  wrong {s['wrong']:.2f}  person {s['person']:.0f}"
          f"  decisions {s['calls']:.2f}  ${s['per_1000']:.3f} per 1,000")
</script>
<script type="text/x-python" data-part="solution">
def grade(ticket, done):
    if done is None:                           # nobody acted: a person has it
        return "person"
    return "right" if sorted(done) == sorted(ticket["wants"]) else "wrong"

def report(results):
    rights = [r["right"] for r in results]     # one number for each run
    return {"mean": sum(rights) / len(rights), "low": min(rights), "high": max(rights)}

for system in (workflow, agent):
    results = many_runs(system, TICKETS, runs=20, error=0.04)
    s = summary(results)
    print(f"{system.__name__:9} right {report(results)}  wrong {s['wrong']:.2f}  person {s['person']:.0f}"
          f"  decisions {s['calls']:.2f}  ${s['per_1000']:.3f} per 1,000")
</script>
<script type="text/x-python" data-part="check">
_t = TICKETS[0]
assert grade(_t, None) == "person", "None means that a person has the message. grade should say 'person'."
assert grade(_t, []) == "wrong", "An empty list is a system that finished and did nothing. The customer waits, and nobody knows. That is wrong, not 'person'. Test `done is None`, not `not done`."
assert grade(_t, _t["wants"] * 2) == "wrong", "Two refunds for one order are wrong. Keep the comparison of the whole lists."
assert grade(_t, _t["wants"]) == "right", "The wanted actions, exactly, are right."
_r = report([{"right": 30}, {"right": 37}, {"right": 38}])
assert _r["mean"] == 35, f"For runs with 30, 37 and 38 right, the mean is 105 / 3 = 35. Yours is {_r['mean']}. Divide the sum by the number of runs, not by 40."
assert (_r["low"], _r["high"]) == (30, 38), "Keep the lowest and the highest run."
</script>
<div data-hint>A system returns <code>None</code> when a person takes the message. The test is <code>done is None</code>.</div>
<div data-hint>The mean is <code>sum(rights) / len(rights)</code>.</div>
</py-cell>

| | Right, of 40 | Lowest and highest run | Wrong | To a person | Cost of 1,000 messages |
|---|---|---|---|---|---|
| Workflow | 33.45 | 32 to 34 | 0.55 | 6 | $0.034 |
| Agent | 34.80 | 31 to 38 | 5.20 | 0 | $0.451 |

Who won? The agent, if you count right answers. The workflow, if you count wrong refunds: about a tenth as many, for about a thirteenth of the money. And the same agent scored 31 in one run and 38 in another, with nothing changed but the dice.

The token counts behind the costs are our assumptions. The prices are real, and are in the box further down.

### Step 4: use both

The workflow already knows when it is out of its depth. Send only those messages to the agent. This is a [[router]].

<py-cell id="s4-router" title="Step 4 · the cheap path first" uses="two_desks">
<script type="text/x-python" data-part="starter">
def router(ticket, model):
    done = workflow(ticket, model)
    if ____:                                   # the workflow gave this message up
        done = ____
    return done

for system in (workflow, agent, router):
    s = summary(many_runs(system, TICKETS))
    print(f"{system.__name__:9} right {s['right']:.2f} ({s['low']} to {s['high']})  wrong {s['wrong']:.2f}"
          f"  person {s['person']:.0f}  ${s['per_1000']:.3f} per 1,000")
</script>
<script type="text/x-python" data-part="solution">
def router(ticket, model):
    done = workflow(ticket, model)
    if done is None:                           # the workflow gave this message up
        done = agent(ticket, model)
    return done

for system in (workflow, agent, router):
    s = summary(many_runs(system, TICKETS))
    print(f"{system.__name__:9} right {s['right']:.2f} ({s['low']} to {s['high']})  wrong {s['wrong']:.2f}"
          f"  person {s['person']:.0f}  ${s['per_1000']:.3f} per 1,000")
</script>
<script type="text/x-python" data-part="check">
_m = StandIn(0, 1)
assert router(TICKETS[0], _m) == [("refund", "A1000")], "Message 1 is a usual one. The workflow's answer should come back unchanged."
assert _m.calls == 1, f"A usual message should cost one decision. Yours cost {_m.calls}, so the agent ran as well. Call it only when the workflow returned None: if done is None."
_m = StandIn(0, 1)
_got = router(TICKETS[6], _m)
assert _got is not None, "Message 7 has no order number. The workflow returns None, and then the agent should take it: done = agent(ticket, model)."
assert _got == TICKETS[6]["wants"] and _m.calls == 4, f"Message 7 should be solved by the agent in 4 decisions. Yours: {_got}, {_m.calls} decisions."
</script>
<div data-hint>The workflow gives a message up by returning <code>None</code>.</div>
<div data-hint>The second gap is <code>agent(ticket, model)</code>.</div>
</py-cell>

38 right of 40, 2 wrong, at $0.135. The freedom to choose steps is now spent only where it is needed: on 6 messages of 40.

## Break it

<break-it id="b1">

**Experiment 1: the traffic changes.** A new checkout page hides the order number. Now 24 of 40 messages are unusual.

<predict-q id="b1-p" kind="choice">

The router was 3.2 messages ahead of the agent. What happens to its lead?

- It grows
- <span data-correct>It shrinks to about half</span>
- It turns into a loss

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 6 unusual messages, then 24" uses="two_desks">
<script type="text/x-python" data-part="starter">
for unusual in (6, 24):
    tickets = make_tickets(unusual)
    print(unusual, "of 40 are unusual")
    for system in (workflow, agent, router):
        s = summary(many_runs(system, tickets))
        print(f"   {system.__name__:9} right {s['right']:5.2f}  wrong {s['wrong']:.2f}  person {s['person']:2.0f}  ${s['per_1000']:.3f}")
</script>
</py-cell>

<div slot="why">

**It shrinks**, from 3.2 to 1.65. The router now sends most messages down the agent's path, so it behaves more like the agent. The workflow alone gets 15.7 right and hands 24 to people.

No code changed, and the best design did. So measure the share of usual messages, and watch it in production, like a cache's hit rate. The comparison stops here: a cache miss costs time, while a miss here also costs accuracy.

There is a second lesson. When one unusual kind becomes common, write a path for it. "No number, one order under this email" is three lines of code.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: decide from one run.** Over many runs the agent gets more messages right than the workflow, about 35 against 33.5. You are in a hurry, and run each of them once.

<predict-q id="b2-p" kind="number" answer="32" tolerance="8">

In how many of 100 such comparisons does the agent *not* come out ahead?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one run each" uses="two_desks">
<script type="text/x-python" data-part="starter">
workflows = [r["right"] for r in many_runs(workflow, TICKETS)]
agents = [r["right"] for r in many_runs(agent, TICKETS)]
print("workflow:", sorted(workflows))
print("agent:   ", sorted(agents))

pairs = [(w, a) for w in workflows for a in agents]          # every run of one against every run of the other
print("pairs:", len(pairs), "  agent not ahead:", sum(w >= a for w, a in pairs))
</script>
</py-cell>

<div slot="why">

**About 32 of 100**: 127 of the 400 pairs. One run of each would send you the wrong way, or show a tie, in nearly a third of the cases.

The workflow's runs are close together and the agent's are spread out. A single number hides that. Report the average with the lowest and highest run, and run the system with the bigger spread more often. [Just enough statistics](#/l/11-evals/just-enough-statistics) turns the spread into an error bar.

</div>
</break-it>

## In real models

What we expect to last:

- **Start simple.** Anthropic: "we recommend finding the simplest solution possible, and only increasing complexity when needed. This might mean not building agentic systems at all."
- **Each has its place.** The same post: "workflows offer predictability and consistency for well-defined tasks, whereas agents are the better option when flexibility and model-driven decision-making are needed at scale."
- **The test for an agent** is a job "where it's difficult or impossible to predict the required number of steps, and where you can't hardcode a fixed path".
- **Autonomy has a price.** It "means higher costs, and the potential for compounding errors".
- **More complexity has to earn its place**: add it "only when it demonstrably improves outcomes". This lesson is about that word, demonstrably.

<right-now checked="2026-12-26">

**What has been published about cost and consistency.** <claim-tag kind="documented"></claim-tag>

- **Cost.** Anthropic, about its own data in June 2025: "agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats". That compares agents with chat, not with workflows.
- **Consistency.** The τ-bench paper from June 2024 measured agents that serve simulated customers. The best agents of that time, "like gpt-4o", solved fewer than 50% of the tasks, and in the shop part fewer than 25% of the tasks were solved in all of 8 tries. Those models are old. The way of measuring is what to keep.
- **Prices used on this page.** Claude Haiku 5.5: $0.10 per million input tokens and $0.50 per million output tokens, for prompts up to 100,000 tokens.

Sources: [Anthropic: multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) · [τ-bench](https://arxiv.org/abs/2406.12045) · [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing)

</right-now>

We found no public measurement that runs one task both ways on a current model, so we claim none. Yours will be the one that counts: your messages, your model, both designs.

**What to do with this as an engineer**

1. Write down the steps of the task. If you can write them all, write them as code.
2. Give the model the questions that code cannot answer, one narrow question at a time.
3. Make the workflow say "not mine". Decide who takes those messages: a person or an agent.
4. Compare designs over many runs. Report right, wrong and handed over, plus the spread and the cost.
5. Watch the share of unusual messages. When one kind grows, give it a path of its own.

## Go deeper

### The numbers without a simulation

You ran 800 messages to learn that the agent gets 34.8 of 40 right. A formula says it too. A usual message takes 3 turns, one without a number takes 4, one with two orders takes 5.

The formula also runs backwards, and that direction is the useful one: *how good must each decision be, if the whole task has to work 95% of the time?* From (1 − *e*)ⁿ = target it follows that *e* = 1 − target^(1/*n*).

<py-cell id="d1-formula" title="Exercise · forwards and backwards" uses="two_desks">
<script type="text/x-python" data-part="starter">
TURNS = {"usual": 3, "no number": 4, "two orders": 5}

def expected_right(tickets, error):
    """How many of these messages the agent gets right, on average over many runs."""
    return sum(____ for t in tickets)                    # the chance that every turn of this message is right

def allowed_error(target, n):
    """How often one decision may be wrong, if n in a row must all be right with chance target."""
    return ____

print("formula:", round(expected_right(TICKETS, 0.04), 2),
      "  2,000 runs:", round(summary(many_runs(agent, TICKETS, 2000))["right"], 2))
for n in (1, 3, 10, 30):
    print(f"{n:3} decisions, 95% wanted: each may be wrong {allowed_error(0.95, n):.2%} of the time")
</script>
<script type="text/x-python" data-part="solution">
TURNS = {"usual": 3, "no number": 4, "two orders": 5}

def expected_right(tickets, error):
    """How many of these messages the agent gets right, on average over many runs."""
    return sum((1 - error) ** TURNS[t["kind"]] for t in tickets)     # the chance that every turn is right

def allowed_error(target, n):
    """How often one decision may be wrong, if n in a row must all be right with chance target."""
    return 1 - target ** (1 / n)

print("formula:", round(expected_right(TICKETS, 0.04), 2),
      "  2,000 runs:", round(summary(many_runs(agent, TICKETS, 2000))["right"], 2))
for n in (1, 3, 10, 30):
    print(f"{n:3} decisions, 95% wanted: each may be wrong {allowed_error(0.95, n):.2%} of the time")
</script>
<script type="text/x-python" data-part="check">
_e = expected_right(TICKETS, 0.04)
assert abs(_e - 35.0768) < 0.01, f"34 messages with 3 turns, 3 with 4 and 3 with 5 give 34 x 0.96^3 + 3 x 0.96^4 + 3 x 0.96^5 = 35.08. Yours is {_e:.2f}. The chance for one message is (1 - error) ** TURNS[t['kind']]. (1 - error * turns is close, and too low.)"
_a = allowed_error(0.95, 10)
assert abs(_a - 0.0051162) < 1e-5, f"For 10 decisions and 95%, each may be wrong 0.51% of the time. Yours says {_a:.4f}. Solve (1 - e) ** n = target: take the n-th root, target ** (1 / n), and subtract it from 1. (Dividing 5% by 10 gives 0.50%, which is only close.)"
assert abs((1 - allowed_error(0.8, 7)) ** 7 - 0.8) < 1e-9, "Put your answer back into the formula: (1 - e) ** n should give the target again."
</script>
<div data-hint>One message is right with chance <code>(1 - error) ** TURNS[t["kind"]]</code>. Add these up.</div>
<div data-hint>The n-th root in Python is <code>target ** (1 / n)</code>.</div>
</py-cell>

Formula and simulation agree: 35.08 and 35.06. Twenty runs gave 34.80, a little off, which is what twenty runs do.

Thirty decisions in a row, right 95% of the time as a whole, leave room for one slip in about 585 decisions. Long tasks do get done, so something in real agents must break this formula. It is repair: tests that fail, tools that return an error, a second look. An agent without feedback from outside has only the formula. Anthropic asks for that feedback: at each step an agent should gain "ground truth" from the environment, "such as tool call results or code execution".

### Where a slip does no harm

Look at the workflow again. The stand-in misreads the reason in 4% of the 34 usual messages, about 1.4 for each run. Only 0.55 came out wrong. The policy hides the rest: five days after delivery the answer is "refund" for both reasons.

That is a design tool. Ask for each model decision: *if this is wrong, does the result change, and will anybody notice?* Then move the harmful ones into code, or put a check behind them. Anthropic's name for such a check between two steps is a gate.

### What a mistake costs, and what a person costs

The model costs a fraction of a cent for each message. People and mistakes cost dollars. With our made-up price of $3 for a person's time, what must one wrong refund cost before the cautious workflow beats the router?

For each system, the total for 40 messages is: model cost + people × $3 + wrong actions × *M*. Two systems cost the same where their totals are equal. Solve for *M*.

<py-cell id="d2-tipping" title="Exercise · the price that changes the winner" uses="two_desks">
<script type="text/x-python" data-part="starter">
W = summary(many_runs(workflow, TICKETS))
A = summary(many_runs(agent, TICKETS))
R = summary(many_runs(router, TICKETS))

def total(s, person, mistake):
    """Dollars for one run of 40 messages."""
    return s["per_1000"] / 1000 * 40 + s["person"] * person + ____

def tipping(cautious, bold, person):
    """The price of one mistake at which both cost the same."""
    saved = total(cautious, person, 0) - total(bold, person, 0)      # what the bold one saves before mistakes count
    return ____                                                      # shared over its extra mistakes

for mistake in (5, 10, 20, 40):
    costs = {name: round(total(s, 3, mistake), 2) for name, s in [("workflow", W), ("agent", A), ("router", R)]}
    print(f"a mistake costs ${mistake:<3}", costs, "cheapest:", min(costs, key=costs.get))
print("workflow and router cost the same at $", round(tipping(W, R, 3), 2))
</script>
<script type="text/x-python" data-part="solution">
W = summary(many_runs(workflow, TICKETS))
A = summary(many_runs(agent, TICKETS))
R = summary(many_runs(router, TICKETS))

def total(s, person, mistake):
    """Dollars for one run of 40 messages."""
    return s["per_1000"] / 1000 * 40 + s["person"] * person + s["wrong"] * mistake

def tipping(cautious, bold, person):
    """The price of one mistake at which both cost the same."""
    saved = total(cautious, person, 0) - total(bold, person, 0)      # what the bold one saves before mistakes count
    return saved / (bold["wrong"] - cautious["wrong"])               # shared over its extra mistakes

for mistake in (5, 10, 20, 40):
    costs = {name: round(total(s, 3, mistake), 2) for name, s in [("workflow", W), ("agent", A), ("router", R)]}
    print(f"a mistake costs ${mistake:<3}", costs, "cheapest:", min(costs, key=costs.get))
print("workflow and router cost the same at $", round(tipping(W, R, 3), 2))
</script>
<script type="text/x-python" data-part="check">
_s = {"per_1000": 0, "person": 2, "wrong": 3}
assert total(_s, 5, 10) == 40, f"2 people at $5 and 3 mistakes at $10 make $40. Yours is {total(_s, 5, 10)}. The last part is s['wrong'] * mistake."
_m = tipping(W, R, 3)
assert _m > 0, f"The price came out as {_m:.2f}. Subtract the other way round: the bold system makes MORE mistakes, so bold['wrong'] - cautious['wrong'] is positive."
assert abs(total(W, 3, _m) - total(R, 3, _m)) < 1e-6, f"At a mistake price of ${_m:.2f}, the two totals should be equal, and they are {total(W, 3, _m):.2f} and {total(R, 3, _m):.2f}. Divide what is saved by the EXTRA mistakes, not by all of them: bold['wrong'] - cautious['wrong']."
</script>
<div data-hint>Each wrong action costs <code>mistake</code> dollars: <code>s["wrong"] * mistake</code>.</div>
<div data-hint>The bold system makes <code>bold["wrong"] - cautious["wrong"]</code> more mistakes. Divide what it saves by that number.</div>
</py-cell>

With a mistake at $5, the 40 messages cost $20.75 with the workflow and $10.01 with the router. At $40, they cost $40.00 and $80.01. The router saves about $18 on people and makes 2.00 − 0.55 = 1.45 more mistakes, so the tipping point is $12.41. Below it, use the router. Above it, let people take the unusual messages. The model's price plays almost no part, although it differs by a factor of thirteen between workflow and agent. [Cost per successful task](#/l/12-production/cost-per-successful-task) builds this ledger from real rows.

### Right every time

An average hides one more thing. Send the *same* message eight times. How often is it right all eight times?

<py-cell id="d3-always" title="The same message, eight times" uses="two_desks">
<script type="text/x-python" data-part="starter">
def always_right(system, tries=8, error=0.04):
    """How many of the 40 messages come out right in every one of the tries."""
    return sum(all(grade(t, system(t, StandIn(error, seed * 1000 + t["n"]))) == "right" for seed in range(tries))
               for t in TICKETS)

for system in (workflow, agent):
    print(f"{system.__name__:9} right in 8 of 8 tries: {always_right(system)} of 40 messages")
print("by formula, a usual message and the agent:", round(0.96 ** (3 * 8), 2))
</script>
</py-cell>

31 for the workflow and 12 for the agent, although the agent had the higher average. An average counts each try on its own, but here all eight must succeed. For the agent, a usual message is then 8 × 3 = 24 decisions in a row, and 0.96²⁴ is about 0.38. The workflow asks one question in each try. The 6 messages that it hands over are never right. The share of tasks solved in all of *k* tries is called [[pass^k|pass-power-k]]. Anthropic's post on evals gives an example to remember: 75% for each try means about 42% for three in a row. It adds that the measure "especially matters for customer-facing agents where users expect reliable behavior every time". Its opposite, pass@k, asks for one success in *k* tries. That fits a job where a test picks the winner, such as code.

### What this toy gets wrong

Know the direction of each simplification before you argue from it.

| In the toy | In a real system | Who it flatters |
|---|---|---|
| Every decision has the same error rate | A narrow question is often easier than "what next?", and some steps are much harder than others | Unknown. Measure each step |
| Slips are independent | A confusing message confuses every try, so failures come in groups | Both. pass^k looks different when they do |
| The agent never notices a slip | Errors from tools and tests let it repair some | The workflow |
| The unusual kinds are known | New kinds turn up that nobody listed | The workflow. It is tested only on what we imagined |
| Token counts are assumed | They depend on your tools and your history, and caching makes repeated input cheaper | The workflow, if the agent's prompt is cached well |

### Between the two ends

"Workflow or agent" sounds like a switch. It is a scale, and Anthropic's post names stops along it. In a chain, one call works on the output of the last. Routing sends each input to its own path. Calls can run in parallel. One model can hand out work to others. One model can judge another's work. In all of these, code still draws the outer shape. The next lessons on patterns build them.

A question to place your system: *what is the largest thing the model decides?* A label, a path, the next step, or the plan. Move it down one level and measure again.

### Trade-offs

| | Workflow | Agent |
|---|---|---|
| New kind of input | Somebody writes a path | May work today |
| Debugging | A stack trace | A transcript to read |
| Testing | Test each path, and the model's question on its own | Whole runs, many times |
| Response time | About the same each time | Depends on the number of turns |
| Changing the policy | One line of code, true at once | A prompt change, to be tested again |
| Worst case | A message waits for a person | A wrong action that looks right |

The last row usually decides. If a wrong action cannot be undone, let code decide it, or put [a person](#/l/10-agents/human-approval) in front of it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The agent "wins" and the next run says otherwise | One run of each | Run each 20 times. Print the lowest and the highest |
| The workflow has a success rate nobody believes | Handed-over messages counted as right, or left out of the total | Count three results. They must add up to all messages |
| Half-answered customers, no error anywhere | The workflow took the first of two order numbers | Test for exactly one, not for at least one |
| The router is dear and no better than the agent | The traffic changed, or the "not mine" test is too strict | Log which path each message took, and why |
| The comparison favours the design you like | Its prompt got more work than the other's | The same hours, the same examples, and a held-out set for both |
| The agent does an action twice | A slip at "am I finished?" | An [[idempotency key|idempotency-key]] on every action, as in Tool calling |

### Harder exercises

1. Write a path for "no number": if the email has exactly one order, use it. Add it to `workflow`, run Experiment 1 again, and compare with the router.
2. Give the agent one repair: `get_order` raises an error when the order belongs to another email address, and the stand-in then asks again. How many right answers does that win back, and what does it cost in turns?
3. Let the error rate differ: 2% for `reason`, 6% for `next_step`. Which conclusion of this page changes?
4. Give both systems the same budget for each message. The workflow can afford several tries of its question. Take a majority vote of three. What happens to its 0.55 wrong?

### Interview questions

**A product manager wants an agent for refunds. What do you ask first?**
Can we write the steps down, and for what share of the messages? What does a wrong refund cost, and what does a person cost? If most messages follow one path, I build that path as code with a narrow question for the model, hand the rest to people, and measure what an agent would add on that rest.

**Why do agents get worse as tasks get longer?**
Each step is a decision that can be wrong, and they multiply: at 95% each, ten steps are all right 60% of the time. Feedback from tools and tests repairs some of it. So I shorten the path, move decisions into code, and add checks that the agent can see.

**Your agent scored 38 of 40 yesterday and 33 today. Nothing changed. What do you do?**
First I assume nothing is wrong. I run it 20 times to see its spread. If 33 is inside it, yesterday's number was a lucky one. If it is outside, I look at the inputs and at the model version. Either way I stop reporting single runs.

**When would you choose the agent although it costs thirteen times as much?**
When that is still small against the value of the task, when I cannot list the paths, and when a wrong action can be caught or undone. In our example the model's price hardly mattered. The price of mistakes and of people's time did.

**How do you compare two designs fairly?**
The same inputs, the same grading, enough runs of each to see the spread, and results split into right, wrong and handed over. I fix the examples and the bar before I look, and spend the same effort on both.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="who picks the next step">

What separates a workflow from an agent, and can a workflow contain a model?

<div slot="answer">

Who picks the next step. In a workflow, code does. In an agent, the model does. A workflow can contain model calls: ours asks one narrow question.

</div>
</recall-q>
<recall-q id="r2" answer="0.9^4">

Each decision is right 90% of the time and one slip spoils the task. How often do four decisions all go right, and what makes a real agent better than that?

<div slot="answer">

0.9 × 0.9 × 0.9 × 0.9 = 0.66, about two of three. A real agent can repair some slips when tools or tests tell it that something is wrong.

</div>
</recall-q>
<recall-q id="r3">

You compare two designs. Which numbers do you report, and why is one run of each not enough?

<div slot="answer">

Right, wrong and handed to a person, the lowest and highest run, and the cost. An agent's result moves between runs: ours scored 31 to 38 of 40. In 127 of 400 pairs of single runs, the design with the better average did not come out ahead.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-building-effective-agents,anthropic-demystifying-agent-evals,tau-bench,anthropic-multi-agent-research-system"></res-list>
