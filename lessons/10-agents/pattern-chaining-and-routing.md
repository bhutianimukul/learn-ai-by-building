---
id: 10-agents/pattern-chaining-and-routing
title: Patterns 1: chaining and routing
build: A chain of three model calls with a check in code between them, one retry and a clean stop. Then a router that sends each message to its own prompt, and to a person when the model names a desk that does not exist.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["system-prompt", "stateless-api"]
widget: pattern-chaining-and-routing
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - LangChain, Workflows and agents (LangGraph docs) | https://docs.langchain.com/oss/python/langgraph/workflows-agents | opened 2026-12-26
---

Not every job needs [the agent loop](#/l/10-agents/the-loop). Often you know the steps in advance, and then your code can pick them. This lesson builds the two simplest ways to do that. In a **chain**, each model call works on the reply of the one before. A **router** reads a message and picks which prompt should answer it.

### What runs on this page

- **The model is a stand-in**: a few rules in Python, not a neural network. It reads only the text it is given and makes the same mistakes every time. We wrote those mistakes into it.
- **So this page cannot tell you how often a real model is wrong**, or whether a chain writes better text than one long prompt. It shows what your code does when a step is wrong.
- **The incidents and messages are made up by us.** Token counts are an estimate, characters divided by 4. The speed of the model is a setting of ours: half a second before the first token, then 100 tokens a second.

## Predict

An engineer on call wrote these notes. The incident is still open.

```
09:15 search answers slowly
09:22 a new index build uses all the memory
09:48 build stopped, watching the numbers
```

Three model calls turn them into a public message. The first pulls out the facts, the second writes an update for customers from the facts, and the third writes a headline from the update. The first call gets one fact wrong: it says the incident ended at 09:48.

<predict-q id="p-spread" kind="number" answer="3">

Nothing checks the replies. How many of the three texts are wrong at the end?

<div slot="reveal">

**All 3.** The update says "From 09:15 to 09:48 search had problems … It is fixed." The headline says "Fixed." The second and third call did their own work well. They never saw the notes, only the text of the step before, so they had no way to notice.

</div>
</predict-q>

## Play

The box runs that chain on notes you can edit. Three things to try:

1. Press **search**, then **Run the chain**. What does the gate after the first step say, and what does the second try look like?
2. Switch the gates off and run it again. Read the headline.
3. Press **unknown** with the gates on. How many calls were made, and what was published?

<chain-desk id="desk"></chain-desk>

The player shows your last run, one call at a time.

<flow-player flow="chain-run" input-from="#desk" title="Notes, facts, update, headline"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 260" role="img" aria-label="A chain: call, gate, call, gate. A gate that finds a problem sends the step back once, and then stops the chain.">
  <text x="14" y="32" font-size="20">call 1</text>
  <path class="ink" d="M36 42 L36 62 M29 54 L36 64 L43 54"/>
  <text x="14" y="88" font-size="20">gate: code looks</text>
  <path class="ink hl" d="M12 96 Q80 103 160 95"/>
  <path class="ink" d="M36 106 L36 126 M29 118 L36 128 L43 118"/>
  <text x="14" y="152" font-size="20">call 2</text>
  <path class="ink" d="M168 82 Q214 76 204 44 Q196 24 84 26 M96 18 L82 26 L96 34"/>
  <text x="180" y="118" font-size="15" class="soft">not good:</text>
  <text x="180" y="136" font-size="15" class="soft">once more,</text>
  <text x="180" y="154" font-size="15" class="soft">then stop</text>
  <text x="14" y="204" font-size="16" class="soft">call 2 never sees</text>
  <text x="14" y="224" font-size="16" class="soft">what call 1 read</text>
</svg>
</figure>

Anthropic's guide names both patterns, and the names are widely used. **[[Prompt chaining|prompt-chaining]]** "decomposes a task into a sequence of steps, where each LLM call processes the output of the previous one". **[[Routing|prompt-routing]]** "classifies an input and directs it to a specialized followup task".

You know both shapes. A chain is a pipeline. A router is the routing table of a web server. The comparison stops at the content: a pipeline stage fails with an exception, and a model that is wrong returns a well-formed text. You have to look.

<catch-up id="stateless-api">

In this lesson: the second call gets a prompt and the facts. The notes that the first call read are not there unless your code sends them.

</catch-up>

So put a **[[gate|chain-gate]]** between the steps: a check in ordinary code that compares the reply with something it can trust. A useful gate asks a question that code can answer for certain.

| After | The gate asks | It compares with |
|---|---|---|
| facts | Is there a line that says "resolved" at that end time? | the notes |
| update | Does the text name an internal machine? | a pattern |
| headline | Is it 80 characters or shorter? | a number |

When a gate says no, send the step back once with the complaint. If the second try fails as well, stop. A person looks at it, and nothing is published.

<predict-q id="p-calls" kind="number" answer="4">

The chain has three steps. The first reply fails its gate, the second try passes, and all else is fine. How many calls to the model?

<div slot="reveal">

**4.** Two for the facts, one for the update, one for the headline. A chain that stops at the first gate makes only 2, because the later steps are never paid for.

</div>
</predict-q>

A router needs its own check. The model answers with text, and your code turns that text into a choice. What if the text is `Refunds.`, and you have no such desk?

<figure class="hand-note">
<svg viewBox="0 0 450 158" role="img" aria-label="The router's reply is text. Code looks it up in a list. On the list: that desk. Not on the list: a person.">
  <text x="12" y="34" font-size="19">message</text>
  <path class="ink" d="M86 28 L112 28 M104 21 L114 28 L104 35"/>
  <text x="122" y="34" font-size="19">model says "Refunds."</text>
  <path class="ink" d="M200 46 L200 68 M193 60 L200 70 L207 60"/>
  <text x="122" y="94" font-size="19">is it on my list?</text>
  <path class="ink hl" d="M120 102 Q180 109 258 101"/>
  <text x="290" y="80" font-size="17">yes: that desk</text>
  <text x="290" y="108" font-size="17">no: a person</text>
  <text x="12" y="146" font-size="16" class="soft">the list lives in code. the model only suggests</text>
</svg>
</figure>

The place for everything that is not on the list is the **[[fallback route|fallback-route]]**. It should be the safest one you have.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `INCIDENTS`, the four sets of notes, and `MESSAGES`, twelve messages with the right desk for each. `call(step, text)` asks the stand-in and returns its reply as text. Every call is written to the list `CALLS`.

### Step 1: a gate

A gate gets the text that went in and the reply that came out. It returns a list of problems, empty when the reply may pass. Write the complaints for the model to read, because the next try will see them.

<py-cell id="s1-gate" title="Step 1 · check the facts against the notes" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
import json

def gate_facts(notes, reply):
    try:
        facts = json.loads(reply)
    except ValueError:
        return ["the reply is not JSON"]
    found = []
    for key in ("service", "start"):
        if ____:                                  # the key is missing or empty
            found.append(f"{key} is missing")
    end = facts.get("end")                        # None while the incident is open
    if end:
        # Is there a line that starts with this time AND says resolved?
        proof = [line for line in notes.split("\n") if line.startswith(end) and ____]
        if not proof:
            found.append(f"end: no line of the notes says resolved at {end}")
    return found

for name, notes in INCIDENTS.items():
    print(f"{name:9}", gate_facts(notes, call("facts", notes)))
</script>
<script type="text/x-python" data-part="solution">
import json

def gate_facts(notes, reply):
    try:
        facts = json.loads(reply)
    except ValueError:
        return ["the reply is not JSON"]
    found = []
    for key in ("service", "start"):
        if not facts.get(key):                    # the key is missing or empty
            found.append(f"{key} is missing")
    end = facts.get("end")                        # None while the incident is open
    if end:
        # Is there a line that starts with this time AND says resolved?
        proof = [line for line in notes.split("\n") if line.startswith(end) and "resolved" in line]
        if not proof:
            found.append(f"end: no line of the notes says resolved at {end}")
    return found

for name, notes in INCIDENTS.items():
    print(f"{name:9}", gate_facts(notes, call("facts", notes)))
</script>
<script type="text/x-python" data-part="check">
_n = INCIDENTS["search"]
_good = '{"service": "search", "start": "09:15", "end": null, "cause": "x"}'
assert gate_facts(_n, _good) == [], f"These facts are right: the incident is open and end is null. Your gate said {gate_facts(_n, _good)}. The first gap must be true only when the key has no value: not facts.get(key)."
_g = gate_facts(_n, call("facts", _n))
assert _g == ["end: no line of the notes says resolved at 09:48"], f"The stand-in claims that search ended at 09:48. That line says 'watching the numbers'. The gate should complain once, and yours said {_g}. The second gap: 'resolved' in line."
assert gate_facts(INCIDENTS["checkout"], call("facts", INCIDENTS["checkout"])) == [], "checkout was resolved at 14:40 and its facts are right. Your gate refused them. Look for the word in the line, not in the time: 'resolved' in line."
_mixed = "10:00 login is slow\n10:05 watching\n10:30 resolved"
_m = gate_facts(_mixed, '{"service": "login", "start": "10:00", "end": "10:05", "cause": null}')
assert _m, "The notes say resolved at 10:30, and these facts say the end was 10:05. Your gate let that through. The word must be in the same line as the time: 'resolved' in line, not in notes."
assert gate_facts(INCIDENTS["unknown"], '{"service": null, "start": "11:20", "end": "11:50"}') == ["service is missing"], "With service null the gate should return one problem: service is missing."
assert gate_facts(_n, '{"start": "09:15"}') == ["service is missing"], "When the key is not in the reply at all, the gate should say so and not crash. Use facts.get(key)."
</script>
<div data-hint>The first gap: <code>not facts.get(key)</code> is true when the key is absent, null or empty.</div>
<div data-hint>The second gap looks at one line: <code>"resolved" in line</code>.</div>
</py-cell>

Two of the four are refused. In `search` the end time is invented. In `unknown` nobody knew which service it was, and no second try can fix that.

This gate can prove a claim wrong or unproven. It cannot prove that the text is good. A line that says "not resolved yet" would fool it.

### Step 2: one more try, then stop

`run_step` calls the model, asks the gate, and gives the step one more chance. The second request has to hold the original text again, because the model remembers nothing. If the last try fails too, `run_step` raises `Stopped`.

<py-cell id="s2-step" title="Step 2 · a step with a gate" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
def run_step(step, text, gate, tries=2):
    ask = text
    for _ in range(tries):
        reply = call(step, ask)
        problems = gate(text, reply)
        if ____:                                  # nothing to complain about
            return reply
        # The original text again, the refused reply, and what was wrong with it.
        ask = text + REFUSED + reply + FIX + ____
    ____                                          # every try failed: Stopped(step, problems)

print(run_step("facts", INCIDENTS["search"], gate_facts))
for c in CALLS:
    print(c)
</script>
<script type="text/x-python" data-part="solution">
def run_step(step, text, gate, tries=2):
    ask = text
    for _ in range(tries):
        reply = call(step, ask)
        problems = gate(text, reply)
        if not problems:                          # nothing to complain about
            return reply
        # The original text again, the refused reply, and what was wrong with it.
        ask = text + REFUSED + reply + FIX + "; ".join(problems)
    raise Stopped(step, problems)                 # every try failed: Stopped(step, problems)

print(run_step("facts", INCIDENTS["search"], gate_facts))
for c in CALLS:
    print(c)
</script>
<script type="text/x-python" data-part="check">
CALLS.clear()
_r = run_step("facts", INCIDENTS["search"], gate_facts)
assert _r is not None, "run_step returned nothing. When the gate finds no problem, return the reply."
assert '"end": null' in _r, f"The second try should have fixed the end time, and yours returned {_r}. Is the first gap `not problems`? And does the new request hold the complaint: '; '.join(problems)?"
assert len(CALLS) == 2, f"search needs two calls: one refused, one good. Yours made {len(CALLS)}."
CALLS.clear()
run_step("facts", INCIDENTS["checkout"], gate_facts)
assert len(CALLS) == 1, f"The facts of checkout pass at once, so one call is enough. Yours made {len(CALLS)}."
CALLS.clear()
try:
    _u = run_step("facts", INCIDENTS["unknown"], gate_facts)
except Stopped as _e:
    assert _e.step == "facts" and _e.problems == ["service is missing"], f"Pass the step and its problems on: raise Stopped(step, problems). Yours carries {_e.step!r} and {_e.problems!r}."
else:
    raise AssertionError(f"In `unknown` both tries fail, and run_step returned {_u!r}. A reply that failed its gate must not travel on, and neither must None. Use: raise Stopped(step, problems).")
assert len(CALLS) == 2, f"Two tries, so two calls. Yours made {len(CALLS)}."
</script>
<div data-hint>An empty list means the gate is happy: <code>if not problems:</code>. The complaint must be text: <code>"; ".join(problems)</code>. <code>TypeError: can only concatenate str</code> means you added the list itself.</div>
<div data-hint>The last line belongs after the loop: <code>raise Stopped(step, problems)</code>. If <code>search</code> ends in <code>Stopped</code>, the second try did not see the complaint: look at what you add after <code>FIX</code>.</div>
</py-cell>

The second request is longer, 115 tokens against 67, because it carries the first one, the refused reply and the complaint. A retry costs more than a first try.

### Step 3: the chain and its bill

Now connect the steps. `STEPS` holds three pairs of a name and its gate. The reply of each step is the text of the next.

<py-cell id="s3-chain" title="Step 3 · three steps in a row" uses="prompt_chain" needs="s1-gate,s2-step">
<script type="text/x-python" data-part="starter">
def chain(notes):
    done, text = {}, notes
    for step, gate in STEPS:
        reply = run_step(step, ____, gate)
        done[step] = reply
        text = ____                              # what does the next step read?
    return done

for name, notes in INCIDENTS.items():
    CALLS.clear()
    try:
        texts = chain(notes)
        print(f"{name}: {texts['headline']}")
        print("   chain     ", bill(CALLS))
        print("   one prompt", one_prompt(notes, texts.values()))
    except Stopped as why:
        print(f"{name}: a person has to look. {why}")
        print("   chain     ", bill(CALLS))
</script>
<script type="text/x-python" data-part="solution">
def chain(notes):
    done, text = {}, notes
    for step, gate in STEPS:
        reply = run_step(step, text, gate)
        done[step] = reply
        text = reply                             # what does the next step read?
    return done

for name, notes in INCIDENTS.items():
    CALLS.clear()
    try:
        texts = chain(notes)
        print(f"{name}: {texts['headline']}")
        print("   chain     ", bill(CALLS))
        print("   one prompt", one_prompt(notes, texts.values()))
    except Stopped as why:
        print(f"{name}: a person has to look. {why}")
        print("   chain     ", bill(CALLS))
</script>
<script type="text/x-python" data-part="check">
CALLS.clear()
_d = chain(INCIDENTS["search"])
assert isinstance(_d, dict) and list(_d) == ["facts", "update", "headline"], f"chain should return the three replies under the names facts, update and headline. Yours returned {_d!r}."
assert _d["update"].startswith("Since 09:15 search"), f"The update should be written from the checked facts. Yours is {_d['update']!r}."
assert _d["headline"] == "Since 09:15 search has had problems. Not fixed yet.", f"The headline should be written from the update. Yours is {_d['headline']!r}. After each step, text must become that step's reply."
assert [c["step"] for c in CALLS] == ["facts", "facts", "update", "headline"], f"Expected four calls: facts twice, then update and headline. Yours: {[c['step'] for c in CALLS]}."
try:
    chain(INCIDENTS["unknown"])
except Stopped:
    pass
else:
    raise AssertionError("unknown must stop the chain. Do not catch Stopped inside chain().")
</script>
<div data-hint>The step reads <code>text</code>, and after the step <code>text = reply</code>.</div>
<div data-hint>"The update step got text that is not the facts" means every step was given the notes. Replace <code>text</code> at the end of each round.</div>
</py-cell>

Look at `checkout`, where nothing went wrong. The chain read 190 tokens and took 2.2 seconds. One prompt that asks for all three texts reads 132 and takes 1.19. The calls of a chain wait for each other, so their times add up. Anthropic's guide calls it a trade: "latency for higher accuracy, by making each LLM call an easier task."

What the money buys here is the place to put a gate. With one prompt, the facts and the headline arrive together, and the headline is already built on the wrong fact.

### Step 4: read the router's reply

Second pattern. `call("router", message)` returns text such as `Billing.`, with a capital letter and a full stop, although the prompt asked for one plain word. Turn it into a desk. `ROUTES` is a dictionary with the prompt of each desk, so its keys are your list.

<py-cell id="s4-route" title="Step 4 · a desk, or a person" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
def read_route(reply, fallback="person"):
    word = reply.strip().rstrip(".").____         # "Billing." and "billing" are the same desk
    return word if ____ else fallback             # only a desk on our list

for message, right in MESSAGES:
    reply = call("router", message)
    desk = read_route(reply)
    print("ok   " if desk == right else "WRONG" if desk != "person" else "hand ", f"{desk:9} {reply:31} {message}")
</script>
<script type="text/x-python" data-part="solution">
def read_route(reply, fallback="person"):
    word = reply.strip().rstrip(".").lower()      # "Billing." and "billing" are the same desk
    return word if word in ROUTES else fallback   # only a desk on our list

for message, right in MESSAGES:
    reply = call("router", message)
    desk = read_route(reply)
    print("ok   " if desk == right else "WRONG" if desk != "person" else "hand ", f"{desk:9} {reply:31} {message}")
</script>
<script type="text/x-python" data-part="check">
assert read_route("Billing.") == "billing", f"'Billing.' names the billing desk. Yours gave {read_route('Billing.')!r}. Make it lower case with .lower(), with the brackets."
assert read_route(" incident\n") == "incident", "Spaces and line breaks around the word do not matter. Keep .strip()."
assert read_route("Refunds.") == "person", f"There is no desk called refunds, so a person should get it. Yours gave {read_route('Refunds.')!r}. Test the word against the list: word in ROUTES."
assert read_route("This is not billing.") == "person", f"'This is not billing.' is not the name of a desk. Yours gave {read_route('This is not billing.')!r}. Compare the whole reply. Do not search for a desk's name inside it."
assert read_route("bill") == "person", "'bill' is only a part of a name. Use `word in ROUTES`, which compares whole keys."
assert read_route("") == "person", "An empty reply should go to a person."
assert read_route("hm", fallback="howto") == "howto", "Return the fallback that was passed in, not the word person."
assert score(lambda m: read_route(call("router", m))) == {"right": 9, "to a person": 1, "wrong desk": 2}, f"Over the twelve messages: 9 right, 1 to a person, 2 at a wrong desk. Yours: {score(lambda m: read_route(call('router', m)))}."
</script>
<div data-hint>Python strings have <code>.lower()</code>.</div>
<div data-hint><code>word in ROUTES</code> is true when the word is one of the dictionary's keys.</div>
</py-cell>

Nine right, and one goes to a person who did not strictly have to see it. The two marked `WRONG` are worse: `billing` is a real desk, so your check has nothing to object to. A gate on the *form* of an answer cannot see that the answer is wrong. For that you need messages with known labels, like these twelve. Twelve is enough to find bugs and far too few to give a rate.

## Break it

<break-it id="b1">

**Experiment 1: one gate at the end.** A colleague wants fewer checks: "Test the final headline. If that is good, the rest was good." The cell removes the first two gates.

<predict-q id="b1-p" kind="number" answer="4">

How many of the four incidents get published?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · only the last gate" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
last_only = [("facts", no_gate), ("update", no_gate), ("headline", gate_headline)]
for name, notes in INCIDENTS.items():
    texts = chain(notes, last_only)
    print(name)
    print("   ", texts["update"])
    print("   ", texts["headline"])
</script>
</py-cell>

<div slot="why">

**All 4, and three of them should not have been.** `search` is announced as fixed while engineers are still watching it. `exports` tells customers about `worker-eu-07`. `unknown` says "our service had problems", which helps nobody.

The last gate asked an honest question, is the headline short enough, and got an honest yes. By then the evidence was gone: the headline does not contain the notes. Put a check where the thing it compares with is still at hand. That is right after the step that can get it wrong.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a default desk.** Somebody finds the person slow and writes `fallback="howto"`, so that every message gets an automatic answer.

<predict-q id="b2-p" kind="number" answer="4">

With a person as the fallback, 2 of the 12 messages reached a wrong desk. How many now?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the fallback is a desk" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
for fallback in ("person", "howto"):
    print(fallback, score(lambda message: route(message, fallback)))
print()
for message, right in MESSAGES:
    if call("router", message).rstrip(".").lower() not in ROUTES:
        print("not on the list:", message)
</script>
</py-cell>

<div slot="why">

**4.** The refund and the student event now go to the desk that explains buttons. On a dashboard this looks like progress: nothing waits for a person any more. "Right" fell from 9 to 8, and "wrong desk" doubled, but you only see that because these messages have labels.

It is the same choice as in a permission check: [fail closed](#/l/10-agents/human-approval) or fail open. A default that answers hides the cases you did not think of. If no person is available, let the fallback say so and take a contact address. And count how often it is used, because a rise means your customers ask for something new.

</div>
</break-it>

## In real models

The code you wrote stays the same with a real model. What changes is who makes the mistakes, and how often.

- **The names are shared.** LangChain's docs describe the same two patterns: "Prompt chaining is when each LLM call processes the output of the previous call", used for tasks "that can be broken down into smaller, verifiable steps". The word *verifiable* is the useful one. If you cannot say what a gate would check, you may not have found a good place to cut. <claim-tag kind="documented"></claim-tag>
- **When to chain.** Anthropic's guide: when a task splits cleanly into fixed steps. Its examples are marketing copy that is then translated, and an outline that is checked before the document is written.
- **When to route.** When there are distinct kinds of input that are better handled apart. The guide gives the reason: "Without this workflow, optimizing for one kind of input can hurt performance on other inputs." Each desk's prompt can change without a risk for the others.
- **The router need not be a language model.** The guide says it can be done "either by an LLM or a more traditional classification model/algorithm". If a rule or a small [[classifier]] is right often enough, it is faster.
- **Hold the router to your list.** With [structured output](#/l/8-building/structured-output) you can limit the reply to the names of your desks. Then add one more name, such as `none`. Without it, a model that is held to three desks must pick one of them for the student event.
- **A route can lead to a different model.** Easy messages to a cheap one, hard ones to a strong one. That is a question about money, and it has [its own lesson](#/l/12-production/routing-cheap-and-strong).

**What to do with this as an engineer**

1. Start with one prompt. Cut it when you can name the check that goes between the parts.
2. Give every gate something to compare with: the input, a list, a number.
3. Allow one retry with the complaint, then stop. Log which gate stopped it.
4. Make the fallback route a person or an honest "I cannot answer this", and count it.

## Go deeper

### What a gate is worth

Let each step be right with chance *q*. With *n* steps and no gates, everything is right with chance *q*ⁿ, if the steps fail independently of each other. For 90% and three steps that is 0.9 × 0.9 × 0.9 = 0.729.

Add a gate that notices a wrong reply with chance *c*, and one retry that is again right with chance *q*. One step can now end in three ways:

- **right**: right at once, or wrong, noticed, and right the second time: *q* + (1 − *q*) × *c* × *q*
- **stopped**: wrong and noticed, twice: ((1 − *q*) × *c*)²
- **silently wrong**: all that is left

With 90% and a gate that notices 80%: right = 0.9 + 0.1 × 0.8 × 0.9 = 0.972. Stopped = 0.08 × 0.08 = 0.0064. Silently wrong = 0.0216, down from 0.1.

<py-cell id="d1-worth" title="Exercise · three steps with gates">
<script type="text/x-python" data-part="starter">
def one_step(q, c):
    """right, stopped, silently wrong"""
    right = q + ____
    stopped = ((1 - q) * c) ** 2
    return right, stopped, 1 - right - stopped

def whole_chain(q, c, n):
    right, stopped, _ = one_step(q, c)
    all_right = ____                             # every one of the n steps is right
    any_stop = 1 - (1 - stopped) ** n            # at least one step stops the chain
    return all_right, any_stop, 1 - all_right - any_stop

for c in (0, 0.5, 0.8, 1):
    a, s, w = whole_chain(0.9, c, 3)
    print(f"gate notices {c:4.0%}:  right {a:.3f}   stopped {s:.3f}   silently wrong {w:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def one_step(q, c):
    """right, stopped, silently wrong"""
    right = q + (1 - q) * c * q
    stopped = ((1 - q) * c) ** 2
    return right, stopped, 1 - right - stopped

def whole_chain(q, c, n):
    right, stopped, _ = one_step(q, c)
    all_right = right ** n                       # every one of the n steps is right
    any_stop = 1 - (1 - stopped) ** n            # at least one step stops the chain
    return all_right, any_stop, 1 - all_right - any_stop

for c in (0, 0.5, 0.8, 1):
    a, s, w = whole_chain(0.9, c, 3)
    print(f"gate notices {c:4.0%}:  right {a:.3f}   stopped {s:.3f}   silently wrong {w:.3f}")
</script>
<script type="text/x-python" data-part="check">
_r = one_step(0.9, 0.8)
assert abs(_r[0] - 0.972) < 1e-9, f"With q = 0.9 and c = 0.8 one step is right with chance 0.972. Yours gives {_r[0]:.4f}. The second part is: wrong (1 - q), noticed c, right the second time q, multiplied."
assert abs(one_step(0.9, 0)[0] - 0.9) < 1e-9, "A gate that notices nothing changes nothing: right should stay 0.9."
_w = whole_chain(0.9, 0.8, 3)
assert abs(_w[0] - 0.918330048) < 1e-9, f"Three steps are all right with chance 0.972 × 0.972 × 0.972 = 0.918. Yours gives {_w[0]:.3f}. Use a power, not a product with n."
assert abs(whole_chain(0.9, 0, 3)[0] - 0.729) < 1e-9, "Without gates three steps give 0.729."
</script>
<div data-hint>Three things must happen one after the other: wrong, noticed, right. Multiply their chances: <code>(1 - q) * c * q</code>.</div>
<div data-hint>All of n independent steps: <code>right ** n</code>.</div>
</py-cell>

With gates that notice 80%, the silent mistakes fall from 27.1% to 6.3%, and 1.9% of the runs stop for a person. The first number is the one that reaches customers.

Two warnings about this arithmetic. Real steps are not independent: a hard input makes every step more likely to fail. And a retry is not a fresh roll of the dice. A model that misread the notes once may misread them again, which is why the complaint has to say what was wrong.

A gate can also be wrong in the other direction and refuse a good reply. That costs a retry, and twice in a row it costs a person's time. Count false alarms too.

### One message, two desks

Both `WRONG` messages hold words of two desks: "Your invoice page returns errors" and "Exports are down and I was charged twice". Both went to billing. Each is a tie, and on a tie the stand-in takes the desk that comes first in its list. The second one needs both desks. A router that must give one name loses half of it, whatever it picks.

Another prompt asks for every desk that applies. The stand-in then answers `Billing, incident.` Read that reply.

<py-cell id="d2-many" title="Exercise · more than one desk" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
def read_routes(reply):
    """Every desk in the reply, once each. A person joins when any part is not on the list."""
    desks = []
    for part in ____:                            # "Billing, incident." holds two parts
        word = part.strip().rstrip(".").lower()
        desk = word if word in ROUTES else "person"
        if ____:                                 # never the same desk twice
            desks.append(desk)
    return desks

for message, right in MESSAGES:
    desks = read_routes(call("router-all", message))
    print("ok     " if right in desks else "missed ", f"{', '.join(desks):19}", message)
</script>
<script type="text/x-python" data-part="solution">
def read_routes(reply):
    """Every desk in the reply, once each. A person joins when any part is not on the list."""
    desks = []
    for part in reply.split(","):                # "Billing, incident." holds two parts
        word = part.strip().rstrip(".").lower()
        desk = word if word in ROUTES else "person"
        if desk not in desks:                    # never the same desk twice
            desks.append(desk)
    return desks

for message, right in MESSAGES:
    desks = read_routes(call("router-all", message))
    print("ok     " if right in desks else "missed ", f"{', '.join(desks):19}", message)
</script>
<script type="text/x-python" data-part="check">
assert read_routes("Billing, incident.") == ["billing", "incident"], f"'Billing, incident.' names two desks. Yours gave {read_routes('Billing, incident.')}. Split the reply at the commas: reply.split(',')."
assert read_routes("Howto.") == ["howto"], f"One name gives a list with one desk. Yours gave {read_routes('Howto.')}."
assert read_routes("billing, Billing.") == ["billing"], f"The same desk twice would answer the customer twice. Yours gave {read_routes('billing, Billing.')}. Test: desk not in desks."
assert read_routes("incident, refunds") == ["incident", "person"], f"One part is a real desk and one is not, so both the desk and a person get it. Yours gave {read_routes('incident, refunds')}."
assert read_routes("") == ["person"], "An empty reply should go to a person."
</script>
<div data-hint><code>reply.split(",")</code> gives the parts between the commas.</div>
<div data-hint>Compare after the fallback was applied: <code>if desk not in desks:</code>.</div>
</py-cell>

Now 11 of 12 messages reach the right desk, among others. The price: two desks answer one customer. Somebody has to join the two answers, or the customer gets two emails that do not know of each other. And a router that always named every desk would score 11 of 12 as well. So count the unneeded desks next to the hits. The two numbers are [recall and precision](#/l/9-rag/retrieval-metrics).

### Is a router cheaper than one long prompt?

The other design has no router: one prompt with the rules of all three desks. Compare only what is read, since the answers would be the same length.

<py-cell id="d3-bill" title="The input of twelve messages" uses="prompt_chain">
<script type="text/x-python" data-part="starter">
rules = {desk: tokens(prompt) for desk, prompt in ROUTES.items()}
everything = tokens(" ".join(ROUTES.values()))
pick = tokens(PROMPTS["router"])
print("rules:", rules, "  all together:", everything, "  router prompt:", pick)

long_prompt = sum(everything + tokens(m) for m, _ in MESSAGES)
routed = 0
for m, _ in MESSAGES:
    desk = route(m)
    routed += pick + tokens(m)                           # the router reads the message
    routed += rules[desk] + tokens(m) if desk in rules else 0    # and the desk reads it again
print("one long prompt:", long_prompt, "  with a router:", routed)

for desk in rules:                                       # everything + m  against  pick + m + rules + m
    print(f"{desk:9} the router reads less while the message is under {everything - pick - rules[desk]} tokens")
</script>
</py-cell>

On these short messages the router reads 1,033 tokens and the long prompt 2,123. Two of the twelve went to a person and were not answered, which is part of the saving.

Look at the last lines. With a router, the message itself is read twice. For the how-to desk that pays off below 110 tokens, about 440 characters. A forwarded email thread is longer than that. Then the router costs more tokens, unless the desks' prompts are much longer than ours. Three more things move the point:

- **Time.** The router is one more call in front of every answer. With our settings its one-word reply takes about half a second.
- **Caching.** A long prompt that never changes can be [cached](#/l/12-production/prompt-and-semantic-caching) and then costs a fraction. That helps the design without a router.
- **What it reads.** A router may not need the whole message. The first few hundred characters may do. Test that with your labels.

Tokens are rarely the best reason to route. Being able to change one desk without testing the other two is.

### Where to cut a task

A chain has a hidden cost: what a step does not pass on is gone. The update is written from four fields. If the notes said that orders were lost, and no field exists for that, no later step can mention it. Three ways to deal with it:

| Choice | Good | Bad |
|---|---|---|
| Pass only the reply of the step before | Small, easy to test, one contract between two steps | What the contract lacks is lost |
| Pass the reply and the original input | The next step can look things up | More tokens, and it may contradict the checked facts |
| Pass a record that grows, with a field per step | Every step takes what it needs, and you can store it | You own a schema and its versions |

The record also answers a question from operations: can I start again at step 3? If each step's checked reply is saved under the id of the run, a crash costs one step and not the whole chain. That is the job queue you already know, with one addition. Save the version of the prompt with the reply, or a restart mixes texts from two versions.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The final text is well written and wrong | An early step was wrong and nothing compared it with the input | Read the replies in order. The first wrong one names the missing gate |
| A gate never fires | It checks form only, or its test is always true | Feed it a bad reply on purpose. A gate without a failing test is a comment |
| The second try repeats the mistake | The complaint is vague, or the original text was not sent again | Print the second request in full |
| The router's accuracy drops after a prompt change | The model now writes "Desk: billing" and the reader sends it to the fallback | Log the raw reply next to the desk. Alert on the share of the fallback |
| Messages reach a wrong desk for no clear reason | The reader searches for a name inside the reply | Test with "this is not billing" |
| One desk gets worse after another desk was improved | The two share a prompt or a paragraph | Keep one file per desk, with its own test messages |

### In production

- **One [trace](#/l/12-production/traces) per run**, with a span for each call and each gate. Without the gate's verdict in the trace, a stopped chain looks like a crash.
- **A time limit for the whole chain**, not only for each call. Three calls of 20 seconds with retries can take two minutes.
- **Test each step alone** with saved inputs, and the chain as a whole with a few. A change in step 1 changes the input of all others.
- **A gate may be a model.** When no code can answer the question, such as "is the tone right?", another model can judge. It brings its own errors, and you have to measure it like any other step.
- **If the steps change with the input, stop chaining.** Then code cannot hold the plan. The next pattern lets [a lead model split the work](#/l/10-agents/pattern-orchestrator), and [workflow or agent](#/l/10-agents/workflow-or-agent) compares fixed code with a loop.

### Harder exercises

1. Write notes that fool `gate_facts`: the last line says "not resolved yet". Fix the gate. Then find a sentence that fools the fixed one.
2. Add a gate that compares the times in the update with those in the facts. Which mistake would it catch that `gate_update` does not?
3. Save each step's reply in a dictionary under the incident's name, and make `chain` skip the steps that are already there. Stop it after step 2, start it again and count the calls.
4. Give the router a second chance before the fallback: "Refunds is not a desk. The desks are …". Our stand-in ignores the complaint. What would you measure with a real model to decide if the second call is worth it?
5. Swap the order of `billing` and `incident` in `WORDS`. The number of right answers changes. What does that tell you about a test with twelve messages?

### Interview questions

**When would you split one prompt into a chain?**
When the task has fixed parts and I can name a check between them. The check is what I buy. I pay with added latency, since the calls wait for each other, and with repeated input. If I cannot say what the gate would test, I keep one prompt.

**Your chain produced a confident and wrong status update. How do you find the cause?**
I read the stored replies in order and find the first one that disagrees with its input. The steps after it only saw that reply, so they are not the cause. Then I add a gate at that place and this case as its test.

**What does your router do when the model answers with something unexpected?**
It compares the whole reply, cleaned of case and punctuation, with a list in code. Anything else goes to a fallback that cannot do harm: a person or an honest refusal. I log the raw reply and alert on the fallback's share.

**The router sends every message to a valid desk. Is it good?**
I cannot tell. A valid name says nothing about the right name. I need labelled messages, a count per desk, and I would look first at messages with two topics.

**Is routing always cheaper than one big prompt?**
No. The message is read twice and there is one more call. It reads less when the unused rules are longer than the message plus the router's own prompt. With caching, the long prompt gets cheaper still. I would route for separation, and check the bill.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why can the last step of a chain not catch a mistake that the first step made?

<div slot="answer">

It never sees what the first step read. It gets only the reply of the step before, and a wrong fact in a well-formed text looks like any other fact. The check belongs right after the first step, where the original input is still at hand.

</div>
</recall-q>
<recall-q id="r2">

A gate refuses a reply. What goes into the second request, and what happens if that fails too?

<div slot="answer">

The original text again, because the model remembers nothing, then the refused reply and the exact complaint. If the second try fails, the chain stops and a person looks at it. The later steps are not run.

</div>
</recall-q>
<recall-q id="r3">

The router's model answers `Refunds.` and you have no such desk. What should your code do, and what can it not notice?

<div slot="answer">

Compare the cleaned reply with the list in code, find no match, and use the fallback: a person, not a default desk. It cannot notice a valid name that is the wrong desk. Only messages with known labels show that.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-building-effective-agents,langgraph-workflows-agents"></res-list>
