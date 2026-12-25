"""Prepare an exam for a learner who must not see the marking guide.

    python3 tools/exam_kit.py 0-start/messages <output-folder>

Writes questions.md (questions only) and cards.json (the case-study cards the
lesson shows), then prints the allowed reading and the rubric for the grader.
Standard library only.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
lesson, out = sys.argv[1], Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
exam = (ROOT / "exams" / f"{lesson}.md").read_text(encoding="utf-8")
# From the first heading on: material the questions refer to may come before "## Questions".
q, r = exam.index("\n## ") + 1, exam.index("## Rubric")
(out / "questions.md").write_text(exam[q:r], encoding="utf-8")
cards = [c for c in json.loads((ROOT / "content/wild.json").read_text(encoding="utf-8")) if lesson in c.get("lessons", [])]
(out / "cards.json").write_text(json.dumps(cards, indent=1, ensure_ascii=False), encoding="utf-8")
print("cards:", [c["id"] for c in cards])
print(exam[:q])
print(exam[r:])
