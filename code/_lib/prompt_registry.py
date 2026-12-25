"""A small prompt registry, supplied to the cells of "Prompts are code: versioning".

Load it after prompt_runs.py: it reads that file's recorded replies and its score().
The lesson builds fingerprint, register, promote and serve. The versions here are the
working ones, so that every cell runs even if an earlier step was skipped.

Nothing in this file calls a model. REPLAY is a RECORDING, looked up by what was sent.
"""

import hashlib
import json
import re

try:
    INPUTS
except NameError:                                 # imported from a script: fetch what a cell already has
    from prompt_runs import INPUTS, INSTRUCTIONS, RUNS, SIZES, compare, recorded_prompt, score

BIG = "SmolLM2-1.7B-Instruct"
SMALL = "SmolLM2-360M-Instruct"
SETTINGS = {"decoding": "greedy", "max_new_tokens": 40}

# A template is the prompt with a hole for each value that changes per request.
TEMPLATES = {name: text + "\n\n{{text}}" for name, text in INSTRUCTIONS.items()}
TEMPLATES["v5"] = INSTRUCTIONS["v5"] + "\n\n<report>\n{{text}}\n</report>"

NOTES = {
    "v0": "first try",
    "v1": "say the task and the audience",
    "v2": "say the format",
    "v3": "add the 8-word limit",
    "v4": "add NOT A BUG for other texts",
    "v5": "put the report between tags",
}

# RECORDING. Replies by (template, model). No entry means nobody ran that pair.
REPLAY = {(TEMPLATES[name], BIG): replies for name, replies in RUNS.items() if name != "system"}
REPLAY.update({(TEMPLATES["v3"], model): replies for model, replies in SIZES.items()})


class Blocked(Exception):
    """The gate refused to move a label."""


def fingerprint(template, model, settings):
    """One id from everything that decides the behaviour. Same content, same id."""
    blob = json.dumps({"template": template, "model": model, "settings": settings},
                      sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()[:10]


def render(template, **values):
    """Fill every {{name}}. A missing or an extra value is an error, not an empty string."""
    wanted = set(re.findall(r"\{\{(\w+)\}\}", template))
    if wanted != set(values):
        raise KeyError(f"this template needs {sorted(wanted)} and got {sorted(values)}")
    return re.sub(r"\{\{(\w+)\}\}", lambda m: values[m.group(1)], template)


def new_registry(name="bug-title"):
    return {"name": name, "versions": {}, "labels": {}, "moves": []}


def register(reg, template, model, settings, note, parent=None):
    vid = fingerprint(template, model, settings)
    if vid in reg["versions"]:
        return reg["versions"][vid]
    if not note.strip():
        raise ValueError("a new version needs a note: what changed, and why")
    version = {"id": vid, "n": len(reg["versions"]), "template": template, "model": model,
               "settings": dict(settings), "note": note, "parent": parent, "eval": None}
    reg["versions"][vid] = version
    return version


def evaluate(version, items=None):
    """Store the eval result on the version. The replies are replayed from the recording."""
    replies = REPLAY.get((version["template"], version["model"]))
    if replies is None:
        return None
    result = score(replies, items or INPUTS)
    version["eval"] = {"passed": result["passed"], "total": result["total"],
                       "failed": [f["id"] for f in result["failures"]]}
    return version["eval"]


def promote(reg, label, vid, reason):
    candidate = reg["versions"][vid]
    if candidate["eval"] is None:
        raise Blocked(f"{vid} has no eval result")
    current = reg["labels"].get(label)
    if current is not None:
        was_failing = reg["versions"][current]["eval"]["failed"]
        broke = [i for i in candidate["eval"]["failed"] if i not in was_failing]
        if broke:
            raise Blocked(f"{vid} breaks {broke}")
    reg["labels"][label] = vid
    reg["moves"].append({"label": label, "from": current, "to": vid, "reason": reason})
    return candidate


def rollback(reg, label, reason):
    last = [m for m in reg["moves"] if m["label"] == label][-1]
    if last["from"] is None:
        raise Blocked("there is no earlier version to go back to")
    reg["labels"][label] = last["from"]
    reg["moves"].append({"label": label, "from": last["to"], "to": last["from"], "reason": reason})
    return reg["versions"][last["from"]]


def serve(reg, item, log, label="production"):
    version = reg["versions"][reg["labels"][label]]
    prompt = render(version["template"], text=item["text"])
    reply = REPLAY[(version["template"], version["model"])][INPUTS.index(item)]
    log.append({"input": item["id"], "reply": reply, "version": version["id"], "prompt_chars": len(prompt)})
    return reply


def by_version(log):
    """(passed, served) per version id, from the stamps in the log."""
    out = {}
    for vid in dict.fromkeys(entry["version"] for entry in log):
        entries = [e for e in log if e["version"] == vid]
        items = [next(i for i in INPUTS if i["id"] == e["input"]) for e in entries]
        out[vid] = (score([e["reply"] for e in entries], items)["passed"], len(entries))
    return out


def verify(reg):
    """Ids of versions whose content no longer matches their id."""
    return [v["id"] for v in reg["versions"].values()
            if fingerprint(v["template"], v["model"], v["settings"]) != v["id"]]


def changelog(reg):
    lines = []
    for v in reg["versions"].values():
        result = "not evaluated" if v["eval"] is None else f"{v['eval']['passed']}/{v['eval']['total']}"
        labels = [name for name, vid in reg["labels"].items() if vid == v["id"]]
        lines.append(f"#{v['n']} {v['id']}  {result:13}  {v['note']}" + (f"   <- {', '.join(labels)}" if labels else ""))
    return "\n".join(lines)


def history(upto="v5", model=None):
    """A registry holding versions #0 to `upto`, each evaluated and offered to production in turn."""
    reg, chain, parent = new_registry(), [], None
    for name in ["v0", "v1", "v2", "v3", "v4", "v5"]:
        v = register(reg, TEMPLATES[name], model or BIG, SETTINGS, NOTES[name], parent)
        evaluate(v)
        try:
            promote(reg, "production", v["id"], NOTES[name])
        except Blocked:
            pass
        chain.append(v)
        parent = v["id"]
        if name == upto:
            break
    return reg, chain
