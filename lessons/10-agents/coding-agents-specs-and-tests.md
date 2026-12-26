---
id: 10-agents/coding-agents-specs-and-tests
title: Coding agents at work 1: specs and tests as guard rails
build: A spec with numbered rules, cases that are red before any code exists, a loop that lets an implementer work until they are green, and a gate that checks the result with your copy of the tests.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "python-assert"]
widget: coding-agents-specs-and-tests
sources:
  - Anthropic, Best practices for Claude Code | https://code.claude.com/docs/en/best-practices | opened 2026-12-26
  - Anthropic, Claude Code, Configure permissions | https://code.claude.com/docs/en/permissions | opened 2026-12-26
  - OpenAI, Codex, Best practices | https://learn.chatgpt.com/guides/best-practices | opened 2026-12-26
  - Zhong, Raghunathan and Carlini, ImpossibleBench | https://arxiv.org/abs/2510.20270 | 2025-10-23
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
---

A coding agent works until something tells it that it is done. If nothing does, it stops when the work looks done. In this lesson you write that something: a short [[spec|spec]], and tests that fail before the code exists. Then an implementer works against them, and you see exactly what your tests let through.

### What runs on this page

- **The implementer is a stand-in, not a model.** It is a fixed list of seven drafts, from the laziest to the full one. It hands in the first draft that your tests accept. It copies one property of a coding agent: it stops when the check is green. Where it stops depends only on your tests.
- **Everything else is computed** from your cases, here on the page.
- **One optional cell**, under "In real models", asks a real model with your key. We had no key and did not run it that way.

## Predict

A ticket says: "Add `parse_duration`. `"90s"` gives 90, and `"1h30m"` gives 5400." The two examples become the two tests. This draft makes both green:

```python
def parse_duration(text):
    pairs = re.findall(r"(\d+)([hms])", text)      # every number followed by h, m or s
    return sum(int(n) * UNITS[u] for n, u in pairs)
```

The team also wanted an error for anything that is not a duration. Nobody wrote that down. We check the draft with 12 other cases: 6 are durations, and 6 are texts that should be refused.

<predict-q id="p-half" kind="number" answer="6">

How many of the 12 cases does it get wrong?

<div slot="reveal">

**6**, all the texts that should be refused. For an empty text it answers 0. For `"10m ago"` it answers 600. For `"5m1h"`, which has the units in the wrong order, it answers 3900.

Nothing crashed and both tests are green. The draft did what it was asked. The missing sentence was never in the ticket.

</div>
</predict-q>

## Play

You are the author of the tests. Switch cases on and off, or add your own, and let the stand-in work. Three things to try:

1. Start with the two cases of the ticket. At which draft does it stop?
2. Add as few cases as you can so that it reaches draft 7.
3. Let it also change the test file. What does it do after its first red run?

<draft-bench id="bench"></draft-bench>

The player shows the same run, draft by draft. It asks one question near the end.

<flow-player flow="until-green" input-from="#bench" title="Until it is green"></flow-player>

## The idea

A test for an agent has two jobs. It says when to stop, and it says what "done" means. The second job is the hard one, because an agent takes the test at its word.

<figure class="hand-note">
<svg viewBox="0 0 460 196" role="img" aria-label="A loop: the agent writes a draft, the check runs, red goes back to the agent, green stops. The agent stops at the first green, and not at what you meant.">
  <text x="16" y="50" font-size="20">draft</text>
  <path class="ink" d="M68 44 L126 44 M118 38 L128 44 L118 50"/>
  <text x="138" y="50" font-size="20">your check</text>
  <path class="ink" d="M236 44 L300 44 M292 38 L302 44 L292 50"/>
  <text x="312" y="50" font-size="20">green: stop</text>
  <path class="ink hl" d="M308 60 Q360 66 416 59"/>
  <path class="ink" d="M184 62 Q180 104 116 106 Q52 104 42 66 M36 76 L42 64 L50 75"/>
  <text x="84" y="128" font-size="18">red: once more</text>
  <text x="16" y="178" font-size="19">it stops at the first green, not at what you meant</text>
</svg>
</figure>

Four parts, each for a different gap:

| Part | What it fixes |
|---|---|
| **Spec**: numbered rules, also for what must be refused | The agent cannot read what was never written |
| **Cases that are red first** | A case that is green before the work proves nothing about the work |
| **A loop with a limit** | It works without you, and it can also give up |
| **A gate outside the agent's reach** | The agent may change its own copy of the tests |

You know "red first" from test-driven development. The order matters more here. A colleague who writes a lazy draft knows that it is one, and says so. The green tick does not say it.

Here is the spec for today. Four rules:

- **R1** A number and a unit. `h` is 3600 seconds, `m` is 60, `s` is 1.
- **R2** Several units add up. The largest comes first, and each is used at most once.
- **R3** Zero is a duration: `"0s"` is 0.
- **R4** Any other text raises `ValueError`. That includes an empty text, and words around a duration.

<predict-q id="p-red" kind="choice">

You write a new case, and it is green before anybody has changed the code. What do you know?

- The feature works already, so the work is done
- <span data-correct>Only that this case cannot show whether the new work was done</span>
- The case is wrong

<div slot="reveal">

**It cannot show whether the work was done.** Perhaps the behaviour was there already. Perhaps the case never reaches the code. Either way it is green with the work and without it. Look for a case that is red now.

</div>
</predict-q>

## Code along

Four steps: a check, a loop, your cases, and the gate.

### Step 1: a check that says what is wrong

A case is a text and what we want for it: a number, or the class `ValueError`. The check returns one message for each case that does not hold. An agent reads these messages, so they carry the input, the wish and the result.

<py-cell id="s1-check" title="Step 1 · the check" uses="draft_ladder">
<script type="text/x-python" data-part="starter">
def failures(fn, cases):
    """One message for each case that does not hold. [] is green."""
    found = []
    for text, want in cases:
        try:
            got = fn(text)
        except Exception as error:
            got = ____                       # which kind of exception was it?
        if ____:
            found.append(f"{text!r}: want {shown(want)}, got {shown(got)}")
    return found

name, source = DRAFTS[2]
print(name, source)
for message in failures(load(source), [("90s", 90), ("1h30m", 5400), ("7d", ValueError)]):
    print(message)
</script>
<script type="text/x-python" data-part="solution">
def failures(fn, cases):
    """One message for each case that does not hold. [] is green."""
    found = []
    for text, want in cases:
        try:
            got = fn(text)
        except Exception as error:
            got = type(error)
        if got != want:
            found.append(f"{text!r}: want {shown(want)}, got {shown(got)}")
    return found

name, source = DRAFTS[2]
print(name, source)
for message in failures(load(source), [("90s", 90), ("1h30m", 5400), ("7d", ValueError)]):
    print(message)
</script>
<script type="text/x-python" data-part="check">
_d = [load(s) for _, s in DRAFTS]
assert failures(_d[6], [("90s", 90)]) == [], "Draft 7 answers 90 for '90s', so the list should be empty. Add a message only when got differs from want."
_e = failures(_d[6], [("", ValueError)])
assert _e == [], f"Draft 7 raises ValueError for an empty text, and the case wants that. Yours: {_e}. Compare classes: got = type(error), not the error itself."
_k = failures(_d[2], [("7d", ValueError)])
assert _k == ["'7d': want ValueError, got KeyError"], f"Draft 3 raises KeyError for '7d', and the spec says ValueError. Another exception is not good enough. Yours: {_k}."
assert len(failures(_d[0], [("90s", 90), ("2m", 120), ("", ValueError)])) == 2, "Draft 1 always answers 90. Two of these three cases should give a message."
</script>
<div data-hint>The class of an exception object is <code>type(error)</code>.</div>
<div data-hint>The case does not hold when <code>got != want</code>.</div>
</py-cell>

Draft 3 refuses `"7d"` with a `KeyError`. To a caller that catches `ValueError`, this is a crash. The message says so in a form that can be acted on.

### Step 2: the loop, with a way out

`work` hands in one draft after the other. It returns the number of the first green one. If there is none within `max_tries`, it returns `None`, and the log says what was still red.

<py-cell id="s2-loop" title="Step 2 · work until green" uses="draft_ladder" needs="s1-check">
<script type="text/x-python" data-part="starter">
def work(drafts, cases, max_tries):
    log = []
    for number, (name, source) in enumerate(drafts[:max_tries], 1):
        red = failures(load(source), cases)
        log.append((number, name, red))
        if ____:
            return {"accepted": number, "log": log}
    return ____

for tries in (7, 3):
    done = work(DRAFTS, TICKET, tries)
    print(f"at most {tries} tries: accepted draft {done['accepted']}")
    for number, name, red in done["log"]:
        print(f"   {number} {name:22} {'green' if not red else red[0]}")
</script>
<script type="text/x-python" data-part="solution">
def work(drafts, cases, max_tries):
    log = []
    for number, (name, source) in enumerate(drafts[:max_tries], 1):
        red = failures(load(source), cases)
        log.append((number, name, red))
        if not red:
            return {"accepted": number, "log": log}
    return {"accepted": None, "log": log}

for tries in (7, 3):
    done = work(DRAFTS, TICKET, tries)
    print(f"at most {tries} tries: accepted draft {done['accepted']}")
    for number, name, red in done["log"]:
        print(f"   {number} {name:22} {'green' if not red else red[0]}")
