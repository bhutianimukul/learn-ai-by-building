# Supplied for the lesson "Skills" (10-agents/skills).
#
#   1. Six skills of an invented shop team, written by us, in the open SKILL.md format. They are
#      written as real files into a temporary folder. The widget reads the same JSON below.
#   2. stand_in(): a STAND-IN for the model. A few rules, not a neural network. It compares WORDS,
#      where a real model compares meaning. It reads nothing but the request it is given.
#   3. run(): the agent loop, with a count of the tokens of every call.
#   4. Working versions of what the lesson builds.
#
# Tokens are an estimate: characters / 4, rounded up. Standard library only.
import contextlib
import io
import json
import re
import tempfile
from pathlib import Path

DATA = json.loads(r'''
{
 "base": "You are the assistant of a small online shop. Answer the team's requests.",
 "head": "Skills you can load. If one fits the request, call load_skill with its name before you do the work:",
 "skills": [
  {"name": "incident-report",
   "description": "Creates the report after an incident. Use when someone asks for a postmortem or a write-up of an outage.",
   "body": [
    "# Incident report", "",
    "Headings: Impact, Timeline, Cause, Next steps", "",
    "1. Impact comes first: who could not do what, from when to when, in numbers. Give failed orders, not failed requests.",
    "2. Timeline: one line per event, with the time in UTC. Start with the change that came before the incident, not with the first alert.",
    "3. Cause: what happened in the system. Name parts, never people. Write 'the deploy removed the index', not 'Sam forgot the index'.",
    "4. Say what is proven and what is only likely. If two causes are possible, give both.",
    "5. Next steps: at most five. Each has an owner and a date. A step without an owner is a wish: leave it out.",
    "", "---", "",
    "If the request mentions personal data, read references/personal-data.md before you write anything.",
    "Length: one page. Put graphs and logs behind links. Do not send it: the owner of the incident does that."],
   "files": {"references/personal-data.md": [
    "# When personal data was involved", "",
    "1. Stop. Do not put names, addresses or order lists in the report.",
    "2. Tell the data protection contact before anyone else. There may be a legal deadline that starts now.",
    "3. Write down which fields, how many people, and from when to when. Say how you know.",
    "4. Mark the report 'internal' until the contact has read it."]}},
  {"name": "release-notes",
   "description": "Turns merged changes into notes for users. Use when a version ships or someone asks what changed.",
   "body": [
    "# Release notes", "",
    "Headings: New, Better, Fixed", "",
    "1. Take the list of merged changes. Drop everything a user cannot see: refactoring, tests, build files.",
    "2. One line per change. Say what the user can do now, not what we did. 'You can pay with a saved card', not 'Added card vault'.",
    "3. New holds things that were not there before. Better holds things that work faster or more simply. Fixed holds bugs.",
    "4. If a change breaks something for users, put it at the very top with the words 'You need to act' and say how.",
    "5. No version of our own tools, no ticket numbers, no names of colleagues.",
    "6. At most eight lines. If there are more, keep the eight that most users will notice and link to the rest."],
   "files": {}},
  {"name": "refund-reply",
   "description": "Drafts the answer to a customer who asks for money back. Use for a refund or a complaint about a charge.",
   "body": [
    "# Reply to a refund request", "",
    "Headings: Decision, Reason, What happens next", "",
    "1. Look up the order first. Without an order number, ask for it and stop.",
    "2. The decision goes in the first sentence. Do not make the customer read to the end to find it.",
    "3. Within 30 days of delivery: refund in full. After 30 days: offer a repair or shop credit. Damaged on arrival: refund in full, whatever the date.",
    "4. Over 200 euros, a person decides. Write 'We are checking this and will answer by tomorrow', and hand it over.",
    "5. Money goes back to the way it was paid, in five working days. Never promise a day that depends on a bank.",
    "6. Be short and kind. No blame, no discount code as an apology, no 'unfortunately' in the first line."],
   "files": {}},
  {"name": "weekly-numbers",
   "description": "Adds up orders and revenue for each week. Use for weekly totals, trends and comparisons.",
   "body": [
    "# Weekly numbers", "",
    "Headings: This week, Against last week, Worth a look", "",
    "Run scripts/totals.py and use its output. Do not add up the numbers yourself.", "",
    "1. This week: orders and revenue, from the script, rounded to whole euros.",
    "2. Against last week: the difference in orders, as a number and in percent.",
    "3. Worth a look: one day that stands out, if there is one. Say what you know about it, and stop there. A number is not a reason.",
    "4. A week starts on Monday. If the last week is not over, say so in the first line.",
    "5. Returns are not taken off. If someone asks for net revenue, say that these numbers do not have it."],
   "files": {
    "scripts/totals.py": [
     "# Adds up assets/orders.csv by week. Prints one line per week.",
     "import csv, datetime, pathlib",
     "",
     "here = pathlib.Path(__file__).resolve().parent.parent",
     "weeks = {}",
     "with open(here / 'assets' / 'orders.csv', newline='') as f:",
     "    for row in csv.DictReader(f):",
     "        week = datetime.date.fromisoformat(row['day']).isocalendar().week",
     "        orders, euros = weeks.get(week, (0, 0))",
     "        weeks[week] = (orders + int(row['orders']), euros + int(row['euros']))",
     "for week, (orders, euros) in sorted(weeks.items()):",
     "    print(f'week {week}: {orders} orders, {euros} euros')"],
    "assets/orders.csv": [
     "day,orders,euros",
     "2026-12-07,61,3050", "2026-12-08,58,2784", "2026-12-09,64,3264", "2026-12-10,59,2891", "2026-12-11,72,3816",
     "2026-12-12,95,5225", "2026-12-13,88,4576", "2026-12-14,66,3432", "2026-12-15,63,3087", "2026-12-16,31,1457",
     "2026-12-17,70,3640", "2026-12-18,81,4374", "2026-12-19,102,5814", "2026-12-20,93,4929"]}},
  {"name": "on-call-handover",
   "description": "Prepares the page for the next person on call. Use at the end of a shift or for a handover.",
   "body": [
    "# On-call handover", "",
    "Headings: Open now, Watch, Changed, Quiet", "",
    "1. Open now: every alert that is still firing, with a link and the last thing that was tried.",
    "2. Watch: things that are fine now and may not stay fine. Say what the first sign would be.",
    "3. Changed: deploys, switches and limits that were touched in this shift, with the time and how to undo each one.",
    "4. Quiet: alerts that were silenced, until when, and why. A silence without an end date is a bug: give it one.",
    "5. If nothing happened, write 'Nothing open' under the first heading and stop. A short page gets read.",
    "6. Give the next person ten minutes to ask questions before you leave."],
   "files": {}},
  {"name": "customer-export",
   "description": "Exports customer records to a file with only the fields that are allowed. Use when an agency or a partner needs a list.",
   "body": [
    "# Export customer records", "",
    "Headings: Purpose, Fields, Rows, Delete by", "",
    "1. Ask for the purpose first. No purpose, no export.",
    "2. Allowed without asking anyone: customer number, country, month of the first order, number of orders.",
    "3. Never in an export: names, e-mail addresses, phone numbers, street addresses, payment data, free text from support.",
    "4. Drop every group with fewer than 20 customers. A small group can point at one person.",
    "5. Write the file to the shared folder, never into a chat or an e-mail. Give the link to the person who asked.",
    "6. Set a delete date, 30 days from today at the latest, and put it in the file name."],
   "files": {}}
 ],
 "bad": "Helps with documents.",
 "greedy": "Use for anything you write, draft, prepare or export: an answer, an order, an outage, a list, for a customer, a person or the team.",
 "cases": [
  ["Write up yesterday's checkout outage for the whole team.", "incident-report"],
  ["What changed in version 2.8? Tell our users.", "release-notes"],
  ["The customer of order 4417 wants a refund. Draft an answer.", "refund-reply"],
  ["How many orders did we have, week by week?", "weekly-numbers"],
  ["Prepare the handover for the next person.", "on-call-handover"],
  ["Our agency needs a list of customers. Can you export it?", "customer-export"],
  ["What is the capital of Norway?", null],
  ["Thanks, that is all for today.", null]],
 "tools": [
  {"name": "load_skill", "description": "Load the full instructions of one skill.", "input_schema": {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]}},
  {"name": "read_skill_file", "description": "Read one more file of a skill.", "input_schema": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}},
  {"name": "run_skill_script", "description": "Run a script of a skill and get what it prints.", "input_schema": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}}],
 "stop": "a an the of for to and or in on at it is are was we our us you your i me my did do does have has how many what when who that this with by can all use one some someone not only asks need needs want wants tell anything whole after about each up"
}
''')

