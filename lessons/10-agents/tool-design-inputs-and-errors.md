---
id: 10-agents/tool-design-inputs-and-errors
title: Tools 2: inputs, outputs and error messages
build: One tool that is hard to misuse. A schema that turns away seven of eight bad calls, a page of results 25 times smaller than the raw answer, and errors that say what to send next.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["json-schema", "tool-calling-basics", "agent-loop"]
widget: tool-design-inputs-and-errors
sources:
  - Anthropic, Writing effective tools for AI agents — with agents | https://www.anthropic.com/engineering/writing-tools-for-agents | 2025-09-11
  - Anthropic, Handle tool calls | https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls | opened 2026-12-26
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Anthropic, Introducing advanced tool use on the Claude Developer Platform | https://www.anthropic.com/engineering/advanced-tool-use | 2025-11-24
  - Anthropic, Schema rules for structured outputs | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules | opened 2026-12-26
  - OpenAI, Function calling | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-26
  - OpenAI, Structured outputs | https://developers.openai.com/api/docs/guides/structured-outputs | opened 2026-12-26
  - Block, Block's Playbook for Designing MCP Servers | https://engineering.block.xyz/blog/blocks-playbook-for-designing-mcp-servers | 2025-06-16
---

[Tools 1](#/l/10-agents/tool-design-names-and-descriptions) was about getting the right tool chosen. This lesson starts one step later. The tool is right, and now three things decide how it goes: which arguments it accepts, how much it returns, and what it says when it refuses.

You will build one tool, `find_orders`, for the support desk of a small shop. The code that receives a request and pairs it with a result is in [Tool calling](#/l/8-building/tool-calling), and is not repeated.

### What runs on this page

- **Everything here is ordinary code**, and it really runs: a schema check, paging, error texts. The order book holds 60 orders that we made up.
- **The bad calls were written by us.** They are not recordings of a model's mistakes.
- **Where a caller has to react to an error, a stand-in does it.** We call it the **copier**: if an error says `Try name=value`, it copies that and calls again. It can do nothing else. It shows what an error text makes possible, not how often Claude or GPT recovers.
- **Token counts are an estimate**: characters divided by 4.

## Predict

`find_orders` takes a `status`. The first version accepts any text and compares it with the database. 22 of the 60 orders are late. An agent calls it with a capital letter:

```json
{"status": "Late"}
```

<predict-q id="p-late" kind="choice">

What does the agent get back?

- The 22 late orders
- An error about the capital letter
- <span data-correct>An empty list</span>
- All 60 orders

<div slot="reveal">

**An empty list.** No order has the status `Late`, so nothing matches, and nothing is wrong as far as the code can tell. The agent now has good reason to say: "You have no late orders."

That is the worst way for a tool to fail. An error would have been noticed. A wrong answer that looks right goes to the customer.

</div>
</predict-q>

## Play

Pick a call, or write your own, and see exactly what the caller would receive. Three things to try:

1. The box opens with the call from Predict. Switch the schema to **says what it accepts**. What changes?
2. Now switch between the two kinds of error. Which one could you act on?
3. Send **no arguments**, and switch the result from **everything, all fields** to **one page and the total**. Watch the token count.

<order-desk id="desk"></order-desk>

The player follows your call: refused, repaired by the copier if the error allows it, and answered.

<flow-player flow="call-and-repair" input-from="#desk" title="One call, until it is answered or stuck"></flow-player>

## The idea

A tool speaks to the model in three places.

| Place | When it is read | What a good one does |
|---|---|---|
| **The schema** | Before the call | Leaves few ways to be wrong |
| **The result** | After a call that worked | Says little, and says what was left out |
| **The error** | After a call that did not | Says what to send instead |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="An error has three parts: what was wrong, what is allowed, and what to do next. The third is the one people forget.">
  <text x="14" y="30" font-size="20">an error, in 3 parts</text>
  <text x="14" y="70" font-size="18">1  what was wrong</text>
  <text x="38" y="92" font-size="15" class="soft">status="Late"</text>
  <text x="14" y="126" font-size="18">2  what is allowed</text>
  <text x="38" y="148" font-size="15" class="soft">placed, shipped, late…</text>
  <text x="14" y="182" font-size="18">3  what to do next</text>
  <text x="38" y="204" font-size="15" class="soft">Try status="late"</text>
  <path class="ink hl" d="M12 190 Q90 196 176 189"/>
  <text x="14" y="238" font-size="15" class="soft">part 3 is the one we forget</text>
</svg>
</figure>

<catch-up id="json-schema">

In this lesson: the schema of `find_orders` can say that `status` is one of five words, that `since` looks like `2026-12-01`, and that `limit` is between 1 and 50.

</catch-up>

**The schema first.** Anthropic's advice borrows a word from manufacturing: "Poka-yoke your tools. Change the arguments so that it is harder to make mistakes." [[Poka-yoke|poka-yoke]] means shaping a part so that it only fits the right way round, as a SIM card does. Their own example: an agent kept getting relative file paths wrong after it changed folder. They made the tool require absolute paths, and "the model used this method flawlessly".

You know this as making illegal states impossible to write. The comparison stops at the compiler. Your colleague sees a type error before anything runs. A model finds out from your error text, one round trip later.

**Then the result.** It is read as input on this request and on every later one in the conversation. The raw answer to "all orders" is 60 rows with 15 fields each.

<predict-q id="p-size" kind="number" answer="6500" accept="6500" tolerance="1500">

One raw order is about 108 tokens as JSON. Roughly how many tokens are 60 of them?

<div slot="reveal">

**About 6,500.** It is 6,521 by our estimate. An agent that makes ten more calls in the same conversation sends those tokens ten more times. Most of them are things like an image address and a row version, which no customer asked about.

</div>
</predict-q>

**Then the error.** For a normal API an error code is enough, because a developer looks it up. Here the text is the only thing the caller has.

<figure class="hand-note">
<svg viewBox="0 0 450 150" role="img" aria-label="Error: invalid input is crossed out. In its place: status Late was not accepted. Allowed: placed, shipped, late, and so on. Try status equals late.">
  <text x="12" y="34" font-size="20">Error: invalid input</text>
  <path class="ink no" d="M8 29 L192 24"/>
  <path class="ink" d="M40 46 L40 68 M33 59 L40 70 L47 59"/>
  <text x="12" y="98" font-size="18">status="Late" was not accepted.</text>
  <text x="12" y="122" font-size="18">Allowed: placed, shipped, late…</text>
  <text x="280" y="122" font-size="18">Try status="late"</text>
  <path class="ink hl" d="M278 130 Q350 136 432 129"/>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Each cell comes with working versions of the earlier steps.

### Step 1: a schema with few ways to be wrong

`BAD_CALLS` holds eight calls we wrote. `problem(args, schema)` is given: it returns the first way the arguments break the schema, or `None`. It reads the arguments in the order they were sent, stops at the first one that is wrong, and counts an argument that the schema does not list, such as `state`, as wrong. The loose schema turns away one of the eight. Tighten it.

<py-cell id="s1-schema" title="Step 1 · tighten the schema" uses="order_tools">
<script type="text/x-python" data-part="starter">
schema = {"type": "object", "properties": {
    "status": {"type": "string", "enum": ____},              # the five words are in STATUSES
    "since":  {"type": "string", "pattern": r"____"},        # a day such as 2026-12-01, and nothing around it
    "limit":  {"type": "integer", "minimum": 1, "maximum": ____},      # no more than 50
    "page":   {"type": "integer", "minimum": 1},
}, "required": []}

for args in GOOD_CALLS + BAD_CALLS:
    p = problem(args, schema)
    print("turned away" if p else "accepted   ", args, "" if p is None else f"  ({p['rule']})")
print("loose schema turns away", sum(problem(a, LOOSE) is not None for a in BAD_CALLS), "of 8")
print("yours turns away       ", sum(problem(a, schema) is not None for a in BAD_CALLS), "of 8")
</script>
<script type="text/x-python" data-part="solution">
schema = {"type": "object", "properties": {
    "status": {"type": "string", "enum": STATUSES},          # the five words are in STATUSES
    "since":  {"type": "string", "pattern": r"^\d{4}-\d{2}-\d{2}$"},        # a day such as 2026-12-01, and nothing around it
    "limit":  {"type": "integer", "minimum": 1, "maximum": 50},        # no more than 50
    "page":   {"type": "integer", "minimum": 1},
}, "required": []}

for args in GOOD_CALLS + BAD_CALLS:
    p = problem(args, schema)
    print("turned away" if p else "accepted   ", args, "" if p is None else f"  ({p['rule']})")
print("loose schema turns away", sum(problem(a, LOOSE) is not None for a in BAD_CALLS), "of 8")
print("yours turns away       ", sum(problem(a, schema) is not None for a in BAD_CALLS), "of 8")
</script>
<script type="text/x-python" data-part="check">
for _a in GOOD_CALLS:
    assert problem(_a, schema) is None, f"{_a} is a sensible call and your schema turned it away because of {problem(_a, schema)['name']}. A schema that refuses good calls is worse than a loose one."
assert problem({"status": "Late"}, schema), "status 'Late' was accepted. The enum should hold exactly the five words the database uses: STATUSES."
assert problem({"since": "last week"}, schema), "'last week' was accepted as a day. The pattern should ask for four digits, a dash, two digits, a dash, two digits."
assert problem({"since": "on 2026-12-01 or so"}, schema), "Your pattern found a day in the middle of a sentence and was satisfied. Anchor it: ^ at the start and $ at the end."
assert problem({"since": "2026-12-1"}, schema), "'2026-12-1' was accepted. Ask for exactly two digits for the day: \\d{2}."
assert problem({"limit": 51}, schema) and not problem({"limit": 50}, schema), "50 is the largest limit allowed: \"maximum\": 50."
assert sum(problem(_a, schema) is not None for _a in BAD_CALLS) == 7, "Seven of the eight bad calls should be turned away."
</script>
<div data-hint>The enum is the list itself: <code>STATUSES</code>.</div>
<div data-hint>One digit is <code>\d</code>, four are <code>\d{4}</code>. The whole pattern is <code>^\d{4}-\d{2}-\d{2}$</code>.</div>
</py-cell>

**From one of eight to seven of eight.** The last one, `2026-13-45`, has the right shape and is not a day. A schema checks shape. Step 4 deals with it.

The gain is not only in refusing. The schema goes to the model with the definition, so the five allowed words are readable before the first call.

### Step 2: a small result that says what is missing

Send four fields in place of fifteen, one page at a time. And say how many there are in total, because the caller cannot see what you cut.

<py-cell id="s2-page" title="Step 2 · one page" uses="order_tools">
<script type="text/x-python" data-part="starter">
def page_of(rows, page=1, limit=10):
    start = ____                                   # page 1 starts at row 0
    shown = rows[start:start + limit]
    left = ____                                    # how many rows come after this page?
    more = None
    if left > 0:
        more = f"{left} more. Call again with page={page + 1} and limit={limit}, or narrow with status or since."
    return {"total": len(rows), "page": page, "orders": [concise(o) for o in shown], "more": more}

late = matching("late")
for page in (1, 2, 3):
    result = page_of(late, page)
    print(page, "rows:", len(result["orders"]), " total:", result["total"], " more:", result["more"])
print("everything, all fields: ", estimate_tokens(ORDERS), "tokens")
print("everything, four fields:", estimate_tokens([concise(o) for o in ORDERS]))
print("one page, four fields:  ", estimate_tokens(page_of(ORDERS)))
</script>
<script type="text/x-python" data-part="solution">
def page_of(rows, page=1, limit=10):
    start = (page - 1) * limit                     # page 1 starts at row 0
    shown = rows[start:start + limit]
    left = len(rows) - start - len(shown)          # how many rows come after this page?
    more = None
    if left > 0:
        more = f"{left} more. Call again with page={page + 1} and limit={limit}, or narrow with status or since."
    return {"total": len(rows), "page": page, "orders": [concise(o) for o in shown], "more": more}

late = matching("late")
for page in (1, 2, 3):
    result = page_of(late, page)
    print(page, "rows:", len(result["orders"]), " total:", result["total"], " more:", result["more"])
print("everything, all fields: ", estimate_tokens(ORDERS), "tokens")
print("everything, four fields:", estimate_tokens([concise(o) for o in ORDERS]))
print("one page, four fields:  ", estimate_tokens(page_of(ORDERS)))
</script>
<script type="text/x-python" data-part="check">
_l = matching("late")
_ids = lambda r: [o["order_id"] for o in r["orders"]]
assert _ids(page_of(_l))[:1] == [_l[0]["order_id"]], f"Page 1 should begin with the first row, {_l[0]['order_id']}. Yours begins with {_ids(page_of(_l))[:1]}. Page 1 starts at row 0: (page - 1) * limit."
assert _ids(page_of(_l, 2))[0] == _l[10]["order_id"], "Page 2 with a limit of 10 should begin with the eleventh row. The start is (page - 1) * limit."
_seen = [i for p in (1, 2, 3) for i in _ids(page_of(_l, p))]
assert _seen == [o["order_id"] for o in _l], "Reading pages 1, 2 and 3 should give all 22 late orders, each once."
assert page_of(_l)["more"] and page_of(_l)["more"].startswith("12 more"), f"After the first 10 of 22 there are 12 more. Yours says {page_of(_l)['more']!r}. Subtract the start and the rows shown from the total."
assert page_of(_l, 3)["more"] is None, f"Page 3 holds the last 2 rows, so nothing is left and more should be None. Yours says {page_of(_l, 3)['more']!r}. Use len(shown), not limit."
assert page_of(_l, 2, 11)["more"] is None, "22 rows with a limit of 11 fill page 2 exactly. Nothing is left, so more should be None."
</script>
<div data-hint>Page 1 starts at 0, page 2 at 10, page 3 at 20: <code>(page - 1) * limit</code>.</div>
<div data-hint>Left over: <code>len(rows) - start - len(shown)</code>.</div>
</py-cell>

**6,521 tokens became 254**, about 25 times fewer. Dropping fields did the first part, to 1,358. Paging did the rest.

`more` is an instruction, not a flag. It names the next call, with the same limit, and offers a better one: narrow the search.

### Step 3: an error that can be acted on

`allowed(p)` is given and says what would be accepted. You write the part people forget. But only suggest a value when there is one possible reading: `Late` can only mean `late`.

<py-cell id="s3-error" title="Step 3 · what was wrong, what is allowed, what next" uses="order_tools">
<script type="text/x-python" data-part="starter">
def safe_fix(p):
    """The corrected value when only one is possible. Otherwise None."""
    value, spec = p["value"], p["spec"]
    if p["rule"] == "enum" and value.strip().lower() in spec["enum"]:
        return ____                                          # Late, LATE and " late" all mean this
    if p["rule"] == "range":
        return spec["minimum"] if value < spec["minimum"] else spec["maximum"]
    return None

def error_text(p):
    text = f"Error: {p['name']}={json.dumps(p['value'])} was not accepted. {allowed(p)}"
    fix = safe_fix(p)
    if ____:                                                 # is there a safe correction?
        text += f" Try {p['name']}={json.dumps(fix)}"
    return text

for args in BAD_CALLS[:7]:
    print(error_text(problem(args, TIGHT)))

for label, explain in [("vague", lambda p: VAGUE), ("yours", error_text)]:
    runs = [run_until_answer(args, lambda a: find_orders(a, explain)) for args in BAD_CALLS[:7]]
    print(label, "errors: the copier reached an answer for", sum(not r[-1][1]["is_error"] for r in runs), "of 7")
</script>
<script type="text/x-python" data-part="solution">
def safe_fix(p):
    """The corrected value when only one is possible. Otherwise None."""
    value, spec = p["value"], p["spec"]
    if p["rule"] == "enum" and value.strip().lower() in spec["enum"]:
        return value.strip().lower()                         # Late, LATE and " late" all mean this
    if p["rule"] == "range":
        return spec["minimum"] if value < spec["minimum"] else spec["maximum"]
    return None

def error_text(p):
    text = f"Error: {p['name']}={json.dumps(p['value'])} was not accepted. {allowed(p)}"
    fix = safe_fix(p)
    if fix is not None:                                      # is there a safe correction?
        text += f" Try {p['name']}={json.dumps(fix)}"
    return text

for args in BAD_CALLS[:7]:
    print(error_text(problem(args, TIGHT)))

for label, explain in [("vague", lambda p: VAGUE), ("yours", error_text)]:
    runs = [run_until_answer(args, lambda a: find_orders(a, explain)) for args in BAD_CALLS[:7]]
    print(label, "errors: the copier reached an answer for", sum(not r[-1][1]["is_error"] for r in runs), "of 7")
</script>
<script type="text/x-python" data-part="check">
_p = lambda **a: problem(a, TIGHT)
assert safe_fix(_p(status=" LATE")) == "late", f"' LATE' should be corrected to 'late'. Yours gives {safe_fix(_p(status=' LATE'))!r}. Return the cleaned value: value.strip().lower()."
assert safe_fix(_p(status="delayed")) is None, "'delayed' is not one of the five words in another spelling, so there is no safe correction. Return None and let the caller read the list."
_t = error_text(_p(status="delayed"))
assert "Try" not in _t, f"There is no safe correction for 'delayed', and your text suggests one: {_t!r}. Add the Try part only when fix is not None."
assert "late" in _t and "delivered" in _t, "Keep the list of allowed words in the text. For 'delayed' it is the only help the caller gets."
assert error_text(_p(status="Late")).endswith('Try status="late"'), f"The error for 'Late' should end with: Try status=\"late\". Yours is {error_text(_p(status='Late'))!r}."
assert error_text(_p(limit=0)).endswith("Try limit=1"), f"The error for limit 0 should end with: Try limit=1. Yours is {error_text(_p(limit=0))!r}."
</script>
<div data-hint>The condition in the line above already computes it: <code>value.strip().lower()</code>.</div>
<div data-hint>The second gap: <code>fix is not None</code>.</div>
</py-cell>

**0 of 7 with the vague error, 3 of 7 with yours.** For the other four your text gives the allowed words, the arguments or today's date, and no correction. The copier cannot use those, because that takes understanding. A model might. We have not measured it.

Look at `12/01/2026`. It is 12 January or 1 December. The tool does not guess. It says how to write a day.

### Step 4: the whole tool

Two cases are left. A day that does not exist, and a search that finds nothing. Is the second one an error?

<py-cell id="s4-tool" title="Step 4 · every outcome has a text" uses="order_tools">
<script type="text/x-python" data-part="starter">
def find_orders(args):
    p = problem(args, TIGHT)
    if p:
        return {"is_error": True, "content": error_text(p)}
    if "since" in args:
        try:
            datetime.date.fromisoformat(args["since"])
        except ValueError:                                   # the right shape, and not a day
            return {"is_error": ____, "content": f"Error: since={args['since']} is not a day in the calendar. Today is {TODAY}."}
    rows = matching(args.get("status"), args.get("since"))
    if not rows:                                             # nothing matched
        filters = ", ".join(f"{name}={value}" for name, value in args.items())
        return {"is_error": ____, "content": f"0 orders match {____}. The search worked. Widen or drop a filter to see more."}
    return {"is_error": False, "content": json.dumps(page_of(rows, args.get("page", 1), args.get("limit", 10)))}

for args in [{"since": "2026-13-45"}, {"status": "returned", "since": "2026-12-25"}, {"status": "Late"}, {"status": "late", "limit": 2}]:
    result = find_orders(args)
    print("ERROR" if result["is_error"] else "ok   ", result["content"], "\n")
</script>
<script type="text/x-python" data-part="solution">
def find_orders(args):
    p = problem(args, TIGHT)
    if p:
        return {"is_error": True, "content": error_text(p)}
    if "since" in args:
        try:
            datetime.date.fromisoformat(args["since"])
        except ValueError:                                   # the right shape, and not a day
            return {"is_error": True, "content": f"Error: since={args['since']} is not a day in the calendar. Today is {TODAY}."}
    rows = matching(args.get("status"), args.get("since"))
    if not rows:                                             # nothing matched
        filters = ", ".join(f"{name}={value}" for name, value in args.items())
        return {"is_error": False, "content": f"0 orders match {filters}. The search worked. Widen or drop a filter to see more."}
    return {"is_error": False, "content": json.dumps(page_of(rows, args.get("page", 1), args.get("limit", 10)))}

for args in [{"since": "2026-13-45"}, {"status": "returned", "since": "2026-12-25"}, {"status": "Late"}, {"status": "late", "limit": 2}]:
    result = find_orders(args)
    print("ERROR" if result["is_error"] else "ok   ", result["content"], "\n")
</script>
<script type="text/x-python" data-part="check">
_d = find_orders({"since": "2026-13-45"})
assert _d["is_error"] is True, "2026-13-45 is not a day, so the call failed: is_error should be True."
_e = find_orders({"status": "returned", "since": "2026-12-25"})
assert _e["is_error"] is False, "The search ran and found nothing. That is an answer, not a failure. Marked as an error, it invites the caller to try again."
assert "status=returned" in _e["content"] and "since=2026-12-25" in _e["content"], f"Say which filters were used, so that the caller can see what it asked for. Yours says {_e['content']!r}. Put {{filters}} in the text."
assert json.loads(find_orders({"status": "late"})["content"])["total"] == 22, "A good call should return the page with a total of 22."
assert find_orders({"status": "Late"})["is_error"] is True, "Keep the first check as it was given."
</script>
<div data-hint>The bad day is a failed call: <code>True</code>. The empty search is an answer: <code>False</code>.</div>
<div data-hint>The third gap is the variable from the line above: <code>filters</code>.</div>
</py-cell>

The call from Predict now ends well. `Late` is refused, the error says `Try status="late"`, and the next call returns 22 orders, 10 at a time. No model improved. The tool did.

## Break it

<break-it id="b1">

**Experiment 1: a helpful guess.** A teammate improves the errors: always suggest the allowed word with the most similar spelling, as a search box does with "Did you mean". The caller wants late orders and sends `{"status": "delayed"}`. The copier follows the suggestion.

<predict-q id="b1-p" kind="choice">

Which orders come back?

- The 22 late orders
- <span data-correct>The delivered orders</span>
- None: a second error

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the nearest spelling" uses="order_tools">
<script type="text/x-python" data-part="starter">
for label, explain in [("GUESSES", guess_error), ("LISTS", error_text)]:
    print(label)
    for args, result in run_until_answer({"status": "delayed"}, lambda a: find_orders(a, explain)):
        print("  ", args, "->", "ERROR" if result["is_error"] else "ok", result["content"][:105])
</script>
</py-cell>

<div slot="why">

**The delivered orders, 25 of them.** By spelling, "delayed" is closer to "delivered" than to "late". The tool suggested the opposite of what was meant, and the next call succeeded. Asked about late orders, the agent now holds a list of orders that arrived.

A wrong suggestion is worse than none, because it turns an error into a wrong answer. "Did you mean" works in a search box because a person looks at it before pressing Enter. Suggest a value only when one reading is possible. Otherwise list the choices.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: cut, and say nothing.** To save tokens, the tool returns the first 10 matches and leaves out `total` and `more`. The question is "How many orders are late?" The caller counts the rows it was given.

<predict-q id="b2-p" kind="number" answer="10">

22 orders are late. What number does the caller report?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a silent cut" uses="order_tools">
<script type="text/x-python" data-part="starter">
late = matching("late")

silent = json.dumps([concise(o) for o in late[:10]])
honest = json.dumps(page_of(late))

def count_from(content):                      # a stand-in reader: uses a total if there is one, else counts rows
    data = json.loads(content)
    return data["total"] if "total" in data else len(data)

print("silent cut: ", count_from(silent), "late orders,", estimate_tokens(silent), "tokens")
print("honest page:", count_from(honest), "late orders,", estimate_tokens(honest), "tokens")
</script>
</py-cell>

<div slot="why">

**10.** Nothing in the result says that there is more, so ten looks like the answer. No reader, human or model, could know better.

The honest page costs 32 tokens more by our estimate: 251 against 219. That is the price of a total and one sentence. Anthropic's advice is the same: "If you choose to truncate responses, be sure to steer agents with helpful instructions." Block asks for "a clear note that it was truncated".

</div>
</break-it>

## In real models

What we expect to last:

- **Errors are read, so write them.** Anthropic's docs: "Instead of generic errors such as `"failed"`, include what went wrong and what Claude should try next (for example, `"Rate limit exceeded. Retry after 60 seconds."`)."
- **Results should be small and useful.** Anthropic suggests "some combination of pagination, range selection, filtering, and/or truncation with sensible default parameter values", and says Claude Code limits tool responses to 25,000 tokens by default.
- **Names beat codes.** Anthropic advises fields such as `name` over `uuid` or `mime_type`, and reports that turning cryptic ids into meaningful names "significantly improves Claude's precision in retrieval tasks by reducing hallucinations".
- **Enums prevent nonsense.** OpenAI: "Use enums and object structure to prevent invalid states. For example, `toggle_light(on: bool, off: bool)` allows for invalid calls."

<right-now checked="2026-12-26">

**Which rules the vendor will hold the model to.** With strict mode on, the API constrains the arguments while the model writes them. It does not cover the whole of JSON Schema. Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Rule in your schema | Anthropic, `strict: true` | OpenAI, `strict: true` |
|---|---|---|
| `enum` | Enforced (capitals can differ on Claude 5.5 and earlier) | Listed as supported |
| `pattern` | Supported, with a limited set of regex features | Supported, not for fine-tuned models |
| `minimum`, `maximum` | **400 error** | Supported, not for fine-tuned models |
| `minLength`, `maxLength` | Accepted and **not enforced** | Supported, not for fine-tuned models |
| Optional arguments | Allowed | Every field must be in `required` |
| `additionalProperties: false` | Required | Required |

So our schema with `limit` between 1 and 50 cannot be sent to Anthropic's strict mode as it stands. Put the numbers in the description, or make `limit` an enum such as 10, 25, 50, and keep the check in your code.

Sources: [Anthropic: schema rules](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules) · [Anthropic: Claude 5.5 and earlier](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models) · [OpenAI: structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs) · [Anthropic: handle tool calls](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) · [Anthropic: writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents)

</right-now>

### One team that returns an error on purpose

<wild-card id="block-goose-file-limit" ask></wild-card>

**What to do with this as an engineer**

1. List the ways a call can be wrong. Remove as many as you can in the schema.
2. Return only the fields the next step needs. Put a default limit on every list.
3. Whenever you cut, say how many there were and how to get the rest.
4. Give every error three parts: what was wrong, what is allowed, what to do next.
5. Keep your own check, whatever the vendor enforces.

## Go deeper

### Arguments the model should not write

The safest argument is the one that is not there. OpenAI's guide: "Don't make the model fill arguments you already know."

For `find_orders` that is the customer. If the agent talks to customer 17, your code knows it from the login. A `customer_id` argument would let the model write 18, by mistake or because a message in the chat told it to. Pass the id in your own code and leave it out of the schema. That is not only tidier. It is the difference between a filter and a permission.

Three more shapes that remove mistakes:

- **One argument in place of two that can contradict.** `status: "late"` and not `is_late: true, is_delivered: true`.
- **A form that can be read in one way only.** `2026-12-01`, never `12/01/2026`. An absolute path, never a relative one.
- **A unit in the name.** `timeout_seconds` cannot be mistaken for milliseconds. `timeout` can.

Some rules do not fit in a schema: "`since` must be before `until`", "a bug report with high priority needs a contact". For those Anthropic offers **example inputs** in the definition, and reports that in its internal tests they "improved accuracy from 72% to 90% on complex parameter handling". It is the company's own number, and the post does not describe the test set. <claim-tag kind="documented"></claim-tag>

### What belongs in a result

Ask of each field: could the next step use it? In the raw order, `etag`, `row_version` and `mime_type` never could.

Ids are the hard case. A person wants "desk lamp, 24 December". The next tool call wants `A-1055`. Keep the ids a later call needs, and prefer short readable ones. Anthropic's post suggests a `response_format` argument with the values `concise` and `detailed`. In its example the detailed answer takes 206 tokens and the concise one 72, and only the detailed one has the ids.

The format counts too:

<py-cell id="d3-format" title="The same ten rows in three formats" uses="order_tools">
<script type="text/x-python" data-part="starter">
rows = [concise(o) for o in matching("late")[:10]]
table = "\n".join([",".join(FIELDS)] + [",".join(row.values()) for row in rows])

print("JSON, indented:", estimate_tokens(json.dumps(rows, indent=2)))
print("JSON, compact: ", estimate_tokens(json.dumps(rows)))
print("CSV:           ", estimate_tokens(table))
print()
print(table[:130])
</script>
</py-cell>

JSON repeats every field name on every row, so a table takes less than half the space here: 91 against 219. That does not make it better. A table breaks when a value holds a comma, and it cannot nest. On which one models read best, Anthropic says there is "no one-size-fits-all solution" and to choose by your own evaluation. The division by 4 is also rougher for text full of punctuation, so count with the vendor's own counter before you decide.

### Exercise: pages that move

`page_of` counts rows from the front. Orders arrive all day, and the newest is first. If one arrives between page 1 and page 2, everything moves down by one.

A [[cursor|pagination-cursor]] fixes that. The caller says "after order A-1051", and not "from row 10".

<py-cell id="d1-cursor" title="Exercise · page after an id" uses="order_tools">
<script type="text/x-python" data-part="starter">
def page_after(rows, after=None, limit=10):
    ids = [row["order_id"] for row in rows]
    start = 0 if after is None else ____            # the row that follows the one we stopped at
    shown = rows[start:start + limit]
    more_left = start + limit < len(rows)
    return {"total": len(rows), "orders": [concise(o) for o in shown],
            "next_after": ____}                     # the id to pass next time, or None at the end

first_offset, first_cursor = page_of(ORDERS), page_after(ORDERS)
later = new_order(ORDERS)                           # a customer orders while we are reading
second_offset = page_of(later, page=2)
second_cursor = page_after(later, after=first_cursor["next_after"])

ids = lambda result: [o["order_id"] for o in result["orders"]]
print("page 1 ends with     ", ids(first_offset)[-1])
print("offset, page 2 starts", ids(second_offset)[0])
print("cursor, page 2 starts", ids(second_cursor)[0])
</script>
<script type="text/x-python" data-part="solution">
def page_after(rows, after=None, limit=10):
    ids = [row["order_id"] for row in rows]
    start = 0 if after is None else ids.index(after) + 1      # the row that follows the one we stopped at
    shown = rows[start:start + limit]
    more_left = start + limit < len(rows)
    return {"total": len(rows), "orders": [concise(o) for o in shown],
            "next_after": shown[-1]["order_id"] if more_left else None}      # the id to pass next time, or None at the end

first_offset, first_cursor = page_of(ORDERS), page_after(ORDERS)
later = new_order(ORDERS)                           # a customer orders while we are reading
second_offset = page_of(later, page=2)
second_cursor = page_after(later, after=first_cursor["next_after"])

ids = lambda result: [o["order_id"] for o in result["orders"]]
print("page 1 ends with     ", ids(first_offset)[-1])
print("offset, page 2 starts", ids(second_offset)[0])
print("cursor, page 2 starts", ids(second_cursor)[0])
</script>
<script type="text/x-python" data-part="check">
_ids = lambda r: [o["order_id"] for o in r["orders"]]
_one = page_after(ORDERS)
assert _one["next_after"] == "A-1051", f"The first page ends with A-1051, so next_after should be A-1051. Yours is {_one['next_after']!r}. Take the id of the last row shown."
_two = page_after(new_order(ORDERS), after="A-1051")
assert _ids(_two)[0] != "A-1051", "Page 2 repeats A-1051. Start one row AFTER the row with that id: ids.index(after) + 1."
assert _ids(_two)[0] == "A-1050", f"Page 2 should start with A-1050, even though a new order arrived. Yours starts with {_ids(_two)[0]}."
assert page_after(ORDERS[:5])["next_after"] is None, "All five of these orders fit on one page, so next_after should be None. Otherwise a caller never knows when to stop. Use more_left."
_seen, _after = [], None
for _ in range(10):
    _r = page_after(ORDERS, _after)
    _seen += _ids(_r)
    _after = _r["next_after"]
    if _after is None:
        break
assert _after is None, "The last page should have next_after None, or a caller never knows when to stop. Use more_left."
assert _seen == [o["order_id"] for o in ORDERS], "Following next_after to the end should give all 60 orders, each once."
</script>
<div data-hint><code>ids.index(after)</code> is the row you stopped at. The next one is <code>+ 1</code>.</div>
<div data-hint><code>shown[-1]["order_id"] if more_left else None</code>.</div>
</py-cell>

With an offset, order `A-1051` comes twice. If an order disappears in between, one is skipped, which is worse because nobody sees it. The cursor has its own gap: the new order `A-1061` is before page 1, so this reader never sees it. And if the row at the cursor is deleted, `ids.index` raises. A real cursor compares by sort key ("older than this moment") and does not look for the row itself.

For an agent there is one more point. It has to copy the cursor by hand from the result into the next call. A short id such as `A-1051` is easier to copy than 200 characters of encoded text. <claim-tag kind="inferred"></claim-tag>

### Exercise: fit a budget

A limit in rows does not limit tokens, because rows differ in size. The size guard in front of your model should count what it protects.

<py-cell id="d2-budget" title="Exercise · as many rows as fit" uses="order_tools">
<script type="text/x-python" data-part="starter">
def fit(rows, budget):
    """The largest first page whose estimated tokens stay within the budget."""
    for n in range(min(len(rows), 50), 0, -1):         # try the most rows first
        result = page_of(rows, limit=n)
        if ____:
            return result
    return {"total": len(rows), "page": 1, "orders": [], "more": ____}      # not even one row fits: say what to do

for budget in (2000, 600, 150, 20):
    result = fit(ORDERS, budget)
    print(f"budget {budget:5}: {len(result['orders']):2} rows, {estimate_tokens(result):4} tokens. {result['more']}")
</script>
<script type="text/x-python" data-part="solution">
def fit(rows, budget):
    """The largest first page whose estimated tokens stay within the budget."""
    for n in range(min(len(rows), 50), 0, -1):         # try the most rows first
        result = page_of(rows, limit=n)
        if estimate_tokens(result) <= budget:
            return result
    return {"total": len(rows), "page": 1, "orders": [],
            "more": f"{len(rows)} orders match, too many to show. Narrow with status or since."}      # not even one row fits: say what to do

for budget in (2000, 600, 150, 20):
    result = fit(ORDERS, budget)
    print(f"budget {budget:5}: {len(result['orders']):2} rows, {estimate_tokens(result):4} tokens. {result['more']}")
</script>
<script type="text/x-python" data-part="check">
_r = fit(ORDERS, 600)
assert estimate_tokens(_r) <= 600, f"The result is about {estimate_tokens(_r)} tokens, over the budget of 600. Measure the whole result, with the total and the text in more, and not only the rows."
assert len(_r["orders"]) == 25, f"25 rows fit into 600 tokens. Yours returns {len(_r['orders'])}. The loop starts with the most rows, so return the first result that fits: estimate_tokens(result) <= budget."
assert len(fit(ORDERS, 100000)["orders"]) == 50, "With plenty of room the schema's maximum of 50 rows still holds."
assert "limit=25" in _r["more"], "Let page_of write the text, so that the next call uses the same limit."
_z = fit(ORDERS, 20)
assert isinstance(_z["more"], str) and "60" in _z["more"], f"When nothing fits, say how many orders match, and what to do. Yours says {_z['more']!r}."
assert any(w in _z["more"].lower() for w in ("status", "since", "narrow", "filter")), "Say how to get a smaller result: narrow with status or since."
</script>
<div data-hint>Measure the whole result: <code>estimate_tokens(result) &lt;= budget</code>.</div>
<div data-hint>The last text needs the number and an action: <code>f"{len(rows)} orders match … Narrow with status or since."</code></div>
</py-cell>

### Six kinds of failure, six texts

One error style does not fit all. The question is always what the caller should do now.

| Kind | Example | The text should say | Try again? |
|---|---|---|---|
| Bad argument | `status="Late"` | What is allowed, and the correction if only one is possible | Yes, changed |
| Not found | Order `A-9999` | That it does not exist, and which tool finds valid ids | Yes, changed |
| Nothing matched | No returns since Friday | That the search worked, and the filters used. This is not an error | Only wider |
| Temporary | The database timed out | How long to wait, or that your code already retried | Yes, unchanged, a limited number of times |
| Not allowed | A refund above the limit | That it was refused by a rule, and who can approve it | No |
| A bug in your tool | `KeyError: 'etag'` | That the tool failed and trying again will not help. Details go to your log | No |

Three warnings about the last rows.

- **Retry temporary failures in your code**, where waiting costs no tokens. [Errors, timeouts and retries](#/l/8-building/errors-and-retries) builds that. Tell the model when you have given up.
- **Never send a raw traceback.** It is long and shows file paths and sometimes data. Anthropic asks for "specific and actionable improvements, rather than opaque error codes or tracebacks".
- **An error text can carry an attack.** If it quotes a document or a customer's message, it carries a stranger's words into the prompt. Quote only the argument, and cut it.

Anthropic also says to "limit how many retries your loop allows", because a good error invites another call. A polite loop is still a loop.

<figure class="hand-note">
<svg viewBox="0 0 450 172" role="img" aria-label="Three questions to ask of a failed call: can the caller fix it, will waiting fix it, or can nobody here fix it. Each leads to a different text.">
  <text x="12" y="32" font-size="20">who can fix it?</text>
  <path class="ink" d="M150 26 L186 26 M150 30 L186 70 M150 34 L186 116"/>
  <text x="198" y="34" font-size="19">the caller: say how</text>
  <text x="198" y="80" font-size="19">time: retry in code</text>
  <text x="198" y="126" font-size="19">nobody here: say stop</text>
  <path class="ink hl" d="M196 134 Q290 140 380 133"/>
  <text x="12" y="160" font-size="16" class="soft">an empty result is not a failure. it is an answer.</text>
</svg>
</figure>

### Strict mode and your own check

[Structured output](#/l/8-building/structured-output) explains how an API can stop a model from writing a value outside the schema. With it, `Late` should not arrive, although on Claude 5.5 and earlier models the capitals of an enum value can differ. Three reasons to keep `problem()`:

1. The rules it cannot hold, as the table above shows: at Anthropic, number ranges.
2. The rules no schema can hold: a day that exists, an order that belongs to this customer.
3. Other callers. The same tool may be used by a model without strict mode, a test or a person.

Constraining has a side effect worth knowing. If the customer says "delayed" and the enum has no such word, the model must still write one of the five. It may pick `late`, which is right, or another, and no error will tell you. So describe the values: "`late`: the promised day has passed and it has not arrived."

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| "You have none", and there are some | A filter value that matches nothing was accepted | Search your logs for calls with 0 results. Make the value an enum |
| Totals that are always 10, 25 or 50 | A silent cut at the limit | Compare the reported number with the limit |
| The same call again and again | The error says what failed and not what to do | Read three transcripts. Count identical calls in a row |
| The agent answers from one page | `more` is missing, or easy to overlook | Put the total first and the instruction last |
| Good calls are refused | The schema is tighter than the tool needs | Run the good calls as tests, as in step 1 |
| A strict request returns 400 | The schema uses a rule the vendor does not support | Check the vendor's list for each keyword |
| Costs grow with each step of a task | One large early result is sent again every time | Log tokens per result, by tool |
| Duplicate rows in a report | Pages by offset over changing data | Page by a key |

### In production

- **Log four numbers per tool**: calls, refused calls by rule, results with 0 rows, and tokens per result. Anthropic's post reads them the same way: many "tool errors for invalid parameters might suggest tools could use clearer descriptions or better examples".
- **Treat error texts as an interface.** The copier depends on the words `Try name=value`. A model depends on your words less visibly. Test them, and review changes to them.
- **Set a hard limit on size in one place**, in the dispatcher, for every tool, in addition to paging in each.
- **Change a tool in the safe direction.** Accepting more is safe. Refusing something that was accepted can break prompts and saved conversations.

### Harder exercises

1. Add `until` to the schema and to `find_orders`. What should the error say when `until` is before `since`? Write the text first, then the code.
2. `state="late"` gets no correction from `safe_fix`. Would `Try status="late"` be safe? Decide by our rule, one possible reading, and test it against `{"date": "2026-12-01"}`.
3. Write `find_order(order_id)` with an error for an unknown id that names `find_orders` as the way to find one. What should it say for `1055` without the `A-`?
4. Change `page_after` so that it survives a deleted row, by comparing `placed` and `order_id` in place of `ids.index`. Test it by removing `A-1051` between two pages.
5. Write a `response_format` argument with `concise` and `detailed` for one page. Measure both. Which field would you move from one to the other, and which later call makes you do so?

### Interview questions

**A tool returned an empty list and the agent told a customer something false. How do you fix it?**
Find out whether the list was truly empty or the filter value was not valid. Make the values an enum and refuse others with the allowed list. Return the filters with an empty result, so that "0 orders match status=returned" can be checked. Do not turn a real empty result into an error.

**What makes an error message good for a model?**
It says what was wrong, what is allowed and what to do next, in one or two sentences. It suggests a value only if one reading is possible. It has no traceback. For a failure the caller cannot fix, it says to stop.

**Your tool returns 40,000 tokens. What are your options?**
Fewer fields, a default page size, filters so that the caller can ask for less, a guard that counts tokens, or an error that names a better way to ask. Whichever you choose, state the total and how to continue.

**Offset or cursor?**
An offset is simple and allows jumping to page 7. It repeats or skips rows when data changes. A cursor follows a key and stays stable, but only moves forward. For lists that grow at the front, use a cursor.

**Why validate if the vendor guarantees the schema?**
Because the guarantee covers part of JSON Schema, and shape only. It cannot know that a day exists or that an order belongs to this customer. And not every caller uses strict mode.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="what was wrong, what is allowed, what to do next">

What three parts does a good error for a model have?

<div slot="answer">

What was wrong, what is allowed, and what to do next. Add a corrected value only when one reading is possible: `Late` means `late`, but "delayed" was nearest in spelling to "delivered".

</div>
</recall-q>
<recall-q id="r2">

A search finds nothing. Is that an error? And what must the result say?

<div slot="answer">

No. The search worked, and "none" is the answer. The result should name the filters that were used, so that a wrong filter can be noticed. A filter value that cannot exist is a different case: refuse it with an error.

</div>
</recall-q>
<recall-q id="r3">

You cut a result to 10 rows. What must go with them, and what happens without it?

<div slot="answer">

The total, and how to get the rest: the next page, or a narrower search. Without them, a caller that counts rows reports 10 where the truth is 22, and nothing shows that it is wrong.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-writing-tools-for-agents,anthropic-handle-tool-calls,anthropic-structured-outputs-schema-rules,openai-structured-outputs-guide,block-mcp-playbook,anthropic-advanced-tool-use"></res-list>
