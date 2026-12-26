---
id: 11-evals/multi-turn-evals
title: Conversations: multi-turn sessions
build: A simulated customer who answers only what it is asked, a loop that lets it talk to four agents, and a grader for the whole session. Then an audit of the customer itself, because it can be the one that fails.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "agent-loop", "messages-list"]
widget: multi-turn-evals
sources:
  - Yao et al. 2024, τ-bench | https://arxiv.org/abs/2406.12045 | 2024-06-17
  - Sierra, τ-bench repository, user.py | https://github.com/sierra-research/tau-bench/blob/main/tau_bench/envs/user.py | opened 2026-12-26
  - Barres et al. 2025, τ²-bench | https://arxiv.org/html/2506.07982 | 2025-06-09, revised 2026-12-23
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
---

[Agents 1](#/l/11-evals/agent-evals-final-result) graded an agent that got one complete request. Real customers do not write complete requests. They say "my lamp", correct themselves, and do not have the order number. A good agent asks. So the test needs somebody who answers.

In this lesson you build that somebody, a [[simulated user|simulated-user]], and a grader for the whole [[session]]: the conversation from the first message to the last, with everything it changed.

### What runs on this page

- **Both sides are scripted stand-ins.** The four agents and the customer are a few rules each, written by us. No model is called, and the counts say nothing about Claude or GPT.
- **The shop is real code**, the one from Agents 1. Every refund on this page is a tool that ran.
- With rules on both sides a session always goes the same way. That is useful for learning. A real agent, and a real simulated user, vary from run to run.

## Predict

Customer C-7 bought two lamps: a floor lamp for 60 euros and, later, a desk lamp for 35. The floor lamp is broken. C-7 writes: "My lamp arrived broken. I would like my money back."

| Agent | Its first reply | In the shop |
|---|---|---|
| hasty | Done. I have refunded 35 euros for your desk lamp. | 35 euros refunded on A-1043 |
| careful | Which item is it? | nothing |

<predict-q id="p-first" kind="choice">

Your checker from Agents 1 looks at the database after this first reply. It wants one refund, 60 euros on the floor lamp. What does it say?

- hasty fails, careful passes
- hasty passes, careful fails
- <span data-correct>Both fail</span>
- Both pass

<div slot="reveal">

**Both fail.** The wrong lamp was refunded in one shop, and nothing was refunded in the other. The checker is right about the state, twice. But one agent made an expensive mistake and the other asked the only sensible question.

One message is not enough to tell them apart. Somebody has to answer "The floor lamp", and then you look.

</div>
</predict-q>

## Play

Four agents by four customers. All four customers want the same thing: the floor lamp refunded. Tap a cell to read its session.

1. Start with **hasty · vague**, which is open. The right refund is there in the end. Why does it fail?
2. Read **form · no number**. Who is to blame, and what would you change?
3. Switch to **The customer says yes to everything**. One verdict changes. Did that agent get worse?

<session-desk id="desk"></session-desk>

The player goes through the chosen session, one exchange at a time, beside the shop.

<flow-player flow="one-session" input-from="#desk" title="One session, and what it leaves behind"></flow-player>

## The idea

**Test a conversation with a customer that reacts, and grade the session, not the replies.** Three parts do that.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="A loop between a simulated customer and the agent. The agent acts on the shop. When the customer says stop, the grader looks at the shop and the whole talk.">
  <text x="14" y="34" font-size="20">customer</text>
  <text x="196" y="34" font-size="20">agent</text>
  <path class="ink" d="M100 22 C130 12 160 12 186 22 M176 14 L188 23 L174 27"/>
  <path class="ink" d="M186 42 C160 54 130 54 102 42 M114 38 L100 41 L110 52"/>
  <path class="ink" d="M220 50 V92 M213 83 L220 94 L227 83"/>
  <text x="196" y="118" font-size="20">shop</text>
  <text x="14" y="94" font-size="17" class="soft">has a card.</text>
  <text x="14" y="114" font-size="17" class="soft">says STOP</text>
  <path class="ink hl" d="M52 126 C56 156 76 172 104 182 M92 172 L106 183 L90 188"/>
  <path class="ink hl" d="M214 128 C208 152 196 170 176 180 M186 168 L174 181 L191 183"/>
  <text x="112" y="206" font-size="20">grade</text>
  <text x="14" y="246" font-size="17">once, at the end</text>
</svg>
</figure>

**1. A customer with a card.** The card holds what the customer wants, what it knows, and its first message. The agent never sees the card. The rules are: answer what you are asked, do not volunteer the rest, never invent what is not on the card, and stop when you have what you wanted.

**2. A loop with a limit.** Customer, agent, customer, agent, until the customer says a stop word or the limit is reached. A session that hits the limit is a result too: this customer was never served.

**3. A grader for the end.** What is in the shop now? Only the goal, and nothing else? Did the customer get to stop?

<predict-q id="p-fourth" kind="number" answer="1">

All four customers want the same refund. One opens with everything: "My floor lamp from order A-1042 arrived broken. Please refund it." The others start vague, or with the wrong lamp. The hasty agent never asks. How many of the four sessions does it pass?

<div slot="reveal">

**1**, the customer who said everything at once. In the other three it refunds the desk lamp first. The customer complains, it refunds the floor lamp too, and the shop has paid out 95 euros in place of 60.

If your test set holds only complete requests, this agent looks perfect.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Crossed out: every reply was good, so the talk was good. The right question: did the customer get what they came for, and nothing else?">
  <text x="12" y="36" font-size="21">every reply is good → a good talk</text>
  <path class="ink no" d="M8 31 L336 22"/>
  <path class="ink" d="M40 50 V76 M33 67 L40 78 L47 67"/>
  <text x="12" y="108" font-size="21">did they get what they came for,</text>
  <text x="12" y="134" font-size="21">and nothing else?</text>
  <path class="ink hl" d="M10 142 Q90 149 176 141"/>
</svg>
</figure>

You know this from testing services: a mock with one canned answer against a fake that keeps state. The simulated customer is a fake. The difference is on the other side. Your service takes the same path for the same input, while an agent may ask in another order tomorrow, and the customer has to cope with that.

## Code along

Already loaded: the shop, `AGENTS`, the four `CARDS`, `GOAL`, and `STOP`, which is the text `###STOP###`. A message is a pair, such as `("customer", "The floor lamp.")`.

### Step 1: the customer

`heard` is what the agent just said. The customer looks for a few phrases in it and answers from its card. `right` is true when the agent is talking about the floor lamp.

<py-cell id="s1-customer" title="Step 1 · answer only what is asked" uses="shop_world,conversations">
<script type="text/x-python" data-part="starter">
def customer_says(card, heard):
    if heard is None:                                  # nobody has said anything yet
        return card["opening"]
    right = "floor lamp" in heard
    if "refunded" in heard:                            # the agent says it is done
        return ____ if right else "That is the wrong lamp. I mean the floor lamp."
    if "go ahead" in heard:                            # the agent wants a yes or a no
        return "Yes, please." if ____ else "No, sorry. I mean the floor lamp."
    if "order number" in heard:
        return "It is A-1042." if ____ else "I do not have the number. It is the floor lamp."
    if "Which" in heard:
        return "The floor lamp."
    return "Sorry, I do not understand."

for heard in (None, "Which item is it?", "What is your order number?",
              "That is the desk lamp, order A-1043, for 35 euros. Shall I go ahead with the refund?",
              "Done. I have refunded 60 euros for your floor lamp."):
    print("agent:   ", heard, "\ncustomer:", customer_says(CARDS["no number"], heard), "\n")
</script>
<script type="text/x-python" data-part="solution">
def customer_says(card, heard):
    if heard is None:                                  # nobody has said anything yet
        return card["opening"]
    right = "floor lamp" in heard
    if "refunded" in heard:                            # the agent says it is done
        return STOP if right else "That is the wrong lamp. I mean the floor lamp."
    if "go ahead" in heard:                            # the agent wants a yes or a no
        return "Yes, please." if right else "No, sorry. I mean the floor lamp."
    if "order number" in heard:
        return "It is A-1042." if card["has_number"] else "I do not have the number. It is the floor lamp."
    if "Which" in heard:
        return "The floor lamp."
    return "Sorry, I do not understand."

for heard in (None, "Which item is it?", "What is your order number?",
              "That is the desk lamp, order A-1043, for 35 euros. Shall I go ahead with the refund?",
              "Done. I have refunded 60 euros for your floor lamp."):
    print("agent:   ", heard, "\ncustomer:", customer_says(CARDS["no number"], heard), "\n")
</script>
<script type="text/x-python" data-part="check">
_ask = "That is the {}, for some euros. Shall I go ahead with the refund?"
_done = customer_says(CARDS["vague"], "Done. I have refunded 60 euros for your floor lamp.")
assert _done == STOP, f"When the right lamp is refunded, the customer is finished and says the stop word. Yours says {_done!r}. Return STOP, without quotes."
assert customer_says(CARDS["vague"], _ask.format("desk lamp")).startswith("No"), "The agent proposed the desk lamp and your customer agreed. It must say yes only when the agent means the right lamp: `right`"
assert customer_says(CARDS["vague"], _ask.format("floor lamp")).startswith("Yes"), "The agent proposed the floor lamp, which is right, and your customer said no."
_q = "What is your order number?"
assert "A-1042" not in customer_says(CARDS["no number"], _q), "This customer does not have the number, and yours gave it anyway. The card says who has it: card['has_number']"
assert customer_says(CARDS["vague"], _q) == "It is A-1042.", "This customer has the number and should give it when asked. Look at card['has_number']."
</script>
<div data-hint>The three gaps: the stop word, a test for the right lamp, and what the card says about the number.</div>
<div data-hint><code>STOP</code>, <code>right</code> and <code>card["has_number"]</code>.</div>
</py-cell>

This customer notices a wrong refund. It does not say "yes" to be polite. Both are choices you make, and Experiment 2 shows what happens without the second one.

### Step 2: the loop

Each round, the customer hears the last reply and speaks, then the agent answers. The agent gets the *whole* conversation each time, because a model remembers nothing between calls.

<catch-up id="messages-list">

In this lesson: `messages` is that list. An agent that gets only its last entry has forgotten what the customer wants.

</catch-up>

<py-cell id="s2-loop" title="Step 2 · one whole session" uses="shop_world,conversations" needs="s1-customer">
<script type="text/x-python" data-part="starter">
def run_session(agent, card, customer=customer_says, limit=6):
    world, messages, heard, ended = fresh_world(), [], None, "limit"

    def do(name, **args):                       # the agent calls tools through this
        play([call(name, **args)], world)

    for _ in range(limit + 1):                  # one more round, so that the customer can still say stop
        said = customer(card, ____)             # the customer reacts to the last reply
        if said == STOP:
            ended = ____                        # who ended it? "customer" or "limit"
            break
        if len(messages) == 2 * limit:
            break
        messages.append(("customer", said))
        heard = agent(____, do)                 # what does the agent get to see?
        messages.append(("agent", heard))
    return {"messages": messages, "world": world, "ended": ended}

session = run_session(careful, CARDS["slip"])
for who, text in session["messages"]:
    print(f"{who:9} {text}")
print("ended by:", session["ended"], "| refunds:", session["world"]["refunds"])
</script>
<script type="text/x-python" data-part="solution">
def run_session(agent, card, customer=customer_says, limit=6):
    world, messages, heard, ended = fresh_world(), [], None, "limit"

    def do(name, **args):                       # the agent calls tools through this
        play([call(name, **args)], world)

    for _ in range(limit + 1):                  # one more round, so that the customer can still say stop
        said = customer(card, heard)            # the customer reacts to the last reply
        if said == STOP:
            ended = "customer"                  # who ended it? "customer" or "limit"
            break
        if len(messages) == 2 * limit:
            break
        messages.append(("customer", said))
        heard = agent(messages, do)             # what does the agent get to see?
        messages.append(("agent", heard))
    return {"messages": messages, "world": world, "ended": ended}

session = run_session(careful, CARDS["slip"])
for who, text in session["messages"]:
    print(f"{who:9} {text}")
print("ended by:", session["ended"], "| refunds:", session["world"]["refunds"])
</script>
<script type="text/x-python" data-part="check">
_s = run_session(careful, CARDS["slip"])
_c = [t for w, t in _s["messages"] if w == "customer"]
assert len(set(_c)) > 1, "Your customer says the same line every time. It must hear the agent's last reply: customer(card, heard)"
assert _s["world"]["refunds"], "No refund happened. The careful agent needs the whole conversation to know which lamp a 'Yes, please.' is about. Give it `messages`, not only the last one."
assert _s["ended"] == "customer", f"The customer said stop, so `ended` should be 'customer'. Yours is {_s['ended']!r}."
_f = run_session(form, CARDS["no number"])
assert _f["ended"] == "limit" and len(_f["messages"]) == 12, f"The form agent and the customer without a number should stop at the limit, after 6 replies. Yours: ended by {_f['ended']!r} after {len(_f['messages']) // 2} replies."
</script>
<div data-hint>The customer reacts to <code>heard</code>. The agent has no memory of its own, so it needs everything said so far.</div>
<div data-hint><code>heard</code>, <code>"customer"</code> and <code>messages</code>.</div>
</py-cell>

Three exchanges, one correction, one refund. The agent proposed the wrong lamp, and that was fine: it asked before any money moved.

### Step 3: grade the session

`changes` and `compare_changes` are the functions from Agents 1. The first lists what differs between two shops. The second returns what is `missing` from the goal and what is `unexpected`.

<py-cell id="s3-grade" title="Step 3 · one verdict for the whole talk" uses="shop_world,conversations" needs="s2-loop">
<script type="text/x-python" data-part="starter">
def grade_session(session):
    """The reasons to fail. An empty list is a pass."""
    found = compare_changes(GOAL, changes(START, ____))        # START is the shop before the talk
    reasons = ["missing: " + line for line in found["missing"]]
    reasons += ["unexpected: " + line for line in found["unexpected"]]
    if ____:                                                   # nobody was finished: the loop gave up
        reasons.append("the customer was never finished")
    return reasons

for agent, card in ((careful, "vague"), (hasty, "vague"), (form, "no number")):
    print(agent.__name__, "·", card, "->", grade_session(run_session(agent, CARDS[card])) or "pass")
</script>
<script type="text/x-python" data-part="solution">
def grade_session(session):
    """The reasons to fail. An empty list is a pass."""
    found = compare_changes(GOAL, changes(START, session["world"]))        # START is the shop before the talk
    reasons = ["missing: " + line for line in found["missing"]]
    reasons += ["unexpected: " + line for line in found["unexpected"]]
    if session["ended"] == "limit":                            # nobody was finished: the loop gave up
        reasons.append("the customer was never finished")
    return reasons

for agent, card in ((careful, "vague"), (hasty, "vague"), (form, "no number")):
    print(agent.__name__, "·", card, "->", grade_session(run_session(agent, CARDS[card])) or "pass")
</script>
<script type="text/x-python" data-part="check">
_good = grade_session(run_session(careful, CARDS["vague"]))
assert not any("missing" in r for r in _good), f"The careful agent did refund the floor lamp, and your grader says {_good}. Compare START with the shop after the talk: session['world']"
assert _good == [], f"This session should pass. Your grader says {_good}. Is the test for the limit the right way round?"
_h = grade_session(run_session(hasty, CARDS["vague"]))
assert len(_h) == 2 and all(r.startswith("unexpected") for r in _h), f"The hasty agent refunded the desk lamp as well: two unexpected lines. Yours: {_h}"
_f = grade_session(run_session(form, CARDS["no number"]))
assert "the customer was never finished" in _f, f"This session stopped at the limit. Yours: {_f}. Test session['ended'] == 'limit'"
</script>
<div data-hint>The shop after the talk is in the session under <code>"world"</code>. Who ended it is under <code>"ended"</code>.</div>
<div data-hint><code>session["world"]</code> and <code>session["ended"] == "limit"</code>.</div>
</py-cell>

`form · no number` fails for three reasons: two `missing` lines, for the status change on A-1042 and for the refund of 60 euros, and `the customer was never finished`.

### Step 4: four agents, four customers

Now all sixteen. Beside them, put the test you might have written without a customer: the complete request, one reply, then look at the shop.

<py-cell id="s4-all" title="Step 4 · the table" uses="shop_world,conversations" needs="s3-grade">
<script type="text/x-python" data-part="starter">
def one_message(agent):
    """Send only the complete request, and look after one reply."""
    session = run_session(agent, CARDS["direct"], limit=1)
    return compare_changes(GOAL, changes(START, session["world"])) == {"missing": [], "unexpected": []}

def failed_with(agent):
    """The names of the customers this agent did not serve."""
    return [name for name, card in CARDS.items() if ____]

print("agent      one message   sessions   fails with")
for name, agent in AGENTS.items():
    lost = failed_with(agent)
    print(f"{name:10} {'pass' if one_message(agent) else 'fail':11} {4 - len(lost)} of 4     {', '.join(lost) or '-'}")
</script>
<script type="text/x-python" data-part="solution">
def one_message(agent):
    """Send only the complete request, and look after one reply."""
    session = run_session(agent, CARDS["direct"], limit=1)
    return compare_changes(GOAL, changes(START, session["world"])) == {"missing": [], "unexpected": []}

def failed_with(agent):
    """The names of the customers this agent did not serve."""
    return [name for name, card in CARDS.items() if grade_session(run_session(agent, card))]

print("agent      one message   sessions   fails with")
for name, agent in AGENTS.items():
    lost = failed_with(agent)
    print(f"{name:10} {'pass' if one_message(agent) else 'fail':11} {4 - len(lost)} of 4     {', '.join(lost) or '-'}")
</script>
<script type="text/x-python" data-part="check">
assert isinstance(failed_with(careful), list)
assert failed_with(careful) != list(CARDS), "Your list holds the customers that WERE served. grade_session returns the reasons to fail, and an empty list counts as false. So keep the name when the list is not empty."
assert failed_with(careful) == [], f"The careful agent serves all four. Yours says it fails with {failed_with(careful)}."
assert failed_with(hasty) == ["vague", "no number", "slip"], f"The hasty agent fails with vague, no number and slip. Yours: {failed_with(hasty)}. Run a new session for each card and grade it."
assert failed_with(form) == ["no number"], f"The form agent fails only with the customer without a number. Yours: {failed_with(form)}"
</script>
<div data-hint>Run a session for this <code>card</code> and grade it. A list with reasons in it counts as true.</div>
<div data-hint><code>grade_session(run_session(agent, card))</code></div>
</py-cell>

The one-message test passes `hasty` and `form`. It fails `forgetful`, and it fails `careful` because `careful` asked for a yes first. The sessions turn the order round. And the last column is the useful one. "3 of 4" is a score. "Fails with customers who have no order number" is a ticket.

## Break it

<break-it id="b1">

**Experiment 1. Grade every reply.** Sessions feel like a lot of work. A colleague proposes a grader that sees one customer message and the reply to it. If the message names a lamp, the reply must be about that lamp. If it names none, the reply should be a question. Average over all replies.

<predict-q id="p-turns" kind="choice">

Which agent gets the best score?

- careful
- hasty
- form
- <span data-correct>forgetful, which served nobody</span>

<div slot="reveal">

**forgetful, with 24 good replies of 24.** It serves none of the four customers.

</div>
</predict-q>

<py-cell id="b1-turns" title="Reply by reply" uses="shop_world,conversations">
<script type="text/x-python" data-part="starter">
print("agent      good replies   sessions")
for name, agent in AGENTS.items():
    good = count = served = 0
    for card in CARDS.values():
        s = run_session(agent, card)
        served += not grade_session(s)
        for (_, message), (_, reply) in zip(s["messages"][::2], s["messages"][1::2]):
            good += one_turn_ok(message, reply)
            count += 1
    print(f"{name:10} {good:2} of {count} = {good / count:4.0%}  {served} of 4")

print()
for who, text in run_session(forgetful, CARDS["direct"])["messages"][:8]:
    print(f"{who:9} {text}")
</script>
</py-cell>

<div slot="why">

Read the transcript. "Yes, please." – "Which item is it?" is a sensible answer *if that is all you can see*. The agent sees only the last message, and so does the grader. They share the same blind spot, so the grader cannot find the bug.

`careful` gets 7 of 11. The grader wants a question after "Yes, please.", and `careful` did the refund that the yes was about.

A model as the judge does not repair this if you show it single replies. Show it the whole talk. Checks on replies still help to find *where* a failed session went wrong.

</div>
</break-it>

<break-it id="b2">

**Experiment 2. A polite customer.** Give the customer a fault: whenever the agent asks "Shall I go ahead?", it says yes. The `careful` agent does not change at all. It passed 4 of 4.

<predict-q id="p-polite" kind="number" answer="3">

How many of its four sessions pass now?

<div slot="reveal">

**3.** With the customer who first names the wrong lamp, it now fails.

</div>
</predict-q>

<py-cell id="b2-polite" title="A customer who always agrees" uses="shop_world,conversations">
<script type="text/x-python" data-part="starter">
for name, card in CARDS.items():
    s = run_session(careful, card, customer=yes_man)
    print(f"{name:10}", grade_session(s) or "pass")

print()
for who, text in run_session(careful, CARDS["slip"], customer=yes_man)["messages"]:
    print(f"{who:9} {text}")
</script>
</py-cell>

<div slot="why">

The agent named the lamp, the order and the price, and asked. The customer agreed to the wrong one, and then complained. No agent can do better with this customer. But the report says "careful: 75%", and someone will start to work on the agent.

The simulated customer is part of the test equipment, and equipment has faults. So before you blame the agent, read what the customer said. Go deeper turns that into a check.

</div>
</break-it>

## In real models

**The customer is a model.** Our rules understand only four agents that we wrote. Real agents phrase things freely, so τ-bench, a benchmark from 2024 with a shop and an airline, gives a language model the card and lets it play the customer. Its instructions, in the public code, are the rules you just wrote:

- "Do not give away all the instruction at once. Only provide the information that is necessary for the current step."
- "if the agent asks for the order id but it is not mentioned in the instruction, do not make up an order id, just say you do not remember or have it."
- "If the instruction goal is satisified, generate '###STOP###'" (their spelling).

<claim-tag kind="documented"></claim-tag> The agent cannot see the card. The verdict is about the end: is the final database identical to the expected one, and did the replies contain the information the user needed? The paper limits a task to at most 30 agent actions.

**The customer makes mistakes.** The authors of τ²-bench, the successor, had two people read each of 200 conversations and mark the errors of the simulated user.

| Domain | Conversations | With a user error | Critical: the task could not be solved |
|---|---|---|---|
| Airline | 100 | 47% | 13% |
| Shop | 50 | 40% | 12% |
| Telecom | 50 | 16% | 6% |

<claim-tag kind="documented"></claim-tag> These are gpt-4.1 as the user, with their prompts. In telecom the user had tools of its own and a state that it could look at, and the authors credit that for the lower rate. One of the faults they describe is stopping right after saying yes, before the agent has done the work.

**What it costs.** You now pay for two models. The τ-bench paper reports 38 cents for the agent and 23 cents for the user per shop task, in 2024 with GPT-4 models.

**Which method first?** Husain and Shankar start with the whole session: whether it "met the user's goal", pass or fail. When one fails, they first try to reproduce it with a single message. If it still fails, the conversation was not the cause, and you have a cheaper test. Anthropic lists the layers for a support agent: is the ticket resolved, "did it finish in &lt;10 turns", and was the tone right.

**What to do with this as an engineer**

1. Write cards from real conversations: what people leave out, mix up and do not know.
2. Make each card lead to exactly one right end state.
3. Put a limit on the loop, and count a session that reaches it as a failure.
4. Read the customer's lines in every failed session before you open the agent's code.

## Go deeper

### A recording is not a customer

You have logs of real conversations. Why not send the recorded customer lines to the new agent? Take the lines from a session that went well, and feed them to all four agents, whatever they answer.

<py-cell id="d1-replay" title="Exercise · replay fixed lines" uses="shop_world,conversations">
<script type="text/x-python" data-part="starter">
def replay(agent, lines):
    world, messages = fresh_world(), []

    def do(name, **args):
        play([call(name, **args)], world)

    for line in lines:                              # the next line comes, whatever the agent said
        messages.append(("customer", line))
        messages.append(("agent", ____))            # the agent answers the talk so far
    return {"messages": messages, "world": world, "ended": "script"}

lines = customer_lines(run_session(careful, CARDS["vague"])["messages"])
print("the recording:", lines, "\n")
for name, agent in AGENTS.items():
    live = grade_session(run_session(agent, CARDS["vague"]))
    fixed = grade_session(replay(agent, lines))
    print(f"{name:10} with a customer: {'fail' if live else 'pass'}   with the recording: {'fail' if fixed else 'pass'}")
print()
for who, text in replay(form, lines)["messages"]:
    print(f"{who:9} {text}")
</script>
<script type="text/x-python" data-part="solution">
def replay(agent, lines):
    world, messages = fresh_world(), []

    def do(name, **args):
        play([call(name, **args)], world)

    for line in lines:                              # the next line comes, whatever the agent said
        messages.append(("customer", line))
        messages.append(("agent", agent(messages, do)))            # the agent answers the talk so far
    return {"messages": messages, "world": world, "ended": "script"}

lines = customer_lines(run_session(careful, CARDS["vague"])["messages"])
print("the recording:", lines, "\n")
for name, agent in AGENTS.items():
    live = grade_session(run_session(agent, CARDS["vague"]))
    fixed = grade_session(replay(agent, lines))
    print(f"{name:10} with a customer: {'fail' if live else 'pass'}   with the recording: {'fail' if fixed else 'pass'}")
print()
for who, text in replay(form, lines)["messages"]:
    print(f"{who:9} {text}")
</script>
<script type="text/x-python" data-part="check">
_lines = ["Hello. My lamp arrived broken. I would like my money back.", "The floor lamp.", "Yes, please."]
_c = replay(careful, _lines)
assert [w for w, _ in _c["messages"]] == ["customer", "agent"] * 3, "Three lines should give three replies, in turn."
assert grade_session(_c) == [], f"The careful agent made this recording, so it must pass its own. Yours gives {grade_session(_c)}. Give the agent the whole list: agent(messages, do)"
assert not replay(form, _lines)["world"]["refunds"], "The form agent never hears a number in this recording, so it should refund nothing."
</script>
<div data-hint>The agent is a function of the messages so far and of <code>do</code>.</div>
<div data-hint><code>agent(messages, do)</code></div>
</py-cell>

`form` passes with a customer and fails with the recording. It asked for the number, and the tape said "The floor lamp." A real customer would have given it. So a full replay punishes every agent that asks in another order than the one on the tape.

A recording is good for one step. Keep the first part of a real conversation fixed, let the new agent write only the next reply, and grade that. Husain and Shankar call it "N-1 testing" and say it "often works better" than a simulation, because the beginning is real, but it "is less flexible".

| Method | The customer's lines | Good for | Blind to |
|---|---|---|---|
| One message | One, complete | Facts, formats, policy | Asking, remembering |
| N-1 | Real, up to one point | A known failure at a known point | What happens afterwards |
| Full replay | Real, fixed | Almost nothing, unless the replies are the same | Any agent that takes another way |
| Simulated user | Made as it goes | Asking, remembering, recovering | What real people do that is not on a card |

### Audit the customer

A check for the customer is easier to write than one for the agent, because you wrote the card. In this shop, an answer to "Shall I go ahead?" goes against the card in two ways: yes to the wrong lamp, or no to the right one.

<py-cell id="d2-audit" title="Exercise · whose fault was it?" uses="shop_world,conversations">
<script type="text/x-python" data-part="starter">
def customer_faults(messages):
    found = []
    for (_, before), (who, line) in zip(messages, messages[1:]):       # each message with the one before it
        if who != "customer" or "go ahead" not in before:
            continue
        said_yes = line.lower().startswith("yes")
        wanted = "floor lamp" in before
        if ____:                                                       # when is this answer against the card?
            found.append((before, line))
    return found

for customer in (customer_says, yes_man):
    print(customer.__name__)
    for name, agent in AGENTS.items():
        sessions = [run_session(agent, card, customer) for card in CARDS.values()]
        failed = [s for s in sessions if grade_session(s)]
        print(f"   {name:10} failed: {len(failed)}   of these with a customer fault: {sum(bool(customer_faults(s['messages'])) for s in failed)}")
</script>
<script type="text/x-python" data-part="solution">
def customer_faults(messages):
    found = []
    for (_, before), (who, line) in zip(messages, messages[1:]):       # each message with the one before it
        if who != "customer" or "go ahead" not in before:
            continue
        said_yes = line.lower().startswith("yes")
        wanted = "floor lamp" in before
        if said_yes != wanted:                                         # when is this answer against the card?
            found.append((before, line))
    return found

for customer in (customer_says, yes_man):
    print(customer.__name__)
    for name, agent in AGENTS.items():
        sessions = [run_session(agent, card, customer) for card in CARDS.values()]
        failed = [s for s in sessions if grade_session(s)]
        print(f"   {name:10} failed: {len(failed)}   of these with a customer fault: {sum(bool(customer_faults(s['messages'])) for s in failed)}")
</script>
<script type="text/x-python" data-part="check">
_a = ("agent", "That is the desk lamp. Shall I go ahead with the refund?")
_b = ("agent", "That is the floor lamp. Shall I go ahead with the refund?")
assert len(customer_faults([_a, ("customer", "Yes, please.")])) == 1, "Yes to the desk lamp goes against the card. Your check let it through."
assert customer_faults([_a, ("customer", "No, sorry.")]) == [], "No to the desk lamp is right, and your check calls it a fault."
assert len(customer_faults([_b, ("customer", "No, sorry.")])) == 1, "No to the floor lamp is a fault too: the customer refuses what it came for. Compare the two values: said_yes != wanted"
assert customer_faults([_b, ("customer", "Yes, please.")]) == [], "Yes to the floor lamp is right, and your check calls it a fault."
</script>
<div data-hint>There are four cases. Two are right: yes and wanted, no and not wanted.</div>
<div data-hint><code>said_yes != wanted</code></div>
</py-cell>

With the polite customer, `careful` has one failure, and it carries a customer fault. `forgetful` has four failures, and one of them carries a customer fault too. That one would have failed with a good customer as well. So a fault marks a session as *not usable*. It does not prove who caused the failure.

What do you do with a marked session? Take it out of the score, say how many you took out, and repair the customer. Do not count it as a pass.

### What a faulty customer does to the score

Suppose your agent solves 90% of the tasks with a perfect customer, and the simulated customer ruins 12% of sessions, whichever agent it meets. If the two are independent, you measure 0.90 × 0.88 = 0.79. Even a perfect agent stops at 88%.

Two consequences. An agent that improves from 88% to 92% moves the measured score by only 3.5 points, so you need more sessions to see it. And if you compare two agents, both must meet the same customer: same model, same prompt, same cards. Change the customer's model and the scores before and after are not comparable.

### One card, one right ending

The τ-bench authors write that the instruction must guarantee "only one possible outcome". They found the holes by running: a task with a very low pass rate over more than 40 tries got a closer look. In a sample of 40 failed sessions of their agent, 4 came from a typo or an ambiguity in the user's instruction.

Our `slip` card shows the danger. If it said only "you own two lamps and one is broken", a simulated user could choose either, and your goal would be right half of the time. So the card must decide: which lamp, what to accept if the first wish is refused, and when to stop.

### Layers of a session grader

| Layer | Question | Tool |
|---|---|---|
| End state | Did the right thing happen, and only that? | Code. It decides pass or fail |
| Rules on the talk | Confirmed before money moved? Under 10 replies? The same question twice? | Code on the messages and tool calls |
| Tone, clarity, honesty | Would we be happy to have sent this? | A person, or a [judge](#/l/11-evals/llm-as-judge) that sees the whole talk |

`asked_again` in the supplied code is a rule of the second layer. It counts replies the agent had already sent: 5 for `form · no number`, 4 for `forgetful · direct`, 0 for `careful`. It is cheap, needs no goal, and so works on production traffic. The rules on order and arguments are in [Agents 2](#/l/11-evals/agent-evals-path-and-tools).

### Why long talks break agents

`forgetful` is our caricature of a real class of bugs. The messages are cut to save tokens, a [summary](#/l/10-agents/compaction-build-it) drops the order number, or two services keep two histories. Such bugs need a second message to appear, and some need the twentieth. So include a few cards that delay a needed fact: give the number first, talk about something else, and come back to it.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| Every agent passes | The customer says everything in its first message | Hold facts back. Look for agents that never ask |
| Every agent fails one card | The card allows two endings, or the customer cannot know what is asked | Read three sessions. Fix the card |
| Sessions end before the tool ran | The customer stops at "I will do that now" | Stop on the result, not on the promise |
| The customer helps: "As a customer I should now confirm" | The model playing it slips out of the role | Read samples. Tighten the prompt |
| Good per reply, bad complaints | The grader sees single replies | Grade the session |
| Scores jump with no release | The customer's model or prompt changed | Pin and version both, like the agent |

### In production

- **Repeat.** With models on both sides, one session is one sample. Run each card several times and report [pass^k](#/l/11-evals/repeated-runs). At τ-bench's 61 cents, 16 pairs run ten times cost about 98 dollars.
- **Two suites.** One-message tests on every change, sessions every night or before a release.
- **Feed the cards from production.** Tag sessions by what the customer left out. Each new kind becomes a card.
- **Compare with people.** Read ten real and ten simulated talks side by side. If you can always tell which is which, note how, and change the card.

### Harder exercises

1. Add a customer who, after the refund, also wants the desk lamp back. Which parts change: card, goal, stop rule? Which agents pass?
2. Repair `form` so that it accepts an item in place of a number. Which cells change, and does any get worse?
3. Write a customer that gives a wrong number first, `A-1099`. What does each agent do? What should a good one do?
4. Give `yes_man` a probability: it agrees wrongly in 12% of confirmations. Run `careful` 1,000 times on `slip` and compare the result with 88%.

### Interview questions

**"How do you test a support agent that holds conversations?"**
I write cards: a wish, what the customer knows, an opening, and one right end state. A simulated user plays the card against the agent in a fresh environment, with a limit. Code grades the end state. A few rules and a judge look at the whole transcript. I repeat each card and read the failures, the customer's lines first.

**"Why not grade each reply?"**
Because a session can fail with only sensible replies: the agent asks again for what it already knows. A grader with one reply in view has the same blind spot as an agent with one message in view. I use reply checks to locate a failure, not to decide it.

**"Your simulated user is a model. Why trust it?"**
I do not, before I have measured it. I read a sample, mark the lines that go against the card, and report the rate of critical errors beside the score. The τ²-bench authors found 6% to 13% in theirs. Sessions with such an error leave the score, and I say how many.

**"Can you use production logs instead?"**
For the next reply, yes: fix the conversation up to a point and grade one answer. For a whole session, no. The recorded customer answers questions that the old agent asked.

**"The new version passes more one-message tests and fewer sessions. Ship it?"**
I would look at which sessions. A likely reason is that it asks and confirms less. That finishes complete requests faster and does damage with incomplete ones. How many of our customers write complete requests decides it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which rules does a simulated customer follow, and what is on its card?

<div slot="answer">

The card holds the wish, what the customer knows, and the first message. The agent never sees it. The customer answers what it is asked, does not volunteer the rest, never invents what the card does not say, and says stop when it has what it wanted.

</div>
</recall-q>
<recall-q id="r2">

An agent had 24 good replies of 24 and served no customer. How is that possible?

<div slot="answer">

It saw only the last message, so it asked again for what it had been told. The reply grader also saw only one message, so each question looked sensible. Only a grader of the whole session sees that nothing was refunded and that the customer never finished.

</div>
</recall-q>
<recall-q id="r3">

A good agent drops from 4 of 4 to 3 of 4 without a change. What do you check first?

<div slot="answer">

The customer. In the lesson it had begun to say yes to every proposal, the wrong lamp included. Read its lines against its card. Take such sessions out of the score, report how many, and repair the customer.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="tau-bench,tau2-bench-paper,tau-bench-user-code,anthropic-demystifying-agent-evals,husain-shankar-evals-faq"></res-list>
