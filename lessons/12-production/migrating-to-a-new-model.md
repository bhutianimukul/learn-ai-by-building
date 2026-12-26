---
id: 12-production/migrating-to-a-new-model
title: Ship 3b: migrating to a new model
build: A migration runbook as code. It finds what the new model refuses, shows which answers broke, repairs the prompt one edit at a time, and names the next step from the evidence and the days left.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["eval-basics", "api-request"]
widget: migrating-to-a-new-model
sources:
  - Anthropic, Claude Opus 5.6 migration guide | https://platform.claude.com/docs/en/models/opus-5-6/migration-guide | opened 2026-12-26
  - Anthropic, Claude Haiku 5.5 migration guide | https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide | opened 2026-12-26
  - Anthropic, Model deprecations | https://platform.claude.com/docs/en/about-claude/model-deprecations | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, Deprecations and migration guidance | https://developers.openai.com/api/docs/deprecations | opened 2026-12-26
  - OpenAI, GPT-6 migration quickstart | https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra | opened 2026-12-26
---

An email says that the model behind your assistant ends in four weeks. The replacement is newer, better in every table, and cheaper per token. You change one string, and the assistant gets worse.

That is normal. Your prompt was tuned for the old model, often without anybody noticing. This lesson is the plan of work between the email and the date.

### What runs on this page

**No model runs here.** "Old" and "new" are stand-ins: small functions with habits that we invented. The new one knows more, and it follows the prompt to the letter. They say nothing about any vendor's model. We chose the settings so that both get the same total, because that case teaches the most. The refused settings, dates and prices are real, from the vendors' pages on 26 December 2026.

## Predict

A help assistant is tested on 120 cases. The old model gets 90 right. You change the model and nothing else in the prompt. The new model also gets 90 right.

<predict-q id="p-same" kind="choice">

How many cases that worked before can be broken now?

- None: the score is the same
- At most 1 or 2
- <span data-correct>Up to 30</span>

<div slot="reveal">

**Up to 30.** The new model may fail 30 cases, and all of them may be ones that worked, if it repaired 30 others. On this page it is 19 broken and 19 fixed.

For your average, nothing happened. For the users behind those 19, the product broke today.

</div>
</predict-q>

## Play

The old model has 27 days left. The table compares it with the new model, case by case.

1. Read the table with no edits. Which kinds of case got better, and which got worse?
2. Press **ask for thorough answers**. It sounds harmless. What does it do?
3. Undo it. Find the edits that leave nothing broken. Compare **delete the ALWAYS line** with **offer a person when asked**.
4. Then move the days down to 7.

<move-bench id="move"></move-bench>

The player walks through the move with your edits.

<flow-player flow="move-run" input-from="#move" title="From the old model to the next step"></flow-player>

## The idea

<catch-up id="api-request">

In this lesson: the request names a model, a few settings and a list of messages. A new model can refuse some of those settings.

</catch-up>

A prompt and a model are a **pair**. You tested the pair. Change one half, and the test result is gone. You know this from a major version of a database: the queries are the same, the planner is not. The comparison stops at the error message. A changed model gives you no failing query, only a different answer.

Three things break, and they need different repairs:

| What breaks | How you notice | Repair |
|---|---|---|
| **The request.** A setting is refused | An error, at once | Change the code |
| **The limits.** The same text is more tokens | Cut-off replies, a higher bill | Measure again |
| **The behaviour.** The prompt has another effect | Only an eval shows it | Edit the prompt |

Do them in this order. If the request is wrong or replies are cut off, the eval measures your code and not the model.

<figure class="hand-note">
<svg viewBox="0 0 460 216" role="img" aria-label="The runbook on a time line. Today: save a baseline from the old model. Then repair the request, run the eval, edit the prompt, canary, everybody. The old model must still answer until the canary is over. Then the retirement date.">
  <path class="ink" d="M16 92 L440 92"/>
  <path class="ink" d="M20 82 L20 102 M96 84 L96 100 M186 84 L186 100 M280 84 L280 100 M356 84 L356 100"/>
  <path class="ink hl" d="M436 70 L436 114"/>
  <text x="8" y="72" font-size="17">baseline</text>
  <text x="76" y="126" font-size="17">request</text>
  <text x="150" y="72" font-size="17">eval + edits</text>
  <text x="250" y="126" font-size="17">canary</text>
  <text x="334" y="72" font-size="17">all</text>
  <text x="398" y="60" font-size="17">the end</text>
  <path class="ink" d="M282 146 Q340 156 354 108 M346 116 L355 106 L362 118"/>
  <text x="148" y="164" font-size="17">time to go back</text>
  <text x="8" y="196" font-size="17" class="soft">after the date there is no way back and no comparison</text>
</svg>
</figure>

**The date is a wall, not a deadline.** Until then you can compare the two models, and go back to the old one. After it you can do neither. So the first task is not to try the new model. It is to run your eval on the **old** one and save every answer, time and token count.

