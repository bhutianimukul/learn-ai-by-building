"""An agent in 40 lines.

Run:  python code/0-start/agent-loop-in-40-lines.py     (from the repository root)
 or:  python agent-loop-in-40-lines.py                  (from this folder)

With no API key it uses the stand-in model in code/_lib/llm.py: rules in
plain Python, not a neural network. It needs no network and costs nothing.
With ANTHROPIC_API_KEY or OPENAI_API_KEY set it calls the real API instead
(about 20 small calls, well under one US cent on the default models).
Use a personal key with a spending limit.

The agent is the block marked below. Everything after it is a demonstration.
"""
import ast
import operator
import os
import sys
from pathlib import Path

# llm.py lives in code/_lib. Building the path from this file makes the import
# work from the repository root and from this folder alike.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat, tool_result  # noqa: E402

LOG = []  # every time a tool really runs: (name, arguments). It shows WHO ran what.


# ====================== the agent: about 40 lines ======================

ORDERS = {"17": {"total": 1250, "items": 3, "status": "shipped"},
          "42": {"total": 480, "items": 1, "status": "packed"}}


def get_order(order_id):
    LOG.append(("get_order", {"order_id": order_id}))
    if order_id not in ORDERS:
        # The message is written for the model: it says what would work.
        raise LookupError(f"no order with id {order_id}. Known ids: {', '.join(ORDERS)}")
    return dict(ORDERS[order_id])


# The description is all the model ever sees of the function above.
TOOLS = [{"name": "get_order",
          "description": "Look up one order by its id. Returns its total in rupees, its item count and its status.",
          "input_schema": {"type": "object", "properties": {"order_id": {"type": "string"}},
                           "required": ["order_id"]}}]
FUNCTIONS = {"get_order": get_order}  # an allow-list: the only names the loop will ever run


def run_tool(call, functions):
    """Runs one tool call. Never raises: a failure becomes text the model can read."""
    function = functions.get(call["name"])
    if function is None:  # the model can ask for a tool that does not exist
        return f"Unknown tool {call['name']!r}. Available: {', '.join(functions)}.", True
    try:
        return function(**call["input"]), False
    except Exception as error:  # one failed tool must not end the whole run
        return f"{type(error).__name__}: {error}", True


def run_agent(question, tools, functions, max_turns=8):
    """Returns (answer, messages). The model decides what to ask for. This code does everything else."""
    messages = [{"role": "user", "content": question}]
    for turn in range(max_turns):  # never loop forever
        reply = chat(messages, tools=tools)  # the whole conversation and every description, each time
        messages.append(reply["message"])  # the model keeps nothing, so we keep what it said
        asked = [call["name"] for call in reply["tool_calls"]]
        print(f"  turn {turn + 1}: sent {len(messages) - 1} messages, "
              f"{reply['usage']['input_tokens']} tokens in -> {reply['stop_reason']} {asked or ''}")
        if reply["stop_reason"] != "tool_use":  # plain text, or cut off, or refused: the loop is over
            return reply["text"], messages
        for call in reply["tool_calls"]:  # a real model may ask for several tools at once
            result, failed = run_tool(call, functions)
            messages.append(tool_result(call["id"], result, is_error=failed))
    return f"Stopped after {max_turns} turns without a final answer.", messages

# ====================== end of the agent ======================


# ---------- two more tools, for the demonstrations ----------

_OPERATORS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}


