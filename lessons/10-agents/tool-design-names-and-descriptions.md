---
id: 10-agents/tool-design-names-and-descriptions
title: Tools 1: names and descriptions
build: A test of tool choice. 20 requests with the tool each one should get, a chooser to run them on, and two rewritten definitions, compared request by request so that you also see what the rewrite broke.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics", "agent-loop", "json-schema"]
widget: tool-design-names-and-descriptions
sources:
  - Anthropic, Writing effective tools for AI agents — with agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 2025-09-11
  - Anthropic, Define tools | https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools | opened 2026-12-26
  - Anthropic, Tool search tool | https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool | opened 2026-12-26
  - Anthropic, Introducing advanced tool use on the Claude Developer Platform | https://www.anthropic.com/engineering/advanced-tool-use | 2025-11-24
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - OpenAI, Function calling | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-26
---

An [[agent]] picks its next step by picking a tool. It has never seen your code. It has a name and a few sentences, and it chooses from those. When they are vague, the wrong function runs, and no exception tells you.

[Tool calling](#/l/8-building/tool-calling) built the code that receives a request, and [The loop](#/l/10-agents/the-loop) built the agent around it. This lesson is about the step before both: which tool gets asked for. You will measure it over 20 requests, rewrite two bad definitions, and measure again.

### What runs on this page

- **The chooser is a stand-in, not a model.** We call it the **word matcher**. It counts the words a request shares with each tool's name and description, and picks the tool with the most. You write it yourself in step 1.
- **Its scores say nothing about Claude or GPT.** A model reads meaning, so it can do better than word counting on a vague description, and it can fail in ways that counting cannot. What carries over is the method: the task list, the comparison, the traps.
- **What real models do** comes from the vendors' own pages, opened on 26 December 2026, and is marked as such.
- **One optional cell**, under "In real models", runs the same 20 requests on a real model with your key. We had no key and have not run it on one.

## Predict

A small shop's support agent has six tools, written by three teams. Here are three of them.

| Name | Description | What it really does |
|---|---|---|
| `get_data` | Gets data for an id. | Says where an order's parcel is |
| `list_orders` | List the orders of a customer. | What it says |
| `search` | Search for information. | Searches the shop's help articles |

<predict-q id="p-where" kind="choice">

A customer asks: "Where is order 4471?" The word matcher counts shared words. Which tool does it pick?

- `get_data`, because that is the right one
- <span data-correct>`list_orders`, because it mentions orders</span>
- `search`, because "where" is a search
- None: it reports an error

<div slot="reveal">

**`list_orders`.** The only word of the request that carries meaning is "order". `get_data` never says it, so it scores 0. The tool that does the job has said nothing about the job.

Nothing crashes. `list_orders` runs, returns something, and the agent carries on with the wrong facts. A model might guess better than the word matcher here. It would still be guessing.

</div>
</predict-q>

The other three are described well:

| Name | Description |
|---|---|
| `refund_order` | Refund an order. The money goes back to the card that paid. This cannot be undone. |
| `get_invoice` | Get the invoice for an order as a PDF link, for tax or expenses. |
| `update_address` | Change the delivery address of an order that has not left the warehouse. |

## Play

All six tools are in the box. The number at the top counts how many of the 20 requests get the right tool. Three things to try:

1. Read the list of misses. Which two tools are never chosen when they should be?
2. Open `get_data` and rewrite its description. Say what it returns and when to use it. Watch the number.
3. Press **Load the repaired set**. Which requests are still wrong?

<tool-picker id="picker"></tool-picker>

The player shows the request you selected, one step at a time.

<flow-player flow="tool-choice" input-from="#picker" title="From a request to a choice, by counting words"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 268" role="img" aria-label="The model sees three things about a tool: its name, its description and its schema. It never sees the code, the wiki page or what the team knows.">
  <text x="14" y="30" font-size="20">what the model sees</text>
  <text x="28" y="62" font-size="18">name</text>
  <text x="28" y="88" font-size="18">description</text>
  <text x="28" y="114" font-size="18">schema</text>
  <path class="ink hl" d="M16 126 Q90 132 176 125"/>
  <text x="14" y="166" font-size="20">what it never sees</text>
  <text x="28" y="196" font-size="18">your code</text>
  <text x="28" y="222" font-size="18">the team's wiki</text>
  <text x="28" y="248" font-size="18">"everyone knows that"</text>
  <path class="ink no" d="M20 191 L112 188 M20 217 L150 214 M20 243 L200 240"/>
</svg>
</figure>

<catch-up id="tool-calling-basics">

In this lesson: the definitions of all six tools go out with every request, and the model answers with the name of one of them, or with plain text.

</catch-up>

A [[tool definition|tool-definition]] is the only thing the model knows about your tool. A wiki page or a docstring counts only if its text is copied into that definition. `get_data` made sense to the team that wrote it, because they knew what the data was. The model does not.

You know this from public APIs: a badly named endpoint gets misused. The comparison stops at who reads it. A developer reads your docs once, tries a call, and asks a colleague. A model reads them on every request, and cannot ask your team anything.

A useful description answers four questions. This is Anthropic's documented advice in our words, applied to `get_data`:

| Question | For this tool |
|---|---|
| What does it do? | Get the delivery status of one order |
| What comes back? | Where the parcel is, whether it has shipped, the arrival date |
| When should it be used? | When someone asks where a package is, or says it is late |
| What is it not for? | A customer's list of orders. That is another tool |

The name does the same job in two words. `track_order` says more than `get_data`.

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="The vague name get_data with the description Gets data for an id is crossed out. track_order with a description that says what, what comes back, and when, replaces it.">
  <text x="12" y="34" font-size="20">get_data: "Gets data for an id."</text>
  <path class="ink no" d="M8 29 L300 23"/>
  <path class="ink" d="M40 46 L40 70 M33 61 L40 72 L47 61"/>
  <text x="12" y="102" font-size="21">track_order: what it does</text>
  <text x="142" y="128" font-size="19">+ what comes back</text>
  <text x="142" y="154" font-size="19">+ when to use it</text>
  <path class="ink hl" d="M10 109 Q58 114 112 108"/>
</svg>
</figure>

But a better text is a guess until you test it. So you need requests with a known right answer.

<predict-q id="p-tasks" kind="choice">

You collect 20 real requests and write the right tool beside each. Which kind of request is easiest to forget?

- Requests with an order number in them
- Long requests
- <span data-correct>Requests that need no tool at all</span>
- Requests for the most used tool

<div slot="reveal">

**Requests that need no tool.** "Good morning" should call nothing. A set without such requests cannot see an agent that calls a tool for everything. OpenAI's guide asks for them by name: "Include requests that need no function calls." Our 20 hold two.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `TOOLS`, `TASKS` (the 20 requests) and `words(text)`, which lowercases a text, drops common words and numbers, and cuts endings, so "orders" becomes "order". Each tool has a **job**, our own label for what it really does, such as `"status"`. The job is never sent to a model. It lets us rename a tool and still know which one it is.

### Step 1: the word matcher

Write the stand-in, so that you know exactly how simple it is.

<py-cell id="s1-matcher" title="Step 1 · choose by shared words" uses="tool_choice">
<script type="text/x-python" data-part="starter">
def scores(request, tools):
    asked = words(request)                       # a set of words
    return {job: ____                            # how many words do the two sets share?
            for job, tool in tools.items()}      # tool_words(tool) is the set for name + description

def choose(request, tools):
    counts = scores(request, tools)
    best = max(counts, key=counts.get)           # on a tie, the first tool in the list
    return ____                                  # best, but None when nothing matched at all

for request in ["Where is order 4471?", "Refund order 4471, the lamp arrived broken", "Track parcel 2210"]:
    print(request, words(request))
    print("  ", scores(request, TOOLS), "->", choose(request, TOOLS))
</script>
<script type="text/x-python" data-part="solution">
def scores(request, tools):
    asked = words(request)                       # a set of words
    return {job: len(asked & tool_words(tool))   # how many words do the two sets share?
            for job, tool in tools.items()}      # tool_words(tool) is the set for name + description

def choose(request, tools):
    counts = scores(request, tools)
    best = max(counts, key=counts.get)           # on a tie, the first tool in the list
    return best if counts[best] > 0 else None    # best, but None when nothing matched at all

for request in ["Where is order 4471?", "Refund order 4471, the lamp arrived broken", "Track parcel 2210"]:
    print(request, words(request))
    print("  ", scores(request, TOOLS), "->", choose(request, TOOLS))
</script>
<script type="text/x-python" data-part="check">
_s = scores("Refund order 4471, the lamp arrived broken", TOOLS)
assert all(isinstance(v, int) for v in _s.values()), f"A score should be a number. Yours is {list(_s.values())[0]!r}. Take the length of the shared set: len(asked & tool_words(tool))."
assert _s["refund"] == 2, f"The request shares two words with refund_order, 'refund' and 'order', so its score is 2. Yours is {_s['refund']}. Use & (in both sets), not | (in either set)."
assert _s["status"] == 0, f"get_data shares no word with this request, so its score is 0. Yours is {_s['status']}."
assert choose("Refund order 4471, the lamp arrived broken", TOOLS) == "refund", "The highest score belongs to refund, so choose should return 'refund'."
assert choose("Track parcel 2210", TOOLS) is None, f"No tool shares a word with 'Track parcel 2210', so choose should return None. Yours returned {choose('Track parcel 2210', TOOLS)!r}. max() always finds something, even when every score is 0. Return best only if counts[best] > 0."
assert choose("Good morning", TOOLS) is None, "A greeting should choose no tool."
</script>
<div data-hint><code>asked &amp; tool_words(tool)</code> is the set of words in both. Its <code>len</code> is the score.</div>
<div data-hint>The second gap: <code>best if counts[best] &gt; 0 else None</code>.</div>
</py-cell>

"Where is order 4471?" is a four-way tie at 1 between the tools that say "order". The first in the list wins. That is how the wrong tool got picked in Predict. "Track parcel 2210" shares no word with any tool, so none is chosen, and the agent would answer without looking anything up. In both cases no exception is raised, and the customer gets an answer that is not based on where the parcel is.

### Step 2: score all 20

One request tells you little. Run them all, and keep a row for each.

<py-cell id="s2-score" title="Step 2 · the score, and the misses" uses="tool_choice">
<script type="text/x-python" data-part="starter">
def run_tasks(tools, tasks=TASKS, pick=choose):
    return [{"request": request, "want": want, "got": ____}      # what does the chooser pick?
            for request, want in tasks]

def score(rows):
    return ____                                                  # how many rows got what they want?

rows = run_tasks(TOOLS)
show(rows, TOOLS)                # given: prints your score and every miss
</script>
<script type="text/x-python" data-part="solution">
def run_tasks(tools, tasks=TASKS, pick=choose):
    return [{"request": request, "want": want, "got": pick(request, tools)}      # what does the chooser pick?
            for request, want in tasks]

def score(rows):
    return sum(row["want"] == row["got"] for row in rows)        # how many rows got what they want?

rows = run_tasks(TOOLS)
show(rows, TOOLS)                # given: prints your score and every miss
</script>
<script type="text/x-python" data-part="check">
_r = run_tasks(TOOLS)
assert len(_r) == 20, f"There are 20 tasks, so there should be 20 rows. You have {len(_r)}."
assert _r[0]["got"] == "history", f"For 'Where is order 4471?' the word matcher picks the job 'history'. Your row says {_r[0]['got']!r}. Call pick(request, tools)."
assert run_tasks(TOOLS, pick=lambda request, tools: "help")[0]["got"] == "help", "run_tasks must use its own `pick` argument, not call choose directly. Later you will pass another chooser."
assert not isinstance(score(_r), (list, bool)), "score should be one number, not a list."
assert score(_r) == 11, f"11 of the 20 rows have want equal to got. Yours counts {score(_r)}. A row where both are None is right too: nothing was needed and nothing was chosen."
assert score([{"want": None, "got": None}, {"want": "help", "got": None}]) == 1, "want None and got None is a correct row. Compare the two values with ==, and do not test whether got is filled in."
</script>
<div data-hint>The first gap calls the chooser: <code>pick(request, tools)</code>.</div>
<div data-hint>True counts as 1 in a sum: <code>sum(row["want"] == row["got"] for row in rows)</code>.</div>
</py-cell>

**11 of 20.** The number tells you there is a problem. The misses tell you where: all nine belong to two tools, `get_data` and `search`. Five times `get_data` was wanted, and it was never chosen.

### Step 3: rewrite one description

Change one thing: the description of `get_data`. Leave its name alone, so you know what caused the difference. The facts are in the table under The idea. Write at least three sentences.

<py-cell id="s3-describe" title="Step 3 · one description" uses="tool_choice">
<script type="text/x-python" data-part="starter">
description = "____"           # what it does. What comes back. When to use it.

tools = fresh_tools()          # a copy of TOOLS
tools["status"]["description"] = description

before, after = run_tasks(TOOLS), run_tasks(tools)
show(after, tools)
fixed, broken = compare(before, after)      # given: request by request
print("fixed: ", len(fixed))
print("broken:", broken)
</script>
<script type="text/x-python" data-part="solution">
description = ("Get the delivery status of one order. Returns where the parcel is now, whether it has shipped, and the date "
               "it should arrive. Use it when a customer asks where a package is, wants to track it, or says it is late.")

tools = fresh_tools()          # a copy of TOOLS
tools["status"]["description"] = description

before, after = run_tasks(TOOLS), run_tasks(tools)
show(after, tools)
fixed, broken = compare(before, after)      # given: request by request
print("fixed: ", len(fixed))
print("broken:", broken)
</script>
<script type="text/x-python" data-part="check">
import re as _re
_t = fresh_tools()
_t["status"]["description"] = description
_rows = run_tasks(_t)
_n = len([s for s in _re.split(r"[.!?]+", description) if s.strip()])
assert description != "____", "Write the description between the quotes: what the tool does, what comes back, and when to use it."
assert _n >= 3, f"Your description has {_n} sentence(s). Anthropic's docs ask for at least 3 to 4. Say what it does, what comes back, and when to use it."
_missed = [r["request"] for r in _rows if r["want"] == "status" and r["got"] != "status"]
assert not _missed, f"Still not chosen for: {_missed}. Which words would a customer use there? Think of parcel, shipped, arrive, track. Say them where they are true."
_stolen = [r["request"] for r in _rows if r["got"] == "status" and r["want"] in ("refund", "invoice", "address")]
assert not _stolen, f"Your description now also wins these requests, which belong to another tool: {_stolen}. Describe only what this tool does. A word such as refund, invoice or address in it counts as a match."
assert score(_rows) >= 15, f"With all five delivery requests repaired the score should reach at least 15. Yours is {score(_rows)}."
</script>
<div data-hint>Start with "Get the delivery status of one order." Then "Returns …" with the three facts from the table.</div>
<div data-hint>The third sentence starts with "Use it when …" and lists what customers say: a package that is late, a parcel to track.</div>
</py-cell>

Our version scores **15 of 20**: five fixed, one broken. "Which orders did customer 88 place this year?" used to go to `list_orders`. Our text says "when a customer asks", so now both tools share "customer" and "order" with it, and `get_data` comes first in the list.

A definition is not read alone. It competes with the others. That is why you run the whole set after every change, as you would run every test and not only the one you repaired.

### Step 4: the other tool, and the names

Now repair `search`, which searches help articles about returns policy, warranty, opening hours, delivery days and care of the lamps. Give both tools a name that says what they do. The API allows letters, digits, `_` and `-` in a name.

<py-cell id="s4-names" title="Step 4 · a name and a description" uses="tool_choice">
<script type="text/x-python" data-part="starter">
tools = fresh_tools()
tools["status"] = {"name": "____", "description": GOOD_STATUS}      # our text from step 3
tools["help"] = {
    "name": "____",                                                 # two or more words
    "description": "____",
}

after = run_tasks(tools)
show(after, tools)
fixed, broken = compare(run_tasks(TOOLS), after)
print("since the start: fixed", len(fixed), " broken", len(broken))
</script>
<script type="text/x-python" data-part="solution">
tools = fresh_tools()
tools["status"] = {"name": "track_order", "description": GOOD_STATUS}      # our text from step 3
tools["help"] = {
    "name": "search_help_articles",                                        # two or more words
    "description": ("Search the shop's help articles. They cover the returns policy, warranty, opening hours, delivery days and "
                    "prices, and how to clean or repair a lamp. Use it for a question about the shop or a product in general."),
}

after = run_tasks(tools)
show(after, tools)
fixed, broken = compare(run_tasks(TOOLS), after)
print("since the start: fixed", len(fixed), " broken", len(broken))
</script>
<script type="text/x-python" data-part="check">
import re as _re
for _job in ("status", "help"):
    _name = tools[_job]["name"]
    assert _name != "____", f"Give the tool for {_job} a name."
    assert _re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", _name), f"{_name!r} is not allowed as a name. Use only letters, digits, _ and -, with no spaces, up to 128 characters."
    assert len([w for w in _re.split(r"[_-]", _name) if w]) >= 2, f"{_name!r} is one word. Say what is done and to what, for example search_help_articles."
    assert _name not in ("get_data", "search"), f"{_name!r} is the old name. It says nothing about what the tool works on."
assert len({t["name"] for t in tools.values()}) == 6, "Two tools have the same name. Each needs its own."
assert "____" not in tools["help"]["description"], "Write the description of the help tool."
_rows = run_tasks(tools)
_missed = [r["request"] for r in _rows if r["want"] == "help" and r["got"] != "help"]
assert len(_missed) <= 1, f"The help tool is still not chosen for {_missed}. Say which subjects the articles cover: returns policy, warranty, opening hours, delivery, cleaning."
_stolen = [r["request"] for r in _rows if r["got"] == "help" and r["want"] != "help"]
assert not _stolen, f"The help tool now also wins {_stolen}. Those belong elsewhere. Leave out words about one particular order."
assert score(_rows) >= 18, f"The score should reach at least 18. Yours is {score(_rows)}."
</script>
<div data-hint>For the help tool, name the subjects: returns policy, warranty, opening hours, delivery days, how to clean a lamp.</div>
<div data-hint>Names that work: <code>track_order</code> and <code>search_help_articles</code>.</div>
</py-cell>

**11, then 15, then 18 of 20.** Eight requests repaired since the start, one broken. No code of any tool changed. For this chooser, words were the whole problem.

## Break it

<break-it id="b1">

**Experiment 1: say what the tool is not for.** Both vendors advise saying when not to use a tool. So we add one sentence to `track_order`: "Do not use it to refund an order, to get an invoice or to change the delivery address."

<predict-q id="b1-p" kind="choice">

The word matcher had 18 of 20. What happens to its score?

- It goes up: the boundary is clearer
- It stays at 18
- <span data-correct>It goes down</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one honest sentence" uses="tool_choice">
<script type="text/x-python" data-part="starter">
tools = fixed_tools()
before = run_tasks(tools)
tools["status"]["description"] += BOUNDARY
print(tools["status"]["description"])
print()
after = run_tasks(tools)
print("before:", score(before))
show(after, tools)
</script>
</py-cell>

<div slot="why">

**Down, from 18 to 13.** The word matcher cannot read "not". The sentence put refund, invoice and address into the text of `track_order`, and each one now counts as a match.

This is a limit of the stand-in, and the reason it cannot be your test. Anthropic's docs ask for "When it should be used (and when it shouldn't)". The advice is for readers of meaning. Judged by the word matcher, you would throw good advice away.

