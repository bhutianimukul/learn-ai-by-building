---
id: 12-production/working-on-an-ai-team
title: Working on an AI team
build: A planner for a small AI team. It finds the work that nobody owns, says which stage a project is really in, picks the next fix, and runs twelve simulated weeks with and without a weekly reading day.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: []
widget: working-on-an-ai-team
sources:
  - Chip Huyen, Common pitfalls when building generative AI applications | https://huyenchip.com/2025/01/16/ai-engineering-pitfalls.html | 2025-01-16
  - The Full Stack, Deep Learning Course 2022, Lecture 8, ML Teams and Project Management | https://fullstackdeeplearning.com/course/2022/lecture-8-teams-and-pm/ | 2022-09-26
  - Yan, Bischof, Frye, Husain, Liu, Shankar, What We've Learned From A Year of Building with LLMs | https://applied-llms.org/ | 2024-06-08
  - Hamel Husain, A Field Guide to Rapidly Improving AI Products | https://hamel.dev/blog/posts/field-guide/ | 2025-03-24
  - Ryseff, De Bruhl, Newberry, The Root Causes of Failure for Artificial Intelligence Projects and How They Can Succeed (RAND) | https://www.rand.org/pubs/research_reports/RRA2680-1.html | 2024-08-13
---

You can build the assistant, measure it and keep it running. Now five people do it together, and somebody asks: "When will it be good enough?" In ordinary software you would count the features that are left. Here nobody can give you that list, because nobody knows yet how the thing fails. This lesson is about working well in that situation: who does what, in which order, and what happens every week.

### What runs on this page

A **simulation**. The shop, the failures, their sizes and the days are invented by us. No model runs, and no real team was observed. It shows what a habit does *if* the world works as we wrote it down. It cannot prove that the habit works in yours. What real teams report has a link next to it.

## Predict

LinkedIn built an assistant with a language model. By one published account, the team reached 80% of the experience they wanted after 1 month.

<predict-q id="p-last" kind="number" answer="4" tolerance="1">

How many **more** months did it take to get past 95%?

<div slot="reveal">

**4 more months.** Chip Huyen reports it and adds: "The initial success made them grossly underestimate how challenging it is to improve the product". A straight line from the first month would have said six days. One team is one case, but keep the shape in mind: the demo comes fast, and the rest is slow and hard to plan.

</div>
</predict-q>

## Play

An invented shop rents out bikes. Its assistant gives a good reply 63% of the time. The rest fails in seven different ways, and each way needs a different fix. The team has twelve weeks.

1. Look at the line. Does it rise evenly?
2. Switch **Reading replies** to "only once, at the start". Who is ahead in week 7? And in week 12?
3. Switch back, and choose "most complaints". The end is the same. What is different? Read the last sentence.
4. Now remove one person at a time. Whose absence costs most?

<team-weeks id="plan"></team-weeks>

Choose a week with the slider. The player goes through that week, day by day.

<flow-player flow="one-week" input-from="#plan" title="One week of the team"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A weekly circle: read replies, count, pick one fix, build it, measure on new replies, tell everybody, and read again.">
  <text x="14" y="32" font-size="20">Mon  read, count, pick</text>
  <text x="14" y="82" font-size="20">Tue-Thu  fix ONE thing</text>
  <text x="14" y="132" font-size="20">Fri  measure, tell</text>
  <path class="ink" d="M30 42 L30 60 M30 92 L30 110"/>
  <path class="ink hl" d="M178 128 C286 118 288 52 226 32 M238 24 L224 31 L236 42"/>
  <text x="14" y="180" font-size="17" class="soft">the plan is this loop,</text>
  <text x="14" y="204" font-size="17" class="soft">not a list of features</text>
</svg>
</figure>

**An AI project is a search, so its plan is a rhythm.** You know the goal and not the way. Each week you look at what fails, change one thing, and look again.

Four parts make it work.

**1. Every job has an owner.** Titles differ from company to company. The work does not. Somebody must say which problem to solve, somebody must say what a good reply *is*, somebody must keep the facts right. Then there are the prompts, search and tools, the evals, running it, and the decision to go on or stop. The person who knows what a good reply is, is the [[domain expert|domain-expert]]. In our shop that is the mechanic, not the engineer.

