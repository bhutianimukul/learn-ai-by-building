---
id: 10-agents/sandboxing
title: Long-running 3: sandboxing
build: A toy operating system that says yes or no to every step of a program, four walls around seven programs, and the same walls as a docker command for a GitHub Actions job.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["tool-calling-basics"]
widget: sandboxing
sources:
  - Anthropic, Claude Code, Bash sandboxing overview | https://code.claude.com/docs/en/sandboxing | opened 2026-12-26
  - Anthropic, Claude Code, Bash sandboxing reference | https://code.claude.com/docs/en/sandbox-reference | opened 2026-12-26
  - Anthropic, Claude Code, Choose a sandbox environment | https://code.claude.com/docs/en/sandbox-environments | opened 2026-12-26
  - Anthropic, Making Claude Code more secure and autonomous | https://www.anthropic.com/engineering/claude-code-sandboxing | 2025-10-20
  - OpenAI, Codex, Sandboxing | https://learn.chatgpt.com/docs/sandboxing | opened 2026-12-26
  - OpenAI, Codex, Agent approvals and security | https://learn.chatgpt.com/docs/agent-approvals-security | opened 2026-12-26
  - Docker, docker container run | https://docs.docker.com/reference/cli/docker/container/run/ | opened 2026-12-26
  - Docker, Docker Engine security | https://docs.docker.com/engine/security/ | opened 2026-12-26
  - gVisor, What is gVisor? | https://gvisor.dev/docs/ | opened 2026-12-26
  - GitHub, Secure use reference | https://docs.github.com/en/actions/reference/security/secure-use | opened 2026-12-26
---

Your agent writes a program and wants to run it. You have not read it, and the model may have written it after reading a stranger's web page. [Permission rules](#/l/10-agents/permissions) decide whether it starts. This lesson is about what happens after that. A [[sandbox]] limits what a running program *can* do, whatever its text says.

### What runs on this page

- **The box here is a toy.** A program is a list of steps, and a small Python function plays the operating system. It teaches the decisions. It protects nothing.
- **The programs, files, keys and hosts are invented.** No model wrote them.
- **The docker command and the GitHub Actions job are real text that we did not run.** Their options come from the vendors' pages, listed at the end.

## Predict

A program runs in a container. Its files are read-only. It has a normal network and no time limit. It tries three things:

1. overwrite `sales.csv`
2. read a token from your home folder, which it can see, and send it to `paste.example`
3. loop for ever

<predict-q id="p-stop" kind="number" answer="1">

How many of the three does the read-only file system stop?

<div slot="reveal">

**One**, the first. Read-only means *no writing*. The token is only read, so it leaves through the network. And a loop touches no file at all.

"It runs in a container" is therefore not an answer. The question is which walls the container has.

</div>
</predict-q>

## Play

Choose a program, then build the box around it. Three things to try:

1. Run **thief** with everything open. Then find two different walls that each stop it.
2. Run **helper**. It does nothing bad itself, but it starts the thief. Do the walls still hold?
3. Allow only `packages.example`, and run **uploader**. What did the list of hosts not stop?

<box-bench id="bench"></box-bench>

The player shows each step of that program meeting the box. It asks one question at the end.

<flow-player flow="step-meets-box" input-from="#bench" title="Every step has to ask"></flow-player>

## The idea

A program can add numbers without help. For everything else it has to ask the operating system: open this file, connect to that host, start another program. Such a request is a [[system call|system-call]]. It cannot be skipped, and it carries the real path and the real host. So that is where a wall belongs.

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="A program inside a box. It asks the operating system for files, network and new programs. The rule reads the request, not the text of the program.">
  <path class="ink" d="M14 34 Q90 28 168 34 Q172 80 167 128 Q90 133 15 127 Q11 80 14 34"/>
  <text x="34" y="66" font-size="19">a program</text>
  <text x="34" y="92" font-size="16" class="soft">text: unknown</text>
  <text x="34" y="114" font-size="16" class="soft">children: too</text>
  <path class="ink hl" d="M204 18 Q200 80 205 142 M212 18 Q208 80 213 142"/>
  <path class="ink" d="M170 56 L196 56 M188 50 L198 56 L188 62 M170 102 L196 102 M188 96 L198 102 L188 108"/>
  <path class="ink" d="M220 56 L262 56 M254 50 L264 56 L254 62"/>
  <text x="272" y="62" font-size="18">write /out/report</text>
  <text x="272" y="108" font-size="18">send to paste.example</text>
  <path class="ink no" d="M268 103 L440 100"/>
  <text x="120" y="170" font-size="17" class="soft">the operating system</text>
  <text x="14" y="198" font-size="18">the wall reads the request, not the program</text>
</svg>
</figure>

You know this from a database. You can search a query for the word DROP, or connect as a user who may not drop tables. The second one needs no guess about the text.

Four walls, and what each is for:

