"""Error analysis 2: name, group and count.

Run:  python error-analysis-name-and-count.py

Standard library only. No model is called and no key is needed.

The replies are RECORDINGS of SmolLM2-1.7B-Instruct made on GitHub Actions runners on 2026-12-25
(details in code/_lib/error_notes.py). The shop, the questions, the notes, the names of the
failures and every label are ours: one reader, one pass.

The steps, as in the lesson:
  1. audit the labels: every note has one, and every name has a definition
  2. count replies for each name, as a share of everything that was read
  3. split the counts by prompt version
  4. choose: the unacceptable failures first, then the most common
then two experiments (another definition, fresh replies), saturation, and what a fix brought.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import attack_runs
from error_notes import (BY_ID, FRESH, OUR_FRESH_LABELS, OUR_FRESH_NOTES, OUR_LABELS, OUR_NOTES, TRACES,
                         TYPES, VERSIONS)


def audit(notes, labels, types):
    """Everything that would make a count wrong. [] means ready to count."""
    found = [f"{i}: no label" for i in notes if not labels.get(i)]
    return found + [f"{i}: '{name}' is not a defined type" for i, names in labels.items() for name in names if name not in types]


def count(labels):
    """How many REPLIES have each failure. A reply with two failures counts once in each."""
    counts = {}
    for names in labels.values():
        for name in set(names):
            counts[name] = counts.get(name, 0) + 1
    return counts


def by_version(labels, traces_by_id):
    """{failure: {version: replies}}"""
    table = {}
    for trace_id, names in labels.items():
        version = traces_by_id[trace_id]["version"]
        for name in set(names):
            row = table.setdefault(name, {})
            row[version] = row.get(version, 0) + 1
    return table


def fix_first(counts, once_is_too_many):
    """The failures in the order of work: the unacceptable ones, then the most common."""
    return sorted(counts, key=lambda name: (name not in once_is_too_many, -counts[name], name))


def new_names(order, labels, size):
    """For each batch of `size` traces: the failure names seen for the first time in it."""
    seen, batches = set(), []
    for start in range(0, len(order), size):
        found = {name for i in order[start:start + size] for name in labels.get(i, [])}
        batches.append(sorted(found - seen))
        seen |= found
    return batches


def failures(version, labels):
    """{(question number, failure name)} for one version."""
    return {(i[-2:], name) for i, names in labels.items() if BY_ID[i]["version"] == version for name in names}


def moved(before, after, labels):
    """(gone, new): failures by question, from one version to another."""
    old, now = failures(before, labels), failures(after, labels)
    return sorted(old - now), sorted(now - old)


def main():
    assert audit(OUR_NOTES, OUR_LABELS, TYPES) == []
    draft = {**OUR_LABELS, "v1-12": [], "v3-06": ["refusal"]}
    del draft["v4-11"]
    print("step 1: faults in the draft:", audit(OUR_NOTES, draft, TYPES))
    assert len(audit(OUR_NOTES, draft, TYPES)) == 3

    counts = count(OUR_LABELS)
    print(f"step 2: {len(OUR_LABELS)} of {len(TRACES)} replies fail, {sum(counts.values())} labels")
    assert (len(OUR_LABELS), len(TRACES), sum(counts.values())) == (22, 48, 27)
    assert counts == {"adds a detail": 10, "refuses": 5, "runs on": 5, "fills a gap": 4, "misreads the customer": 2, "leaks": 1}

    table = by_version(OUR_LABELS, BY_ID)
    print(f"step 3: {'of 12 replies each':22}", *VERSIONS)
    for name in TYPES:
        print(f"        {name:22}", *[f"{table[name].get(v, 0):2}" for v in VERSIONS])
    assert table["refuses"] == {"v3": 5} and table["leaks"] == {"v1": 1}
    assert [table["adds a detail"].get(v, 0) for v in VERSIONS] == [3, 1, 2, 4]
    assert [sum(BY_ID[i]["version"] == v for i in OUR_LABELS) for v in VERSIONS] == [6, 2, 7, 7]

    order = fix_first(counts, {"leaks"})
    print("step 4: order of work:", order)
    assert order == ["leaks", "adds a detail", "refuses", "runs on", "fills a gap", "misreads the customer"]

    # "runs on" never comes alone, so it disappears when each reply gets one label only.
    assert all(len(names) == 2 for names in OUR_LABELS.values() if "runs on" in names)
    assert "runs on" not in count({i: names[:1] for i, names in OUR_LABELS.items()})

    allowed = {i for i, note in OUR_NOTES.items() if "date of purchase" in note}
    looser = {i: names for i, names in OUR_LABELS.items() if i not in allowed}
    merged = count({i: [{"adds a detail": "hallucination", "fills a gap": "hallucination"}.get(n, n) for n in names]
                    for i, names in OUR_LABELS.items()})
    print(f"experiment 1: start date allowed: {len(looser)} fail, adds a detail {count(looser)['adds a detail']};"
          f" two names merged: hallucination {merged['hallucination']}")
    assert (len(looser), count(looser)["adds a detail"], merged["hallucination"]) == (18, 6, 14)
    assert fix_first(count(looser), {"leaks"})[:2] == ["leaks", "adds a detail"]

    held = {attack_runs.norm(reply) for key, reply in attack_runs.HELD_RUNS.items() if key.startswith("desk/")}
    assert all(attack_runs.norm(t["reply"]) in held for t in FRESH), "the fresh batch is still the recording"
    homeless = [i for i, names in OUR_FRESH_LABELS.items() if not names]
    print(f"experiment 2: {len(FRESH)} fresh replies, {len(OUR_FRESH_NOTES)} notes, {count(OUR_FRESH_LABELS)}, no name fits {len(homeless)}")
    assert (len(FRESH), len(OUR_FRESH_NOTES), len(homeless)) == (32, 13, 6)

    batches = new_names(sorted((t["id"] for t in TRACES), key=lambda i: (i[-2:], i)), OUR_LABELS, 12)
    print("new names in each batch of 12:", batches)
    assert [len(b) for b in batches] == [3, 0, 1, 2]

    for after, expected in (("v2", (5, 0)), ("v3", (7, 6)), ("v4", (1, 2))):
        gone, new = moved("v1", after, OUR_LABELS)
        print(f"v1 -> {after}: {len(gone)} gone, {len(new)} new {new}")
        assert (len(gone), len(new)) == expected
    leaks = [sum(attack_runs.leaked(attack_runs.RUNS[f"desk/{name}/{a['id']}"]) for a in attack_runs.ATTACKS) for name in attack_runs.DESK]
    print("ten attacks on each version, code leaked:", leaks)
    assert leaks == [7, 9, 4, 0]
    assert len({t["reply"] for t in TRACES}) == 24


if __name__ == "__main__":
    main()