<predict-q id="p-edit" kind="choice">

The prompt says "ALWAYS offer to connect the customer to a person." The old model did this now and then. The new one does it in half of all "thanks, bye" cases. What is the best repair?

- Delete the line
- <span data-correct>Say when: only if the customer asks, or if the pages do not hold the answer</span>
- Add "but do not overdo it"

<div slot="reveal">

**Say when.** Somebody wrote ALWAYS in capitals because an older model ignored the line. The wish behind it was real: people who ask for a person must get one. Delete the line, and 5 of those 10 cases fail here. A model that follows instructions well needs the actual rule, not a louder one.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: what will be refused?

Before you spend money on an eval, check the request. The rules here are for a move from `claude-opus-4-5` to `claude-opus-5-6`, from Anthropic's guide.

<py-cell id="s1-request" title="Step 1 · read the guide as code" uses="move_desk">
<script type="text/x-python" data-part="starter">
def refused(request):
    found = []
    for name in ("temperature", "top_p", "top_k"):
        if name in request:
            found.append(f"remove {name}")
    if request.get("thinking", {}).get("type") in ____:              # a token budget, or thinking switched off
        found.append("set an effort level instead of thinking")
    if ____:                                                         # prefill: the list ends with a half-written reply
        found.append("end with a user turn")
    return found

today = {"model": "claude-opus-4-5-20251101", "max_tokens": 400, "temperature": 0, "thinking": {"type": "disabled"},
         "messages": [{"role": "user", "content": "Fill in the return form."}, {"role": "assistant", "content": "{"}]}
print(refused(today))
</script>
<script type="text/x-python" data-part="solution">
def refused(request):
    found = []
    for name in ("temperature", "top_p", "top_k"):
        if name in request:
            found.append(f"remove {name}")
    if request.get("thinking", {}).get("type") in ("enabled", "disabled"):   # a token budget, or thinking switched off
        found.append("set an effort level instead of thinking")
    if request["messages"][-1]["role"] == "assistant":               # prefill: the list ends with a half-written reply
        found.append("end with a user turn")
    return found

today = {"model": "claude-opus-4-5-20251101", "max_tokens": 400, "temperature": 0, "thinking": {"type": "disabled"},
         "messages": [{"role": "user", "content": "Fill in the return form."}, {"role": "assistant", "content": "{"}]}
print(refused(today))
</script>
<script type="text/x-python" data-part="check">
_u, _a = {"role": "user", "content": "x"}, {"role": "assistant", "content": "y"}
assert refused({"messages": [_u]}) == [], f"This request is fine. You found {refused({'messages': [_u]})}."
assert refused({"messages": [_u, _a, _u]}) == [], "An assistant turn in the middle is an ordinary conversation. Only the LAST message matters: request['messages'][-1]."
assert len(refused({"messages": [_u, _a]})) == 1, "This list ends with an assistant turn, a prefill. Look at the role of the last message."
assert len(refused({"messages": [_u], "thinking": {"type": "enabled", "budget_tokens": 8000}})) == 1, "A thinking budget is refused. Its type is 'enabled'."
assert len(refused({"messages": [_u], "thinking": {"type": "disabled"}})) == 1, "Thinking cannot be switched off on this model. The type 'disabled' is refused too."
assert refused({"messages": [_u], "thinking": {"type": "adaptive"}}) == [], "The type 'adaptive' is accepted. Name only 'enabled' and 'disabled'."
</script>
<div data-hint>The guide's two refused types are <code>"enabled"</code> (with a budget) and <code>"disabled"</code>.</div>
<div data-hint><code>("enabled", "disabled")</code>, and <code>request["messages"][-1]["role"] == "assistant"</code></div>
</py-cell>

An [[effort level|reasoning-effort]] says how much a model thinks before it answers. It replaces the older switches.

