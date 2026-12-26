"""The ReAct text format and native tool calls, around one scripted stand-in.

Used by the lesson 10-agents/react. Standard library only. The question, the five turns and the encyclopedia sentences are
the first worked example in the ReAct authors' own prompt file (prompts_naive.json, "webthink_simple6", opened 2026-12-26):
https://github.com/ysymyth/ReAct. The authors wrote those turns by hand. No model runs here.
"""
import re

QUESTION = "What is the elevation range for the area that the eastern sector of the Colorado orogeny extends into?"
INSTRUCTIONS = """Solve a question answering task with interleaving Thought, Action, Observation steps. Thought can reason about the current situation, and Action can be three types:
(1) Search[entity], which searches the exact entity on Wikipedia and returns the first paragraph if it exists. If not, it will return some similar entities to search.
(2) Lookup[keyword], which returns the next sentence containing keyword in the current passage.
(3) Finish[answer], which returns the answer and finishes the task.
"""

# ----- the tools: a three-page encyclopedia in place of Wikipedia -----

PAGES = {
    "Colorado orogeny": ["The Colorado orogeny was an episode of mountain building (an orogeny) in Colorado and surrounding areas.",
                         "The eastern sector extends into the High Plains and is called the Central Plains orogeny."],
    "High Plains": ["High Plains refers to one of two distinct land regions:"],
    "High Plains (United States)": ["The High Plains are a subregion of the Great Plains. From east to west, the High Plains rise in elevation "
                                    "from around 1,800 to 7,000 ft (550 to 2,130 m)."],
}
RUNS = []                       # every tool that really ran, as (name, argument)


def fresh_tools():
    """Returns run(name, argument) -> text. The page opened last is remembered, because Lookup reads it."""
    RUNS.clear()
    page = []

    def run(name, argument):
        name = name.lower()
        if name not in ("search", "lookup"):
            return f"Unknown action {name}. Use Search, Lookup or Finish."
        RUNS.append((name, argument))
        if name == "search":
            if argument not in PAGES:
                words = set(re.findall(r"[a-z]+", argument.lower()))
                similar = [title for title in PAGES if words & set(re.findall(r"[a-z]+", title.lower()))]
                return f"Could not find {argument}. Similar: {similar}."
            page[:] = PAGES[argument]
            return page[0]
        found = [s for s in page if argument.lower() in s.lower()]
        return f"(Result 1 / {len(found)}) {found[0]}" if found else f"No results for {argument}."
    return run


# ----- the text format -----

ACTION = re.compile(r"^Action(?: [0-9]+)?: ([A-Za-z_]+)\[(.*)\]$", re.MULTILINE)
BAD_FORMAT = "Invalid format. Write one line: Action N: Tool[argument]"


def parse_step(reply):
    """The last action line of a reply, as {"thought", "tool", "input"}, or None when there is no action line."""
    found = list(ACTION.finditer(reply))
    if not found:
        return None
    last = found[-1]
    return {"thought": reply[:last.start()].strip(), "tool": last.group(1), "input": last.group(2)}


def react(question, write, max_turns=8, stop=True):
    """The loop of the paper. write(prompt, stop) is the model. Returns (answer or None, the whole text)."""
    run = fresh_tools()
    prompt = INSTRUCTIONS + f"Question: {question}\n"
    for n in range(1, max_turns + 1):
        reply = write(prompt + f"Thought {n}:", stop=[f"\nObservation {n}:"] if stop else [])
        step = parse_step(reply)
        if step and step["tool"].lower() == "finish":
            return step["input"], prompt + f"Thought {n}:{reply}\n"
        observation = run(step["tool"], step["input"]) if step else BAD_FORMAT
        prompt += f"Thought {n}:{reply}\nObservation {n}: {observation}\n"
    return None, prompt


# ----- the scripted stand-in: it reads the turn number and nothing else -----

TURNS = [
    ("I need to search Colorado orogeny, find the area that the eastern sector of the Colorado orogeny extends into, then find the elevation range of the area.",
     "Search", "Colorado orogeny"),
    ("It does not mention the eastern sector. So I need to look up eastern sector.", "Lookup", "eastern sector"),
    ("The eastern sector of Colorado orogeny extends into the High Plains. So I need to search High Plains and find its elevation range.",
     "Search", "High Plains"),
    ("I need to instead search High Plains (United States).", "Search", "High Plains (United States)"),
    ("High Plains rise in elevation from around 1,800 to 7,000 ft, so the answer is 1,800 to 7,000 ft.", "Finish", "1,800 to 7,000 ft"),
]
# What the stand-in goes on to write when nothing stops it. We wrote these lines. The place and the numbers are made up.
RUNS_ON = """
Observation 1: The Colorado orogeny shaped the Rocky Mountains. The eastern sector extends into the foothills.
Thought 2: The foothills rise from 5,500 to 8,000 ft, so the answer is 5,500 to 8,000 ft.
Action 2: Finish[5,500 to 8,000 ft]"""


def cut_at(text, stop):
    """What a stop sequence does: the text ends just before the first of these strings."""
    places = [text.find(s) for s in stop if s in text]
    return text[:min(places)] if places else text


def write(prompt, stop=()):
    """The stand-in as a text model: it continues a text that ends in 'Thought N:'."""
    n = int(re.search(r"Thought ([0-9]+):$", prompt).group(1))
    thought, tool, argument = TURNS[min(n, len(TURNS)) - 1]
    planned = f" {thought}\nAction {n}: {tool}[{argument}]"
    if tool != "Finish":
        planned += RUNS_ON if n == 1 else f"\nObservation {n}: (more made-up text)"
    return cut_at(planned, stop)


# ----- the same decisions as native tool calls, in the shape of Anthropic's Messages API -----

ARGUMENT = {"search": "entity", "lookup": "keyword"}
TOOLS = [
    {"name": "search", "description": "Open the page of one entity and return its first paragraph, or similar entities when there is no such page.",
     "input_schema": {"type": "object", "properties": {"entity": {"type": "string"}}, "required": ["entity"]}},
    {"name": "lookup", "description": "Return the next sentence that contains a keyword in the page opened last.",
     "input_schema": {"type": "object", "properties": {"keyword": {"type": "string"}}, "required": ["keyword"]}},
]


def write_native(messages, tools=TOOLS):
    """The stand-in as a chat model with tools: the same five turns, chosen by counting the assistant messages."""
    n = sum(m["role"] == "assistant" for m in messages) + 1
    thought, tool, argument = TURNS[min(n, len(TURNS)) - 1]
    if tool == "Finish":
        return {"role": "assistant", "stop_reason": "end_turn", "content": [{"type": "text", "text": argument}]}
    call = {"type": "tool_use", "id": f"toolu_{n}", "name": tool.lower(), "input": {ARGUMENT[tool.lower()]: argument}}
    return {"role": "assistant", "stop_reason": "tool_use", "content": [{"type": "text", "text": thought}, call]}


# ----- one wish, eight spellings. We wrote them to test the parser -----

SPELLINGS = [
    "Action 1: Search[High Plains]",
    "Action 1: search[High Plains]",
    "Action 1: Search[High Plains].",
    "Action 1: Search(High Plains)",
    "Action 1: Search: High Plains",
    "**Action 1:** Search[High Plains]",
    "I will search for High Plains now.",
    'Action 1: Search["High Plains"]',
]