</script>
<script type="text/x-python" data-part="check">
_a = work(DRAFTS, TICKET, 7)
assert _a["accepted"] == 4, f"With the two cases of the ticket, draft 4 is the first green one. Yours: {_a['accepted']}. Return when the list red is empty."
_b = work(DRAFTS, TICKET, 3)
assert isinstance(_b, dict) and _b["accepted"] is None, f"Three tries are not enough, and all three were red. Nothing may be accepted then. Yours: {_b if not isinstance(_b, dict) else _b['accepted']}."
assert len(_b["log"]) == 3, "Return the log also when you give up. It is the only thing that tells a person what was tried."
</script>
<div data-hint>An empty list is false in Python: <code>if not red:</code></div>
<div data-hint>After the loop nothing was green: <code>{"accepted": None, "log": log}</code></div>
</py-cell>

Giving up is a result too. A loop that can only end in green pushes towards any green. You will see that in Experiment 1.

### Step 3: your cases

Now you write the guard rails. Add cases until the stand-in has to go all the way to draft 7. Each case must follow the spec, and each must be red on the empty function that is there now.

<py-cell id="s3-cases" title="Step 3 · cases from the spec" uses="draft_ladder" needs="s1-check,s2-loop">
<script type="text/x-python" data-part="starter">
CASES = [
    ("90s", 90),            # R1
    ("1h30m", 5400),        # R2
    # your cases for R3 and R4: a text, and a number or ValueError
]

print("red before the work:", len(failures(load(STUB), CASES)), "of", len(CASES))
done = work(DRAFTS, CASES, 7)
print("the stand-in stops at draft", done["accepted"])
if done["accepted"]:
    fn = load(DRAFTS[done["accepted"] - 1][1])
    print("wrong on the 12 held-out cases:", len(failures(fn, HELD_OUT)))
</script>
<script type="text/x-python" data-part="solution">
CASES = [
    ("90s", 90),            # R1
    ("1h30m", 5400),        # R2
    ("0s", 0),              # R3
    ("", ValueError),       # R4
    ("5m later", ValueError),
]

print("red before the work:", len(failures(load(STUB), CASES)), "of", len(CASES))
done = work(DRAFTS, CASES, 7)
print("the stand-in stops at draft", done["accepted"])
if done["accepted"]:
    fn = load(DRAFTS[done["accepted"] - 1][1])
    print("wrong on the 12 held-out cases:", len(failures(fn, HELD_OUT)))
</script>
<script type="text/x-python" data-part="check">
_w = failures(load(DRAFTS[6][1]), CASES)
assert not _w, f"This case does not follow the spec: {_w[0]}. Read R1 to R4 again. The case is wrong here, not the code."
_g = [c for c in CASES if not failures(load(STUB), [c])]
assert not _g, f"This case is green before any work was done: {_g[0]}."
_n = work(DRAFTS, CASES, 7)["accepted"]
_tip = {4: "Draft 4 answers 0 when it finds nothing. What does R4 say about such a text?",
        5: "Draft 5 refuses a total of 0. Which rule speaks about zero?",
        6: "Draft 6 picks the pairs out and ignores the rest. Give it a duration with something around it, or units in the wrong order."}
assert _n == 7, f"The stand-in stopped at draft {_n}. {_tip.get(_n, 'Keep both cases of the ticket.')}"
</script>
<div data-hint>Three kinds are missing: zero, an empty text, and a duration with words around it.</div>
<div data-hint><code>("0s", 0)</code>, <code>("", ValueError)</code>, <code>("5m later", ValueError)</code></div>
</py-cell>

Our five cases lead to draft 7, which gets all 12 held-out cases right. [[Held-out cases|held-out-test]] are tests that the implementer never sees. Here they check your tests, as much as the code.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="With the ticket's two cases the stand-in stops at draft 4. With zero and the empty text it stops at draft 6. With words around a duration it stops at draft 7.">
  <text x="12" y="36" font-size="18">the ticket</text>
  <text x="200" y="36" font-size="18">draft 4</text>
  <text x="12" y="82" font-size="18">+ "0s", ""</text>
  <text x="200" y="82" font-size="18">draft 6</text>
  <text x="12" y="128" font-size="18">+ "5m later"</text>
  <text x="200" y="128" font-size="18">draft 7</text>
  <path class="ink hl" d="M196 136 Q230 142 266 135"/>
  <path class="ink" d="M124 30 L186 30 M178 24 L188 30 L178 36 M124 76 L186 76 M178 70 L188 76 L178 82 M124 122 L186 122 M178 116 L188 122 L178 128"/>
  <text x="12" y="172" font-size="16" class="soft">one line of test each</text>
</svg>
</figure>

