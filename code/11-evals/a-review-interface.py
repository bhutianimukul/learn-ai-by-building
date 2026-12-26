"""A review interface for your traces: one HTML file, one trace at a time, one key per label.

Run:  python a-review-interface.py                     the numbers of the lesson
      python a-review-interface.py review.html         also writes the viewer, with all 48 replies

Standard library only. No model is called. The replies are a RECORDING of SmolLM2-1.7B-Instruct, a small model
(details in code/_lib/error_notes.py). The notes on them are ours. The odd customer question and the changes
"two weeks later" are made up.

The steps, as in the lesson:
  1. embed         JSON that cannot end the script it stands in
  2. press         what one key does, as a function from state to state
  3. fold, export  from the log of labels to one label per reply
  4. build_page    one file
then a careless page, a note that writes labels, labels after a new export, and work for two readers.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from error_notes import OUR_NOTES, TRACES, quoted
from review_page import LABEL_KEYS, NASTY, ODD, PAGE, SAMPLE, build_page, embed, fingerprint, fold, for_page, press, replies_shown

# ----- Predict: what a spreadsheet column shows --------------------------------------------------------

WIDTH = 50
bad = [t for t in TRACES if t["id"] in OUR_NOTES]


def visible(trace):
    """Are any of the words that our note quotes complete within the first WIDTH characters?"""
    return any(words in trace["reply"][:WIDTH] for words in quoted(OUR_NOTES[trace["id"]]))


hidden = sum(not visible(t) for t in bad)
whole = sum(len(t["reply"]) <= WIDTH for t in TRACES)
print(f"a column of {WIDTH} characters shows {whole} of {len(TRACES)} replies whole, and hides the reason in {hidden} of {len(bad)} bad ones")
assert (len(TRACES), len(bad), hidden, whole) == (48, 22, 12, 13)

# ----- 1: the data inside the page ---------------------------------------------------------------------

assert json.loads(embed(NASTY)) == NASTY and "<" not in embed(NASTY)
print("the odd question, embedded:", embed(ODD["question"]))
assert replies_shown(build_page(SAMPLE + [ODD])) == 13

# ----- 2 and 3: keys, log, labels ----------------------------------------------------------------------


def play(keys, typing=False):
    state = {"ids": [t["id"] for t in SAMPLE], "at": 0, "log": []}
    for key in keys:
        state = press(state, key, typing)
    return state


state = play("fpukf")
print("keys f p u k f:", state["log"])
assert state["log"] == [{"id": "v1-01", "label": "fail"}, {"id": "v1-01", "label": "fail"}] and state["at"] == 1
assert {i: r["label"] for i, r in fold(play("fpkf")["log"]).items()} == {"v1-01": "fail", "v2-01": "fail"}


def export(log):
    return "\n".join(json.dumps({"id": i, **row}) for i, row in fold(log).items())


log = [{"id": "v1-01", "label": "pass"}, {"id": "v1-05", "label": "fail"},
       {"id": "v1-01", "note": "Invents a price per kilometer"}, {"id": "v1-01", "label": "fail"}]
print(export(log))
assert len(log) == 4 and len(fold(log)) == 2 and fold(log)["v1-01"] == {"label": "fail", "note": "Invents a price per kilometer"}

# ----- 4: one file -------------------------------------------------------------------------------------

page = build_page(TRACES)
print(f"one file with {replies_shown(page)} replies: {len(page)} characters")
assert replies_shown(page) == 48 and "__" not in page.replace("__proto__", "")

# ----- Break it ----------------------------------------------------------------------------------------

careless = PAGE.replace("__DATA__", json.dumps(for_page(SAMPLE + [ODD]))).replace("__KEYS__", json.dumps(LABEL_KEYS))
print("plain json.dumps and one odd question: the page shows", replies_shown(careless), "of 13")
assert replies_shown(careless) == 0

note = "made up a price per km"
open_keys, guarded = fold(play(note)["log"]), fold(play(note, typing=True)["log"])
print(f"typing a note writes {len(open_keys)} labels without the guard and {len(guarded)} with it")
assert open_keys == {i: {"label": "pass", "note": ""} for i in ("v1-01", "v2-01", "v3-01")} and guarded == {}

# ----- Go deeper: labels after a new export ------------------------------------------------------------


def attach(labels, traces):
    by_id = {t["id"]: t for t in traces}
    out = {"holds": [], "stale": [], "gone": []}
    for row in labels:
        trace = by_id.get(row["id"])
        out["gone" if trace is None else "holds" if row["of"] == fingerprint(trace) else "stale"].append(row["id"])
    return out


labels = [{"id": t["id"], "of": fingerprint(t)} for t in SAMPLE]
later = [{**SAMPLE[0], "id": "v5-01"}] + [dict(t) for t in SAMPLE if t["id"] != "v4-09"]
next(t for t in later if t["id"] == "v1-05")["reply"] = "Every tool has a 2-year guarantee."
sorted_out = attach(labels, later)
wrong_rows = sum(a["id"] != b["id"] for a, b in zip(labels, later))
print({k: len(v) for k, v in sorted_out.items()}, f"| by row number, {wrong_rows} of {len(labels)} labels are on the wrong reply")
assert len(sorted_out["holds"]) == 10 and sorted_out["stale"] == ["v1-05"] and sorted_out["gone"] == ["v4-09"] and wrong_rows == 12

# ----- Go deeper: two readers --------------------------------------------------------------------------


def split_work(ids, readers, shared):
    both = ids[::len(ids) // shared][:shared]
    rest = [i for i in ids if i not in both]
    return {name: both + rest[n::len(readers)] for n, name in enumerate(readers)}


work = split_work([t["id"] for t in TRACES], ["Ana", "Ben"], shared=12)
common = [i for i in work["Ana"] if i in work["Ben"]]
print("two readers:", {name: len(ids) for name, ids in work.items()}, "shared:", len(common), "from versions", sorted({i[:2] for i in common}))
assert {len(ids) for ids in work.values()} == {30} and len(common) == 12 and len({i[:2] for i in common}) == 4

if len(sys.argv) > 1:
    Path(sys.argv[1]).write_text(page, encoding="utf-8")
    print("wrote", sys.argv[1])
