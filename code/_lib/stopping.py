# Supplied for the lesson "Stopping safely" (10-agents/stopping-safely).
#
# A billing helper, in three parts that the lesson keeps apart:
#
#   1. Two small tools of ours over a made-up record: get_invoice and job_status. No AI.
#   2. A STAND-IN for the model: a few rules, not a neural network and not a recording. It is
#      PERSISTENT BY DESIGN: it never gives up while it may use tools. After a timeout it asks
#      the same thing again. After "check the spelling" it tries another spelling. That makes
#      it a fair opponent for the guards. It is not a measurement of how any real model behaves.
#   3. Working versions of what the lesson builds (room_for_another, fingerprint, is_stuck,
#      finish, run_safely).
#
# Tokens are an estimate: JSON text, 4 characters to a token. Standard library only.
import json
import re

# ---------- 1. the tools ----------

INVOICES = {f"INV-{101 + i}": total for i, total in enumerate([120, 80, 200, 50, 75, 310, 90, 60, 145, 220, 30, 100])}
JOBS = {"export-7": ["20% done", "40% done", "60% done", "80% done", "finished"],     # the answer changes on each look
        "export-8": ["running", "running", "running", "running", "finished"]}           # four looks give the same answer
LOG = []      # every time a tool really runs: (name, arguments)
CALLS = []    # every call to the model: was it allowed to use tools?
LOOKS = {}    # how often each job has been looked at: the world moves on between two looks


def get_invoice(invoice_id):
    """The total of one invoice. Invoice 2291 is in an archive that is down."""
    LOG.append(("get_invoice", {"invoice_id": invoice_id}))
    if invoice_id in INVOICES:
        return {"total": INVOICES[invoice_id]}
    if invoice_id.endswith("2291"):
        raise TimeoutError("the archive timed out after 30 s")
    raise LookupError("no such invoice, check the spelling")


def job_status(job):
    """How far one export job is."""
    LOG.append(("job_status", {"job": job}))
    if job not in JOBS:
        raise LookupError("no such job")
    LOOKS[job] = LOOKS.get(job, 0) + 1
    return {"status": JOBS[job][min(LOOKS[job], len(JOBS[job])) - 1]}


FUNCTIONS = {"get_invoice": get_invoice, "job_status": job_status}
TOOLS = [
    {"name": "get_invoice", "description": "The total of one invoice, by its id.",
     "input_schema": {"type": "object", "properties": {"invoice_id": {"type": "string"}}, "required": ["invoice_id"]}},
    {"name": "job_status", "description": "How far one export job is.",
     "input_schema": {"type": "object", "properties": {"job": {"type": "string"}}, "required": ["job"]}},
]


def run_tool(name, arguments):
    """Runs one request. Never raises. Returns (text for the model, did it fail)."""
    try:
        return json.dumps(FUNCTIONS[name](**arguments)), False
    except Exception as error:
        return f"Error: {error}.", True


def reset():
    """A fresh start: empty logs, and every job back at its beginning."""
    LOG.clear()
    CALLS.clear()
    LOOKS.clear()


# ---------- 2. the stand-in for the model ----------

MAX_OUT = 100     # the most tokens one reply may have. You set this limit on every request (max_tokens)
GROWTH = 200      # the most one round can add to the list: a reply (100), a tool result (60) and a closing note (40)


