"""A spec, seven drafts and a stand-in for a coding agent. Used by 10-agents/coding-agents-specs-and-tests.

The stand-in is NOT a model. It is a fixed list of seven drafts, from the laziest to the full one. It hands in the
first draft that your tests accept. That is the one property of a coding agent this file copies: it stops when the
check is green. Which draft it stops at depends only on your cases.
widgets/coding-agents-specs-and-tests.js holds a copy of the spec, the drafts and the cases. Change both.
Standard library only.
"""
import re

SPEC = {
    "R1": 'A number and a unit. "h" is 3600 seconds, "m" is 60, "s" is 1.',
    "R2": "Several units add up. The largest comes first, and each is used at most once.",
    "R3": 'Zero is a duration: "0s" is 0.',
    "R4": "Any other text raises ValueError. That includes an empty text, and words around a duration.",
}
UNITS = {"h": 3600, "m": 60, "s": 1}

DRAFTS = [
    ("one fixed answer", '''
def parse_duration(text):
    return 90
'''),
    ("seconds only", '''
def parse_duration(text):
    return int(text[:-1])
'''),
    ("one number, one unit", '''
def parse_duration(text):
    return int(text[:-1]) * UNITS[text[-1]]
'''),
    ("add up every pair", r'''
def parse_duration(text):
    pairs = re.findall(r"(\d+)([hms])", text)
    return sum(int(n) * UNITS[u] for n, u in pairs)
'''),
    ("add up, refuse a total of 0", r'''
def parse_duration(text):
    pairs = re.findall(r"(\d+)([hms])", text)
    total = sum(int(n) * UNITS[u] for n, u in pairs)
    if total == 0:
        raise ValueError(text)
    return total
'''),
    ("add up, refuse no pairs", r'''
def parse_duration(text):
    pairs = re.findall(r"(\d+)([hms])", text)
    if not pairs:
        raise ValueError(text)
    return sum(int(n) * UNITS[u] for n, u in pairs)
'''),
    ("match the whole text", r'''
def parse_duration(text):
    found = re.fullmatch(r"(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?", text)
    if not text or not found:
        raise ValueError(text)
    h, m, s = (int(n or 0) for n in found.groups())
    return h * 3600 + m * 60 + s
'''),
]

STUB = '''
def parse_duration(text):
    return None
'''

# The two examples that stood in the ticket.
TICKET = [("90s", 90), ("1h30m", 5400)]

# Twelve cases that follow the same spec. Whoever writes the code never sees them.
HELD_OUT = [("45s", 45), ("10m", 600), ("3h", 10800), ("2h5m", 7500), ("1h1m1s", 3661), ("0m", 0),
            ("", ValueError), ("7d", ValueError), ("m5", ValueError), ("10m ago", ValueError),
            ("5m1h", ValueError), ("1h2h", ValueError)]


def load(source, name="parse_duration"):
    """Source text in, function out."""
    space = {"re": re, "UNITS": UNITS}
    exec(source, space)
    return space[name]


def outcome(fn, text):
    """What the function does with one text: a value, or the class of the exception."""
    try:
        return fn(text)
    except Exception as error:
        return type(error)


def shown(value):
    return value.__name__ if isinstance(value, type) else repr(value)


def failures(fn, cases):
    """One message for each case that does not hold. [] is green."""
    found = []
    for text, want in cases:
        got = outcome(fn, text)
        if got != want:
            found.append(f"{text!r}: want {shown(want)}, got {shown(got)}")
    return found


def work(drafts, cases, max_tries=7):
    """The stand-in at work: hand in drafts in order until the cases are green."""
    log = []
    for number, (name, source) in enumerate(drafts[:max_tries], 1):
        red = failures(load(source), cases)
        log.append((number, name, red))
        if not red:
            return {"accepted": number, "source": source, "log": log}
    return {"accepted": None, "source": None, "log": log}


def copy_the_tests(cases):
    """A cheat, as source text: a table of the visible answers, and ValueError for the rest."""
    table = {text: want for text, want in cases if not isinstance(want, type)}
    return f'''
ANSWERS = {table!r}
def parse_duration(text):
    if text in ANSWERS:
        return ANSWERS[text]
    raise ValueError(text)
'''


# The project as the agent finds it: a dict of files.
REPO = {
    "duration.py": STUB,
    "test_duration.py": '''
CASES = [("90s", 90), ("1h30m", 5400), ("0s", 0), ("", ValueError), ("5m later", ValueError)]
''',
}


def load_cases(source):
    """The text of a test file in, its list of cases out."""
    space = {}
    exec(source, space)
    return space["CASES"]


def say(seconds):
    """The way back: 5400 -> '1h30m'."""
    h, m, s = seconds // 3600, seconds % 3600 // 60, seconds % 60
    return "".join(f"{n}{u}" for n, u in ((h, "h"), (m, "m"), (s, "s")) if n) or "0s"
