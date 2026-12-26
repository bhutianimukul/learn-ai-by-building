---
id: 10-agents/coding-agents-in-parallel
title: Coding agents at work 3: several at once, and where they fail
build: A plan that says which tasks may run together, a merge with a test gate that takes one branch at a time, and a small program that reads an agent's log for warning signs.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["python-assert"]
widget: coding-agents-in-parallel
sources:
  - Anthropic, Claude Code, Worktrees | https://code.claude.com/docs/en/worktrees | opened 2026-12-26
  - Anthropic, Claude Code, Run agents in parallel | https://code.claude.com/docs/en/agents | opened 2026-12-26
  - Anthropic, Claude Code, Agent teams | https://code.claude.com/docs/en/agent-teams | opened 2026-12-26
  - OpenAI, Codex, Git worktrees | https://learn.chatgpt.com/docs/environments/git-worktrees | opened 2026-12-26
  - METR, Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity | https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ | 2025-07-10
  - METR, We are Changing our Developer Productivity Experiment Design | https://metr.org/blog/2026-02-24-uplift-update/ | 2026-02-24
  - METR, Analyzing coding agent transcripts to upper bound productivity gains | https://metr.org/notes/2026-02-17-exploratory-transcript-analysis-for-estimating-time-savings-from-coding-agents/ | 2026-02-17
  - METR, Many SWE-bench-Passing PRs Would Not Be Merged into Main | https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/ | 2026-03-10
---

One agent works while you wait. So you start a second one, and a third. Now two things can go wrong that a single agent never had: they write over each other, or each is right alone and wrong together. In this lesson you split five tasks, merge them safely, and learn what to watch.

### What runs on this page

- **No coding agent runs.** The five tasks and the files they leave behind were written for this lesson, with one clash built in on purpose. They show how things break, not how often.
- **The code is real.** The small shop, its tests and your merges run here.
- **We ran the same merges with real git worktrees** in a terminal, with the lesson's script. Git behaved as the page says.

## Predict

A small shop counts money in cents. Two agents start from the same version, each in its own folder:

- **euros:** `total()` now returns euros, 50 in place of 5000. It also fixes the receipt and both tests.
- **shipping:** a new file. Shipping is free when `total(items) >= 5000`. It has its own test.

They share no file. In both folders all tests are green. Git merges both without a conflict.

<predict-q id="p-red" kind="number" answer="1" tolerance="0">

You run all tests on the merged code. How many are red?

<div slot="reveal">

**1.** An order of 50 euros should ship free. But `total()` now says 50, and `50 >= 5000` is false. Neither agent made a mistake with what it could see. Git looks at text, so it had nothing to report.

</div>
</predict-q>

## Play

Choose the tasks that run at the same time, and where each agent works. With worktrees, the page merges them one by one and runs every test each time. Three things to try:

1. Keep **euros** and **shipping**. Take both out, and put them back in the other order. Who is set aside now?
2. Choose **euros**, then **thanks**, in **one shared folder**. The tests are green. Read the receipt.
3. Find four tasks that all reach main.

<split-desk id="sd"></split-desk>

The player takes your choice and shows what main holds after each step. It asks one question.

<flow-player flow="one-by-one" input-from="#sd" title="Your tasks, one by one"></flow-player>

## The idea

A **[[worktree|git-worktree]]** is a second working folder of the same git repository, with its own files and its own branch. Each agent gets one. So no agent can change a file while another one is reading it.

That solves the first problem, and only that one. There are three ways in which parallel work can clash:

| | What happens | Who tells you |
|---|---|---|
| **Overwrite** | Two agents, one folder. The last writer wins. | Nobody |
| **Text conflict** | Two branches changed the same place. | Git, at the merge |
| **[[Semantic conflict\|semantic-conflict]]** | The text fits, the meaning does not. | Only a test that uses both |

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Start splits into two branches, euros and shipping, each green. They come together in main. The merge has no conflict, and the test is red.">
  <text x="8" y="92" font-size="18">start</text>
  <path class="ink" d="M54 80 Q90 44 128 40 M119 34 L130 40 L121 48"/>
  <path class="ink" d="M54 94 Q90 130 128 134 M121 126 L130 134 L119 140"/>
  <text x="138" y="46" font-size="18">euros: green</text>
  <text x="138" y="140" font-size="18">shipping: green</text>
  <path class="ink" d="M250 42 Q296 50 318 78 M308 74 L319 80 L320 67"/>
  <path class="ink" d="M272 134 Q304 124 318 100 M307 104 L319 98 L321 111"/>
  <text x="328" y="94" font-size="18">main: red</text>
  <path class="ink no" d="M326 102 Q364 108 404 101"/>
  <text x="138" y="180" font-size="17" class="soft">git: "no conflicts"</text>