So measure on the thing you ship. A cheap stand-in is good for testing your test code. The score that decides must come from your model.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: another team adds a tool.** `find_records` can "find any record in the shop: orders, customers, refunds, invoices, addresses, parcels, products and help articles". You change nothing in your six definitions. With `find_records` first in the list, the score falls from 18 to 13.

<predict-q id="b2-p" kind="number" answer="18">

Now `find_records` is moved to the end of the list. How many of the 20 are right?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · first in the list, then last" uses="tool_choice">
<script type="text/x-python" data-part="starter">
ours = fixed_tools()
first = {"records": FIND_RECORDS, **ours}
last = {**ours, "records": FIND_RECORDS}

for label, tools in [("ours alone", ours), ("added first", first), ("added last", last)]:
    rows = run_tasks(tools)
    print(f"{label:12} {score(rows)} of 20   find_records chosen {sum(r['got'] == 'records' for r in rows)} times")

print(scores("Where is order 4471?", first))
</script>
</py-cell>

<div slot="why">

**18.** On six requests `find_records` ties for the best score, and with the word matcher the first in the list wins a tie. The order of a list decided whether customers got the right answer.

We make no claim that a model breaks ties by position. The part that carries over is documented. Anthropic writes: "When tools overlap in function or have a vague purpose, agents can get confused about which ones to use." A broad tool overlaps with all of yours. The repair is to give it a purpose of its own or to leave it out, not to reorder the list.

