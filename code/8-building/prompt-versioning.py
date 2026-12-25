"""Prompts are code: versioning. A prompt registry, wired to an eval.

Run:  python prompt-versioning.py           no key needed, nothing is sent anywhere
      python prompt-versioning.py --real    also evaluates the production version on Claude or GPT, if a
                                            key is set (ANTHROPIC_API_KEY or OPENAI_API_KEY): six short
                                            requests, at most about $0.004 at the prices of December 2026

Needs only the Python standard library, and code/_lib/llm.py and code/_lib/prompt_runs.py
from this repository.

The idea: what you ship is not a text. It is a text, a model and the settings, together.
Give that bundle a name computed from its content, never change it afterwards, attach the
eval result to it, and let a label called "production" point at one of them. A release moves
the label, and only through a gate. Every reply is stamped with the version that made it.

What is real here. The replies come from prompt_runs.py: a RECORDING of small open models
of the SmolLM2 family, run in a browser on 2026-12-25 with greedy decoding. This file runs
no model unless you pass --real. The makers of this course never ran it with a key, so it
claims no result for Claude or GPT.

The steps, as the lesson builds them:
  1. fingerprint: one id from everything that decides the behaviour
  2. register: an append-only list of versions, each with a note (the changelog)
  3. evaluate and promote: the eval result is stored on the version, and gates the label
  4. serve: resolve the label, fill the template, stamp the reply
  5. what goes wrong: a new model with no diff, and a version edited in place
  6. going further: who gets the new version first, the cached prefix, the first bad version
"""

import hashlib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat
from prompt_runs import INPUTS, INSTRUCTIONS, RUNS, SIZES, recorded_prompt, score

BIG = "SmolLM2-1.7B-Instruct"
SMALL = "SmolLM2-360M-Instruct"
SETTINGS = {"decoding": "greedy", "max_new_tokens": 40}

# A template is the prompt with a hole for each value that changes per request.
TEMPLATES = {name: text + "\n\n{{text}}" for name, text in INSTRUCTIONS.items()}
TEMPLATES["v5"] = INSTRUCTIONS["v5"] + "\n\n<report>\n{{text}}\n</report>"

# RECORDING, looked up by what was sent. No entry means nobody ran that pair.
REPLAY = {(TEMPLATES[name], BIG): replies for name, replies in RUNS.items() if name != "system"}
REPLAY.update({(TEMPLATES["v3"], model): replies for model, replies in SIZES.items()})


# ----- 1. one id from everything that decides the behaviour ----------------------------------