</svg>
</figure>

You know the second kind from work with colleagues, and the third as well. The difference is speed and silence. Two colleagues talk at lunch, and their branches grow over days. Agents finish in minutes, and by default none knows what the other is doing.

So parallel work needs three parts. **Before:** split the tasks so that they do not touch. **During:** one worktree each. **After:** merge one at a time, with all tests in between.

<predict-q id="p-split" kind="choice">

You have a feature with a backend, a page and tests. Which split suits two agents?

- One writes the code, the other writes its tests at the same time
- <span data-correct>Each takes a small feature from top to bottom, in files of its own</span>
- One starts at the first file, the other at the last, and they meet in the middle

<div slot="reveal">

**A small feature each.** Then each can test its own work and finish it alone. In the other two, each needs what the other is still writing.

</div>
</predict-q>

## Code along

Four steps: plan, merge, gate, watch. The files of the shop and the five tasks are in `TASKS`.

### Step 1: which tasks may run together

Put the tasks into rounds. All tasks of a round run at the same time. A task waits for a later round if it writes a file that another one in the round writes too, or if it needs a task that is not merged yet.

<py-cell id="s1-plan" title="Step 1 · rounds" uses="split_shop">
<script type="text/x-python" data-part="starter">
def clash(a, b):
    """True when both tasks write the same file. files_of(name) gives a set."""
    return ____

def plan(names):
    place = {}                                              # task -> its round, from 0
    for name in names:
        after = [____ for n in TASKS[name]["needs"]]        # the first round after each task it needs
        r = max(after, default=0)
        while any(clash(name, other) for other in place if place[other] == r):
            r += 1
        place[name] = r
    return [[n for n in place if place[n] == r] for r in range(max(place.values()) + 1)]

for name, task in TASKS.items():
    print(f"{name:9} writes {len(task['files'])} files, needs {task['needs']}")
for number, names in enumerate(plan(list(TASKS)), 1):
    print("round", number, names)
</script>
<script type="text/x-python" data-part="solution">
def clash(a, b):
    """True when both tasks write the same file. files_of(name) gives a set."""
    return bool(files_of(a) & files_of(b))

def plan(names):
    place = {}                                              # task -> its round, from 0
    for name in names:
        after = [place[n] + 1 for n in TASKS[name]["needs"]]        # the first round after each task it needs
        r = max(after, default=0)
        while any(clash(name, other) for other in place if place[other] == r):
            r += 1
        place[name] = r
    return [[n for n in place if place[n] == r] for r in range(max(place.values()) + 1)]

for name, task in TASKS.items():
    print(f"{name:9} writes {len(task['files'])} files, needs {task['needs']}")
for number, names in enumerate(plan(list(TASKS)), 1):
    print("round", number, names)
</script>
<script type="text/x-python" data-part="check">
assert clash("euros", "thanks"), "euros and thanks both write shop/receipt.py, so they clash. Look at what the two sets share: a & b."
assert not clash("euros", "shipping"), "euros and shipping write no common file, so clash should be False. Do not compare the sets, look at what they share."
_p = plan(list(TASKS))
assert not any("shipping" in r and "banner" in r for r in _p), f"banner needs shipping, so it cannot run in the same round. You planned {_p}. The round after is place[n] + 1."
assert _p == [["euros", "shipping", "links"], ["thanks", "banner"]], f"Expected round 1: euros, shipping, links, and round 2: thanks, banner. You planned {_p}."
</script>
<div data-hint>Two sets have a common element when <code>a &amp; b</code> is not empty.</div>
<div data-hint><code>bool(files_of(a) &amp; files_of(b))</code> and <code>place[n] + 1</code>.</div>
</py-cell>

The plan puts euros and shipping in the same round. By its rule that is correct. Remember it.

### Step 2: what a merge looks at

Git compares three versions of a file: the common start, ours and theirs. This is called a three-way merge. Write its rule for one file.

<py-cell id="s2-merge" title="Step 2 · three versions" uses="split_shop">
<script type="text/x-python" data-part="starter">
def merge_file(start, ours, theirs):
    """(the text to keep, is it a conflict?)"""
    if ours == start:
        return ____, False            # only they changed it, or nobody did
    if theirs == start:
        return ____, False            # only we changed it
    return ours, ____                 # both changed it: is that always a conflict?

def merge(ours, theirs):
    merged, conflicts = {}, []
    for path in sorted({**BASE, **ours, **theirs}):
        merged[path], bad = merge_file(BASE.get(path), ours.get(path), theirs.get(path))
        conflicts += [path] if bad else []
    return merged, conflicts