**2. Stages end with evidence.** A project moves on when something exists, not when a date comes:

| Stage | It is over when you have |
|---|---|
| Frame | One user and one task, a number that should move, a rule to stop |
| Baseline | Real examples, a written idea of "good", the score of how it is done today |
| Prototype | A score on the same examples |
| Pilot | A few real users, traces, a person who reads replies |
| Production | A tested way back, somebody on call, a weekly reading hour |

**3. One list, ordered by gain.** Unsafe failures go first. After those, count what each day of work buys.

<predict-q id="p-gain" kind="choice">

"Old prices" hits 110 replies in 1,000. The fix takes 6 days and removes 80% of them. "Reply cut off" hits 60. The fix takes 2 days and removes 90%. Which one first?

- Old prices: it is almost twice as common
- <span data-correct>Reply cut off</span>
- It makes no difference

<div slot="reveal">

**Reply cut off.** It saves 60 × 0.9 ÷ 2 = 27 replies in 1,000 for each day of work. Old prices saves 110 × 0.8 ÷ 6 = 14.7. Both get done. The order decides how early customers feel it.

</div>
</predict-q>

**4. The list is made new every week.** Fixes create failures, and the world changes. A list from January describes January.

<figure class="hand-note">
<svg viewBox="0 0 500 160" role="img" aria-label="Crossed out: assistant answers all questions by June. Instead: in June we know whether 90 percent is possible, and what it takes.">
  <text x="12" y="34" font-size="20">"it answers everything by June"</text>
  <path class="ink no" d="M8 30 L300 22"/>
  <path class="ink" d="M40 48 L40 74 M33 65 L40 76 L47 65"/>
  <text x="12" y="104" font-size="20">"by June we know if 90% is possible"</text>
  <path class="ink hl" d="M10 112 Q180 120 346 111"/>
  <text x="12" y="144" font-size="16" class="soft">promise the answer to a question, not the answer you hope for</text>
</svg>
</figure>

It resembles bug triage, with a queue and a severity. The comparison stops at "closed". A fixed bug stays fixed, and a test guards it. Here a fix takes away 60% to 90% of a failure, and the same change can make another one worse.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: the work nobody owns

`JOBS` lists seven jobs. `plan` says who does each. Find the jobs with no owner, and those with more than one: when two people own something, each can think that the other one does it.

<py-cell id="s1-gaps" title="Step 1 · who owns what?" uses="team_weeks">
<script type="text/x-python" data-part="starter">
def gaps(plan):
    found = []
    for job in JOBS:
        owners = plan.get(job, [])
        if ____:
            found.append(f"nobody: {job}")
        if ____:
            found.append(f"shared by {' and '.join(owners)}: {job}")
    return found

plan = {
    "say which problem, for whom": ["product manager"],
    "build prompts, search and tools": ["AI engineer"],
    "build and run the evals": ["AI engineer", "data scientist"],
    "keep it running": ["platform engineer"],
    "decide: go on, change or stop": ["product manager"],
}
print(*gaps(plan), sep="\n")
</script>
<script type="text/x-python" data-part="solution">
def gaps(plan):
    found = []
    for job in JOBS:
        owners = plan.get(job, [])
        if not owners:
            found.append(f"nobody: {job}")
        if len(owners) > 1:
            found.append(f"shared by {' and '.join(owners)}: {job}")
    return found

plan = {
    "say which problem, for whom": ["product manager"],
    "build prompts, search and tools": ["AI engineer"],
    "build and run the evals": ["AI engineer", "data scientist"],
    "keep it running": ["platform engineer"],
    "decide: go on, change or stop": ["product manager"],
}
print(*gaps(plan), sep="\n")
</script>
<script type="text/x-python" data-part="check">
_full = {job: ["one person"] for job in JOBS}
assert gaps(_full) == [], f"One owner for every job is fine, also when it is the same person. Yours reports {gaps(_full)}."
_got = gaps({**_full, JOBS[1]: []})
assert _got == [f"nobody: {JOBS[1]}"], f"An empty list means that nobody owns it, and that is one gap. Yours reports {_got}."
_got = gaps({**_full, JOBS[4]: ["a", "b"]})
assert _got == [f"shared by a and b: {JOBS[4]}"], f"Two owners are a gap too. Yours reports {_got}."
assert len(gaps(plan)) == 3, f"This plan has three gaps. You found {len(gaps(plan))}."
</script>
<div data-hint>An empty list is false in Python: <code>if not owners:</code></div>
<div data-hint><code>len(owners) > 1</code></div>
</py-cell>

