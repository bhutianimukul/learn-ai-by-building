"""Code as the action: one short program instead of 21 tool calls.

Run:  python code-as-action.py      (standard library only, no key, nothing is sent)

The model writes a program and asks for one tool, run_program. The program calls the other tools. Only what it
prints goes back to the model. The world (10 services with invented error counts), the tools and the three
conversations are in code/_lib/code_action.py. The "model" is a STAND-IN: we wrote its calls and its programs, so
this file measures tokens and tool runs, and says nothing about how often a real model writes a correct program.

Tokens are an estimate: characters of the JSON text / 4. NOT a sandbox: never run a model's code like this on a
machine that you care about.
"""
import ast
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from code_action import (ALLOWED, LOUD, PROGRAM_1, PROGRAM_2, RUNS, TASK, TICKETS, TOOLS, by_calls, by_program, estimate,
                         line_of, program_definition, reset, result_message, run_tool, stand_in, tool_definitions, worse)


# ----- 1. a tool becomes a function -----

def as_function(tool):
    def call(*values, **named):
        return run_tool(tool["name"], {**dict(zip(tool["params"], values)), **named})
    return call


def stub(tool):
    return f"{tool['name']}({', '.join(tool['params'])}) -> {tool['returns']}  # {tool['description']}"


FUNCTIONS = {tool["name"]: as_function(tool) for tool in TOOLS}
print("1. what the model reads about the tools")
for tool in TOOLS:
    print("  ", stub(tool))


# ----- 2. run the text -----

def run_program(code, functions):
    """The text for the model: what was printed, and the error if there was one."""
    printed = []
    space = {"__builtins__": {**ALLOWED, "print": lambda *a: printed.append(" ".join(map(str, a)))}, **functions}
    try:
        exec(compile(code, "<program>", "exec"), space)
    except Exception as error:
        printed.append(f"Error in line {line_of(error)}: {type(error).__name__}: {error}")
    return "\n".join(printed)


reset()
print("\n2. program 1 gives:", repr(run_program(PROGRAM_1, FUNCTIONS)))
assert run_program(PROGRAM_1, FUNCTIONS) == "billing\nimages\nError in line 2: KeyError: 'hour'"
assert "ImportError" in run_program("import os", FUNCTIONS)


# ----- 3. the loop -----

def solve(functions, max_replies=5):
    messages = [{"role": "user", "content": TASK}]
    for _ in range(max_replies):
        reply = stand_in(messages)
        messages.append(reply)
        if isinstance(reply["content"], str):
            return messages
        call = reply["content"][0]
        messages.append(result_message(call, run_program(call["input"]["code"], functions)))
    raise RuntimeError("no answer after the last reply")


reset()
messages = solve(FUNCTIONS)
print("\n3.", messages[-1]["content"], "| tools ran:", len(RUNS))
assert messages[-1]["content"] == "Since their last deploy: billing, images, orders." and len(RUNS) == 34
assert worse() == ["billing", "images", "orders"] and messages == by_program()


# ----- 4. the bill -----

def bill(messages, tools):
    calls = read = written = 0
    for i, message in enumerate(messages):
        if message["role"] == "assistant":
            calls += 1
            read += estimate(tools) + estimate(messages[:i])
            written += estimate(message)
    return {"model_calls": calls, "in": read, "out": written}


print("\n4. three ways")
expected = {24: (23585, 2183, 1019), 168: (35482, 3371, 1019)}
for hours in (24, 168):
    row = []
    for name, talk, tools in (("one by one", by_calls, tool_definitions()), ("together", lambda: by_calls(True), tool_definitions()),
                              ("program", by_program, program_definition())):
        reset(10, hours)
        b = bill(talk(), tools)
        row.append(b["in"])
        print(f"   {hours:3} hours  {name:11} {b}  tools ran {len(RUNS)}")
    assert tuple(row) == expected[hours]

print("\n5. a program that prints everything, one week")
costs = []
for program in (PROGRAM_2, LOUD):
    reset(10, 168)
    costs.append(bill(by_program([program]), program_definition())["in"])
print("  ", costs, f"{costs[1] / costs[0]:.1f} times as many")
assert costs == [548, 2043]

print("\n6. a program that fails after two tickets")


def once(function):
    done = {}

    def call(*args):
        if args not in done:
            done[args] = function(*args)
        return done[args]
    return call


for functions, wanted in ((FUNCTIONS, 5), ({**FUNCTIONS, "open_ticket": once(FUNCTIONS["open_ticket"])}, 3)):
    reset()
    for program in (PROGRAM_1, PROGRAM_2):
        run_program(program.replace("print(service)", "print(service, open_ticket(service))"), functions)
    print("  ", len(TICKETS), TICKETS)
    assert len(TICKETS) == wanted

print("\n7. how many failed programs are too many?")


def cost(b, weight):
    return b["in"] + weight * b["out"]


def too_many(weight, services=10, hours=24):
    reset(services, hours)
    limit = cost(bill(by_calls(True), tool_definitions()), weight)
    failed = 0
    while cost(bill(by_program([PROGRAM_1] * failed + [PROGRAM_2]), program_definition()), weight) <= limit:
        failed += 1
    return failed


found = [too_many(w, hours=h) for w in (0, 5) for h in (24, 168)]
print("   weight 0 and 5, one day and one week each:", found)
assert found == [3, 5, 4, 5]

print("\n8. reading the program first")


def refusals(code):
    found = []
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            found.append((node.lineno, "import"))
        if isinstance(node, ast.Attribute) and node.attr.startswith("_"):
            found.append((node.lineno, node.attr))
    return sorted(found)


hidden = 'print("{0.__class__}".format(1))'
print("  ", refusals("import os"), refusals("print(().__class__)"), refusals(hidden), "->", run_program(hidden, {}))
assert refusals(PROGRAM_2) == [] and refusals("import os") == [(1, "import")] and refusals(hidden) == []
assert run_program(hidden, {}) == "<class 'int'>"
print("\nall numbers of the lesson hold")
