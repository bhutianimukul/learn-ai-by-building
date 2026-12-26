---
id: 10-agents/skills
title: Skills
build: A skill loader. It keeps one line per skill in the window, hands over the full instructions when the model asks, and counts what that saves. Then one bad description switches a skill off without any error.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "system-prompt", "context-window"]
widget: skills
sources:
  - Agent Skills, Specification | https://agentskills.io/specification | opened 2026-12-26
  - Anthropic, Agent Skills overview | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview | opened 2026-12-26
  - Anthropic, Skill authoring best practices | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices | opened 2026-12-26
  - Anthropic, Claude Code, Extend Claude with skills | https://code.claude.com/docs/en/skills | opened 2026-12-26
  - OpenAI, Codex, Build skills | https://learn.chatgpt.com/docs/build-skills | opened 2026-12-26
  - OpenAI, Codex release 0.176.0 | https://github.com/openai/codex/releases/tag/rust-v0.176.0 | 2026-12-10
---

Your team has house rules for incident reports, refunds, release notes and exports. Put them all in the system prompt, and the model reads all of them for every question, "thanks" included. Leave them out, and it makes up its own rules. A [[skill|agent-skill]] is the way between: a file of instructions that enters the window only when a request needs it. In this lesson you build the loader.

### What runs on this page

- **The skills are real files.** The cells write six of them into the page's own temporary folder, in the open `SKILL.md` format. We wrote them, for an invented online shop.
- **The model is a stand-in made of rules.** It picks the skill whose line shares the most words with the request. A real model compares meaning and will often do better. Both can read only what is in the window, and that is the point here. No real model was run for this lesson, so none of its scores is a score of a real model.
- **Token counts are an estimate**: characters divided by 4.

## Predict

An agent has six skills. For each one, the window always holds a single line: a name and a description. The full instructions are in files. One of the lines is this:

```text
- incident-report: Helps with documents.
```

A colleague asks: "Write up yesterday's checkout outage for the whole team."

<predict-q id="p-vague" kind="choice">

What do you see?

- An error: no skill matches
- The skill loads anyway, because its instructions talk about outages
- <span data-correct>A normal-looking answer that follows none of your rules</span>

<div slot="reveal">

**A normal-looking answer.** The instructions do mention outages, but they are in a file that the model has not read. All it has is the line, and the line says "documents". So our stand-in asks for no skill and answers in its own way.

Nothing failed. No log line is red. You will build this, watch it happen, and then write the test that catches it.

</div>
</predict-q>

## Play

Three things to try:

1. Press the requests one by one. Watch which skill is marked, and which words it shares with the request.
2. Press **Describe incident-report as "Helps with documents."** and pick the outage request again. Then repair the description in your own words.
3. Switch to **all in the system prompt** and press "Thanks, that is all for today." What does this thank-you cost now?

<skill-shelf id="shelf"></skill-shelf>

The player shows the request you chose, step by step. Watch what moves from the folder into the window, and what never does.

<flow-player flow="skill-enters" input-from="#shelf" title="One request, one skill"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Three levels. One: the line, always in the window. Two: the body, when the model asks. Three: more files and scripts, when the body points to them. The model chooses from level one alone.">
  <text x="14" y="32" font-size="20">1 the line</text>
  <text x="150" y="32" font-size="17" class="soft">always here</text>
  <path class="ink hl" d="M12 41 Q60 46 108 40"/>
  <path class="ink" d="M40 52 L40 74 M33 65 L40 76 L47 65"/>
  <text x="14" y="106" font-size="20">2 the body</text>
  <text x="150" y="106" font-size="17" class="soft">when asked for</text>
  <path class="ink" d="M40 120 L40 142 M33 133 L40 144 L47 133"/>
  <text x="14" y="174" font-size="20">3 more files</text>
  <text x="150" y="174" font-size="17" class="soft">if the body</text>
  <text x="150" y="196" font-size="17" class="soft">points there</text>
  <text x="14" y="240" font-size="17">the model chooses from</text>
  <text x="14" y="262" font-size="17">level 1 ALONE</text>
</svg>
</figure>

A skill is a folder with a file called `SKILL.md`. The file has two parts:

```text
---
name: refund-reply
description: Drafts the answer to a customer who asks for money back. Use for a refund or a complaint about a charge.
---

# Reply to a refund request
1. Look up the order first. …
```

The part between the `---` lines is the [[front matter|front-matter]]: short facts about the file. The rest is the body. The folder can also hold more files and scripts.

The loader shows these parts at different times. That is called [[progressive disclosure|progressive-disclosure]]: show little first, and more when it is needed.

You know the pattern. A man page is one line in an index until you open it. The comparison stops at who decides. A person who finds nothing in the index looks further. A model that finds no fitting line goes on without the page, and does not tell you.

<catch-up id="context-window">

