# Exam: MCP 4: Inspector, Claude Code and Codex

Lessons the learner may read: `lessons/10-agents/mcp-4-inspect-and-connect.md` and the catch-up cards `content/catchups/json-schema.md` and `content/catchups/tool-calling-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 3 and 9.

## Questions

1. **Works for me.** `python3 calendar.py` works in your shell. You register the same words in a coding agent, and in another project it reports a failed server. Name two likely causes, the step of the ladder they belong to, and the repair for each. Why is it useless to improve the tool's description now?
2. **Name the step.** For each: which step of the ladder is broken? (a) The program is alive and its first line is `Loading calendar…`. (b) `find_slot` is not in `tools/list`. (c) The call comes back with `isError: true`. (d) All of this works, and the agent never calls the tool.
3. **Write both entries.** The start command is `node`, the file is `cal.js` in `/srv/cal`, and the server needs `CAL_KEY` and `REGION`. Write the Claude Code entry (JSON) and the Codex table (TOML). No value of a secret may appear.
4. **A silent typing mistake.** In the Claude Code entry somebody wrote `${CAL_KYE}`. The server appears in the agent with all its tools. When does the mistake show, what did the server receive as its key, and what would have shown it earlier?
5. **The repair that does nothing.** `cal` exists in the local scope of a project with an old address, and in the user scope with the right one and an extra variable. Which one is used in that project, are the two combined, and what do you run to repair it?
6. **Dead or alive?** A server speaks only revision 2026-07-28. In a fresh Inspector it fails, and in the agent it works. Explain why, name the setting and its three values, and say which of them connect.
7. **The build is green.** A build script runs one good tool call and treats every answer without an `error` field as a pass. Which failure does it miss, and which exit code would the Inspector's command line give for it? What do the codes 4 and 14 mean, and after which of 4 and 5 may a job try again?
8. **Text or number?** The schema has `zip` (string) and `count` (integer). What does the Inspector send for `zip=01234`, `count=3`, `count=many`, and `color=red`, where `color` is not in the schema?
9. **The trap.** How many milliseconds did the author's deploy desk need to start in Claude Code, and how many in Codex? Give the numbers, or say precisely what the lesson ran.
10. **Which change stops the build?** Between two versions: (a) an argument `limit` with a default value was added, (b) `service` was renamed to `svc`, (c) only the description changed, (d) `limit` lost its default value. Say for each whether it breaks a client, and what you do about (c).
11. **Strangers' code.** A build job runs `claude -p` on pull requests from people you do not know. What can a changed `.mcp.json` do there, how is that different from an interactive session, and what does the documentation offer against it?
12. **Cumulative trace.** A tool needs two minutes for a call. You wrote it, and now a colleague asks a question in Codex that needs it. Trace all five steps with what is sent or checked in each, and say where it fails with the default settings, why it would not fail in Claude Code, and what you change.

## Rubric

1. A relative path: the agent starts the command from its own folder. Repair: the full path. A variable that only the shell has. Repair: name it in the entry. Both break step 1, start. The model has seen nothing yet, because the server never ran. All three parts are needed.
2. (a) Connect. (b) List. (c) Call. (d) Model.
3. `{"command": "node", "args": ["/srv/cal/cal.js"], "env": {"CAL_KEY": "${CAL_KEY}", "REGION": "${REGION}"}}` and `[mcp_servers.cal]`, `command = "node"`, `args = ["/srv/cal/cal.js"]`, `env_vars = ["CAL_KEY", "REGION"]`. Wrong if the path is relative, a value is written, or the braces are missing. A plain value for `REGION` is acceptable if the learner says that it is no secret.
4. At the first call that uses the key: start and list work. The server received the text `${CAL_KYE}` itself. One test call (step 4), or the warning about a missing variable in `claude mcp list`, shows it earlier.
5. The local one. The order is local, project, user, and the whole entry is used: nothing is merged, so the extra variable is not taken either. `claude mcp remove cal --scope local` (`claude mcp get cal` shows which entry is used).
6. The Inspector's default is `legacy`: it sends the old `initialize` handshake, which this server does not know. The setting is the protocol era, `--protocol-era`: `legacy` fails, `auto` and `modern` connect. So the server is healthy.
7. A tool that ran and failed: `isError` is true and there is no `error` field. Code 5 (`tool_is_error`). 4: the server is not reachable. 14: the local server never came up. Try again after 4, not after 5.
8. `"01234"` as text, the number 3, an error that names `count`, and the text `"red"`.
9. The premise is false. The lesson ran a toy computer in Python, and no process was started. Neither the Inspector nor Claude Code nor Codex was run, and no times were measured. The 30 and 10 seconds are documented time limits. Wrong if a time is given as measured.
10. (a) Breaks nobody. (b) Breaks: `service` is gone and `svc` is now required. (c) Breaks no call, and a model may choose differently, so run the tool-choice questions again. (d) Breaks: it is now required, and a caller that leaves it out fails.
11. It can start any program on the build machine, because the file holds start commands. In an interactive session Claude Code asks for approval. With `claude -p` it cannot ask and loads the servers. Against it: `disabledMcpjsonServers`, leaving out project settings with `--setting-sources`, or `--strict-mcp-config` with your own list. At least one is needed.
12. Start: Codex runs the command from its folder. Connect: the first line is a message. List: `tools/list` offers the tool. Model: it reads the name and description and asks for the tool. Call: `tools/call` is stopped after 60 seconds, `tool_timeout_sec`. In Claude Code the limit is about 28 hours, and 30 minutes without a sign of life for a local server, so two minutes are fine. Change `tool_timeout_sec`, or make the tool faster. The order of model and call may be given either way if the learner says that the ladder tests the call first by hand.