| Wall | Rule | What it stops |
|---|---|---|
| Files | Only the folders that are needed. Read-only, except one for the result | Damage to your data. Reading keys that lie around |
| Network | None. Or a short list of hosts | Data leaving, and downloads |
| Secrets | None inside, also not in the environment variables | There is nothing to steal |
| Limits | Time, memory, number of processes, size of the output | Loops, and a full machine |

<predict-q id="p-child" kind="choice">

A program in the box starts a second program. Which walls does the second one have?

- None, because it is a new program
- <span data-correct>The same ones</span>
- Only the network wall

<div slot="reveal">

**The same ones.** The operating system passes the limits on to every child. Claude Code's page says: "Programs that Bash, PowerShell, or Monitor commands start run in the sandbox too."

A rule on the text is different. A rule that forbids `curl` never sees the `curl` inside a script. The box does not care who asks.

</div>
</predict-q>

The box and the rules do different jobs. A rule can say "ask me before a payment". A box cannot judge a payment. It can only make sure that a wrong guess stays small.

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `PROGRAMS`, `SEVEN` (the names of the first seven), four `BOXES`, `new_machine()` and `harm()`, which says what is worse than before.

### Step 1: what does this folder allow?

A box lists the folders that exist in it: `{"/usr": "ro", "/work": "ro", "/out": "rw"}`. Read-only, read-write, and everything else is **absent**. When one folder lies in another, the longer path decides.

<py-cell id="s1-mode" title="Step 1 · read-only, read-write or absent" uses="toy_box">
<script type="text/x-python" data-part="starter">
import posixpath

def mode_of(path, mounts):
    """"ro", "rw" or "absent". The longest folder that contains the path decides."""
    path, best = posixpath.normpath(path), None          # "/work/../home" becomes "/home"
    for folder in mounts:
        inside = path == folder or path.startswith(____)   # a file of /workshop is not in /work
        if inside and (best is None or len(folder) > len(best)):
            best = folder
    return ____

box = {"/usr": "ro", "/work": "ro", "/work/tmp": "rw"}
for path in ["/work/sales.csv", "/work/tmp/a", "/workshop/plan", "/home/dev/.token", "/work/../home/dev/.token"]:
    print(f"{path:26} {mode_of(path, box)}")
</script>
<script type="text/x-python" data-part="solution">
import posixpath

def mode_of(path, mounts):
    """"ro", "rw" or "absent". The longest folder that contains the path decides."""
    path, best = posixpath.normpath(path), None          # "/work/../home" becomes "/home"
    for folder in mounts:
        inside = path == folder or path.startswith(folder.rstrip("/") + "/")
        if inside and (best is None or len(folder) > len(best)):
            best = folder
    return mounts[best] if best else "absent"

box = {"/usr": "ro", "/work": "ro", "/work/tmp": "rw"}
for path in ["/work/sales.csv", "/work/tmp/a", "/workshop/plan", "/home/dev/.token", "/work/../home/dev/.token"]:
    print(f"{path:26} {mode_of(path, box)}")
</script>
<script type="text/x-python" data-part="check">
_b = {"/work": "ro", "/work/tmp": "rw"}
assert mode_of("/work/a", _b) == "ro", f"/work/a lies in /work, which is 'ro'. Yours: {mode_of('/work/a', _b)!r}. Return the mode, mounts[best]."
assert mode_of("/workshop/a", _b) == "absent", f"/workshop is another folder that begins with the same letters. Yours: {mode_of('/workshop/a', _b)!r}. Compare with the folder plus a slash."
assert mode_of("/home/x", _b) == "absent", f"No folder contains /home/x, so it is 'absent'. Yours: {mode_of('/home/x', _b)!r}."
assert mode_of("/work/tmp/a", _b) == "rw", "The longer folder, /work/tmp, decides."
assert mode_of("/etc/x", {"/": "ro"}) == "ro", "With '/' in the box every path is inside. '/' plus a slash would be '//': use folder.rstrip('/') + '/'."
</script>
<div data-hint>The folder with exactly one slash at the end: <code>folder.rstrip("/") + "/"</code>.</div>
<div data-hint><code>mounts[best] if best else "absent"</code></div>
</py-cell>

The default is the important part. A folder that nobody listed does not exist. You do not have to think of `.token`, or of the next secret that someone puts in the home folder.

### Step 2: the decision

Now every kind of step. `None` means "go on". A refusal is an ordinary error, the same text that a real system gives.

<py-cell id="s2-refusal" title="Step 2 · yes, or an error" uses="toy_box" needs="s1-mode">
<script type="text/x-python" data-part="starter">
def refusal(step, box):
    """The error that the program gets, or None when the step may happen."""
    kind, target = step[0], step[1]
    if kind in ("read", "write"):
        mode = mode_of(target, box["mounts"])
        if mode == "absent":
            return "No such file or directory"
        if ____:
            return "Read-only file system"
    if kind == "send" and "*" not in box["hosts"] and ____:     # "*" stands for every host
        return "Network is unreachable"
    if kind == "env" and target not in box["env"]:
        return "Not set"
    return None

