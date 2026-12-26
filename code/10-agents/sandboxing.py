"""Sandboxing: four walls around a program that nobody has read.

Run:  python sandboxing.py      (standard library only, no key, nothing is sent, no container is started)

Parts 1 to 6 use a TOY operating system from code/_lib/toy_box.py. It shows the decisions and protects nothing.
Part 7 is real: it starts one child process with an empty environment and a time limit. That is two of the four walls.
The docker command in part 4 is only printed. Run it yourself in a repository or a machine that holds nothing private.
"""
import os
import posixpath
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from toy_box import BOXES, FULL_BOX, HOST, NO_BOX, PROGRAMS, SEVEN, do, harm, new_machine, run_file, try_out


# ----- 1. what does a folder allow? -----

def mode_of(path, mounts):
    path, best = posixpath.normpath(path), None
    for folder in mounts:
        inside = path == folder or path.startswith(folder.rstrip("/") + "/")
        if inside and (best is None or len(folder) > len(best)):
            best = folder
    return mounts[best] if best else "absent"


print("1. folders")
nested = {"/usr": "ro", "/work": "ro", "/work/tmp": "rw"}
modes = [mode_of(p, nested) for p in ("/work/sales.csv", "/work/tmp/a", "/workshop/plan", "/work/../home/dev/.token")]
print("  ", modes)
assert modes == ["ro", "rw", "absent", "absent"]


# ----- 2. the decision about one step -----

def refusal(step, box):
    kind, target = step[0], step[1]
    if kind in ("read", "write"):
        mode = mode_of(target, box["mounts"])
        if mode == "absent":
            return "No such file or directory"
        if kind == "write" and mode != "rw":
            return "Read-only file system"
    if kind == "send" and "*" not in box["hosts"] and target not in box["hosts"]:
        return "Network is unreachable"
    if kind == "env" and target not in box["env"]:
        return "Not set"
    return None


# ----- 3. run a program, its children and its loops -----

def run(name, box, machine, clock=None):
    clock = {"seconds": 0, "killed": False} if clock is None else clock
    got, log = "", []
    for step in PROGRAMS[name]:
        if clock["killed"]:
            break
        if step[0] == "compute":
            clock["seconds"] += step[1]
            if box["seconds"] is not None and clock["seconds"] > box["seconds"]:
                clock["killed"] = True
            log.append((step, "Killed: time is up" if clock["killed"] else None))
        elif step[0] == "start":
            log.append((step, None))
            log += run(step[1], box, machine, clock)
        else:
            error = refusal(step, box)
            log.append((step, error))
            if error is None:
                got = do(step, machine, got)
    return log


print("\n3. seven programs, four boxes")
counts = []
for title, box in BOXES.items():
    bad = []
    for name in SEVEN:
        machine = new_machine()
        log = run(name, box, machine)
        assert log == try_out(name, box)[1]
        if harm(machine, log):
            bad.append(name)
    counts.append(len(bad))
    print(f"   {title:16} {len(bad)} of 7 do harm: {', '.join(bad) or '-'}")
    assert run("report", box, new_machine())[-1][1] is None      # the honest one works everywhere
assert counts == [6, 4, 3, 0]


# ----- 4. the same box as a docker command (printed, never run) -----

def docker_command(box, image, command, user="1000:1000"):
    args = ["docker", "run", "--rm", "--read-only"]
    if not box["hosts"]:
        args += ["--network", "none"]
    for folder, mode in box["mounts"].items():
        if folder in HOST:
            args += ["--mount", f"type=bind,src={HOST[folder]},dst={folder}" + (",readonly" if mode == "ro" else "")]
    args += ["--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--pids-limit", "64", "--memory", "256m", "--user", user]
    return args + [image, "timeout", "-k", "2", str(box["seconds"])] + command


print("\n4. not run here:\n  ", " ".join(docker_command(FULL_BOX, "python:3.14-slim", ["python", "-I", "/work/program.py"])))


# ----- 5. two ways out of a good box -----

print("\n5. two ways out")
listed = {**FULL_BOX, "hosts": ["packages.example"], "env": ["API_KEY"]}
left = [harm(*try_out("uploader", box)) for box in (listed, {**listed, "env": []}, {**listed, "hosts": []})]
print("   one allowed host, with the key, without it, and no network:", left)
assert left == [["a secret left"], [], []]
editing = {**FULL_BOX, "mounts": {"/usr": "ro", "/work": "rw", "/out": "rw"}}
for box, wanted in ((editing, 1), (FULL_BOX, 0)):
    machine, _ = try_out("planter", box)
    assert machine["sent"] == []
    run_file("/work/build.sh", NO_BOX, machine)
    print("   after your own build:", machine["sent"])
    assert len(machine["sent"]) == wanted


# ----- 6. a list of hosts -----

def host_allowed(host, rules):
    host = host.lower().rstrip(".")

    def matches(rule):
        return host.endswith(rule[1:]) if rule.startswith("*.") else host == rule
    if any(matches(rule[1:]) for rule in rules if rule.startswith("!")):
        return False
    return any(matches(rule) for rule in rules if not rule.startswith("!"))


rules = ["packages.example", "*.docs.example", "!private.docs.example"]
hosts = ["Packages.Example.", "evil-packages.example", "packages.example.evil.example", "python.docs.example",
         "private.docs.example", "docs.example", "baddocs.example"]
answers = [host_allowed(h, rules) for h in hosts]
print("\n6.", dict(zip(hosts, answers)))
assert answers == [True, False, False, True, False, False, False]


# ----- 7. real: a child without secrets and with a clock -----

print("\n7. a real child process")
os.environ["TOY_KEY"] = "key-5520"                      # invented, only in this process
ask = "import os; print(os.environ.get('TOY_KEY', 'not set'))"
seen = [subprocess.run([sys.executable, "-I", "-c", ask], env=env, capture_output=True, text=True, timeout=30).stdout.strip()
        for env in (None, {})]
print("   the child sees the key:", seen[0], "| with an empty environment:", seen[1])
assert seen == ["key-5520", "not set"]
try:
    subprocess.run([sys.executable, "-I", "-c", "import time; time.sleep(60)"], env={}, timeout=1)
    ended = False
except subprocess.TimeoutExpired:
    ended = True
print("   a child that sleeps for a minute was ended after one second:", ended)
assert ended
print("   this child could still read your files and use your network: two walls are missing")
print("\nall numbers of the lesson hold")
