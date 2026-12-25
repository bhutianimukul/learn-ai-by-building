#!/bin/sh
# Publish one lesson that has passed every stage: tick it, index it, stage its files,
# refuse if private details are staged, commit, push.   sh tools/publish.sh 0-start/messages "Messages"
set -e
id=$1; title=$2; slug=${id#*/}; key=$(echo "$id" | sed 's|/|--|')
cd "$(dirname "$0")/.."
[ "$(git symbolic-ref --short HEAD)" = main ] || { echo "not on main"; exit 1; }
for f in "lessons/$id.md" "code/$id.py" "content/notes/$id.html" "exams/$id.md" "exams/results/$key.md" "research/lessons/$key.md"; do
  [ -f "$f" ] || { echo "missing: $f"; exit 1; }
done
python3 - "$id" <<'PY'
import json, re, sys
module, slug = sys.argv[1].split("/")
text = open("PLAN.md", encoding="utf-8").read()
start = re.search(r"^## .*`" + re.escape(module) + r"`\s*$", text, re.M).end()
hit = re.compile(r"^- \[ \] `" + re.escape(slug) + r"`", re.M).search(text, start)
if hit:
    text = text[:hit.start()] + f"- [x] `{slug}`" + text[hit.end():]
    open("PLAN.md", "w", encoding="utf-8").write(text)
for name in ("glossary", "resources", "wild", "whatsnew"):
    json.load(open(f"content/{name}.json", encoding="utf-8"))
PY
python3 tools/index.py | grep -v '^draft' || true
git add "lessons/$id.md" "code/$id.py" "content/notes/$id.html" "exams/$id.md" "exams/results/$key.md" PLAN.md content/*.json
git add research/lessons/"$key"*.md
widget=$(sed -n 's/^widget: *//p' "lessons/$id.md" | head -1); [ -z "$widget" ] || git add "widgets/$widget.js"
# Catch-up cards this lesson needs, shows, or is the home of; and the libraries its cells load.
for c in $(grep -o '<catch-up id="[^"]*"' "lessons/$id.md" | cut -d'"' -f2) $(sed -n 's/^needs: *//p' "lessons/$id.md" | tr -d '[]",') $(grep -l "^lesson: $id" content/catchups/*.md | xargs -n1 basename | sed 's/\.md$//'); do git add "content/catchups/$c.md"; done
for u in $(grep -o 'uses="[^"]*"' "lessons/$id.md" | cut -d'"' -f2 | tr ',' ' ' | sort -u); do git add "code/_lib/$u.py"; done
# Shared files the script or the widget imports, directly or through another shared file.
python3 - "$id" "$widget" <<'PY' | xargs git add
import pathlib, re, sys
todo = [pathlib.Path("code", sys.argv[1] + ".py")] + ([pathlib.Path("widgets", sys.argv[2] + ".js")] if sys.argv[2] else [])
seen = set()
while todo:
    f = todo.pop()
    if f in seen or not f.is_file(): continue
    seen.add(f)
    text = f.read_text(encoding="utf-8")
    if f.suffix == ".py":
        todo += [pathlib.Path("code/_lib", m + ".py") for m in re.findall(r"^\s*(?:from|import)\s+(\w+)", text, re.M)]
    else:
        todo += [pathlib.Path("widgets", m) for m in re.findall(r"""['"]\./([\w-]+\.js)['"]""", text)]
print(*seen, sep="\n")
PY
# .private-words is a local, uncommitted list of strings that must never be published.
[ -s .private-words ] || { echo "missing .private-words"; exit 1; }
grep -q '^[[:space:]]*$' .private-words && { echo ".private-words has a blank line"; exit 1; }
# Only grep's status 1 means "nothing found". 0 is a hit, and anything else is a scan that did not run.
clean() { case $1 in 1) ;; 0) echo "private details found: $2"; exit 1 ;; *) echo "private scan failed: $2"; exit 1 ;; esac; }
rc=0; git grep --cached -lF -i -f .private-words || rc=$?; clean $rc "staged files"
git commit -q -m "Publish $title

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
# Scan everything about to be public, including messages and earlier commits that were never pushed.
git fetch -q origin main
head=$(git rev-parse HEAD)  # scan and push the same commit, even if another one lands meanwhile
out=$(mktemp); trap 'rm -f "$out"' EXIT
git log -p -m --text --no-textconv --no-ext-diff --format='%an %ae %cn %ce %B' "origin/main..$head" > "$out"
rc=0; grep -qiF -f .private-words "$out" || rc=$?; clean $rc "unpushed commits"
git push -q origin "$head:refs/heads/main"
git log --oneline | head -1
