# Supplied for the lesson "Compaction 3: the alternatives" (10-agents/compaction-alternatives).
#
# The task of compaction.py, ten nightly logs in a window that is too small, done in five ways:
#
#   nothing   send everything, with a window that is large enough. The run to compare with
#   compact   a summary replaces the old messages (compaction.py)
#   clear     the text of old tool results is removed, all else stays
#   notes     the agent saves each finding in a file, and the program starts a new list from it
#   helpers   the main agent gives each log to a subagent with a list of its own
#
# After the report the user asks one more question, about a detail that only the raw log has.
#
# think() is a STAND-IN for the model, and the summary is written by a rule. No model is called.
# The task, the logs and all texts are made up by us. Token counts are o200k_base, taken on
# 2026-12-26; a text that is not in the table is estimated as characters / 4.
# The lesson's widget reads the JSON below from this file. Needs compaction.py. Standard library only.
import json
import re

if "LOGS" not in globals():                      # on the page, compaction.py has already run
    from compaction import (_BY_LINE, DATA, FINDINGS, FULL_REPORT, KEEP, LARGEST_STEP, LOGS, SUMMARY_ROOM, SYSTEM, TASK, TOOL, WINDOW,
                            RequestError, as_text, check_pairs, compact, count, found_in, message_tokens, next_line, safe_cut, texts, user)

WAYS = json.loads(r'''
{
 "follow": "One more question: how many rows did refund-match handle in each step?",
 "about": "refund-match",
 "answer": "refund-match handled 75 rows in each step.",
 "no_answer": "I cannot say. The log is gone.",
 "gone": "Error: this log was deleted after it was read.",
 "placeholder": "[Old result removed to save space. Call the tool again if you need it.]",
 "notes_head": "Your notes from progress.md. The messages before them are gone.",
 "saved": "Saved.",
 "save_note": {"name": "save_note", "description": "Add one line to your file progress.md. The conversation can be cut at any time. What is in the file is given back to you.", "input_schema": {"type": "object", "properties": {"line": {"type": "string", "description": "The line to add"}}, "required": ["line"]}},
 "delegate": {"name": "delegate", "description": "Give one task to a helper that starts with an empty context. You get back only its last message.", "input_schema": {"type": "object", "properties": {"task": {"type": "string", "description": "The whole task, and what to reply"}}, "required": ["task"]}},
 "helper": "You do one task for another agent. It sees only your last message.",
 "brief": "Read the log of {job}. Reply with one line that starts with Finding: and says ok or failed, and why.",
 "brief_rows": "Read the log of {job}. Reply with the number of rows in each step.",
 "thoughts": "Before I go on, let me think about what this log tells me. The steps follow each other without a gap, the times look normal, and the number of rows is the same in every step. I compared the first step with the last one and looked for a warning between them. I also asked myself whether this job could explain the state of another job on the list, and I do not see a link so far. I will keep this in mind for the report and come back to it if a later log shows the same pattern. For now there is nothing in it that changes what I plan to do, so I will not open anything else for this job, and I will go on in the order of the list that you gave me, one log after the other.",
 "counts": {"follow": 15, "answer": 10, "no_answer": 9, "gone": 11, "placeholder": 17, "notes_head": 13, "saved": 2, "save_note": 79, "delegate": 74, "helper": 15, "thoughts": 157},
 "count_rows_brief": [17, 31],
 "count_briefs": [25, 24, 25, 25, 26, 26, 25, 25, 26, 26],
 "count_delegate_calls": [39, 38, 39, 39, 40, 40, 39, 39, 40, 40],
 "count_note_calls": [28, 28, 29, 24, 39, 28, 26, 29, 28, 30]
}
''')
FOLLOW, ANSWER, PLACEHOLDER = WAYS["follow"], WAYS["answer"], WAYS["placeholder"]
NAMES = ["nothing", "compact", "clear", "notes", "helpers"]
LIMIT = WINDOW - SUMMARY_ROOM - LARGEST_STEP     # 1,800, the trigger of the last lesson


def _call_text(name, **given):
    return json.dumps({"name": name, "input": given})


# The counts of the table, under the text they belong to. The lists are in the order of the ten jobs.
for _key, _n in WAYS["counts"].items():
    _BY_LINE[WAYS[_key] if isinstance(WAYS[_key], str) else json.dumps(WAYS[_key])] = _n
_rows = WAYS["brief_rows"].replace("{job}", WAYS["about"])
_BY_LINE[_rows], _BY_LINE[_call_text("delegate", task=_rows)] = WAYS["count_rows_brief"]
for _i, _job in enumerate(LOGS):
    _brief = WAYS["brief"].replace("{job}", _job)
    _BY_LINE[_brief] = WAYS["count_briefs"][_i]
    _BY_LINE[_call_text("delegate", task=_brief)] = WAYS["count_delegate_calls"][_i]
    _BY_LINE[_call_text("save_note", line=FINDINGS[_job])] = WAYS["count_note_calls"][_i]


