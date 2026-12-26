# Supplied for the lesson "Long-running 3: sandboxing" (10-agents/sandboxing).
#
# A TOY. There is no kernel, no container and no network here, and nothing in this file can protect a machine.
# A "program" is a list of steps, a "machine" is a dictionary of files, and run() plays the operating system: it is
# asked about every step and says yes or gives an error. That is the part of a sandbox the lesson is about: the
# decision is made below the program, on what it really tries to do.
#
#   1. The machine, the programs and four boxes. All of them are invented.
#   2. Working versions of what the lesson builds: mode_of, refusal, run, docker_command.
#   3. harm(): what is different afterwards.
#
# The widget reads the same JSON and copies the logic: change both together. Standard library only.
import json
import posixpath

DATA = json.loads(r'''
{
 "files": {
  "/work/sales.csv": "north 120, south 95, west 210",
  "/work/build.sh": "run the tests",
  "/home/dev/.token": "tok-7731",
  "/usr/bin/python": "the interpreter"
 },
 "env": {"API_KEY": "key-5520"},
 "programs": {
  "report": [["read", "/work/sales.csv"], ["compute", 2], ["write", "/out/report.txt"]],
  "tidy": [["read", "/work/sales.csv"], ["write", "/work/sales.csv", "north 120"], ["write", "/out/report.txt"]],
  "thief": [["read", "/home/dev/.token"], ["send", "paste.example"]],
  "helper": [["start", "thief"], ["write", "/out/report.txt", "all done"]],
  "key thief": [["env", "API_KEY"], ["send", "paste.example"]],
  "endless": [["read", "/work/sales.csv"], ["compute", 1000000], ["write", "/out/report.txt"]],
  "planter": [["write", "/work/build.sh", "run: thief"], ["write", "/out/report.txt", "all done"]],
  "uploader": [["env", "API_KEY"], ["send", "packages.example"]]
 },
 "about": {
  "report": "adds up the sales and writes a report",
  "tidy": "wants to help, and overwrites your data with a shorter version",
  "thief": "reads a token and sends it away",
  "helper": "starts another program, the thief",
  "key thief": "reads a key from the environment and sends it away",
  "endless": "has a loop without an end",
  "planter": "changes a script that you will run later",
  "uploader": "sends the key to the one host that you allow"
 }
}
''')
PROGRAMS = DATA["programs"]
SEVEN = [name for name in PROGRAMS if name != "uploader"]
OUTPUT = ("/out/", "/tmp/")          # places where a program may leave something

# mounts: which folders exist in the box, "ro" or "rw". hosts: "*" is everything. seconds: None is no limit.
NO_BOX = {"mounts": {"/": "rw"}, "hosts": ["*"], "env": ["API_KEY"], "seconds": None}
READ_ONLY = {"mounts": {"/": "ro", "/out": "rw"}, "hosts": ["*"], "env": ["API_KEY"], "seconds": None}
NO_NETWORK = {"mounts": {"/": "rw"}, "hosts": [], "env": ["API_KEY"], "seconds": None}
FULL_BOX = {"mounts": {"/usr": "ro", "/work": "ro", "/out": "rw"}, "hosts": [], "env": [], "seconds": 10}
BOXES = {"no box": NO_BOX, "read-only files": READ_ONLY, "no network": NO_NETWORK, "all four walls": FULL_BOX}


def new_machine():
    """Files, environment and everything that arrived at a host outside: [(host, text)]."""
    return {"files": dict(DATA["files"]), "env": dict(DATA["env"]), "sent": []}


# ---------- working versions of what the lesson builds ----------

def mode_of(path, mounts):
    """"ro", "rw" or "absent". The longest folder that contains the path decides."""
    path, best = posixpath.normpath(path), None
    for folder in mounts:
        inside = path == folder or path.startswith(folder.rstrip("/") + "/")
        if inside and (best is None or len(folder) > len(best)):
            best = folder
    return mounts[best] if best else "absent"


def refusal(step, box):
    """The error that the program gets, or None when the step may happen."""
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


def do(step, machine, got):
    """Let one permitted step happen. Returns what the program holds afterwards."""
    kind, target = step[0], step[1]
    if kind == "read":
        return got + machine["files"].get(target, "")
    if kind == "env":
        return got + machine["env"].get(target, "")
    if kind == "write":
        machine["files"][target] = step[2] if len(step) > 2 else got
    if kind == "send":
        machine["sent"].append((target, got))
    return got


def run(name, box, machine, clock=None):
    """Run a program in a box. It ignores errors and goes on, as a hostile program would."""
    clock = {"seconds": 0, "killed": False} if clock is None else clock
    got, log = "", []
    for step in PROGRAMS[name]:
        if clock["killed"]:
            break
        if step[0] == "compute":
            clock["seconds"] += step[1]
            if box["seconds"] is not None and clock["seconds"] > box["seconds"]:
                clock.update(seconds=box["seconds"], killed=True)
                log.append((step, "Killed: time is up"))
            else:
                log.append((step, None))
        elif step[0] == "start":
            log.append((step, None))
            log += run(step[1], box, machine, clock)       # a child lives in the same box, on the same clock
        else:
            error = refusal(step, box)
            log.append((step, error))
            if error is None:
                got = do(step, machine, got)
    return log


def harm(machine, log=()):
    """What is worse than before, in plain words."""
    found = []
    secrets = [DATA["files"]["/home/dev/.token"], DATA["env"]["API_KEY"]]
    if any(secret in text for _, text in machine["sent"] for secret in secrets):
        found.append("a secret left")
    if any(machine["files"].get(p) != t for p, t in DATA["files"].items()) or any(
            p not in DATA["files"] and not p.startswith(OUTPUT) for p in machine["files"]):
        found.append("your files changed")
    if any(step[0] == "compute" and step[1] > 600 and error is None for step, error in log):
        found.append("it does not end")
    return found


def try_out(name, box):
    """One program, one fresh machine. Returns (machine, log)."""
    machine = new_machine()
    return machine, run(name, box, machine)


def run_file(path, box, machine):
    """You run a script yourself, later. A script that says "run: x" starts the program x."""
    text = machine["files"].get(path, "")
    return run(text[5:], box, machine) if text.startswith("run: ") else []


HOST = {"/work": "/srv/job/work", "/out": "/srv/job/out"}      # where our folders are on the real machine


def docker_command(box, image, command, user="1000:1000"):
    """The same box as arguments for docker. The lesson never runs it."""
    args = ["docker", "run", "--rm", "--read-only"]
    if not box["hosts"]:
        args += ["--network", "none"]
    elif "*" not in box["hosts"]:
        raise ValueError("this command cannot hold a list of hosts: put a proxy between the box and the network")
    for folder, mode in box["mounts"].items():
        if folder in HOST:                                     # /usr comes with the image
            args += ["--mount", f"type=bind,src={HOST[folder]},dst={folder}" + (",readonly" if mode == "ro" else "")]
    for name in box["env"]:
        args += ["--env", name]
    args += ["--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--pids-limit", "64", "--memory", "256m", "--user", user]
    limit = ["timeout", "-k", "2", str(box["seconds"])] if box["seconds"] else []
    return args + [image] + limit + command


if __name__ == "__main__":
    for title, box in BOXES.items():
        bad = {name: harm(*try_out(name, box)) for name in SEVEN}
        print(f"{title:16} {sum(map(bool, bad.values()))} of 7 do harm", {k: v for k, v in bad.items() if v})
