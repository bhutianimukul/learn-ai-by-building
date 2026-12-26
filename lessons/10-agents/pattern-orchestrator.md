---
id: 10-agents/pattern-orchestrator
title: Patterns 5: orchestrator and workers
build: A lead that splits a question, code that checks its plan, workers that read pages at the same time, one that fails, and a merge that keeps a disagreement in sight. Then the bill in tokens and in seconds.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["system-prompt", "stateless-api"]
widget: pattern-orchestrator
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
  - LangChain, Workflows and agents (LangGraph docs) | https://docs.langchain.com/oss/python/langgraph/workflows-agents | opened 2026-12-26
  - Python 3.15 documentation, Coroutines and tasks | https://docs.python.org/3/library/asyncio-task.html | opened 2026-12-26
---

In [a chain](#/l/10-agents/pattern-chaining-and-routing) your code knows the steps. Sometimes nobody knows them until the question arrives. Then one model call, the **lead**, splits the job, several **workers** do the parts, and the results are put together again. The model calls are the easy half. This lesson builds the other half: checking the plan, running workers at the same time, surviving one that fails, and merging results that disagree.

### What runs on this page

- **The model is a stand-in**: a few rules in Python, for the lead, the workers and the writer. It is not a neural network. It shows what your code has to handle, not how often a real model plans well.
- **The question and the four pages are made up by us.** Kestrel is not a real service.
- **The workers really run at the same time**, with Python's `asyncio`. The seconds are settings of ours, and one second of the story takes a hundredth of a second here.
- **Token counts are an estimate**: characters divided by 4.

## Predict

A lead needs 2 seconds to split a question. Four workers start together and take 2, 5, 3 and 4 seconds. Then a writer needs 2 seconds for the answer.

<predict-q id="p-time" kind="number" answer="9">

After how many seconds does the user have an answer?

<div slot="reveal">

**9.** 2 for the lead, 5 for the slowest worker, 2 for the writer. One after another it would be 2 + 14 + 2 = 18.

Two things follow. A faster worker does not help unless it is the slowest one. And the lead and the writer always wait for each other, however many workers you add.

</div>
</predict-q>

## Play

The question names six topics. The lead makes one task for each. Three things to try:

1. Press **Run**. Six topics went in. How many workers started, and why not six?
2. Read the answer. What does it say about the storage limit?
3. Set the status page to **never answers**. When does the user get an answer, and what does it say about uptime?

<crew-board id="crew"></crew-board>

The player shows your last run from the question to the answer. It stops to ask you something.

<flow-player flow="lead-and-workers" input-from="#crew" title="Split, work, merge"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="The lead splits the question. Code checks the plan. Workers run together. Code merges. The writer answers. Three model roles, and code between them.">
  <text x="14" y="30" font-size="20">lead: split</text>
  <text x="40" y="66" font-size="17" class="soft">code: check the plan</text>
  <text x="14" y="104" font-size="20">worker worker worker</text>
  <path class="ink" d="M20 114 L190 114"/>
  <text x="40" y="146" font-size="17" class="soft">code: count, merge</text>
  <text x="14" y="184" font-size="20">writer: answer</text>
  <path class="ink hl" d="M38 72 Q110 79 194 71"/>
  <path class="ink hl" d="M38 153 Q110 160 180 152"/>
  <text x="14" y="228" font-size="16" class="soft">the underlined lines</text>
  <text x="14" y="248" font-size="16" class="soft">are your job</text>
</svg>
</figure>

Anthropic's guide calls this **[[orchestrator-workers|orchestrator-workers]]**: a central model "dynamically breaks down tasks, delegates them to worker LLMs, and synthesizes their results". LangChain's docs use the same name and the same three duties.

Running calls side by side is not what makes it special. If your code always starts the same four calls, that is *parallelization*. The guide names the difference: flexibility. Here the subtasks depend on the question, so a model picks them. A question about the price alone gets one worker.

You know this shape as scatter and gather, or map and reduce. The comparison stops at both ends. The split is written by a model, so it can be wrong. And the results are texts from readers of different sources, so they can contradict each other.

| What can go wrong | What code does about it |
|---|---|
| The plan holds the same work twice, or work nobody can do | Check it before you pay for a worker |
| One worker fails or hangs | A time limit for each, and the others' results are kept |
| A topic quietly disappears | Count: every task ends as facts or as an error |
| Two workers report different values | Keep both, and say so |

<catch-up id="stateless-api">

In this lesson: a worker gets its task and one page. It does not know the question, the other workers, or what they found.

</catch-up>

A worker can be a single call, as here, or a whole agent with tools. The second kind is a [subagent](#/l/10-agents/subagents), and that lesson covers what to write in its brief and what may come back.

<predict-q id="p-conflict" kind="choice">

The price page, from November 2026, says the storage limit is 4 TB. The page of limits, from March 2025, says 2 TB. What should the user read?

- 4 TB, because that page is newer
- 2 TB, because that page is about limits
- <span data-correct>4 TB from the newer page, and that the other page says 2 TB</span>
- Nothing about storage, because it is not certain

<div slot="reveal">

**The value and the disagreement.** "The newest wins" is a rule and not a proof. The new page could describe another plan. Someone who moves 3 TB of data on the strength of this answer needs to know that two pages disagree. A model that gets both values may mention it or may not. Code that found the conflict can make sure.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 450 150" role="img" aria-label="Two workers report a storage limit of 4 terabytes and 2 terabytes. Wrong: the last one overwrites. Right: keep one value and record the conflict with both sources.">
  <text x="12" y="34" font-size="19">worker 1: 4 TB</text>
  <text x="12" y="64" font-size="19">worker 2: 2 TB</text>
  <path class="ink" d="M148 28 L196 44 M148 58 L196 48 M186 38 L198 46 L187 53"/>
  <text x="210" y="36" font-size="18">limit = 2 TB</text>
  <path class="ink no" d="M206 31 L316 25"/>
  <text x="326" y="36" font-size="15" class="soft">whoever came last</text>
  <text x="210" y="76" font-size="18">4 TB, and page B says 2 TB</text>
  <path class="ink hl" d="M208 85 Q300 92 418 84"/>
  <text x="12" y="128" font-size="16" class="soft">a claim travels with its source and its date</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `QUESTION`, `PAGES` with a text and a date for each page, and three stand-ins. `ask_lead(question)` returns a plan. `worker(task)` reads one page and returns a list of facts. `write_answer(question, merged)` writes the reply. `reset()` clears everything between runs. In seconds: the lead and the writer take 2 each, and the workers take 2 for the price page, 5 for the page of limits, 3 for the status page and 4 for the support page. The price page gives a monthly price of 90 dollars and a storage limit of 4 TB.

### Step 1: check the plan

The lead's plan is a model's reply, so treat it like any input from outside. Ours has two faults. It knows "price" and "monthly cost" as two topics, although one page answers both. And it sends a worker to a page that does not exist.

<py-cell id="s1-plan" title="Step 1 · before you pay for a worker" uses="lead_workers">
<script type="text/x-python" data-part="starter">
def check_plan(plan, most=5):
    keep, dropped, seen = [], [], {}
    for task in plan:
        page, topic = task["page"], task["topic"]
        if ____:                                    # there is no such page
            dropped.append((topic, f"no page called {page}"))
        elif ____:                                  # a task before this one reads that page
            dropped.append((topic, f"same page as {seen[page]}"))
        elif len(keep) == most:
            dropped.append((topic, f"more than {most} tasks"))
        else:
            seen[page] = topic
            keep.append(task)
    return keep, dropped

reset()
plan = ask_lead(QUESTION)
tasks, dropped = check_plan(plan)
print(len(plan), "tasks in the plan")
for task in tasks:
    print("run ", task)
for topic, why in dropped:
    print("drop", topic, "-", why)
</script>
<script type="text/x-python" data-part="solution">
def check_plan(plan, most=5):
    keep, dropped, seen = [], [], {}
    for task in plan:
        page, topic = task["page"], task["topic"]
        if page not in PAGES:                       # there is no such page
            dropped.append((topic, f"no page called {page}"))
        elif page in seen:                          # a task before this one reads that page
            dropped.append((topic, f"same page as {seen[page]}"))
        elif len(keep) == most:
            dropped.append((topic, f"more than {most} tasks"))
        else:
            seen[page] = topic
            keep.append(task)
    return keep, dropped

reset()
plan = ask_lead(QUESTION)
tasks, dropped = check_plan(plan)
print(len(plan), "tasks in the plan")
for task in tasks:
    print("run ", task)
for topic, why in dropped:
    print("drop", topic, "-", why)
</script>
<script type="text/x-python" data-part="check">
_k, _d = check_plan(ask_lead(QUESTION))
_pages = [t["page"] for t in _k]
assert "security-page" not in _pages, "A worker would be sent to security-page, and there is no such page. The first test: page not in PAGES."
assert len(_pages) == len(set(_pages)), f"Two workers would read the same page: {_pages}. The second test: page in seen."
assert _pages == ["price-page", "docs-limits", "status-page", "support-page"], f"Four tasks should run, one for each page. Yours keeps {_pages}. If good tasks are missing, one of your tests is true too often."
assert _d == [("monthly cost", "same page as price"), ("security", "no page called security-page")], f"Two tasks should be dropped, each with its reason. Yours: {_d}."
assert [t["page"] for t in check_plan(ask_lead(QUESTION), most=2)[0]] == ["price-page", "docs-limits"], "Keep the limit on the number of tasks as it was given."
</script>
<div data-hint><code>PAGES</code> is a dictionary with the pages as keys: <code>page not in PAGES</code>.</div>
<div data-hint><code>seen</code> maps a page to the topic that took it: <code>page in seen</code>.</div>
</py-cell>

Six tasks became four. The two dropped ones are not alike. "Monthly cost" will be answered by the price worker. "Security" will not be answered by anyone, and the user has to hear that. Keep the reason.

### Step 2: run the workers together

`asyncio.gather` starts all workers and waits for the last. Its results come back in the order of the tasks, whoever finishes first. By default it raises the first error it meets. With `return_exceptions=True` an error is put in the list, in the place of that worker's result. `asyncio.wait_for` gives each worker a time limit.

In this cell the status page is down, and the support page never answers.

<py-cell id="s2-run" title="Step 2 · every task ends as facts or as an error" uses="lead_workers">
<script type="text/x-python" data-part="starter">
import asyncio

async def run_workers(tasks, limit=LIMIT):
    jobs = [asyncio.wait_for(worker(task), limit * SCALE) for task in tasks]
    results = await asyncio.gather(*jobs, ____)          # an error becomes a result
    outcomes = []
    for task, result in zip(tasks, results):
        if isinstance(result, ____):
            why = f"{type(result).__name__}: {result}"   # a timeout has no text, so name its type
            outcomes.append({"task": task, "error": why})
        else:
            outcomes.append({"task": task, "facts": result})
    return outcomes

reset()
DOWN.add("status-page")
HANGS.add("support-page")
tasks, _ = check_plan(ask_lead(QUESTION))
for o in asyncio.run(run_workers(tasks)):
    print(f"{o['task']['topic']:8}", o.get("error") or [f["fact"] for f in o["facts"]])
print("finished in this order:", FINISHED)
</script>
<script type="text/x-python" data-part="solution">
import asyncio

async def run_workers(tasks, limit=LIMIT):
    jobs = [asyncio.wait_for(worker(task), limit * SCALE) for task in tasks]
    results = await asyncio.gather(*jobs, return_exceptions=True)          # an error becomes a result
    outcomes = []
    for task, result in zip(tasks, results):
        if isinstance(result, Exception):
            why = f"{type(result).__name__}: {result}"   # a timeout has no text, so name its type
            outcomes.append({"task": task, "error": why})
        else:
            outcomes.append({"task": task, "facts": result})
    return outcomes

reset()
DOWN.add("status-page")
HANGS.add("support-page")
tasks, _ = check_plan(ask_lead(QUESTION))
for o in asyncio.run(run_workers(tasks)):
    print(f"{o['task']['topic']:8}", o.get("error") or [f["fact"] for f in o["facts"]])
print("finished in this order:", FINISHED)
</script>
<script type="text/x-python" data-part="check">
reset()
DOWN.add("status-page")
_t, _ = check_plan(ask_lead(QUESTION))
try:
    _o = asyncio.run(run_workers(_t))
except ConnectionError as _e:
    raise AssertionError(f"One worker failed ({_e}), and the whole run failed with it. Pass return_exceptions=True to gather.")
assert len(_o) == 4, f"Four tasks went in, so four outcomes must come out. Yours: {len(_o)}."
assert [o["task"]["topic"] for o in _o] == ["price", "limits", "uptime", "support"], "Keep the outcomes in the order of the tasks."
assert "error" in _o[2] and "facts" not in _o[2], f"The status page was down, so its outcome should hold an error. Yours: {_o[2]}. Test for Exception, the parent of all these errors."
assert "status-page did not load" in _o[2]["error"], f"Keep the text of the error. Yours says {_o[2]['error']!r}."
assert all("facts" in _o[i] for i in (0, 1, 3)), "The three workers that worked should have facts."
reset()
HANGS.add("support-page")
_o = asyncio.run(run_workers(_t))
assert "error" in _o[3], f"A worker that never answers should end as an error after the time limit. Yours: {_o[3]}. TimeoutError is not a ConnectionError: test for Exception."
assert "TimeoutError" in _o[3]["error"], "The error of a timeout has no text. Keep the name of its type, or the user reads an empty reason."
reset()
</script>
<div data-hint>The argument is <code>return_exceptions=True</code>. If the run ends with "status-page did not load", the error was raised and not returned.</div>
<div data-hint>Both <code>ConnectionError</code> and <code>TimeoutError</code> are kinds of <code>Exception</code>. "'TimeoutError' object is not iterable" means your test let a timeout pass as a list of facts.</div>
</py-cell>

Two workers failed in two ways, and the results of the other two are safe. `gather` waited the full 20 seconds of the story for the page that never answered. Without a limit it would wait for ever.

### Step 3: merge what they found

Each fact comes with its value, its source and the date of the page. Collect the claims for each fact. The newest page gives the value. If the values differ, record a conflict with all claims.

<py-cell id="s3-merge" title="Step 3 · one value, and every disagreement" uses="lead_workers">
<script type="text/x-python" data-part="starter">
def merge(outcomes):
    claims = {}
    for outcome in outcomes:
        for claim in outcome.get("facts", []):
            claims.setdefault(claim["fact"], []).append(claim)
    facts, conflicts = {}, []
    for fact, found in claims.items():
        facts[fact] = max(found, key=____)                  # the claim with the latest date
        if len({____ for c in found}) > 1:                  # more than one different value
            conflicts.append({"fact": fact, "claims": found})
    missing = [[o["task"]["topic"], o["error"]] for o in outcomes if "error" in o]
    return {"facts": facts, "conflicts": conflicts, "missing": missing}

reset()
DOWN.add("status-page")
tasks, _ = check_plan(ask_lead(QUESTION))
merged = merge(asyncio.run(run_workers(tasks)))
for fact, claim in merged["facts"].items():
    print(f"{fact:18} {claim['value']}")
print("conflicts:", merged["conflicts"])
print("missing:  ", merged["missing"])
</script>
<script type="text/x-python" data-part="solution">
def merge(outcomes):
    claims = {}
    for outcome in outcomes:
        for claim in outcome.get("facts", []):
            claims.setdefault(claim["fact"], []).append(claim)
    facts, conflicts = {}, []
    for fact, found in claims.items():
        facts[fact] = max(found, key=lambda c: c["date"])   # the claim with the latest date
        if len({c["value"] for c in found}) > 1:            # more than one different value
            conflicts.append({"fact": fact, "claims": found})
    missing = [[o["task"]["topic"], o["error"]] for o in outcomes if "error" in o]
    return {"facts": facts, "conflicts": conflicts, "missing": missing}

reset()
DOWN.add("status-page")
tasks, _ = check_plan(ask_lead(QUESTION))
merged = merge(asyncio.run(run_workers(tasks)))
for fact, claim in merged["facts"].items():
    print(f"{fact:18} {claim['value']}")
print("conflicts:", merged["conflicts"])
print("missing:  ", merged["missing"])
</script>
<script type="text/x-python" data-part="check">
def _c(value, source, date):
    return {"fact": "limit", "value": value, "source": source, "date": date}
def _out(*claims):
    return [{"task": {"topic": c["source"]}, "facts": [c]} for c in claims]
_m = merge(_out(_c("9 TB", "old", "2024-01-01"), _c("1 TB", "new", "2026-01-01")))
assert _m["facts"]["limit"]["value"] == "1 TB", f"The newer page says 1 TB, and yours chose {_m['facts']['limit']['value']}. Compare the dates: key=lambda c: c['date']."
_m2 = merge(_out(_c("1 TB", "new", "2026-01-01"), _c("9 TB", "old", "2024-01-01")))
assert _m2["facts"] == _m["facts"], "The order of the workers changed the answer. Only the date may decide."
assert len(_m["conflicts"]) == 1 and len(_m["conflicts"][0]["claims"]) == 2, f"Two values for one fact are a conflict, with both claims kept. Yours: {_m['conflicts']}. Build the set from c['value']."
_same = merge(_out(_c("1 TB", "a", "2024-01-01"), _c("1 TB", "b", "2026-01-01")))
assert _same["conflicts"] == [], "Two pages that give the same value agree, although their dates and sources differ. Put only c['value'] into the set."
assert merge([{"task": {"topic": "uptime"}, "error": "down"}])["missing"] == [["uptime", "down"]], "Keep the line that collects the missing topics."
</script>
<div data-hint><code>max</code> takes a function that says what to compare: <code>key=lambda c: c["date"]</code>. Dates written as year-month-day sort correctly as text.</div>
<div data-hint>A set keeps each value once: <code>{c["value"] for c in found}</code>.</div>
</py-cell>

This merge finds a conflict only when both workers use the same name for the fact. "Storage limit" and "maximum size" would pass as two facts. Give the names in the workers' prompt.

### Step 4: put it together, and count

The writer gets the merged findings and nothing else. Before that, add what the plan check dropped and nobody else covers. Then count the seconds and the tokens.

<py-cell id="s4-all" title="Step 4 · the whole run and its bill" uses="lead_workers" needs="s1-plan,s2-run,s3-merge">
<script type="text/x-python" data-part="starter">
def orchestrate(question):
    tasks, dropped = check_plan(ask_lead(question))
    merged = merge(asyncio.run(run_workers(tasks)))
    # A topic on the same page as another one is covered. The other dropped ones are not.
    merged["missing"] += [[topic, why] for topic, why in dropped if not ____]
    times = [SECONDS[task["page"]] for task in tasks]
    seconds = LEAD + ____ + WRITER                    # they run at the same time
    return write_answer(question, merged), seconds

reset()
answer, seconds = orchestrate(QUESTION)
print(answer)
print()
print("seconds:       ", seconds, "  one after another:", LEAD + sum(USUAL.values()) + WRITER)
print("lead + workers:", total(CALLS))
print("one call:      ", one_call(QUESTION, answer))
</script>
<script type="text/x-python" data-part="solution">
def orchestrate(question):
    tasks, dropped = check_plan(ask_lead(question))
    merged = merge(asyncio.run(run_workers(tasks)))
    # A topic on the same page as another one is covered. The other dropped ones are not.
    merged["missing"] += [[topic, why] for topic, why in dropped if not why.startswith("same page")]
    times = [SECONDS[task["page"]] for task in tasks]
    seconds = LEAD + max(times) + WRITER              # they run at the same time
    return write_answer(question, merged), seconds

reset()
answer, seconds = orchestrate(QUESTION)
print(answer)
print()
print("seconds:       ", seconds, "  one after another:", LEAD + sum(USUAL.values()) + WRITER)
print("lead + workers:", total(CALLS))
print("one call:      ", one_call(QUESTION, answer))
</script>
<script type="text/x-python" data-part="check">
reset()
_a, _s = orchestrate(QUESTION)
assert "No answer: security" in _a, "The user asked about security, no worker looked, and the answer does not say so. Add the dropped topics whose reason does not start with 'same page'."
assert "No answer: monthly cost" not in _a, "The monthly cost is answered: the price worker read that page. Leave out reasons that start with 'same page': why.startswith('same page')."
assert "In conflict: storage limit" in _a, "The answer should mention the conflict about the storage limit."
assert _s == 9, f"The user waits 2 + 5 + 2 = 9 seconds. Yours says {_s}. Workers that run together take as long as the slowest: max(times)."
assert len(CALLS) == 6, f"One lead, four workers and one writer are 6 calls. Yours made {len(CALLS)}."
</script>
<div data-hint>The reasons were written in step 1. The covered ones start with "same page": <code>why.startswith("same page")</code>.</div>
<div data-hint>Together means the slowest decides: <code>max(times)</code>.</div>
</py-cell>

Half the waiting of one worker after another, and more than twice the reading of one call: 887 input tokens in six calls, against 358 for one call that reads the question and all four pages. Output grows even more, 469 against 126.

One call would have done this job. Four pages of about 75 tokens fit in any window. They are short so that you can check the numbers. The pattern starts to pay when the material does not fit in one window, or when the reading takes minutes.

## Break it

<break-it id="b1">

**Experiment 1: the default `gather`.** The status page is down again. This time `return_exceptions=True` is missing, as in most first versions.

<predict-q id="b1-p" kind="number" answer="0">

Three of four workers succeed. The results of how many of them does your code get?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one failure, all lost" uses="lead_workers">
<script type="text/x-python" data-part="starter">
import asyncio

async def careless(tasks):
    results = []
    try:
        results = await asyncio.gather(*(worker(t) for t in tasks))
    except ConnectionError as error:
        print("caught:", error, "  finished so far:", FINISHED)
    await asyncio.sleep(4 * SCALE)               # the program goes on with other things
    print("a little later, finished:", FINISHED)
    return results

reset()
DOWN.add("status-page")
tasks, _ = check_plan(ask_lead(QUESTION))
CALLS.clear()
results = asyncio.run(careless(tasks))
print("results your code has:", len(results))
print("the workers' bill:", total(CALLS))
</script>
</py-cell>

<div slot="why">

**None.** `gather` raised the first error, after 3 seconds of the story, and the list was never filled in. The price worker was already done.

Look at the second line of the output. The two others still at work kept running after the error. All four workers are on the bill: 467 tokens in and 145 out, and your code got nothing for it. Python's docs say so: the other awaitables "won't be cancelled and will continue to run".

There are two sane choices. Keep what worked, as in step 2. Or, if a partial answer is worthless, stop the others at the first failure. `asyncio.TaskGroup` does that. What you want to avoid is the version in between, which pays for everything and keeps nothing.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a shared dictionary.** A colleague finds `merge` long. Each worker now writes its facts into one shared dictionary as soon as it has them. The cell runs this twice. In the second run the page of limits loads faster, in 1 second and not in 5.

<predict-q id="b2-p" kind="choice">

What do the two runs say about the storage limit?

- 4 TB both times, because the price worker is started first
- 2 TB both times, because the page of limits comes later in the plan
- <span data-correct>2 TB in the first run, 4 TB in the second</span>
- An error, because two workers write the same key

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · whoever writes last" uses="lead_workers">
<script type="text/x-python" data-part="starter">
import asyncio

async def shared_run(tasks):
    shared = {}
    async def work(task):
        for claim in await worker(task):
            shared[claim["fact"]] = claim["value"]       # no conflict is ever noticed
    await asyncio.gather(*(work(t) for t in tasks))
    return shared

for seconds in (5, 1):
    reset()
    SECONDS["docs-limits"] = seconds
    tasks, _ = check_plan(ask_lead(QUESTION))
    shared = asyncio.run(shared_run(tasks))
    print(f"docs-limits takes {seconds} s:  storage limit {shared['storage limit']}   finished: {FINISHED}")
</script>
</py-cell>

<div slot="why">

**2 TB, then 4 TB.** The same question, the same pages, the same model. Only the speed of one page changed, and with it the answer. The worker that finishes last overwrites the one before.

You know this bug as a race. Here it is harder to see than usual, because people expect a model to answer differently from time to time and stop looking. Before you blame the model, make your own code independent of the finishing order: collect everything, then merge by a rule.

</div>
</break-it>

## In real models

Anthropic described its research system in June 2025. It is this pattern at full size: a lead agent "coordinates the process while delegating to specialized subagents" that work at the same time. The numbers below are the company's own. <claim-tag kind="documented"></claim-tag>

- **It was better at research.** With Claude Opus 4 as the lead and Claude Sonnet 4 workers it "outperformed single-agent Claude Opus 4 by 90.2% on our internal research eval".
- **It was expensive.** The post says agents use "about 4× more tokens than chat interactions", and multi-agent systems "about 15× more tokens than chats". So the task has to be worth it.
- **It was faster.** The lead starts "3-5 subagents in parallel rather than serially", and each uses several tools at a time. Together this "cut research time by up to 90% for complex queries".
- **The first plans were bad.** Early versions made errors like "spawning 50 subagents for simple queries". With vague tasks, one worker "explored the 2021 automotive chip crisis" while two others did the same work on current supply chains. That is the double work your plan check looks for, in a form that no comparison of page names will find. The post gives no rate.
- **The slowest one holds up the rest.** The lead waits for each group of workers to finish, and the post calls this a bottleneck.

The post also says where the pattern does not fit: domains that "require all agents to share the same context or involve many dependencies between agents". It counts most coding tasks among these. Anthropic's earlier guide lists code changes across many files as an example that suits the pattern. The two do not have to clash: finding out which files matter is easy to split, and changing them so that they still fit together is not. <claim-tag kind="inferred"></claim-tag>

**What to do with this as an engineer**

Try one call first, then a fixed set of parallel calls, and use a lead only if the split depends on the question. Then do the four steps of Code along, and have workers return each claim with its source and date, in a fixed shape.

## Go deeper

### Three patterns that look alike

| Pattern | Who picks the parts | When | Example |
|---|---|---|---|
| [Chain](#/l/10-agents/pattern-chaining-and-routing) | Your code | Before the run, in a fixed order | Facts, update, headline |
| Parallelization | Your code | Before the run, all at once | Always check price, limits, uptime and support |
| Orchestrator and workers | A model | During the run, once or in rounds | Whatever the question needs |
| [Agent loop](#/l/10-agents/the-loop) | A model | During the run, one step after the other | Read, think, read again |

Our stand-in lead looks for words in the question, so a routing rule could replace it. That is worth asking of a real lead too. If the logs show that it makes the same five tasks for nearly every question, write the five tasks in code. You save one call and one source of errors.

### Not all at once

Four workers can start together. Forty may hit a [rate limit](#/l/12-production/rate-limits-and-timeouts). So you run at most `width` at a time, and each waiting task takes the first place that becomes free. How long does that take?

With seconds 2, 5, 3, 4 and two places: the tasks of 2 and 5 start at 0. At 2 the first place is free and takes the 3. At 5 both places are free: the 4 starts and ends at 9. So the workers need 9 seconds, against 5 with four places and 14 with one.

<py-cell id="d1-width" title="Exercise · a limited number of places" uses="lead_workers">
<script type="text/x-python" data-part="starter">
def finish_time(seconds, width):
    free = [0] * width                          # when does each place become free?
    for s in seconds:
        place = free.index(____)                # the place that is free first
        free[place] += s
    return ____                                 # when is the last worker done?

times = [2, 5, 3, 4]
for width in (1, 2, 3, 4, 8):
    print(width, "places:", finish_time(times, width), "s")
print("longest first, 2 places:", finish_time(sorted(times, reverse=True), 2), "s")
</script>
<script type="text/x-python" data-part="solution">
def finish_time(seconds, width):
    free = [0] * width                          # when does each place become free?
    for s in seconds:
        place = free.index(min(free))           # the place that is free first
        free[place] += s
    return max(free)                            # when is the last worker done?

times = [2, 5, 3, 4]
for width in (1, 2, 3, 4, 8):
    print(width, "places:", finish_time(times, width), "s")
print("longest first, 2 places:", finish_time(sorted(times, reverse=True), 2), "s")
</script>
<script type="text/x-python" data-part="check">
_t = [2, 5, 3, 4]
assert finish_time(_t, 1) == 14, f"With one place they run one after another: 14 s. Yours says {finish_time(_t, 1)}."
assert finish_time(_t, 4) == 5, f"With four places the slowest decides: 5 s. Yours says {finish_time(_t, 4)}. Return the time of the place that is busy longest: max(free)."
assert finish_time(_t, 2) == 9, f"With two places the answer is 9 s. Yours says {finish_time(_t, 2)}. A new task takes the place that is free first: free.index(min(free))."
assert finish_time([1, 1, 1, 9], 2) == 10, f"For 1, 1, 1, 9 with two places the answer is 10 s. Yours says {finish_time([1, 1, 1, 9], 2)}."
</script>
<div data-hint>The place that is free first has the smallest number: <code>min(free)</code>.</div>
<div data-hint>The run ends when the last place is free: <code>max(free)</code>.</div>
</py-cell>

Eight places are no faster than four. And with two places, starting the longest task first gives 7 seconds in place of 9. You rarely know the times in advance, but you often know which kind of task is slow.

In real code the limit is an `asyncio.Semaphore` around the worker. Watch where the clock of `wait_for` starts. If it starts before the worker has a place, a task can time out while it is still in the queue.

### A second chance for the ones that failed

If one worker fails, do not run the whole job again. Three results are fine and paid for. Run only the missing tasks once more.

`ONCE` holds pages that fail the first time only.

<py-cell id="d2-again" title="Exercise · a second round" uses="lead_workers">
<script type="text/x-python" data-part="starter">
import asyncio

async def two_rounds(tasks):
    outcomes = await run_workers(tasks)
    again = [____ for o in outcomes if "error" in o]              # the tasks that failed
    second = iter(await run_workers(again))
    # Put each new outcome in the place of the failed one. Keep the others.
    return [____ if "error" in o else o for o in outcomes]

reset()
ONCE.add("status-page")
DOWN.add("support-page")
tasks, _ = check_plan(ask_lead(QUESTION))
CALLS.clear()
for o in asyncio.run(two_rounds(tasks)):
    print(f"{o['task']['topic']:8}", o.get("error") or [f["fact"] for f in o["facts"]])
print("calls to workers:", len(CALLS))
</script>
<script type="text/x-python" data-part="solution">
import asyncio

async def two_rounds(tasks):
    outcomes = await run_workers(tasks)
    again = [o["task"] for o in outcomes if "error" in o]         # the tasks that failed
    second = iter(await run_workers(again))
    # Put each new outcome in the place of the failed one. Keep the others.
    return [next(second) if "error" in o else o for o in outcomes]

reset()
ONCE.add("status-page")
DOWN.add("support-page")
tasks, _ = check_plan(ask_lead(QUESTION))
CALLS.clear()
for o in asyncio.run(two_rounds(tasks)):
    print(f"{o['task']['topic']:8}", o.get("error") or [f["fact"] for f in o["facts"]])
print("calls to workers:", len(CALLS))
</script>
<script type="text/x-python" data-part="check">
reset()
ONCE.add("status-page")
DOWN.add("support-page")
_t, _ = check_plan(ask_lead(QUESTION))
CALLS.clear()
_o = asyncio.run(two_rounds(_t))
assert [o["task"]["topic"] for o in _o] == ["price", "limits", "uptime", "support"], f"The outcomes should keep the order of the tasks. Yours: {[o['task']['topic'] for o in _o]}."
assert "facts" in _o[2], "The status page works at the second try, so uptime should have facts now. Take the new outcome: next(second)."
assert "error" in _o[3], "The support page fails both times and should still end as an error."
assert len(CALLS) == 6, f"Four calls in the first round and two in the second are 6. Yours made {len(CALLS)}. Run only the tasks whose outcome has an error."
reset()
</script>
<div data-hint>Each outcome carries its task: <code>o["task"]</code>.</div>
<div data-hint><code>next(second)</code> gives the outcomes of the second round one by one, in the same order as the failed tasks.</div>
</py-cell>

The second round starts when the first is over. If a worker timed out after 20 seconds, the user has waited 20 seconds before the retry begins, and the retry may take as long again. So give the whole job a [[deadline]] and skip the second round when there is no time left. An answer with a named gap now is often better than a full one too late.

A retry is safe here because the workers only read. A worker that sends or writes needs the same care as any [repeated request](#/l/8-building/errors-and-retries).

### Many workers, many chances to fail

Suppose each worker works in 98 of 100 runs, independently of the others. How often do all of them work?

<py-cell id="d3-odds" title="All of n workers" uses="lead_workers">
<script type="text/x-python" data-part="starter">
for n in (1, 4, 10, 50):
    once = 0.98 ** n
    twice = (1 - 0.02 ** 2) ** n                 # each worker gets a second try
    print(f"{n:3} workers: at least one fails in {1 - once:5.1%} of runs, with a second try in {1 - twice:.2%}")
</script>
</py-cell>

With ten workers, 18.3% of runs lose at least one. Handling a lost worker is therefore part of the normal path. A second try brings it to 0.40%, if failures are independent. When the page itself is down, they are not, and the second try fails as well.

The same holds for speed. The more workers you wait for, the more likely one of them is slow today. [Measuring latency](#/l/12-production/measuring-latency) shows how the slowest of many calls sets the time of the whole.

### Which rule settles a conflict?

"The newest page wins" was easy to write. Other rules fit other cases:

| Rule | Fits | Fails when |
|---|---|---|
| Newest source | Prices, limits, versions | The newer page is a copy, or is about something else |
| Best source, from a ranked list | Contract before manual before blog | Nobody keeps the list up to date |
| Most votes | Many independent sources | Five pages copied one mistake |
| Ask a model to decide | The reason is in the text, such as "for plan B" | It picks one and does not say that it chose |
| Ask a person | The decision is expensive | There are forty conflicts a day |

Whichever you pick, record it next to the result: both claims, the rule, and the winner. The question "why did it say 4 TB?" will come.

Workers can also agree and be wrong together. Two workers with the same model and the same page are one source, not two.

### Where the tokens go

Take the 887 input tokens apart: 84 for the lead, 467 for the four workers and 336 for the writer. The writer reads more than any worker, because all findings meet there. The four pages themselves are 300 tokens. The rest is overhead, and it has two parts.

- **A fixed part for each worker**: its prompt and its task, about 40 tokens here. A real worker has a long system prompt and tool definitions, and pays for them before it has read a word. If the pages are short, the overhead is larger than the work.
- **A part that grows with what workers return.** Short claims in a fixed shape keep this part small. If the results are long, let workers store them and return a reference.

So count what each piece of work costs when done alone, and give one worker several small ones. The lesson on [subagents](#/l/10-agents/subagents) measures that trade.

### More than one round

Our lead plans once. Anthropic's lead looks at the results and decides whether it needs more workers. That turns the pattern into an agent loop whose tool is "start workers". It can follow up on a surprise, and it needs what every loop needs: [a limit on rounds and a budget](#/l/10-agents/stopping-safely).

There is a middle way. Let code decide on the second round: only for missing topics, and only once. You just wrote it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The answer never mentions a topic the user asked for | A failed or dropped task was not counted | Compare the topics asked with facts plus missing. The sum must match |
| The same question gives different values on different days | Results are merged in finishing order | Make one worker slow on purpose and compare |
| One failure and the whole answer is gone | `gather` without `return_exceptions` | A test in which each worker fails once |
| An error with an empty reason | `str()` of a `TimeoutError` is empty | Log the type of the error too |
| Two workers do nearly the same work | The lead's tasks overlap in meaning, not in name | Read twenty plans by hand. Ask the lead for a boundary in each task |
| Far too many workers for an easy question | No limit, and no advice about effort in the lead's prompt | Log the number of tasks per question |
| Everything runs one after another | `await` inside a `for` loop, or a blocking HTTP client | Compare the total time with the sum and with the maximum |

### In production

- **One [trace](#/l/12-production/traces) per question**, with the plan, a span for each worker, and the merged findings before the writer. The most useful view is the timeline: it shows the worker everyone waited for.
- **Budgets at two levels**: one for each worker and one for the job. A worker that loops should not eat the budget of the others.
- **Reads side by side, writes one at a time.** Workers that change the same thing need an owner or a lock.
- **Test without a model.** Everything in Code along ran on scripted workers. Keep these tests: the duplicate task, the dead page, the timeout, the conflict.
- **Compare with one call.** Keep a set of questions, run both designs, and look at quality, seconds and tokens. If one call is as good, it is also easier to debug.

### Harder exercises

1. Add a `Semaphore` to `run_workers` so that at most two workers run at once. Start the time limit after the worker has a place. Then test with `HANGS` that a waiting task is not punished.
2. Write `covered(question_topics, merged)`, which returns the topics that are in neither facts nor missing. What would you need to add to a fact so that it can be written without guessing?
3. Give the pages a rank and settle conflicts by rank first and date second. Which storage limit wins if the page of limits ranks higher? Is that better?
4. Rewrite `run_workers` with `asyncio.TaskGroup`, so that one failure stops the others. How many tokens does the failed run cost now? Remember that a request that was already sent may still be billed.
5. Change the question so that only one topic is left. Compare seconds and tokens with one call. From how many topics on is the lead worth its 2 seconds?

### Interview questions

**When would you use an orchestrator, and when plain parallel calls?**
When I can list the parts in advance, plain parallel calls: no planning call, and no bad plan. I use a lead when the parts depend on the input.

**One of ten workers fails. What happens?**
Its outcome is an error, and the other nine results are kept. I run the failed one again if there is time before the deadline. If it fails again, the answer names the gap.

**Two workers disagree. How do you handle it?**
Every claim carries a source and a date. The merge groups them by fact, picks one by a written rule, and records the conflict with all claims. The final answer mentions it.

**You doubled the number of workers and it is not faster. Why?**
The time is the lead, plus the slowest worker, plus the writer. More workers do not shorten the slowest one. Or a rate limit queues them. I would look at the timeline before changing anything.

**The multi-agent version costs several times more. How do you justify it?**
With a comparison on the same questions: quality, time and tokens per successful answer. It can be worth it when the material does not fit in one window or when time matters. If the quality is the same, I go back to one call.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What separates orchestrator and workers from running a few calls in parallel?

<div slot="answer">

Who picks the parts. In plain parallelization your code starts the same calls every time. An orchestrator is a model that splits the job for this one question. So its plan is input that code has to check: duplicates, impossible tasks, too many tasks.

</div>
</recall-q>
<recall-q id="r2">

One of four parallel workers raises an error. What does `asyncio.gather` do by default, and what do you want?

<div slot="answer">

By default it raises the first error and you get none of the results, while the other workers keep running and are billed. With `return_exceptions=True` the error takes the place of that worker's result. Then every task ends as facts or as an error, and the answer can name the gap.

</div>
</recall-q>
<recall-q id="r3">

Two workers report different values for one fact. Why is a shared dictionary a bug, and what does a good merge keep?

<div slot="answer">

The worker that finishes last overwrites the other, so the speed of a page decides the answer and nobody learns of the conflict. A good merge collects all claims with source and date, picks one by a rule, and records the disagreement for the final answer.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-multi-agent-research-system,anthropic-building-effective-agents,langgraph-workflows-agents,python-asyncio-tasks"></res-list>