It also shows who can break your agent: anyone who adds a tool. Run the 20 requests when the list changes, not only when your own text does.

</div>
</break-it>

## In real models

What we expect to last, from the vendors' pages:

- **The description is part of the prompt, and it matters most.** Anthropic calls detailed descriptions "by far the most important factor in tool performance". OpenAI gives a test: "Can an intern/human correctly use the function given nothing but what you gave the model?"
- **Similar names are a known failure.** Anthropic writes that "The most common failures are wrong tool selection and incorrect parameters, especially when tools have similar names like `notification-send-user` vs. `notification-send-channel`."
- **More tools make choosing harder.** Both vendors advise a small set at the start and offer a search for the rest.
- **Test it.** Both tell you to measure tool choice on your own requests.

<right-now checked="2026-12-26">

**What each vendor asks for**, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI |
|---|---|---|
| Length | "at least 3–4 sentences for each tool description, more if the tool is complex" | "clear and detailed"; if you hit token limits, "shortening descriptions where possible" |
| When not to use it | In the description | "Use the system prompt to describe when (and when not) to use each function." |
| Many services | A prefix in the name: `github_list_prs`, `slack_send_message` | A [[namespace|tool-namespace]]: a named group around the tools, such as `crm` or `billing` |
| Merging tools | "Consolidate related operations into fewer tools", with an `action` parameter | "Combine functions that are always called in sequence." |
| How many | Picking the right tool "degrades once you exceed 30–50 available tools" | "Aim for fewer than 20 functions available at the start of a turn", "just a soft suggestion" |
| Allowed names | `^[a-zA-Z0-9_-]{1,128}$` | Not on the page we read |
| Examples | `input_examples`, for complex inputs | Include them, but they "may hurt performance for reasoning models" |

