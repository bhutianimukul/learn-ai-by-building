"""The framework landscape: a one-hour test for an agent framework.

Run:  python the-framework-landscape.py      (standard library only, no key, nothing is sent)

No framework is imported. code/_lib/framework_trial.py holds two simplified STAND-INS that copy what we read in the
docs and source of Strands Agents 1.71.0 and smolagents 1.26.2, a scripted model, and real release dates from PyPI and
npm, read on 26 December 2026. The real framework code is in the lesson, and it was not run.
"""
import ast
import copy
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from framework_trial import (FAULT, MINE, QUESTION, README, REGISTRY, SEAM, SPREAD, SYSTEM, TODAY, run_smol,
                             run_strands, scripted)


# ----- 1. a model that writes everything down -----

class Recorder:
    def __init__(self, model):
        self.model, self.requests = model, []

    def __call__(self, messages, tools):
        self.requests.append({"messages": copy.deepcopy(messages), "tools": list(tools)})
        return self.model(messages, tools)


# ----- 2. whose words are these? -----

def added(requests, mine):
    found = []
    for request in requests:
        for message in request["messages"]:
            if message["role"] == "assistant":
                continue
            text = message["text"]
            if text not in mine and text not in found:
                found.append(text)
    return found


# ----- 3. warnings from release dates -----

def days_since(day):
    return (TODAY - date.fromisoformat(day)).days


def flags(row):
    found = []
    if days_since(row["on"]) > 90:
        found.append("quiet")
    if any(days_since(day) <= 365 for major, day in row["majors"].items() if major != "0"):
        found.append("new major")
    if row["latest"].startswith("0."):
        found.append("0.x")
    return found


# ----- 4. the exit cost -----

def files_that_import(app, package):
    hits = []
    for name, source in app.items():
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.Import):
                modules = [alias.name for alias in node.names]
            elif isinstance(node, ast.ImportFrom):
                modules = [node.module or ""]
            else:
                continue
            if any(module.split(".")[0] == package for module in modules):
                hits.append(name)
                break
    return hits


# ----- 5. the limit probe -----

FINISHED = {"success", "end_turn"}


def probe_limit(run_with_limit_2):
    recorder = Recorder(scripted)
    outcome = run_with_limit_2(recorder)
    reason = getattr(outcome, "stop_reason", None) or getattr(outcome, "state", None)
    return {"extra_requests": len(recorder.requests) - 2,
            "caller_is_told": reason is not None and reason not in FINISHED}


if __name__ == "__main__":
    print("1 and 2. words added by the framework")
    counts = {}
    for run in (run_strands, run_smol):
        for down in (False, True):
            FAULT["parcel"] = down
            recorder = Recorder(scripted)
            run(QUESTION, recorder)
            texts = added(recorder.requests, MINE)
            counts[run.__name__, down] = len(texts)
            print(f"   {run.__name__}, parcel service {'down' if down else 'up'}: {len(texts)} added")
            for text in texts:
                print("      +", text.replace("\n", " / "))
    FAULT["parcel"] = False
    assert counts == {("run_strands", False): 0, ("run_strands", True): 1, ("run_smol", False): 1, ("run_smol", True): 2}

    print("\n3. the registry on", TODAY)
    for row in REGISTRY:
        print(f"   {row['name']:26}{row['latest']:>9}  {row['on']}  {row['releases_90']:3}  {', '.join(flags(row)) or '-'}")
    assert len(REGISTRY) == 17 and sum("new major" in flags(r) for r in REGISTRY) == 6
    assert [r["name"] for r in REGISTRY if r["name"] in README and "quiet" in flags(r)] == ["AutoGen"]
    ages = {r["name"]: days_since(r["on"]) for r in REGISTRY}
    assert (ages["AutoGen"], ages["Semantic Kernel"], ages["LlamaIndex"]) == (452, 18, 43)

    print("\n4. a limit of 2, for a task that needs 3 model calls")
    recorder = Recorder(scripted)
    answer = run_smol(QUESTION, recorder, max_steps=2)
    print("   smolagents:", len(recorder.requests), "requests, and a plain string:", repr(answer))
    assert len(recorder.requests) == 3 and answer == "Order 1042 has shipped."
    assert recorder.requests[-1]["messages"][0]["text"] != SYSTEM
    probes = {
        "strands": probe_limit(lambda m: run_strands(QUESTION, m, turns=2)),
        "smolagents": probe_limit(lambda m: run_smol(QUESTION, m, max_steps=2)),
        "smolagents, full": probe_limit(lambda m: run_smol(QUESTION, m, max_steps=2, return_full_result=True)),
    }
    for name, probe in probes.items():
        print("  ", name.ljust(17), probe)
    assert [tuple(p.values()) for p in probes.values()] == [(0, True), (1, False), (1, True)]

    print("\n5. files that name the framework:", files_that_import(SPREAD, "strands"), "against", files_that_import(SEAM, "strands"))
    assert len(files_that_import(SPREAD, "strands")) == 3 and files_that_import(SEAM, "strands") == ["desk.py"]
    print("\nAll checks passed.")