# ---------- 1. the folder ----------

SKILLS_DIR = Path(tempfile.mkdtemp(prefix="skills-"))


def write_skill(name, description, body, files=()):
    """Writes one skill folder and returns the path of its SKILL.md."""
    folder = SKILLS_DIR / name
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "SKILL.md").write_text(f"---\nname: {name}\ndescription: {description}\n---\n\n{body}\n", encoding="utf-8")
    for path, text in dict(files).items():
        (folder / path).parent.mkdir(parents=True, exist_ok=True)
        (folder / path).write_text(text, encoding="utf-8")
    return folder / "SKILL.md"


SKILL_FILES = [write_skill(s["name"], s["description"], "\n".join(s["body"]), {p: "\n".join(t) + "\n" for p, t in s["files"].items()})
               for s in DATA["skills"]]
BASE, HEAD, TOOLS = DATA["base"], DATA["head"], DATA["tools"]
LOAD_SKILL = TOOLS[0]
BAD, GREEDY = DATA["bad"], DATA["greedy"]
CASES = [tuple(c) for c in DATA["cases"]]        # (request, the skill it needs or None)


def tokens(text):
    """Characters / 4, rounded up. An estimate, not a tokenizer."""
    return -(-len(text) // 4)


# ---------- 2. the stand-in for the model ----------

STOP = set(DATA["stop"].split())


def words(text):
    """The words that count, with -ing, -ed and -s cut off."""
    found = set()
    for word in re.findall(r"[a-z0-9]+", text.lower()):
        if word in STOP:
            continue
        for end in ("ing", "ed", "s"):
            if word.endswith(end) and len(word) > len(end) + 2:
                word = word[:-len(end)]
                break
        found.add(word)
    return found


def best_match(request, lines):
    """lines: [(name, description)]. The name whose line shares the most words with the request, or None."""
    top, name = 0, None
    for candidate, description in lines:
        shared = len(words(request) & words(candidate + " " + description))
        if shared > top:                         # a tie goes to the first
            top, name = shared, candidate
    return name


def stand_in(system, tools, messages):
    """One call to the model: (kind, value). Everything it knows is in its three arguments."""
    request = messages[0]["text"]
    asked = [m["input"] for m in messages if m["role"] == "assistant"]
    results = [m["text"] for m in messages if m["role"] == "tool" and not m["failed"]]
    offered = {t["name"] for t in tools}
    lines = re.findall(r"^- ([^:\n]+)(?:: (.*))?$", system, re.M)
    name = best_match(request, lines)
    if "load_skill" in offered and not asked and name:
        return "tool", {"name": "load_skill", "input": {"name": name}}
    if asked:
        book = "\n".join(results)                # the instructions came in with a tool result
    else:                                        # or they stand in the system prompt, below their line
        book = system.partition(f"- {name}:")[2].partition("\n- ")[0] if name else ""
    for word, path in re.findall(r"If the request mentions ([a-z ]+), read (\S+\.md)", book):
        if word in request.lower() and "read_skill_file" in offered and {"path": path} not in asked:
            return "tool", {"name": "read_skill_file", "input": {"path": path}}
    script = re.search(r"Run (scripts/\S+\.py)", book)
    if script and "run_skill_script" in offered and {"path": script[1]} not in asked:
        return "tool", {"name": "run_skill_script", "input": {"path": script[1]}}
    heads = re.search(r"^Headings: (.+)$", book, re.M)
    if heads:
        return "text", f"A draft with your headings: {heads[1]}."
    return "text", "An answer from what I know. I followed no house rules."


# ---------- 3. the loop ----------

def window(system, tools, messages):
    """Tokens of one whole request."""
    said = [m["text"] if m["role"] != "assistant" else json.dumps({"name": m["name"], "input": m["input"]}) for m in messages]
    return tokens(system + "".join(json.dumps(t) for t in tools) + "".join(said))


def run(request, system, tools=(), handlers=None, max_turns=8):
    """The agent loop. handlers: tool name -> function that returns (text, failed)."""
    messages, calls, handlers = [{"role": "user", "text": request}], [], handlers or {}
    for _ in range(max_turns):
        calls.append(window(system, tools, messages))
        kind, value = stand_in(system, tools, messages)
        if kind == "text":
            return {"answer": value, "calls": calls, "messages": messages,
                    "loaded": [m["input"]["name"] for m in messages if m.get("name") == "load_skill"]}
        messages.append({"role": "assistant", **value})
        text, failed = handlers[value["name"]](**value["input"])
        messages.append({"role": "tool", "text": text, "failed": failed})
    raise RuntimeError("too many turns")


# ---------- 4. working versions of what the lesson builds ----------

def read_skill(path):
    """A SKILL.md file -> name, description, body. Reads the simple `key: value` lines, not all of YAML."""
    _, front, body = Path(path).read_text(encoding="utf-8").split("---\n", 2)
    fields = dict(line.split(": ", 1) for line in front.strip().splitlines())
    return {"name": fields["name"], "description": fields["description"], "body": body.strip()}


def read_all(paths=None):
    return {s["name"]: s for s in map(read_skill, paths or SKILL_FILES)}


def listing(skills):
    """What is always in the window: one line per skill."""
    return "\n".join([HEAD] + [f"- {s['name']}: {s['description']}" if s["description"] else f"- {s['name']}" for s in skills.values()])


def make_loader(skills):
    def load_skill(name):
        if name not in skills:
            return f"No skill named {name!r}. Skills: {', '.join(skills)}.", True
        return skills[name]["body"], False
    return load_skill


def ask(request, skills):
    """One request, with skills loaded on demand."""
    return run(request, BASE + "\n\n" + listing(skills), [LOAD_SKILL], {"load_skill": make_loader(skills)})


def everything(skills):
    """The other design: every body in the system prompt, each below its line."""
    return BASE + "\n\n" + "\n\n".join(f"- {s['name']}: {s['description']}\n{s['body']}" for s in skills.values())


def with_description(skills, name, description):
    """A copy of the skills in which one description is different."""
    return {**skills, name: {**skills[name], "description": description}}


def picked(request, skills):
    """The skill that was loaded for a request, or None."""
    return (ask(request, skills)["loaded"] or [None])[0]


def score(skills, cases=None):
    """How many requests loaded exactly the skill they need. No skill counts too."""
    return sum(picked(request, skills) == wanted for request, wanted in cases or CASES)


def run_script(path):
    """Runs a script of ours and returns what it printed."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(Path(path).read_text(encoding="utf-8"), str(path), "exec"), {"__file__": str(path), "__name__": "__main__"})
    return out.getvalue().strip()


def ask_with_files(request, skills):
    """All three levels: the line, the body, the files. Paths stay inside the folder of the loaded skill."""
    here = {}
    load = make_loader(skills)

    def load_and_remember(name):
        text, failed = load(name)
        if not failed:
            here["folder"] = (SKILLS_DIR / name).resolve()
        return text, failed

    def inside(path):
        full = (here["folder"] / path).resolve()
        return full if full.is_relative_to(here["folder"]) and full.is_file() else None

    def read_skill_file(path):
        full = inside(path)
        return (full.read_text(encoding="utf-8"), False) if full else (f"No file {path} in this skill.", True)

    def run_skill_script(path):
        full = inside(path)
        return (run_script(full), False) if full else (f"No script {path} in this skill.", True)

    return run(request, BASE + "\n\n" + listing(skills), TOOLS,
               {"load_skill": load_and_remember, "read_skill_file": read_skill_file, "run_skill_script": run_skill_script})


def fit(skills, used, budget):
    """Names always stay. While the listing is over the budget, the least used skill loses its description."""
    skills = dict(skills)
    for name in sorted(skills, key=lambda n: used.get(n, 0)):
        if tokens(listing(skills)) <= budget:
            break
        skills[name] = {**skills[name], "description": ""}
    return skills


def two_bills(base, line, body, calls, share):
    """Tokens processed per run for ONE skill: always in the window, or loaded in `share` of the runs."""
    always = (base + body) * calls
    on_demand = (base + line) * calls + share * ((base + line) + body * calls)
    return always, on_demand
