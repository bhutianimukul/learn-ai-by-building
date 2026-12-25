# The agent loop from "An agent in 40 lines", supplied so that later cells and
# the animated flow never depend on work you skipped. It needs chat() and
# tool_result() from llm.py. In a cell they are already defined; in a script,
# put code/_lib on sys.path and they are imported here.
if "chat" not in globals():
    from llm import chat, tool_result


def run_tool(call, functions):
    """Runs one tool call. Never raises: a failure becomes text the model can read."""
    function = functions.get(call["name"])
    if function is None:                          # the model can ask for a tool that does not exist
        return f"Unknown tool {call['name']!r}. Available: {', '.join(functions)}.", True
    try:
        return function(**call["input"]), False
    except Exception as error:                    # wrong arguments, a missing order, a network failure
        return f"{type(error).__name__}: {error}", True


def run_agent(question, tools, functions, max_turns=8):
    """Returns (answer, messages). The model decides what to ask for. This code does everything else."""
    messages = [{"role": "user", "content": question}]
    for turn in range(max_turns):                 # never loop forever
        reply = chat(messages, tools=tools)       # the whole conversation and every tool description, each time
        messages.append(reply["message"])         # the model keeps nothing, so we keep what it said
        asked = [call["name"] for call in reply["tool_calls"]]
        print(f"turn {turn + 1}: sent {len(messages) - 1} messages, "
              f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
        if reply["stop_reason"] != "tool_use":    # plain text, or cut off, or refused: the loop is over
            return reply["text"], messages
        for call in reply["tool_calls"]:          # a real model may ask for several tools at once
            result, failed = run_tool(call, functions)
            messages.append(tool_result(call["id"], result, is_error=failed))
    return f"Stopped after {max_turns} turns without a final answer.", messages
