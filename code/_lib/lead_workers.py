# Supplied for the lesson "Patterns 5: orchestrator and workers" (10-agents/pattern-orchestrator).
#
# The task: may we move to Kestrel, a made-up database service? The answer is spread over pages.
# A lead splits the question, one worker reads each page, and the results are merged.
#
#   1. The data: the question and four pages, all made up by us.
#   2. ask_lead(), worker(), write_answer(): STAND-INS for three kinds of model call. Rules, not
#      a neural network.
#   3. Working versions of what the lesson builds.
#   4. The bill. Tokens are characters / 4. The seconds of each call are settings of ours.
#
# Workers really run at the same time, with asyncio. One second of the story is SCALE seconds of
# real waiting. widgets/pattern-orchestrator.js holds a copy of this logic, on a clock of its
# own. Standard library only.
import asyncio
import json
import math
import re

# ---------- the data ----------

QUESTION = "Can we move to Kestrel? We need to know the price, the monthly cost, the limits, the uptime, the support and the security."

PAGES = {
    "price-page": {"date": "2026-11-03", "text": "Kestrel is a managed database for teams of every size. You pay for one plan and add nothing later. Monthly price: 90 dollars. Storage limit: 4 TB. You can change the plan at any time, and we count the days you used. Taxes depend on your country. Students and open projects can write to us about a lower price."},
    "docs-limits": {"date": "2025-03-14", "text": "This page lists the limits of a Kestrel database. A request over a limit is refused with an error that names it. Storage limit: 2 TB. Open connections: 500. Ask for a higher limit in the console. We answer such a request within a working day. Limits are counted for each database and not for each account."},
    "status-page": {"date": "2026-12-01", "text": "This page shows how the service has done. We count a minute as lost when more than one request in a hundred fails. Uptime last year: 99.95%. Longest outage: 3 hours. Every incident has a report with its cause and what we changed. You can get a message when a new incident is opened."},
    "support-page": {"date": "2026-09-20", "text": "Our support team answers by email and chat. Tell us the name of your database and the time of the problem. Support hours: weekdays, 8 to 18. First answer: within 4 hours. Paid plans go before free ones. For a lost password use the link on the login page, because support cannot change it for you."},
}
# The words the lead knows, the page it would send a worker to, in this order.
TOPICS = [("price", "price-page"), ("monthly cost", "price-page"), ("limits", "docs-limits"), ("uptime", "status-page"),
          ("support", "support-page"), ("security", "security-page")]

PROMPTS = {
    "lead": "Split the question into tasks that can be done at the same time. Reply with a JSON list. Each task has a topic, a goal and one page to read. The pages are price-page, docs-limits, status-page and support-page.",
    "worker": "You do one task for a lead. Read the page and reply with JSON only: a list of facts, each with fact, value, source and date.",
    "writer": "Answer the question from these findings only. Say which facts are in conflict and which topics have no answer.",
}

# ---------- time and failures ----------

SCALE = 0.01                     # one second of the story takes this long for real
LEAD, WRITER = 2, 2              # seconds of the first and the last call. Our settings
USUAL = {"price-page": 2, "docs-limits": 5, "status-page": 3, "support-page": 4}      # seconds of each worker. Ours
SECONDS = dict(USUAL)
DOWN = set()                     # pages that answer with an error
HANGS = set()                    # pages that never answer
ONCE = set()                     # pages that fail the first time only
CALLS = []                       # one entry per call: {"who", "input", "output"}
FINISHED = []                    # pages in the order in which their workers finished


def reset():
    for box in (DOWN, HANGS, ONCE):
        box.clear()
    CALLS.clear()
    FINISHED.clear()
    SECONDS.update(USUAL)


def tokens(text):
    """An estimate: characters / 4, rounded up. Not a tokenizer."""
    return math.ceil(len(text) / 4)


def as_json(value):
    return json.dumps(value, ensure_ascii=False)


# ---------- the stand-ins ----------

def ask_lead(question):
    """The lead's plan. One task for every word it knows, so two words for one thing make two tasks."""
    plan = [{"topic": topic, "goal": f"Find what the page says about the {topic}.", "page": page}
            for topic, page in TOPICS if topic in question.lower()]
    CALLS.append({"who": "lead", "input": tokens(PROMPTS["lead"]) + tokens(question), "output": tokens(as_json(plan))})
    return plan