# ---------- the stand-in for the model ----------

def think(messages, tools, chatty=False, note="all"):
    """One reply. Everything it knows is in `messages`. note="failures": it saves only what failed."""
    check_pairs(messages)
    names = [tool["name"] for tool in tools]
    known, new, seen, last_error = {}, [], [], False
    for message in messages:
        new, last_error = [], False
        for block in message["content"]:
            text = "" if block["type"] == "tool_use" else block.get("content") or block["text"]
            seen.append(text)
            end = re.search(r"job=(\S+) ((?:failed|ok): .*)$", text)
            if block["type"] == "tool_result" and end:
                new.append(f"Finding: {end[1]} {end[2]}.")
            elif block["type"] == "tool_result" and text.startswith("Finding: "):
                new.append(text)
            last_error = last_error or text == WAYS["gone"]
            known.update({line.split(" ")[1]: line for line in text.split("\n") + new if line.startswith("Finding: ")})
    said = texts(messages)
    calls = []

    def call(name, **given):
        calls.append({"type": "tool_use", "id": f"toolu_{len(messages):02d}{'ab'[len(calls)]}", "name": name, "input": given})

    if FOLLOW in said or "number of rows" in said[0]:        # a detail that only the raw log has
        if any(re.search(rf"job={WAYS['about']} step=1 rows=75|{re.escape(ANSWER)}", text) for text in seen):
            return _reply([ANSWER], [])
        if last_error or WAYS["no_answer"] in seen:
            return _reply([WAYS["no_answer"]], [])
        if "delegate" in names:
            call("delegate", task=WAYS["brief_rows"].replace("{job}", WAYS["about"]))
        else:
            call("read_log", job=WAYS["about"])
        return _reply([], calls)

    if said[0] != TASK:                          # a helper, with one log to read
        job = re.search(r"log of (\S+)\.", said[0])[1]
        if job in known:
            return _reply([known[job]], [])
        call("read_log", job=job)
        return _reply([], calls)

    todo = [job for job in LOGS if job not in known]
    fresh = [line for line in new if "delegate" not in names]
    lines = fresh + ([WAYS["thoughts"]] if chatty and fresh else [])
    if "save_note" in names and fresh and (note == "all" or " failed:" in fresh[0]):
        call("save_note", line=fresh[0])
    if not todo:
        if calls:                                # save the last finding before the report
            return _reply(lines, calls)
        return _reply([DATA["done"]] + [known[job] for job in LOGS], [])
    if "delegate" in names:
        call("delegate", task=WAYS["brief"].replace("{job}", todo[0]))
    else:
        call("read_log", job=todo[0])
    return _reply(lines + [next_line(todo[0])], calls)


def _reply(lines, calls):
    return {"role": "assistant", "content": ([{"type": "text", "text": "\n".join(lines)}] if lines else []) + calls}


# ---------- what the program does when the list is too long ----------

def findings_only(old):
    """The summary: a rule that keeps every finding. A real model chooses for itself."""
    return "\n".join([DATA["head"]] + list(found_in(old).values()))


def clear_results(messages, keep=1, protect=()):
    """Remove the text of all tool results but the newest `keep`. Results of the jobs in `protect` stay."""
    results = [b for m in messages for b in m["content"] if b["type"] == "tool_result"]
    old = [b["tool_use_id"] for b in results[:max(0, len(results) - keep)] if not any(f"job={job} " in b["content"] for job in protect)]
    return [{**m, "content": [{**b, "content": PLACEHOLDER} if b.get("tool_use_id") in old else b for b in m["content"]]} for m in messages]


def from_notes(messages, notes, keep=KEEP):
    """A new list: the task, the file, and the newest messages word for word."""
    block = {"type": "text", "text": "\n".join([WAYS["notes_head"]] + notes)}
    return [{"role": "user", "content": [messages[0]["content"][0], block]}] + messages[safe_cut(messages, keep):]


# ---------- the run ----------

