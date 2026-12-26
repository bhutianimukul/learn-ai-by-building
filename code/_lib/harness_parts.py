"""The parts in which coding harnesses differ, each ported from its public source.

  Gemini CLI       google-gemini/gemini-cli    65067659da4db7a7f354379b7aa118b3cf2b749a
  OpenCode         anomalyco/opencode          d31628b0d7cfbd9cb68dad2ad7cdec9c70736371
  mini-SWE-agent   SWE-agent/mini-swe-agent    eea7bc9f9c5eed05a176203c4eb8734c95d26e1e
  Aider            Aider-AI/aider              5dc9490bb35f9729ef2c95d00a19ccd30c26339c

These are short ports of single rules, read on 2026-12-26. They are not the products, and none of
the products was run. The replies of "the model" are SCRIPTED by us.
If you change a rule, change the copy in widgets/other-harnesses.js too.
"""
import re

SENTINEL = "COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT"      # mini-SWE-agent's stop word
MAX_REFLECTIONS = 3                                     # Aider
BUG = 'def pages(total, size):\n    return total // size + 1\n'
FIX = 'def pages(total, size):\n    return (total + size - 1) // size\n'


def block(old, new, path="pages.py"):
    """An edit the way Aider's default format asks a model to write it: as text."""
    return f"{path}\n```python\n<<<<<<< SEARCH\n{old}=======\n{new}>>>>>>> REPLACE\n```\n"


OLD, NEW = "    return total // size + 1\n", "    return (total + size - 1) // size\n"
# The same repair, scripted by us in two dialects. No model wrote these.
TOOL_REPLIES = [
    {"text": "I will run the test.", "calls": [("shell", {"command": "python3 test_pages.py"})]},
    {"text": "I will read the file.", "calls": [("read", {"path": "pages.py"})]},
    {"text": "", "calls": [("edit", {"path": "pages.py", "old": OLD, "new": NEW})]},
    {"text": "", "calls": [("shell", {"command": "python3 test_pages.py"})]},
    {"text": "Fixed. The test passes.", "calls": []},
]
TEXT_REPLIES = [
    "I will round up.\n\n" + block("    return total // size+1\n", NEW),     # SEARCH does not match the file
    "Corrected block:\n\n" + block(OLD, NEW),
]


def read_blocks(reply):
    """SEARCH/REPLACE blocks in a reply -> [(path, old, new)]. Simplified from Aider's parser."""
    pattern = r"^(\S+)\n```\w*\n<<<<<<< SEARCH\n(.*?)=======\n(.*?)>>>>>>> REPLACE"
    return re.findall(pattern, reply, re.S | re.M)


def edit_once(text, old, new):
    """OpenCode, and the first attempt of Gemini CLI: the old text must be there exactly once."""
    found = text.count(old)
    if found != 1:
        raise ValueError(f"old text found {found} times, need exactly 1")
    return text.replace(old, new)


def edit_first(text, old, new):
    """Aider's perfect_replace: whole lines, and the FIRST match wins."""
    lines, part = text.splitlines(True), old.splitlines(True)
    for i in range(len(lines) - len(part) + 1):
        if lines[i:i + len(part)] == part:
            return "".join(lines[:i] + new.splitlines(True) + lines[i + len(part):])
    raise ValueError("SEARCH block failed to match")


def should_stop(name, turn):
    """turn: calls, output, code, error, reflections. True when the loop ends after this turn."""
    if name in ("Gemini CLI", "OpenCode"):
        return not turn["calls"]
    if name == "mini-SWE-agent":
        lines = turn["output"].lstrip().splitlines()
        return bool(lines) and lines[0].strip() == SENTINEL and turn["code"] == 0
    if name == "Aider":
        return not turn["error"] or turn["reflections"] >= MAX_REFLECTIONS
    raise KeyError(name)


def compact_at(name, window):
    """The size, in tokens, at which the harness shortens its history by default."""
    if name == "Gemini CLI":
        return window // 2
    if name == "OpenCode":
        return window - max(window * 15 // 100, 16_000 if window >= 32_000 else 0)
    if name == "mini-SWE-agent":
        return window * 9 // 10
    if name == "Aider":                      # counts finished exchanges only, not the files or the repo map
        return min(max(window // 16, 1_024), 8_192)
    raise KeyError(name)


def repeats(calls):
    """Gemini CLI's check for tool calls: a cycle of 1 to 5 calls, seen 5 times in a row."""
    for k in range(1, 6):
        if len(calls) >= 5 * k and calls[-5 * k:] == calls[-k:] * 5:
            return k
    return 0


def edit_tools(model_id):
    """OpenCode: which editing tools a model is offered. Its model-policy.ts, on one id."""
    name = model_id.lower()
    patch = "gpt-" in name and "oss" not in name and "gpt-4" not in name
    return ["patch"] if patch else ["edit", "write"]
