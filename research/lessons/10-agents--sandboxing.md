# Claims sheet: 10-agents/sandboxing

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page.

| Claim in the lesson | Quote | Source |
|---|---|---|
| Off until turned on | "Sandboxing is off until you turn it on." | https://code.claude.com/docs/en/sandboxing |
| Not a boundary | "Bash sandboxing isn't a security boundary. Anyone who can choose the commands Claude runs, for example through a malicious repository, can get around it. One way is to have Claude rerun a command outside the sandbox." | same page |
| Children | "Programs that Bash, PowerShell, or Monitor commands start run in the sandbox too." | same page |
| What stays outside | Built-in file tools, "Command hooks and local MCP servers run outside the sandbox" | same page |
| Defaults: writing, reading, network | Table "Default access for sandboxed commands": working directories and `$TMPDIR`; "Most files you can read"; "Hosts on your allowed list, which starts empty" | https://code.claude.com/docs/en/sandbox-reference |
| The project folder | "A session that can write to your project directory can change the code in it." | https://code.claude.com/docs/en/sandbox-environments |
| 84% | "In our internal usage, we've found that sandboxing safely reduces permission prompts by 84%." | https://www.anthropic.com/engineering/claude-code-sandboxing (2025-10-20) |
| Files and network together | "Without network isolation, a compromised agent could exfiltrate sensitive files like SSH keys; without filesystem isolation, a compromised agent could easily escape the sandbox and gain network access." | same post |
| Proxy, Seatbelt, bubblewrap, Git proxy | "through a unix domain socket connected to a proxy server running outside the sandbox" · "Linux bubblewrap and MacOS seatbelt" · "ensuring it is only pushing to the configured branch" | same post |
| Codex: network off, on by default | "By default, the agent runs with network access turned off." · "Defaults include no network access and write permissions limited to the active workspace." · "The default permissions mode applies sandboxing automatically." | https://learn.chatgpt.com/docs/agent-approvals-security and https://learn.chatgpt.com/docs/sandboxing |
| Codex: two layers | "Sandbox mode: What Codex can do technically" · "Approval policy: When Codex needs approval" | https://learn.chatgpt.com/docs/agent-approvals-security |
| Setup phase, then offline (older cloud product) | "setup runs before the agent phase and can access the network to install specified dependencies, then the agent phase runs offline by default" · "removed before the agent phase starts" | same page, "Codex Cloud (Legacy)" |
| Docker options | `--read-only` "Mount the container's root filesystem as read only"; `--network`, `--mount`, `--cap-drop`, `--security-opt no-new-privileges`, `--pids-limit`, `--memory`, `--user`, `--tmpfs`, `--env` | https://docs.docker.com/reference/cli/docker/container/run/ |
| none network | "only the loopback device is created" | https://docs.docker.com/engine/network/drivers/none/ |
| readonly on a bind mount | "causes the bind mount to be mounted into the container as read-only" | https://docs.docker.com/engine/storage/bind-mounts/ |
| Kernel risk, docker socket | "may provide incomplete isolation, either independently, or when used in combination with kernel vulnerabilities" · "only trusted users should be allowed to control your Docker daemon" | https://docs.docker.com/engine/security/ |
| gVisor | "distinct, per-sandbox application kernel" · "reduced application compatibility and higher per-system call overhead" | https://gvisor.dev/docs/ |
| Hosted runner | "GitHub-hosted runners execute code within ephemeral and clean isolated virtual machines" | https://docs.github.com/en/actions/reference/security/secure-use |
| Docker is on the runner; the image exists | Docker Client and Server 29.4.2 on the Ubuntu 26.04 image, which `ubuntu-latest` names; tag `python:3.14-slim` is active | actions/runner-images on GitHub; Docker Hub |
| 6, 4, 3, 0 and both experiments | our run of `code/10-agents/sandboxing.py` | our own run |

## Could not confirm

- The GitHub Actions job, `probe.py` and the docker command were **not run**. The page says so three times. PLAN asks for this build in GitHub Actions: running it in this repository's CI is the open step, and needs a workflow file outside this lesson.
- That `timeout` as the first process of the container ends the program as described: reasoned from the documentation, not tested.
- No model was run. The programs are written by us.

## Browser list

1. `<box-bench>` fetches `code/_lib/toy_box.py`. Check that it loads and that the flow draws after it.
2. 390 px: the four groups of buttons stack, and each step's answer goes under the step.
3. Flow: the wall turns to the error colour on a refusal, and the text "the operating system" does not touch the wall on a phone.
4. The YAML block with `$PWD` and `$(id -u)` shows as code, not as maths.
