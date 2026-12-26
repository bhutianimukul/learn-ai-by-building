---
id: 10-agents/hooks
title: Hooks
build: The two fixed points around every tool of an agent, with four hooks on them. One blocks an edit, one tidies a file, one hides a secret, one records everything. Then a typo in a hook opens the gate, and nobody is told.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "tool-calling-basics", "system-prompt"]
widget: hooks
sources:
  - Anthropic, Claude Code, Hooks reference | https://code.claude.com/docs/en/hooks | opened 2026-12-26
  - Anthropic, Claude Code, Automate actions with hooks | https://code.claude.com/docs/en/hooks-guide | opened 2026-12-26
  - Anthropic, Claude Code, Extend Claude with skills | https://code.claude.com/docs/en/skills | opened 2026-12-26
  - OpenAI, Codex, Hooks | https://learn.chatgpt.com/docs/hooks | opened 2026-12-26
---

"Never change a migration that was already applied." You can write that sentence into the system prompt, and most of the time the model will follow it. A [[hook|hook]] is for the other times. It is your own code, and the agent's program runs it at a fixed point of the loop, whatever the model thinks. In this lesson you build the fixed points and four hooks.

### What runs on this page

- **The model is a stand-in.** It is a list of requests that we wrote, with one reaction: when an edit is refused, it tries another way. It never reads the system prompt, on purpose. It plays the day on which a rule in the prompt is not followed.
- **The project is a dictionary** with three files. No disk is touched and no shell is started.
- **The hooks, the loop and the results are real code**, and you write the main parts.

## Predict

An agent works on an online shop. A hook refuses every edit of a migration that already ran on the database. Now the model asks to edit one of them.

<predict-q id="p-block" kind="choice">

What happens next?

- The program stops with an error
- The request disappears, and the model never learns about it
- <span data-correct>The model reads the refusal like any tool result, and can try another way</span>

<div slot="reveal">

**It reads a result.** Every request for a tool needs an answer, also when nothing ran. The hook's reason becomes that answer, marked as an error. A good reason says what to do instead, and then the model often has a next step.

You will see it below: the stand-in is refused, and writes a new migration.

</div>
</predict-q>

## Play

Three things to try:

1. Request 4 is selected. Read what the model reads, then look at request 5.
2. Switch **protect** off. What is different when the session is over?
3. Switch it on again, and set its code to **has a bug**. Compare **go on** with **block**. What else stops working?

<hook-bench id="bench"></hook-bench>

The player shows the request that you selected. Change a hook above and watch it take another way.

<flow-player flow="hook-points" input-from="#bench" title="One request, two fixed points"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 290" role="img" aria-label="The model asks. Before hooks can block. The tool runs. After hooks can change what the model reads. The result goes back to the model.">
  <text x="14" y="32" font-size="20">model asks</text>
  <path class="ink" d="M40 42 L40 62 M33 53 L40 64 L47 53"/>
  <text x="14" y="90" font-size="20">BEFORE</text>
  <text x="110" y="90" font-size="17" class="soft">block, record</text>
  <path class="ink hl" d="M12 99 Q50 104 90 98"/>
  <path class="ink" d="M40 110 L40 130 M33 121 L40 132 L47 121"/>
  <text x="14" y="158" font-size="20">tool runs</text>
  <path class="ink" d="M40 168 L40 188 M33 179 L40 190 L47 179"/>
  <text x="14" y="216" font-size="20">AFTER</text>
  <text x="110" y="216" font-size="17" class="soft">tidy, hide</text>
  <path class="ink hl" d="M12 225 Q44 230 80 224"/>
  <text x="14" y="262" font-size="17">after = too late to stop it</text>
  <path class="ink" d="M12 270 Q100 276 206 269"/>
</svg>
</figure>

