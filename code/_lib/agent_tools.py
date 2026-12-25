# Three small tools for "An agent in 40 lines", supplied so that every cell
# starts from the same working functions. Nothing here is AI: they are
# ordinary Python functions. Each has a description (the only thing a model
# ever sees of it) and an entry in FUNCTIONS (how your loop finds it by name).
import ast
import json
import operator

LOG = []  # every tool run: (name, arguments). Cells use it to show WHO ran a tool.

ORDERS = {
    "17": {"total": 1250, "items": 3, "status": "shipped"},
    "42": {"total": 480, "items": 1, "status": "packed"},
}


def get_order(order_id):
    """Looks one order up in a dict. A real one would query a database."""
    if isinstance(order_id, dict):      # a likely slip: get_order(call["input"]) without the two stars
        raise TypeError(f"get_order was given the whole arguments dictionary {order_id!r}, not an order id. "
                        'Spread it into named arguments with two stars: get_order(**call["input"])')
    LOG.append(("get_order", {"order_id": order_id}))
    order = ORDERS.get(str(order_id).strip().lstrip("#"))
    if order is None:
        raise LookupError(f"no order with id {order_id}. Known ids: {', '.join(ORDERS)}")
    return dict(order)


_OPERATORS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
              ast.Div: operator.truediv, ast.Mod: operator.mod, ast.Pow: operator.pow}


def calculator(expression):
    """Arithmetic without eval(): the text is parsed, and only numbers and + - * / % ** are allowed."""
    LOG.append(("calculator", {"expression": expression}))

    def value(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -value(node.operand)
        if isinstance(node, ast.BinOp) and type(node.op) in _OPERATORS:
            left, right = value(node.left), value(node.right)
            if isinstance(node.op, ast.Pow) and abs(right) > 100:
                raise ValueError("exponent too large")
            return _OPERATORS[type(node.op)](left, right)
        raise ValueError("only numbers and + - * / % ** ( ) are allowed")

    result = round(value(ast.parse(str(expression).strip(), mode="eval").body), 6)
    return int(result) if result == int(result) else result      # 1475.0 -> 1475


_FACTORS = {"miles": ("km", lambda x: x * 0.621371),
            "pounds": ("kg", lambda x: x * 2.204623),
            "fahrenheit": ("celsius", lambda x: x * 9 / 5 + 32)}


def convert_units(value, to_unit):
    """Metric to US units, one way only: km to miles, kg to pounds, celsius to fahrenheit."""
    LOG.append(("convert_units", {"value": value, "to_unit": to_unit}))
    if to_unit not in _FACTORS:
        raise ValueError(f'unknown unit {to_unit!r}. Use one of: {", ".join(_FACTORS)}')
    from_unit, convert = _FACTORS[to_unit]
    return f"{value} {from_unit} = {round(convert(float(value)), 2)} {to_unit}"


TOOLS = [
    {"name": "get_order",
     "description": "Look up one order by its id. Returns its total in rupees, its item count and its status.",
     "input_schema": {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}},
    {"name": "calculator",
     "description": "Evaluate an arithmetic expression such as 1250 * 1.18. Supports + - * / % ** and brackets.",
     "input_schema": {"type": "object", "properties": {"expression": {"type": "string"}}, "required": ["expression"]}},
    {"name": "convert_units",
     "description": "Convert a metric value to US units: km to miles, kg to pounds, or celsius to fahrenheit.",
     "input_schema": {"type": "object",
                      "properties": {"value": {"type": "number"},
                                     "to_unit": {"type": "string", "enum": ["miles", "pounds", "fahrenheit"]}},
                      "required": ["value", "to_unit"]}},
]

FUNCTIONS = {"get_order": get_order, "calculator": calculator, "convert_units": convert_units}


# ---------- a scripted model, for testing a loop without calling anything ----------
# The checks in the lesson swap chat() for one of these. It replies from a script,
# so a test of YOUR loop gives the same result with the stand-in or a real key.

def fake_ask(*calls, text=""):
    """A scripted reply that asks for tools: fake_ask(("get_order", {"order_id": "42"}))."""
    return {"calls": [{"name": name, "input": dict(arguments)} for name, arguments in calls], "text": text}


def fake_say(text, stop_reason="end"):
    """A scripted reply that is plain text."""
    return {"calls": [], "text": text, "stop_reason": stop_reason}


def fake_chat(*script, then=None, tokens=None):
    """Returns a function with chat()'s signature that answers from the script, in order.

    After the script, then(n) gives reply number n; without it, one more call is an error.
    The function records what it was sent: .requests is a list of message lists.
    """
    def chat(messages, *, system=None, tools=None, **ignored):
        if "StandIn" in globals():        # refuse what a real API refuses: a tool call with no result
            StandIn(_anthropic_request(messages, system, tools, "scripted", 1024))
        chat.requests.append(list(messages))
        n = len(chat.requests)
        if n <= len(script):
            step = script[n - 1]
        elif then is not None:
            step = then(n)
        else:
            raise AssertionError(f"The loop called the model {n} times. The test expected {len(script)}.")
        content = [{"type": "text", "text": step["text"]}] if step["text"] else []
        for i, call in enumerate(step["calls"]):
            content.append({"type": "tool_use", "id": f"scripted_call_{n}_{i + 1}", **call})
        calls = [{"id": b["id"], "name": b["name"], "input": b["input"]} for b in content if b["type"] == "tool_use"]
        size = tokens if tokens is not None else -(-len(json.dumps([tools, messages], default=str)) // 4)
        return {"text": step["text"], "tool_calls": calls,
                "stop_reason": "tool_use" if calls else step.get("stop_reason", "end"),
                "usage": {"input_tokens": size, "output_tokens": 10},
                "model": "scripted", "provider": "scripted",
                "message": {"role": "assistant", "content": content}, "raw": {}, "request": {}}
    chat.requests = []
    return chat
