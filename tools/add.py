"""Add or replace entries in a shared content file, safely when several writers run at once.

    python3 tools/add.py glossary entries.json
    python3 tools/add.py wild entries.json
    python3 tools/add.py resources entries.json
    python3 tools/add.py whatsnew entries.json

entries.json holds one object or a list of objects. An entry with an existing
`id` replaces the old one; what's-new entries (no id) are matched on date + title.
Standard library only.
"""
import fcntl
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = {"glossary", "wild", "resources", "whatsnew"}


def key(entry):
    return entry.get("id") or (entry.get("date"), entry.get("title"))


def main(name, source):
    if name not in FILES:
        sys.exit(f"unknown file {name!r}; use one of {sorted(FILES)}")
    new = json.loads(Path(source).read_text(encoding="utf-8"))
    new = new if isinstance(new, list) else [new]
    path = ROOT / "content" / f"{name}.json"
    # The lock makes read-modify-write atomic across concurrent writers.
    with open(path, "r+", encoding="utf-8") as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        old = json.load(f)
        by_key = {key(e): e for e in old}
        for e in new:
            by_key[key(e)] = e
        merged = list(by_key.values())
        if name == "glossary":
            merged.sort(key=lambda e: e["term"].lower())
        if name == "whatsnew":
            merged.sort(key=lambda e: e["date"], reverse=True)
        f.seek(0)
        f.truncate()
        json.dump(merged, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"{name}: {len(old)} -> {len(merged)} entries")


if __name__ == "__main__":
    main(*sys.argv[1:3])
