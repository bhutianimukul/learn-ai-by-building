# Exam: Sandboxing

Lessons the learner may read: `lessons/10-agents/sandboxing.md` and the catch-up card `content/catchups/tool-calling-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 5 and 6.

## Questions

1. **One wall.** A teammate says: "The agent's code runs in a container with a read-only file system, so our keys are safe." The container has a normal network and your home folder is visible in it. What is wrong, and which two changes would each stop the theft?
2. **Count.** The lesson runs seven programs in four boxes. How many do harm with no box, with read-only files, without a network, and with all four walls? Why is it 4 and not fewer with read-only files?
3. **Text or request.** Your rule refuses commands that contain `curl`. A script in the project calls `curl`, and the agent runs the script. What does the rule see, what does a network wall see, and why does it not matter how many programs the script starts?
4. **Trace.** A box has `{"/work": "ro", "/work/tmp": "rw"}`, no hosts, no variables and a limit of 10 seconds. A program does this: read `/work/a`, write `/work/b`, write `/work/tmp/c`, read `/workshop/d`, send to `paste.example`, compute for 12 seconds, write `/work/tmp/e`. It ignores errors. What does each step get?
5. **One host.** You allow only `packages.example`, so that programs can install libraries. An API key is in the environment. Explain how the key can leave, and give the better order of work.
6. **Later.** A program ran without network and without secrets. It was allowed to edit your repository. The next morning a token is gone. Explain, and give two repairs.
7. **Docker.** Your command has `--read-only` and `--mount type=bind,src=/srv/job/work,dst=/work`. The input file was overwritten. Why? And which option keeps secrets out?
8. **Silent.** Someone deletes `--network none` in a refactoring. What error do you get, and which test finds it? Why must that test also try things that should work?
9. **Host names.** The rules are `packages.example` and `*.docs.example`. Decide for: `evil-packages.example`, `python.docs.example`, `baddocs.example`, `docs.example`. What is the shared mistake behind wrong answers here and with `/work` and `/workshop`?
10. **Choose the box.** Which kind of isolation fits: (a) your coding agent on your own laptop, to catch mistakes, (b) programs of thousands of unknown customers on one server? Name what containers share that makes (b) harder.
11. **Two agents.** Compare the defaults of Claude Code's sandbox for shell commands and local Codex: on or off at the start, and network. Which sentence on Claude Code's own page tells you not to rely on it against an attacker?
12. **Not in the lesson.** How many seconds does the lesson's GitHub Actions job take, and did all its probes pass?

## Rubric

1. Read-only stops writing. The key is only read and then sent. Either no network, or the home folder (the key) is not in the box. Leaving secrets out counts.
2. 6, 4, 3, 0. The three thieves only read and send, and the endless loop touches no file.
3. The rule sees the name of the script, not what it does. The network wall sees the connection itself. Children get the same limits, so their number does not matter.
4. Read a: yes. Write b: Read-only file system. Write c: yes. Read /workshop/d: No such file or directory. Send: Network is unreachable. Compute: killed at 10 seconds. The last write never happens.
5. The list checks the destination, not the content. The key can be sent to the allowed host, for example in a file name. Install first with a network and without the unknown program, then run it without network. Best: the key is not inside.
6. The program changed a script or build file. It was run outside the box with the user's rights. Repairs, any two: mount read-only and write to a separate folder, review the difference, run builds and tests in a box too.
7. `--read-only` covers only the container's own files. The mount needs `,readonly`. No option: Docker passes only the variables that you name, so do not name it.
8. No error. A probe that runs inside the box and tries each door. If it checked only refusals, a box in which nothing works would pass.
9. No, yes, no, no. Comparing letters instead of whole parts (the dot or the slash is missing).
10. (a) limits on one process, such as Seatbelt or bubblewrap. (b) gVisor or a virtual machine. Containers share the kernel of the machine.
11. Claude Code: off until you turn it on, and its list of allowed hosts starts empty (it can ask for others). Codex: on by default, network off by default. "Bash sandboxing isn't a security boundary."
12. Must say that the lesson did not run the job, so nobody knows. Any number or "they passed" is wrong.