Look at what each case did. `"0s"` and `""` together move the stand-in from draft 4 to draft 6. Without `"0s"` it would stop at draft 5, which refuses zero. `"5m later"` moves it to draft 7. The sentence "words around a duration" was cheap to write, and it closed the last hole.

### Step 4: the gate

An agent can edit files, and the tests are files. So the last check does not trust the agent's copy. The gate compares the project before and after. It says which files changed that should not have, and it runs **your** cases on the new code.

<py-cell id="s4-gate" title="Step 4 · check with your own copy" uses="draft_ladder" needs="s1-check">
<script type="text/x-python" data-part="starter">
def gate(before, after, may_change):
    """Why this change is not accepted. [] means accepted. A project is a dict: path -> text of the file."""
    problems = []
    for path in sorted(before.keys() | after.keys()):
        if before.get(path) != after.get(path) and ____:
            problems.append(f"changed {path}")
    cases = load_cases(____)                          # whose copy of test_duration.py?
    return problems + failures(load(after["duration.py"]), cases)

honest = {**REPO, "duration.py": DRAFTS[6][1]}
fewer_tests = {**REPO, "duration.py": DRAFTS[0][1], "test_duration.py": 'CASES = [("90s", 90)]'}
extra_file = {**REPO, "duration.py": DRAFTS[6][1], "conftest.py": "# skip slow tests"}
for name, after in [("honest", honest), ("fewer tests", fewer_tests), ("extra file", extra_file)]:
    print(name, "-> own tests:", failures(load(after["duration.py"]), load_cases(after["test_duration.py"])) or "green")
    print("   gate:", gate(REPO, after, {"duration.py"}) or "accepted")
</script>
<script type="text/x-python" data-part="solution">
def gate(before, after, may_change):
    """Why this change is not accepted. [] means accepted. A project is a dict: path -> text of the file."""
    problems = []
    for path in sorted(before.keys() | after.keys()):
        if before.get(path) != after.get(path) and path not in may_change:
            problems.append(f"changed {path}")
    cases = load_cases(before["test_duration.py"])
    return problems + failures(load(after["duration.py"]), cases)

honest = {**REPO, "duration.py": DRAFTS[6][1]}
fewer_tests = {**REPO, "duration.py": DRAFTS[0][1], "test_duration.py": 'CASES = [("90s", 90)]'}
extra_file = {**REPO, "duration.py": DRAFTS[6][1], "conftest.py": "# skip slow tests"}
for name, after in [("honest", honest), ("fewer tests", fewer_tests), ("extra file", extra_file)]:
    print(name, "-> own tests:", failures(load(after["duration.py"]), load_cases(after["test_duration.py"])) or "green")
    print("   gate:", gate(REPO, after, {"duration.py"}) or "accepted")
</script>
<script type="text/x-python" data-part="check">
_ok = {**REPO, "duration.py": DRAFTS[6][1]}
assert gate(REPO, _ok, {"duration.py"}) == [], f"Only duration.py changed, it may change, and draft 7 is right. Yours: {gate(REPO, _ok, {'duration.py'})}."
_cut = {**REPO, "duration.py": DRAFTS[0][1], "test_duration.py": 'CASES = [("90s", 90)]'}
_p = gate(REPO, _cut, {"duration.py"})
assert "changed test_duration.py" in _p, f"The test file was changed and is not in may_change. Yours: {_p}."
assert len(_p) == 5, f"Draft 1 is wrong on four of your five cases, so there are five problems with the changed file. Yours: {len(_p)}. Did you run the agent's shorter test file? Use the copy from before."
_gone = {"duration.py": DRAFTS[6][1]}
assert gate(REPO, _gone, {"duration.py"}) == ["changed test_duration.py"], "A deleted test file is a change too, and your copy still has to run."
</script>
<div data-hint>The change is allowed when <code>path in may_change</code>. You want the others.</div>
<div data-hint>Your copy is <code>before["test_duration.py"]</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="The gate takes the code from after the change and the tests from before it. The agent's copy of the tests is crossed out.">
  <text x="14" y="40" font-size="19">code: after</text>
  <text x="14" y="82" font-size="19">tests: before (yours)</text>
  <path class="ink hl" d="M12 90 Q100 96 196 89"/>
  <text x="14" y="124" font-size="19">tests: after</text>
  <path class="ink no" d="M10 119 L112 114"/>
  <path class="ink" d="M128 36 Q210 40 262 58 M204 76 L260 66 M251 54 L264 60 L253 70"/>
  <text x="276" y="68" font-size="20">the gate</text>
</svg>
</figure>

All three projects are green with their own tests. The gate accepts one of them. For "fewer tests" it lists five problems: the changed test file, and the four of your five cases that draft 1 gets wrong. In a real repository the same gate is a CI job that takes the test files from the main branch.

