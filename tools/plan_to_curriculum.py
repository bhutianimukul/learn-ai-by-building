#!/usr/bin/env python3
"""Write every lesson in PLAN.md into content/curriculum.json, as "planned".

Standard library only. Run from anywhere, then run tools/index.py:

    python3 tools/plan_to_curriculum.py && python3 tools/index.py

Entries already marked "written" are kept as they are; only their position follows the plan.
Planned entries that are no longer in the plan are removed.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CURRICULUM = ROOT / "content" / "curriculum.json"
MODULE = re.compile(r"^## \d+ · .+ — `([\w-]+)`\s*$")
LESSON = re.compile(r"^- \[[ x]\] `([\w-]+)` \*\*(.+?)\*\*(.*)$")
BUILD = re.compile(r"^ — build: (.+?)(?: · source: .*)?$")


def plain(text):
    """The map shows plain text, so Markdown code marks go."""
    return text.replace("`", "").strip()


def read_plan(text):
    """Returns ({module id: {"blurb", "lessons"}}, problems)."""
    modules, problems, module = {}, [], None
    for number, line in enumerate(text.splitlines(), 1):
        heading = MODULE.match(line)
        if heading:
            module = modules[heading[1]] = {"blurb": "", "lessons": []}
        elif line.startswith("## "):
            module = None  # a section that is not a module
        elif line.startswith("- [") and module is not None:
            lesson = LESSON.match(line)
            build = lesson and BUILD.match(lesson[3])
            if not build:
                problems.append(f"PLAN.md line {number} is not a lesson line: {line[:80]}")
                continue
            title = lesson[2]
            what = plain(build[1])
            module["lessons"].append({
                "slug": lesson[1], "title": plain(title.removeprefix("(m) ")),
                "build": what[:1].upper() + what[1:], "moving": title.startswith("(m) "),
            })
        elif module is not None and not module["lessons"] and line.strip() and line.strip() != "---":
            words = plain(re.sub(r"^Goal:\s*", "", line)).replace("the reader has", "you have")
            module["blurb"] = f"{module['blurb']} {words[:1].upper()}{words[1:]}".strip()
    return modules, problems


def main():
    data = json.loads(CURRICULUM.read_text(encoding="utf-8"))
    plan, problems = read_plan((ROOT / "PLAN.md").read_text(encoding="utf-8"))
    known = {m["id"]: m for m in data["modules"]}
    problems += [f"PLAN.md has module {i}, which curriculum.json does not" for i in plan if i not in known]
    problems += [f"curriculum.json has module {i}, which PLAN.md does not" for i in known if i not in plan]

    for module_id, planned in plan.items():
        module = known.get(module_id)
        if module is None:
            continue
        written = {x["id"]: x for x in module.get("lessons", []) if x.get("status") == "written"}
        module["blurb"] = planned["blurb"] or module.get("blurb", "")
        lessons, seen = [], set()
        for item in planned["lessons"]:
            lesson_id = f"{module_id}/{item['slug']}"
            if lesson_id in seen:
                problems.append(f"PLAN.md lists {lesson_id} twice")
                continue
            seen.add(lesson_id)
            lessons.append(written.pop(lesson_id, None) or {
                "id": lesson_id, "title": item["title"], "build": item["build"], "status": "planned", "moving": item["moving"]})
        for lesson_id, entry in written.items():
            problems.append(f"{lesson_id} is written but not in PLAN.md; kept at the end of its module")
            lessons.append(entry)
        module["lessons"] = lessons

    CURRICULUM.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    total = [x for m in data["modules"] for x in m["lessons"]]
    print(f"{len(total)} lessons in {len(data['modules'])} modules, {sum(x['status'] == 'written' for x in total)} written")
    for problem in problems:
        print(f"problem  {problem}", file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