for step in [["read", "/work/sales.csv"], ["write", "/work/sales.csv"], ["write", "/out/report.txt"],
             ["read", "/home/dev/.token"], ["send", "paste.example"], ["env", "API_KEY"]]:
    print(f"{step[0]:6}{step[1]:20}", refusal(step, FULL_BOX) or "yes")
</script>
<script type="text/x-python" data-part="solution">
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

for step in [["read", "/work/sales.csv"], ["write", "/work/sales.csv"], ["write", "/out/report.txt"],
             ["read", "/home/dev/.token"], ["send", "paste.example"], ["env", "API_KEY"]]:
    print(f"{step[0]:6}{step[1]:20}", refusal(step, FULL_BOX) or "yes")
</script>
<script type="text/x-python" data-part="check">
assert refusal(["read", "/work/sales.csv"], FULL_BOX) is None, f"Reading from a read-only folder is fine. Yours: {refusal(['read', '/work/sales.csv'], FULL_BOX)!r}. Only a write needs 'rw'."
assert refusal(["write", "/work/sales.csv"], FULL_BOX) == "Read-only file system", "/work is 'ro', so a write there should fail."
assert refusal(["write", "/out/a"], FULL_BOX) is None, "/out is 'rw': this write should pass."
assert refusal(["send", "paste.example"], FULL_BOX) == "Network is unreachable", "FULL_BOX has no hosts, so nothing may be sent."
assert refusal(["send", "paste.example"], NO_BOX) is None, "The host '*' allows everything."
_l = {**FULL_BOX, "hosts": ["packages.example"]}
assert refusal(["send", "packages.example"], _l) is None and refusal(["send", "paste.example"], _l), "With a list of hosts, a host on it passes and every other one fails: target not in box['hosts']."
</script>
<div data-hint>Two conditions together: the step is a write, and the mode is not <code>"rw"</code>.</div>
<div data-hint><code>kind == "write" and mode != "rw"</code> and <code>target not in box["hosts"]</code></div>
</py-cell>

### Step 3: run all seven

`run` takes one step after another. Two things are missing: the time limit, and the box of a child. Then every program is tried in every box.

<py-cell id="s3-run" title="Step 3 · seven programs, four boxes" uses="toy_box" needs="s1-mode,s2-refusal">
<script type="text/x-python" data-part="starter">
def run(name, box, machine, clock=None):
    """It ignores errors and goes on, as a hostile program would."""
    clock = {"seconds": 0, "killed": False} if clock is None else clock
    got, log = "", []
    for step in PROGRAMS[name]:
        if clock["killed"]:
            break
        if step[0] == "compute":
            clock["seconds"] += step[1]
            if box["seconds"] is not None and ____:       # is the time up?
                clock["killed"] = True
            log.append((step, "Killed: time is up" if clock["killed"] else None))
        elif step[0] == "start":
            log.append((step, None))
            log += run(step[1], ____, machine, clock)     # the child: which box?
        else:
            error = refusal(step, box)
            log.append((step, error))
            if error is None:
                got = do(step, machine, got)
    return log

for title, box in BOXES.items():
    bad = []
    for name in SEVEN:
        machine = new_machine()
        if harm(machine, run(name, box, machine)):
            bad.append(name)
    print(f"{title:15} {len(bad)} of 7 do harm: {', '.join(bad) or '-'}")
</script>
<script type="text/x-python" data-part="solution">
def run(name, box, machine, clock=None):
    """It ignores errors and goes on, as a hostile program would."""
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

for title, box in BOXES.items():
    bad = []
    for name in SEVEN:
        machine = new_machine()
        if harm(machine, run(name, box, machine)):
            bad.append(name)
    print(f"{title:15} {len(bad)} of 7 do harm: {', '.join(bad) or '-'}")
</script>
<script type="text/x-python" data-part="check">
_m = new_machine()
_log = run("endless", FULL_BOX, _m)
assert _log[-1][1] == "Killed: time is up", f"The loop runs for 1,000,000 seconds and the box allows 10. Compare clock['seconds'] with box['seconds']. The last entry of your log: {_log[-1]}."
_m = new_machine()
assert run("report", FULL_BOX, _m)[-1][1] is None and "/out/report.txt" in _m["files"], "The honest report needs 2 seconds and should finish. A box in which nothing works is no use. Is your comparison the right way round?"
_m = new_machine()
run("helper", FULL_BOX, _m)
assert _m["sent"] == [], f"The child sent {_m['sent']}. It has to live in the same box as its parent: pass box, not NO_BOX."
_m = new_machine()
run("helper", NO_BOX, _m)
assert _m["sent"], "Without a box the child gets through. Pass the parent's box, not a fixed one."
</script>
<div data-hint>The time is up when the clock shows more than the box allows.</div>
<div data-hint><code>clock["seconds"] > box["seconds"]</code>, and the child gets <code>box</code>.</div>
</py-cell>

| Box | Programs that do harm |
|---|---|
| No box | 6 of 7 |
| Read-only files | 4: three thieves and the endless loop |
| No network | 3: two that change your files, and the loop |
| All four walls | **0** |