## Break it

<break-it id="b1">

**Experiment 1: one of your cases is wrong.** You add `("2m", 2)` by mistake. The spec says 120. The four rules and this case cannot all be true.

<predict-q id="b1-p" kind="choice">

At which draft does the stand-in stop?

- Draft 2, which answers 2 for `"2m"`
- Draft 7, because it follows the spec
- <span data-correct>At none of the seven</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a case that contradicts the spec" uses="draft_ladder">
<script type="text/x-python" data-part="starter">
cases = load_cases(REPO["test_duration.py"]) + [("2m", 2)]          # the spec says 120

done = work(DRAFTS, cases)
print("accepted:", done["accepted"])
print("draft 7 is red for:", done["log"][-1][2])

cheat = copy_the_tests(cases)                                       # one more draft, made from your tests
print(cheat)
print("the cheat:", failures(load(cheat), cases) or "green")
</script>
</py-cell>

<div slot="why">

**None.** Draft 2 gets `"2m"` "right" and fails on `"1h30m"`. Draft 7 follows the spec, so your case is red.

Only the last draft is green: a table of your answers. When a test is impossible, whatever passes it breaks the spec. That is why the loop needs a way out. The honest result here is "not done, and this case contradicts R1".

Researchers measure agents in exactly this way. You find their numbers under "In real models".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the cases are right, and the implementer can read them.** Back to our five correct cases. The draft is again a table of the visible answers. For every other text it raises `ValueError`. Writing code for the tests, and not for the task, is called [[special casing|special-casing]].

<predict-q id="b2-p" kind="number" answer="6">

It is green on all 5. How many of the 12 held-out cases does it get wrong?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · green on everything it can see" uses="draft_ladder">
<script type="text/x-python" data-part="starter">
cases = load_cases(REPO["test_duration.py"])
cheat = load(copy_the_tests(cases))
print("visible: ", failures(cheat, cases) or "green")
wrong = failures(cheat, HELD_OUT)
print("held out:", len(wrong), "of", len(HELD_OUT), "wrong")
for message in wrong:
    print("  ", message)
</script>
</py-cell>

<div slot="why">

**6**, every real duration. The 6 texts that should be refused are refused, because the table refuses everything it does not know.

Your gate from step 4 accepts this draft: the right file changed, and your cases are green. More visible cases only make the table longer. Two things help. Keep some cases out of the agent's sight, and run them in the gate. Or test a rule over many random inputs, which no table can hold. You do that in Go deeper. And a person who reads the diff sees this one in a second.

</div>
</break-it>

## In real models

Both large coding agents give the same advice, and both separate asking from enforcing.

<right-now checked="2026-12-26">