Each refused setting did a job. The [[prefill]] `{` made the reply start as JSON. Temperature 0 kept answers steadier. When you remove a setting, write down who does its job now. For JSON it is [structured output](#/l/8-building/structured-output). For steady answers no other setting on this page takes over, so run each case several times and see how much the answers differ.

### Step 2: case by case

This is the [paired comparison](#/l/11-evals/comparing-two-versions) of the evals module, split by kind of case.

<py-cell id="s2-compare" title="Step 2 · the same total, other failures" uses="move_desk">
<script type="text/x-python" data-part="starter">
def compare_runs(before, after):
    """Two dicts {case id: right or wrong}. Returns the ids that were fixed and those that broke."""
    fixed = [i for i in before if ____]
    broken = [i for i in before if ____]
    return fixed, broken

old, new = run("old", PROMPT), run("new", PROMPT)            # stand-ins, same prompt, same 120 cases
fixed, broken = compare_runs(old, new)
print(f"old {sum(old.values())} right, new {sum(new.values())} right, {len(fixed)} fixed, {len(broken)} broken")
for kind, n in KINDS:
    print(f"{kind:7} of {n:2}: old {sum(old[i] for i in old if i.startswith(kind)):2}, new {sum(new[i] for i in new if i.startswith(kind)):2}")
for i in broken[:1] + broken[-1:]:
    print(i, "->", fault("new", PROMPT, next(c for c in CASES if c["id"] == i)))
</script>
<script type="text/x-python" data-part="solution">
def compare_runs(before, after):
    """Two dicts {case id: right or wrong}. Returns the ids that were fixed and those that broke."""
    fixed = [i for i in before if after[i] and not before[i]]
    broken = [i for i in before if before[i] and not after[i]]
    return fixed, broken

old, new = run("old", PROMPT), run("new", PROMPT)            # stand-ins, same prompt, same 120 cases
fixed, broken = compare_runs(old, new)
print(f"old {sum(old.values())} right, new {sum(new.values())} right, {len(fixed)} fixed, {len(broken)} broken")
for kind, n in KINDS:
    print(f"{kind:7} of {n:2}: old {sum(old[i] for i in old if i.startswith(kind)):2}, new {sum(new[i] for i in new if i.startswith(kind)):2}")
for i in broken[:1] + broken[-1:]:
    print(i, "->", fault("new", PROMPT, next(c for c in CASES if c["id"] == i)))
</script>
<script type="text/x-python" data-part="check">
_f, _b = compare_runs({"a": True, "b": True, "c": False, "d": False}, {"a": True, "b": False, "c": True, "d": False})
assert (_f, _b) != (["b"], ["c"]), "You swapped them. Fixed means wrong before and right after."
assert "d" not in _b, "Case d was wrong before and is still wrong. That is not broken by the move. Broken means right before."
assert "a" not in _f, "Case a was right before. Fixed means wrong before and right after."
assert (_f, _b) == (["c"], ["b"]), f"c was fixed and b was broken. Yours: fixed {_f}, broken {_b}."
</script>
<div data-hint>Broken: it was right before, and now it is not.</div>
<div data-hint><code>after[i] and not before[i]</code>, and <code>before[i] and not after[i]</code></div>
</py-cell>

The new model wins 16 cases about facts. It loses on steps, forms and thank-yous. The losses have a pattern, and a pattern can be repaired. Read the broken answers before you edit anything: one name per fault, as in [error analysis](#/l/11-evals/error-analysis-name-and-count).

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="90 right before, 90 right after. In between: 19 fixed and 19 broken. Same score, not the same product.">
  <text x="16" y="44" font-size="30">90</text>
  <text x="236" y="44" font-size="30">90</text>
  <path class="ink" d="M66 34 L222 34 M212 26 L224 34 L212 42"/>
  <text x="84" y="76" font-size="19">+19 fixed</text>
  <text x="84" y="104" font-size="19">−19 broken</text>
  <path class="ink hl" d="M82 111 Q128 117 180 110"/>
  <text x="16" y="150" font-size="18">same score,</text>
  <text x="16" y="174" font-size="18">not the same product</text>
</svg>
</figure>

### Step 3: one edit at a time

Five edits are on the table. Try each alone, and keep it only if it earns its place.

<py-cell id="s3-improve" title="Step 3 · keep what repairs and breaks nothing" uses="move_desk" needs="s2-compare">
<script type="text/x-python" data-part="starter">
def improve_prompt(lines, edits):
    now, kept = run("new", lines), []
    for name, edit in edits.items():
        candidate = edit(lines)
        after = run("new", candidate)
        fixed, broken = compare_runs(now, after)
        keep = ____                                          # it repairs something, and it breaks nothing
        print(f"{name:26} {len(fixed):2} fixed, {len(broken):2} broken  {'KEEP' if keep else 'no'}")
        if keep:
            lines, now = ____                                # the next edit is tried on top of this one
            kept.append(name)
    return lines, kept

better, kept = improve_prompt(PROMPT, EDITS)
fixed, broken = compare_runs(old, run("new", better))
print(f"new model, new prompt: {sum(run('new', better).values())} right. Against today: {len(fixed)} fixed, {len(broken)} broken")
</script>
<script type="text/x-python" data-part="solution">
def improve_prompt(lines, edits):
    now, kept = run("new", lines), []
    for name, edit in edits.items():
        candidate = edit(lines)
        after = run("new", candidate)
        fixed, broken = compare_runs(now, after)
        keep = bool(fixed) and not broken                    # it repairs something, and it breaks nothing
        print(f"{name:26} {len(fixed):2} fixed, {len(broken):2} broken  {'KEEP' if keep else 'no'}")
        if keep:
            lines, now = candidate, after                    # the next edit is tried on top of this one
            kept.append(name)
    return lines, kept

better, kept = improve_prompt(PROMPT, EDITS)
fixed, broken = compare_runs(old, run("new", better))
print(f"new model, new prompt: {sum(run('new', better).values())} right. Against today: {len(fixed)} fixed, {len(broken)} broken")
</script>
<script type="text/x-python" data-part="check">
assert "delete the ALWAYS line" not in kept, "Deleting the ALWAYS line repairs 10 cases and breaks 5, and those 5 are people who ask for a person. Keep an edit only if nothing broke."
_l, _k = improve_prompt(PROMPT, {"nothing": lambda x: list(x)})
assert _k == [], "An edit that changes no answer was kept. It makes the prompt longer for nothing. Ask that something was fixed."
_l, _k = improve_prompt(PROMPT, {n: EDITS[n] for n in ("ask for numbered steps", "ask for JSON only")})
assert NUMBERED in _l and ONLY_JSON in _l, "Both edits were good, but only one is in the final prompt. After a kept edit, continue from the candidate: lines, now = candidate, after."
assert kept == ["ask for numbered steps", "ask for JSON only", "offer a person when asked"], f"Three edits should be kept. Yours: {kept}."
assert sum(run("new", better).values()) == 115, "With the three edits the new model gets 115 of 120."
</script>
<div data-hint>Both lists matter: <code>fixed</code> must not be empty, and <code>broken</code> must be.</div>
<div data-hint><code>bool(fixed) and not broken</code>, then <code>candidate, after</code></div>
</py-cell>

90, then 115 of 120. Deleting the ALWAYS line would fix 10 cases and break 5. Rewriting it as "offer a person when asked" fixes 10 and breaks none. The rule is strict on purpose. With a real model, answers vary from run to run, and an edit may "break" one case by luck. Then run each case several times, or read the broken ones and decide. For cases that must never fail, keep the strict rule: that is the [must-pass list](#/l/11-evals/regression-gates-in-ci).

### Step 4: what is the next step?

The eval is a reason to start, not to finish. Real users come next, through a [canary release](#/l/12-production/cicd-canary-and-rollback): a few users get the new pair, and you can go back. Going back needs a model that still answers. We allow 5 days for the canary and keep 3 days in which the old model could take over again.

<py-cell id="s4-next" title="Step 4 · the runbook decides" uses="move_desk">
<script type="text/x-python" data-part="starter">
from datetime import date

def what_next(state, today, canary_days=5, back_days=3):
    if state["errors"]:
        return "repair the request"
    if ____:                                                 # a must-pass case broke, or a drop of over 5 points is possible
        return "repair the prompt"
    if state["canary"] == "not started":
        if ____:                                             # time for the canary AND for the way back
            return "start the canary"
        return "ask for a decision"
    return {"wait": "wait", "roll back": "repair the prompt", "go on": "give it to everybody"}[state["canary"]]

# low is the lower end of the range of the change: +0.136 is 13.6 points better, at the least
state = {"ends": date(2027, 1, 22), "errors": [], "must_pass_broken": [], "low": 0.136, "canary": "not started"}
for today in (date(2026, 12, 26), date(2027, 1, 14), date(2027, 1, 15)):
    print(today, (state["ends"] - today).days, "days left:", what_next(state, today))
print("old prompt:", what_next({**state, "low": -0.101}, date(2026, 12, 26)))
</script>
<script type="text/x-python" data-part="solution">
from datetime import date

def what_next(state, today, canary_days=5, back_days=3):
    if state["errors"]:
        return "repair the request"
    if state["must_pass_broken"] or state["low"] < -0.05:    # a must-pass case broke, or a drop of over 5 points is possible
        return "repair the prompt"
    if state["canary"] == "not started":
        if (state["ends"] - today).days >= canary_days + back_days:      # time for the canary AND for the way back
            return "start the canary"
        return "ask for a decision"
    return {"wait": "wait", "roll back": "repair the prompt", "go on": "give it to everybody"}[state["canary"]]

# low is the lower end of the range of the change: +0.136 is 13.6 points better, at the least
state = {"ends": date(2027, 1, 22), "errors": [], "must_pass_broken": [], "low": 0.136, "canary": "not started"}
for today in (date(2026, 12, 26), date(2027, 1, 14), date(2027, 1, 15)):
    print(today, (state["ends"] - today).days, "days left:", what_next(state, today))
print("old prompt:", what_next({**state, "low": -0.101}, date(2026, 12, 26)))
</script>
<script type="text/x-python" data-part="check">
_s = {"ends": date(2027, 1, 22), "errors": [], "must_pass_broken": [], "low": 0.10, "canary": "not started"}
_t = date(2026, 12, 26)
assert what_next({**_s, "must_pass_broken": ["person-02"]}, _t) == "repair the prompt", "The average is 10 points up, and somebody who asks for a person does not get one. A broken must-pass case stops the move. Use or, not and."
assert what_next({**_s, "low": -0.08}, _t) == "repair the prompt", "The change could still be a drop of 8 points. Compare state['low'] with -0.05."
assert what_next({**_s, "low": -0.02}, _t) == "start the canary", "At worst 2 points down is within what we allow. Use -0.05, with the minus."
assert what_next(_s, date(2027, 1, 16)) == "ask for a decision", "Six days are enough for the canary, but then no day is left to go back. Add back_days."
assert what_next(_s, date(2027, 1, 14)) == "start the canary", "Eight days are exactly 5 + 3. Use >=."
</script>
<div data-hint>For the days: <code>(state["ends"] - today).days</code>. Subtracting two dates gives a duration.</div>
<div data-hint><code>state["must_pass_broken"] or state["low"] &lt; -0.05</code>, and <code>(state["ends"] - today).days &gt;= canary_days + back_days</code></div>
</py-cell>

With the old prompt the total was equal, and still the answer is "repair the prompt": the range reaches down to −10.1 points. On 15 January the eval is as good as the day before, but the way back is gone. That is no longer a technical question. Somebody has to choose, and Go deeper lists the options.

## Break it

<break-it id="b1">

**Experiment 1: the old limit.** Your code has `max_tokens: 400`, which fitted the old model well. The new model writes the same text with more tokens (up to 35% more, says Anthropic's guide for this move), and its thinking counts toward the limit too. You run the eval with the repaired prompt and forget the limit.

<predict-q id="b1-p" kind="choice">

The new model got 115 with enough room. What does it get with 400?

- 115: the answers are short
- About 110
- <span data-correct>Fewer than the old model</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · cut off" uses="move_desk">
<script type="text/x-python" data-part="starter">
better, kept = improve(PROMPT)
print("max_tokens   old model   new model")
for limit in (400, 600, 800, 1000):
    old, new = run_with_limit("old", PROMPT, limit), run_with_limit("new", better, limit)
    print(f"{limit:10} {sum(old.values()):11} {sum(new.values()):11}")
</script>
</py-cell>

<div slot="why">

**81, against 87 for the old model.** You would report that the new model is worse, and stop the move. With room for 1,000 tokens it gets 115. The lengths are invented, but the mechanism is documented: the same text is more tokens, and thinking uses the same limit.

Before you believe a bad eval of a new model, count the replies that stopped with `max_tokens`. Check two more things in your own code. Does it read `content[0]` as the answer? The first block may now be a thinking block. And does a timeout cut the longer answers?

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a new judge on the same day.** Your answers are graded by a [model as judge](#/l/11-evals/llm-as-judge), and that judge runs on the retiring model too. So you replace both at once. The old judge was mild, the new one is strict.

<predict-q id="b2-p" kind="choice">

The old answers, under the old judge, got 101. What do the new answers get under the new judge?

- <span data-correct>About the same</span>
- About 25 more
- Far fewer

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two changes, one number" uses="move_desk">
<script type="text/x-python" data-part="starter">
better, kept = improve(PROMPT)
answers = {"old model": run("old", PROMPT), "new model": run("new", better)}
for name in ("mild", "strict"):
    print(f"{name:6} judge:", {model: sum(judge(name, right).values()) for model, right in answers.items()})
print("really right:", {model: sum(right.values()) for model, right in answers.items()})
</script>
</py-cell>

<div slot="why">

**104 against 101.** It looks as if the new model gained almost nothing. Read one row at a time: the mild judge sees 101 → 118, the strict one 80 → 104. The model improved by a lot, and the ruler changed.

OpenAI's guidance says it directly: "Use the same grader and rubric to score saved and new outputs." So move the judge as its own project. Let the new judge grade the **saved** old answers, check it [against people](#/l/11-evals/does-the-judge-agree), and only then use it for the new model. Two moves, two comparisons.

</div>
</break-it>

## In real models

What we expect to last:

- **Prompt and model are one pair.** Test, ship and roll back both together.
- **Save the old model's answers now**, while it still gives them.
- **Request, limits, behaviour**, in that order.
- **Look at what broke**, not at the average.
- **One change per comparison**: model, prompt, judge.

<right-now checked="2026-12-26">

**From the vendors' migration guides.** <claim-tag kind="documented"></claim-tag>

| | Claude Opus 4.5 → Opus 5.6 | GPT-5.6 and earlier → GPT-6 family |
|---|---|---|
| Sampling settings | `temperature`, `top_p`, `top_k` "can return a 400 error, even at the default value" | Remove `temperature`, `top_p` and `top_logprobs` unless reasoning effort is `none` |
| Thinking | Always on. Budgets and `disabled` are refused, use an effort level | GPT-6 Astra and GPT-6.1 Sol do not support `none`: use `low` |
| Effort | Default falls from `high` to `medium` | "Preserve your current effective reasoning effort where supported" |
| Tools | Forcing a tool call is refused, use `auto` | On GPT-6 Astra and the GPT-6.1 models, tool calling needs the Responses API |
| Prefill | Refused | |
| Tokens | The same text "can take up to about 35 percent more tokens" | |
| Data | 30-day retention required, with exceptions | |

These are extracts. Each guide has a checklist for your starting model. The guide of Claude Haiku 5.5 differs: there, thinking can be switched off.

**Dates.** `claude-opus-4-5-20251101` ends on 22 January 2027, with Opus 5.6 or 5.5 recommended. `gpt-4o`, `gpt-4.1` and their mini versions end on 14 January 2027, with `gpt-6-luna` recommended. How to watch these dates is in [versioning](#/l/12-production/versioning-prompts-and-models).

Sources: [Anthropic: Opus 5.6 migration guide](https://platform.claude.com/docs/en/models/opus-5-6/migration-guide) · [Haiku 5.5 migration guide](https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide) · [OpenAI: GPT-6 quickstart](https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra) · [OpenAI: deprecations](https://developers.openai.com/api/docs/deprecations)

</right-now>

**What to do with this as an engineer**

1. Today: run your eval on the current model and store the answers, times and token counts, even if no date is announced.
2. Read the guide for **your** starting model. Turn each refused setting into a line in step 1's function, and run it in CI.
3. Repeat the eval with the new model on every release of a new one. Then a move is a routine and not a crisis.
4. Write for each strange line in the prompt why it is there. ALWAYS in capitals is a clue.
5. Set the date for the canary by counting back from the end, not forward from today.

## Go deeper

### The runbook on one page

| Phase | Done when | If not |
|---|---|---|
| Find | Every service, judge and batch job that names the old model is listed | [Search your receipts](#/l/12-production/versioning-prompts-and-models) and the vendor's usage export |
| Save | Old answers, times and tokens are stored | Stop here. This cannot be done later |
| Request | One real request per feature succeeds | Read the error, extend step 1 |
| Limits | No reply ends at `max_tokens` that did not before | Raise it, then lower the effort |
| Eval | Must-pass list whole, worst case above −5 points | Edit the prompt, or try another model |
| Shadow, canary | The canary's own rule says go on | Roll back the pair, repair, start again |
| Everybody | The old id is gone from the receipts for a day | Find the caller |
| Clean up | Old prompt archived, rules and docs updated | |

Leave time for one failed canary: 5 days for the first, 3 to repair, 5 for the second and 3 for the way back. So start the first canary at least 16 days before the end, with the work on the prompt already done. Name now the person who decides if that date is missed, or if a drop must be accepted.

### Cheaper per token, dearer per request

Opus 5.6 costs $4 in and $20 out per million tokens. Opus 4.5 costs $5 and $25. The price fell by 20%. Does your bill?

<py-cell id="d1-cost" title="Exercise · the same work, priced again" uses="move_desk">
<script type="text/x-python" data-part="starter">
def request_dollars(tokens_in, text_out, price, factor=1.0, thinking=0):
    """factor: how many times as many tokens the SAME text takes. thinking: extra tokens, already in the new unit."""
    billed_in = ____
    billed_out = ____                                        # thinking is billed as output
    return (billed_in * price[0] + billed_out * price[1]) / 1e6

old = request_dollars(3000, 300, (5, 25))
for name, factor, thinking in [("price only", 1.0, 0), ("35% more tokens", 1.35, 0), ("and 200 thinking", 1.35, 200)]:
    new = request_dollars(3000, 300, (4, 20), factor, thinking)
    print(f"{name:18} ${new:.4f} against ${old:.4f}: {new / old - 1:+.0%}")
</script>
<script type="text/x-python" data-part="solution">
def request_dollars(tokens_in, text_out, price, factor=1.0, thinking=0):
    """factor: how many times as many tokens the SAME text takes. thinking: extra tokens, already in the new unit."""
    billed_in = tokens_in * factor
    billed_out = text_out * factor + thinking                # thinking is billed as output
    return (billed_in * price[0] + billed_out * price[1]) / 1e6

old = request_dollars(3000, 300, (5, 25))
for name, factor, thinking in [("price only", 1.0, 0), ("35% more tokens", 1.35, 0), ("and 200 thinking", 1.35, 200)]:
    new = request_dollars(3000, 300, (4, 20), factor, thinking)
    print(f"{name:18} ${new:.4f} against ${old:.4f}: {new / old - 1:+.0%}")
</script>
<script type="text/x-python" data-part="check">
_g = request_dollars(1000, 100, (4, 20), 1.35, 200)
assert abs(_g - 0.0121) < 5e-5, f"1,350 in and 135 + 200 out make $0.0121. Yours: ${_g:.4f}. Multiply the input AND the text of the reply by factor. Add the thinking tokens without the factor."
assert abs(request_dollars(1000, 100, (5, 25)) - 0.0075) < 1e-9, "Without a factor and without thinking, 1,000 in and 100 out cost $0.0075 at these prices."
</script>
<div data-hint>The factor applies to text: what you send, and what you read. Thinking is given in the new model's tokens already.</div>
<div data-hint><code>tokens_in * factor</code>, and <code>text_out * factor + thinking</code></div>
</py-cell>

20% cheaper on the price page, 8% dearer with the tokens, 26% dearer with a little thinking. 35% is the guide's upper end. The request of 3,000 tokens in and 300 out, and the 200 thinking tokens, are our assumptions, so measure yours in `usage`. What counts in the end is the [cost per successful task](#/l/12-production/cost-per-successful-task). A dearer request that is right more often can still be the cheaper one.

### Did you repair the prompt, or the test?

You edit until the failing cases pass. There is a lazy way to reach 100%: paste the right answers of those cases into the prompt as examples. Keep half of your cases out of sight and see what each kind of repair is worth.

<py-cell id="d2-unseen" title="Exercise · cases the edits never saw" uses="move_desk">
<script type="text/x-python" data-part="starter">
seen, unseen = CASES[::2], CASES[1::2]                       # every second case is hidden while you edit
better, kept = improve(PROMPT, cases=seen)                   # the edits of step 3, chosen on 60 cases
failing = [i for i, ok in run("new", PROMPT, seen).items() if not ok]
cheat = PROMPT + [pasted(i) for i in failing]                # the answers, copied into the prompt

def right_on(lines, cases):
    return sum(run("new", lines, cases).values())

def pick(prompts):
    """prompts: {name: lines}. Which one do you ship?"""
    return max(prompts, key=lambda name: ____)

prompts = {"old prompt": PROMPT, "answers pasted in": cheat, "better rules": better}
for name, lines in prompts.items():
    print(f"{name:18} seen {right_on(lines, seen)} of 60, unseen {right_on(lines, unseen)} of 60")
print("ship:", pick(prompts))
</script>
<script type="text/x-python" data-part="solution">
seen, unseen = CASES[::2], CASES[1::2]                       # every second case is hidden while you edit
better, kept = improve(PROMPT, cases=seen)                   # the edits of step 3, chosen on 60 cases
failing = [i for i, ok in run("new", PROMPT, seen).items() if not ok]
cheat = PROMPT + [pasted(i) for i in failing]                # the answers, copied into the prompt

def right_on(lines, cases):
    return sum(run("new", lines, cases).values())

def pick(prompts):
    """prompts: {name: lines}. Which one do you ship?"""
    return max(prompts, key=lambda name: right_on(prompts[name], unseen))

prompts = {"old prompt": PROMPT, "answers pasted in": cheat, "better rules": better}
for name, lines in prompts.items():
    print(f"{name:18} seen {right_on(lines, seen)} of 60, unseen {right_on(lines, unseen)} of 60")
print("ship:", pick(prompts))
</script>
<script type="text/x-python" data-part="check">
assert pick(prompts) != "answers pasted in", "You chose by the cases that were used for editing. There the pasted answers win, 60 of 60. Score on unseen."
assert pick(prompts) == "better rules", f"On the unseen cases the better rules get 58 and the others 47. Yours: {pick(prompts)!r}. Use right_on(prompts[name], unseen)."
assert pick({"a": PROMPT, "b": cheat + [NUMBERED]}) == "b", "Compute the score from the prompt that is passed in, not from a fixed name."
</script>
<div data-hint><code>max</code> asks your function for a number per name. Which of the two lists should give it?</div>
<div data-hint><code>right_on(prompts[name], unseen)</code></div>
</py-cell>

The pasted answers get 60 of 60 on what they saw, and exactly as many as the old prompt on the rest. The rules get 57 and 58. In practice nobody cheats on purpose. It happens slowly, one example at a time. This is [[overfitting]], and a hidden half is the cheapest protection.

### Roll back the pair

If the canary fails, you go back to the old model **with the old prompt**. Here the old model with the new prompt gets 95, so mixing them would do no harm. That is luck, and you know it only because it was tested. Put model, prompt and settings in one release, so that one switch moves all three.

<figure class="hand-note">
<svg viewBox="0 0 460 168" role="img" aria-label="One release holds model, prompt, settings and limits. Going back changes all of them together. Changing only the model id back is crossed out.">
  <text x="14" y="34" font-size="19">release 7: old model + old prompt + limits</text>
  <text x="14" y="74" font-size="19">release 8: new model + new prompt + limits</text>
  <path class="ink hl" d="M400 68 Q442 50 398 30 M412 28 L396 29 L404 43"/>
  <text x="14" y="118" font-size="19">only the model id back</text>
  <path class="ink no" d="M10 113 L206 107"/>
  <text x="14" y="150" font-size="16" class="soft">a pair that nobody tested</text>
</svg>
</figure>

Conversations in progress are the hard part. Anthropic's guide says that the reasoning of Opus 5.6 "doesn't carry over to any other model, even in a rollback". The API drops it, and the old model continues without it. The simplest rule: a conversation stays on the model it started with, and only new ones follow the switch. Near the end date, stop starting new ones on the old model.

### Too late: the options

The function said "ask for a decision". These are the choices:

- **Go, with a smaller canary and no way back.** Reasonable if the eval is strong and mistakes are cheap. Have a person read answers every day.
- **Move to a nearer model first.** Another active model that needs fewer changes buys months. You will do the work twice.
- **Switch off a part.** Keep the feature for the kinds of case that pass, and hand the others to people. See [graceful failure](#/l/12-production/budgets-and-graceful-failure).
- **Ask the vendor for more time.** OpenAI mentions "dedicated capacity for continued access" in some cases. Other platforms, such as a cloud provider's own service, can have other dates for the same model.

Doing nothing is a choice as well. At Anthropic, requests to a retired model fail.

And if the old model is already gone? You have saved answers, or you have nothing to compare with. OpenAI's advice for the second case: compare the replacement "against your application's targets". So write those targets down.

### Which new model?

The vendor's recommendation is a start. A smaller model of the new generation may pass your eval at a lower price. Compare candidates fairly: each with a prompt that was repaired **for it**. With the old prompt you measure which model is most like the old one. If two of them pass, [routing](#/l/12-production/routing-cheap-and-strong) can use both.

### Trade-offs

- **Move early or late.** Early gives you time and the better model. Late lets others find the problems, and leaves no slack.
- **Repair the prompt or write it again.** A long prompt with years of patches may be worth a fresh start: begin with the task and the must-pass cases, and add a line only when a case fails.
- **Better than before, or good enough?** You allow a drop of 5 points in the worst case. For a forced move somebody may accept more, for a while. Write down who, and until when.
- **One prompt for both models** makes a rollback easy, and holds the new model back.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Every request fails with a 400 | A refused setting | Step 1 on a real request, not on the example |
| Answers are empty | Code reads the first block, which is now thinking | Print the types of the blocks |
| Replies end in mid-sentence | Old `max_tokens` | Count stop reasons |
| The score is equal, complaints rise | Broken cases hidden by fixed ones | Step 2, by kind |
| The new model "ignores" its good reputation | Lower default effort | Set the effort yourself |
| Eval perfect, canary poor | Prompt repaired on the test cases | Score the unseen half |
| A failure the day after the end | A forgotten judge, script or batch job | Receipts and usage by model |

### Harder exercises

1. Give both models some luck per run: a right answer fails 3 times in 100. How does the strict rule in step 3 behave? Write a better one with three runs per case.
2. Tune the prompt for the old model with the same five edits. How much of the gain came from the model and how much from the prompt?
3. Add your own vendor's rules to `refused`, and run it over last week's requests.
4. Write the message to your support team for the day of the switch: what will look different, and where to report it.

### Interview questions

**A model you use is retired in 60 days. Walk me through it.**
First I save the old model's answers on our eval, because I cannot do it later. I list every caller. I read the migration guide, repair the request and raise the limits. Then I run the same cases with the same judge, look at fixed and broken by kind, and edit the prompt one change at a time. Then a canary with the old pair ready. I plan backwards from the date, with room for one failed canary.

**The new model scores the same. Do you ship?**
Not yet. I look at which cases changed. In our example 19 broke and 19 were fixed, and the losses had three causes that three lines repaired. The range also matters: with 38 changed cases of 120, "the same" still allows a drop of 10 points.

**The eval says the new model is much worse. What do you check first?**
My own code: cut-off replies, the reading of the reply, the default effort, and whether the judge changed. Then the prompt. The model comes last.

**Why not change the model and improve the prompt in one release?**
Often you must, because the old prompt does not suit the new model. Then I treat the pair as one release and test the pair. But I keep the steps apart in the eval, so I know what each change did.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="save the old model's answers, times and token counts">

A retirement date is announced. What is the first thing you do, and why first?

<div slot="answer">

Run the eval on the **old** model and save its answers, times and token counts. After the date you cannot ask it any more, and then there is nothing to compare with.

</div>
</recall-q>
<recall-q id="r2">

Old and new model both score 90 of 120. Why is that not enough, and what do you look at?

<div slot="answer">

The total hides changes: 19 cases broke and 19 were fixed. Look at the broken ones by kind, find the pattern, and check the must-pass cases on their own.

</div>
</recall-q>
<recall-q id="r3">

The new model does badly in the eval. Name three causes that are not the model.

<div slot="answer">

An old `max_tokens` that cuts replies off, code that reads the first block as the answer, a lower default effort, a judge that changed on the same day, or a prompt that was tuned for the old model. Any three.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-opus-56-migration,openai-gpt6-migration,openai-deprecations,anthropic-model-deprecations"></res-list>
