# Two STAND-INS for agent frameworks, a scripted model, and a table of release dates.
# Used by 10-agents/the-framework-landscape.
#
# No framework is imported and no model runs. The stand-ins copy the behaviour we read on 26 December 2026 in the
# docs and source of Strands Agents 1.71.0 and smolagents 1.26.2 (its ToolCallingAgent). REGISTRY is real data from
# PyPI and npm, read the same day. widgets/the-framework-landscape.js holds a copy of the stand-ins.
from datetime import date
from types import SimpleNamespace

QUESTION = "Where is order 1042, and when does it arrive?"
FAULT = {"parcel": False}


# ----- the two tools (invented orders) -----

def order_status(order_id: str) -> str:
    """Look up an order by its number."""
    return "Order 1042 has shipped as parcel P-77."


def parcel_eta(parcel_id: str) -> str:
    """Look up the delivery day of a parcel."""
    if FAULT["parcel"]:
        raise TimeoutError("no answer from db-7.internal after 5 s")
    return "Parcel P-77 arrives on Tuesday."


FUNCTIONS = {"order_status": order_status, "parcel_eta": parcel_eta}
MINE = {QUESTION, "Order 1042 has shipped as parcel P-77.", "Parcel P-77 arrives on Tuesday."}   # every text we wrote


# ----- the scripted model: rules of ours, not AI -----

def scripted(messages, tools):
    """Order, then parcel, then an answer. Uses a tool called final_answer when the framework offers one."""
    def call(name, **arguments):
        return {"role": "assistant", "calls": [{"name": name, "input": arguments}]}
    if not tools:                                               # asked for words only
        return {"role": "assistant", "text": "Order 1042 has shipped."}
    told = [m for m in messages if m["role"] == "tool"]
    if not told:
        return call("order_status", order_id="1042")
    if len(told) == 1:
        return call("parcel_eta", parcel_id="P-77")
    failed = "rror" in told[1]["text"]
    text = "Order 1042 has shipped. I could not find the delivery day." if failed else "Order 1042 arrives on Tuesday."
    return call("final_answer", answer=text) if "final_answer" in tools else {"role": "assistant", "text": text}


# ----- stand-in 1: the behaviour of Strands Agents -----

def run_strands(question, model, functions=None, turns=None):
    """No text of its own. At the limit it returns, and stop_reason says why."""
    functions = functions or FUNCTIONS
    messages, used = [{"role": "user", "text": question}], 0
    while turns is None or used < turns:
        used += 1
        reply = model(messages, list(functions))
        messages.append(reply)
        if not reply.get("calls"):
            return SimpleNamespace(text=reply["text"], stop_reason="end_turn")
        for call in reply["calls"]:
            try:
                text = functions[call["name"]](**call["input"])
            except Exception as error:
                text = f"Error: {type(error).__name__} - {error}"
            messages.append({"role": "tool", "text": text})
    return SimpleNamespace(text="", stop_reason="limit_turns")


# ----- stand-in 2: the behaviour of smolagents' ToolCallingAgent -----

SYSTEM = "You are an expert assistant who can solve any task using tool calls."       # first sentence of the real 598 words
RETRY = ("\nNow let's retry: take care not to repeat previous errors! If you have retried several times, "
         "try a completely different approach.\n")
STUCK = ("An agent tried to answer a user query but it got stuck and failed to do so. You are tasked with providing "
         "an answer instead. Here is the agent's memory:")
PLEASE = "Based on the above, please provide an answer to the following user task:\n"


def run_smol(question, model, functions=None, max_steps=20, return_full_result=False):
    """Adds its own prompts. At the limit it asks the model once more and returns that text as the answer."""
    functions = functions or FUNCTIONS
    messages = [{"role": "system", "text": SYSTEM}, {"role": "user", "text": question}]
    output, state = None, "success"
    for step in range(max_steps):
        reply = model(messages, [*functions, "final_answer"])
        messages.append(reply)
        for call in reply.get("calls", []):
            if call["name"] == "final_answer":
                output = call["input"]["answer"]
                break
            try:
                text = functions[call["name"]](**call["input"])
            except Exception as error:
                text = (f"Error:\nError executing tool '{call['name']}' with arguments {call['input']}: "
                        f"{type(error).__name__}: {error}\nPlease try again or use another tool" + RETRY)
            messages.append({"role": "tool", "text": text})
        if output is not None:
            break
    else:
        state = "max_steps_error"
        messages = [{"role": "system", "text": STUCK}, *messages[1:], {"role": "user", "text": PLEASE + question}]
        output = model(messages, [])["text"]                   # one more paid call
    return SimpleNamespace(output=output, state=state) if return_full_result else output


# ----- finished versions of what the lesson builds -----

class Recorder:
    def __init__(self, model):
        self.model, self.requests = model, []

    def __call__(self, messages, tools):
        import copy
        self.requests.append({"messages": copy.deepcopy(messages), "tools": list(tools)})
        return self.model(messages, tools)


# ----- release dates, read from pypi.org and registry.npmjs.org on 26 December 2026 -----
# latest: the version the registry names as latest, with its upload date. releases_90: stable releases from
# 28 September to 26 December 2026. majors: first stable release of each major version we list.