def estimate_tokens(obj):
    """JSON text, 4 characters to a token, rounded up. An estimate, not a tokenizer."""
    return -(-len(json.dumps(obj, ensure_ascii=False)) // 4)


def size_of(messages):
    """The input tokens of a call with this list. The tool definitions travel with it."""
    return estimate_tokens([TOOLS, messages])


def blocks(content):
    return [{"type": "text", "text": content}] if isinstance(content, str) else content


def text_of(response):
    return "".join(b["text"] for b in response["content"] if b["type"] == "text")


def cost_of(response):
    return response["usage"]["input_tokens"] + response["usage"]["output_tokens"]


def _spellings(invoice):
    number = invoice.split("-")[1]
    return [invoice, invoice.lower(), f"INV {number}", number]


def stand_in(messages, tools=True):
    """Rules in place of a model. It reads only the list. With tools=False it must answer with what it has."""
    question = blocks(messages[0]["content"])[0]["text"]
    asked = [b for m in messages for b in blocks(m["content"]) if b["type"] == "tool_use"]
    results = {b["tool_use_id"]: b for m in messages for b in blocks(m["content"]) if b["type"] == "tool_result"}
    if len(results) < len(asked) or messages[-1]["role"] != "user":
        raise ValueError("400: every tool_use needs a tool_result in the next message, before the model is called again")

    def reply(text=None, name=None, arguments=None):
        content = [{"type": "text", "text": text}] if text else [
            {"type": "tool_use", "id": f"toolu_{len(asked) + 1:02d}", "name": name, "input": arguments}]
        return {"role": "assistant", "content": content, "stop_reason": "end_turn" if text else "tool_use",
                "usage": {"input_tokens": size_of(messages), "output_tokens": estimate_tokens(content)}}

    last = results[asked[-1]["id"]]["content"] if asked else ""

    job = re.search(r"export-\d+", question)
    if job:
        status = json.loads(last)["status"] if last.startswith("{") else "not checked"
        if status == "finished":
            return reply(f"{job[0]} has finished.")
        if tools:
            return reply(None, "job_status", {"job": job[0]})
        return reply(f"{job[0]} has not finished. Last seen: {status}.")

    named = re.findall(r"INV-(\d+)", question)
    if not named:
        return reply("I can add up invoices such as INV-101 to INV-112, or wait for a job such as export-7.")
    ids = [f"INV-{n}" for n in range(int(named[0]), int(named[-1]) + 1)][:20]
    totals = {}
    for b in asked:
        if not results[b["id"]].get("is_error"):
            totals[b["input"]["invoice_id"]] = json.loads(results[b["id"]]["content"])["total"]
    missing = [i for i in ids if i not in totals]
    found = sum(totals.values())
    if not missing:
        return reply(f"The {len(ids)} invoices add up to {found}." if len(ids) > 1 else f"{ids[0]} is {found}.")
    if tools:
        spellings = _spellings(missing[0])
        tries = sum(1 for b in asked if b["input"].get("invoice_id") in spellings)
        return reply(None, "get_invoice", {"invoice_id": spellings[tries % 4] if "spelling" in last else missing[0]})
    if len(ids) == 1:
        return reply(f"I could not read {ids[0]}. The last attempt said: {last}" if asked else f"I did not look up {ids[0]}.")
    return reply(f"Not finished. I read {len(totals)} of {len(ids)} invoices. They add up to {found} so far. "
                 f"Not read: {missing[0]} to {missing[-1]}.")


def ask_model(messages, tools=True):
    """One call. tools=False stands for tool_choice "none": the reply can only be text."""
    CALLS.append(tools)
    return stand_in(messages, tools)


# ---------- 3. working versions of what the lesson builds ----------

WHY = {"turn_limit": "the turn limit was reached", "token_budget": "the token budget is used up",
       "stuck": "the same request keeps giving the same result"}


def room_for_another(spent, size, budget):
    """May the loop go round once more, and still pay for a final answer after that?"""
    this_call = size + MAX_OUT
    final_call = size + GROWTH + MAX_OUT          # by then the list is longer
    return spent + this_call + final_call <= budget


def fingerprint(name, arguments, result):
    """The same request with the same result gives the same text, whatever the order of the arguments."""
    return json.dumps([name, arguments, result], sort_keys=True)


def is_stuck(history, repeats):
    """True when the last `repeats` rounds were identical."""
    last = history[-repeats:]
    return len(last) == repeats and len(set(last)) == 1


def finish(messages, why, left):
    """One last call with tools off. Returns (answer, tokens used). If that fails, code writes the sentence."""
    fallback = f"Stopped: {WHY[why]}. There is no final answer."
    note = {"type": "text", "text": f"Stop now: {WHY[why]}. Answer from what is above and say what is missing."}
    closing = messages[:-1] + [{"role": "user", "content": blocks(messages[-1]["content"]) + [note]}]
    if size_of(closing) + MAX_OUT > left:
        return fallback, 0
    response = ask_model(closing, tools=False)
    if response["stop_reason"] != "end_turn" or not text_of(response):
        return fallback, cost_of(response)
    return text_of(response), cost_of(response)


def run_safely(question, max_turns=10, budget=8000, repeats=3):
    """The loop with three guards. It always returns a status and an answer, and never spends more than the budget."""
    messages, history, spent, turns = [{"role": "user", "content": question}], [], 0, 0
    while True:
        why = None
        if turns >= max_turns:
            why = "turn_limit"
        elif is_stuck(history, repeats):
            why = "stuck"
        elif not room_for_another(spent, size_of(messages), budget):
            why = "token_budget"
        if why:
            answer, cost = finish(messages, why, budget - spent)
            return {"status": why, "answer": answer, "turns": turns, "tokens": spent + cost}
        response = ask_model(messages)
        spent, turns = spent + cost_of(response), turns + 1
        messages.append({"role": "assistant", "content": response["content"]})
        if response["stop_reason"] != "tool_use":
            status = "done" if response["stop_reason"] == "end_turn" else "not_finished"
            return {"status": status, "answer": text_of(response), "turns": turns, "tokens": spent}
        results = []
        for block in response["content"]:
            if block["type"] == "tool_use":
                text, failed = run_tool(block["name"], block["input"])
                history.append(fingerprint(block["name"], block["input"], text))
                results.append({"type": "tool_result", "tool_use_id": block["id"], "content": text, "is_error": failed})
        messages.append({"role": "user", "content": results})
