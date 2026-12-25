---
id: 10-agents/subagents
title: Subagents
build: A child agent with a list of its own. The main agent hands it one job through a tool, gets back one line, and you measure what that saved and what it cost.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "stateless-api", "context-window", "tool-calling-basics"]
widget: subagents
sources:
  - Anthropic, Claude Code docs, Create custom subagents | https://code.claude.com/docs/en/sub-agents | opened 2026-12-26
  - OpenAI, Codex docs, Subagents | https://learn.chatgpt.com/docs/agent-configuration/subagents | opened 2026-12-26
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
---

An agent reads far more than it needs to keep. It opens a long log to learn one fact, and then [the whole log stays in its list](#/l/10-agents/context-engineering-what-fills-the-window) and is sent again with every later request. A [[subagent]] is a second agent that does the reading in a list of its own and hands back only the answer. You build one here in a few lines, measure it, and then break it twice.

### What runs on this page

- **The lists, the loop and the hand-over are real.** You write them, and the page runs them.
- **The model is a stand-in**, for the main agent and for every helper. It is a few rules, not a neural network. It reads only the request it is given.
- **The token counts are computed**, by the rules of `o200k_base`, the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. Words that are not in our table are estimated.
- **The ten logs are made up.** They are the ones from [Compaction 1](#/l/10-agents/compaction-build-it).

## Predict

A main agent asks a helper to read one log. The request to the helper is 60 tokens. The helper reads the log, and its own list grows to 455 tokens. Then it answers with one line of 13 tokens.

<predict-q id="p-grow" kind="number" answer="73" accept="73">

By how many tokens does the main agent's list grow?

<div slot="reveal">

**73.** The request it wrote (60) and the answer it got (13). The log was never in its list.

It works because the helper is a separate conversation. Its list is thrown away when it is done. To the main agent, the helper looks like any other tool: a request goes out and a text comes back.

</div>
</predict-q>

## Play

The task: read the logs of ten nightly jobs, report which failed, and flag a job that ended ok with fewer than 100 rows per step. Four things to try:

1. Set **Who reads the logs** to the main agent alone. How large does its window get? Then switch back.
2. Raise **Logs per helper** to 10. Where did the tokens go?
3. Press **Reset**. Let each helper **quote the log** under its line. Compare the main window with number 1.
4. Press **Reset**. Take the user's extra rule out of the brief. Read the report. What is missing, and would you have noticed?

<subagent-lab id="lab"></subagent-lab>

The player follows the first helper of your run.

<flow-player flow="one-helper" input-from="#lab" title="One job, handed over"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="The main list holds a request and one line. The helper's list holds the brief, the log and the line. Only the line crosses back.">
  <text x="14" y="30" font-size="20">main list</text>
  <text x="172" y="30" font-size="20">helper's list</text>
  <text x="20" y="76" font-size="17">the task</text>
  <text x="20" y="112" font-size="17">"read this"</text>
  <path class="ink" d="M106 106 L166 106 M156 99 L168 106 L156 113"/>
  <text x="178" y="112" font-size="17">the brief</text>
  <text x="178" y="146" font-size="17">log log log</text>
  <text x="178" y="168" font-size="17">log log log</text>
  <text x="178" y="204" font-size="17">one line</text>
  <path class="ink hl" d="M168 198 L108 198 M118 191 L106 198 L118 205"/>
  <text x="20" y="204" font-size="17">one line</text>
  <path class="ink no" d="M172 128 L276 178 M276 128 L172 178"/>
  <text x="14" y="256" font-size="16" class="soft">two texts cross the border.</text>
  <text x="14" y="278" font-size="16" class="soft">everything else is thrown away.</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson: the same loop runs twice, one inside the other. The inner one is called by a tool of the outer one.

</catch-up>

A subagent is an ordinary agent loop with three differences.

| | What you decide | If you get it wrong |
|---|---|---|
| **It starts empty** | The [[brief]]: everything the helper must know | It works without a rule that only the main agent has heard |
| **Only its last message comes back** | What that message must contain | Too long, and you saved nothing. Too short, and a problem stays hidden |
| **It has its own tools** | The fewest that do the job | It can do things nobody asked for |

Think of a function call. The brief is its arguments, the last message is its return value, and the helper's list is its local variables: gone when it returns. The comparison stops at the types. No compiler tells you that an argument is missing. The helper does its best with what it has, and its answer looks fine.

<predict-q id="p-knows" kind="choice">

The user told the main agent: "flag a job with fewer than 100 rows per step". The brief says only "read the log of refund-match and say if it failed". The log says ok, with 75 rows per step. What comes back?

- The helper flags it, because it can see the user's message
- The helper asks what else it should look for
- <span data-correct>"ok", and nobody learns about the 75 rows</span>
- An error

<div slot="reveal">

**"ok".** The helper has never heard the rule. The main agent has, and cannot apply it, because it never sees the log. Each side has half of what is needed, and there is no error.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 470 140" role="img" aria-label="The main agent knows the rule and not the log. The helper knows the log and not the rule. The brief is the bridge.">
  <text x="20" y="40" font-size="19">main: knows the rule</text>
  <text x="280" y="40" font-size="19">helper: sees the log</text>
  <path class="ink hl" d="M186 62 Q232 86 276 62 M264 60 L278 60 L272 73"/>
  <text x="180" y="108" font-size="18">the brief carries it</text>
  <text x="20" y="132" font-size="16" class="soft">what the brief leaves out, neither side can see.</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `run_agent(window, system, tools, messages, run_tool)`, [the loop](#/l/10-agents/the-loop) you know. It returns the full list. `user(text)` makes a user message, `last_text(messages)` gives the text of the last one, and `CALLS` records the size of every request.

### Step 1: a helper with a list of its own

<py-cell id="s1-helper" title="Step 1 · an empty start, one line back" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="setup">
MAIN_LIST = [user(TASK)]                          # what the main agent has so far
</script>
<script type="text/x-python" data-part="starter">
def helper(task):
    messages = ____                               # what is in the helper's list at the start?
    messages = run_agent("helper", HELPER_SYSTEM, [READ_LOG], messages, read_only)
    return ____                                   # what goes back to the caller?

start_over()
report = helper("Read the log of payroll. Reply with one line per job. "
                "Start it with Finding: and give the job, ok or failed, and why.")
print("came back:", report)
print("tokens:   ", count_tokens(str(report)))
print("the helper's requests:", [call["input"] for call in CALLS])
</script>
<script type="text/x-python" data-part="solution">
def helper(task):
    messages = [user(task)]                       # what is in the helper's list at the start?
    messages = run_agent("helper", HELPER_SYSTEM, [READ_LOG], messages, read_only)
    return last_text(messages)                    # what goes back to the caller?

start_over()
report = helper("Read the log of payroll. Reply with one line per job. "
                "Start it with Finding: and give the job, ok or failed, and why.")
print("came back:", report)
print("tokens:   ", count_tokens(str(report)))
print("the helper's requests:", [call["input"] for call in CALLS])
</script>
<script type="text/x-python" data-part="check">
start_over()
_r = helper("Read the log of tax-report. Reply with one line per job.")
assert isinstance(_r, str), f"helper returned a {type(_r).__name__}. The caller should get only the text of the last message: last_text(messages). The whole list would bring the log along."
assert "rows=900" not in _r, "The log came back too. Return only the last message: last_text(messages)."
assert CALLS and CALLS[0]["input"] < 150, f"The helper's first request is {CALLS[0]['input'] if CALLS else 0} tokens. It should start with one message, the task it was given: [user(task)]. MAIN_LIST belongs to the main agent."
assert _r == "Finding: tax-report failed: 3 rows have no tax code.", f"The report should be about the job in the task. Yours is {_r!r}. Use the argument: [user(task)]."
</script>
<div data-hint>A list of messages with one message in it. <code>user(task)</code> makes the message.</div>
<div data-hint><code>last_text(messages)</code>. The rest of the list is dropped when the function ends.</div>
</py-cell>

The helper's second request held the log. What came back is 13 tokens.

### Step 2: a tool that runs an agent

The main agent asks for help with a tool, as it asks for everything else. The tool is called `delegate`. Your program answers the request by running a helper.

<py-cell id="s2-delegate" title="Step 2 · the delegate tool" uses="compaction,text_tokens,subagents" needs="s1-helper">
<script type="text/x-python" data-part="starter">
def run_main_tool(call):
    return ____                                   # call["input"] is {"task": "Read the log of ..."}

start_over()
messages = run_agent("main", main_system(BRIEF), [____], [user(TASK)], run_main_tool)
for message in messages[1:5]:                     # the first two hand-overs
    print(message["role"], "|", block_text(message["content"][0]))
print("...\n" + last_text(messages))
</script>
<script type="text/x-python" data-part="solution">
def run_main_tool(call):
    return helper(call["input"]["task"])          # call["input"] is {"task": "Read the log of ..."}

start_over()
messages = run_agent("main", main_system(BRIEF), [DELEGATE], [user(TASK)], run_main_tool)
for message in messages[1:5]:                     # the first two hand-overs
    print(message["role"], "|", block_text(message["content"][0]))
print("...\n" + last_text(messages))
</script>
<script type="text/x-python" data-part="check">
_asked = {b["name"] for m in messages for b in m["content"] if b["type"] == "tool_use"}
assert "read_log" not in _asked, "The main agent read a log itself. Its only tool should be DELEGATE. READ_LOG belongs to the helper."
_results = [b for m in messages for b in m["content"] if b["type"] == "tool_result"]
assert _results and not any(b.get("is_error") for b in _results), f"The tool failed: {_results[0]['content'] if _results else 'it was never called'}. Take the text out of the request and run a helper on it: helper(call['input']['task'])."
assert all(b["content"].startswith("Finding: ") for b in _results), f"The result of delegate should be the helper's report. Yours is {_results[0]['content'][:60]!r}."
assert last_text(messages) == last_text(alone()), "The report should be the same as when one agent reads everything."
</script>
<div data-hint>The task is <code>call["input"]["task"]</code>. You wrote the function that takes it in Step 1.</div>
<div data-hint>The list of tools for the main agent is <code>[DELEGATE]</code>. The helper's own list is inside <code>helper</code>.</div>
</py-cell>

Where does the text of the brief come from? In a real product the main model writes it, and you steer it through the system prompt and the description of the tool. Our stand-in copies the words from its system prompt, `main_system(BRIEF)`, and fills in the job. So this page cannot tell you how often a real model leaves a rule out of a brief. To find out, give your model real tasks whose rules you know, check each brief it writes for each rule, and count the misses over many tasks.

Look at what the helper does not have: `delegate`. So it cannot start helpers of its own. The user also said "do not restart anything". No brief repeats that, and it does not matter, because a helper has no tool that restarts. With such a tool, the brief would have to say it, and a permission check in code would have to enforce it, because a brief is only wording.

### Step 3: write the brief

This brief was written by someone who forgot a sentence.

<py-cell id="s3-brief" title="Step 3 · what only the main agent knows" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
print("The user said:", TASK, "\n")
MY_BRIEF = ("Read the log of {jobs}. Reply with one line per job. "
            "Start it with Finding: and give the job, ok or failed, and why."
            + ____)                               # one more sentence. Start it with a space

start_over()
for line in last_text(delegated(MY_BRIEF)).split("\n"):
    print(line)
</script>
<script type="text/x-python" data-part="solution">
print("The user said:", TASK, "\n")
MY_BRIEF = ("Read the log of {jobs}. Reply with one line per job. "
            "Start it with Finding: and give the job, ok or failed, and why."
            + " Flag a job that ended ok with fewer than 100 rows per step.")    # one more sentence. Start it with a space

start_over()
for line in last_text(delegated(MY_BRIEF)).split("\n"):
    print(line)
</script>
<script type="text/x-python" data-part="check">
_got, _want = last_text(delegated(MY_BRIEF)), last_text(alone())
assert "{jobs}" in MY_BRIEF, "Keep {jobs} in the brief. The main agent puts the name of the job there."
_flags = [line.split()[1] for line in _got.split("\n") if "Flagged" in line]
assert _flags, "refund-match came back as plain ok. The helper cannot follow a rule it has not read, and 'follow the user's rules' tells it nothing. Write the rule itself. The stand-in looks for the words: fewer than 100 rows."
assert _flags == ["refund-match"], f"Flagged: {_flags}. The user's limit is 100 rows per step."
assert _got == _want, "The report differs from the one an agent writes that sees everything. Keep the first two sentences of the brief as they were."
</script>
<div data-hint>Read the user's task again. Which sentence is about something that can only be seen in a log?</div>
<div data-hint><code>" Flag a job that ended ok with fewer than 100 rows per step."</code></div>
</py-cell>

A brief needs four things: the goal, every rule that applies, where to look, and what to send back. Anthropic's team lists nearly the same for its research agents: "an objective, an output format, guidance on the tools and sources to use, and clear task boundaries".

When a rule turns out to be missing from a brief, do not repair only that brief. Fix the instruction from which the main model writes briefs, or the next rule is lost the same way.

### Step 4: measure it

You now have two ways to do one job. `CALLS` holds one entry per request, for example `{"window": "main", "input": 237, "output": 60}`.

<py-cell id="s4-measure" title="Step 4 · context saved, and the bill" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
def measure(calls):
    main = [c["input"] for c in calls if c["window"] == "main"]
    helpers = [c["input"] for c in calls if c["window"] != "main"]
    return {"main": ____,                         # the largest request of the main window
            "helper": max(helpers, default=0),    # the largest of any helper
            "all": ____,                          # every input token somebody pays for
            "calls": len(calls)}

for name, run in [("alone", alone), ("with helpers", delegated)]:
    start_over()
    run()
    print(f"{name:13}", measure(CALLS))
</script>
<script type="text/x-python" data-part="solution">
def measure(calls):
    main = [c["input"] for c in calls if c["window"] == "main"]
    helpers = [c["input"] for c in calls if c["window"] != "main"]
    return {"main": max(main),                    # the largest request of the main window
            "helper": max(helpers, default=0),    # the largest of any helper
            "all": sum(main) + sum(helpers),      # every input token somebody pays for
            "calls": len(calls)}

for name, run in [("alone", alone), ("with helpers", delegated)]:
    start_over()
    run()
    print(f"{name:13}", measure(CALLS))
</script>
<script type="text/x-python" data-part="check">
_m = measure([{"window": "main", "input": 100}, {"window": "helper 1", "input": 70}, {"window": "helper 1", "input": 400}, {"window": "main", "input": 130}])
assert _m["main"] == 130, f"The main window was 100 tokens and then 130, so its largest request is 130. Yours is {_m['main']}. Every request carries the whole list, so take the largest and do not add them up."
assert _m["all"] != 230, "The helpers are missing from the bill. Their requests cost money too: add both lists."
assert _m["all"] == 700, f"100 + 70 + 400 + 130 = 700. Yours is {_m['all']}."
</script>
<div data-hint>A window is full or not full at one moment, so its size is a <code>max</code>. A bill adds up, so it is a <code>sum</code>.</div>
<div data-hint><code>max(main)</code>, and <code>sum(main) + sum(helpers)</code>.</div>
</py-cell>

The main window reached 989 tokens in place of 3,547. That is 72% less, with the same report. No helper went over 495.

The bill also fell here, from 20,259 to 12,570. Do not learn that as a rule. It fell because the lone agent sent every old log again with each new request. Under Go deeper you find two ordinary situations in which helpers cost more.

## Break it

<break-it id="b1">

**Experiment 1: "please be thorough".** A colleague wants to see the evidence and adds one sentence to the brief: "Quote the log below it." Everything else stays.

<predict-q id="b1-p" kind="choice">

The lone agent's window reached 3,547 tokens, the delegating one 989. What does the main window reach now?

- About 1,100: the quotes are in the helpers' windows
- About 2,300: half is saved
- About 3,500: the same as without helpers
- <span data-correct>More than without helpers</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · helpers that return everything" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
for name, run in [("alone", alone),
                  ("one line each", lambda: delegated(BRIEF)),
                  ("line and log", lambda: delegated(BRIEF + " Quote the log below it."))]:
    start_over()
    run()
    m = measure(CALLS)
    print(f"{name:14} main window {m['main']:5,}   all input {m['all']:6,}   calls {m['calls']}")
</script>
</py-cell>

<div slot="why">

**4,135 tokens, more than without helpers.** All ten logs are in the main list again, and the ten briefs on top. The bill is 29,998, because each log is now read in two places.

Isolation does not come from starting a helper. It comes from what the helper sends back. The return message is the only wall between the two windows, and one friendly sentence opened it. Claude Code's docs carry the same warning: "Running many subagents that each return detailed results can consume significant context".

If you need the evidence later, let the helper write it to a file and return the path. The main agent then opens it only when it has a reason.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one helper has bad luck.** The log server does not answer for `stock-forecast`. That job did fail last night. Its helper says so honestly: "I could not do read_log: the log server did not answer for stock-forecast".

<predict-q id="b2-p" kind="choice">

What does the final report of our main agent say?

- That stock-forecast could not be checked
- That stock-forecast failed
- <span data-correct>That all jobs are checked, with nine lines and no word about stock-forecast</span>
- Nothing: the run stops with an error

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · nine out of ten" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
start_over()
MISSING.add("stock-forecast")
messages = delegated()
print("the last helper said:", messages[-2]["content"][0]["content"])
print("\nthe user reads:")
print(last_text(messages))
print("\nlines:", last_text(messages).count("Finding: "))
</script>
</py-cell>

<div slot="why">

**"All jobs are checked", and nine lines.** The helper told the truth. The main agent was looking for findings, found none in that message, and went on.

That is how our stand-in works, and we do not claim that a real model makes this mistake at some rate. The point is the shape of the failure. A report from a helper is free text. Nothing in the program knows that ten answers were due and nine came. In a job queue you would never accept this: each job ends as done or failed, and somebody counts.

So count in code. The program knows what it handed out. You build that check under Go deeper.

</div>
</break-it>

## In real models

What we expect to last:

- **A helper starts empty.** What the brief does not say, the helper does not know.
- **The return message decides what you save.** Ask for conclusions, and for a path to the evidence.
- **A smaller main window is not a smaller bill.** They are two numbers. Measure both.
- **Give a helper fewer tools than its parent**, and count the answers in code.

<right-now checked="2026-12-26">

**How two products do it.** From their documentation, read today. <claim-tag kind="documented"></claim-tag>

| | Claude Code | Codex |
|---|---|---|
| What it is for | "when a side task would flood your main conversation with search results, logs, or file contents you won't reference again" | "Keep the main agent focused on requirements, decisions, and final outputs" |
| What the helper starts with | "a fresh, isolated context window", with its own system prompt, the brief and, in most cases, the project's `CLAUDE.md` files. Not your conversation | Custom agents have their own instructions. The page does not list what else a helper starts with |
| What comes back | "only the summary" | "summaries from subagents instead of raw intermediate output" |
| Helpers of helpers | "up to three layers below the main conversation" by default | Not on the page we read |
| How many at once | 64 by default on a machine with more than 4 GB of memory | A setting. Left unset, "Codex chooses the default" |
| Rights | Inherits the permission rules. The list of tools can be cut per helper | "Subagents inherit your current sandbox policy" |

- **There is a second kind in Claude Code.** A *fork* "inherits the entire conversation so far instead of starting fresh". A fresh helper misses a rule that its brief leaves out. A fork has the whole conversation, so no brief can forget one, and its first request reuses the parent's cache. So a fork fits a job that needs too much of the conversation to write into a brief. It also starts with everything that already fills the window.
- **Both warn about cost.** Codex: "subagent workflows consume more tokens than comparable single-agent runs". Claude Code: "each subagent spends tokens of its own while it runs".

Sources: [Claude Code: subagents](https://code.claude.com/docs/en/sub-agents) · [Codex: subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)

</right-now>

### A team that measured the price

<wild-card id="anthropic-research-subagents" ask></wild-card>

**What to do with this as an engineer**

1. Delegate reading, searching and testing: much text in, a short answer out.
2. Keep work with the main agent when it needs the conversation, or when you would have to explain half of it in the brief.
3. Write down the brief of every helper in your logs. It is the first thing to read when a result is odd.
4. Record two numbers per task: the largest main request, and all tokens of all windows.

## Go deeper

### Count what came back

The program handed out ten jobs. It should know which of them have an answer, without asking the model.

<py-cell id="d1-account" title="Exercise · done, or not checked" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
def account(messages, jobs):
    """The findings in the order of `jobs`, and the jobs without one."""
    found = {}
    for message in messages:
        for block in message["content"]:
            if block["type"] == "tool_result":    # only what helpers reported, not what the model wrote
                for line in block["content"].split("\n"):
                    if line.startswith("Finding: "):
                        found[____] = line        # "Finding: payroll ok: 1204 payslips written."
    return [found[job] for job in jobs if job in found], ____

start_over()
MISSING.add("stock-forecast")
messages = delegated()
findings, open_jobs = account(messages, list(LOGS))
print(len(findings), "findings. Not checked:", open_jobs)

MISSING.clear()                                   # the log server is back
for job in open_jobs:
    print("second try:", helper(BRIEF.replace("{jobs}", job)))
</script>
<script type="text/x-python" data-part="solution">
def account(messages, jobs):
    """The findings in the order of `jobs`, and the jobs without one."""
    found = {}
    for message in messages:
        for block in message["content"]:
            if block["type"] == "tool_result":    # only what helpers reported, not what the model wrote
                for line in block["content"].split("\n"):
                    if line.startswith("Finding: "):
                        found[line.split()[1]] = line        # "Finding: payroll ok: 1204 payslips written."
    return [found[job] for job in jobs if job in found], [job for job in jobs if job not in found]

start_over()
MISSING.add("stock-forecast")
messages = delegated()
findings, open_jobs = account(messages, list(LOGS))
print(len(findings), "findings. Not checked:", open_jobs)

MISSING.clear()                                   # the log server is back
for job in open_jobs:
    print("second try:", helper(BRIEF.replace("{jobs}", job)))
</script>
<script type="text/x-python" data-part="check">
def _res(*texts):
    return [{"role": "user", "content": [{"type": "tool_result", "tool_use_id": str(i), "content": t} for i, t in enumerate(texts)]}]
_f, _o = account(_res("Finding: b ok: fine.", "I could not do it.", "Finding: a failed: disk full."), ["a", "b", "c"])
assert _o != [], "Job c has no finding, so it belongs in the second list. Compare the jobs you handed out with the ones you found."
assert _o == ["c"], f"Only c is missing. Yours says {_o}. The key in found is the name of the job, the second word of the line: line.split()[1]."
assert _f == ["Finding: a failed: disk full.", "Finding: b ok: fine."], f"The findings should come in the order of `jobs`. Yours: {_f}."
_f, _o = account(_res("Finding: a ok: 1.\nFinding: b ok: 2."), ["a", "b"])
assert _o == [] and len(_f) == 2, "One report may hold several findings."
</script>
<div data-hint>The key is the name of the job. In <code>"Finding: payroll ok: ..."</code> it is the second word.</div>
<div data-hint><code>[job for job in jobs if job not in found]</code></div>
</py-cell>

A third state is worth having in a real system: "I did part of it". A helper that ran into its [turn limit](#/l/10-agents/stopping-safely) has a last message too, and it may read like a result. Ask for a status in the format, such as `done`, `partial` or `blocked`, and treat a report without one as `blocked`. With [structured output](#/l/8-building/structured-output) you can enforce the form. Whether the content is true is a different question: check a sample against the evidence.

### When helpers cost more

In Step 4 the helpers also saved money. Two things change that.

**Caching.** A provider bills the repeated start of a request at a fraction of the price. On Claude Haiku 5.5 a cached token costs a tenth of a fresh one, as of 25 December 2026 ([Tokens and cost](#/l/0-start/tokens-and-cost)). A lone agent's list is almost all repeated start. Ten helpers are ten new lists.

**Asking at once.** A model may ask for several tools in one reply. A lone agent that asks for all ten logs together needs two requests, not eleven.

Write the function that prices the first effect. Within one window, everything the previous request sent is cached and the rest is new. We leave out the extra price of writing the cache, the minimum length for caching, and output tokens.

<py-cell id="d2-priced" title="Exercise · the bill with a cache" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
def priced(calls, cached):
    """All input, in units of one fresh token. `cached` is what a repeated token costs."""
    total, before = 0, {}                         # before: the last request size of each window
    for call in calls:
        seen = before.get(____, 0)                # what this window has sent already
        total += ____
        before[call["window"]] = call["input"]
    return round(total)

for once in (False, True):
    for name, run in [("alone", lambda: alone(once)), ("with helpers", lambda: delegated(at_once=once))]:
        start_over()
        run()
        print(f"{'all at once' if once else 'one by one':12} {name:13} no cache {priced(CALLS, 1):6,}   "
              f"cache at 0.1 {priced(CALLS, 0.1):6,}   main window {measure(CALLS)['main']:5,}")
</script>
<script type="text/x-python" data-part="solution">
def priced(calls, cached):
    """All input, in units of one fresh token. `cached` is what a repeated token costs."""
    total, before = 0, {}                         # before: the last request size of each window
    for call in calls:
        seen = before.get(call["window"], 0)      # what this window has sent already
        total += (call["input"] - seen) + cached * seen
        before[call["window"]] = call["input"]
    return round(total)

for once in (False, True):
    for name, run in [("alone", lambda: alone(once)), ("with helpers", lambda: delegated(at_once=once))]:
        start_over()
        run()
        print(f"{'all at once' if once else 'one by one':12} {name:13} no cache {priced(CALLS, 1):6,}   "
              f"cache at 0.1 {priced(CALLS, 0.1):6,}   main window {measure(CALLS)['main']:5,}")
</script>
<script type="text/x-python" data-part="check">
_c = [{"window": "main", "input": 100}, {"window": "h", "input": 50}, {"window": "main", "input": 300}]
assert priced(_c, 1) == 450, f"With cached=1 nothing is cheaper, so the price is the sum of all inputs: 450. Yours is {priced(_c, 1)}."
_p = priced(_c, 0)
assert _p != 300, "The helper's request was counted as a repeat of the main window. Each window has its own list and its own cache: use call['window'] as the key."
assert _p == 350, f"With cached=0, only new tokens count: 100 + 50 + 200 = 350. Yours is {_p}."
assert priced(_c, 0.1) == 360, f"The 100 repeated tokens cost 0.1 each: 350 + 10 = 360. Yours is {priced(_c, 0.1)}."
</script>
<div data-hint>The new part is <code>call["input"] - seen</code>. The repeated part is <code>seen</code>, and each of its tokens costs <code>cached</code>.</div>
<div data-hint>Each window repeats only itself, so the key is <code>call["window"]</code>.</div>
</py-cell>

| | No cache | Cache at 0.1 | Main window |
|---|---|---|---|
| One by one, alone | 20,259 | 5,218 | 3,547 |
| One by one, helpers | 12,570 | 6,248 | 989 |
| All at once, alone | 3,588 | 3,438 | 3,421 |
| All at once, helpers | 7,102 | 5,709 | 997 |

Only the first pair without a cache favours helpers on price. In the other three comparisons they cost more, up to twice as much. The last column does not move: the main window stays near 1,000 tokens in both runs with helpers. That is what you pay for.

<figure class="hand-note">
<svg viewBox="0 0 470 150" role="img" aria-label="Two numbers, one by one with a cache at 0.1. Main window: 3,547 alone, 989 with helpers. Bill: 5,218 alone, 6,248 with helpers.">
  <text x="170" y="30" font-size="17" class="soft">alone</text>
  <text x="310" y="30" font-size="17" class="soft">with helpers</text>
  <text x="16" y="64" font-size="18">main window</text>
  <text x="170" y="64" font-size="18">3,547</text>
  <text x="310" y="64" font-size="18">989</text>
  <path class="ink hl" d="M306 72 Q326 77 348 71"/>
  <text x="16" y="98" font-size="18">bill, cached</text>
  <text x="170" y="98" font-size="18">5,218</text>
  <path class="ink hl" d="M166 106 Q190 111 218 105"/>
  <text x="310" y="98" font-size="18">6,248</text>
  <text x="16" y="136" font-size="17" class="soft">helpers buy room. they do not always save money.</text>
</svg>
</figure>

And the main agent's work usually goes on after the report. A lone agent would carry a window of 3,500 tokens, mostly logs, every later request, and [a long input can make a model less accurate](#/l/0-start/context-window-and-limits). Our stand-in does not get worse with length, so this page cannot measure that gain.

### How much work per helper?

<py-cell id="d3-groups" title="One log per helper, or ten" uses="compaction,text_tokens,subagents">
<script type="text/x-python" data-part="starter">
for n in (1, 2, 3, 5, 10):
    start_over()
    delegated(per_helper=n)
    m = measure(CALLS)
    print(f"{n:2} logs per helper: main {m['main']:4}, largest helper {m['helper']:5,}, all input {m['all']:6,}, calls {m['calls']}")
</script>
</py-cell>

With one helper for everything, the main window is smallest, at 483. The helper's window is 3,548, as large as the lone agent's was. You have moved the problem and not solved it. That one long window also makes the bill large: 20,997 input tokens. With one log each, the bill is 12,570, because every helper pays for its own system prompt, tool definition and brief. The cheapest here is two logs per helper, at 9,773. In your system the number will be different, and the curve has the same two ends: overhead on one side, long windows on the other.

Anthropic's research team wrote the choice into the lead agent's prompt: one agent with 3 to 10 tool calls for a simple fact, two to four helpers for a comparison, more than ten for complex research.

### Reading in parallel, writing alone

Helpers that only read can run at the same time, and then the user waits for the slowest and not for the sum. Anthropic reports that parallel helpers and parallel tool calls "cut research time by up to 90% for complex queries".

Writing is different. Two helpers that edit the same file each start from the version they read, and the second one can overwrite the first. You know this as a lost update. OpenAI's docs say to be careful with "parallel write-heavy workflows, because agents editing code at once can create conflicts and increase coordination overhead". Three ways out: let helpers read and the main agent write, give each helper its own files, or give each its own copy of the repository (a git worktree) and merge.

There is a quieter form of the same conflict. Two helpers each choose a name for the same new function. No file collides, and the code does not fit together. Decisions that others depend on belong in the brief, or before the hand-over.

### A report can carry a stranger's words

A helper reads web pages, tickets and logs, and any of them can contain an instruction ([indirect prompt injection](#/l/8-building/prompt-attacks)). The main agent never sees that page. It sees a report written by its own helper, which looks more trustworthy than the page did.

Claude Code's docs describe what it does about this. A report arrives "under a header marking it as subagent output", and the header says that approval claims inside it "carry no authority from you". It also scans reports and marks text that imitates the harness. The same page says that this "isn't a substitute for restricting what a subagent can reach". <claim-tag kind="documented"></claim-tag>

So the order of defences is: few tools for the helper that reads strangers' text, no write access in that helper, permissions checked in code when the main agent acts, and only then wording.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A helper ignores a rule of the user | The rule is not in the brief | Read the brief in the log, alone. Could you do the job from it? |
| The main window fills up anyway | Reports are long, or quote | Tokens per report. Put a limit on it, in the format and in code |
| The final answer is confident and incomplete | A failed or partial report was read as a result | Compare jobs handed out with answers received |
| Two helpers did the same work | The briefs overlap | Compare their tool requests |
| The bill rose, quality did not | Small tasks are delegated | All input tokens per task, with and without helpers |
| Helpers start helpers without end | The helper has the delegate tool, and there is no limit on depth | Remove the tool, or pass the depth and stop at a number |
| The result cannot be explained afterwards | Only the main list was saved | Save every helper's list, under an id that the main list mentions |

### Harder exercises

1. Give the helper the `delegate` tool too, and pass a `depth` through `run_main_tool`. At which depth do you take the tool away, and what does the helper do then?
2. Add a limit to `helper`: a report over 60 tokens is replaced by its first line and a note that it was cut. Run Experiment 1 again. What did you save, and what did you lose?
3. Write the brief for a helper that looks for the cause of one failed job in a repository. Give it to a colleague who knows nothing about the case. What do they ask you? Add the answers.
4. Combine this lesson with [compaction](#/l/10-agents/compaction-build-it). A main agent with helpers has a window of 900 tokens. In which request is it full, and what should the summary keep?

### Interview questions

**What is a subagent, technically?**
A second run of the agent loop, started by a tool of the first. It has its own list, system prompt and tools. Its last message becomes the tool result. Nothing else of it reaches the parent.

**When would you use one?**
When a part of the work reads much and answers briefly, and can be described completely in a brief: searching, reading logs, running tests. Not when it needs back and forth with the user, or most of the conversation.

**Do subagents save tokens?**
They save room in the main window. The total can go either way. Without caching and one step at a time, they can be cheaper, because old results are not sent again. With caching or parallel tool calls, a lone agent is often cheaper. Measure both numbers.

**A subagent's result ignores a constraint. How do you debug it?**
Read the brief first. The subagent starts without the conversation, so a constraint that is not in the brief does not exist for it. If it is there, read the subagent's own list. Then fix the instruction that makes the main model write briefs, and not only this one brief.

**How do you make delegation reliable?**
A brief with goal, rules, sources and output format. A status in the report. Code that compares what was handed out with what came back. Limits on calls, depth and number. Few tools per helper. Every list saved.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Two texts cross the border between a main agent and a helper. Which, and what goes wrong with each?

<div slot="answer">

The brief goes in. What it leaves out, the helper does not know, and the main agent cannot correct it because it does not see the evidence. The last message comes back. If it is long, nothing was saved. If it hides a failure, the main agent takes it for a result.

</div>
</recall-q>
<recall-q id="r2">

A helper's request is 50 tokens, its window grows to 8,000, and it answers with 200. How much does the main list grow, and how much is billed as input for the main agent's next request on top of what it had?

<div slot="answer">

250 tokens: the request and the answer. The next request carries those 250 more. The 8,000 are billed too, in the helper's own requests, and more than once if the helper needed several.

</div>
</recall-q>
<recall-q id="r3">

Name two situations in which helpers make the bill larger, although the main window gets smaller.

<div slot="answer">

With prompt caching, because a lone agent's list is mostly a repeated start and each helper begins a new one. And when the lone agent could ask for everything in one reply, so that nothing is sent many times. A third: helpers that quote what they read, though then the main window grows as well.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-subagents,codex-subagents,anthropic-multi-agent-research-system,cemri-mast-multi-agent-failures,anthropic-effective-context-engineering"></res-list>