TODAY = date(2026, 12, 26)
REGISTRY = [
    {"name": "OpenAI Agents SDK", "package": "openai-agents", "latest": "0.30.0", "on": "2026-12-24", "releases_90": 10, "majors": {"0": "2025-03-11"}},
    {"name": "Claude Agent SDK", "package": "claude-agent-sdk", "latest": "0.2.205", "on": "2026-12-24", "releases_90": 45, "majors": {"0": "2025-09-28"}},
    {"name": "Pydantic AI", "package": "pydantic-ai", "latest": "2.84.0", "on": "2026-12-23", "releases_90": 38, "majors": {"1": "2025-09-05", "2": "2026-06-23"}},
    {"name": "LangGraph", "package": "langgraph", "latest": "1.3.6", "on": "2026-12-22", "releases_90": 20, "majors": {"1": "2025-10-17"}},
    {"name": "LangChain", "package": "langchain", "latest": "1.7.1", "on": "2026-12-21", "releases_90": 15, "majors": {"1": "2025-10-17"}},
    {"name": "Deep Agents", "package": "deepagents", "latest": "0.7.56", "on": "2026-12-23", "releases_90": 37, "majors": {"0": "2025-07-29"}},
    {"name": "Strands Agents", "package": "strands-agents", "latest": "1.71.0", "on": "2026-12-23", "releases_90": 17, "majors": {"1": "2025-07-15"}},
    {"name": "smolagents", "package": "smolagents", "latest": "1.26.2", "on": "2026-12-24", "releases_90": 2, "majors": {"1": "2024-12-31"}},
    {"name": "Google ADK", "package": "google-adk", "latest": "2.17.1", "on": "2026-12-17", "releases_90": 12, "majors": {"1": "2025-05-20", "2": "2026-05-19"}},
    {"name": "CrewAI", "package": "crewai", "latest": "1.15.54", "on": "2026-12-19", "releases_90": 32, "majors": {"1": "2025-10-20"}},
    {"name": "Agno", "package": "agno", "latest": "3.3.6", "on": "2026-12-23", "releases_90": 22, "majors": {"2": "2025-09-09", "3": "2026-08-24"}},
    {"name": "Microsoft Agent Framework", "package": "agent-framework", "latest": "1.29.0", "on": "2026-12-18", "releases_90": 10, "majors": {"1": "2026-04-02"}},
    {"name": "Mastra", "package": "@mastra/core", "latest": "1.91.0", "on": "2026-12-18", "releases_90": 20, "majors": {"1": "2026-01-20"}},
    {"name": "Vercel AI SDK", "package": "ai", "latest": "7.1.20", "on": "2026-12-23", "releases_90": 182, "majors": {"6": "2025-12-22", "7": "2026-06-25"}},
    {"name": "LlamaIndex", "package": "llama-index-core", "latest": "0.14.26", "on": "2026-11-13", "releases_90": 1, "majors": {"0": "2024-02-02"}},
    {"name": "Semantic Kernel", "package": "semantic-kernel", "latest": "1.48.0", "on": "2026-12-08", "releases_90": 4, "majors": {"1": "2024-05-21"}},
    {"name": "AutoGen", "package": "autogen-agentchat", "latest": "0.7.5", "on": "2025-09-30", "releases_90": 0, "majors": {"0": "2024-08-16"}},
]

# What the project's own README says about its future, read on the same day.
README = {
    "AutoGen": "Project archived and no longer maintained",
    "Semantic Kernel": "Semantic Kernel is now Microsoft Agent Framework!",
    "LlamaIndex": "our primary focus has shifted towards LlamaParse",
}


def flags(row, today=TODAY):
    found = []
    if (today - date.fromisoformat(row["on"])).days > 90:
        found.append("quiet")
    if any((today - date.fromisoformat(day)).days <= 365 for major, day in row["majors"].items() if major != "0"):
        found.append("new major")
    if row["latest"].startswith("0."):
        found.append("0.x")
    return found


# ----- two versions of the same small app, as text, for the exit-cost exercise -----

SPREAD = {
    "chat.py": "from strands import Agent\nfrom tools import eta\n\nagent = Agent(tools=[eta])\n\ndef answer(q):\n    result = agent(q)\n    return str(result)\n",
    "tools.py": "from strands import tool\n\n@tool\ndef eta(parcel_id: str) -> str:\n    return 'Tuesday'\n",
    "email_job.py": "import strands\n\ndef run(q):\n    return strands.Agent()(q)\n",
}
SEAM = {
    "chat.py": "from desk import ask\n\ndef answer(q):\n    return ask(q)\n",
    "tools.py": "def eta(parcel_id: str) -> str:\n    return 'Tuesday'\n",
    "email_job.py": "from desk import ask\n\ndef run(q):\n    return ask(q)\n",
    "desk.py": "from strands import Agent, tool\nfrom tools import eta\n\nagent = Agent(tools=[tool(eta)])\n\ndef ask(q):\n    return str(agent(q))\n",
}