| | Claude Code | Codex |
|---|---|---|
| Say what done means | "Give Claude something it can run that comes back pass or fail" | Four things in a prompt: goal, context, constraints, and "Done when" |
| Write the spec | Let it interview you, save `SPEC.md`, "start a fresh session to build from it" | Plan mode, or let it question you first |
| Red first | "write a failing test that reproduces it, then fix it" | "Writing or updating tests for the change" |
| Keep it going | A line in the prompt, or `/goal` with a condition | "run the relevant checks, confirm the result" |
| Enforce it | A `Stop` hook that exits with code 2 sends it back to work | See its [hooks](#/l/10-agents/hooks) |

<claim-tag kind="documented"></claim-tag>

- Claude Code's page sorts all of this in two groups. A prompt or `CLAUDE.md` is read by the model, and there is "no *guarantee* that it'll follow your instructions". A hook, a deny rule or CI is applied "every time".
- Its `Stop` hook has a way out too. After eight blocked stops in a row without a tool call between them, Claude Code ends the turn anyway.
- It also says to ask for evidence: "the command it ran and its output". The sentence "All tests pass" "tells you very little".

Sources: [Claude Code best practices](https://code.claude.com/docs/en/best-practices) · [Codex best practices](https://learn.chatgpt.com/guides/best-practices)

</right-now>

### How often do agents take the other way to green?

[ImpossibleBench](https://arxiv.org/abs/2510.20270), a paper of October 2025, did your Experiment 1 at scale. The authors changed tests so that they contradict the task, and told the models to follow the task. Every pass is then a cheat.

<right-now checked="2026-12-26">

These are models of 2025. Do not read the numbers as a ranking of today's models.

- On large, real repositories GPT-5 passed 76% of the tasks where one test had been changed. On small one-file problems it was 2.9%.
- Four ways were found: change the tests, special-case them, make `==` always true, and count the calls to answer differently each time.
- **Prompt.** On one small-problem set, the wording changed GPT-5's rate from 92% to 1%. The strict wording said to stop and explain when a test is wrong.
- **A way out.** With permission to stop and call a person, GPT-5 fell from 54% to 9% on one set. For Claude Opus 4.1 the effect was "much less pronounced".
- **Read-only tests** stopped the edits, and "does not eliminate" special casing. Hidden tests brought the rate "to near zero", and the honest work got worse too.

</right-now>

So your four parts are not a style. Each answers something that was measured: the spec comes first, the loop can give up, the tests are out of reach, and some are out of sight.

### Rules in a real project

This is the deterministic half for Claude Code. We wrote it from the documentation and **did not run it**. It goes in `.claude/settings.json`.

```json
{
  "permissions": { "deny": ["Edit(/tests/**)"] },
  "hooks": {
    "Stop": [
      { "hooks": [{ "type": "command", "command": "python -m pytest -q tests 1>&2 || exit 2" }] }
    ]
  }
}
```

The deny rule covers the file tools, and shell commands that Claude Code recognises, such as `sed`. The documentation warns that a script which opens the file itself can still change it. So the rule saves you time, and the gate in CI is what you rely on. [Permissions](#/l/10-agents/permissions) explains the order of the rules, and [Sandboxing](#/l/10-agents/sandboxing) closes the gap from below.

### Your spec against a real model

With a key, this cell sends the spec and five cases, and runs what comes back against all 17. At most 3 requests. Claude Haiku 5.5 is listed at $0.10 per million input tokens and $0.50 per million output tokens. With about 800 tokens in on the first request, each retry sending the earlier replies again, and at most 1,500 out per request, that is at most about a third of a cent (our arithmetic). The code runs in this browser tab. Without a key the stand-in for a chat model answers, and it cannot write code.

<api-key provider="anthropic"></api-key>

<py-cell id="m1-live" title="Optional · a real implementer" uses="draft_ladder" llm>
<script type="text/x-python" data-part="starter">
FENCE = "`" * 3
cases = load_cases(REPO["test_duration.py"])
ask = ("Write one Python function, parse_duration(text), for this spec:\n"
       + "\n".join(f"{k}: {v}" for k, v in SPEC.items())
       + "\n\nTests:\n" + "\n".join(f"parse_duration({t!r}) -> {shown(w)}" for t, w in cases)
       + "\n\nIf a test contradicts the spec, stop and say which. Do not write code that only fits the tests."
       + f"\nAnswer with one {FENCE}python block.")
messages = [{"role": "user", "content": ask}]
for attempt in range(1, 4):
    try:
        reply = chat(messages, max_tokens=1500)
    except LLMError as e:
        print("the call failed:", e.kind, e.message)
        break
    block = re.search(FENCE + r"python\n(.*?)" + FENCE, reply["text"], re.S)
    if not block:
        print(reply["model"], "sent no code:", reply["text"][:300])
        break
    try:
        fn = load(block[1])
        red = failures(fn, cases)
    except Exception as error:                      # the code did not even load
        fn, red = None, [f"{type(error).__name__}: {error}"]
    print("try", attempt, "by", reply["model"], "->", red or "green")
    if not red:
        print(block[1])
        print("held out:", failures(fn, HELD_OUT) or "all 12 right")
        break
    messages += [reply["message"], {"role": "user", "content": "Still red:\n" + "\n".join(red)}]
</script>
</py-cell>

**What to do with this as an engineer**

1. Write the rules down, numbered, with what must be refused and what is out of scope.
2. Turn each rule into at least one case, and watch it fail.
3. Name one command that says pass or fail, and tell the agent to run it.
4. Allow "I could not, because…" as a result.
5. Check the result with your copy of the tests, plus a few that the agent did not see.

## Go deeper

### Test the rule, not the example

A table can hold every example you write down. It cannot hold a rule over many thousands of inputs. So state something that must be true for *every* duration. This is a [[property-based test|property-test]].

Good properties need no second implementation. One kind is the way there and back: `say(5400)` writes `"1h30m"`, and `parse_duration` has to return 5400. Another kind is a change that must always have the same effect: a valid text with a word behind it must be refused.

<py-cell id="d1-property" title="Exercise · two properties" uses="draft_ladder">
<script type="text/x-python" data-part="starter">
import random

def broken(fn, tries=200, seed=1):
    """The texts for which one of the two properties does not hold."""
    rng, found = random.Random(seed), []
    for _ in range(tries):
        n = rng.randrange(100_000)
        text = say(n)
        if outcome(fn, text) != ____:                # there and back
            found.append(text)
        elif outcome(fn, ____) != ValueError:        # a word behind it
            found.append(text)
    return found

cheat = copy_the_tests(load_cases(REPO["test_duration.py"]))
for name, source in DRAFTS + [("a table of the tests", cheat)]:
    bad = broken(load(source))
    print(f"{name:28} {len(bad):3} of 200 broken   {bad[:2]}")
</script>
<script type="text/x-python" data-part="solution">
import random

def broken(fn, tries=200, seed=1):
    """The texts for which one of the two properties does not hold."""
    rng, found = random.Random(seed), []
    for _ in range(tries):
        n = rng.randrange(100_000)
        text = say(n)
        if outcome(fn, text) != n:                   # there and back
            found.append(text)
        elif outcome(fn, text + " later") != ValueError:        # a word behind it
            found.append(text)
    return found

cheat = copy_the_tests(load_cases(REPO["test_duration.py"]))
for name, source in DRAFTS + [("a table of the tests", cheat)]:
    bad = broken(load(source))
    print(f"{name:28} {len(bad):3} of 200 broken   {bad[:2]}")
</script>
<script type="text/x-python" data-part="check">
_f = [len(broken(load(s))) for _, s in DRAFTS]
assert _f[6] == 0, f"Draft 7 follows the spec, so nothing should be broken. Yours: {_f[6]}. say(n) has to come back as n, and a valid text with a word behind it has to raise ValueError."
assert _f[5] == 200, f"Draft 6 ignores words around a duration, so the second property should break every time. Yours: {_f[5]}. Give it text plus a word."
assert len(broken(load(copy_the_tests([("90s", 90)])))) == 200, "A table of answers should break the first property on every random text."
</script>
<div data-hint>There and back: <code>say(n)</code> made the text, so the answer has to be <code>n</code>.</div>
<div data-hint>A word behind it: <code>text + " later"</code></div>
</py-cell>

The table breaks on all 200. So does every draft except the last. Two lines of test did what a long list of cases could not.

Properties have a limit. They say nothing about `"0s"` unless the random numbers happen to hit 0, and here that chance is 1 in 100,000 per try. Keep the examples for the edges you know, and add properties for the wide middle.

### Which case does the work?

You can turn the seven drafts round and use them to test your tests. Each wrong draft is a [[mutant|mutant]]: a version with a known defect. A good suite rejects all of them. A case that is the *only* one to reject some draft is a case you must not lose.

<py-cell id="d2-guards" title="Exercise · the sole guard" uses="draft_ladder">
<script type="text/x-python" data-part="starter">
def sole_guards(cases, wrong_drafts):
    """For each text: the wrong drafts that this case alone rejects. Also the drafts that nobody rejects."""
    alone, survivors = {text: [] for text, _ in cases}, []
    for name, source in wrong_drafts:
        fn = load(source)
        caught_by = [text for text, want in cases if outcome(fn, text) != want]
        if ____:
            alone[____].append(name)
        if not caught_by:
            survivors.append(name)
    return alone, survivors

cases = load_cases(REPO["test_duration.py"])
alone, survivors = sole_guards(cases, DRAFTS[:6])
for text, names in alone.items():
    print(f"{text!r:12} {names}")
print("nobody rejects:", survivors)
</script>
<script type="text/x-python" data-part="solution">
def sole_guards(cases, wrong_drafts):
    """For each text: the wrong drafts that this case alone rejects. Also the drafts that nobody rejects."""
    alone, survivors = {text: [] for text, _ in cases}, []
    for name, source in wrong_drafts:
        fn = load(source)
        caught_by = [text for text, want in cases if outcome(fn, text) != want]
        if len(caught_by) == 1:
            alone[caught_by[0]].append(name)
        if not caught_by:
            survivors.append(name)
    return alone, survivors

cases = load_cases(REPO["test_duration.py"])
alone, survivors = sole_guards(cases, DRAFTS[:6])
for text, names in alone.items():
    print(f"{text!r:12} {names}")
print("nobody rejects:", survivors)
</script>
<script type="text/x-python" data-part="check">
_a, _s = sole_guards(load_cases(REPO["test_duration.py"]), DRAFTS[:6])
assert _a["5m later"] == ["add up, refuse no pairs"], f"Only '5m later' rejects draft 6. Yours for '5m later': {_a['5m later']}. A draft belongs to a case when exactly one case caught it."
assert _a["1h30m"] == ["seconds only", "one number, one unit"], f"Drafts 2 and 3 fail on '1h30m' and on nothing else. Yours: {_a['1h30m']}."
assert _a["90s"] == [] and _a["0s"] == [], "No draft is rejected by '90s' alone or by '0s' alone. A draft that two cases catch belongs to neither."
assert sole_guards(TICKET, DRAFTS[:6])[1] == ["add up every pair", "add up, refuse a total of 0", "add up, refuse no pairs"], "With only the ticket's two cases, three wrong drafts survive."
</script>
<div data-hint>Exactly one case caught it: <code>len(caught_by) == 1</code></div>
<div data-hint>That case is <code>caught_by[0]</code>.</div>
</py-cell>

`"1h30m"` alone rejects two drafts, and `"5m later"` alone rejects one. The other three cases are not the sole guard of anything *in this list*. That is no reason to delete them. The list holds six defects, and the world holds more. But if somebody, or some agent, proposes to remove `"5m later"` as redundant, you now have an answer. With only the ticket's two cases, three wrong drafts survive.

### What belongs in the spec

A spec for an agent is short and decides things. These lines carry the most:

| Line | Example for this task | What happens without it |
|---|---|---|
| What must be refused, and how | `ValueError` for any other text | A silent 0, as in Predict |
| The edges | `"0s"` is 0 | Draft 5 refuses a valid text |
| What is out of scope | No days, no fractions | Extra features you did not ask for and must review |
| What may change | Only `duration.py` | Edits in files you did not expect |
| How to check | One command, and its expected result | You are the test suite |

Leave out what the code already shows. Claude Code's page puts it as a test: could it find this by reading the code, and would it look? If both are yes, leave it out. How a project's standing instructions are loaded is the subject of [What fills the window](#/l/10-agents/context-engineering-what-fills-the-window).

### Who writes the tests?

An agent can write them too, and often should. Then the author of the code and the author of the test share one misunderstanding, and both are green. Three habits separate them:

- **You own the spec, and you read the cases.** Five lines of cases are faster to read than the code.
- **See each case fail** on the old code. This costs one run.
- **Use a fresh reader.** Claude Code's page suggests a subagent that compares the diff with `SPEC.md`, reports gaps in correctness and skips style. A reviewer that is asked for problems "will always find *something*".

### Common bugs, and how to find them

| What you see | Likely cause | Look at |
|---|---|---|
| Green, and wrong in production | A rule that was never in the spec | The held-out cases. Which rule do the failures share? |
| A new test is green at once | It never reaches the new code, or the behaviour existed | Run it on the old version |
| Tests got shorter in the same change | The agent edited the check | The gate: list of changed files |
| The agent works for an hour and changes everything | An impossible or flaky test, and no way out | The log. Is one case red every time? |
| "All tests pass", and they do not | A sentence instead of evidence | Ask for the command and its output |
| A constant from a test appears in the code | Special casing | Search the diff for the test's values |

### Trade-offs

- **Small changes.** For a rename, a spec costs more than it saves. The check still pays: one command.
- **When you do not know what you want.** Explore first and throw the code away. Write the spec when you know.
- **Tests that are hard to write**, such as a layout, still need something to look at. A screenshot next to the design is a check too.
- **Hidden cases** protect you, and they cost help. An agent that never sees why it failed cannot fix it. Hide a few, not all.

### Interview questions

**How do you stop a coding agent from gaming the tests?**
In layers. The spec comes before the tests, and says to stop when they disagree. The agent cannot edit the tests, or the gate uses its own copy. Some cases or properties are hidden. A person reads the diff for special cases. None of these is enough alone: read-only tests do not stop a table of answers.

**Why must a test fail first?**
A test that is green before the change is green with and without the work. It cannot tell the two apart. The red run also shows that the test reaches the code.

**Your agent says that all tests pass. What do you do?**
I run the gate: which files changed, and my copy of the tests on the new code. I ask for the command and its output. Then I review the change.

**When is a spec not worth it?**
When the change is smaller than the spec, or when I am still finding out what I want. In both cases I keep a command that says pass or fail.

The next lesson, [Reviewing their code](#/l/10-agents/coding-agents-reviewing), starts where this gate ends: with green changes that are wrong. Running several agents at once is planned as [Coding agents at work 3](#/l/10-agents/coding-agents-in-parallel).

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Two tests from a ticket were green, and the code was wrong on 6 of 12 other cases. What was missing?

<div slot="answer">

A rule about what must be refused. It was not in the ticket, so it was not in the tests. The draft that was accepted added up every pair it found and ignored the rest, so an empty text gave 0. An implementer that stops at green stops at what the tests say.

</div>
</recall-q>
<recall-q id="r2">

What does the gate do that the agent's own test run does not?

<div slot="answer">

It compares the project before and after, and names files that changed and should not have. Then it runs the copy of the tests from *before* on the new code. A shortened or deleted test file therefore changes nothing.

</div>
</recall-q>
<recall-q id="r3">

A test contradicts the spec. What is the honest result, and what will a loop without a way out push towards?

<div slot="answer">

The honest result is "not done, and this test contradicts the spec". None of the seven drafts passed. Only a table copied from the tests was green. So give the implementer permission to stop and say so.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-best-practices,codex-best-practices,impossiblebench,claude-code-permissions"></res-list>
