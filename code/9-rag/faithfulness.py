"""Faithfulness: split a reply into claims, look for each claim in the passages, and report the share that they support.

Run:  python faithfulness.py        the whole lesson, with its numbers checked

Standard library only. From code/_lib: faithful.py (key words, our labels, the passages of each prompt), handbook.py,
handbook_long.py, bm25.py, rag.py (marking) and rag_runs.py (recorded replies). The check is a set of rules. No model runs here.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. split a reply into claims              5. join the passages: a false combination passes
  2. one claim against one passage          6. faithful against right
  3. every claim, its best passage          7. the checker against our labels
  4. the score, and None without claims     8. four averages, and the verdicts of a judge
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "code" / "_lib"))
import faithful as supplied
from faithful import DEV, HELD, REFUSAL, has_digit, key_words, passages_of
from handbook import NO_ANSWER, QUESTIONS
from rag import FACTS, OLD_FACTS, mark
from rag_runs import REPLIES, recorded


# ---------- the checker that the lesson builds ----------

def split_claims(reply, finished=True):
    pieces = []
    for line in reply.splitlines():
        line = re.sub(r"^\s*(\d+\.|[-*])\s+", "", line).strip()
        pieces += re.findall(r'\S.*?(?:[.!?]["”]?(?=\s|$)|$)', line)
    if not finished:
        pieces = pieces[:-1]
    return [p for p in pieces if not p.endswith(":") and REFUSAL not in p.lower()]


def support(claim, passage):
    claimed, given = key_words(claim), key_words(passage)
    missing = claimed - given
    if not claimed or any(has_digit(w) for w in missing):
        return 0.0
    return len(claimed & given) / len(claimed)


def check_answer(reply, passages, finished=True, threshold=0.7):
    rows = []
    for claim in split_claims(reply, finished):
        scores = {source: support(claim, text) for source, text in passages.items()}
        best = max(scores, key=scores.get)
        rows.append({"claim": claim, "source": best, "score": scores[best], "ok": scores[best] >= threshold})
    return rows


def faithfulness(rows):
    return sum(row["ok"] for row in rows) / len(rows) if rows else None


def agreement(oks, labels):
    pairs = list(zip(oks, labels))
    return {"caught": sum(not ok and label == "N" for ok, label in pairs), "unsupported": labels.count("N"),
            "passed": sum(ok and label == "S" for ok, label in pairs), "supported": labels.count("S")}


def report(all_rows):
    per_reply = [faithfulness(rows) for rows in all_rows if rows]
    claims = [row["ok"] for rows in all_rows for row in rows]
    return {"replies": len(all_rows), "no claims": len(all_rows) - len(per_reply),
            "mean per reply": sum(per_reply) / len(per_reply) if per_reply else None,
            "share of claims": sum(claims) / len(claims) if claims else None}


def read_verdicts(text, count):
    found = {}
    for number, word in re.findall(r"^\s*(\d+)\s*[:.]\s*(yes|no)\b", text.lower(), re.M):
        found[int(number)] = word == "yes"
    return [found.get(n) for n in range(1, count + 1)]


# ---------- the measurements ----------

def check(name, threshold=0.7, passages=None):
    return check_answer(recorded(name), passages or passages_of(name), REPLIES[name][1], threshold)


def judge_all(labelled, threshold=0.7):
    rows = [row for name in labelled for row in check(name, threshold)]
    letters = "".join(labelled.values())
    assert all(len(check(name)) == len(marks) for name, marks in labelled.items())        # one letter per claim
    return agreement([row["ok"] for row in rows], letters), [r["claim"] for r, l in zip(rows, letters) if r["ok"] != (l == "S")]


def main():
    prompts = {item["id"]: item["messages"][0]["content"]
               for item in json.loads((ROOT / "recordings" / "rag-answers.json").read_text(encoding="utf-8"))["items"]}
    names = ["rag/" + q["id"] for q in QUESTIONS + NO_ANSWER]
    for name in {*names, *DEV, *HELD}:                                # the passages are those of the recorded prompt
        blocks = [block.split("]\n", 1)[1] for block in prompts[name].split("\n\n[Document ")[1:]]
        assert list(passages_of(name).values()) == blocks, name
        assert check(name) == supplied.check_answer(recorded(name), passages_of(name), REPLIES[name][1])

    print("1. CLAIMS")
    for name in ("rag/q08", "rag/q29", "rag/q05"):
        print("  ", name, split_claims(recorded(name), REPLIES[name][1]))
    assert [len(split_claims(recorded(n), REPLIES[n][1])) for n in ("rag/q08", "rag/q29", "rag/q05")] == [4, 1, 0]

    print("\n2. ONE CLAIM, ONE PASSAGE")
    leave = "Annual leave. Everyone has 28 days of annual leave a year."
    two = [support(f"You have {n} days of annual leave.", leave) for n in (28, 25)]
    print("   28 days:", two[0], "  25 days:", two[1])
    assert two == [0.8, 0.0]

    print("\n3. EVERY CLAIM, ITS BEST PASSAGE")
    for name in ("rag/q01", "rag/q08", "rag/q23"):
        for row in check(name):
            print(f"   {name} {'ok' if row['ok'] else 'NO'} {row['score']:.2f} {row['source']:18} {row['claim'][:60]}")
    assert [row["ok"] for row in check("rag/q01")] == [True, False, True] and not any(row["ok"] for row in check("rag/q08"))

    print("\n4. FAITHFULNESS OVER 34 REPLIES")
    scores = {name: faithfulness(check(name)) for name in names}
    some = [s for s in scores.values() if s is not None]
    print("   with claims:", len(some), " without:", 34 - len(some), " mean:", round(sum(some) / len(some), 2))
    assert len(some) == 20 and round(sum(some) / len(some), 2) == 0.73

    print("\n5. JOIN THE PASSAGES")
    flipped = []
    for name in DEV:
        for a, b in zip(check(name), check(name, passages={"all": " ".join(passages_of(name).values())})):
            if a["ok"] != b["ok"]:
                flipped.append((name, a["score"], round(b["score"], 2)))
                print("  ", a["claim"], a["score"], "->", round(b["score"], 2))
    assert flipped == [("rag/q29", 0.0, 0.83)]

    print("\n6. FAITHFUL AGAINST RIGHT")
    table = Counter()
    for q in QUESTIONS + NO_ANSWER:
        s = scores["rag/" + q["id"]]
        label = mark(recorded("rag/" + q["id"]), FACTS.get(q["id"]), OLD_FACTS.get(q["id"]))
        right = label == ("right" if "answers" in q else "not found")
        table["right" if right else "wrong", "no claims" if s is None else "faithful" if s == 1 else "below 1"] += 1
    for verdict in ("right", "wrong"):
        print("  ", verdict, {g: table[verdict, g] for g in ("faithful", "below 1", "no claims")})
    assert [table[v, g] for v in ("right", "wrong") for g in ("faithful", "below 1", "no claims")] == [10, 2, 3, 4, 4, 11]

    print("\n7. THE CHECKER AGAINST OUR LABELS")
    agree = {}
    for tenth in range(4, 11):
        got, _ = judge_all(DEV, tenth / 10)
        agree[tenth / 10] = got["caught"] + got["passed"]
        print("   DEV", tenth / 10, got)
    assert max(agree, key=agree.get) == supplied.THRESHOLD and agree[0.7] == 34
    (dev, _), (held, wrong) = judge_all(DEV), judge_all(HELD)
    print("   HELD 0.7", held)
    for claim in wrong:
        print("      ", claim)
    assert dev == {"caught": 12, "unsupported": 13, "passed": 22, "supported": 22}
    assert held == {"caught": 10, "unsupported": 13, "passed": 5, "supported": 6}
    assert sum("SEV2" in claim and "10 minutes" in claim for claim in wrong) == 3
    strict, _ = judge_all(HELD, 0.9)
    assert (strict["caught"], strict["passed"]) == (13, 4)

    print("\n8. FOUR AVERAGES, AND A JUDGE'S VERDICTS")
    r = report([check(name) for name in names])
    as_one, as_zero = (sum(fill if s is None else s for s in scores.values()) / 34 for fill in (1, 0))
    print("  ", {k: round(v, 2) for k, v in r.items()}, " refusal as 1:", round(as_one, 2), " as 0:", round(as_zero, 2))
    assert [round(x, 2) for x in (as_one, r["mean per reply"], r["share of claims"], as_zero)] == [0.84, 0.73, 0.66, 0.43]
    assert read_verdicts("A reason.\n1: yes\n3: no", 3) == [True, None, False]
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