def find_facts(page):
    found = re.findall(r"([A-Z][a-z ]+): ([^:]+?)\.(?= |$)", PAGES[page]["text"])
    return [{"fact": fact.lower(), "value": value, "source": page, "date": PAGES[page]["date"]} for fact, value in found]


async def worker(task):
    """Reads one page and returns its facts. It is paid for its input even when it fails."""
    page = task["page"]
    entry = {"who": page, "input": tokens(PROMPTS["worker"]) + tokens(task["goal"]) + tokens(PAGES[page]["text"]), "output": 0}
    CALLS.append(entry)
    await asyncio.sleep((1000 if page in HANGS else SECONDS[page]) * SCALE)
    FINISHED.append(page)
    if page in DOWN or page in ONCE:
        ONCE.discard(page)
        raise ConnectionError(f"{page} did not load")
    facts = find_facts(page)
    entry["output"] = tokens(as_json(facts))
    return facts


def write_answer(question, merged):
    """The last call. It repeats what it is given and adds nothing."""
    lines = [f"{fact}: {c['value']} ({c['source']}, {c['date']})" for fact, c in merged["facts"].items()]
    lines += [f"In conflict: {c['fact']}: " + " or ".join(f"{x['value']} ({x['source']}, {x['date']})" for x in c["claims"]) for c in merged["conflicts"]]
    lines += [f"No answer: {topic} ({why})" for topic, why in merged["missing"]]
    text = "\n".join(lines)
    CALLS.append({"who": "writer", "input": tokens(PROMPTS["writer"]) + tokens(question) + tokens(as_json(merged)), "output": tokens(text)})
    return text


# ---------- working versions of what the lesson builds ----------

LIMIT = 20                       # seconds a worker may take


def check_plan(plan, most=5):
    """The tasks to run, and the ones not run with the reason."""
    keep, dropped, seen = [], [], {}
    for task in plan:
        page = task["page"]
        if page not in PAGES:
            dropped.append((task["topic"], f"no page called {page}"))
        elif page in seen:
            dropped.append((task["topic"], f"same page as {seen[page]}"))
        elif len(keep) == most:
            dropped.append((task["topic"], f"more than {most} tasks"))
        else:
            seen[page] = task["topic"]
            keep.append(task)
    return keep, dropped


async def run_workers(tasks, limit=LIMIT):
    """One outcome per task, in the order of the tasks: {"task", "facts"} or {"task", "error"}."""
    jobs = [asyncio.wait_for(worker(task), limit * SCALE) for task in tasks]
    results = await asyncio.gather(*jobs, return_exceptions=True)
    return [{"task": t, "error": f"{type(r).__name__}: {r}".rstrip(": ")} if isinstance(r, Exception) else {"task": t, "facts": r}
            for t, r in zip(tasks, results)]


def merge(outcomes):
    """One value per fact. The newest page wins, and every disagreement is kept."""
    claims = {}
    for outcome in outcomes:
        for claim in outcome.get("facts", []):
            claims.setdefault(claim["fact"], []).append(claim)
    return {"facts": {fact: max(cs, key=lambda c: c["date"]) for fact, cs in claims.items()},
            "conflicts": [{"fact": fact, "claims": cs} for fact, cs in claims.items() if len({c["value"] for c in cs}) > 1],
            "missing": [[o["task"]["topic"], o["error"]] for o in outcomes if "error" in o]}


def orchestrate(question=QUESTION):
    keep, dropped = check_plan(ask_lead(question))
    merged = merge(asyncio.run(run_workers(keep)))
    merged["missing"] += [[topic, why] for topic, why in dropped if not why.startswith("same page")]
    return write_answer(question, merged), merged


def schedule(seconds, width):
    """When each task starts and ends, if at most `width` run at once and each takes the first free place."""
    free, out = [0] * width, []
    for s in seconds:
        place = free.index(min(free))
        out.append((free[place], free[place] + s))
        free[place] += s
    return out


def total(calls):
    return {"calls": len(calls), "input": sum(c["input"] for c in calls), "output": sum(c["output"] for c in calls)}


def one_call(question, answer):
    """The bill of one call that reads the question and all four pages, and writes the same answer."""
    pages = "\n".join(p["text"] for p in PAGES.values())
    return {"calls": 1, "input": tokens(PROMPTS["writer"]) + tokens(question) + tokens(pages), "output": tokens(answer)}