Three gaps in a plan that looks complete. Two of them are the same person missing, the domain expert: nobody says what a good reply is, and nobody keeps the facts right. Four engineers can build for months without noticing, because nothing crashes.

### Step 2: which stage are you in?

"We are in the pilot" is an opinion. The stage is the first one whose evidence is not complete.

<py-cell id="s2-stage" title="Step 2 · the real stage" uses="team_weeks">
<script type="text/x-python" data-part="starter">
def stage(evidence):
    """The first stage with something missing, and what is missing."""
    for name, needed in GATES:
        missing = ____
        if missing:
            return name, missing
    return "running", []

ours = {"one user and one task", "a number that should move", "a rule to stop",
        "the score on the same examples", "a few real users", "traces are kept"}
print("The team says: pilot.")
print("The evidence says:", *stage(ours))
</script>
<script type="text/x-python" data-part="solution">
def stage(evidence):
    """The first stage with something missing, and what is missing."""
    for name, needed in GATES:
        missing = [item for item in needed if item not in evidence]
        if missing:
            return name, missing
    return "running", []

ours = {"one user and one task", "a number that should move", "a rule to stop",
        "the score on the same examples", "a few real users", "traces are kept"}
print("The team says: pilot.")
print("The evidence says:", *stage(ours))
</script>
<script type="text/x-python" data-part="check">
assert stage(set())[0] == "frame", f"With no evidence at all, the project is still in 'frame'. Yours says {stage(set())[0]!r}."
_got = stage(set(GATES[0][1]) | {"real examples"})
assert _got == ("baseline", ["what good means, from an expert", "the score of today's way"]), f"Keep what is NOT there yet, in the order of the list. Yours gives {_got}."
_all = {x for _, needed in GATES for x in needed}
assert stage(_all) == ("running", []), f"With all evidence, nothing is missing. Yours gives {stage(_all)}."
assert stage(ours)[0] == "baseline", f"Later evidence does not repair an earlier gap. Yours says {stage(ours)[0]!r}."
</script>
<div data-hint>A list comprehension: every item of <code>needed</code> that is not in <code>evidence</code>.</div>
<div data-hint><code>[item for item in needed if item not in evidence]</code></div>
</py-cell>