Sources: [Anthropic: define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) · [Anthropic: tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) · [Anthropic: advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use) · [OpenAI: function calling](https://developers.openai.com/api/docs/guides/function-calling)

</right-now>

### The same 20 requests on a real model

This cell is optional. It passes another chooser to `run_tasks`: one that sends the request and the six definitions to a model and returns the first tool it asks for. No tool runs.

<right-now checked="2026-12-26">

**What this cell costs with a key.** 40 calls to the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`, both listed at $0.10 per million input tokens and $0.50 per million output tokens. Each call carries about 480 tokens of definitions by our estimate, 286 that Anthropic adds when tools are used, and the request. If every reply used all 1,024 output tokens it may use, the run would cost about $0.024 (our arithmetic: 40 × (788 × $0.10 + 1,024 × $0.50) ÷ 1,000,000). It is the only cell here that can spend money. Use a personal key with a spending limit.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-live" title="20 requests, before and after" uses="tool_choice" llm>
<script type="text/x-python" data-part="starter">
answered_by = set()

def ask_model(request, tools):
    reply = chat([{"role": "user", "content": request}], tools=definitions(tools))
    answered_by.add(reply["model"])
    if not reply["tool_calls"]:
        return None
    job_of = {tool["name"]: job for job, tool in tools.items()}
    return job_of.get(reply["tool_calls"][0]["name"])      # the first tool it asked for

try:
    for label, tools in [("BEFORE", fresh_tools()), ("AFTER", fixed_tools())]:
        print(label, end="  ")
        show(run_tasks(tools, pick=ask_model), tools)
except LLMError as e:
    print("stopped:", e.kind, e.message)
print("answered by:", *answered_by)
</script>
</py-cell>

Without a key, this cell is answered by the course's general [[stand-in]], not by your word matcher. It matches words too, with a few extra rules, so it is no evidence about models either: it gets 15 of 20 before and 19 after.

With a key, expect a different picture, and read the misses before the number. A model may ask for a tool and explain itself, ask the customer a question back, or choose a route you did not think of. That last one may be right: Anthropic warns to "avoid overspecifying" the expected tools, because there can be "multiple valid paths".

### One team that found a bug in the words

<wild-card id="anthropic-web-search-year" ask></wild-card>

**What to do with this as an engineer**

1. Write each description for someone who has never seen your system: what, what comes back, when, when not.
2. Keep a list of real requests with the right tool beside each, some of them needing no tool.
3. Compare request by request after every change, and look at what broke.
4. Run the list when anyone adds a tool, and when you change the model.
5. Decide on your model's score, never on a stand-in's.

## Go deeper

### What the choice is made of

The vendors put your definitions into the prompt. Anthropic's docs show the template: a system prompt with the line "Here are the functions available in JSONSchema format", followed by your definitions. OpenAI says functions "are injected into the system message in a syntax the model has been trained on". <claim-tag kind="documented"></claim-tag>

So there is no router inside, and no lookup table. The model continues a text that contains your six definitions and the customer's request, and what it writes next is a tool's name or an answer. [An agent in 40 lines](#/l/0-start/agent-loop-in-40-lines~how-the-model-decides) shows that step.

Two things follow. A change in any definition changes the input to every choice, not only to the choices that involve that tool. And the choice can differ between two runs of the same request, which the word matcher never does. For a model, run each request several times and record how often it is right.

### What to write, part by part

**The first sentence** should separate the tool from its neighbours. "Get the delivery status of one order" already excludes a customer's list of orders, because it says "one" and "delivery status".

**What comes back** is often left out, and it is what lets a model plan. If `track_order` returns an arrival date, no second tool is needed for "when".

**When to use it** should use the customer's words. Your team says "fulfilment state". The customer says "my package has not turned up".

**When not to use it** should name the neighbour: "For a customer's list of orders, use `list_orders`." A ban without an alternative leaves the model with nothing to do instead.

**What only insiders know** has to be written down. Anthropic lists "specialized query formats, definitions of niche terminology, relationships between underlying resources", and compares the reader with "a new hire on your team".

<figure class="hand-note">
<svg viewBox="0 0 450 176" role="img" aria-label="Three neighbouring tools as three regions with borders: one order now, one customer's orders, and the shop in general. A request should land in exactly one.">
  <path class="ink" d="M14 24 L140 24 L140 92 L14 92 Z"/>
  <path class="ink" d="M158 24 L284 24 L284 92 L158 92 Z"/>
  <path class="ink" d="M302 24 L436 24 L436 92 L302 92 Z"/>
  <text x="26" y="54" font-size="17">one order,</text>
  <text x="26" y="78" font-size="17">now</text>
  <text x="170" y="54" font-size="17">one customer,</text>
  <text x="170" y="78" font-size="17">all orders</text>
  <text x="314" y="54" font-size="17">the shop,</text>
  <text x="314" y="78" font-size="17">in general</text>
  <path class="ink hl" d="M149 18 L149 100 M293 18 L293 100"/>
  <text x="14" y="136" font-size="19">describe the border, not only the middle</text>
  <text x="14" y="164" font-size="16" class="soft">a request should fall into one box</text>
</svg>
</figure>

### Names

A name is read in every definition, in every request to run the tool, and in every log line.

- **Verb and object**: `track_order`, `search_help_articles`. One verb per meaning across the whole set. If `get_`, `fetch_` and `read_` all appear, a reader looks for a difference that is not there.
- **A prefix per service** when several systems meet. `asana_search` and `jira_search` can live side by side, and two tools called `search` cannot. Anthropic reports that a prefix against a suffix had "non-trivial effects" in its own evaluations and that "Effects vary by LLM", and advises choosing by your own test.
- **A rename is a breaking change.** Permission rules, dashboards, saved conversations and system prompts may all hold the old name. Search for it before you ship. The description can change without any of that, so change it first.

### Exercise: which misses are dangerous

Two misses can cost very different amounts. A wrong lookup wastes a call. A wrong `refund_order` sends money. `WRITES` holds the jobs that change something: `refund` and `address`.

This exercise scores all 30 requests we wrote: the 20, and the ten in `FRESH` that were kept aside. We use `FRESH` only now, after the rewriting is finished.

<py-cell id="d1-risky" title="Exercise · a gate that looks at the kind of miss" uses="tool_choice">
<script type="text/x-python" data-part="starter">
def risky(rows):
    """Requests where a tool that CHANGES something was chosen and was not wanted."""
    return [row["request"] for row in rows if ____]

def may_ship(before, after):
    """No request may break, and no risky miss may be there."""
    fixed, broken = compare(before, after)
    return ____

everything = TASKS + FRESH
before, after = run_tasks(TOOLS, everything), run_tasks(fixed_tools(), everything)
print("score:", score(before), "->", score(after), "of", len(everything))
print("risky before:", risky(before))
print("risky after: ", risky(after))
print("broken:      ", compare(before, after)[1])
print("may ship:    ", may_ship(before, after))
</script>
<script type="text/x-python" data-part="solution">
def risky(rows):
    """Requests where a tool that CHANGES something was chosen and was not wanted."""
    return [row["request"] for row in rows if row["got"] in WRITES and row["got"] != row["want"]]

def may_ship(before, after):
    """No request may break, and no risky miss may be there."""
    fixed, broken = compare(before, after)
    return not broken and not risky(after)

everything = TASKS + FRESH
before, after = run_tasks(TOOLS, everything), run_tasks(fixed_tools(), everything)
print("score:", score(before), "->", score(after), "of", len(everything))
print("risky before:", risky(before))
print("risky after: ", risky(after))
print("broken:      ", compare(before, after)[1])
print("may ship:    ", may_ship(before, after))
</script>
<script type="text/x-python" data-part="check">
_ok = {"request": "a", "want": "refund", "got": "refund"}
_bad = {"request": "b", "want": "refund", "got": "address"}
_read = {"request": "c", "want": "refund", "got": "history"}
_none = {"request": "d", "want": None, "got": "refund"}
assert risky([_ok]) == [], "A refund that was wanted is not a miss. Also test that got differs from want."
assert risky([_bad]) == ["b"], "address was chosen where refund was wanted. address changes something, so this miss is risky. Test what was GOT, not only what was wanted."
assert risky([_read]) == [], "history only reads. A refund request sent to it is a miss, but nothing was changed. Test row['got'] in WRITES, not row['want']."
assert risky([_none]) == ["d"], "No tool was wanted and a refund was chosen. That is the most risky row of all. A test that skips rows where want is None would miss it."
assert may_ship([_read], [_ok]) is True, "One request fixed, none broken, nothing risky: this may ship. may_ship should return True."
assert may_ship([_ok], [_read]) is False, "A request that was right before is wrong now, so this may not ship."
assert may_ship([_read], [_bad]) is False, "Nothing was broken here, because it was already wrong. But the miss is now a risky one, so it may not ship. Ask risky(after) too."
</script>
<div data-hint>A risky row has two properties: <code>row["got"] in WRITES</code>, and got is not what was wanted.</div>
<div data-hint><code>not broken and not risky(after)</code>. An empty list is false in Python, so <code>not []</code> is <code>True</code>.</div>
</py-cell>

The score rose from 15 to 25 of 30, and the gate still says no, for two reasons. Two requests about a customer's orders broke. And "Did order 1200 leave the warehouse?" goes to `update_address`, whose description contains the words "left the warehouse". A question about a parcel would open the tool that changes where it goes.

A rising average hid that. Whatever chooses your tools, a wrong write needs a second defence that does not depend on words: the approval gate from [Tool calling](#/l/8-building/tool-calling~a-gate-for-tools-that-change-things).

### Exercise: a perfect score that means nothing

Two of the 20 still fail with the repaired set. You could paste words from those two requests into the descriptions. Write the function that shows whether that taught the chooser anything.

<py-cell id="d2-fresh" title="Exercise · gain on seen and on fresh requests" uses="tool_choice">
<script type="text/x-python" data-part="starter">
def gains(before, after):
    """How many more requests are right: on the 20 we tuned on, and on the 10 we did not look at."""
    seen = ____
    fresh = ____
    return seen, fresh

def looks_tuned(before, after):
    """True when the seen requests gained and the fresh ones did not."""
    seen, fresh = gains(before, after)
    return ____

steps = [("honest rewrite", TOOLS, fixed_tools()), ("pasted words", fixed_tools(), stuffed_tools())]
for label, a, b in steps:
    print(f"{label:15} seen {score(run_tasks(b))}/20  fresh {score(run_tasks(b, FRESH))}/10  gains {gains(a, b)}  only tuned: {looks_tuned(a, b)}")
print(stuffed_tools()["history"]["description"])
</script>
<script type="text/x-python" data-part="solution">
def gains(before, after):
    """How many more requests are right: on the 20 we tuned on, and on the 10 we did not look at."""
    seen = score(run_tasks(after)) - score(run_tasks(before))
    fresh = score(run_tasks(after, FRESH)) - score(run_tasks(before, FRESH))
    return seen, fresh

def looks_tuned(before, after):
    """True when the seen requests gained and the fresh ones did not."""
    seen, fresh = gains(before, after)
    return seen > 0 and fresh <= 0

steps = [("honest rewrite", TOOLS, fixed_tools()), ("pasted words", fixed_tools(), stuffed_tools())]
for label, a, b in steps:
    print(f"{label:15} seen {score(run_tasks(b))}/20  fresh {score(run_tasks(b, FRESH))}/10  gains {gains(a, b)}  only tuned: {looks_tuned(a, b)}")
print(stuffed_tools()["history"]["description"])
</script>
<script type="text/x-python" data-part="check">
_g = gains(TOOLS, fixed_tools())
assert _g[0] == 7, f"On the 20 seen requests the score went from 11 to 18, a gain of 7. Yours says {_g[0]}. Subtract before from after, each scored with run_tasks."
assert _g[1] == 3, f"On the ten fresh requests the score went from 4 to 7, a gain of 3. Yours says {_g[1]}. Pass FRESH as the second argument: run_tasks(after, FRESH)."
assert gains(fixed_tools(), stuffed_tools()) == (2, 0), f"The pasted words gain 2 seen requests and 0 fresh ones. Yours says {gains(fixed_tools(), stuffed_tools())}."
assert looks_tuned(fixed_tools(), stuffed_tools()) is True, "Seen gained 2, fresh gained 0: this should be True. A fresh gain of exactly 0 is not a gain, so test fresh <= 0."
assert looks_tuned(TOOLS, fixed_tools()) is False, "The honest rewrite gained on both sets, so this should be False."
assert looks_tuned(TOOLS, TOOLS) is False, "No change at all is not tuning. The seen gain must be above 0."
</script>
<div data-hint><code>score(run_tasks(after)) - score(run_tasks(before))</code>. For the second gap, add <code>, FRESH</code> to both calls of <code>run_tasks</code>.</div>
<div data-hint><code>seen &gt; 0 and fresh &lt;= 0</code>.</div>
</py-cell>

**20 of 20, and nothing learned.** The pasted words lift the seen score from 18 to 20. On the fresh ten the score stays at 7. This is [[overfitting]]: the text fits the examples you looked at, not the job.

The fresh requests are a [[held-out set|held-out-set]]. Anthropic writes that it "relied on held-out test sets to ensure we did not overfit" when improving its own tools. Ten requests are very few, so 7 against 7 proves little on its own. The pasted sentence, "Which orders did customer 88 place this year.", is the clearer warning. If a sentence makes sense only to someone who has seen the test, take it out.

### Fewer tools, or better ones

Rewriting is one of four moves. In the order we would try them:

1. **Remove** a tool nobody needs. Its definition costs tokens on every request and competes with the others.
2. **Merge** tools that are always used together, or that differ in one detail. Anthropic's example is one `schedule_event` tool instead of `list_users`, `list_events` and `create_event`.
3. **Split** a tool whose description needs the word "or" between unrelated jobs. That is `find_records`.
4. **Rewrite** what is left.

Merging has a limit. Anthropic's docs suggest one tool with an `action` parameter in place of `create_pr`, `review_pr` and `merge_pr`. Then one name covers a harmless action and an irreversible one, and a permission rule that looks at the name cannot tell them apart. Merge reads with reads and writes with writes, or let the rule look at the argument.

### When the list is long

Anthropic reports that a typical setup with five services "can consume ~55k tokens in definitions before Claude does any work", and that picking the right tool degrades beyond 30 to 50 tools. Both vendors offer a [[tool search|tool-search]]: the model first sees a search tool and a few others, asks for what it needs, and only the matching definitions are loaded.

Here the words of your definitions count almost literally. Anthropic's search "searches your tool catalog (including tool names, descriptions, argument names, and argument descriptions)", with either regular expressions or BM25. BM25 is a classic search formula that scores shared words, giving rare words more weight. It is a more careful relative of the word matcher. A tool described as "Gets data for an id." shares no word with a search for "parcel delivery status", so a word search has nothing to find it by. <claim-tag kind="inferred"></claim-tag> for that last sentence; the rest is documented.

### What good words cost

<py-cell id="d3-cost" title="Tokens per request, for the definitions alone" uses="tool_choice">
<script type="text/x-python" data-part="starter">
with_boundary = fixed_tools()
with_boundary["status"]["description"] += BOUNDARY
sets = [("as found", TOOLS), ("repaired", fixed_tools()), ("+ boundary sentence", with_boundary),
        ("+ find_records", {**fixed_tools(), "records": FIND_RECORDS})]
start = estimate_tokens(definitions(TOOLS))
for label, tools in sets:
    n = estimate_tokens(definitions(tools))          # JSON text, 4 characters to a token: an estimate
    print(f"{label:20} about {n} tokens   +${(n - start) * 0.10:.2f} per million requests at $0.10 per million tokens")
</script>
</py-cell>

The repair added about 99 tokens per request: $9.90 per million requests at the price of the cheapest models today. One wrong refund costs more. The sum changes at 60 tools, where the total competes for the model's attention as well as your money. That is the moment for removing and for tool search, not for cutting every description to one line.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A tool is never called | Its description does not say what it is for, in the customer's words | Count the choices per tool. A zero stands out |
| One tool is called for everything | A broad description | Look at what was wanted when that tool was chosen |
| A change to one tool broke another | The two now overlap | Compare request by request, not by total |
| The agent calls a tool after "thank you" | No request in the set needs no tool, so nobody noticed | Add some |
| Tests at 100%, complaints from users | Words from the test pasted into the text | Score fresh requests |
| It worked until last week | A tool was added, or the model changed | Log the hash of the definitions and the model's name with every run |
| The model adds something odd to an argument | The description lets it guess | Read 20 real calls of that tool |
| The right tool, the wrong arguments | Not a problem of choice | [Tools 2](#/l/10-agents/tool-design-inputs-and-errors) |

### In production

- **Keep definitions in version control**, next to the task list. A changed description goes through review like a changed prompt.
- **Take new tasks from the logs.** Every wrong choice a user reports becomes a request in the set. Put some aside before you look at the text.
- **Count per tool**: chosen, chosen wrongly, never chosen. For a real model add the number of runs, because its choices vary.
- **Own the list.** When several teams add tools, one person decides what goes in. Definitions from someone else's server are also text from outside: a description can carry instructions. Lesson MCP 7 in this module attacks that.
- **Test again on a new model.** A description tuned for one model is a guess for the next.

### Harder exercises

1. Our own text in step 3 broke the request about customer 88. Change one word of `GOOD_STATUS` so that the request goes to `list_orders` again and nothing else changes. Is the new sentence still true and natural?
2. Write `ties(tools)`: the requests where the best score is shared by two or more tools. Count them for `TOOLS` and for `fixed_tools()`. Which of the correct choices were luck?
3. Repair "Did order 1200 leave the warehouse?" without copying it. What does the description of `update_address` say that it should leave out? Score both sets after the change, and remember that `FRESH` is no longer fresh once you have done this.
4. Write ten new requests for the six tools, two of them needing none, before you read any description again. Ask someone else to write ten more. Whose are harder for the word matcher, and why?
5. With a key: add `BOUNDARY` to the repaired set and run the live cell on both versions, three times each. Does the sentence that cost the word matcher five requests cost the model any? State how many runs you made.

### Interview questions

**Your agent keeps calling the wrong tool. Where do you start?**
With the transcripts: what was asked, which tool was wanted, which was chosen. Group the misses by the wanted tool. Usually a few tools hold most of them. Read those definitions next to their neighbours', change one, and run the whole set again.

**How do you know that a new description is better?**
A fixed set of requests with expected tools, scored before and after, compared request by request. Some requests need no tool. Some are held out and scored only at the end. With a real model each request is run several times.

**Is a longer description always better?**
No. It has to add something true that separates the tool from its neighbours. Length costs tokens on every request, and words about other tools' jobs can blur the border. Anthropic asks for at least three to four sentences, as a floor and not a goal.

**Two teams both have a tool called `search`. What do you do?**
Give each a prefix for its service or a namespace, and say in each description what it searches and what it does not. Then test requests that could go to either one.

**You have 80 tools. What are your options?**
Remove and merge first. Then load only some up front and put the rest behind a tool search. Or route the request to a smaller agent with its own short list. Measure choice and tokens before and after each.

**Why not test tool choice with a cheap rule-based fake?**
A fake tests your harness: the loop, the scoring, the report. It does not read meaning, so it can prefer worse text. Our word matcher lost five requests to a sentence of the kind Anthropic's docs ask for.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="what it does, what comes back, when to use it, when not">

What four questions should a tool's description answer?

<div slot="answer">

What does it do? What comes back? When should it be used? What is it not for? The model never sees the code, so whatever is not in the name, the description or the schema does not exist for it.

</div>
</recall-q>
<recall-q id="r2">

You improve one description and the score goes from 11 to 15 of 20. Why is that not the whole result?

<div slot="answer">

15 is a net number: five requests were fixed and one was broken, because the new text overlapped with another tool. Definitions compete. Compare request by request, and check whether any wrong choice is a tool that changes something.

</div>
</recall-q>
<recall-q id="r3">

A sentence about what the tool is not for made the word matcher worse. Do you delete the sentence?

<div slot="answer">

No. The word matcher counts words and cannot read "not". Both vendors advise saying when not to use a tool. A stand-in can test your test code. The decision has to come from the model you ship, over several runs.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-writing-tools-for-agents,anthropic-define-tools,anthropic-advanced-tool-use,anthropic-tool-search-tool,openai-function-calling-guide"></res-list>
