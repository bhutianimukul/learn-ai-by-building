# Claims sheet: 10-agents/agent-sdks-compared

All pages opened 2026-12-26. Quotes were read in the downloaded text of the page or source file.

| Claim in the lesson | Quote | Source |
|---|---|---|
| OpenAI: 10 turns, raises | "Each turn counts toward `max_turns` (10 by default)" · "If another turn would exceed `max_turns`, the runner raises `MaxTurnsExceeded` by default." Source: `DEFAULT_MAX_TURNS = 10` | https://openai.github.io/openai-agents-python/running_agents/ , src/agents/run_config.py |
| OpenAI: a fixed sentence | "By default … it runs a `default_tool_error_function` which tells the LLM an error occurred." Source at v0.30.0: "Return a fixed error response without exposing the exception to the model." `return "An error occurred while running the tool."` | https://openai.github.io/openai-agents-python/tools/ , https://github.com/openai/openai-agents-python/blob/v0.30.0/src/agents/tool.py |
| OpenAI: definition from the function | "The schema for the function inputs is automatically created from the function's arguments" | tools page |
| OpenAI: default model | "If you leave all three unset, the SDK uses `gpt-5.6-luna`" | docs/models/index.md in the repository |
| OpenAI: newer Luna model | The models page lists `gpt-6-luna` ("Latest") as its Luna model. `gpt-5.6-luna` still has its own page, and is the SDK's default in the 0.30.0 source (`default_models.py`) | https://developers.openai.com/api/docs/models |
| OpenAI: versions | "We will increase minor versions `Y` for **breaking changes** to any public interfaces that are not marked as beta." | https://openai.github.io/openai-agents-python/release/ |
| Claude: runs the program | "A library that runs the Claude Code binary" · "Build production AI agents with Claude Code as a library" | https://code.claude.com/docs/en/agent-sdk/overview |
| Claude: limits | "Max turns … No limit" · "Count each turn with tool calls, plus one for the final text-only response." · "Setting a budget is a good default for production agents." | https://code.claude.com/docs/en/agent-sdk/agent-loop |
| Claude: endings | table of result subtypes: `error_max_turns`, `error_during_execution` · "When the loop ends on a failed API request … `is_error` is `true` and the subtype is still `success`." | same page |
| Claude: a bad ending also raises | "A single-shot `query()` call yields the final result message, then raises an error". Source at v0.2.205: the trailing `ProcessError` is replaced with a `ResultError` | https://code.claude.com/docs/en/agent-sdk/agent-loop , src/claude_agent_sdk/_internal/query.py |
| Claude: raw error message | "The MCP server converts it to an error result carrying the raw exception message. Claude sees that message, and the agent loop continues." | https://code.claude.com/docs/en/agent-sdk/custom-tools |
| Claude: `tools=[]`, tool names | "All built-ins are removed. Claude can only use your MCP tools." · `mcp__weather__*` | same page |
| Claude: `setting_sources` | "Pass `[]` to disable user, project, and local settings." | https://code.claude.com/docs/en/agent-sdk/python |
| Claude: bundled program, wheel sizes | "The Claude Code CLI is automatically bundled with the package". Wheels of 0.2.205: 151, 152, 158, 160 and 161 MB | README of claude-agent-sdk-python, PyPI JSON |
| Pydantic AI: 50 requests, raises | "the default `request_limit` of 50" · "A run that hits a limit raises `UsageLimitExceeded` instead of returning a result." | https://pydantic.dev/docs/ai/core-concepts/agent/ |
| Pydantic AI: errors propagate | "Any other exception propagates out of the agent run and is not sent back to the model." | https://pydantic.dev/docs/ai/tools-toolsets/tools-advanced/ |
| Pydantic AI: retries | "The default retry count is **1**" · "When a tool exhausts its counter, the run raises `ToolRetriesExceeded`" · "Tool 'calc_volume' exceeded max retries count of 1" | both pages |
| Pydantic AI: versions | "We will not intentionally make breaking changes in minor releases." · "the stable V2.0 was released on June 23, 2026" · next major not "sooner than 3 months after V2.0" | https://pydantic.dev/docs/ai/project/version-policy/ |
| Versions, dates, releases in 90 days | Read from the JSON of pypi.org on 2026-12-26. Stable releases only, not yanked, 28 September to 26 December | https://pypi.org/pypi/openai-agents/json and the same for the other two |

The model names `gpt-6-luna` and `claude-haiku-5-5` were found in the OpenAI SDK docs and in Pydantic AI 2.84.0's list of known model names.

## Could not confirm

- The three real programs were not run. Imports, names and options were compared with the docs and source only.
- Whether a Pydantic AI retry counter goes back to zero after a success. The lesson does not say, and the exercise avoids the case.
- A policy on breaking changes for the Claude Agent SDK. The lesson says that we found none on the pages we read.

## Browser list

1. `<sdk-bench>`: three columns on a wide screen, one column at 390 px. The three button groups wrap.
2. The flow `sdk-run` for all three SDKs, with the parcel service up and down, and with a limit of 2. Long text in a lane must not leave its box.
3. The Claude code block is wide: it must scroll inside its box at 390 px.
4. The five hand notes in light and dark theme.