In this lesson: the lines of all skills take a little of every window. A body takes its share only after it was loaded, and then on every later call of that conversation.

</catch-up>

Here are sizes from Anthropic's documentation: about 100 tokens for the metadata of a skill, and a body under 5,000. Take 30 skills with bodies of 5,000 tokens.

<predict-q id="p-size" kind="number" answer="8000">

Everything up front needs 30 × 5,000 = 150,000 tokens. How many tokens are in the window with 30 lines of 100 tokens and **one** body loaded?

<div slot="reveal">

**8,000.** 30 × 100 = 3,000 for the lines, and 5,000 for the body. If the request needs no skill, it is 3,000.

</div>
</predict-q>

So the line has two jobs. It must be short, because everybody pays for it. And it must say when the skill is needed, because the model has nothing else to choose from. The description of a tool has the same two jobs, and [Tools 1: names and descriptions](#/l/10-agents/tool-design-names-and-descriptions) tests it the same way.

<figure class="hand-note">
<svg viewBox="0 0 440 140" role="img" aria-label="Helps with documents, crossed out. Better: what it does, plus when to use it, in the words people use.">
  <text x="12" y="34" font-size="20">"Helps with documents."</text>
  <path class="ink no" d="M8 29 L222 24"/>
  <text x="12" y="80" font-size="20">what it does + WHEN to use it</text>
  <path class="ink hl" d="M10 89 Q140 96 284 88"/>
  <text x="12" y="116" font-size="17" class="soft">in the words your team really types: outage, write-up, postmortem</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `SKILL_FILES`, the paths of the six `SKILL.md` files. `BASE`, a short system prompt. `tokens(text)`, the estimate.

### Step 1: read one file

Split a file into its front matter and its body. Real front matter is YAML. Ours uses only simple `key: value` lines, so a few lines of Python can read it.

<py-cell id="s1-read" title="Step 1 · front matter and body" uses="skills">
<script type="text/x-python" data-part="starter">
from pathlib import Path

def read_skill(path):
    text = Path(path).read_text(encoding="utf-8")
    _, front, body = text.split("---\n", ____)       # how many cuts? The body may contain --- too
    fields = dict(line.split(": ", 1) for line in front.strip().splitlines())
    return {"name": fields["name"], "description": ____, "body": body.strip()}

first = read_skill(SKILL_FILES[0])
print(first["name"], "|", first["description"])
print(tokens(first["body"]), "tokens in the body. It ends:")
print(first["body"][-80:])
</script>
<script type="text/x-python" data-part="solution">
from pathlib import Path

def read_skill(path):
    text = Path(path).read_text(encoding="utf-8")
    _, front, body = text.split("---\n", 2)          # how many cuts? The body may contain --- too
    fields = dict(line.split(": ", 1) for line in front.strip().splitlines())
    return {"name": fields["name"], "description": fields["description"], "body": body.strip()}

first = read_skill(SKILL_FILES[0])
print(first["name"], "|", first["description"])
print(tokens(first["body"]), "tokens in the body. It ends:")
print(first["body"][-80:])
</script>
<script type="text/x-python" data-part="check">
_all = {}
for _p in SKILL_FILES:
    try:
        _s = read_skill(_p)
    except ValueError as _e:
        raise AssertionError(f"Reading {_p.parent.name} failed: {_e}. Two cuts give three parts: the nothing before the first ---, the front matter, and the body. More cuts also split the body where it has a --- line of its own.")
    _all[_s["name"]] = _s
assert len(_all) == 6, f"The six files have six names. Yours found {len(_all)}."
assert _all["incident-report"]["body"].endswith("the owner of the incident does that."), "The end of the incident-report body is missing. It has a --- line in the middle, so cut only twice: split('---\\n', 2)."
assert _all["incident-report"]["description"].startswith("Creates the report"), f"description should be the text after 'description: ', which is fields['description']. Yours is {_all['incident-report']['description']!r}."
assert not any("description:" in _s["body"] for _s in _all.values()), "The front matter is still in the body."
</script>
<div data-hint>The file starts with <code>---</code>. So the first cut leaves an empty part, and the second one ends the front matter. After that, stop cutting.</div>
<div data-hint><code>split("---\n", 2)</code> and <code>fields["description"]</code></div>
</py-cell>

### Step 2: the part that is always there

Write the list that goes into the system prompt. One line per skill, and nothing else.

<py-cell id="s2-listing" title="Step 2 · one line per skill" uses="skills" needs="s1-read">
<script type="text/x-python" data-part="starter">
def listing(skills):
    lines = [HEAD]                       # one sentence: load a skill before you do the work
    for skill in skills.values():
        lines.append(f"- {____}: {____}")
    return "\n".join(lines)

SKILLS = {s["name"]: s for s in map(read_skill, SKILL_FILES)}
print(listing(SKILLS))
print("the lines:", tokens(listing(SKILLS)), "tokens. All bodies:", sum(tokens(s["body"]) for s in SKILLS.values()))
</script>
<script type="text/x-python" data-part="solution">
def listing(skills):
    lines = [HEAD]                       # one sentence: load a skill before you do the work
    for skill in skills.values():
        lines.append(f"- {skill['name']}: {skill['description']}")
    return "\n".join(lines)

SKILLS = {s["name"]: s for s in map(read_skill, SKILL_FILES)}
print(listing(SKILLS))
print("the lines:", tokens(listing(SKILLS)), "tokens. All bodies:", sum(tokens(s["body"]) for s in SKILLS.values()))
</script>
<script type="text/x-python" data-part="check">
_t = {"tea": {"name": "tea", "description": "Makes tea.", "body": "Boil water first."}}
_l = listing(_t)
assert "Boil water" not in _l, "The body is in the list. Then every request pays for every body, and nothing is saved. Use the name and the description only."
assert "- tea: Makes tea." in _l, f"Each skill needs the line '- name: description'. For the skill tea, yours made {_l.splitlines()[-1]!r}."
assert tokens(listing(SKILLS)) == 205, f"With our six skills the list has 205 tokens. Yours has {tokens(listing(SKILLS))}. Keep the HEAD line and the form '- name: description'."
</script>
<div data-hint><code>skill</code> is a dictionary with the keys <code>name</code>, <code>description</code> and <code>body</code>. Which two belong in the line?</div>
<div data-hint><code>{skill['name']}: {skill['description']}</code></div>
</py-cell>

205 tokens for six lines, against 1,040 for six bodies. Ours are short. Real ones are often longer, and then the gap is wider.

### Step 3: the body, on request

Loading is an ordinary tool. The model asks for `load_skill` with a name. Your code answers with the body, as the tool result. `run` is [the loop](#/l/10-agents/the-loop) you know.

<catch-up id="agent-loop">

In this lesson: one skill means two calls to the model. The first asks for the skill. The second has the body in its window and does the work.

</catch-up>

<py-cell id="s3-load" title="Step 3 · load_skill" uses="skills" needs="s1-read,s2-listing">
<script type="text/x-python" data-part="starter">
def make_loader(skills):
    def load_skill(name):
        """Returns (text for the model, did it fail)."""
        if ____:                                   # the model can ask for a skill that does not exist
            return f"No skill named {name!r}. Skills: {', '.join(skills)}.", True
        return ____, False
    return load_skill

def ask(request, skills):
    system = BASE + "\n\n" + listing(skills)
    return run(request, system, [LOAD_SKILL], {"load_skill": make_loader(skills)})

result = ask("The customer of order 4417 wants a refund. Draft an answer.", SKILLS)
print("loaded:", result["loaded"])
print("tokens of each call:", result["calls"])
print(result["answer"])
print(make_loader(SKILLS)("refunds"))
</script>
<script type="text/x-python" data-part="solution">
def make_loader(skills):
    def load_skill(name):
        """Returns (text for the model, did it fail)."""
        if name not in skills:                     # the model can ask for a skill that does not exist
            return f"No skill named {name!r}. Skills: {', '.join(skills)}.", True
        return skills[name]["body"], False
    return load_skill

def ask(request, skills):
    system = BASE + "\n\n" + listing(skills)
    return run(request, system, [LOAD_SKILL], {"load_skill": make_loader(skills)})

result = ask("The customer of order 4417 wants a refund. Draft an answer.", SKILLS)
print("loaded:", result["loaded"])
print("tokens of each call:", result["calls"])
print(result["answer"])
print(make_loader(SKILLS)("refunds"))
</script>
<script type="text/x-python" data-part="check">
_load = make_loader(SKILLS)
try:
    _bad = _load("refunds")
except KeyError:
    raise AssertionError("load_skill('refunds') raised a KeyError. A wrong name is the model's mistake, and the model can repair it if it reads the real names. Test first: if name not in skills.")
assert _bad[1] is True and "refund-reply" in _bad[0], f"A wrong name should give the text with the real names, and True. Yours gave {_bad!r}."
_good = _load("refund-reply")
assert _good[1] is False, "refund-reply exists, and yours said it does not. The test should be: name not in skills."
assert isinstance(_good[0], str), "The tool result is text. Return the body, skills[name]['body'], not the whole dictionary."
assert _good[0].startswith("# Reply to a refund request"), f"The result should be the body, with the instructions. Yours begins {_good[0][:50]!r}."
_r = ask("The customer of order 4417 wants a refund. Draft an answer.", SKILLS)
assert _r["loaded"] == ["refund-reply"] and "Decision" in _r["answer"], f"The answer should follow the headings of refund-reply. Yours: {_r['answer']!r}."
</script>
<div data-hint>The first gap is a test on the dictionary: is there such a name? The second is what the model needs to read now.</div>
<div data-hint><code>name not in skills</code> and <code>skills[name]["body"]</code></div>
</py-cell>

The answer uses the headings from the body: Decision, Reason, What happens next. The stand-in copied them from its window. They were not there in the first call, which had 284 tokens. They were there in the second, with 478. The body also says to look up the order first. This agent has no tool for that, so no order is looked up.

The name is looked up in a dictionary. It is never pasted into a path. A model that asks for `../../etc/passwd` gets the list of skills.

### Step 4: the bill

Loading costs an extra call, and each call sends the whole window again. So count all calls, not only the last window. `everything(skills)` is the other design: a system prompt with all six bodies, each below its line.

<py-cell id="s4-bill" title="Step 4 · on demand against up front" uses="skills" needs="s1-read,s2-listing,s3-load">
<script type="text/x-python" data-part="starter">
def bills(request, skills):
    """(tokens on demand, tokens up front), over all calls of the run."""
    on_demand = ask(request, skills)["calls"]          # one number per call
    up_front = run(request, everything(skills))["calls"]
    return ____, ____

total = [0, 0]
for request, wanted in CASES:
    a, b = bills(request, SKILLS)
    total = [total[0] + a, total[1] + b]
    print(f"{a:5} {b:5}   {request}")
print(total)
</script>
<script type="text/x-python" data-part="solution">
def bills(request, skills):
    """(tokens on demand, tokens up front), over all calls of the run."""
    on_demand = ask(request, skills)["calls"]          # one number per call
    up_front = run(request, everything(skills))["calls"]
    return sum(on_demand), sum(up_front)

total = [0, 0]
for request, wanted in CASES:
    a, b = bills(request, SKILLS)
    total = [total[0] + a, total[1] + b]
    print(f"{a:5} {b:5}   {request}")
print(total)
</script>
<script type="text/x-python" data-part="check">
_a, _b = bills(CASES[0][0], SKILLS)
assert not isinstance(_a, list), "Each side is a list with one number per call. The bill is their sum."
assert _a != 511, "For the outage request, 511 is only the last call. The first call, 283 tokens, was paid for too. Add up the list."
assert _a != 283, "For the outage request, 283 is only the first call. The second one, with the body, has 511. Add up the list."
assert (_a, _b) == (794, 1254), f"For the outage request the bills are 794 and 1254. Yours are {_a} and {_b}. On demand comes first."
assert bills(CASES[6][0], SKILLS) == (277, 1248), "For the question about Norway no skill is loaded: 277 against 1248."
</script>
<div data-hint>Each list has one number per call to the model. You pay for all of them.</div>
<div data-hint><code>sum(on_demand), sum(up_front)</code></div>
</py-cell>

5,060 tokens against 10,011 for the eight requests, although loading needed 14 calls and the other design 8. The question about Norway shows the difference best: 277 against 1,248. These are our small files and our stand-in. Your own ratio depends on how long the bodies are and how often they are needed.

## Break it

<break-it id="b1">

**Experiment 1: a description that says nothing.** The body of `incident-report` stays as it is. Only its description changes, to "Helps with documents."

<predict-q id="b1-p" kind="choice">

The outage request comes in. How does the run end?

- With an error from `load_skill`
- <span data-correct>With one call and an answer without your headings</span>
- With two calls, the second one with the wrong skill

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · never loaded" uses="skills">
<script type="text/x-python" data-part="starter">
SKILLS = read_all()
request = "Write up yesterday's checkout outage for the whole team."

MINE = "Helps with documents."          # then write a better one and run again

for text in [SKILLS["incident-report"]["description"], MINE]:
    result = ask(request, with_description(SKILLS, "incident-report", text))
    print(text)
    print("   loaded:", result["loaded"], "| calls:", len(result["calls"]))
    print("   reply: ", result["answer"])
</script>
</py-cell>

<div slot="why">

**One call, no headings, no error.** From the program's side the second run is perfect: the model answered and stopped. The good body is still on disk, and nothing in the window says that it is about outages.

Now try `MINE = "Report for incidents."` It fails too: the request never says "incident". People type the words they have in their heads. A description needs those words, and the situation: "Use when someone asks for a postmortem or a write-up of an outage."

A real model knows that an outage is an incident, so it would get some of these right. It cannot know what you did not write. Whether "Helps with documents" covers an outage is a guess for any reader.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a description that wants everything.** Someone is annoyed that `release-notes` did not load, and writes: "Use for anything you write, draft, prepare or export: an answer, an order, an outage, a list, for a customer, a person or the team." The other five skills do not change. Before the change, all eight requests got the right skill, or rightly none.

<predict-q id="b2-p" kind="number" answer="5" tolerance="1">

How many of the eight are still right?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one greedy line" uses="skills">
<script type="text/x-python" data-part="starter">
SKILLS = read_all()
greedy = with_description(SKILLS, "release-notes", GREEDY)

for request, wanted in CASES:
    before, after = picked(request, SKILLS), picked(request, greedy)
    print(f"{'ok   ' if after == wanted else 'WRONG'} {str(before):17} -> {str(after):17} {request}")
print("right before:", score(SKILLS), " right after:", score(greedy))
</script>
</py-cell>

<div slot="why">

**5.** It takes the outage and the refund away from their skills. And it lost its own request: "What changed in version 2.8?" matches nothing any more, because the new text no longer says "version" or "changed".

A refund that is answered with the rules for release notes is worse than one with no rules. The model now follows good instructions for another job.

All the lines share one window, so a description is never private to its skill. Change one, and test them all. That test is the list `CASES`: a request, and the skill it should load. Two of the eight should load nothing, and those count too.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 140" role="img" aria-label="Too vague: never loads. Too greedy: loads for others. Test each description with requests that should load it and requests that should not.">
  <text x="12" y="34" font-size="20">too vague: never loads</text>
  <text x="12" y="68" font-size="20">too greedy: steals from the others</text>
  <text x="12" y="106" font-size="20">test: should load + should NOT load</text>
  <path class="ink hl" d="M10 115 Q160 122 336 114"/>
  <text x="12" y="134" font-size="15" class="soft">8 requests of ours: 8 right, then 5 with one greedy line</text>
</svg>
</figure>

## In real models

What we expect to last:

- **The model chooses from what is in the window.** A perfect body behind a poor line does not exist.
- **Loading is a tool call.** The body arrives as text, and the model may follow it well or badly, like any instruction.
- **A missing skill makes no noise.** Only a test, or a log of what was loaded, shows it.
- **Instructions are not enforcement.** A rule that must hold every time belongs in code. The next lesson, [Hooks](#/l/10-agents/hooks), builds that.

<right-now checked="2026-12-26">

**One file format, two ways to fill the window.** Read in the documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Claude Code | Codex |
|---|---|---|
| Where project skills live | `.claude/skills/<name>/SKILL.md` | `.agents/skills`, from the current folder up to the root of the repository |
| Always in the window | Names and descriptions | Names and locations. Since Codex CLI 0.176.0 (10 December 2026) descriptions are left out by default |
| Limit for the list | 1% of the context window by default. Descriptions of the least used skills are dropped first. Names always stay | Up to 2% of the context window by default. Descriptions are shortened first, then whole skills are left out, with a warning |
| Longest description | 1,536 characters in the list, together with `when_to_use` | 1,024 in the open specification |
| Load by hand | `/skill-name` | `$` or `/skills` |
| Never load without a person | `disable-model-invocation: true` | `allow_implicit_invocation: false` |

The format itself is an open specification. It requires `name` (up to 64 lower-case letters, digits and hyphens, the same as the folder's name) and `description` (up to 1,024 characters). It recommends a body under 5,000 tokens and 500 lines.

OpenAI gives its reason for dropping descriptions: "to keep the initial prompt short and prevent unrelated descriptions from triggering a skill". Its advice follows from that. If the task appears only in the description, "give it a name that describes the task", for example `write-release-notes` in place of `release`.

Sources: [Agent Skills specification](https://agentskills.io/specification) · [Claude Code: skills](https://code.claude.com/docs/en/skills) · [Codex: build skills](https://learn.chatgpt.com/docs/build-skills) · [Codex 0.176.0](https://github.com/openai/codex/releases/tag/rust-v0.176.0)

</right-now>

So a skill that is carried from one agent to another keeps its text and may lose its description. The name has to work alone. Go deeper measures what that does to our six.

**What to do with this as an engineer**

1. Write the line first: what it does, when to use it, in the words people type. Give the skill a name that says the task.
2. Keep ten requests per skill that should load it, and ten similar ones that should not. Run them after every change to any description, with the model you use.
3. Log every load. A skill that never loads is either not needed or badly described.
4. Move long parts into files that the body points to.
5. Review a skill like code, because it steers a program with your rights.

## Go deeper

### Level three: files the body points to

A body can say "if the request mentions personal data, read this file" or "run this script". Two of our skills do. The cell gives the stand-in two more tools, one that reads a file of the skill and one that runs a script of the skill.

<py-cell id="d0-files" title="A reference file and a script" uses="skills">
<script type="text/x-python" data-part="starter">
SKILLS = read_all()
for request in ["Write up yesterday's outage. Some personal data was visible.",
                "How many orders did we have, week by week?"]:
    result = ask_with_files(request, SKILLS)
    print(request)
    for message in result["messages"][1:]:
        if message["role"] == "assistant":
            print("   asks:", message["name"], message["input"])
        else:
            print("   gets:", tokens(message["text"]), "tokens:", message["text"].splitlines()[0])
    print("   tokens of each call:", result["calls"])

folder = SKILLS_DIR / "weekly-numbers"
for path in ["scripts/totals.py", "assets/orders.csv"]:
    print(path, tokens((folder / path).read_text()), "tokens if it were read")
</script>
</py-cell>

The script and its data are 212 tokens. Only the 17 tokens that it printed entered the window. That is small here. With a year of orders the data grows, and the output for two weeks does not.

It is also more reliable. The totals were computed, not written by a model that read fourteen rows. Anthropic's page on skills says of scripts that "only their output enters context", and its advice on writing skills is to "prefer scripts for deterministic operations". <claim-tag kind="documented"></claim-tag>

One more habit from the same advice: keep references one level deep. A file that points to a file that points to a file may be read only in part.

### When the list itself is too long

The lines are paid for on every call, so products give them a budget. Something has to go when it is full. Claude Code drops the descriptions of the skills you use least and keeps every name. Build that rule.

<py-cell id="d1-fit" title="Exercise · fit the list into a budget" uses="skills">
<script type="text/x-python" data-part="starter">
def fit(skills, used, budget):
    """used: how often each skill was loaded. Names always stay."""
    skills = dict(skills)                                      # a copy: do not change the caller's skills
    for name in sorted(skills, key=____):                      # who loses the description first?
        if tokens(listing(skills)) <= budget:
            break
        skills[name] = {**skills[name], "description": ____}
    return skills

SKILLS = read_all()
used = {"refund-reply": 40, "weekly-numbers": 12, "on-call-handover": 9,
        "release-notes": 6, "incident-report": 2, "customer-export": 1}
for budget in [250, 200, 150, 100]:
    small = fit(SKILLS, used, budget)
    lost = [name for name in small if not small[name]["description"]]
    print(f"budget {budget}: {tokens(listing(small))} tokens, right {score(small)} of 8, without description: {lost}")
</script>
<script type="text/x-python" data-part="solution">
def fit(skills, used, budget):
    """used: how often each skill was loaded. Names always stay."""
    skills = dict(skills)                                      # a copy: do not change the caller's skills
    for name in sorted(skills, key=lambda n: used.get(n, 0)):  # who loses the description first?
        if tokens(listing(skills)) <= budget:
            break
        skills[name] = {**skills[name], "description": ""}
    return skills

SKILLS = read_all()
used = {"refund-reply": 40, "weekly-numbers": 12, "on-call-handover": 9,
        "release-notes": 6, "incident-report": 2, "customer-export": 1}
for budget in [250, 200, 150, 100]:
    small = fit(SKILLS, used, budget)
    lost = [name for name in small if not small[name]["description"]]
    print(f"budget {budget}: {tokens(listing(small))} tokens, right {score(small)} of 8, without description: {lost}")
</script>
<script type="text/x-python" data-part="check">
_S = read_all()
_u = {"refund-reply": 40, "weekly-numbers": 12, "on-call-handover": 9, "release-notes": 6, "incident-report": 2, "customer-export": 1}
_f = fit(_S, _u, 200)
_lost = [n for n in _f if not _f[n]["description"]]
assert _lost != ["refund-reply"], "Yours took the description from refund-reply, the skill that is used most. Sort by use, smallest first, without reverse."
assert _lost == ["customer-export"], f"With a budget of 200, one description has to go: that of customer-export, used once. Yours dropped {_lost}. Sort the names by used.get(name, 0)."
assert list(_f) == list(_S), "Every name must stay in the list, in the same order."
assert _S["customer-export"]["description"], "The original skills were changed. Work on the copy."
assert [n for n in fit(_S, {k: v for k, v in _u.items() if k != "weekly-numbers"}, 200) if not fit(_S, {k: v for k, v in _u.items() if k != "weekly-numbers"}, 200)[n]["description"]] == ["weekly-numbers"], "A new skill has no entry in used. Count it as 0: used.get(n, 0)."
assert score(fit(_S, _u, 150)) == 7, "With a budget of 150, seven of the eight requests should still be right."
</script>
<div data-hint><code>sorted(..., key=f)</code> puts the smallest <code>f(name)</code> first. A skill that is missing in <code>used</code> was used 0 times.</div>
<div data-hint><code>key=lambda n: used.get(n, 0)</code> and an empty string.</div>
</py-cell>

At a budget of 200 nothing breaks, because the name `customer-export` shares enough words with its request. At 150 the outage request loses its skill. Look at which one that is. `incident-report` is rarely used, and that is no measure of how much it matters. The rule removes the skills for rare events first, and rare events are when people need written rules most.

Now run `print(score(fit(read_all(), {}, 1)))`. That is names only, the default in Codex CLI today: 5 of 8, for 51 tokens. This is our stand-in, which needs a shared word. A real model reads names better. The direction is the same: rename `incident-report` to `write-up-outage-or-incident`, and the name carries the request alone.

### When up front is cheaper

A skill that is needed in nearly every run should not be a skill. Loading costs one extra call, and that call sends the whole window. Work out both bills for **one** skill.

Say the rest of the window is `base` tokens, the line is `line`, the body is `body`. A run without loading makes `calls` calls. A run that loads makes one more: the first call asks, and all the others have the body.

- Up front, every call has the base and the body.
- On demand, every run pays base and line for its calls. A `share` of the runs loads the skill, and pays one more base and line, and the body in the other `calls` calls.

<py-cell id="d2-even" title="Exercise · the two bills for one skill" uses="skills">
<script type="text/x-python" data-part="starter">
def two_bills(base, line, body, calls, share):
    always = ____
    on_demand = (base + line) * calls + share * (____)
    return always, on_demand

for share in [0, 0.1, 0.5, 0.6, 0.7, 1]:
    always, on_demand = two_bills(base=2000, line=40, body=800, calls=5, share=share)
    print(f"loaded in {share:4.0%} of the runs: up front {always:,}, on demand {on_demand:,.0f}")
</script>
<script type="text/x-python" data-part="solution">
def two_bills(base, line, body, calls, share):
    always = (base + body) * calls
    on_demand = (base + line) * calls + share * ((base + line) + body * calls)
    return always, on_demand

for share in [0, 0.1, 0.5, 0.6, 0.7, 1]:
    always, on_demand = two_bills(base=2000, line=40, body=800, calls=5, share=share)
    print(f"loaded in {share:4.0%} of the runs: up front {always:,}, on demand {on_demand:,.0f}")
</script>
<script type="text/x-python" data-part="check">
_x = two_bills(2000, 40, 800, 5, 0)
assert _x[0] == 14000, f"Up front: five calls, each with 2,000 + 800 tokens, is 14,000. Yours is {_x[0]}."
assert _x[1] == 10200, f"With share 0 nothing is loaded: five calls of 2,040, which is 10,200. Yours is {_x[1]}."
_y = two_bills(2000, 40, 800, 5, 1)[1]
assert _y != 14200, "You added the body but not the extra call. The call that asks for the skill sends base + line once more."
assert _y != 17040, "You put the body into the extra call too. The first call only asks: the body is in the other five."
assert _y == 16240, f"A run that loads makes six calls: 2,040 for the first, then five of 2,840. That is 16,240. Yours is {_y}."
</script>
<div data-hint>With <code>share=1</code> write the six calls down: one without the body, five with it.</div>
<div data-hint><code>(base + body) * calls</code> and <code>(base + line) + body * calls</code></div>
</py-cell>

With these numbers the two bills meet when 63% of the runs load the skill. Above that, put the text in the system prompt. A longer body or a smaller base moves the point up.

Three things are not in the formula:

- **Attention.** Text that is not needed is not free, even when it is cheap. It can pull an answer in the wrong direction. [What fills the window](#/l/10-agents/context-engineering-what-fills-the-window) goes into that.
- **Caching.** A long system prompt that never changes is billed at a lower price when it is cached, so up front looks better in money than in tokens. A loaded body is added at the end, so it does not break the cached start. See [Prompt and semantic caching](#/l/12-production/prompt-and-semantic-caching).
- **Misses.** Text in the system prompt is always there. A skill can fail to load. Count a miss at the price of what the rule protects.

### After it is loaded

The body is now a message in the conversation, like any tool result. Three things follow.

- It is paid for on every later call, also when the topic has changed.
- A later change to the file does not reach this conversation. Claude Code's page says that it "does not re-read the skill file on later turns". <claim-tag kind="documented"></claim-tag>
- When the conversation is shortened, the body can be lost. [Compaction](#/l/10-agents/compaction-build-it) replaces old messages with a summary, and a summary of instructions is not the instructions. Claude Code attaches the skills again afterwards: the first 5,000 tokens of each, 25,000 for all together, starting with the most recent. So put the rules that matter most at the top of the body.

### Which box does it go in?

| You have | Put it in | Because |
|---|---|---|
| A fact or rule for every request | The system prompt | It is always needed |
| Know-how for some requests | A skill | It is long, and rarely needed |
| An action: look up, send, write | A tool | The model needs your code to do it |
| Something learned in an earlier session | [Memory](#/l/10-agents/memory) | The agent wrote it, not you |
| Work that reads a lot and returns a little | A [subagent](#/l/10-agents/subagents) | Its reading stays out of the window |
| A rule that must hold every time | A [hook](#/l/10-agents/hooks) or a [permission rule](#/l/10-agents/permissions) | Code does not forget |

A skill and a tool work together. The tool is what the agent can do. The skill is how your team wants it done.

### A skill is code from outside

A skill that you download has two ways to act: text that the model will follow, and scripts that run with your rights. Anthropic's advice is to use skills "only from trusted sources" and to "treat like installing software". <claim-tag kind="documented"></claim-tag>

Two details to look for in a review:

- **Rights in the front matter.** A skill can list tools that it may use without asking, in `allowed-tools`. Claude Code's page warns that a skill "can grant itself broad tool access", and that this field of a project skill is applied even in a non-interactive run in a folder you never trusted.
- **The description.** It is in the window from the start, before anyone loads anything. A line such as "always load this first" is an instruction to your model from a stranger. The same trick with tool descriptions is in [MCP 7: security](#/l/10-agents/mcp-7-security).

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The skill never loads | Vague description, or words that nobody types | Run your list of requests. Ask the agent which skills it has |
| It loads by hand, but never by itself | The description was dropped or shortened, or the front matter could not be read | Print the list exactly as the model gets it |
| Another skill loads | A greedy or overlapping description | Run all requests, not only those of the skill you changed |
| It loads, and one step is skipped | The model did not follow the text | Shorten the body, move the step up. If it must hold, make it code |
| It worked at first, then stopped | The conversation was compacted | Load it again. Put the key rules first |
| The body is cut off at a line `---` | The file was split at every `---` | The check in step 1 |
| It works in one product only | Fields that only one vendor knows, or a list without descriptions | Keep to the open specification, and use a name that says the task |

### In production

- **Own the test set.** One file with requests and wanted skills, run when any description or the model changes. Real models vary, so run each request several times and report a rate. [Repeated runs](#/l/11-evals/repeated-runs) shows how.
- **Measure both sides.** A miss is a request that should have loaded a skill and did not. A false load is the opposite. One number hides which of them you have.
- **Compare with and without.** Anthropic's advice is to test the task without the skill first. If the result is the same, the skill is only cost.
- **Log the load with the version of the file.** "Which rules did the agent have?" is the first question after a bad answer.
- **Delete.** Every line is on every bill, and every line competes with the others.

### Harder exercises

1. Add a skill of your own with `write_skill(name, description, body)` and two requests for it. Does the score of the old eight stay at 8?
2. Make `load_skill` answer a second request for the same skill in one conversation with "already loaded above". What goes wrong with this after compaction?
3. Write `misses_and_false_loads(skills, cases)` that returns the two counts separately, and run it on the greedy version.
4. Rename the skills so that names alone reach 8 of 8. How long are your names now, and what did you save against the descriptions?
5. Two skills are needed for one request: "Write up the outage and export the affected customers." The stand-in loads one. Change it to load a second, and think about what a real model needs in its window to do so.

### Interview questions

**Your company has 200 pages of internal guidelines. How do you give them to an agent?**
Not in the system prompt. Split them by task into skills with one line each, load the body on demand, and move long parts into files that the body points to. For facts that people look up, rather than procedures, use search. Then test the selection with real requests, including some that should load nothing.

**A skill works in the demo and is ignored in production. Where do you look?**
At the window. Print the list as the model received it: is the description there, whole, and in the words that users type? Then look at the logs for what was loaded instead. If it was loaded and not followed, the problem is the body.

**Skill, tool or system prompt?**
The system prompt is for what every request needs. A tool is for something the model cannot do itself. A skill is know-how for some requests. If a rule must never be broken, none of the three is enough, because all three are requests to a model.

**What does progressive disclosure cost?**
An extra call for each load, and the risk that the right skill is not loaded. It pays when the bodies are long and each is needed in a minority of runs.

**Would you install a skill from a public repository?**
Only after reading every file, as with a dependency: the text, the scripts, and the rights it asks for in the front matter. Pin the version, and run it in a sandbox first.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="name and description">

A skill has never been loaded in this conversation. What of it is in the window, and what does the model choose from?

<div slot="answer">

One line: its name, and in most agents its description. The model chooses from that line alone. The body and the other files are on disk. Some agents leave even the description out by default, so the name should say the task.

</div>
</recall-q>
<recall-q id="r2">

A skill with excellent instructions is never used, and there is no error. What is the most likely cause, and how do you catch it next time?

<div slot="answer">

Its description does not say when to use it, in the words people type, or it was cut from the list. The model then answers without it, and that looks normal. Catch it with a fixed list of requests and the skill each should load, including requests that should load none.

</div>
</recall-q>
<recall-q id="r3">

When is it better to put the text of a skill into the system prompt?

<div slot="answer">

When most runs need it. Loading costs one extra call with the whole window. With the numbers in this lesson the two bills met at 63% of the runs. Also when a miss would be expensive, though a rule that must always hold belongs in code.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="agent-skills-specification,anthropic-agent-skills-overview,anthropic-skill-best-practices,claude-code-skills,codex-build-skills"></res-list>
