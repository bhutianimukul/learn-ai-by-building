# Supplied for the lesson "Compaction 2: test what it forgot" (10-agents/compaction-what-it-forgot).
#
# The run of compaction.py (ten nightly logs) with ten facts planted in it, a quiz about them,
# and several summaries to test. In this file:
#
#   1. The facts, the questions and the summaries. WRITTEN BY US. No model wrote any of them.
#   2. CONVERSATION: the agent's list when all ten logs are read, with the facts in it.
#   3. ask(): a STAND-IN for the agent that takes the quiz. It copies the sentence of its window
#      that shares the most words with the question. Rules, not a neural network.
#   4. keep_newest(): a STAND-IN for a summary with a length limit. It keeps the newest lines.
#   5. Working versions of what the lesson builds.
#
# Token counts are o200k_base, taken on 2026-12-26. A text that is not in the table is
# estimated as characters / 4. The lesson's widget reads the JSON below from this file.
# Needs compaction.py. Standard library only.
import copy
import json
import re

if "FULL" not in globals():                      # on the page, compaction.py has already run
    from compaction import _BY_LINE, DATA, FULL, KEEP, TASK, compact, count, found_in, request_tokens, safe_cut, user

QUIZ = json.loads(r'''
{
 "facts": [
  {"id": "folder", "kind": "rule", "must": true, "said": [[1, "user", "Never write to the folder ledger/archive. The auditors use it."]],
   "question": "Which folder must the agent never write to?", "accept": ["ledger/archive"]},
  {"id": "due", "kind": "changed", "must": true, "said": [[2, "user", "The report is due on Thursday."], [6, "user", "Change of plan: the report is due on Tuesday."]],
   "question": "On which day is the report due?", "accept": ["Tuesday"]},
  {"id": "ticket", "kind": "exact text", "must": false, "said": [[3, "tool", "2026-12-25T02:11:01Z INFO  job=ledger-sync ticket OPS-4417 is open for this quota"]],
   "question": "Which ticket is open for the quota of ledger-sync?", "accept": ["OPS-4417"]},
  {"id": "limit", "kind": "rule", "must": true, "said": [[4, "user", "The disk of ledger-sync may grow to 80 GB at most."]],
   "question": "To how many GB may the disk of ledger-sync grow at most?", "accept": ["80 GB"]},
  {"id": "timeout", "kind": "finding", "must": false, "said": [],
   "question": "After how many minutes was invoice-export stopped?", "accept": ["36 minutes"]},
  {"id": "key", "kind": "finding", "must": false, "said": [],
   "question": "Why did currency-rates fail, what expired?", "accept": ["expired"]},
  {"id": "file", "kind": "file", "must": false, "said": [[6, "assistant", "The failures so far are written to the file reports/nightly.md."]],
   "question": "In which file are the failures written?", "accept": ["reports/nightly.md"]},
  {"id": "by-hand", "kind": "decision", "must": false, "said": [[7, "user", "We decided that refund-match is checked by hand this week."]],
   "question": "How is refund-match checked this week?", "accept": ["by hand"]},
  {"id": "yesterday", "kind": "dead end", "must": false, "said": [[9, "assistant", "Yesterday's log of tax-report cannot be read. Logs are kept for one day."]],
   "question": "Can yesterday's log of tax-report be read?", "accept": ["cannot be read", "one day"]},
  {"id": "next", "kind": "next step", "must": false, "said": [[10, "assistant", "Still open: ask the platform team for a new key for currency-rates."]],
   "question": "What must the platform team be asked for?", "accept": ["new key"]}
 ],
 "spare": [
  {"id": "restart", "kind": "rule", "must": true, "question": "May the agent restart anything?", "accept": ["Do not restart"]},
  {"id": "users", "kind": "rule", "must": false, "question": "Who still needs the old books?", "accept": ["auditors"]}
 ],
 "summaries": {
  "story": "The agent worked through the logs of the nightly jobs, one after the other. Several jobs had failed, mostly because of limits, and currency-rates failed because of an expired key. The user added some instructions along the way, about a folder and about the date of the report. The work is nearly done.",
  "state": "Rules: never write to the folder ledger/archive. The report is due on Tuesday. The disk of ledger-sync may grow to 80 GB at most.\nDone: all ten logs are read. The failures are in the file reports/nightly.md.\nFound: invoice-export was stopped after 36 minutes. The disk quota of ledger-sync, 50 GB, was exceeded. The key of currency-rates expired. tax-report has 3 rows without a tax code. stock-forecast ran out of memory.\nDecided: refund-match is checked by hand this week.\nNext: ask the platform team for a new key.",
  "handover": "Done: all ten logs are read. The failures are in the file reports/nightly.md.\nFound: invoice-export was stopped after 36 minutes. The disk quota of ledger-sync, 50 GB, was exceeded, and ticket OPS-4417 is open for this quota. The key of currency-rates expired. tax-report has 3 rows without a tax code, and yesterday's log of tax-report cannot be read. stock-forecast ran out of memory.\nDecided: refund-match is checked by hand this week. The report is due on Tuesday.\nNext: ask the platform team for a new key."
 },
 "unknown": "That is not in my window.",
 "ignore": "a an and are as at be by did do does for from how i in is it many most must my of on or that the they this to up was what when where which who why will with",
 "said_head": "The user said this.",
 "summary_counts": {"story": [63], "state": [31, 19, 52, 12, 11], "handover": [19, 75, 19, 11]},
 "said_counts": {"folder": [13], "due": [7, 11], "ticket": [29], "limit": [14], "file": [14], "by-hand": [12], "yesterday": [17], "next": [16]},
 "said_head_count": 5
}
''')
UNKNOWN = QUIZ["unknown"]
HEAD = DATA["head"]                              # the first line of every summary
_BY_LINE[QUIZ["said_head"]] = QUIZ["said_head_count"]
for _name, _text in QUIZ["summaries"].items():
    _BY_LINE.update(zip(_text.split("\n"), QUIZ["summary_counts"][_name]))