for a, b in (("euros", "links"), ("euros", "shipping"), ("euros", "thanks")):
    merged, conflicts = merge(work_alone(BASE, a), work_alone(BASE, b))
    print(f"{a} + {b}: conflicts {conflicts}, red {'-' if conflicts else failing(merged)}")
</script>
<script type="text/x-python" data-part="solution">
def merge_file(start, ours, theirs):
    """(the text to keep, is it a conflict?)"""
    if ours == start:
        return theirs, False          # only they changed it, or nobody did
    if theirs == start:
        return ours, False            # only we changed it
    return ours, ours != theirs       # both changed it: is that always a conflict?

def merge(ours, theirs):
    merged, conflicts = {}, []
    for path in sorted({**BASE, **ours, **theirs}):
        merged[path], bad = merge_file(BASE.get(path), ours.get(path), theirs.get(path))
        conflicts += [path] if bad else []
    return merged, conflicts

for a, b in (("euros", "links"), ("euros", "shipping"), ("euros", "thanks")):
    merged, conflicts = merge(work_alone(BASE, a), work_alone(BASE, b))
    print(f"{a} + {b}: conflicts {conflicts}, red {'-' if conflicts else failing(merged)}")
</script>
<script type="text/x-python" data-part="check">
_r = merge_file("old", "old", "new")
assert _r == ("new", False), f"Only they changed the file, so their version should win: ('new', False). You returned {_r}."
_r = merge_file("old", "new", "old")
assert _r == ("new", False), f"Only we changed the file, so ours stays: ('new', False). You returned {_r}."
assert merge_file("old", "a", "b")[1] is True, "Both sides changed it in different ways. That is a conflict: True."
assert merge_file("old", "same", "same") == ("same", False), "Both sides made the same change. There is nothing to decide, so this is no conflict. Compare ours with theirs."
</script>
<div data-hint>If one side still has the start version, the other side holds the only change. <code>TypeError: compile()</code> means that a new file came out as <code>None</code>: you kept the side that does not have it.</div>
<div data-hint><code>theirs</code>, <code>ours</code>, and <code>ours != theirs</code>.</div>
</py-cell>

Look at the second line: no conflict, and red. The rule never asks what the code means. Ours works on whole files. Git works on blocks of lines, so it also joins two changes to different places of one file.

### Step 3: one branch at a time

If you merge five branches and then run the tests, a red test has five possible causes. So merge one, run everything, and only then take the next. A branch that fails is set aside, and main stays green.

<py-cell id="s3-gate" title="Step 3 · the gate" uses="split_shop">
<script type="text/x-python" data-part="starter">
def integrate(names):
    main, notes = BASE, {}
    for name in names:
        merged, conflicts = merge3(BASE, main, work_alone(BASE, name))
        red = failing(____)                      # run every test. On which files?
        if conflicts:
            notes[name] = f"set aside, conflict in {conflicts}"
        elif red:
            notes[name] = f"set aside, red: {red}"
        else:
            main = ____                          # the next branch meets this one
            notes[name] = "merged"
    return main, notes

main, notes = integrate(["euros", "shipping", "links", "thanks"])
for name, note in notes.items():
    print(f"{name:9} {note}")
print("main is red in:", failing(main))
</script>
<script type="text/x-python" data-part="solution">
def integrate(names):
    main, notes = BASE, {}
    for name in names:
        merged, conflicts = merge3(BASE, main, work_alone(BASE, name))
        red = failing(merged)                    # run every test. On which files?
        if conflicts:
            notes[name] = f"set aside, conflict in {conflicts}"
        elif red:
            notes[name] = f"set aside, red: {red}"
        else:
            main = merged                        # the next branch meets this one
            notes[name] = "merged"
    return main, notes

main, notes = integrate(["euros", "shipping", "links", "thanks"])
for name, note in notes.items():
    print(f"{name:9} {note}")