def run_way(way, chatty=False, once=False, note="all", protect=(), limit=LIMIT, window=WINDOW, max_calls=40, room=None):
    """The whole task in one of the five ways. once=True: a log can be read only one time. room: your own way to make room."""
    bill, notes, read = [], [], []
    limit -= count(WAYS["thoughts"]) * chatty    # its steps are larger, so the trigger comes earlier
    tools = [WAYS["delegate"]] if way == "helpers" else [TOOL, WAYS["save_note"]] if way == "notes" else [TOOL]

    def request(kind, system, tools, messages):
        parts = [system] + [json.dumps(tool) for tool in tools] + [as_text(b) for m in messages for b in m["content"]]
        used = sum(map(count, parts))
        if way != "nothing" and used + 200 > window:
            raise RequestError(f"{used:,} tokens and 200 for the reply do not fit in {window:,}")
        bill.append({"kind": kind, "input": used, "parts": parts})

    def use(block):
        name, given = block["name"], block["input"]
        if name == "save_note":
            notes.append(given["line"])
            return WAYS["saved"]
        if name == "delegate":
            return helper(given["task"])
        if once and given["job"] in read:
            return WAYS["gone"]
        read.append(given["job"])
        return LOGS[given["job"]]

    def turn(kind, system, tools, messages):
        """One call to the model and the tools it asks for. Returns the longer list and whether it is done."""
        request(kind, system, tools, messages)
        reply = think(messages, tools, chatty and kind == "main", note)
        bill[-1]["output"] = message_tokens(reply)
        results = [{"type": "tool_result", "tool_use_id": b["id"], "content": use(b)} for b in reply["content"] if b["type"] == "tool_use"]
        return messages + [reply] + ([{"role": "user", "content": results}] if results else []), not results

    def helper(task):
        kind, messages, done = f"helper {len(read) + 1}", [user(task)], False
        while not done:
            messages, done = turn(kind, WAYS["helper"], [TOOL], messages)
        return messages[-1]["content"][0]["text"]

    def fits(messages, share=1):
        """Is the request under this share of the trigger?"""
        return count(SYSTEM) + sum(count(json.dumps(t)) for t in tools) + sum(map(message_tokens, messages)) <= limit * share

    def summarised(messages):
        def writer(old):
            request("summary", SYSTEM, tools, messages)      # the call sends the conversation as it stands
            text = findings_only(old)
            bill[-1]["output"] = count(text)
            return text
        return compact(messages, writer)

    def make_room(messages):
        if room:
            return room(messages, fits, clear_results, summarised)
        if way == "compact":
            return summarised(messages)
        if way == "clear":
            return clear_results(messages, 1, protect)
        if way == "notes":
            return from_notes(messages, notes)
        return messages

    messages, answers, error = [user(TASK)], [], None
    try:
        for question in (None, FOLLOW):
            if question:
                messages = messages + [user(question)]
            done = False
            while not done and len(bill) < max_calls:
                if way != "nothing" and not fits(messages):
                    messages = make_room(messages)
                messages, done = turn("main", SYSTEM, tools, messages)
            if not done:
                break
            answers.append(messages[-1]["content"][0]["text"])
    except RequestError as problem:
        error = str(problem)
    return {"way": way, "report": answers[:1] == [FULL_REPORT], "detail": answers[1:] == [ANSWER], "answers": answers, "error": error,
            "peak": max(b["input"] for b in bill if b["kind"] in ("main", "summary")), "sent": sum(b["input"] for b in bill),
            "calls": len(bill), "read": read, "notes": notes, "messages": messages, "bill": bill}


def with_cache(bill, cached=0.1):
    """All input in units of one fresh token, when a start that any earlier request had costs `cached` of it."""
    total = 0
    for i, b in enumerate(bill):
        best = 0
        for earlier in bill[:i]:
            same = 0
            for x, y in zip(earlier["parts"], b["parts"]):
                if x != y:
                    break
                same += count(x)
            best = max(best, same)
        total += b["input"] - best + cached * best
    return round(total)


# ---------- working versions of what the lesson builds ----------

def layers(messages, fits, clear, summarise):
    """Clear first. Summarise only if that did not make enough room."""
    shorter = clear(messages)
    return shorter if fits(shorter, 0.6) else summarise(messages)


def score(run):
    return {"report": run["report"], "detail": run["detail"], "largest": run["peak"], "sent": run["sent"], "calls": run["calls"]}


def growth(way):
    """How many tokens one more finished job leaves in the main list, on average over the ten jobs."""
    finding = sum(map(count, FINDINGS.values()))
    ask = sum(count(next_line(j)) + count(json.dumps({"name": "read_log", "input": {"job": j}})) + 1 for j in LOGS)
    if way == "helpers":
        ask = sum(count(next_line(j)) + count(json.dumps({"name": "delegate", "input": {"task": WAYS["brief"].replace("{job}", j)}})) for j in LOGS)
    result = {"nothing": sum(map(count, LOGS.values())), "clear": 10 * count(PLACEHOLDER)}.get(way, 0)
    return round((finding + (0 if way in ("compact", "notes") else ask) + result) / len(LOGS))
