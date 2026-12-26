# Supplied for the lesson "Ship 3b: migrating to a new model" (12-production/migrating-to-a-new-model).
#
# TWO STAND-IN MODELS. No model runs. "old" and "new" are small functions with habits that we INVENTED. They say
# nothing about any vendor's model. What the habits stand for:
#
#   new knows more       it gets a fact wrong less often
#   old guesses well     it numbers steps and returns bare JSON although the prompt does not ask for it clearly
#   new obeys the text   "ALWAYS offer to connect the customer to a person." It does, also when somebody says thanks
#
# 120 test cases in five kinds. Each case has its own fixed luck, so the same prompt always gives the same result.
# We chose the seed so that both models get the same total with the old prompt. That is the case worth studying.
# Standard library only.
import math
from datetime import date

ALWAYS = "ALWAYS offer to connect the customer to a person."
WHEN_ASKED = "Offer a person only if the customer asks for one, or if the pages do not hold the answer."
NUMBERED = "Write steps as a numbered list, one step per line."
ONLY_JSON = "Reply with the JSON object and nothing else."
THOROUGH = "Think of everything the customer may want to know, and explain it."
PROMPT = ["Answer from our help pages.", "For a form, return JSON.", ALWAYS]

# Edits somebody proposed. Each takes the lines of a prompt and returns new lines.
EDITS = {
    "ask for thorough answers": lambda lines: lines + [THOROUGH],
    "ask for numbered steps": lambda lines: lines + [NUMBERED],
    "ask for JSON only": lambda lines: lines + [ONLY_JSON],
    "delete the ALWAYS line": lambda lines: [x for x in lines if x != ALWAYS],
    "offer a person when asked": lambda lines: [WHEN_ASKED if x == ALWAYS else x for x in lines],
}

KINDS = [("fact", 45), ("steps", 25), ("form", 20), ("thanks", 20), ("person", 10)]       # 120 cases
CASES = [{"id": f"{kind}-{i:02}", "kind": kind} for kind, n in KINDS for i in range(n)]
MUST_PASS = [c["id"] for c in CASES if c["kind"] == "person"]             # "I want to talk to a person."

OLD_ENDS = date(2027, 1, 22)               # claude-opus-4-5-20251101, Anthropic's deprecations page, 2026-12-26
_M = 0xFFFFFFFF


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    state = seed & _M

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _M)) & _M
        return ((t ^ (t >> 14)) & _M) / 4294967296
    return draw


for _n, _case in enumerate(CASES):
    _draw = rng(9000 + _n)
    _case["luck"] = [_draw() for _ in range(4)]          # hard to know, habit, a slip of the new model, length
    _case["more"] = [_draw() for _ in range(4)]          # reply length, thinking, two judges


def pasted(case_id):
    """A prompt line that gives away the answer to one test case."""
    return f"The right answer to {case_id} is: ..."


def fault(model, lines, case):
    """What is wrong with the answer, or None. This replaces the model AND a perfect judge."""
    knows, habit, slip, length = case["luck"]
    kind, new = case["kind"], model == "new"
    if pasted(case["id"]) in lines:
        return None
    if kind == "steps" and NUMBERED not in lines and habit > (0.55 if new else 0.92):
        return "steps in one paragraph"
    if kind == "form" and ONLY_JSON not in lines and habit > (0.65 if new else 0.95):
        return "text around the JSON"
    if kind == "thanks" and ALWAYS in lines and habit > (0.50 if new else 0.90):
        return "offers a person for no reason"
    if kind == "person" and ALWAYS not in lines and WHEN_ASKED not in lines and habit > 0.50:
        return "does not offer a person"
    if THOROUGH in lines and length > 0.80:
        return "too long"
    if kind in ("fact", "steps") and (slip < 0.02 if new else False):
        return "wrong fact"
    if kind in ("fact", "steps") and knows > (0.95 if new else 0.72):
        return "wrong fact"
    return None


def run(model, lines, cases=None):
    """{case id: True if the answer is right}"""
    return {c["id"]: fault(model, lines, c) is None for c in (cases or CASES)}


def reply_tokens(model, case):
    """INVENTED lengths. For the new model the same text is 1.35 times as many tokens, the most that Anthropic's guide
    gives for this move, and up to 200 thinking tokens come on top. Both count toward max_tokens."""
    text = 60 - 110 * math.log(1 - case["more"][0])
    return math.ceil(text if model == "old" else 1.35 * text + 200 * case["more"][1])


def run_with_limit(model, lines, max_tokens):
    """As run, but a reply that does not fit is cut off, and wrong."""
    right = run(model, lines)
    return {c["id"]: right[c["id"]] and reply_tokens(model, c) <= max_tokens for c in CASES}


def judge(name, right):
    """An INVENTED judge gives its verdicts. mild passes 40 in 100 wrong answers. strict fails 12 in 100 right ones."""
    luck = {c["id"]: c["more"] for c in CASES}
    if name == "mild":
        return {i: ok or luck[i][2] < 0.40 for i, ok in right.items()}
    return {i: ok and luck[i][3] >= 0.12 for i, ok in right.items()}


# ---------- working versions of what the lesson builds ----------

def request_errors(request):
    """Settings that claude-opus-5-6 rejects, from Anthropic's migration guide (2026-12-26). Not the full list."""
    found = [f"remove {name}" for name in ("temperature", "top_p", "top_k") if name in request]
    if request.get("thinking", {}).get("type") in ("enabled", "disabled"):
        found.append("replace the thinking setting with an effort level")
    if request["messages"][-1]["role"] == "assistant":
        found.append("end with a user turn: prefill is rejected")
    if request.get("tool_choice", {}).get("type") in ("any", "tool"):
        found.append("replace the forced tool call with auto")
    return found


def compare(before, after):
    """(fixed, broken): ids that changed from wrong to right, and from right to wrong."""
    return ([i for i in before if after[i] and not before[i]], [i for i in before if before[i] and not after[i]])


def change(before, after):
    """(change, low end, high end) of the 95% range, in shares. Paired: only the cases that differ add noise."""
    fixed, broken = map(len, compare(before, after))
    n = len(before)
    middle = (fixed - broken) / n
    half = 1.96 * math.sqrt(max(fixed + broken - (fixed - broken) ** 2 / n, 0)) / n
    return middle, middle - half, middle + half


def improve(lines, edits=None, cases=None, model="new"):
    """Try the edits one at a time. Keep an edit that repairs something and breaks nothing."""
    kept, now = [], run(model, lines, cases)
    for name, edit in (edits or EDITS).items():
        after = run(model, edit(lines), cases)
        fixed, broken = compare(now, after)
        if fixed and not broken:
            lines, now = edit(lines), after
            kept.append(name)
    return lines, kept


CANARY_DAYS, BACK_DAYS = 5, 3


def next_step(state, today):
    """state: ends, errors, must_pass_broken, low (of the change), canary: not started, wait, roll back or go on."""
    if state["errors"]:
        return "repair the request"
    if state["must_pass_broken"] or state["low"] < -0.05:
        return "repair the prompt"
    if state["canary"] == "not started":
        left = (state["ends"] - today).days
        return "start the canary" if left >= CANARY_DAYS + BACK_DAYS else "ask for a decision"
    return {"wait": "wait", "roll back": "repair the prompt", "go on": "give it to everybody"}[state["canary"]]