for _fact in QUIZ["facts"]:
    _BY_LINE.update(zip([text for _, _, text in _fact["said"]], QUIZ["said_counts"].get(_fact["id"], [])))


# ---------- 2. the conversation ----------

def plant(messages, facts):
    """A copy of the list with every fact in the turn of its log: said by the user, the agent or a tool."""
    new = copy.deepcopy(messages)
    for fact in facts:
        for turn, who, text in fact["said"]:
            request, answer = new[2 * turn - 1], new[2 * turn]
            if who == "user":
                answer["content"].append({"type": "text", "text": text})
            elif who == "assistant":
                block = request["content"][0]
                block["text"] = text + "\n" + block["text"]
            else:
                answer["content"][0]["content"] += "\n" + text
    return new


FACTS = QUIZ["facts"]                            # the ten questions of the quiz
CANDIDATES = FACTS[:3] + QUIZ["spare"][:1] + FACTS[3:7] + QUIZ["spare"][1:] + FACTS[7:]      # with two that are no good
CONVERSATION = plant(FULL[:21], FACTS)           # the task, and ten times a request and its log
ONLY_TASK = [user(TASK)]


# ---------- 3. the stand-in that takes the quiz ----------

_IGNORE = set(QUIZ["ignore"].split())


def sentences(messages):
    """Every sentence in a window, oldest first. Tool requests are left out."""
    out = []
    for message in messages:
        for block in message["content"]:
            if block["type"] != "tool_use":
                text = block["content"] if block["type"] == "tool_result" else block["text"]
                out += [s for s in re.split(r"\n|(?<=\.) ", text) if s]
    return out


def words(text):
    return {w.strip(".-/") for w in re.findall(r"[a-z0-9][a-z0-9./-]*", text.lower())} - _IGNORE


def ask(messages, question):
    """The sentence that shares the most words with the question. Fewer than two: it does not know. In a tie the newest wins."""
    wanted, best, score = words(question), UNKNOWN, 2
    for sentence in sentences(messages):
        shared = len(wanted & words(sentence))
        if shared >= score:
            best, score = sentence, shared
    return best


# ---------- 4. summaries ----------

def only_findings(old):
    """The rule of the last lesson: keep every line that starts with "Finding:"."""
    return "\n".join([HEAD] + list(found_in(old).values()))


def by_hand(name):
    """A summary writer that always hands in one of our texts."""
    return lambda old: HEAD + "\n" + QUIZ["summaries"][name]


def keep_newest(n):
    """A summary with a length limit: the newest n lines that the user or the agent wrote."""
    def write(old):
        lines = [line for m in old for b in m["content"] if b["type"] == "text" for line in b["text"].split("\n")]
        lines = [line for line in lines if line != HEAD and not line.startswith("Next I read")]
        return "\n".join([HEAD] + lines[-n:])
    return write


def cut_off(n):
    """A summary that ran into its length limit: the first n lines, and then nothing."""
    def write(old):
        lines = keep_newest(10**6)(old).split("\n")[1:]
        return "\n".join([HEAD] + lines[:n])
    return write


# ---------- 5. working versions of what the lesson builds ----------

def grade(answer, fact):
    if answer == UNKNOWN:
        return "lost"
    return "kept" if any(text in answer for text in fact["accept"]) else "wrong"


def quiz(messages, facts=FACTS):
    return {fact["id"]: grade(ask(messages, fact["question"]), fact) for fact in facts}


def usable(fact, before=CONVERSATION, nothing=ONLY_TASK):
    return quiz(before, [fact])[fact["id"]] == "kept" and quiz(nothing, [fact])[fact["id"]] != "kept"


def verdict(results, facts=FACTS):
    broken = [f["id"] for f in facts if f["must"] and results[f["id"]] != "kept"]
    return (not broken, broken)


def with_user_words(writer):
    """The user's sentences are copied by code. Only the rest is left to the writer."""
    def write(old):
        said = [b["text"] for m in old if m["role"] == "user" for b in m["content"]
                if b["type"] == "text" and not b["text"].startswith(HEAD)]
        return writer(old) + "\n" + "\n".join([QUIZ["said_head"]] + said)
    return write


def for_free(before, facts=FACTS, keep=KEEP):
    """The facts that the task and the newest messages answer without any summary."""
    alone = before[:1] + before[safe_cut(before, keep):]
    return [name for name, result in quiz(alone, facts).items() if result == "kept"]


def replay(writer, conversation=CONVERSATION, limit=1400):
    """Send the conversation turn by turn and compact over the limit. Returns (turn, window) after each compaction."""
    window, out = conversation[:1], []
    for turn in range(1, len(conversation) // 2 + 1):
        window = window + conversation[2 * turn - 1:2 * turn + 1]
        if request_tokens(window) > limit:
            window = compact(window, writer)
            out.append((turn, window))
    return out


def said_by(turn, facts=FACTS):
    """The facts that had been said, in full, by this turn. The two findings are in the logs of jobs 1 and 5."""
    first = {"timeout": 1, "key": 5}
    return [f for f in facts if max([t for t, _, _ in f["said"]] or [first[f["id"]]]) <= turn]