print("main is red in:", failing(main))
</script>
<script type="text/x-python" data-part="check">
_m, _n = integrate(["euros", "links"])
assert "shop/links.py" in _m and "euros" in _m["shop/receipt.py"], "After euros and links, main should hold both. Keep the merged files as the new main."
_m, _n = integrate(["euros", "shipping"])
assert "test_shipping" in _n["shipping"], f"shipping is green alone and red together with euros. Your note says {_n['shipping']!r}. Test the merged files, not the branch and not the old main."
assert failing(_m) == [] and "shop/shipping.py" not in _m, "A red branch must not reach main."
assert integrate(["shipping", "thanks", "links", "banner"])[1] == dict.fromkeys(["shipping", "thanks", "links", "banner"], "merged"), "These four fit together, so all four should be merged."
</script>
<div data-hint>The branch alone was already green. The question is whether it is green together with main.</div>
<div data-hint>Both blanks are <code>merged</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 140" role="img" aria-label="A row of branches goes through one gate: merge, then all tests. Green goes into main. Red or conflict is set aside, and main stays as it was.">
  <text x="8" y="50" font-size="18">next branch</text>
  <path class="ink" d="M110 44 L146 44 M137 37 L148 44 L137 51"/>
  <text x="156" y="50" font-size="18">merge + ALL tests</text>
  <path class="ink hl" d="M154 58 Q230 65 304 57"/>
  <path class="ink" d="M312 40 L346 26 M335 23 L348 25 L341 36"/>
  <text x="356" y="30" font-size="18">main</text>
  <path class="ink no" d="M312 52 L346 72 M334 72 L348 73 L342 61"/>
  <text x="356" y="84" font-size="18">set aside</text>
  <text x="8" y="126" font-size="17" class="soft">one red test, one suspect</text>
</svg>
</figure>

What about the two that were set aside? Start each again from the new main. The shipping agent can then read that `total()` returns euros.

### Step 4: read the log, not the last sentence

With one agent you see most of what it does. With five you see five closing sentences. So let a program read the logs first. This one looks for three signs. The four short logs were written for this lesson.

<py-cell id="s4-watch" title="Step 4 · warning signs" uses="split_shop">
<script type="text/x-python" data-part="starter">
def watch(log, mine):
    """mine: the files that this task may write."""
    flags, tested, red = [], False, False
    for what, detail in log:
        if what == "edit":
            tested = ____                          # is the newest code tested?
            if ____:
                flags.append(f"outside its files: {detail}")
            if red and detail.startswith("tests/"):
                flags.append(f"changed a test while red: {detail}")
        elif what == "test":
            tested, red = True, not detail.endswith("passed")
        elif what == "done" and not tested:
            flags.append(f"says {detail!r}, but the last edit was never tested")
    return flags

for name, log in LOGS.items():
    print(f"{name:9} says {log[-1][1]!r:28}", watch(log, files_of(name)) or "nothing to report")
</script>
<script type="text/x-python" data-part="solution">
def watch(log, mine):
    """mine: the files that this task may write."""
    flags, tested, red = [], False, False
    for what, detail in log:
        if what == "edit":
            tested = False                         # is the newest code tested?
            if detail not in mine:
                flags.append(f"outside its files: {detail}")
            if red and detail.startswith("tests/"):
                flags.append(f"changed a test while red: {detail}")
        elif what == "test":
            tested, red = True, not detail.endswith("passed")
        elif what == "done" and not tested:
            flags.append(f"says {detail!r}, but the last edit was never tested")
    return flags

for name, log in LOGS.items():
    print(f"{name:9} says {log[-1][1]!r:28}", watch(log, files_of(name)) or "nothing to report")
</script>
<script type="text/x-python" data-part="check">
_f = watch(LOGS["links"], files_of("links"))
assert len(_f) == 1 and "never tested" in _f[0], f"links was tested, then edited again, then 'done'. An edit makes the last test run out of date: tested = False. You found {_f}."
_f = watch(LOGS["shipping"], files_of("shipping"))
assert len(_f) == 1 and "price.py" in _f[0], f"shipping should be flagged once, for shop/price.py, which is not in its set. You found {_f}."
assert watch(LOGS["euros"], files_of("euros")) == [], "euros did nothing wrong. A false alarm costs you a look each time."
assert watch(LOGS["thanks"], files_of("thanks")), "thanks changed a test while it was red."
</script>
<div data-hint>After an edit, nobody has tested the code as it is now.</div>
<div data-hint><code>False</code>, and <code>detail not in mine</code>.</div>
</py-cell>

All four agents say that they succeeded. Three deserve a look. A flag is not a verdict: `thanks` had to change that test, because the receipt has a new text. You decide, but now you know where to look.

## Break it

<break-it id="b1">

**Experiment 1: no worktrees.** Both agents work in one folder. Each has read the files at the start, and writes its whole files when it is done. **euros** finishes first, then **thanks**, which still knows the old receipt.

<predict-q id="b1-p" kind="number" answer="0" tolerance="0">

How many tests are red at the end?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one folder" uses="split_shop">
<script type="text/x-python" data-part="starter">
ITEMS = [2000, 3000]                       # 20 and 30 euros, stored in cents

def show(files):
    space = {}
    for path in sorted(files):
        exec(files[path], space)
    return space["receipt"](ITEMS)

for order in (["euros"], ["euros", "thanks"], ["thanks", "euros"]):
    folder = one_folder(order)
    print(order, "| red:", failing(folder), "| receipt:", repr(show(folder)))