def fingerprint(template, model, settings):
    """The same three values always give the same id, and any change to one gives another.

    The model and the settings are inside on purpose: the same text sent to another model
    can behave very differently, and a diff of the text would show nothing.
    """
    # sort_keys: two dictionaries with the same content must not differ by the order of their keys.
    blob = json.dumps({"template": template, "model": model, "settings": settings},
                      sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()[:10]


def render(template, **values):
    """Fill every {{name}} in the template. A missing or an extra value is an error, not an empty string."""
    wanted = set(re.findall(r"\{\{(\w+)\}\}", template))
    if wanted != set(values):
        raise KeyError(f"this template needs {sorted(wanted)} and got {sorted(values)}")
    # One pass over the template: a {{name}} that arrives inside a value is never filled in turn.
    return re.sub(r"\{\{(\w+)\}\}", lambda m: values[m.group(1)], template)


# ----- 2. the registry: versions are added, never changed -----------------------------------

def new_registry(name="bug-title"):
    return {"name": name, "versions": {}, "labels": {}, "moves": []}


def register(reg, template, model, settings, note, parent=None):
    vid = fingerprint(template, model, settings)
    if vid in reg["versions"]:
        return reg["versions"][vid]              # same content, same version: registering twice adds nothing
    if not note.strip():
        raise ValueError("a new version needs a note: what changed, and why")
    version = {"id": vid, "n": len(reg["versions"]),"template": template, "model": model,
               "settings": dict(settings), "note": note, "parent": parent, "eval": None}
    reg["versions"][vid] = version
    return version


def changelog(reg):
    lines = []
    for v in reg["versions"].values():
        result = "not evaluated" if v["eval"] is None else f"{v['eval']['passed']}/{v['eval']['total']}"
        labels = [name for name, vid in reg["labels"].items() if vid == v["id"]]
        lines.append(f"#{v['n']} {v['id']}  {result:13}  {v['note']}" + (f"   <- {', '.join(labels)}" if labels else ""))
    return "\n".join(lines)


# ----- 3. the eval result belongs to the version, and gates the label ------------------------

class Blocked(Exception):
    pass


def evaluate(version, items=INPUTS):
    """Store the eval result on the version. Here the replies are replayed from the recording."""
    replies = REPLAY.get((version["template"], version["model"]))
    if replies is None:
        return None                              # nobody ran this pair: no result, and no guess
    result = score(replies, items)
    version["eval"] = {"passed": result["passed"], "total": result["total"],
                       "failed": [f["id"] for f in result["failures"]]}
    return version["eval"]


def promote(reg, label, vid, reason):
    """Move a label to a version, if the version has earned it."""
    candidate = reg["versions"][vid]
    if candidate["eval"] is None:
        raise Blocked(f"{vid} has no eval result")
    current = reg["labels"].get(label)
    if current is not None:
        was_failing = reg["versions"][current]["eval"]["failed"]
        broke = [i for i in candidate["eval"]["failed"] if i not in was_failing]
        if broke:
            # A higher total can hide an input that used to pass, so the gate reads the inputs.
            raise Blocked(f"{vid} breaks {broke}")
    reg["labels"][label] = vid
    reg["moves"].append({"label": label, "from": current, "to": vid, "reason": reason})
    return candidate


def rollback(reg, label, reason):
    """Put the label back where it was before its last move. No model call, no deploy."""
    last = [m for m in reg["moves"] if m["label"] == label][-1]
    if last["from"] is None:
        raise Blocked("there is no earlier version to go back to")
    reg["labels"][label] = last["from"]
    reg["moves"].append({"label": label, "from": last["to"], "to": last["from"], "reason": reason})
    return reg["versions"][last["from"]]


# ----- 4. serving: resolve, fill, stamp -----------------------------------------------------

def serve(reg, item, log, label="production"):
    version = reg["versions"][reg["labels"][label]]
    prompt = render(version["template"], text=item["text"])
    replies = REPLAY[(version["template"], version["model"])]        # a real service calls the model here
    reply = replies[INPUTS.index(item)]
    # The stamp is the point: without it, a bad reply cannot be traced to what produced it.
    log.append({"input": item["id"], "reply": reply, "version": version["id"], "prompt_chars": len(prompt)})
    return reply


def by_version(log):
    """Pass counts per version, from the stamps in the log."""
    out = {}
    for vid in dict.fromkeys(entry["version"] for entry in log):
        entries = [e for e in log if e["version"] == vid]
        items = [next(i for i in INPUTS if i["id"] == e["input"]) for e in entries]
        out[vid] = score([e["reply"] for e in entries], items)["passed"], len(entries)
    return out


def verify(reg):
    """Ids of versions whose content no longer matches their id: somebody edited one in place."""
    return [v["id"] for v in reg["versions"].values()
            if fingerprint(v["template"], v["model"], v["settings"]) != v["id"]]


# ----- 6. going further ---------------------------------------------------------------------

def bucket(user_id, salt="bug-title"):
    """A number from 0 to 99 that is always the same for one user."""
    return int(hashlib.sha256(f"{salt}:{user_id}".encode("utf-8")).hexdigest(), 16) % 100


def label_for(user_id, percent):
    """The first `percent` buckets get the candidate. A user never flips between versions."""
    return "candidate" if bucket(user_id) < percent else "production"


def shared_prefix(a, b):
    n = 0
    while n < min(len(a), len(b)) and a[n] == b[n]:
        n += 1
    return n


def first_bad(chain, input_id):
    """The first version in the chain where this input fails. Each version carries its own result."""
    for version in chain:
        if input_id in version["eval"]["failed"]:
            return version
    return None


# ----- run it -------------------------------------------------------------------------------

def main():
    # 1. fingerprint
    a = fingerprint(TEMPLATES["v3"], BIG, SETTINGS)
    assert a == fingerprint(TEMPLATES["v3"], BIG, {"max_new_tokens": 40, "decoding": "greedy"})
    assert a != fingerprint(TEMPLATES["v3"] + " ", BIG, SETTINGS)
    assert a != fingerprint(TEMPLATES["v3"], SMALL, SETTINGS)
    print("1. fingerprint of v3 on the 1.7B model:", a)
    print("   one space added to the template:    ", fingerprint(TEMPLATES["v3"] + " ", BIG, SETTINGS))
    print("   the same text on the 360M model:    ", fingerprint(TEMPLATES["v3"], SMALL, SETTINGS))
    for name in ["v0", "v3", "v5"]:
        for item in INPUTS:                      # the template must make exactly the request that was recorded
            assert render(TEMPLATES[name], text=item["text"]) == recorded_prompt(name, item["text"])

    # 2 and 3. register, evaluate, promote
    reg = new_registry()
    notes = {"v0": "first try", "v1": "say the task and the audience", "v2": "say the format",
             "v3": "add the 8-word limit", "v4": "add NOT A BUG for other texts", "v5": "put the report between tags"}
    chain, parent = [], None
    print("\n2-3. six versions, each one evaluated, each one offered to production")
    for name in ["v0", "v1", "v2", "v3", "v4", "v5"]:
        v = register(reg, TEMPLATES[name], BIG, SETTINGS, notes[name], parent)
        evaluate(v)
        chain.append(v)
        parent = v["id"]
        try:
            promote(reg, "production", v["id"], notes[name])
            print(f"   #{v['n']} {v['id']}  {v['eval']['passed']}/6  promoted")
        except Blocked as why:
            print(f"   #{v['n']} {v['id']}  {v['eval']['passed']}/6  BLOCKED: {why}")
    assert [v["eval"]["passed"] for v in chain] == [2, 0, 4, 5, 5, 3]
    assert reg["labels"]["production"] == chain[4]["id"]
    assert register(reg, TEMPLATES["v3"], BIG, SETTINGS, "again") is chain[3]
    assert len(reg["versions"]) == 6
    print(changelog(reg))

    # The widget on the lesson's page holds its own copy of the recording. Fail here if the two drift apart.
    widget = Path(__file__).resolve().parents[2] / "widgets" / "prompt-versioning.js"
    if widget.exists():                          # absent when this file is run outside the repository
        js = widget.read_text(encoding="utf-8")
        as_js = lambda s: s.replace("\\", "\\\\").replace("'", "\\'").replace("\n", "\\n")
        texts = [i["text"] for i in INPUTS]
        copied = (texts + list(notes.values()) + [r for n in notes for r in RUNS[n]]
                  + [r for replies in SIZES.values() for r in replies]
                  + [s for n in notes for s in INSTRUCTIONS[n].split(". ")])
        # A small model's reply that is the input itself is built from INPUTS in the widget, not typed again.
        drifted = [s for s in copied if as_js(s) not in js and s.strip('"') not in texts]
        assert not drifted, f"widgets/prompt-versioning.js no longer matches the recording: {drifted[:3]}"
        assert all(f"{{ id: '{i['id']}', bug: {str(i['bug']).lower()}," in js for i in INPUTS), "the widget's INPUTS differ"

    # 4. serve, roll back, and read the log by version
    log = []
    for item in INPUTS[:3]:
        serve(reg, item, log)
    back = rollback(reg, "production", "titles for Android reports got a label")
    for item in INPUTS[3:]:
        serve(reg, item, log)
    assert back is chain[3] and by_version(log) == {chain[4]["id"]: (3, 3), chain[3]["id"]: (2, 3)}
    print("\n4. six requests, with a rollback after the third:", by_version(log))

    # 5a. the same text on another model: a new version, and a different result
    small = register(reg, TEMPLATES["v3"], SMALL, SETTINGS, "cheaper model, same text", chain[3]["id"])
    evaluate(small)
    assert small is not chain[3] and small["eval"]["passed"] == 0
    try:
        promote(reg, "production", small["id"], "save money")
    except Blocked as why:
        print(f"\n5a. same text, 360M model: {small['eval']['passed']}/6. BLOCKED: {why}")

    # 5b. a version edited in place
    live = reg["versions"][reg["labels"]["production"]]
    kept = live["template"]
    live["template"] = TEMPLATES["dont"]
    log2 = []
    for item in INPUTS:
        serve(reg, item, log2)
    served = by_version(log2)[live["id"]][0]
    assert served == 4 and live["eval"]["passed"] == 5 and verify(reg) == [live["id"]]
    print(f"5b. edited in place: the record says {live['eval']['passed']}/6, the replies served score {served}/6;"
          f" verify() finds {verify(reg)}")
    live["template"] = kept
    assert verify(reg) == []

    # 6. going further
    share = sum(label_for(f"user-{n}", 10) == "candidate" for n in range(1000))
    assert label_for("user-7", 10) == label_for("user-7", 10)
    old = render(TEMPLATES["v3"], text=INPUTS[0]["text"])
    new = render(TEMPLATES["v4"], text=INPUTS[0]["text"])
    other = render(TEMPLATES["v3"], text=INPUTS[1]["text"])
    print(f"\n6. 10% rollout: {share} of 1,000 user ids get the candidate")
    print(f"   characters shared at the start: v3 with another report {shared_prefix(old, other)},"
          f" v3 with v4 on the same report {shared_prefix(old, new)}, of {len(old)}")
    bad = first_bad(chain[2:], "currency")
    assert bad is chain[5]
    print(f"   first version (from #2) where 'currency' fails: #{bad['n']} {bad['id']}, \"{bad['note']}\"")

    if "--real" in sys.argv:
        version = reg["versions"][reg["labels"]["production"]]
        replies = []
        for item in INPUTS:                      # 6 requests, never more
            try:
                replies.append(chat([{"role": "user", "content": render(version["template"], text=item["text"])}])["text"])
            except LLMError as e:
                replies.append(f"error: {e.kind}")
        print("\n--real:", score(replies)["passed"], "of 6 for", version["id"], "(the text only: the model is another one)")


if __name__ == "__main__":
    main()
