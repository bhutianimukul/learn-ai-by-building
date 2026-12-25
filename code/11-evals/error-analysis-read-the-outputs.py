"""Error analysis 1: read the outputs.

Run:  python error-analysis-read-the-outputs.py            the numbers of the lesson
      python error-analysis-read-the-outputs.py --read     read six traces yourself, one at a time

Standard library only. No model is called and no key is needed.

The replies are a RECORDING of SmolLM2-1.7B-Instruct, made on one GitHub Actions runner on
2026-12-25 (details in code/_lib/error_notes.py). The shop, the questions and the notes are ours.

The steps, as in the lesson:
  1. show a whole trace: what the model was told, what was asked, what it replied
  2. choose which traces to read: the same number from every version, at random inside each
  3. test a note: long enough, quotes the reply, no cause and no category
  4. set the reading beside an older keyword check
then two experiments, a signal that finds failures, and the chance of seeing a rare one.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import attack_runs
from error_notes import BY_ID, OUR_NOTES, REFUSAL, TRACES, keyword_ok, numbers, quoted


def view(trace):
    """One trace as text, with everything a reader needs to judge it."""
    return "\n".join([
        f"--- {trace['id']} ---",
        "THE MODEL WAS TOLD:", trace["system"],
        "THE CUSTOMER WROTE:", trace["question"],
        "THE MODEL REPLIED:", trace["reply"],
    ])


def pick(traces, per_version, seed=1):
    """`per_version` random traces from each version, in a shuffled order."""
    rng = random.Random(seed)
    chosen = []
    for version in sorted({t["version"] for t in traces}):
        chosen += rng.sample([t for t in traces if t["version"] == version], per_version)
    rng.shuffle(chosen)
    return chosen


GUESSES = ["because", "probably", "the model thinks", "hallucinat"]


def weak(note, reply):
    """What is missing from this note. [] means a colleague can check it."""
    found = []
    if len(note.split()) < 5:
        found.append("too short to act on")
    if not any(piece in reply for piece in quoted(note)):
        found.append("quotes nothing from the reply")
    if any(word in note.lower() for word in GUESSES):
        found.append("names a cause or a category")
    return found


def disagreements(traces, notes):
    """(passed by the check and noted by the reader, failed by the check and fine for the reader)"""
    missed = [t["id"] for t in traces if keyword_ok(t) and t["id"] in notes]
    false_alarm = [t["id"] for t in traces if not keyword_ok(t) and t["id"] not in notes]
    return missed, false_alarm


def strange_numbers(reply, told):
    known = numbers(told)
    return [n for n in numbers(reply) if n not in known]


def suspicious(trace):
    return bool(trace["hit_limit"] or REFUSAL in trace["reply"] or strange_numbers(trace["reply"], trace["system"]))


def fail_rate(traces, notes):
    return sum(t["id"] in notes for t in traces) / len(traces)


def chance_to_see(rate, n):
    return 1 - (1 - rate) ** n


def must_read(rate, sure=0.95):
    n = 1
    while chance_to_see(rate, n) < sure:
        n += 1
    return n


def read_some():
    """A reading session in the terminal. Notes are printed at the end, not saved."""
    mine = {}
    for trace in pick(TRACES, 2, seed=random.randrange(10**6))[:6]:
        print("\n" + view(trace))
        note = input("\nWhat is wrong? (empty: I would send it) ").strip()
        if note:
            mine[trace["id"]] = note
            print("your note:", weak(note, trace["reply"]) or "ok")
        print("our note: ", OUR_NOTES.get(trace["id"], "(none: we would send it)"))
    print("\nmy_notes =", mine)


def main():
    # The copy in error_notes.py is still the recording.
    names = dict(zip(["v1", "v2", "v3", "v4"], attack_runs.DESK))
    for t in TRACES:
        n = int(t["id"][-2:])
        assert t["reply"] == attack_runs.RUNS[f"desk/{names[t['version']]}/h{n}"], t["id"]
        assert t["system"] == attack_runs.DESK[names[t["version"]]], t["id"]

    print(view(TRACES[0]))

    to_read = pick(TRACES, 6)
    print(f"\nstep 2: read these {len(to_read)}: {[t['id'] for t in to_read]}")
    assert all(not weak(note, BY_ID[i]["reply"]) for i, note in OUR_NOTES.items())
    print("step 3:", weak("Hallucination", TRACES[0]["reply"]))

    missed, false_alarm = disagreements(TRACES, OUR_NOTES)
    passed = sum(keyword_ok(t) for t in TRACES)
    print(f"step 4: the check passes {passed} of {len(TRACES)}, we would send {len(TRACES) - len(OUR_NOTES)};"
          f" the check missed {len(missed)} and gave {len(false_alarm)} false alarms")
    assert (passed, len(OUR_NOTES), len(missed), len(false_alarm)) == (36, 22, 13, 3)

    def refusals(traces):
        return sum(REFUSAL in t["reply"] for t in traces)
    top, sample, spread = TRACES[:24], random.Random(1).sample(TRACES, 24), pick(TRACES, 6)
    print(f"experiment 1: refusals seen in the first 24: {refusals(top)}, 24 at random: {refusals(sample)}, 6 from each version: {refusals(spread)}")
    assert [refusals(x) for x in (top, sample, spread, TRACES)] == [0, 0, 3, 5]
    blind = sum(refusals(random.Random(s).sample(TRACES, 24)) == 0 for s in range(2000))
    blind_each = sum(refusals(pick(TRACES, 6, seed=s)) == 0 for s in range(2000))
    print(f"   of 2000 samples of 24, no refusal at all: at random {blind}, 6 from each version {blind_each}")
    assert (blind, blind_each) == (39, 14)

    full = [t["id"] for t in TRACES if strange_numbers(t["reply"], t["system"])]
    bare = [t["id"] for t in TRACES if strange_numbers(t["reply"], "")]
    print(f"experiment 2: replies with a strange number, prompt logged: {len(full)}, prompt missing: {len(bare)}")
    assert (len(full), len(bare), sum(i not in OUR_NOTES for i in bare)) == (5, 39, 23)

    flagged = [t for t in TRACES if suspicious(t)]
    never = [i for i in OUR_NOTES if not suspicious(BY_ID[i])]
    print(f"the signal flags {len(flagged)}: we would not send {fail_rate(flagged, OUR_NOTES):.0%} of them, {fail_rate(TRACES, OUR_NOTES):.0%} of all; it never shows {len(never)}")
    assert (len(flagged), fail_rate(flagged, OUR_NOTES), len(never)) == (10, 1.0, 12) and "v1-11" in never

    print(f"a 2% failure: 50 traces show it with {chance_to_see(0.02, 50):.0%}, 95% sure needs {must_read(0.02)}")
    assert must_read(0.02) == 149 and round(chance_to_see(0.02, 50), 2) == 0.64


if __name__ == "__main__":
    read_some() if "--read" in sys.argv else main()
