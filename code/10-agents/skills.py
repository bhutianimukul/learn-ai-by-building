"""Skills: instructions that are loaded only when they are needed.

Run:  python skills.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/skills.py. The six skills are real files in a
temporary folder, in the open SKILL.md format. We wrote them for an invented shop.

The model is a stand-in made of rules. It picks the skill whose line shares the most words with the
request. No model was called. Token counts are characters / 4.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. read one SKILL.md: front matter and body
  2. the listing: one line per skill, always in the window
  3. load_skill: the body, when the model asks
  4. the two bills
  5. a vague description: the skill never loads
  6. a greedy description: it takes the requests of others
  7. files that the body points to
  8. a budget for the listing
  9. when up front is cheaper
"""
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from skills import (BAD, BASE, CASES, GREEDY, HEAD, LOAD_SKILL, SKILL_FILES, SKILLS_DIR, ask_with_files, everything, run,
                    run_script, tokens)


def read_skill(path):
    """Simple `key: value` front matter only. Use a YAML library for files you did not write."""
    _, front, body = Path(path).read_text(encoding="utf-8").split("---\n", 2)
    fields = dict(line.split(": ", 1) for line in front.strip().splitlines())
    return {"name": fields["name"], "description": fields["description"], "body": body.strip()}


def listing(skills):
    return "\n".join([HEAD] + [f"- {s['name']}: {s['description']}" if s["description"] else f"- {s['name']}" for s in skills.values()])


def make_loader(skills):
    def load_skill(name):
        if name not in skills:                       # looked up, never pasted into a path
            return f"No skill named {name!r}. Skills: {', '.join(skills)}.", True
        return skills[name]["body"], False
    return load_skill


def ask(request, skills):
    return run(request, BASE + "\n\n" + listing(skills), [LOAD_SKILL], {"load_skill": make_loader(skills)})


def describe(skills, name, description):
    return {**skills, name: {**skills[name], "description": description}}


def picked(request, skills):
    return (ask(request, skills)["loaded"] or [None])[0]


def score(skills):
    return sum(picked(request, skills) == wanted for request, wanted in CASES)


def fit(skills, used, budget):
    """Names stay. The least used skills lose their descriptions until the listing fits."""
    skills = dict(skills)
    for name in sorted(skills, key=lambda n: used.get(n, 0)):
        if tokens(listing(skills)) <= budget:
            break
        skills[name] = {**skills[name], "description": ""}
    return skills


def two_bills(base, line, body, calls, share):
    always = (base + body) * calls
    return always, (base + line) * calls + share * ((base + line) + body * calls)


def main():
    skills = {s["name"]: s for s in map(read_skill, SKILL_FILES)}
    bodies = sum(tokens(s["body"]) for s in skills.values())
    print(f"1-2  {len(skills)} skills: {tokens(listing(skills))} tokens of lines, {bodies} tokens of instructions")
    assert (len(skills), tokens(listing(skills)), bodies) == (6, 205, 1040)

    refund = ask(CASES[2][0], skills)
    print(f"3    {refund['loaded']} calls {refund['calls']}: {refund['answer']}")
    assert refund["calls"] == [284, 478] and refund["loaded"] == ["refund-reply"]
    assert make_loader(skills)("../../etc/passwd")[1] is True

    demand = [ask(request, skills)["calls"] for request, _ in CASES]
    front = [run(request, everything(skills))["calls"] for request, _ in CASES]
    totals = sum(map(sum, demand)), sum(map(sum, front))
    print(f"4    eight requests: {totals[0]:,} tokens in {sum(map(len, demand))} calls, or {totals[1]:,} in {sum(map(len, front))}")
    assert totals == (5060, 10011) and sum(map(len, demand)) == 14 and sum(map(len, front)) == 8
    assert (sum(demand[0]), sum(front[0])) == (794, 1254) and (sum(demand[6]), sum(front[6])) == (277, 1248)

    vague = ask(CASES[0][0], describe(skills, "incident-report", BAD))
    print(f"5    described as {BAD!r}: loaded {vague['loaded']}. Reply: {vague['answer']}")
    assert vague["loaded"] == [] and len(vague["calls"]) == 1

    greedy = describe(skills, "release-notes", GREEDY)
    print(f"6    right skill: {score(skills)} of 8 before, {score(greedy)} of 8 with one greedy description")
    assert (score(skills), score(greedy)) == (8, 5)
    assert [picked(r, greedy) for r, _ in CASES[:3]] == ["release-notes", None, "release-notes"]

    numbers = ask_with_files(CASES[3][0], skills)
    folder = SKILLS_DIR / "weekly-numbers"
    outside = sum(tokens((folder / p).read_text(encoding="utf-8")) for p in ("scripts/totals.py", "assets/orders.csv"))
    inside = tokens(run_script(folder / "scripts" / "totals.py"))
    print(f"7    calls {numbers['calls']}: {outside} tokens of script and data stay outside, {inside} come in")
    assert (outside, inside) == (212, 17) and numbers["calls"] == [373, 542, 575]

    used = {"refund-reply": 40, "weekly-numbers": 12, "on-call-handover": 9, "release-notes": 6, "incident-report": 2, "customer-export": 1}
    found = [(tokens(listing(small)), score(small)) for small in (fit(skills, used, b) for b in (250, 200, 150, 100, 1))]
    print("8    budget 250, 200, 150, 100, names only -> (tokens, right of 8):", found)
    assert found == [(205, 8), (174, 8), (148, 7), (100, 6), (51, 5)]

    even = (800 - 40) * 5 / ((2000 + 40) + 800 * 5)
    print(f"9    one skill, five calls: the bills meet when {even:.0%} of the runs load it")
    always, on_demand = two_bills(2000, 40, 800, 5, even)
    assert abs(always - on_demand) < 1e-6 and round(even, 2) == 0.63


if __name__ == "__main__":
    try:
        main()
    finally:
        shutil.rmtree(SKILLS_DIR, ignore_errors=True)