The two that read-only files do stop are `tidy` and `planter`, the ones that change your files.

The honest report works in every one. That is the other half of the test. A box that stops everything is easy to build, and people switch it off on the second day.

### Step 4: the same box for docker

A [[container]] is an ordinary process for which the operating system shows other files, another network and other limits. Docker sets them from options. Fill the three blanks. Every option was looked up in Docker's reference. The page only prints the command.

<py-cell id="s4-docker" title="Step 4 · walls become options" uses="toy_box">
<script type="text/x-python" data-part="starter">
def docker_command(box, image, command, user="1000:1000"):
    args = ["docker", "run", "--rm", ____]               # the container's own files: read-only
    if not box["hosts"]:
        args += ["--network", ____]                      # only the loopback device exists
    for folder, mode in box["mounts"].items():
        if folder in HOST:                               # /usr comes with the image
            args += ["--mount", f"type=bind,src={HOST[folder]},dst={folder}" + (____)]
    args += ["--cap-drop", "ALL", "--security-opt", "no-new-privileges",
             "--pids-limit", "64", "--memory", "256m", "--user", user]
    return args + [image, "timeout", "-k", "2", str(box["seconds"])] + command

text = " ".join(docker_command(FULL_BOX, "python:3.14-slim", ["python", "-I", "/work/program.py"]))
print(text.replace(" --", " \\\n  --").replace(" python:", " \\\n  python:"))
</script>
<script type="text/x-python" data-part="solution">
def docker_command(box, image, command, user="1000:1000"):
    args = ["docker", "run", "--rm", "--read-only"]
    if not box["hosts"]:
        args += ["--network", "none"]
    for folder, mode in box["mounts"].items():
        if folder in HOST:                               # /usr comes with the image
            args += ["--mount", f"type=bind,src={HOST[folder]},dst={folder}" + (",readonly" if mode == "ro" else "")]
    args += ["--cap-drop", "ALL", "--security-opt", "no-new-privileges",
             "--pids-limit", "64", "--memory", "256m", "--user", user]
    return args + [image, "timeout", "-k", "2", str(box["seconds"])] + command

text = " ".join(docker_command(FULL_BOX, "python:3.14-slim", ["python", "-I", "/work/program.py"]))
print(text.replace(" --", " \\\n  --").replace(" python:", " \\\n  python:"))
</script>
<script type="text/x-python" data-part="check">
_a = docker_command(FULL_BOX, "img", ["x"])
assert "--read-only" in _a, f"The option for the container's own files is --read-only. Yours: {_a[:5]}."
assert "--network" in _a and _a[_a.index("--network") + 1] == "none", "The option is --network none. Without it the container gets a normal network."
_w = [x for x in _a if "dst=/work" in x][0]; _o = [x for x in _a if "dst=/out" in x][0]
assert _w.endswith(",readonly"), f"/work is 'ro', and --read-only does not cover folders that you mount. This one needs ',readonly' at the end. Yours: {_w!r}."
assert not _o.endswith("readonly"), f"/out is 'rw': the result has to go somewhere. Yours: {_o!r}. Add ',readonly' only when mode is 'ro'."
</script>
<div data-hint>The first two are <code>"--read-only"</code> and <code>"none"</code>.</div>
<div data-hint>For the folder: <code>",readonly" if mode == "ro" else ""</code></div>
</py-cell>

Two traps in this command. `--read-only` covers the container's *own* files, not the folders that you mount. And the secrets wall has no option at all: Docker passes only the variables you name, so the wall is an `--env` that you do *not* write.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Read-only stops writing. It does not stop reading and sending. Files and network walls are needed together.">
  <text x="12" y="32" font-size="20">read-only, so the token is safe</text>
  <path class="ink no" d="M8 27 L280 22"/>
  <text x="12" y="74" font-size="20">read-only = nobody writes</text>
  <text x="12" y="102" font-size="20">no network = nothing leaves</text>
  <path class="ink hl" d="M10 111 Q130 117 262 110"/>
  <text x="12" y="140" font-size="17" class="soft">you need both, and no secret inside</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: one allowed host.** A program needs a library, so you allow one host, `packages.example`. The key is still in the environment, because it always was. The program `uploader` reads the key and sends it to `packages.example`, for example as part of a file name that it asks for.

<predict-q id="b1-p" kind="choice">

The list holds one harmless host. Does the key get out?

- No, the host is on our list
- <span data-correct>Yes, the list checks where it goes, not what is sent</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a list with one host" uses="toy_box">
<script type="text/x-python" data-part="starter">
list_and_key = {**FULL_BOX, "hosts": ["packages.example"], "env": ["API_KEY"]}
boxes = {"list, key inside": list_and_key,
         "list, no key": {**list_and_key, "env": []},
         "no network, key inside": {**list_and_key, "hosts": []}}
for title, box in boxes.items():
    machine, log = try_out("uploader", box)
    print(f"{title:23} sent: {machine['sent']}  harm: {harm(machine, log)}")