This team has real users, and it has no baseline. If somebody asks "is it better than before?", it has no answer. The [launch review](#/l/12-production/ai-system-design) will ask.

### Step 3: what next?

`known` maps each failure to its size: replies in 1,000. `ABOUT[name]` holds `days`, `removes` (the share the fix takes away) and `unsafe`. Return the name to work on.

<py-cell id="s3-next" title="Step 3 · pick the next fix" uses="team_weeks">
<script type="text/x-python" data-part="starter">
def next_fix(known):
    def value(name):
        p = ABOUT[name]
        gain = ____                       # replies in 1,000 saved per day of work
        return p["unsafe"], gain          # True sorts above False: unsafe goes first
    return max(known, key=value)

known = start()["known"]
while known:
    name = next_fix(known)
    p = ABOUT[name]
    print(f"{name:17} {known[name]:4} in 1,000   {p['days']} days   removes {p['removes']:.0%}")
    del known[name]
</script>
<script type="text/x-python" data-part="solution">
def next_fix(known):
    def value(name):
        p = ABOUT[name]
        gain = known[name] * p["removes"] / p["days"]      # replies in 1,000 saved per day of work
        return p["unsafe"], gain          # True sorts above False: unsafe goes first
    return max(known, key=value)

known = start()["known"]
while known:
    name = next_fix(known)
    p = ABOUT[name]
    print(f"{name:17} {known[name]:4} in 1,000   {p['days']} days   removes {p['removes']:.0%}")
    del known[name]
</script>
<script type="text/x-python" data-part="check">
_got = next_fix({"old prices": 110, "reply cut off": 60})
assert _got == "reply cut off", f"60 x 0.9 / 2 = 27 a day beats 110 x 0.8 / 6 = 14.7. You chose {_got!r}. Did you divide by the days?"
_got = next_fix({"wrong page found": 90, "half answered": 58})
assert _got == "wrong page found", f"90 x 0.7 / 8 = 7.9 beats 58 x 0.6 / 5 = 7.0. You chose {_got!r}. Multiply by the share that the fix removes."
_got = next_fix({"old prices": 5, "reply cut off": 60})
assert _got == "reply cut off", f"Use the size in known, not the one in ABOUT: it changes every week. You chose {_got!r}."
_got = next_fix({"old prices": 10, "stiff tone": 10})
assert _got == "stiff tone", f"10 x 0.9 / 3 = 3.0 beats 10 x 0.8 / 6 = 1.3, because known says 10 and not 110. You chose {_got!r}."
</script>
<div data-hint>Three numbers: the size now, the share removed, the days.</div>
<div data-hint><code>known[name] * p["removes"] / p["days"]</code></div>
</py-cell>

"Bad brake advice" comes first with only 20 in 1,000. A wrong price costs money, and a wrong word about brakes can hurt somebody. [Counting failures](#/l/11-evals/error-analysis-name-and-count) builds the groups and their sizes. This step adds the price of the work.

### Step 4: run the weeks

`work(state, days)` spends days on the next fixes, and picks from `state["known"]`, the team's list. The truth is in `state["truth"]`. Reading takes one day of the five. What does the team get for it?

<py-cell id="s4-week" title="Step 4 · twelve weeks, two habits" uses="team_weeks">
<script type="text/x-python" data-part="starter">
def one_week(state, reading):
    new_week(state)                          # the calendar moves, and so does the world
    if reading:
        state["known"] = ____                # a copy of what is true this Monday
    work(state, ____)                        # the days that are left for fixing
    return good(state["truth"])              # good replies in 1,000

for reading in (True, False):
    state = start()
    line = [one_week(state, reading) for week in range(12)]
    print("every week" if reading else "only once ", *line)
</script>
<script type="text/x-python" data-part="solution">
def one_week(state, reading):
    new_week(state)                          # the calendar moves, and so does the world
    if reading:
        state["known"] = dict(state["truth"])        # a copy of what is true this Monday
    work(state, 4 if reading else 5)         # the days that are left for fixing
    return good(state["truth"])              # good replies in 1,000

for reading in (True, False):
    state = start()
    line = [one_week(state, reading) for week in range(12)]
    print("every week" if reading else "only once ", *line)
</script>
<script type="text/x-python" data-part="check">
def _run(reading):
    s = start()
    return [one_week(s, reading) for _ in range(12)], s
_line, _s = _run(True)
assert _s["known"] is not _s["truth"], "known and truth are the same dictionary now, so the team sees every new failure at once, without reading. Make a copy: dict(state[\"truth\"])."
_want = [r["good"] for r in simulate(reading=True)[1:]]
assert _line == _want, f"With reading, one of five days is gone, so 4 are left. Expected {_want}, yours is {_line}."
_line, _ = _run(False)
_want = [r["good"] for r in simulate(reading=False)[1:]]
assert _line == _want, f"Without reading, all 5 days go into fixes. Expected {_want}, yours is {_line}."
</script>
<div data-hint><code>dict(x)</code> copies a dictionary.</div>
<div data-hint>Days: <code>4 if reading else 5</code>.</div>
</py-cell>

Read the two lines slowly. The team that read only once, at the start, is **ahead** in week 7: 805 against 774. It has a fifth day. In week 12 it stands at 814, and the other one at 903.

## Break it

<break-it id="b1">

**Experiment 1: stop reading.** The deadline is near, and the reading day looks like a luxury. The team that read once finished everything on its list in week 8. Its board is empty.

<predict-q id="p-empty" kind="number" answer="105" tolerance="30">

In week 12, how many replies in 1,000 fail in a way that is not on that team's list?

<div slot="reveal">

**105**, more than half of the 186 that still fail.

</div>
</predict-q>

<py-cell id="b1-once" title="An empty board" uses="team_weeks">
<script type="text/x-python" data-part="starter">
for label, reading in (("every week", True), ("only once", False)):
    print(label)
    for row in simulate(reading=reading):
        if row["week"] in (0, 3, 5, 7, 8, 12):
            print(f"   week {row['week']:2}  {row['good'] / 10:.1f}% good   not on the list: {row['unseen']:3}   finished: {', '.join(row['finished']) or '-'}")
</script>
</py-cell>

<div slot="why">

Two failures were impossible to know at the start. The fix for "reply cut off" asked for short replies, and now 45 in 1,000 are too short to help. In week 5 the shop began to rent out e-bikes, and nobody had told the assistant: 60 more.

Every ticket is closed, and the board says "done". A list of tasks can only show the work somebody has written down.

Be fair to the other side. If nothing new had appeared, the reading day would have been a cost with little return. We *wrote* two surprises into this world, so the result follows from that. The question for your team is how often such things happen to you, and only reading answers it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: listen to the loudest.** Customers wrote in 21 times about the stiff tone, 14 times about slow replies, and 0 times about the brakes. So the team orders its list by complaints. It still reads every week.

<predict-q id="p-loud" kind="number" answer="11" tolerance="1">

With the first rule, the bad brake advice was fixed in week 2. In which week is it fixed now?

<div slot="reveal">

**Week 11.** It is the last item on the list.

</div>
</predict-q>

<py-cell id="b2-loud" title="Two orders, one list" uses="team_weeks">
<script type="text/x-python" data-part="starter">
for label, rule in (("gain per day", by_gain), ("complaints", by_noise)):
    rows = simulate(rule=rule)
    brakes = next(r["week"] for r in rows if "bad brake advice" in r["finished"])
    average = sum(r["good"] for r in rows[1:]) / 12
    print(f"{label:13} week 12: {rows[-1]['good'] / 10:.1f}%   average over the weeks: {average / 10:.1f}%   brakes fixed in week {brakes}")
</script>
</py-cell>

<div slot="why">

People complain about what they can see. A stiff tone is visible. A wrong instruction about brakes looks like good advice, so nobody writes in.

Look at the other numbers too: both orders end at 90.3%, and the averages are 77.8% and 76.8%. In our world the order hardly changes the *average*. It changes who is at risk for nine weeks more. So use complaints as a hint where to read, and never as the count.

</div>
</break-it>

## In real models

**Reading as a daily job.** Huyen writes about "the teams with the best products I've seen": "Every day, they have human experts evaluate a subset of their application's outputs, which can be anywhere from 30 - 1000 examples." That is her observation, not a controlled study. [Reading the outputs](#/l/11-evals/error-analysis-read-the-outputs) has a published rhythm for how many to read and when.

**The order in which roles are needed.** Six practitioners give this in their 2024 guide:

1. First build a product. That "might include an AI engineer, but it doesn't have to".
2. Then the foundations: records and data. You might need platform or data engineers.
3. Then improve the system: metrics, evals, experiments. Machine learning engineers "are really good at this (though AI engineers can pick them up too)".

And one person from start to end: "you need a domain expert at all times." They warn of a trap they saw in more than a dozen companies: the belief that "AI Engineering is all you need".

**Why projects fail.** RAND, a research institute, interviewed 65 experienced data scientists and engineers. The causes it reports, each with the part of this lesson that answers it:

| Cause in the report | What catches it early |
|---|---|
| Leaders do not define the problem or the measure of success, or change priorities too fast | Frame: one task, one number, a rule to stop |
| Too little good data | Baseline: real examples before a prototype |
| Engineers prefer the newest technique to the one that fits | The gain per day, on one list |
| Too little investment in infrastructure | An owner for "keep it running" |
| The technology cannot do it yet | A score on examples, before the promise |

Two limits. Interviews show what practitioners *believe* went wrong. And the report was published in August 2024 and is about machine learning projects. Projects that only send prompts to a ready-made model were outside its scope. For the "80% fail" that people quote from it, see [is this worth building](#/l/8-building/is-this-worth-building).

**Plans in questions.** In Husain's field guide, Eugene Yan, an applied scientist, describes how to talk to leaders: "At the end of three months, if it works out, then we move it to production. At any step of the way, if it doesn't work out, we pivot." The promise has a date. What it promises is a decision.

## Go deeper

### The roles, by their work

The Full Stack course described five common roles in September 2022. That was before most teams used ready-made language models, so we add what changes when nobody trains one. The last column is our reading, not theirs.

| Role | Their description, shortened | With a ready-made model |
|---|---|---|
| ML product manager | Works with the team, the business, users and data owners. Plans and orders the work | The same, plus the rule to stop |
| ML engineer | "trains and deploys prediction models" | More evals, search and fine-tuning, less training |
| Platform engineer | Builds the infrastructure that makes models easy to deploy | Gateway, traces, limits, release gates |
| ML researcher | Trains forward-looking models, not critical for production | Often not on a product team |
| Data scientist | "a blanket term used to describe all of the roles above" | Often the eval design and the statistics |

Two are missing there: the [[AI engineer|ai-engineer]], who builds products on models that others trained, and the domain expert. Do not argue about titles. Take the seven jobs of Step 1 and write one name beside each. On a team of two, one person has five of them, and that is fine.

### How far can we get?

"When will it reach 95%?" often has a better answer than a date. Add up everything the known fixes can win. If the sum is below the target, no speed will reach it.

<py-cell id="d1-ceiling" title="Exercise · the ceiling of a plan" uses="team_weeks">
<script type="text/x-python" data-part="starter">
def ceiling(rates, team):
    """Good replies in 1,000 after every known fix that this team can do."""
    now = 1000 - sum(rates.values())
    won = sum(____ for name, rate in rates.items() if ____)
    return round(now + won)

rates = start()["truth"]
print("target         950")
print("full team     ", ceiling(rates, TEAM))
for who in TEAM:
    print(f"without {who:18}", ceiling(rates, [t for t in TEAM if t != who]))
</script>
<script type="text/x-python" data-part="solution">
def ceiling(rates, team):
    """Good replies in 1,000 after every known fix that this team can do."""
    now = 1000 - sum(rates.values())
    won = sum(rate * ABOUT[name]["removes"] for name, rate in rates.items() if ABOUT[name]["needs"] in team)
    return round(now + won)

rates = start()["truth"]
print("target         950")
print("full team     ", ceiling(rates, TEAM))
for who in TEAM:
    print(f"without {who:18}", ceiling(rates, [t for t in TEAM if t != who]))
</script>
<script type="text/x-python" data-part="check">
assert ceiling({"old prices": 100}, []) == 900, f"With nobody on the team nothing gets fixed: 900 stays 900. Yours is {ceiling({'old prices': 100}, [])}. Test ABOUT[name]['needs'] in team."
_got = ceiling({"old prices": 100}, TEAM)
assert _got != 1000, "You took away the whole failure. A fix removes only a share of it: multiply by removes."
assert _got == 980, f"900 good, and the fix wins 80% of 100: 980. Yours is {_got}."
assert ceiling(start()["truth"], TEAM) == 919, f"Expected 919 for the full team. Yours is {ceiling(start()['truth'], TEAM)}."
</script>
<div data-hint>What a fix wins: the rate times the share it removes.</div>
<div data-hint><code>rate * ABOUT[name]["removes"]</code>, and <code>ABOUT[name]["needs"] in team</code></div>
</py-cell>

The full team tops out at 919. The target of 950 is out of reach **in week 0**, with every fix on the list. That is no reason to stop. It is a reason to say today: "The fixes we know lead to about 92%. For 95% we need an idea we do not have yet. Would 92% be useful to you?"

Without the domain expert the ceiling is 813, the lowest of all. In the simulation it came out lower still, at 749, mostly because the e-bike questions needed the expert too.

A ceiling built from guesses is a guess. The shares in `removes` are the weak part: nobody knows them before the first try. Write a range, and correct it after each fix.

### Where the calendar goes

Six days of work can take weeks. Most of it is waiting for somebody else.

<py-cell id="d2-calendar" title="Exercise · days of work, days on the calendar" uses="team_weeks">
<script type="text/x-python" data-part="starter">
def calendar(steps, wait, together=()):
    """Days until done. Work waits when it moves to a person who does not sit with the last one."""
    days = sum(d for _, d in steps)
    for (who, _), (after, _) in zip(steps, steps[1:]):
        if ____:
            days += wait
    return days

old_prices = [("AI engineer", 1), ("domain expert", 1), ("data engineer", 2), ("AI engineer", 1), ("domain expert", 1)]
print("everybody in another team:", calendar(old_prices, 3))
print("the expert sits with us:  ", calendar(old_prices, 3, {"AI engineer", "domain expert"}))
print("one team:                 ", calendar(old_prices, 3, set(TEAM)))
</script>
<script type="text/x-python" data-part="solution">
def calendar(steps, wait, together=()):
    """Days until done. Work waits when it moves to a person who does not sit with the last one."""
    days = sum(d for _, d in steps)
    for (who, _), (after, _) in zip(steps, steps[1:]):
        if who != after and not (who in together and after in together):
            days += wait
    return days

old_prices = [("AI engineer", 1), ("domain expert", 1), ("data engineer", 2), ("AI engineer", 1), ("domain expert", 1)]
print("everybody in another team:", calendar(old_prices, 3))
print("the expert sits with us:  ", calendar(old_prices, 3, {"AI engineer", "domain expert"}))
print("one team:                 ", calendar(old_prices, 3, set(TEAM)))
</script>
<script type="text/x-python" data-part="check">
assert calendar([("a", 2), ("a", 3)], 5) == 5, f"The same person goes on, so nobody waits: 2 + 3 = 5. Yours is {calendar([('a', 2), ('a', 3)], 5)}."
assert calendar([("a", 2), ("b", 3)], 5) == 10, f"One handoff between strangers: 2 + 5 + 3 = 10. Yours is {calendar([('a', 2), ('b', 3)], 5)}."
assert calendar([("a", 2), ("b", 3)], 5, {"a"}) == 10, "Only one of the two sits with the team, so the work still waits. BOTH must be in together."
assert calendar([("a", 2), ("b", 3)], 5, {"a", "b"}) == 5, "Both sit together: no wait."
</script>
<div data-hint>There is a wait when the person changes and the two do not both belong to <code>together</code>.</div>
<div data-hint><code>who != after and not (who in together and after in together)</code></div>
</py-cell>

Six days of work take 18, 12 or 6 days on the calendar, with an invented wait of three days per handoff. This is why teams argue about where people sit:

| Shape | You gain | You pay |
|---|---|---|
| AI people inside each product team | Few handoffs, close to users | Everybody builds their own evals and gateway |
| One central AI team | Shared tools, people learn from each other | A queue, and little knowledge of each product |
| Product teams plus a small platform team | Fast fixes on shared rails | The platform must serve, not decide for others |

Our default for a first product is the first row, with the domain expert reading replies *in* the team. Add the platform when a second product needs the same parts.

### The weekly hour, minute by minute

Sixty minutes and one page. This is our suggestion, not a standard.

1. **0 to 25: read.** Everybody reads the same 15 new replies, alone, and writes one sentence for each failure. Choose them [at random within each group](#/l/11-evals/error-analysis-read-the-outputs), not from the complaints.
2. **25 to 35: compare.** Where two people disagree, the definition is unclear. The domain expert decides, and the definition changes in writing.
3. **35 to 45: count.** Update the list with sizes. What is new?
4. **45 to 55: last week's fix.** Did its number move, on new replies? Did another one get worse? [Comparing two versions](#/l/11-evals/comparing-two-versions) says when a difference is more than luck.
5. **55 to 60: one decision.** The next fix, its owner, and what we expect it to do.

Fifteen replies find common failures and miss rare ones. A failure in 2 of 100 replies does not appear at all in 74% of such samples ($0.98^{15} = 0.74$). So unsafe topics need their own sample.

Then write five lines for everybody outside: what we tried, what we expected, what happened, what we learned, what is next. Include the weeks in which nothing moved. In our simulation, 4 of the 12 weeks of the reading team end on the number they started with, and it still did the right work.

<figure class="hand-note">
<svg viewBox="0 0 490 150" role="img" aria-label="A stair-shaped line: flat, up, a dip, flat, up. Flat weeks are work too. The dip is a fix that broke something or a change outside.">
  <path class="ink" d="M20 120 L70 120 L100 110 L130 74 L160 82 L200 62 L240 62 L280 36 L320 24 L360 24 L400 10"/>
  <text x="26" y="142" font-size="16" class="soft">flat: the fix is not ready yet</text>
  <text x="150" y="112" font-size="16">dip: the world changed</text>
  <path class="ink hl" d="M172 98 L160 86"/>
  <text x="326" y="54" font-size="16" class="soft">no straight line here</text>
</svg>
</figure>

The Full Stack course says it about machine learning in general: "It's very common for projects to stall for extended periods of time."

### When to stop

Write the rule before you start, while nobody has anything to lose. A useful one has a number, a date and a consequence: "If the pilot does not save agents one minute per ticket by 1 March, we stop, and publish the examples." The calculator in [is this worth building](#/l/8-building/is-this-worth-building) gives the number. Three signs that it is time to look at the rule:

- The ceiling lies below what users need, and nobody has an idea that raises it.
- Four weeks without movement, although fixes were finished. Then the fixes miss the cause, or the measure misses the gain.
- The expert no longer comes. Without them the score has no meaning.

### Common mistakes, and how to notice them

| Mistake | How it looks | Repair |
|---|---|---|
| The demo sets the date | "It already works, just polish it" | Show the score on 50 real examples, not the best one |
| A feature list as the plan | Everything shipped, the score does not move | Every item names the failure it removes |
| Evals belong to one person | Nobody else believes the number | Read together once a week |
| The expert is "consulted" | Labels arrive after the release | Book their hours before you book engineers |
| Many changes at once | It got better, nobody knows why | One change per comparison |

### Harder exercises

1. Set `E_BIKE_WEEK = 99` and `MADE_BY = {}` at the top of a cell with `uses` as above, so that nothing new appears. Which habit wins now, and by how much? What does that say about the experiment?
2. Read every *second* week: 4 days, then 5. Is it better than both?

### Interview questions

**How do you plan work when you cannot know what will help?**
As a search with a rhythm. I fix the goal, the measure and a date for a decision. Each week I read outputs, rank failures by what a day of work buys, change one thing and measure on new examples. I report the ceiling of the fixes we know, and I say early when it is below the target.

**The demo impressed everybody. What do you do next?**
I collect real examples and measure how the task is done today. A demo shows that a good answer is possible. It does not say how often it happens. In one published case the first 80% took a month, and getting past 95% took four more.

**Who should be on the first team?**
Somebody who builds, somebody who knows what a good answer is, and somebody who can decide to stop. That may be two people. Platform and machine learning specialists come when traces and evals show a need for them.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A failure hits 60 replies in 1,000, and the fix takes 2 days and removes 90%. Another hits 110, takes 6 days and removes 80%. Which goes first, and what would change your answer?

<div slot="answer">

The first: 60 × 0.9 ÷ 2 = 27 a day against 110 × 0.8 ÷ 6 = 14.7. An unsafe failure would go first whatever its number.

</div>
</recall-q>
<recall-q id="r2">

The team that read replies only once was ahead in week 7. Why was it behind in week 12?

<div slot="answer">

It had a fifth day for fixes, so it was faster at first. But two failures appeared later: one made by its own fix (replies too short), one from outside (e-bikes). They were not on its list, so nobody worked on them: 105 replies in 1,000.

</div>
</recall-q>
<recall-q id="r3">

What is the ceiling of a plan, and why compute it in the first week?

<div slot="answer">

The share of good replies after every known fix that this team can do. If it lies below the target, more speed does not help. You need a new idea, another person, or another target, and it is cheaper to say so early.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="huyen-genai-pitfalls,applied-llms-year,husain-field-guide,fsdl-2022-teams,rand-ai-project-failure,huyen-ai-engineering-ch1"></res-list>