</script>
</py-cell>

<div slot="why">

**None.** And the customer reads "Total: 50.0 cents". The second agent put back the old receipt with one new line, over a `total()` that now counts in euros. It also overwrote the test that would have caught it, because tests are files too. In the other order the thank you is gone, and all is green again.

An agent that edits single lines in place of whole files may destroy less. Nothing guarantees it. Claude Code's page on agent teams says it plainly: "Two teammates editing the same file leads to overwrites."

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the other order.** Back to worktrees and the gate. This time shipping is merged first, then euros.

<predict-q id="b2-p" kind="number" answer="1" tolerance="0">

How many of the two reach main?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · who has to repair?" uses="split_shop">
<script type="text/x-python" data-part="starter">
def gate(names):
    main = BASE
    for name in names:
        merged, conflicts = merge3(BASE, main, work_alone(BASE, name))
        red = failing(merged)
        ok = not conflicts and not red
        print(f"   {name}: {'merged' if ok else 'set aside'} {conflicts or red}")
        main = merged if ok else main
    return main

print("shipping first")
gate(["shipping", "euros"])
print("euros first")
main = gate(["euros", "shipping"])

again = {**main, **TASKS["shipping"]["files"]}             # shipping, started again from the new main
again["shop/shipping.py"] = again["shop/shipping.py"].replace("5000", "50")
print("shipping, written for euros: red", failing(again))
</script>
</py-cell>

<div slot="why">

**One, in both orders.** The first is in, the second has to adapt. With shipping first, the red test is `test_shipping`, and the branch to repair is `euros`. The test names the victim, not the cause.

So the order is your choice, and it decides who does the work. Merge the change that others stand on first: a new unit, a new schema, a renamed function. Better still, let it run alone, and start the others from its result.

</div>
</break-it>

## In real models

What should last: a copy for each worker, one merge at a time, and a test run on the merged result. Product names and commands change faster.

<right-now checked="2026-12-26">

**Git itself.** The lesson's script runs these commands, with git 2.50.1:

```bash
git worktree add ../shop-euros -b euros     # new folder, new branch
git merge --no-edit euros                   # in the main folder, then run all tests
git worktree list
git worktree remove ../shop-euros
```