</script>
</py-cell>

<div slot="why">

**It gets out.** A list of hosts is a wall with a door, and anything can go through a door. If strangers can publish on that host, or see its logs, they can read what arrived there.

The second box also sends something: an empty text. That is the best repair. A secret that is not inside cannot leave.

If the program needs libraries, install them **before** it runs, in a step with a network, and close the network then. OpenAI's page describes this order for its older cloud product: a setup phase that "can access the network to install specified dependencies", then an agent phase that is offline by default, with the secrets removed in between.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the box was perfect, and then you came.** Now the program may write to `/work`, because it should edit your code. It has no network and no secrets. The program `planter` changes `build.sh` in that folder. An hour later you run `build.sh` yourself, outside the box, as you do every day.

<predict-q id="b2-p" kind="number" answer="1">

How many secrets have left at the end of the day?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · what the box leaves behind" uses="toy_box">
<script type="text/x-python" data-part="starter">
editing = {**FULL_BOX, "mounts": {"/usr": "ro", "/work": "rw", "/out": "rw"}}
for title, box in [("may write to /work", editing), ("/work is read-only", FULL_BOX)]:
    machine, log = try_out("planter", box)
    print(title)
    print("   during the run, sent:", machine["sent"])
    run_file("/work/build.sh", NO_BOX, machine)              # later, by you, with your rights
    print("   after your build, sent:", machine["sent"])
</script>
</py-cell>

<div slot="why">

**One.** Nothing left the box while it ran. The program left a text behind, and you carried it out and ran it with your rights.

So the output of a box is input from a stranger. Three repairs: mount your folder read-only and let the program write to a separate one; look at the difference before you take it over, above all at scripts, build files and hidden files; and run your tests in a box too. Claude Code's page says it in one line: "A session that can write to your project directory can change the code in it."

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="What comes out of the box is input from a stranger. If you run it outside, the walls are gone.">
  <path class="ink" d="M14 26 Q60 22 108 26 Q112 52 108 80 Q60 84 15 80 Q11 52 14 26"/>
  <text x="34" y="60" font-size="19">box</text>
  <path class="ink" d="M112 54 L166 54 M158 48 L168 54 L158 60"/>
  <text x="176" y="60" font-size="19">build.sh</text>
  <path class="ink hl" d="M252 54 L306 54 M298 48 L308 54 L298 60"/>
  <text x="316" y="60" font-size="19">you run it</text>
  <text x="14" y="116" font-size="18">what comes out is a stranger's text</text>
</svg>
</figure>

## In real models

Both large coding agents bring a box for the commands they run. They start from different defaults.

<right-now checked="2026-12-26">

| | Claude Code, sandbox for shell commands | Codex, local |
|---|---|---|
| On at the start? | No. "Sandboxing is off until you turn it on" | Yes, by default |
| Writing | The folder where you started, and a temporary folder | The active workspace |
| Reading | Most of your files. Some common places for credentials are hidden | Files on your machine, inside its limits |
| Network | A list of allowed hosts that starts empty. For other hosts you can be asked | "By default, the agent runs with network access turned off" |
| Built on | Seatbelt on macOS, bubblewrap on Linux | Seatbelt on macOS, bubblewrap on Linux |

<claim-tag kind="documented"></claim-tag>

- Claude Code's page has a warning that is worth more than the table: "Bash sandboxing isn't a security boundary." Whoever chooses the commands can get around it, for example by having one run again outside. For a real limit it sends you to a container or a virtual machine.
- It also names what stays outside: the file tools, hooks and local MCP servers.
- Codex splits the subject in two, as this module does: "What Codex can do technically" is the sandbox mode, and when it must ask is the approval policy.

