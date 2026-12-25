#!/usr/bin/env python3
"""Copy lesson and catch-up front matter into content/curriculum.json.

Standard library only. Run from anywhere: python3 tools/index.py
Lessons under lessons/dev/ are fixtures and never reach the map.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CURRICULUM = ROOT / "content" / "curriculum.json"
FIELDS = ["title", "build", "minutes", "moving", "needs", "checked", "review_after"]
DEFAULTS = {"title": "", "build": "", "minutes": 20, "moving": False, "needs": [], "checked": "", "review_after": ""}


def front_matter(path):
    """The same small subset of YAML that js/data.js reads."""
    match = re.match(r"\ufeff?---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|$)", path.read_text(encoding="utf-8"), re.S)
    if not match:
        raise ValueError("no front matter")
    meta = {}
    for line in match.group(1).splitlines():
        kv = re.match(r"([\w-]+):\s*(.*)$", line)
        if not kv:
            continue  # list items under `sources:` are not copied
        key, value = kv.group(1), kv.group(2).strip()
        if value.startswith("["):
            value = json.loads(value)
        elif value in ("true", "false"):
            value = value == "true"
        elif key == "minutes":
            value = int(value)
        else:
            value = re.sub(r'^"(.*)"$', r"\1", value)
        meta[key] = value
    return meta


def ticked_in_plan():
    """Lesson ids marked [x] in PLAN.md: the only lessons the map shows as written."""
    import re
    ticked, module = set(), None
    for line in (ROOT / "PLAN.md").read_text(encoding="utf-8").splitlines():
        heading = re.match(r"## .*`([\w-]+)`\s*$", line)
        if heading:
            module = heading.group(1)
        lesson = re.match(r"- \[x\] `([^`]+)`", line)
        if lesson and module:
            ticked.add(f"{module}/{lesson.group(1)}")
    return ticked


def main():
    data = json.loads(CURRICULUM.read_text(encoding="utf-8"))
    before = json.dumps(data, sort_keys=True)
    modules = {m["id"]: m for m in data["modules"]}
    problems, seen = [], set()
    ticked = ticked_in_plan()

    for path in sorted((ROOT / "lessons").rglob("*.md")):
        rel = path.relative_to(ROOT / "lessons").with_suffix("").as_posix()
        if rel.startswith("dev/"):
            continue
        try:
            meta = front_matter(path)
        except ValueError as error:  # includes bad JSON and bad numbers
            problems.append(f"{rel}: {error}")
            continue
        if meta.get("id") != rel:
            problems.append(f"{rel}: front matter id is {meta.get('id')!r}")
            continue
        module = modules.get(rel.split("/")[0])
        if module is None:
            problems.append(f"{rel}: no such module in curriculum.json")
            continue
        seen.add(rel)
        if rel not in ticked:
            # A draft: its file exists, but it has not passed every stage. It stays
            # "not written yet" on the map; a local server still opens it by address.
            print(f"draft    {rel} (not ticked in PLAN.md)")
            continue
        lessons = module.setdefault("lessons", [])
        entry = next((x for x in lessons if x["id"] == rel), None)
        if entry is None:
            entry = {"id": rel}
            lessons.append(entry)
            print(f"added    {rel}")
        new = {"status": "written", **{f: meta[f] if f in meta else entry.get(f, DEFAULTS[f]) for f in FIELDS}}
        changed = [k for k, v in new.items() if entry.get(k) != v]
        if changed:
            entry.update(new)
            print(f"updated  {rel}: {', '.join(changed)}")

    for module in data["modules"]:
        for entry in module.get("lessons", []):
            if entry.get("status") == "written" and entry["id"] not in seen:
                problems.append(f"{entry['id']}: marked written, but its lesson file is missing or invalid")

    # Lets the site connect lessons without fetching every catch-up file.
    catchups = {}
    for path in sorted((ROOT / "content" / "catchups").glob("*.md")):
        try:
            meta = front_matter(path)
        except ValueError as error:
            problems.append(f"catch-up {path.stem}: {error}")
            continue
        catchups[path.stem] = {"title": meta.get("title", path.stem), "lesson": meta.get("lesson", "")}
    if data.get("catchups") != catchups:
        print(f"updated  catch-up index: {len(catchups)}")
        data["catchups"] = catchups
    for module in data["modules"]:
        for entry in module.get("lessons", []):
            for need in entry.get("needs", []):
                if entry.get("status") == "written" and need not in catchups:
                    problems.append(f"{entry['id']}: needs {need!r}, which has no catch-up file")

    if json.dumps(data, sort_keys=True) != before:
        CURRICULUM.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    else:
        print("no changes")
    for problem in problems:
        print(f"problem  {problem}", file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