def calculator(expression):
    """Arithmetic without eval(). The model writes the expression, so only numbers and + - * / are allowed."""
    LOG.append(("calculator", {"expression": expression}))

    def value(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -value(node.operand)
        if isinstance(node, ast.BinOp) and type(node.op) in _OPERATORS:
            return _OPERATORS[type(node.op)](value(node.left), value(node.right))
        raise ValueError("only numbers and + - * / ( ) are allowed")

    result = round(value(ast.parse(expression.strip(), mode="eval").body), 6)
    return int(result) if result == int(result) else result


def convert_units(value, to_unit):
    """Metric to US units, one way only."""
    LOG.append(("convert_units", {"value": value, "to_unit": to_unit}))
    factors = {"miles": ("km", lambda x: x * 0.621371), "pounds": ("kg", lambda x: x * 2.204623),
               "fahrenheit": ("celsius", lambda x: x * 9 / 5 + 32)}
    from_unit, convert = factors[to_unit]
    return f"{value} {from_unit} = {round(convert(float(value)), 2)} {to_unit}"


TOOLS += [
    {"name": "calculator",
     "description": "Evaluate an arithmetic expression such as 1250 * 1.18. Supports + - * / and brackets.",
     "input_schema": {"type": "object", "properties": {"expression": {"type": "string"}}, "required": ["expression"]}},
    {"name": "convert_units",
     "description": "Convert a metric value to US units: km to miles, kg to pounds, or celsius to fahrenheit.",
     "input_schema": {"type": "object",
                      "properties": {"value": {"type": "number"},
                                     "to_unit": {"type": "string", "enum": ["miles", "pounds", "fahrenheit"]}},
                      "required": ["value", "to_unit"]}},
]
FUNCTIONS.update(calculator=calculator, convert_units=convert_units)


# ---------- a scripted model, to test the loop itself ----------

def scripted(*steps):
    """A stand-in for chat() that replies from a list. Each step is text, or a list of (name, arguments)."""
    def fake_chat(messages, **options):
        fake_chat.sent.append(len(messages))
        step = steps[len(fake_chat.sent) - 1]
        calls = [] if isinstance(step, str) else [{"id": f"call_{len(fake_chat.sent)}_{i}", "name": name, "input": arguments}
                                                  for i, (name, arguments) in enumerate(step)]
        content = [{"type": "tool_use", **call} for call in calls] or [{"type": "text", "text": step}]
        return {"text": step if isinstance(step, str) else "", "tool_calls": calls,
                "stop_reason": "tool_use" if calls else "end", "usage": {"input_tokens": 0, "output_tokens": 0},
                "message": {"role": "assistant", "content": content}}
    fake_chat.sent = []
    return fake_chat


def main():
    global chat
    # Exact results are only promised for the stand-in. A real model words things its own way.
    stand_in = not (os.environ.get("ANTHROPIC_API_KEY", "").strip() or os.environ.get("OPENAI_API_KEY", "").strip())
    print("Model:", "the stand-in (no key set)" if stand_in else "a real model, with your key")

    print("\n1. A task that needs two tools, one after the other")
    question = "Look up the total of order 17, then multiply it by 1.18."
    answer, messages = run_agent(question, TOOLS, FUNCTIONS)
    print("  ANSWER:", answer.replace("\n", " | "))
    assert messages[0] == {"role": "user", "content": question}
    assert ("get_order", {"order_id": "17"}) in LOG, "the order was looked up by this program, not by the model"
    assert "1475" in answer.replace(",", ""), "1250 * 1.18 = 1475"
    if stand_in:
        roles = [m["role"] for m in messages]
        assert roles == ["user", "assistant", "tool", "assistant", "tool", "assistant"], roles
        assert [name for name, _ in LOG] == ["get_order", "calculator"]

    print("\n2. A question that needs no tool: one call, nothing runs")
    LOG.clear()
    answer, messages = run_agent("hello", TOOLS, FUNCTIONS)
    print("  ANSWER:", answer[:70])
    assert LOG == [] and len(messages) == 2

    print("\n3. A tool that fails: the error goes back to the model as a result")
    answer, messages = run_agent("What is the total of order 99?", TOOLS, FUNCTIONS)
    print("  ANSWER:", answer)
    errors = [block for m in messages if m["role"] == "tool" for block in m["content"] if block["is_error"]]
    assert errors and "99" in errors[0]["content"], "the failed lookup was reported, not raised"

    print("\n4. A tool that always fails and always says 'try again': only the turn limit stops it")
    LOG.clear()

    def check_stock(sku):
        LOG.append(("check_stock", {"sku": sku}))
        raise RuntimeError(f'Warehouse system is busy. Try "{sku}-retry".')

    stock_tool = {"name": "check_stock", "description": "Check how many units of an item are in stock, by its sku code.",
                  "input_schema": {"type": "object", "properties": {"sku": {"type": "string"}}, "required": ["sku"]}}
    answer, messages = run_agent('How many units of item "A7" are in stock?', [stock_tool],
                                 {"check_stock": check_stock}, max_turns=4)
    print("  ANSWER:", answer, "| check_stock ran", len(LOG), "times")
    assert 1 <= len(LOG) <= 4, "never more runs than turns"
    if stand_in:  # the stand-in follows every error that names something to try
        assert len(LOG) == 4 and answer == "Stopped after 4 turns without a final answer."

    print("\n5. The loop itself, tested with a scripted model (no model is called)")
    real_chat, chat = chat, scripted([("get_order", {"order_id": "42"}), ("calculator", {"expression": "480 * 2"})],
                                     [("delete_everything", {})], "Done.")
    try:
        LOG.clear()
        answer, messages = run_agent("test", TOOLS, FUNCTIONS)
        sent = chat.sent
    finally:
        chat = real_chat
    assert answer == "Done."
    assert sent == [1, 4, 6], "every call resends the whole list, and the list grows"
    assert [name for name, _ in LOG] == ["get_order", "calculator"], "two requests in one reply: both ran"
    unknown = messages[5]["content"][0]
    assert unknown["is_error"] and "Unknown tool" in unknown["content"], "a tool that does not exist is an error result"
    print("  the scripted run sent", sent, "messages on its three calls: the list only grows")

    print("\nAll checks passed.")


if __name__ == "__main__":
    try:
        main()
    except LLMError as error:  # a bad key, no network, a spending limit: say it plainly
        sys.exit(f"The model call failed: {error.message}")