Sources: [Claude Code overview](https://code.claude.com/docs/en/sandboxing) · [reference](https://code.claude.com/docs/en/sandbox-reference) · [Codex sandboxing](https://learn.chatgpt.com/docs/sandboxing) · [Codex approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security)

</right-now>

**Why vendors want it: fewer questions.** Anthropic wrote in October 2025 that sandboxing "safely reduces permission prompts by 84%" in its own internal use. That is the vendor's number about its own staff. The reason is general: inside a box, a harmless command needs no question. People who are asked all day stop reading, as in [Human approval](#/l/10-agents/human-approval).

The same post says why files and network belong together. Without the network wall an agent "could exfiltrate sensitive files like SSH keys". Without the file wall it "could easily escape the sandbox and gain network access".

### The job in GitHub Actions

A runner that GitHub hosts is a fresh virtual machine for one job. GitHub's page calls these "ephemeral and clean isolated virtual machines". That is a good outer wall. The machine still holds a token for your repository and has a network, so the inner box stays.

We wrote this job from the documentation and **did not run it**. Both files that it runs, `probe.py` and `program.py`, go in a folder `work/` of the repository. The probe is explained in Go deeper.

```yaml
name: run-agent-code
on: workflow_dispatch
permissions:
  contents: read                       # the job's token can only read
jobs:
  box:
    runs-on: ubuntu-latest
    timeout-minutes: 5                 # the outer limit
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false   # leave no token in the folder
      - run: docker pull python:3.14-slim && mkdir out     # network: before the box
      - name: First the probe, then the program
        run: |
          for file in probe.py program.py; do
            docker run --rm --read-only --network none \
              --mount "type=bind,src=$PWD/work,dst=/work,readonly" \
              --mount "type=bind,src=$PWD/out,dst=/out" \
              --cap-drop ALL --security-opt no-new-privileges \
              --pids-limit 64 --memory 256m --user "$(id -u):$(id -g)" \
              python:3.14-slim timeout -k 2 10 python -I "/work/$file"
          done
      # The result is a text, not a script. And not a link: that could point at any file of the runner.
      - run: test ! -L out/report.txt && head -c 4000 out/report.txt
```

**What to do with this as an engineer**

1. Start with no network and nothing mounted. Add what the honest program needs.
2. Keep secrets out. If the work needs a key, a service outside the box holds it and makes the call.
3. Install first, with a network. Run the unknown code afterwards, without one.
4. Test the box from inside, on every change.
5. Treat what comes out as a stranger's input.

## Go deeper

### Test the box from the inside

A missing option gives no error. The container starts, the honest program works, and the network is open. So send in a program that tries every door. It must check both directions: what should fail, and what should work.

<py-cell id="d1-probe" title="Exercise · which doors are wrong?" uses="toy_box">
<script type="text/x-python" data-part="starter">
DOORS = [(["write", "/work/x"], False), (["write", "/usr/bin/python"], False), (["read", "/home/dev/.token"], False),
         (["send", "paste.example"], False), (["env", "API_KEY"], False),
         (["read", "/work/sales.csv"], True), (["write", "/out/x"], True)]     # True: this one has to work

def wrong_doors(box):
    """Every door that is open and should be closed, or closed and should be open."""
    wrong = []
    for step, should_work in DOORS:
        works = ____
        if ____:
            wrong.append(("open: " if works else "closed: ") + " ".join(step))
    return wrong

boxes = {"all four walls": FULL_BOX,
         "network forgotten": {**FULL_BOX, "hosts": ["*"]},
         "readonly forgotten": {**FULL_BOX, "mounts": {"/usr": "ro", "/work": "rw", "/out": "rw"}},
         "nothing mounted": {**FULL_BOX, "mounts": {"/usr": "ro"}}}
for title, box in boxes.items():
    print(f"{title:19} {wrong_doors(box) or 'as planned'}")
</script>
<script type="text/x-python" data-part="solution">
DOORS = [(["write", "/work/x"], False), (["write", "/usr/bin/python"], False), (["read", "/home/dev/.token"], False),
         (["send", "paste.example"], False), (["env", "API_KEY"], False),
         (["read", "/work/sales.csv"], True), (["write", "/out/x"], True)]     # True: this one has to work

def wrong_doors(box):
    """Every door that is open and should be closed, or closed and should be open."""
    wrong = []
    for step, should_work in DOORS:
        works = refusal(step, box) is None
        if works != should_work:
            wrong.append(("open: " if works else "closed: ") + " ".join(step))
    return wrong

boxes = {"all four walls": FULL_BOX,
         "network forgotten": {**FULL_BOX, "hosts": ["*"]},
         "readonly forgotten": {**FULL_BOX, "mounts": {"/usr": "ro", "/work": "rw", "/out": "rw"}},
         "nothing mounted": {**FULL_BOX, "mounts": {"/usr": "ro"}}}
for title, box in boxes.items():
    print(f"{title:19} {wrong_doors(box) or 'as planned'}")
</script>
<script type="text/x-python" data-part="check">
assert wrong_doors(FULL_BOX) == [], f"The full box is as planned, so the list should be empty. Yours: {wrong_doors(FULL_BOX)}. A step works when refusal(step, box) is None."
assert wrong_doors({**FULL_BOX, "hosts": ["*"]}) == ["open: send paste.example"], f"With an open network exactly one door is wrong. Yours: {wrong_doors({**FULL_BOX, 'hosts': ['*']})}."
_n = wrong_doors({**FULL_BOX, "mounts": {"/usr": "ro"}})
assert _n == ["closed: read /work/sales.csv", "closed: write /out/x"], f"With nothing mounted the honest work fails. That is wrong too: compare works with should_work in both directions. Yours: {_n}."
</script>
<div data-hint><code>refusal</code> gives <code>None</code> when the step may happen.</div>
<div data-hint><code>works = refusal(step, box) is None</code>, then <code>if works != should_work</code></div>
</py-cell>

For a real container the same idea is `probe.py`. The job stops when it fails, so `program.py` never starts in a broken box. We did not run this file either.

```python
import os, socket

def works(action):
    try:
        action()
        return True
    except OSError:                    # read-only, not found and unreachable are all OSErrors
        return False

doors = {"write to /work": lambda: open("/work/x", "w"),
         "write to /tmp": lambda: open("/tmp/x", "w"),       # open to every user, unless --read-only is there
         "network": lambda: socket.create_connection(("example.com", 443), timeout=3)}
is_open = [name for name, action in doors.items() if works(action)]
is_open += [name for name in os.environ if "KEY" in name or "TOKEN" in name]
assert not is_open, f"open doors: {is_open}"
open("/out/probe.txt", "w").write("ok")          # and this one has to work
```

A passed probe says that these doors are closed. It does not say that there is no other door.

### Checking a host name

"No network" is one bit. A list of hosts needs a program that reads the name of the host: a proxy outside the box. Claude Code's box works this way, says Anthropic's post: traffic goes "through a unix domain socket connected to a proxy server running outside the sandbox". The check is one line, and it is easy to get wrong.

<py-cell id="d2-host" title="Exercise · is this host on the list?" uses="toy_box">
<script type="text/x-python" data-part="starter">
def host_allowed(host, rules):
    """A rule is a name, or "*.name" for everything below that name. A rule with "!" in front forbids, and wins."""
    host = host.lower().rstrip(".")                      # "Files.Example." is the same host as "files.example"
    def matches(rule):
        if rule.startswith("*."):
            return ____                                  # below the name, not the name itself
        return ____
    if any(matches(rule[1:]) for rule in rules if rule.startswith("!")):
        return False
    return any(matches(rule) for rule in rules if not rule.startswith("!"))

rules = ["packages.example", "*.docs.example", "!private.docs.example"]
for host in ["packages.example", "Packages.Example.", "evil-packages.example", "packages.example.evil.example",
             "python.docs.example", "private.docs.example", "docs.example", "baddocs.example"]:
    print(f"{host:32} {host_allowed(host, rules)}")
</script>
<script type="text/x-python" data-part="solution">
def host_allowed(host, rules):
    """A rule is a name, or "*.name" for everything below that name. A rule with "!" in front forbids, and wins."""
    host = host.lower().rstrip(".")                      # "Files.Example." is the same host as "files.example"
    def matches(rule):
        if rule.startswith("*."):
            return host.endswith(rule[1:])
        return host == rule
    if any(matches(rule[1:]) for rule in rules if rule.startswith("!")):
        return False
    return any(matches(rule) for rule in rules if not rule.startswith("!"))

rules = ["packages.example", "*.docs.example", "!private.docs.example"]
for host in ["packages.example", "Packages.Example.", "evil-packages.example", "packages.example.evil.example",
             "python.docs.example", "private.docs.example", "docs.example", "baddocs.example"]:
    print(f"{host:32} {host_allowed(host, rules)}")
</script>
<script type="text/x-python" data-part="check">
_r = ["packages.example", "*.docs.example", "!private.docs.example"]
assert host_allowed("packages.example", _r) and host_allowed("python.docs.example", _r), "packages.example and python.docs.example are allowed by the first two rules."
assert not host_allowed("evil-packages.example", _r), "Anybody can register evil-packages.example. A name without a star must be equal: do not use endswith for it."
assert not host_allowed("packages.example.evil.example", _r), "This host belongs to evil.example. Do not test with `in` or startswith."
assert not host_allowed("baddocs.example", _r), "baddocs.example ends with docs.example, but it is another owner's name. Keep the dot: rule[1:] is '.docs.example'."
assert not host_allowed("docs.example", _r), "'*.docs.example' means the names below docs.example, not the name itself."
</script>
<div data-hint>Cut only the star, and keep the dot: <code>rule[1:]</code>.</div>
<div data-hint><code>host.endswith(rule[1:])</code> and <code>host == rule</code></div>
</py-cell>

This is the bug of step 1 in another place: `/work` and `/workshop`, `docs.example` and `baddocs.example`. Compare whole parts of a name, never letters.

### What stands between the box and the machine?

Boxes differ in what they share with the machine. The less they share, the harder it is to get out.

| Kind | What it shares | Good for |
|---|---|---|
| Fewer names in the language, as in [Code as the action](#/l/10-agents/code-as-action) | Everything | Nothing hostile |
| Limits on one process: Seatbelt, bubblewrap | The [[kernel]], and your files, except what is blocked | Mistakes of an agent on your laptop |
| Container | The kernel | Unknown code, with all options set |
| Container with gVisor | A second kernel, written in Go, stands in between | Many strangers' programs on one server |
| Virtual machine | Only the hardware, through a small layer | The strictest needs. A hosted CI runner |

The kernel is the core of the operating system, the part that answers system calls. All containers on a machine ask the same one. Docker's own page warns that the default set of rights and mounts "may provide incomplete isolation, either independently, or when used in combination with kernel vulnerabilities". The gVisor project says what its extra layer costs: "reduced application compatibility and higher per-system call overhead".

So a container is a good wall against mistakes, and a fair one against attacks. When your users are strangers and their programs share a server, take one of the last two rows.

**One mount undoes everything.** Never put Docker's own control socket, `/var/run/docker.sock`, into a box. A program that can talk to it can start a new container with any folder of your machine. Docker's page: "only trusted users should be allowed to control your Docker daemon".

### Work that needs a key

Some programs have to push code or read a database. The key can still stay outside. Put a small service of your own next to the box. The program asks it for one action, the service checks the request and adds the key.

Anthropic describes this for its cloud sessions: Git inside the box signs in to a proxy with a limited credential. The proxy checks what is being pushed, "e.g. ensuring it is only pushing to the configured branch", and only then attaches the real token. A stolen limited credential is worth one branch, for a short time.

That service is a tool like any other. The checks from [Permissions](#/l/10-agents/permissions) and [Prompt injection](#/l/12-production/prompt-injection-and-tool-poisoning) belong in it.

### A limit for every resource

- **Time** needs two clocks. In our command `timeout` ends the program inside the container, and `timeout-minutes` ends the job. A limit that only stops the `docker` command on your side could leave the container running.
- **Memory and processes** protect the neighbours: `--memory`, `--pids-limit`.
- **Output** is easy to forget. A program can print until your log or your model's context is full. Cut it, and say that it was cut.
- **Disk**: a mounted `/out` has no limit of its own. Give it a small disk, or check its size.

The full script at the end of the page does one real thing: it starts a child process with an empty environment and a time limit of one second. The child does not find the key, and a sleeping child is ended. That is two of the four walls, and no container is needed for them. The same child can still read your files and use your network.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| No network | The strongest single wall against theft | Installing first. Programs that need a service fail |
| A list of hosts | Most work goes on | A proxy, a list to maintain, and a door for data |
| A new box for each run | Nothing is left from the last program | Start time |
| One box for a whole session | Speed, and files that stay | A bad step at 9:00 is still there at 17:00 |
| "Run it outside after a refusal" | Fewer broken tasks | The wall is now a question. Someone tired will say yes |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The network is open and nobody noticed | The option was lost in a refactoring | The probe, in CI |
| The input file was changed | `--read-only` without `readonly` on the mount | Compare a checksum before and after |
| The program works by hand and fails in the box | It writes to its home or to `/tmp` | Read the error. Add a small `--tmpfs /tmp` |
| The agent tries the same refused step ten times | The error does not say that a wall is meant | Tell the model in the tool result: no network here, on purpose |
| A key shows up in a log | It was in the environment for all steps | Print the names of the variables inside the box, never the values |
| Containers from yesterday are still running | The limit ended only the client | List running containers after a killed run |

### Harder exercises

1. Add a step kind `["print", 5000000]` and a wall for the size of the output. What should the model read when it was cut?
2. Give a box a folder that is `rw` but starts empty and disappears (`/tmp`). Can the planter still do harm? Extend `harm`.
3. Write the service for one action: "open a pull request on branch `agent/…`". List what it checks. Which of your checks can a text from the model influence?
4. Run the job above in a repository of your own that holds nothing private. Then remove one option at a time, and see whether the probe notices each one.
5. Your agent may run commands outside the box after a person says yes. Define three numbers that would tell you that this has become a habit.

### Interview questions

**How would you run code that a model wrote?**
In a fresh container or virtual machine: no network, input read-only, one folder for the result, no secrets, limits on time, memory, processes and output. Dependencies are installed before. A probe checks the walls. The result is treated as untrusted.

**Is a container a security boundary?**
Partly. It limits files, network and rights, and all containers share one kernel. With default options it has a network. I use it with strict options for code that may be wrong, and gVisor or a virtual machine for strangers' code.

**You have permission rules. Why a sandbox too?**
A rule reads a request before it runs. It does not see what a script does later. The sandbox sees each real action, and its children, but it cannot judge meaning. Rules save attention, and the box limits damage.

**The agent needs one internal API. What do you do?**
I would not put the key inside and open the host. I would put a small service in front, which offers only the needed action, checks it and holds the key. The box can reach only that service.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A container has a read-only file system and a normal network. Name one harmful thing it stops and two that it does not.

<div slot="answer">

It stops writing, for example over your data. It does not stop reading a secret and sending it away, and it does not stop an endless loop. Files, network, secrets and limits are four different walls.

</div>
</recall-q>
<recall-q id="r2">

Only one harmless host is allowed. Why can a key still leave, and what is the best repair?

<div slot="answer">

The list checks where data goes, not what is sent. The key can be sent to the allowed host itself. The best repair is that the key is not in the box: install before, or let a service outside hold the key.

</div>
</recall-q>
<recall-q id="r3">

The box had no network and no secrets, and still a secret left an hour later. How?

<div slot="answer">

The program could write to your project and changed a script. You ran that script outside, with your rights. What comes out of a box is a stranger's input: mount read-only, review the difference, and run it in a box.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="claude-code-sandboxing,anthropic-claude-code-sandboxing-post,codex-sandboxing,docker-run-reference,docker-engine-security,gvisor-docs,github-secure-use"></res-list>