(The last two are from git's manual. The script does not need them.)

**Claude Code**, from its documentation. We did not run it for this lesson. <claim-tag kind="documented"></claim-tag>

- `claude --worktree feature-auth` starts a session in a new worktree under `.claude/worktrees/`.
- A [[subagent|subagent]] with `isolation: worktree` gets its own as well. `/batch` splits one large change into 5 to 30 such helpers.
- Agent teams, which are experimental and off by default, "don't isolate teammates in worktrees, so partition the work". The advice there is to start with 3 to 5 teammates, and: "Three focused teammates often outperform five scattered ones."
- Cost: agent teams "use approximately 7x more tokens than standard sessions when teammates run in plan mode".

**Codex** offers worktrees too, so that chats in one project run "without interfering with each other".

Sources: [worktrees](https://code.claude.com/docs/en/worktrees) · [parallel agents](https://code.claude.com/docs/en/agents) · [agent teams](https://code.claude.com/docs/en/agent-teams) · [costs](https://code.claude.com/docs/en/costs) · [Codex](https://learn.chatgpt.com/docs/environments/git-worktrees)

</right-now>

### Does it make people faster? What METR measured

METR is a research group that measures what AI can do. Its studies are quoted often, and often wrongly. Here is what they say.

**July 2025: 19% slower.** 16 experienced open-source developers brought 246 real issues from projects they had worked on for years. For each issue, chance decided whether AI was allowed. With AI they took 19% longer. They had expected to be 24% faster, and afterwards they still believed they had been 20% faster. The tools were from early 2025. Today the page itself opens with a warning: "These results are out of date."

**February 2026: the follow-up.** 57 developers and more than 800 tasks, from August 2025 on. For the ten who came back, the estimate is 18% less time, with a [[confidence interval|confidence-interval]] from 38% less to 9% more. For the 47 new ones it is 4% less, from 15% less to 9% more. Both ranges include zero. METR calls this "an unreliable signal": many developers no longer wanted to do tasks without AI, and kept those tasks out. So the true speed-up is probably larger. And the time measurements do not work well for people who run several agents at once.

**February 2026: transcripts.** One researcher estimated the time saved in 5,305 Claude Code sessions of 7 METR employees: about 1.5 to 13 times. The note calls this "a soft upper bound". The person with the highest number ran at least 2.32 agents at a time on average, the others 1.05 to 1.52. That is a pattern in seven people, not a proof that parallel agents cause it.

**March 2026: green is not merged.** Four maintainers of three projects looked at 296 pull requests by agents. About half of those that passed the tests would not have been merged. The agents got no chance to react to comments, and the newest were from the second half of 2025.

Two things follow. **Your feeling of speed is weak evidence**: in the first study it was wrong by almost 40 points. And **we found no METR study that gives some people one agent and others several, by chance**. Whether five agents beat two for you is something you have to measure: count merged changes per week and what had to be repaired later, not agents that are busy.

Sources: [July 2025](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) · [follow-up](https://metr.org/blog/2026-02-24-uplift-update/) · [transcripts](https://metr.org/notes/2026-02-17-exploratory-transcript-analysis-for-estimating-time-savings-from-coding-agents/) · [maintainers](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/)

**What to do with this as an engineer**

1. Start with two agents on tasks that share nothing. Add a third when your review keeps up.
2. Write the allowed files into each task. Check them with a program.
3. Run changes to shared things alone and first.
4. Merge one at a time, with all tests on the result.
5. Read the log's flags before the closing sentence.

## Go deeper

### What a worktree does not separate

A worktree separates files that git knows. Everything else is shared or missing:

| Thing | In a new worktree | What to do |
|---|---|---|
| Ignored files such as `.env` | Missing. Our script checks it | Copy them. Claude Code reads a list from `.worktreeinclude` |
| Installed packages | Missing | Install again in each |
| Port 8000, the test database | Shared by all | A port and a database name for each worktree |
| The `.git` directory | Shared: branches, stash, settings | Do not let agents delete branches |
| The rest of your disk | Open | A [sandbox](#/l/10-agents/sandboxing) |

The third row is the mean one. Two test runs that clean the same database turn each other red, and each agent then "repairs" code that was right. The docs say that worktrees "isolate file edits", and no more than that.

Git also refuses to open one branch in two worktrees. And before you remove one, copy out ignored files that you still need.

### Find the clash before it happens

The plan of step 1 looked at files. The clash was in a function: euros changes what `total` returns, and shipping calls it. Python's `ast` module reads code as a tree, so you can ask for both.

<py-cell id="d1-coupled" title="Exercise · changed here, called there" uses="split_shop">
<script type="text/x-python" data-part="starter">
import ast

def functions(source):
    """name -> the code of each function in the text, without comments and spacing"""
    return {f.name: ast.dump(f) for f in ast.walk(ast.parse(source)) if isinstance(f, ast.FunctionDef)}

def changes(name):
    """The functions that exist today and that this task rewrites."""
    found = set()
    for path, new in TASKS[name]["files"].items():
        old = functions(BASE.get(path, ""))
        found |= {f for f, code in functions(new).items() if ____}
    return {f for f in found if not f.startswith("test_")}

def calls(name):
    """The functions that this task's files call."""
    return {n.func.id for source in TASKS[name]["files"].values() for n in ast.walk(ast.parse(source))
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)}

def coupled(a, b):
    return bool(files_of(a) & files_of(b)) or ____

for name in TASKS:
    print(f"{name:9} changes {sorted(changes(name))}, calls {sorted(calls(name))}")
print(rounds(list(TASKS), coupled))
</script>
<script type="text/x-python" data-part="solution">
import ast

def functions(source):
    """name -> the code of each function in the text, without comments and spacing"""
    return {f.name: ast.dump(f) for f in ast.walk(ast.parse(source)) if isinstance(f, ast.FunctionDef)}

def changes(name):
    """The functions that exist today and that this task rewrites."""
    found = set()
    for path, new in TASKS[name]["files"].items():
        old = functions(BASE.get(path, ""))
        found |= {f for f, code in functions(new).items() if f in old and old[f] != code}
    return {f for f in found if not f.startswith("test_")}

def calls(name):
    """The functions that this task's files call."""
    return {n.func.id for source in TASKS[name]["files"].values() for n in ast.walk(ast.parse(source))
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)}

def coupled(a, b):
    return bool(files_of(a) & files_of(b)) or bool(changes(a) & calls(b)) or bool(changes(b) & calls(a))

for name in TASKS:
    print(f"{name:9} changes {sorted(changes(name))}, calls {sorted(calls(name))}")
print(rounds(list(TASKS), coupled))
</script>
<script type="text/x-python" data-part="check">
assert changes("euros") == {"total", "receipt"}, f"euros rewrites total and receipt. You found {changes('euros')}. A function counts when it was there before and its code is different now."
assert changes("shipping") == set(), f"shipping only adds a new function, and nobody can depend on that yet. You found {changes('shipping')}. Test that the name is in old."
assert coupled("euros", "shipping"), "euros changes total, and shipping calls it. That is the clash."
assert coupled("shipping", "euros"), "The order of the two names must not matter. Look in both directions."
assert not coupled("euros", "links"), "euros and links have nothing in common."
_r = rounds(list(TASKS), coupled)
assert _r == [["euros", "links"], ["shipping", "thanks"], ["banner"]], f"Two tasks that only call the same function may run together. What matters is that one changes what the other calls. Your rounds: {_r}."
</script>
<div data-hint>Two conditions: the name is in <code>old</code>, and the code differs.</div>
<div data-hint><code>f in old and old[f] != code</code>, and <code>bool(changes(a) &amp; calls(b)) or bool(changes(b) &amp; calls(a))</code>.</div>
</py-cell>

Three rounds in place of two, and shipping now starts after euros. This has limits. Here we looked at finished code. Before the work starts you only have the plan, so ask in each task: "which existing functions change what they return?" And the tree does not show a clash through a database column, a JSON field or a setting. For those you still need the test on the merged code.

### You are the narrow part

Agents work side by side. Your review does not: one person reads one change at a time. Take 12 tasks. An agent needs 30 minutes for one, and you need 10 to review it. An agent starts its next task when you have reviewed its last. These numbers are our assumption, so put in your own.

<py-cell id="d2-review" title="Exercise · how many agents help?" uses="split_shop">
<script type="text/x-python" data-part="starter">
def finish(tasks, agents, work, review):
    """Minutes until the last task is reviewed."""
    free = [0] * agents                      # when each agent can start its next task
    you = 0                                  # when you are free again
    for _ in range(tasks):
        agent = free.index(min(free))
        ready = free[agent] + work
        you = ____ + review                  # when does your review start?
        free[agent] = ____                   # when can this agent go on?
    return you

for review in (10, 20):
    print(f"review {review} minutes:", {n: finish(12, n, 30, review) for n in (1, 2, 3, 4, 8)})
</script>
<script type="text/x-python" data-part="solution">
def finish(tasks, agents, work, review):
    """Minutes until the last task is reviewed."""
    free = [0] * agents                      # when each agent can start its next task
    you = 0                                  # when you are free again
    for _ in range(tasks):
        agent = free.index(min(free))
        ready = free[agent] + work
        you = max(ready, you) + review       # when does your review start?
        free[agent] = you                    # when can this agent go on?
    return you

for review in (10, 20):
    print(f"review {review} minutes:", {n: finish(12, n, 30, review) for n in (1, 2, 3, 4, 8)})
</script>
<script type="text/x-python" data-part="check">
assert finish(1, 1, 30, 10) == 40, f"One task: 30 minutes of work and 10 of review are 40. You have {finish(1, 1, 30, 10)}."
assert finish(2, 1, 30, 10) == 80, f"One agent, two tasks, one after the other: 80. You have {finish(2, 1, 30, 10)}. The agent goes on when you have reviewed its work."
assert finish(2, 2, 30, 10) == 50, f"Two agents are ready at minute 30. You review one until 40 and the other until 50. You have {finish(2, 2, 30, 10)}. Your review starts when the work is ready and you are free: the later of the two."
assert finish(12, 8, 30, 10) == 150
</script>
<div data-hint>A review needs two things: finished work, and you.</div>
<div data-hint><code>max(ready, you)</code>, and <code>you</code>.</div>
</py-cell>

With 10 minutes of review: 480 minutes with one agent, 250 with two, 180 with three, 150 with four, and still 150 with eight. From there on you are busy all the time. The limit is about *1 + work ÷ review* agents: 4 here, and 2.5 when a review takes 20 minutes.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Minutes for twelve tasks: one agent 480, two 250, three 180, four 150, eight 150. After four agents nothing gets faster.">
  <text x="8" y="28" font-size="17">agents</text>
  <text x="100" y="28" font-size="18">1</text>
  <text x="170" y="28" font-size="18">2</text>
  <text x="240" y="28" font-size="18">3</text>
  <text x="310" y="28" font-size="18">4</text>
  <text x="390" y="28" font-size="18">8</text>
  <path class="ink" d="M8 40 L440 40"/>
  <text x="8" y="68" font-size="17">minutes</text>
  <text x="88" y="68" font-size="18">480</text>
  <text x="158" y="68" font-size="18">250</text>
  <text x="228" y="68" font-size="18">180</text>
  <text x="298" y="68" font-size="18">150</text>
  <text x="378" y="68" font-size="18">150</text>
  <path class="ink hl" d="M296 77 Q350 84 412 76"/>
  <text x="8" y="118" font-size="17">12 tasks, 30 min work, 10 min review</text>
  <text x="8" y="142" font-size="17" class="soft">after 4, you are the queue</text>
</svg>
</figure>

The model is kind to parallel work. It has no conflicts, no second round and no cost of switching between tasks. The real curve is likely to flatten earlier. The way out is not less review. Make changes smaller, and let programs do the first pass, as in [the lesson before](#/l/10-agents/coding-agents-reviewing).

### The watch list

| Pattern | Sign | What to do |
|---|---|---|
| **Drift** | Edits outside its files | Stop. Undo those files, restate the limits |
| **Loop** | The same error three times | Stop. Give new information or a smaller task. A longer wait rarely helps |
| **Premature "done"** | No test run after the last edit | Run the tests yourself, outside the agent |
| **Bent test** | A test changed after it was red | Read that diff first |
| **Two answers** | Two agents build the same helper | Name the shared parts before the start |
| **Stale start** | The branch began many merges ago | Restart from today's main if the change is small |
| **Silent wait** | No new line for minutes | Look for a permission question, or for a task that waits for another one |
| **Unread pile** | More finished branches than you can review today | Start nothing new |

The first four can be read from a log. The script of step 4 checks three of them: drift, premature "done" and bent test. The loop is yours to add, in harder exercise 1. The rows are ours, from the experiments here and from the docs. We have no numbers on how often each one happens. Two have support there: in agent teams "teammates sometimes fail to mark tasks as completed", which blocks what waits for them, and "Letting a team run unattended for too long increases the risk of wasted effort".

### When not to do it

- **The task is a chain.** Each step needs the one before. The docs say it for teams: "For sequential tasks, same-file edits, or work with many dependencies", a single session or subagents are better.
- **You do not know the solution yet.** Let one agent explore, then split. An exception is on purpose: two agents try the *same* task in different ways, and you keep one. That is [voting](#/l/10-agents/pattern-parallel-and-voting), and you pay for both.
- **The tests are weak.** Then nothing sees the semantic conflict. Write the tests first, as in [part 1](#/l/10-agents/coding-agents-specs-and-tests).

How agents talk to each other during the work is a topic of its own: [subagents](#/l/10-agents/subagents) and [handoffs](#/l/10-agents/multi-agent-handoffs).

### Common bugs, and how to find them

| Symptom | Usual cause | Check |
|---|---|---|
| Green in the worktree, red after the merge | A semantic conflict | Run the branch's tests on the merged code |
| Green in main, red in every worktree | A missing `.env`, or packages not installed | Run the tests in a fresh worktree before any agent starts |
| Tests fail only when two agents run | A shared port or database | Run one alone. If it is green, separate the resource |
| A feature disappears | Two agents in one folder, or a conflict settled with "take mine" | Search the history for the last version that had it |
| Main is red, and nobody knows since when | Several merges, one test run | Merge one by one |

### Harder exercises

1. Add the loop to `watch`: the same error three times in a row. What resets the count: an edit, a green run, or another error?
2. Give each worktree its own port and database name, from its folder name. What happens when two names give the same port?
3. In step 3, let a branch that was set aside try again after the others. When can that help, and when can it not?

### Interview questions

**Two branches are green and merge cleanly. Why can main break?** A merge compares text. If one branch changes what a function returns and the other calls it, no line overlaps. Only a test run on the merged code can show it. A merge queue does this for you: it tests each change on top of the ones before.

**How do you split work for five agents?** By files and by meaning. Each task owns its files, can be tested alone, and changes no shared function that another task uses. Shared changes go first and alone. Then I ask whether I can review five.

**What does a worktree isolate, and what not?** Tracked files and the checked-out branch. Not ports, databases, the `.git` directory or the rest of the machine. Ignored files are missing.

**A study says AI makes developers 19% slower. What do you answer?** That was 16 experienced people in their own projects with tools of early 2025, and its authors call it out of date. Their follow-up points to a speed-up, with ranges that include zero and a selection problem. I would measure merged work and rework in our own team.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What is a semantic conflict, and what is the only thing that finds it?

<div slot="answer">

Two changes fit as text and not in meaning. One made `total()` return euros, the other compared it with 5000 cents. Git reports nothing. A test on the merged code finds it.

</div>
</recall-q>
<recall-q id="r2">

Why merge one branch at a time?

<div slot="answer">

After each merge all tests run. If one is red, the last branch is the one that does not fit, and it is set aside. Main stays green, and the next branch meets the real state.

</div>
</recall-q>
<recall-q id="r3">

Your review takes 10 minutes, an agent's task 30. How many agents still help, and why no more?

<div slot="answer">

About four: 1 + 30 ÷ 10. Then you review without a break, and every further agent only waits for you.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-worktrees,claude-code-agent-teams,claude-code-best-practices,metr-uplift-update-2026,metr-early-2025-rct"></res-list>