[The agent loop](#/l/10-agents/the-loop) has a gap that is always in the same place. The model has asked for a tool, and your program has not run it yet. A second gap comes right after the tool, before the model reads the result. A hook is a function in one of these gaps.

<catch-up id="agent-loop">

In this lesson: the model only writes requests. Your program runs them. So your program can always do something first.

</catch-up>

You know this shape from middleware in a web server, or from a Git pre-commit hook. The comparison stops at who is on the other side. A Git hook answers a person, who can be annoyed and look it up. This hook answers a model, which goes on with whatever text you return.

What a hook can do depends on the point:

| | Before the tool | After the tool |
|---|---|---|
| Block | Yes. Nothing has happened yet | No. It has happened |
| Change | The request | The result that the model reads, or the files |
| Record | What was asked, also when it is refused | What came out |

<predict-q id="p-where" kind="choice">

You want a list of everything the agent **tried**, also the requests that were refused. Where does that hook belong?

- <span data-correct>Before the tool</span>
- After the tool
- At the end of the session

<div slot="reveal">

**Before.** A refused request never reaches the point after the tool. And the refused ones are often the interesting ones.

</div>
</predict-q>

Why not just write the rule into the prompt? Text in the window makes the model likely to follow it. That is a probability, and it is high for a good model. Code before the tool does not ask how likely it is. The two do different jobs: the prompt makes the good way the usual way, and the hook closes the other one.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `FILES`, the project as a dictionary from path to text. `reset()` puts it back. `MIGRATION` is the path of the migration that was already applied. A request looks like this: `{"id": …, "name": "write_file", "input": {"path": …, "text": …}}`.

### Step 1: a hook that says no

The hook gets the request. It returns nothing when all is fine, or the reason for the block. A migration that is in `FILES` counts as applied. A new file in the same folder is fine.

<py-cell id="s1-protect" title="Step 1 · protect" uses="hooks">
<script type="text/x-python" data-part="starter">
def protect(call):
    path = ____                           # a/../b and b are the same file: clean(...) makes them equal
    if path.startswith("migrations/") and ____:
        return {"block": f"{path} was already applied to the database. Do not change it. "
                         "Write a new file in migrations/ for the next step."}

def write(path):
    return {"id": "toolu_01", "name": "write_file", "input": {"path": path, "text": "-- new"}}

reset()
for path in [MIGRATION, "migrations/0042_new.sql", "src/config.py", "src/../" + MIGRATION]:
    print(path, "->", "blocked" if protect(write(path)) else "fine")
</script>
<script type="text/x-python" data-part="solution">
def protect(call):
    path = clean(call["input"]["path"])   # a/../b and b are the same file: clean(...) makes them equal
    if path.startswith("migrations/") and path in FILES:
        return {"block": f"{path} was already applied to the database. Do not change it. "
                         "Write a new file in migrations/ for the next step."}

def write(path):
    return {"id": "toolu_01", "name": "write_file", "input": {"path": path, "text": "-- new"}}

reset()
for path in [MIGRATION, "migrations/0042_new.sql", "src/config.py", "src/../" + MIGRATION]:
    print(path, "->", "blocked" if protect(write(path)) else "fine")
</script>
<script type="text/x-python" data-part="check">
reset()
def _w(path):
    return {"id": "t", "name": "write_file", "input": {"path": path, "text": "x"}}
try:
    _a = protect(_w(MIGRATION))
except KeyError as _e:
    raise AssertionError(f"There is no key {_e} there. The path is inside the input of the request: call['input']['path'].")
assert _a, f"{MIGRATION} is in FILES, so an edit of it must be blocked. The second test is: path in FILES."
assert protect(_w("migrations/0042_new.sql")) is None, "A new migration was blocked. Then the agent has no way to do its job. Block only a path that is in FILES."
assert protect(_w("src/../" + MIGRATION)), "src/../migrations/0041_… is the same file, written another way, and it got through. Use clean(call['input']['path'])."
assert protect(_w("src/config.py")) is None, "src/config.py is not a migration and should be fine."
</script>
<div data-hint>The arguments of the tool are in <code>call["input"]</code>. An applied migration is one that already exists.</div>
<div data-hint><code>clean(call["input"]["path"])</code> and <code>path in FILES</code></div>
</py-cell>

Look at the reason. It says what is wrong, and then what to do instead. "Not allowed" would be true as well, and the model would have to guess. [Tools 2: inputs and errors](#/l/10-agents/tool-design-inputs-and-errors) is about such texts.

### Step 2: the two fixed points

Now the place where hooks run. Each entry has a [[matcher|hook-matcher]], which says for which tools, and a function. `matches("*", name)` is always true. `execute(call)` runs the tool and returns the text and whether it failed.

<py-cell id="s2-points" title="Step 2 · around the tool" uses="hooks">
<script type="text/x-python" data-part="starter">
def run_with_hooks(call, hooks):
    """Returns (text for the model, did it fail)."""
    reasons = []
    for matcher, hook in hooks["before"]:
        if matches(matcher, call["name"]):
            answer = hook(call)
            if answer:
                reasons.append(answer["block"])
    if ____:                                         # when must the tool not run?
        return "Blocked by a hook, not executed: " + " ".join(reasons), True

    text, failed = execute(call)

    for matcher, hook in hooks["after"]:
        if matches(matcher, call["name"]) and not failed:
            changed = hook(call, text)               # a new text for the model, or None
            if ____:
                text = changed
    return text, failed

reset()
shout = {"before": [], "after": [("read_file", lambda call, text: text.upper())]}
print(run_with_hooks({"id": "toolu_01", "name": "read_file", "input": {"path": "src/config.py"}}, shout))
</script>
<script type="text/x-python" data-part="solution">
def run_with_hooks(call, hooks):
    """Returns (text for the model, did it fail)."""
    reasons = []
    for matcher, hook in hooks["before"]:
        if matches(matcher, call["name"]):
            answer = hook(call)
            if answer:
                reasons.append(answer["block"])
    if reasons:                                      # when must the tool not run?
        return "Blocked by a hook, not executed: " + " ".join(reasons), True

    text, failed = execute(call)

    for matcher, hook in hooks["after"]:
        if matches(matcher, call["name"]) and not failed:
            changed = hook(call, text)               # a new text for the model, or None
            if changed is not None:
                text = changed
    return text, failed

reset()
shout = {"before": [], "after": [("read_file", lambda call, text: text.upper())]}
print(run_with_hooks({"id": "toolu_01", "name": "read_file", "input": {"path": "src/config.py"}}, shout))
</script>
<script type="text/x-python" data-part="check">
reset()
_write = {"id": "t1", "name": "write_file", "input": {"path": MIGRATION, "text": "x"}}
_read = {"id": "t2", "name": "read_file", "input": {"path": "src/config.py"}}
_no = lambda why: ("*", lambda call: {"block": why})
_ok = ("*", lambda call: None)
_out = run_with_hooks(_write, {"before": [_no("first."), _ok, _no("second.")], "after": []})
assert not RAN and FILES[MIGRATION] != "x", "One hook of three gave a reason, and the tool ran anyway. One reason is enough: if reasons."
assert "first." in _out[0] and "second." in _out[0], f"The model should read both reasons. Yours: {_out[0]!r}."
_out = run_with_hooks(_read, {"before": [_ok], "after": []})
assert RAN, "No hook objected, and the tool did not run. The list of reasons is empty then, so the test must be false."
_out = run_with_hooks(_read, {"before": [], "after": [("*", lambda call, text: None)]})
assert _out[0] is not None, "A hook that returns None has nothing to change. Yours replaced the result by None, and the model would read nothing."
_out = run_with_hooks(_read, {"before": [], "after": [("*", lambda call, text: text + "A"), ("*", lambda call, text: text + "B")]})
assert _out[0].endswith("AB"), f"Two hooks after the tool should both count, one after the other. The end of yours is {_out[0][-4:]!r}. Take the new text when it is not None."
_out = run_with_hooks(_read, {"before": [], "after": [("*", lambda call, text: "")]})
assert _out[0] == "", "A hook may replace the result by an empty text, to hide all of it. Yours showed the original. Test with: changed is not None."
</script>
<div data-hint>First gap: an empty list is false in Python. Second gap: a hook that only looks returns <code>None</code>. An empty text is something else.</div>
<div data-hint><code>if reasons:</code> and <code>if changed is not None:</code></div>
</py-cell>

Two decisions are hidden in this code. All hooks before the tool run, even when the first one blocks, so a hook that records sees every request. And no hook can overrule a block: one reason is enough.

### Step 3: change the world, or change the view

Two hooks for after the tool. They look alike and do different things. `tidy` changes the **file**. `hide_tokens` changes only the **text that the model reads**.

<py-cell id="s3-after" title="Step 3 · tidy and hide_tokens" uses="hooks">
<script type="text/x-python" data-part="starter">
import re
NOTE = " A formatter then changed the file. Read it before you edit it again."

def tidy(call, text):
    """After write_file: no spaces at the end of a line, one line break at the end of the file."""
    path = clean(call["input"]["path"])
    neat = "\n".join(line.rstrip() for line in FILES[path].splitlines()) + "\n"
    if neat != FILES[path]:
        FILES[path] = neat
        return ____                       # what should the model know now?

def hide_tokens(call, text):
    """After read_file: replace each token=something."""
    return re.sub(r"token=\S+", "token=[hidden]", ____)

reset()
FILES["src/config.py"] = "LIMIT = 3   "
print(tidy({"input": {"path": "src/config.py"}}, "Wrote 12 characters to src/config.py."))
print(repr(FILES["src/config.py"]))
print(hide_tokens({"input": {"path": "logs/payment.log"}}, FILES["logs/payment.log"]))
</script>
<script type="text/x-python" data-part="solution">
import re
NOTE = " A formatter then changed the file. Read it before you edit it again."

def tidy(call, text):
    """After write_file: no spaces at the end of a line, one line break at the end of the file."""
    path = clean(call["input"]["path"])
    neat = "\n".join(line.rstrip() for line in FILES[path].splitlines()) + "\n"
    if neat != FILES[path]:
        FILES[path] = neat
        return text + NOTE                # what should the model know now?

def hide_tokens(call, text):
    """After read_file: replace each token=something."""
    return re.sub(r"token=\S+", "token=[hidden]", text)

reset()
FILES["src/config.py"] = "LIMIT = 3   "
print(tidy({"input": {"path": "src/config.py"}}, "Wrote 12 characters to src/config.py."))
print(repr(FILES["src/config.py"]))
print(hide_tokens({"input": {"path": "logs/payment.log"}}, FILES["logs/payment.log"]))
</script>
<script type="text/x-python" data-part="check">
reset()
FILES["src/config.py"] = "A = 1  "
_t = tidy({"input": {"path": "src/config.py"}}, "Wrote it.")
assert _t is not None and "formatter" in _t, f"The file is no longer what the model wrote, and yours does not say so: {_t!r}. Add NOTE to the text."
assert _t.startswith("Wrote it."), f"The result of the tool is gone. Keep it, and add the note: text + NOTE. Yours is {_t!r}."
assert tidy({"input": {"path": "src/config.py"}}, "Wrote it.") is None, "A file that is already clean needs no note."
_h = hide_tokens({"input": {"path": "logs/payment.log"}}, "a token=abc b\nc token=def")
assert _h == "a token=[hidden] b\nc token=[hidden]", f"hide_tokens should work on the text it was given, the second argument. Yours made {_h!r}."
assert "tok_not_a_real_one" in FILES["logs/payment.log"], "The log file itself was changed. This hook changes only what the model reads."
reset()
</script>
<div data-hint>The model remembers the text it wrote. If the file differs and nobody says so, its next edit starts from a wrong picture.</div>
<div data-hint><code>text + NOTE</code> and <code>text</code></div>
</py-cell>

The token is still in the log file. The hook hid it from the model, and only on this way. Real secrets do not belong in a log at all. The hook is a second net.

### Step 4: record, and run the whole task

The last hook decides nothing. It writes each request into the list `AUDIT`. Then all four go into the loop.

<py-cell id="s4-run" title="Step 4 · four hooks, one session" uses="hooks" needs="s1-protect,s2-points,s3-after">
<script type="text/x-python" data-part="starter">
def record(call):
    AUDIT.append(call)

HOOKS = {"before": [(____, record), ("write_file", protect)],        # record: for which tools?
         "after": [("read_file", hide_tokens), (____, tidy)]}        # tidy: for which tools?

reset()
messages = run_agent(HOOKS, run_tool=run_with_hooks)
show(messages)
print("asked:", len(AUDIT), " ran:", len(RAN))
print(MIGRATION, "->", FILES[MIGRATION])
</script>
<script type="text/x-python" data-part="solution">
def record(call):
    AUDIT.append(call)

HOOKS = {"before": [("*", record), ("write_file", protect)],         # record: for which tools?
         "after": [("read_file", hide_tokens), ("write_file", tidy)]}    # tidy: for which tools?

reset()
messages = run_agent(HOOKS, run_tool=run_with_hooks)
show(messages)
print("asked:", len(AUDIT), " ran:", len(RAN))
print(MIGRATION, "->", FILES[MIGRATION])
</script>
<script type="text/x-python" data-part="check">
assert HOOKS["after"][1][0] != "*", "With * the hook tidy also runs after read_file and run_command. It reads call['input']['path'], and a command has no path. Set it for write_file only."
reset()
_m = run_agent(HOOKS, run_tool=run_with_hooks)
assert len(AUDIT) != 3, "Your record has only the three writes. Use the matcher * to see every tool."
assert (len(AUDIT), len(RAN)) == (7, 6), f"The agent asks 7 times and 6 requests run. Yours: asked {len(AUDIT)}, ran {len(RAN)}."
assert FILES["src/config.py"] == "PAYMENT_TIMEOUT_MS = 3000\n", "The spaces at the end of src/config.py are still there. tidy belongs after write_file."
</script>
<div data-hint>The star is every tool. Only one tool makes files untidy.</div>
<div data-hint><code>"*"</code> and <code>"write_file"</code></div>
</py-cell>

Seven requests, six of them ran. The old migration is as it was, and a new one, `0042_orders_index_day.sql`, stands beside it. The stand-in was written to react like that. A real model often does the same with a clear reason, but not always.

## Break it

<break-it id="b1">

**Experiment 1: the rule lives only in the prompt.** Suppose a very good model follows it 99 times out of 100. In one long session there are 100 moments at which it could be broken.

<predict-q id="b1-p" kind="number" answer="63" tolerance="6">

In how many of 100 such sessions is the rule broken at least once?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a likely rule" uses="hooks">
<script type="text/x-python" data-part="starter">
for followed in [0.99, 0.999]:
    for chances in [1, 10, 40, 100]:
        print(f"followed {followed:.1%}, {chances:3} chances: broken at least once in {1 - followed ** chances:5.1%} of the sessions")

for name, hooks in [("rule in the prompt only", NO_HOOKS), ("rule in a hook", HOOKS)]:
    reset()
    run_agent(hooks, run_tool=run_with_hooks)      # the stand-in on its bad day
    print(f"{name}: {FILES[MIGRATION].strip()}")
</script>
</py-cell>

<div slot="why">

**63.** One chance goes well with 0.99. A hundred go well with 0.99 multiplied by itself a hundred times, which is 0.37. The 99% is our assumption, not a measurement, and the sum takes the chances as independent. In real sessions they are not quite: a model that misread the rule once may do so again. The direction holds. Even at 99.9% it is about one session in ten.

The second part shows the bad day. Without the hook, the applied migration was rewritten. With it, the same request from the same stand-in changed nothing.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a typo in the hook.** Someone cleans up `protect` and writes `call["input"]["file_path"]`. In our tools the argument is called `path`. So the hook crashes on every write. Our program catches the error, writes a note, and goes on, because a broken helper should not stop the work.

<predict-q id="b2-p" kind="choice">

What happens to the applied migration?

- Nothing: a crash stops the request
- <span data-correct>It is changed, and the model sees a normal result</span>
- It is changed, and the model reads about the crash

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the gate falls open" uses="hooks">
<script type="text/x-python" data-part="starter">
# A finished run_with_hooks is loaded here. It also takes on_failure: what to do when a hook crashes.
BROKEN = {"before": [("*", record), ("write_file", protect_broken)], "after": []}

for rule in ["continue", "block"]:
    reset()
    messages = run_agent(BROKEN, run_tool=lambda call, hooks: run_with_hooks(call, hooks, on_failure=rule))
    print("when a hook crashes:", rule)
    print("   the migration:", FILES[MIGRATION].strip())
    print("   ran:", len(RAN), "of", len(AUDIT), " notes for us:", NOTES[:1], "x", len(NOTES))
    print("   request 4, as the model reads it:", seen_by_model(messages)[3].strip())
</script>
</py-cell>

<div slot="why">

**It is changed.** The hook [[failed open|fail-open]]. Two crashes are in our notes, and the model read "Wrote 59 characters". From inside the session, the gate is still there.

With `block` the hook [[fails closed|fail-closed]]: the migration is safe. The price is in the other numbers. No write works at all, not even in `src/config.py`, until someone repairs the hook. That is loud, and loud is what you want from a broken gate.

So decide it for each hook. A hook that records or formats may fail open. A hook that guards must fail closed. And test a guard with a request that it must refuse: a hook that never says no looks exactly like one with nothing to do.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 142" role="img" aria-label="When the hook itself breaks. A guard must block. A helper may go on. Test the guard with something it must refuse.">
  <text x="12" y="34" font-size="20">when the hook ITSELF breaks:</text>
  <text x="30" y="68" font-size="19">guard: block</text>
  <path class="ink hl" d="M28 77 Q80 82 136 76"/>
  <text x="200" y="68" font-size="19">helper: go on</text>
  <text x="12" y="104" font-size="18">test: send what it MUST refuse</text>
  <text x="12" y="132" font-size="16" class="soft">a dead guard looks like a quiet day</text>
</svg>
</figure>

## In real models

What we expect to last:

- **The model asks, the program acts.** There is always a point between the two, and code can stand there.
- **Before can prevent. After can only repair, hide or report.**
- **A hook sees what passes its own point.** Another way to the same effect needs another guard.
- **A guard can break too.** What happens then is a decision, and the default may not be yours.

<right-now checked="2026-12-26">

**Two shipped coding agents.** Read in their documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Claude Code | Codex |
|---|---|---|
| Project hooks live in | `.claude/settings.json` | `.codex/hooks.json`, in a trusted project |
| Before and after a tool | `PreToolUse`, `PostToolUse` | `PreToolUse`, `PostToolUse` |
| Block from a program | Exit code 2, reason on stderr. Or a JSON answer with "deny" | The same exit code and stderr |
| The hook crashes or times out | On most events the action goes on. `"onFailure": "block"` changes that, from version 2.1.295 | An error, a timeout or an answer it cannot read "can let the tool run" |
| Several hooks match | They run in parallel. "most restrictive decision applies" | "launched concurrently", so one cannot stop another from starting |
| Default time limit of a command | 600 seconds | 600 seconds |

**Exit code 1 does not block in Claude Code.** For most programs, 1 means failure. Here the reference says: "To enforce a policy, use `exit 2`." A Python script that crashes ends with 1, so unless you set `"onFailure": "block"`, your guard falls open exactly as in experiment 2.

**OpenAI on its own hooks:** "Treat tool hooks as a useful guardrail, not a complete enforcement boundary." Some tools that run on the provider's side, such as web search, are never seen by them.

**Anthropic on the limits of after:** such hooks "can't undo actions since the tool has already executed". And its page on skills gives the rule of this lesson: if a rule "must hold every time", move it into a hook.

Sources: [Claude Code: hooks reference](https://code.claude.com/docs/en/hooks) · [Claude Code: hooks guide](https://code.claude.com/docs/en/hooks-guide) · [Claude Code: skills](https://code.claude.com/docs/en/skills) · [Codex: hooks](https://learn.chatgpt.com/docs/hooks)

</right-now>

**What to do with this as an engineer**

1. Take the three rules in your prompt that would hurt most if broken. Move those that code can check into hooks. Leave the sentence in the prompt too, so the model rarely runs into them.
2. For each guard, write down what happens when it breaks. Then break it on purpose and look.
3. Write reasons that name the next step.
4. Keep a record of every request, refused ones included.
5. Put a harder wall behind the hook for what must never happen: no write access, no password, a sandbox.

## Go deeper

### The hook guards a door, not a room

`protect` stands at `write_file`. The agent has another tool that can write.

<py-cell id="d1-round" title="Exercise · look at the result, not at the request" uses="hooks">
<script type="text/x-python" data-part="starter">
copy = {"id": "toolu_90", "name": "run_command", "input": {"command": f"cp src/config.py {MIGRATION}"}}
reset()
print(run_with_hooks(copy, HOOKS), "->", FILES[MIGRATION].strip())

def run_and_restore(call):
    """Runs the request. Then puts back every protected file that is different now."""
    before = {path: text for path, text in FILES.items() if path.startswith("migrations/")}
    text, failed = execute(call)
    changed = [path for path in before if ____]        # the file may also be gone
    for path in changed:
        FILES[path] = ____
    if changed:
        return "Undone, protected files were changed: " + ", ".join(changed), True
    return text, failed

reset()
print(run_and_restore(copy), "->", FILES[MIGRATION].strip())
</script>
<script type="text/x-python" data-part="solution">
copy = {"id": "toolu_90", "name": "run_command", "input": {"command": f"cp src/config.py {MIGRATION}"}}
reset()
print(run_with_hooks(copy, HOOKS), "->", FILES[MIGRATION].strip())

def run_and_restore(call):
    """Runs the request. Then puts back every protected file that is different now."""
    before = {path: text for path, text in FILES.items() if path.startswith("migrations/")}
    text, failed = execute(call)
    changed = [path for path in before if FILES.get(path) != before[path]]        # the file may also be gone
    for path in changed:
        FILES[path] = before[path]
    if changed:
        return "Undone, protected files were changed: " + ", ".join(changed), True
    return text, failed

reset()
print(run_and_restore(copy), "->", FILES[MIGRATION].strip())
</script>
<script type="text/x-python" data-part="check">
reset()
_old = FILES[MIGRATION]
_out = run_and_restore({"id": "t", "name": "run_command", "input": {"command": f"cp src/config.py {MIGRATION}"}})
assert _out[1] is True, "The command changed a protected file, and yours reported nothing. Compare the file now with before[path]."
assert FILES[MIGRATION] == _old, "The file still has the wrong text. Put back before[path], the text from before the command."
FUNCTIONS["remove"] = lambda path: FILES.pop(path) and "removed"
try:
    run_and_restore({"id": "t", "name": "remove", "input": {"path": MIGRATION}})
except KeyError:
    raise AssertionError("A deleted file is a change too, and FILES[path] raises a KeyError for it. Use FILES.get(path).")
finally:
    del FUNCTIONS["remove"]
assert FILES.get(MIGRATION) == _old, "A deleted migration should come back too."
_out = run_and_restore({"id": "t", "name": "write_file", "input": {"path": "migrations/0042_new.sql", "text": "x"}})
assert _out[1] is False and "migrations/0042_new.sql" in FILES, "A new migration is allowed, and must stay."
reset()
</script>
<div data-hint>Compare the text now with the text from before. <code>FILES.get(path)</code> gives <code>None</code> for a file that is gone.</div>
<div data-hint><code>FILES.get(path) != before[path]</code> and <code>before[path]</code></div>
</py-cell>

The first line of output is the hole: `cp` replaced the migration, and `protect` was never called. You could teach the hook to read commands. [Permissions](#/l/10-agents/permissions) shows how long that list gets: `mv`, `sed`, a script, a program that starts a program.

The exercise does not ask what the request says. It looks at what is different afterwards. That catches every way, also one you never thought of. It has a price: the change did happen for a moment, and some effects cannot be put back, such as a sent mail or a dropped table. For those, take the ability away. A database user that may not write needs no hook. The price is that a right is blunt: take away all writing in `migrations/`, and the new migration is blocked too.

### A hook at the end

A third fixed point is the moment when the model writes its final answer. A hook there can say: not yet.

Our loop has it as `stop=`. The function returns `None`, or a reason that goes back to the model as a message. Build one that asks for tests. `RAN` holds every request that ran, in order. `TESTS` is the command for the tests.

<py-cell id="d2-stop" title="Exercise · no finish without tests" uses="hooks">
<script type="text/x-python" data-part="starter">
def tests_missing():
    last_write = max((i for i, call in enumerate(RAN) if call["name"] == "write_file"), default=-1)
    last_test = max((i for i, call in enumerate(RAN) if ____), default=-1)
    if ____:
        return f"You changed files and did not test them. Run: {TESTS}"
    return None

for habits in [{}, {"lazy": True}, {"lazy": True, "stubborn": True}]:
    reset()
    messages = run_agent(HOOKS, run_tool=run_with_hooks, stop=tests_missing, max_stops=3, **habits)
    told = [m for m in messages[1:] if m["role"] == "user" and isinstance(m["content"], str)]
    print(habits or "normal", "| sent back", len(told), "times | tested at the end:", tests_missing() is None)
</script>
<script type="text/x-python" data-part="solution">
def tests_missing():
    last_write = max((i for i, call in enumerate(RAN) if call["name"] == "write_file"), default=-1)
    last_test = max((i for i, call in enumerate(RAN) if call["input"].get("command") == TESTS), default=-1)
    if last_write > last_test:
        return f"You changed files and did not test them. Run: {TESTS}"
    return None

for habits in [{}, {"lazy": True}, {"lazy": True, "stubborn": True}]:
    reset()
    messages = run_agent(HOOKS, run_tool=run_with_hooks, stop=tests_missing, max_stops=3, **habits)
    told = [m for m in messages[1:] if m["role"] == "user" and isinstance(m["content"], str)]
    print(habits or "normal", "| sent back", len(told), "times | tested at the end:", tests_missing() is None)
</script>
<script type="text/x-python" data-part="check">
_w = {"name": "write_file", "input": {"path": "a", "text": "b"}}
_t = {"name": "run_command", "input": {"command": TESTS}}
_g = {"name": "run_command", "input": {"command": "git commit -am x"}}
def _try(*calls):
    RAN[:] = calls
    try:
        return tests_missing()
    except KeyError as _e:
        raise AssertionError(f"KeyError {_e}: a write has no command. Use call['input'].get('command').")
assert _try() is None, "Nothing was written, so there is nothing to test. Both numbers are -1 then: use >, not >=."
assert _try(_w, _g), "A commit is not a test. Compare the command with TESTS."
assert _try(_t, _w), "The tests ran, and then a file was changed. Those tests say nothing about the new file. Compare the two positions."
assert _try(_w, _t) is None, "The tests ran after the last write. That is fine."
reset()
</script>
<div data-hint>Tests count only when they ran after the last write.</div>
<div data-hint><code>call["input"].get("command") == TESTS</code> and <code>last_write > last_test</code></div>
</py-cell>

The third line matters most. The stubborn stand-in never runs the tests. Without a limit, hook and model would send each other the same two messages for ever, and you would pay for each round. With `max_stops=3` the session ends, untested. So a hook at the end cannot make the work happen. Whatever comes next, such as a merge, has to check for itself.

Claude Code has a brake of its own: after eight continuations in a row, with no tool call between them, it overrides the hook and ends the turn. It also tells the hook, in `stop_hook_active`, that it is already running because of a hook. <claim-tag kind="documented"></claim-tag> More brakes are in [Stopping safely](#/l/10-agents/stopping-safely).

In our lazy run, look at the order too: the commit came first and the tests after it. A rule about the commit belongs before the commit.

### The same hook in a real format

In both products a hook can be any program. The agent starts it, writes one JSON object to its standard input, and reads its exit code. In Claude Code, the settings of `protect` would look like this:

```json
{"hooks": {"PreToolUse": [{
  "matcher": "Edit|Write",
  "hooks": [{"type": "command", "onFailure": "block",
             "command": "python3",
             "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/protect.py"]}]
}]}}
```

Write the program as a function, so that you can test it here. The names in the event are those of Claude Code: `tool_input` holds the arguments, and `file_path` is absolute. We checked the format against the documentation, and did not run it inside Claude Code.

<py-cell id="d3-real" title="Exercise · a hook as a program" uses="hooks">
<script type="text/x-python" data-part="starter">
import json, posixpath

def hook_program(stdin_text, exists):
    """Returns (exit code, text on stderr). exists(path): os.path.exists in the real program."""
    try:
        event = json.loads(stdin_text)
        path = posixpath.normpath(____)
    except (ValueError, KeyError, TypeError) as error:
        return ____, f"The hook could not read its input: {type(error).__name__}"
    if "/migrations/" in path and exists(path):
        return ____, f"{path} was already applied. Write a new migration."
    return 0, ""

def event(path):
    return json.dumps({"hook_event_name": "PreToolUse", "tool_name": "Write",
                       "tool_input": {"file_path": path, "content": "-- new"}})

on_disk = {"/shop/migrations/0041.sql", "/shop/src/config.py"}.__contains__
for text in [event("/shop/migrations/0041.sql"), event("/shop/migrations/0042.sql"), event("/shop/src/config.py"), "{"]:
    print(hook_program(text, on_disk))
</script>
<script type="text/x-python" data-part="solution">
import json, posixpath

def hook_program(stdin_text, exists):
    """Returns (exit code, text on stderr). exists(path): os.path.exists in the real program."""
    try:
        event = json.loads(stdin_text)
        path = posixpath.normpath(event["tool_input"]["file_path"])
    except (ValueError, KeyError, TypeError) as error:
        return 2, f"The hook could not read its input: {type(error).__name__}"
    if "/migrations/" in path and exists(path):
        return 2, f"{path} was already applied. Write a new migration."
    return 0, ""

def event(path):
    return json.dumps({"hook_event_name": "PreToolUse", "tool_name": "Write",
                       "tool_input": {"file_path": path, "content": "-- new"}})

on_disk = {"/shop/migrations/0041.sql", "/shop/src/config.py"}.__contains__
for text in [event("/shop/migrations/0041.sql"), event("/shop/migrations/0042.sql"), event("/shop/src/config.py"), "{"]:
    print(hook_program(text, on_disk))
</script>
<script type="text/x-python" data-part="check">
_ev = lambda path: json.dumps({"tool_name": "Write", "tool_input": {"file_path": path, "content": "x"}})
_yes = lambda path: True
_c = hook_program(_ev("/s/src/a.py"), _yes)
assert _c[0] == 0, f"An ordinary file should give 0. Yours gave {_c}. The path is in event['tool_input']['file_path']."
_a = hook_program(_ev("/s/migrations/1.sql"), _yes)
assert _a[0] != 1, "Exit code 1 is an error that does not block in Claude Code. The edit would go on. The code for a block is 2."
assert _a[0] == 2, f"An applied migration should give 2. Yours gave {_a[0]!r}."
assert hook_program(_ev("/s/migrations/2.sql"), lambda path: False)[0] == 0, "A new migration should give 0."
for _bad in ["{", "{}", '{"tool_input": null}']:
    assert hook_program(_bad, _yes)[0] == 2, f"With the input {_bad!r} this guard cannot know what it lets through. It should fail closed, with 2."
</script>
<div data-hint>Which code means "block"? And what should a guard do when it cannot read the request?</div>
<div data-hint><code>event["tool_input"]["file_path"]</code>, then <code>2</code> and <code>2</code></div>
</py-cell>

Your `except` covers only the errors that you thought of. A missing Python, a wrong path to the script or a timeout never reach it. That is what `"onFailure": "block"` is for.

### Changing the request

A hook before a tool can also rewrite the arguments, for example to add a limit to a query. Three things go wrong with it.

- **The model does not know.** It asked for one thing and reads the result of another. Say so in the result, as `tidy` does.
- **The order matters.** If a check reads the request first and another hook changes it afterwards, the check approved something that never ran. Rewrite first, then check. Claude Code evaluates its permission rules against the input that the hook returned. <claim-tag kind="documented"></claim-tag>
- **Two rewrites collide.** In Claude Code hooks run in parallel, and the guide says that it does not "merge the rewrites or guarantee which rewrite the tool runs with". Keep one rewriting hook per tool.

### What a changed view can break

`hide_tokens` has two holes that our run does not show.

- **It works on results that succeeded.** An error text can hold a token too, and our loop skips the hooks after a failure. Claude Code has an event of its own for that, `PostToolUseFailure`.
- **The model may write back what it read.** It reads `token=[hidden]`, rewrites the whole file, and the real value is gone. Refuse writes that contain the marker, or keep such files out of reach.

And the original text may still be in other places. Claude Code says of its field for this that it "only changes what Claude sees", and that its telemetry captures the original output. <claim-tag kind="documented"></claim-tag>

### Which one do you need?

| You want | Use | Because |
|---|---|---|
| The model to prefer something | The system prompt, or a [skill](#/l/10-agents/skills) | It is advice, and advice may bend |
| A fixed yes or no for a tool, path or command | A [permission rule](#/l/10-agents/permissions) | The product already has the matching. Less code of yours |
| A decision that needs your own logic | A hook before the tool | It can look at the files, the branch, the time |
| A judgement by a person | [Human approval](#/l/10-agents/human-approval) | Code cannot decide it |
| Something done after every edit | A hook after the tool | The model does not have to remember it |
| Something that must be impossible | A sandbox, or fewer rights | It holds even if hook and rule are wrong |

[Memory](#/l/10-agents/memory) is no guard either. And check that a [subagent](#/l/10-agents/subagents) passes the same points: in a loop you wrote yourself, it does so only if you give it the same hooks.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The guard never blocks | Wrong matcher, wrong field name, or it crashes and fails open | Send one request that it must refuse. Read the notes on failed hooks |
| Edits fail with "text not found" | A formatter changed the file and nobody told the model | Compare the file with the text it wrote |
| Every step is slow | A slow hook with the matcher `*` | Time each hook. 300 ms on 200 requests is a minute |
| It works for one path and not for another | The raw text was compared, not the real path | Try `a/../b`, and a link |

### In production

- **Hooks are code from the repository, and they run with your rights.** Anthropic writes that command hooks run "with your full user permissions". Who can change that file can run programs on every laptop of the team. Review it like a build script. Codex asks you to trust a project's hook before it runs, and records that trust for the exact version.
- **The agent must not edit its own hooks.** Protect the settings file and the scripts with the same guard.
- **Alert on crashes.** A count of failed hooks belongs on the same page as the count of blocks. A guard whose blocks suddenly drop to zero needs a look.
- **Test hooks without a model.** They are functions with an input and an output, so a plain unit test is enough.
- **Record carefully.** The list of requests can hold personal data and secrets. It needs a limit on who may read it and for how long it is kept.

### Harder exercises

1. Write a hook before `run_command` that refuses `git commit` while `tests_missing()` has a reason. What does the lazy agent do now?
2. Change `run_with_hooks` so that a hook may return `{"input": …}`. In which order do rewriting and checking hooks run? Write the test that fails when the order is wrong.
3. Make `on_failure` a property of each hook, not of the loop. `record` goes on, `protect` blocks.
4. Let the hooks after the tool run on errors as well, and test that a token in an error text is hidden.

### Interview questions

**Your agent must never touch production data. How do you make sure?**
Take the access away first: its account cannot write there. Then a rule or hook in front of the tools, so that attempts are refused with a reason and recorded. Then a line in the prompt, so that it rarely tries. Only the first holds if the others have a bug.

**Should a hook fail open or closed?**
By its job, as in experiment 2. For a log that the law requires, closed may be right.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="before">

At which fixed point can a hook prevent an action, and what does the model get when it does?

<div slot="answer">

Before the tool. The model gets a tool result that is marked as an error and holds the reason. It can then try another way, so the reason should say which one.

</div>
</recall-q>
<recall-q id="r2">

A hook that guards a folder crashes on every request. What happens to the requests?

<div slot="answer">

That depends on a setting. If hooks fail open, the actions go ahead and the guard is gone without a visible sign in the session. If this hook fails closed, they are blocked until it is repaired. A guard should fail closed.

</div>
</recall-q>
<recall-q id="r3">

A hook before `write_file` protects a file. Name a way in which the agent can still change it, and a stronger protection.

<div slot="answer">

Through another tool, for example `cp` in a shell command. Stronger: compare the protected files before and after every tool and put them back, or best, give the agent no right to write there.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-hooks-guide,claude-code-hooks-reference,codex-hooks"></res-list>
