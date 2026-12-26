---
id: 10-agents/compaction-alternatives
title: Compaction 3: the alternatives
build: One long task done four ways in the same small window: with a summary, with old tool results removed, with notes in a file, and with helpers. You build the parts, compare them in one table, and write the rule that picks one.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["context-window", "agent-loop", "tool-calling-basics"]
widget: compaction-alternatives
sources:
  - Anthropic, Context editing | https://platform.claude.com/docs/en/build-with-claude/context-editing | opened 2026-12-26
  - Anthropic, Memory tool | https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool | opened 2026-12-26
  - Anthropic, Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025-09-29
  - Anthropic, Managing context on the Claude Developer Platform | https://claude.com/blog/context-management | 2025-09-29
---

A summary is one way to go on when the window is full. There are three more: remove old tool results, write notes to a file, or give the reading to a helper. Each has [a lesson](#/l/10-agents/context-engineering-trimming) [of its](#/l/10-agents/memory) [own](#/l/10-agents/subagents). Here all four do the same long task, so that you can see what each one costs and what each one loses.

### What runs on this page

- **The task is the one from [Compaction 1](#/l/10-agents/compaction-build-it)**: read ten nightly logs in a window of 2,400 tokens and report which jobs failed. Then the user asks one more question, about a detail that stands only in a log.
- **The model is a stand-in.** It is a few rules. It reads only the list it gets, notes a finding after each log, and reads a log again when it needs to. It never overlooks anything, which a real model does.
- **The summary is written by a rule** that keeps every finding.
- **The token counts are real**, by `o200k_base`, taken on 26 December 2026. So the sizes and the bills are measured, and "right" means right for this stand-in.

## Predict

The list has grown to 1,864 tokens. Four logs are old, the fifth has just arrived. After each log the agent wrote one line with its finding. Your program now removes the text of the four old logs and changes nothing else. No summary is written.

<predict-q id="p-clear" kind="choice">

What does the agent do next?

- It reads the four logs again
- <span data-correct>It goes on with the sixth log</span>
- It stops, because its history has holes
- It reports only the fifth job

<div slot="reveal">

**It goes on.** The findings stand in its own words, and those were not touched. The list is now 673 tokens. That took no model call.

It works because the agent had written down what it needed before the log disappeared. All four ways in this lesson depend on that same moment: somebody turns a long text into a short one before the long one goes. They differ in who does it, and when.

</div>
</predict-q>

## Play

The table shows all ways side by side. *Report* is the main task. *Detail* is the late question: how many rows did `refund-match` handle in each step?

1. Look at the table as it is. Which way has the smallest *Largest*? Which sends the fewest tokens, and with how many calls?
2. Tick **Each log can be read only once**. What changes in the column *Detail*?
3. Untick it. Tick **The agent writes a long thought after each log**. One way is refused. Why that one?
4. Untick it. Tick the last box, and choose **Notes in a file**. The report is right. What did it cost?

<ways-lab id="lab"></ways-lab>

Choose a way in the table, and the player shows its list just before and after room was made.

<flow-player flow="make-room" input-from="#lab" title="The moment the list gets too long"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="Four ways to turn a long text into a short one. Clear: nobody writes, the text is removed. Notes: the agent writes, after each step. Summary: a model writes, when the window is full. Helper: the helper writes, and the long text never comes in.">
  <text x="14" y="34" font-size="20">who writes it short?</text>
  <path class="ink hl" d="M12 43 Q90 50 184 42"/>
  <text x="14" y="82" font-size="18">clear</text>
  <text x="104" y="82" font-size="16" class="soft">nobody. it only goes</text>
  <text x="14" y="130" font-size="18">notes</text>
  <text x="104" y="130" font-size="16" class="soft">the agent, step by step</text>
  <text x="14" y="178" font-size="18">summary</text>
  <text x="104" y="178" font-size="16" class="soft">a model, all at once</text>
  <text x="14" y="226" font-size="18">helper</text>
  <text x="104" y="226" font-size="16" class="soft">the helper. the long</text>
  <text x="104" y="246" font-size="16" class="soft">text never comes in</text>
</svg>
</figure>

| Way | What leaves the list | What stands in its place | Extra work |
|---|---|---|---|
| **Summarise** | All old messages | One text, written when the window is full | A model call that reads the whole list |
| **Clear old results** | The text of old tool results | A short placeholder for each | None |
| **Notes in a file** | All old messages | The file, written by the agent step by step | One small tool call per step |
| **Helpers** | Nothing: it never comes in | The helper's last message | A window and at least two calls per helper |

The last-minute part matters. A summary is written once, in a hurry, by someone who does not know what will be needed. Notes are written while the text is still in front of the agent. It is the difference between minutes taken in the meeting and minutes written from memory the next day. The comparison stops here: the agent does not get a second chance from memory. What is not in the list or the file is gone.

<predict-q id="p-limit" kind="choice">

Which of the four can the program do without the agent's cooperation, at any moment?

- Notes in a file
- <span data-correct>Clearing old results</span>
- Helpers

<div slot="reveal">

**Clearing.** It changes a list, nothing more. Notes must have been written before, and helpers must have been asked before. If you add them only when the window is full, it is too late. A summary is possible at any time too, but it needs a model call and room for it.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 470 130" role="img" aria-label="Every way keeps the short text. Whether the long text can be fetched again decides what you may throw away.">
  <text x="14" y="36" font-size="19">can you read it again?</text>
  <path class="ink" d="M206 30 L244 30 M235 23 L246 30 L235 37"/>
  <text x="256" y="36" font-size="18">yes: throw it away</text>
  <path class="ink" d="M206 40 L242 74 M230 72 L244 76 L240 62"/>
  <text x="256" y="84" font-size="18">no: save it first</text>
  <path class="ink hl" d="M254 93 Q320 99 388 92"/>
  <text x="14" y="120" font-size="16" class="soft">this question comes before every other one.</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `FULL_LIST`, the agent's list when it gets too long, 1,864 tokens. `size(messages)` counts a whole request. `safe_cut(messages, keep)` returns the index from which the newest messages stay, and keeps pairs together. `run_way(name, …)` runs the whole task.

### Step 1: clear, and keep the pairs

The request that asked for a log stays, and so does the result block with its id. Only the text goes. Results you cannot get again can be protected.

<py-cell id="s1-clear" title="Step 1 · remove the text, keep the block" uses="compaction,four_ways">
<script type="text/x-python" data-part="setup">
FULL_LIST = NEARLY_FULL
size = request_tokens
</script>
<script type="text/x-python" data-part="starter">
def clear_results(messages, keep=1, protect=()):
    results = [b for m in messages for b in m["content"] if b["type"] == "tool_result"]
    old = [b["tool_use_id"] for b in ____         # all but the newest `keep`
           if not any(f"job={job} " in b["content"] for job in protect)]
    return [{**m, "content": [____ if b.get("tool_use_id") in old else b for b in m["content"]]} for m in messages]

after = clear_results(FULL_LIST)
print(f"{size(FULL_LIST):,} -> {size(after)} tokens, {len(FULL_LIST)} -> {len(after)} messages\n")
for message in after[1:5]:
    for block in message["content"]:
        print(f"{block['type']:12}{as_text(block)[:86]}")
</script>
<script type="text/x-python" data-part="solution">
def clear_results(messages, keep=1, protect=()):
    results = [b for m in messages for b in m["content"] if b["type"] == "tool_result"]
    old = [b["tool_use_id"] for b in results[:max(0, len(results) - keep)]         # all but the newest `keep`
           if not any(f"job={job} " in b["content"] for job in protect)]
    return [{**m, "content": [{**b, "content": PLACEHOLDER} if b.get("tool_use_id") in old else b for b in m["content"]]} for m in messages]

after = clear_results(FULL_LIST)
print(f"{size(FULL_LIST):,} -> {size(after)} tokens, {len(FULL_LIST)} -> {len(after)} messages\n")
for message in after[1:5]:
    for block in message["content"]:
        print(f"{block['type']:12}{as_text(block)[:86]}")
</script>
<script type="text/x-python" data-part="check">
_a = clear_results(FULL_LIST)
check_pairs(_a)
_texts = [b["content"] for m in _a for b in m["content"] if b["type"] == "tool_result"]
assert len(_texts) == 5, f"All five result blocks must stay, or the API refuses the list. You have {len(_texts)}. Replace the text only: {{**b, 'content': PLACEHOLDER}}."
assert _texts[:4] == [PLACEHOLDER] * 4 and "job=currency-rates" in _texts[4], "The four old results become the placeholder, and the newest one keeps its text."
assert sum(b["content"] == PLACEHOLDER for m in clear_results(FULL_LIST, keep=0) for b in m["content"] if b["type"] == "tool_result") == 5, "With keep=0 all five are old. results[:-0] is an empty list, so count from the front: results[:len(results) - keep]."
assert clear_results(FULL_LIST, keep=9) == FULL_LIST, "With keep=9 nothing is old. len(results) - keep is negative then: use max(0, …)."
assert "job=payroll" in str(clear_results(FULL_LIST, protect=("payroll",))), "A protected result must keep its text."
assert "job=payroll" in str(FULL_LIST), "You changed the original list. Build new blocks with {**b, ...}."
</script>
<div data-hint>The first gap is a slice from the front: <code>results[:max(0, len(results) - keep)]</code>. The short form <code>results[:-keep]</code> breaks for 0.</div>
<div data-hint>A copy of the block with another text: <code>{**b, "content": PLACEHOLDER}</code></div>
</py-cell>

1,864 tokens became 673, and all 11 messages are still there. Four logs went. Everything the agent said and asked is untouched.

### Step 2: start again from the file

With notes, the agent has a second tool, `save_note(line)`, and it is told that the conversation can be cut at any time. When the list is too long, the program does not ask anybody. It builds a new list from the file.

<py-cell id="s2-notes" title="Step 2 · task, file, newest messages" uses="compaction,four_ways">
<script type="text/x-python" data-part="setup">
FULL_LIST = NEARLY_FULL
size = request_tokens
NOTES = list(FINDINGS.values())[:4]               # what the agent saved after the first four logs
</script>
<script type="text/x-python" data-part="starter">
def from_notes(messages, notes, keep=KEEP):
    task = messages[0]["content"][0]              # the first block. An older copy of the file would stand behind it
    file = {"type": "text", "text": "\n".join([WAYS["notes_head"]] + notes)}
    return ____

after = from_notes(FULL_LIST, NOTES)
print(f"{size(FULL_LIST):,} -> {size(after)} tokens, {len(FULL_LIST)} -> {len(after)} messages\n")
print(after[0]["content"][1]["text"])
</script>
<script type="text/x-python" data-part="solution">
def from_notes(messages, notes, keep=KEEP):
    task = messages[0]["content"][0]              # the first block. An older copy of the file would stand behind it
    file = {"type": "text", "text": "\n".join([WAYS["notes_head"]] + notes)}
    return [{"role": "user", "content": [task, file]}] + messages[safe_cut(messages, keep):]

after = from_notes(FULL_LIST, NOTES)
print(f"{size(FULL_LIST):,} -> {size(after)} tokens, {len(FULL_LIST)} -> {len(after)} messages\n")
print(after[0]["content"][1]["text"])
</script>
<script type="text/x-python" data-part="check">
_a = from_notes(FULL_LIST, NOTES)
assert isinstance(_a, list) and _a[0].get("role") == "user", "The result is a list of messages, and the first one has the role 'user' and two blocks: task and file."
assert _a[0]["content"][0]["text"] == TASK and len(_a[0]["content"]) == 2, "The first message holds the task, word for word, and then the file."
assert len(_a) == 3, f"After the first message the newest request and its log should follow: 3 messages in all. Yours has {len(_a)}. Add messages[safe_cut(messages, keep):]."
check_pairs(_a)
_b = from_notes(_a + FULL_LIST[-2:], NOTES + ["Finding: x ok."])
assert len(_b[0]["content"]) == 2 and "Finding: x ok." in _b[0]["content"][1]["text"], "The second time, the new file replaces the old copy. There must be one file in the list, not two."
</script>
<div data-hint>The same shape as after a compaction: one user message with two blocks, and then the newest messages.</div>
<div data-hint><code>[{"role": "user", "content": [task, file]}] + messages[safe_cut(messages, keep):]</code></div>
</py-cell>

The list has the same shape as after a compaction. The difference is the author. These four lines were written one by one, each right after its log, and they also survive a crash of the program.

### Step 3: one table

The fourth way, a helper for each log, is the one you built in [Subagents](#/l/10-agents/subagents). Now run them all. Two numbers matter: the largest request of the main list decides whether the task fits. The sum of all requests, helpers and summary calls included, is what you pay for.

<py-cell id="s3-table" title="Step 3 · four ways, one task" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
def score(run):
    calls = run["bill"]                           # every call: {"kind": "main", "summary" or "helper 3", "input": tokens}
    return {
        "report": run["report"], "detail": run["detail"],
        "largest": max(____),                     # requests that carry the main list: main and summary calls
        "sent": ____,                             # every token you pay for
        "calls": len(calls),
    }

print("              report  detail  largest    sent  calls")
for name in NAMES:
    s = score(run_way(name))
    print(f"{name:14}{'yes' if s['report'] else 'NO':8}{'yes' if s['detail'] else 'NO':8}{s['largest']:7,}{s['sent']:8,}{s['calls']:7}")
</script>
<script type="text/x-python" data-part="solution">
def score(run):
    calls = run["bill"]                           # every call: {"kind": "main", "summary" or "helper 3", "input": tokens}
    return {
        "report": run["report"], "detail": run["detail"],
        "largest": max(c["input"] for c in calls if c["kind"] in ("main", "summary")),   # requests that carry the main list
        "sent": sum(c["input"] for c in calls),   # every token you pay for
        "calls": len(calls),
    }

print("              report  detail  largest    sent  calls")
for name in NAMES:
    s = score(run_way(name))
    print(f"{name:14}{'yes' if s['report'] else 'NO':8}{'yes' if s['detail'] else 'NO':8}{s['largest']:7,}{s['sent']:8,}{s['calls']:7}")
</script>
<script type="text/x-python" data-part="check">
_t = score({"report": True, "detail": True, "bill": [{"kind": "main", "input": 100}, {"kind": "helper 1", "input": 900}, {"kind": "summary", "input": 300}]})
assert _t["largest"] != 900, "A helper has a window of its own, so its size does not count for the main list. Keep only the kinds 'main' and 'summary'."
assert _t["largest"] == 300, f"The summary call reads the main list, so it has to fit too: 300 in this small test. Yours: {_t['largest']}."
assert _t["sent"] == 1300, f"You pay for every call, also those of helpers and for summaries: 1,300 in this small test. Yours: {_t['sent']}."
_c = score(run_way("compact"))
assert (_c["largest"], _c["sent"], _c["calls"]) == (1918, 16313, 15), f"For compact expected 1,918, 16,313 and 15. Yours: {_c}."
</script>
<div data-hint>The kind of a helper's call is <code>helper 1</code>, <code>helper 2</code> and so on. Test for the two kinds that you want.</div>
<div data-hint><code>max(c["input"] for c in calls if c["kind"] in ("main", "summary"))</code> and <code>sum(c["input"] for c in calls)</code></div>
</py-cell>

| Way | Largest | Sent | Calls |
|---|---|---|---|
| Send everything (needs a larger window) | 3,786 | 24,482 | 12 |
| Summarise | 1,918 | 16,313 | 15 |
| Clear old results | 1,754 | 14,491 | 13 |
| Notes in a file | 1,791 | 15,613 | 14 |
| Helpers | 986 | 13,047 | 35 |

All four finish in a window that is too small for the task, and all four save tokens. The summary costs the most here, because its two extra calls read the whole list. Helpers send the least and make 35 calls, one after the other in our run, so the user waits longer. All but the first line of the table had to read one log again for the late question. The bills of summarising, clearing and notes lie close together. So these numbers do not decide. The kind of task does.

### Step 4: the rule that picks one

Write down what you know about a task and let code choose. The order of the questions is the rule.

<py-cell id="s4-choose" title="Step 4 · questions in the right order" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
def choose(results_fill_it, can_read_again, parts_are_independent):
    """results_fill_it: most of the list is tool results, not conversation."""
    if not results_fill_it:
        return ____                               # long talk, long thoughts: removing results frees little
    if parts_are_independent:
        return ____                               # the main agent never needs the raw text
    if can_read_again:
        return ____                               # the cheapest step is enough
    return ____                                   # the text will be gone: write down what matters while you see it

for case in [(True, True, False), (True, False, False), (True, True, True), (False, True, False)]:
    print(case, "->", choose(*case))
</script>
<script type="text/x-python" data-part="solution">
def choose(results_fill_it, can_read_again, parts_are_independent):
    """results_fill_it: most of the list is tool results, not conversation."""
    if not results_fill_it:
        return "compact"                          # long talk, long thoughts: removing results frees little
    if parts_are_independent:
        return "helpers"                          # the main agent never needs the raw text
    if can_read_again:
        return "clear"                            # the cheapest step is enough
    return "notes"                                # the text will be gone: write down what matters while you see it

for case in [(True, True, False), (True, False, False), (True, True, True), (False, True, False)]:
    print(case, "->", choose(*case))
</script>
<script type="text/x-python" data-part="check">
assert choose(False, True, False) == "compact", "If the conversation itself is long, clearing results and helpers do not shorten it. Only a summary does: 'compact'."
assert choose(True, True, True) == "helpers", "Independent parts with long results: the raw text does not have to enter the main list at all. That is 'helpers'."
assert choose(True, True, False) == "clear", "Results that can be read again may simply go: 'clear'."
assert choose(True, False, False) == "notes", "If a result cannot be read again, the agent has to save what matters while it sees it: 'notes'."
</script>
<div data-hint>The four answers are the names from the table: <code>"compact"</code>, <code>"clear"</code>, <code>"notes"</code> and <code>"helpers"</code>. Each is used once.</div>
</py-cell>

This is a first draft of a decision, not a law. In real agents you combine them, and in *Go deeper* you do.

## Break it

<break-it id="b1">

**Experiment 1: the log is gone.** Many results cannot be fetched again: a page that changed, a one-time export, a test that fails only sometimes. Now each log can be read once. The report still works in all ways. Then the user asks how many rows `refund-match` handled in each step.

<predict-q id="b1-p" kind="choice">

Which of the four ways can still answer?

- Clearing, because it changed the least
- Notes, because the file survives
- Helpers, because the helper read the whole log
- <span data-correct>None of the four</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · what cannot be fetched twice" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
for name in NAMES:
    run = run_way(name, once=True)
    print(f"{name:9} report {'yes' if run['report'] else 'NO '}  detail: {run['answers'][1]}")

run = run_way("clear", once=True, protect=("refund-match",))
print(f"\nclear, with that one log protected: {run['answers'][1]}  Largest request: {run['peak']:,}")
</script>
</py-cell>

<div slot="why">

**None of the four.** Each kept the finding, "ok: 600 refunds matched", and nobody thought that the 75 rows would matter. The file survives, but it holds only what the agent chose to save. The helper saw the number and did not report it, because nobody asked.

Protecting the one log works, if you know in advance which one. Usually you do not. The better habit is to save every result that cannot be fetched again to a file or a store, whole, at the moment it arrives, and to put its path into the placeholder. Then any of the four ways is safe, because every text can be read again.

Notice what the agent said: "I cannot say. The log is gone." Our stand-in is honest. A real model may fill the gap with a number.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a note for failures only.** To keep the file short, someone writes in the prompt: "Save a note when a job failed." Healthy jobs are not worth a line. The run is allowed 40 calls.

<predict-q id="b2-p" kind="choice">

What happens to the report, and to the bill?

- The report misses the healthy jobs, the bill is smaller
- <span data-correct>The report is right, and the bill almost doubles</span>
- There is no report

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the job that left no trace" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
from collections import Counter

for note in ("all", "failures"):
    run = run_way("notes", note=note)
    print(f"notes on {note:9} report {'yes' if run['report'] else 'NO'}, {run['sent']:6,} tokens, {len(run['read'])} logs read, {len(run['notes'])} notes")
    print("   read more than once:", {job: n for job, n in Counter(run["read"]).items() if n > 1})
</script>
</py-cell>

<div slot="why">

**The report is right, and the bill almost doubles**: 28,975 tokens instead of 15,613, and 24 logs read instead of 11. After each new start the agent finds no trace of the healthy jobs, so it reads their logs again.

"Nothing to report" is also a result. A progress file has to say what is done, not only what is interesting. It is the same reason why a job queue records successes.

This version is harder to notice than [the vague summary](#/l/10-agents/compaction-build-it~break-it) of the first lesson. There the report never came. Here it comes, it is correct, and only the bill knows. With the long thoughts from Play switched on as well, this agent never finishes.

</div>
</break-it>

## In real models

What we expect to last:

- **Remove before you rewrite.** Clearing needs no model and keeps the agent's words.
- **Write it down before it goes.** Every way depends on a short text made while the long one was visible.
- **Whatever cannot be fetched again must be saved first.**
- **The size of the main list and the bill are two numbers.** A way can be good for one and bad for the other.

<right-now checked="2026-12-26">

**What Anthropic's documentation says about the four.** <claim-tag kind="documented"></claim-tag>

| Way | In the API or product | What the docs say |
|---|---|---|
| Summarise | Compaction, on the server | "For most use cases, server-side compaction is the primary strategy" for long conversations |
| Clear | Context editing, in beta | "useful for specific scenarios where you need more fine-grained control". Starts at 100,000 input tokens and keeps the 3 newest tool uses, unless you change it |
| Notes | The memory tool, run by your code | It adds an instruction to the system prompt: "ASSUME INTERRUPTION: Your context window might be reset at any moment" |
| Helpers | Subagents, in Claude Code for example | The engineering post says each "returns only a condensed, distilled summary of its work", often 1,000 to 2,000 tokens |

- **They are meant to be combined.** On clearing: use it with the memory tool when Claude "still needs details from old tool results". On compaction: "memory preserves the information that must survive summarization".
- **A warning that may not come.** With the memory tool, near the clearing threshold the API tells Claude to save what is important. On Claude Opus 5.6 and Claude Sonnet 5.6 it does not send this warning, "so test whether Claude saves what it needs in time". Ask in your own prompt for a note after each step, as our notes way does. If something is lost, `exclude_tools` protects the results of a tool.
- **Your copy stays whole.** With context editing on the server "your application keeps the full, unmodified conversation history".

**Which way for which task**, from Anthropic's engineering post of September 2025: compaction for tasks with much back-and-forth, notes for "iterative development with clear milestones", several agents for research "where parallel exploration pays dividends".

**Their own measurement.** The launch post of the same day reports, for an internal set of search tasks, 29% better results with context editing alone and 39% with the memory tool added. In a web search test of 100 turns, context editing used 84% fewer tokens. The post names neither the model for these numbers nor the number of tasks. It is a vendor's claim about its own product, and "better" is not explained.

Sources: [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) · [Memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool) · [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [Managing context](https://claude.com/blog/context-management)

</right-now>

Our table and that advice do not agree on the first step: here the summary cost the most. Our agent is a special case. It has short thoughts, long results that can be read again, and it notes every finding. For independent evidence on clearing against summarising, with real models on 500 software tasks, see [the study in Trim it](#/l/10-agents/context-engineering-trimming~measured-on-coding-agents). It found similar results for most models.

**What to do with this as an engineer**

1. Measure what fills your window, with [the inspector](#/l/10-agents/context-engineering-what-fills-the-window). Results or conversation?
2. List your tools. For each one: can the result be fetched again? If not, save it when it arrives.
3. Start with clearing. Add a summary for when clearing is not enough.
4. Add notes when a task lasts longer than one session, or when a crash must not cost the work.
5. Use helpers for parts that need much reading and little explaining.
6. Run [the quiz from the last lesson](#/l/10-agents/compaction-what-it-forgot) on each way, not only on the summary.

## Go deeper

### All of them only postpone

After each finished job, something stays in the main list for good. With clearing it is the finding, the request and the placeholder. With notes or a summary it is only the finding. So each list still grows, at a different speed.

| Way | Left behind per job, in tokens |
|---|---|
| Send everything | 350 |
| Clear old results | 59 |
| Helpers | 62 |
| Summarise, or notes | 14 |

How many jobs fit? Take the trigger, subtract what is always there and the room for the newest log, and divide.

<py-cell id="d1-fit" title="Exercise · how far does each way carry" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
def jobs_that_fit(limit, fixed, newest, per_job):
    return ____                                   # whole jobs

always = count(SYSTEM) + count(json.dumps(TOOL)) + count(TASK)
for way in NAMES:
    newest = 0 if way == "helpers" else 350       # a helper's log never comes into this list
    print(f"{way:9} leaves {growth(way):3} per job: about {jobs_that_fit(LIMIT, always, newest, growth(way)):3} jobs")
</script>
<script type="text/x-python" data-part="solution">
def jobs_that_fit(limit, fixed, newest, per_job):
    return (limit - fixed - newest) // per_job    # whole jobs

always = count(SYSTEM) + count(json.dumps(TOOL)) + count(TASK)
for way in NAMES:
    newest = 0 if way == "helpers" else 350       # a helper's log never comes into this list
    print(f"{way:9} leaves {growth(way):3} per job: about {jobs_that_fit(LIMIT, always, newest, growth(way)):3} jobs")
</script>
<script type="text/x-python" data-part="check">
assert jobs_that_fit(1000, 100, 200, 70) == 10, f"1,000 − 100 − 200 = 700, and 700 ÷ 70 = 10 jobs. Yours: {jobs_that_fit(1000, 100, 200, 70)}. Subtract both what is fixed and the newest log."
assert jobs_that_fit(1000, 100, 200, 80) == 8, "8.75 jobs means 8 finished jobs. Use // to round down."
</script>
<div data-hint>What is left for old jobs is <code>limit - fixed - newest</code>.</div>
</py-cell>

Sending everything carries 3 jobs, clearing 21, helpers 26, a summary or notes about 92. These are estimates from averages. We ran only the ten jobs.

Two lessons. Clearing alone is fine for a few dozen steps and not for a thousand. And a summary with a fixed maximum length would never fill the window. It pays with facts, a few at each round, as [the last lesson](#/l/10-agents/compaction-what-it-forgot~break-it) showed. For very long work even the notes have to leave the list: keep the file outside, and read only the part you need.

### Clear first, then summarise

In Play, the agent with long thoughts broke clearing: its request number 11 would have been 2,433 tokens. Its own words filled the window, and clearing leaves them alone. The obvious combination: clear, look whether that made enough room, and only then pay for a summary.

"Enough" needs care. If clearing brings you just under the trigger, it fires again on the next request. Ask for real headroom, here at most 60% of the trigger.

<py-cell id="d2-layers" title="Exercise · the cheap step first" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
def layers(messages, fits, clear, summarise):
    """fits(messages, share) is True when the request is at most this share of the trigger."""
    shorter = clear(messages)
    if ____:
        return shorter
    return ____                                   # which list should the summary call read?

for label, chatty in [("short thoughts", False), ("long thoughts", True)]:
    for name, room in [("clear", None), ("layers", layers)]:
        run = run_way("clear", chatty=chatty, room=room)
        summaries = sum(b["kind"] == "summary" for b in run["bill"])
        print(f"{label:15} {name:7} report {'yes' if run['report'] else 'NO '}  {run['sent']:6,} tokens, {summaries} summaries  {run['error'] or ''}")
</script>
<script type="text/x-python" data-part="solution">
def layers(messages, fits, clear, summarise):
    """fits(messages, share) is True when the request is at most this share of the trigger."""
    shorter = clear(messages)
    if fits(shorter, 0.6):
        return shorter
    return summarise(messages)                    # which list should the summary call read?

for label, chatty in [("short thoughts", False), ("long thoughts", True)]:
    for name, room in [("clear", None), ("layers", layers)]:
        run = run_way("clear", chatty=chatty, room=room)
        summaries = sum(b["kind"] == "summary" for b in run["bill"])
        print(f"{label:15} {name:7} report {'yes' if run['report'] else 'NO '}  {run['sent']:6,} tokens, {summaries} summaries  {run['error'] or ''}")
</script>
<script type="text/x-python" data-part="check">
_seen = []
_out = layers("full", lambda m, share=1: _seen.append((m, share)) or False, lambda m: "cleared", lambda m: "summary of " + m)
assert _seen and _seen[0][0] == "cleared", "Test the list after clearing: fits(shorter, 0.6). The list before it is too long by definition."
assert _seen[0][1] == 0.6, f"Ask for headroom: fits(shorter, 0.6). You asked for a share of {_seen[0][1]}, and then the next request is over the trigger again."
assert _out == "summary of full", f"The summary call should read the original list, where the old results still have their text. Yours returned {_out!r}."
assert layers("full", lambda m, share=1: True, lambda m: "cleared", lambda m: "summary") == "cleared", "If clearing made enough room, return the cleared list. No summary."
</script>
<div data-hint>Test the shorter list, with the share: <code>fits(shorter, 0.6)</code>.</div>
<div data-hint>Once cleared, the logs have no text. A summary of that list can only repeat what the agent already said. Give the writer the original.</div>
</py-cell>

With short thoughts nothing changes: no summary is needed. With long thoughts the task now gets done, with four summaries, for 20,174 tokens.

Our summary rule reads only findings, so it would not notice if you gave it the cleared list. A real model would lose the chance to look at the logs one last time. This holds only for results that were not cleared in an earlier round.

### The bill with a cache

A [[prompt cache|prompt-caching]] makes a repeated start of a request cheap. Each way changes the start at a different place, so the order can change. The cell counts a cached token as a tenth of a fresh one. It leaves out the extra price for writing the cache, minimum lengths and expiry.

<py-cell id="d3-cache" title="Fresh tokens and cached ones" uses="compaction,four_ways">
<script type="text/x-python" data-part="starter">
print("            all fresh   with a cache")
for name in NAMES:
    run = run_way(name)
    print(f"{name:10}{run['sent']:10,}{with_cache(run['bill']):14,}")
</script>
</py-cell>

Without a cache, sending everything is the most expensive by far. With one it costs 5,856 units, and the four ways cost 5,465 to 6,033. The advantage is almost gone. The summary is now slightly dearer than doing nothing.

So with a cache you do not shorten the list to save money. You do it because the window ends, or because a model works better with less in front of it. And you do it rarely and thoroughly. The details are in [Trim it](#/l/10-agents/context-engineering-trimming~when-does-clearing-pay).

The summary call is cheap here for one reason: it sends the conversation exactly as it stands, so nearly all of it comes from the cache. A summary call with another system prompt, or only the old part, would start fresh.

### What each way does to trust

The four differ in where text from outside ends up. An instruction hidden in a log is still marked as a tool result after clearing, or it is gone. After a summary it can stand in a user message, in the words of the summary. In a notes file it lives on into the next session, and [Memory](#/l/10-agents/memory) shows an attack on that. A helper can pass it on in its report. <claim-tag kind="inferred"></claim-tag>

Files need the usual care too: who may read them, how long they stay, and what happens when a customer wants their data deleted. Clearing is the only one of the four that creates no new copy.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Error 400 after clearing | The result block was deleted, not only its text | Check the pairing after each change of the list |
| The agent reads the same thing again and again | The result it needed was cleared, or its note does not say "done" | Count equal tool calls per task |
| Clearing runs before every request | It frees too little each time | Log tokens before and after. Ask for headroom |
| The notes contradict each other | Lines are added and never corrected | Read the file after a long run. Give one line per item, and replace it |
| A helper's answer is right and useless | The brief did not ask for the detail | Read the brief, not the answer |
| The summary is worse since clearing was added | The summary call reads placeholders | Give it the original list, or save results outside |
| Everything works, and the bill grows | Extra reads, extra calls, or a cache that starts again each time | Tokens per finished task, by kind of call |

### Harder exercises

1. Change `PLACEHOLDER` so that it names the job and the way to read the log again. Which number in the table changes? Would a real model profit?
2. Write `save_first(result)`: it stores a result under a path and returns a placeholder with the path. Then let the late question read the path. Which of the four ways now pass Experiment 1?
3. Let the notes file hold at most 100 tokens. What should the agent do when it is full? Write the rule, and test it with ten jobs.
4. Give each helper two jobs. Predict the largest request, the tokens and the calls. Then check it with [Subagents](#/l/10-agents/subagents), which has that setting.
5. The combination of notes and clearing is what the docs suggest. Write a `room` function that clears, and falls back to the notes. When is it better than `layers`?

### Interview questions

**An agent runs out of context after an hour. What do you do?**
First look at what fills the window. If it is tool results that can be fetched again, clear old ones and keep the agent's findings. If it is the conversation, summarise. If the work has independent parts, move them to helpers. If the work must survive restarts, let the agent keep a progress file. And save results that cannot be fetched again before any of this.

**When would you prefer notes over a summary?**
When you know what progress looks like, and when a crash must not lose it. Notes are written step by step, while the text is visible, and they are in a file already. The price is one more tool, more calls, and a model that has to keep the habit.

**Do subagents save tokens?**
They keep the main list small. The total can go up or down. In the example it was lower, with almost three times the calls. With a cache it was about the same as everything else.

**Why not clear and be done?**
The requests, the placeholders and the agent's own words stay, so the list still grows. If the agent writes a lot, clearing frees little. A summary is the fallback.

**How would you compare the ways for your product?**
The same real tasks, several runs each. Finished tasks, cost per finished task with the cache included, time, repeated tool calls, and questions about details from old results.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three alternatives to a summary. For each: who writes the short text, and when?

<div slot="answer">

Clearing old results: nobody, the text is only removed, and what the agent wrote earlier has to be enough. Notes in a file: the agent, step by step. Helpers: the helper, at the end of its part, and the long text never enters the main list.

</div>
</recall-q>
<recall-q id="r2">

Which question about a tool result comes before every choice, and what do you do if the answer is no?

<div slot="answer">

Can it be fetched again? If not, save it whole to a file or store when it arrives, and leave its path in the list. Otherwise no way can bring back a detail that nobody wrote down.

</div>
</recall-q>
<recall-q id="r3">

An agent saves notes only about failures. The report is right, and the bill has almost doubled. Why?

<div slot="answer">

After each new start, the file says nothing about healthy jobs, so the agent checks them again. A progress file has to record what is done, not only what is interesting.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-context-editing,anthropic-memory-tool,anthropic-effective-context-engineering,anthropic-context-management-post"></res-list>
