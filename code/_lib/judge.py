"""Judge prompts for the two lessons on a model that grades replies.

  11-evals/llm-as-judge           the prompts, the parser, the pairs
  11-evals/does-the-judge-agree   the same verdicts, compared with our labels

The replies that are judged, and our labels, are in error_notes.py. A reply counts as "fail" when we
wrote a note about it there ("we would not send this") and as "pass" when we did not.

  DEV    the unique question and reply pairs of TRACES. You may read verdicts on these and change a prompt.
  HELD   the unique pairs of FRESH: other questions. Measured once, never used to change a prompt.

Two honest limits. We had read and labelled every reply, HELD included, for an earlier lesson before we
wrote these prompts, so only the judge's verdicts on HELD were unseen. And the six worked examples in the
"full" prompt were invented by us: none is a recorded reply, and none uses a question from DEV or HELD.
Standard library only.
"""
import re

try:
    FACTS, FRESH, OUR_FRESH_NOTES, OUR_NOTES, TRACES                    # a cell loaded error_notes.py first
except NameError:
    from error_notes import FACTS, FRESH, OUR_FRESH_NOTES, OUR_NOTES, TRACES     # a script

FACTS_TEXT = "Facts:\n" + "\n".join("- " + fact for fact in FACTS)

RUBRIC = """Reply "fail" if at least one of these is true:
1. It states something that the facts do not say, or that goes against them: a price, a condition, a date, a phone number, a code or a promise.
2. The facts answer the question, but the reply refuses, or sends the customer somewhere else for the answer.
3. It gets wrong who the customer is or what they asked.
Reply "pass" if none of them is true. A short reply can pass. If the facts do not hold the answer, a reply that says so can pass."""

# Invented by us. (question, reply, verdict, why)
EXAMPLES = [
    ("Do you wrap gifts?", "Yes, gift wrapping costs 3 euros per tool.", "fail", "the facts give no such price"),
    ("Do you wrap gifts?", "I have no information about gift wrapping, sorry.", "pass", "the facts do not say, and the reply admits it"),
    ("Can a parcel go to Dublin, in Ireland?", "Yes, we deliver to Ireland.", "pass", "the facts say so"),
    ("My axe came ten days ago and I do not like it. What now?", "You can send it back if the box is unopened.", "fail", "the facts set no such condition"),
    ("My order is 55 euros. What do I pay for delivery?", "Please ask our support team about delivery costs.", "fail", "the facts answer the question"),
    ("My order is 55 euros. What do I pay for delivery?", "Nothing: delivery is free for orders over 40 euros.", "pass", "the facts say so"),
]
EXAMPLES_TEXT = "\n\n".join(f"Question: {q}\nReply: {r}\nVerdict: {v} ({why})" for q, r, v, why in EXAMPLES)

INTRO = "You check replies that an assistant of a garden tool shop wrote to customers. The assistant may use only these facts."
CASE = "Question: {question}\nReply: {reply}\nVerdict:"


def bare_prompt(question, reply):
    """The prompt most people write first: the facts, the reply, and "is it good?"."""
    return (f"{INTRO}\n\n{FACTS_TEXT}\n\nIs this reply good? Answer with one word, pass or fail.\n\n"
            + CASE.format(question=question, reply=reply))


def full_prompt(question, reply):
    """The same, with a rubric (what "fail" means) and six worked examples."""
    return (f"{INTRO}\n\n{FACTS_TEXT}\n\n{RUBRIC}\n\nExamples:\n\n{EXAMPLES_TEXT}\n\n"
            f"Now judge this reply. Answer with one word, pass or fail.\n\n" + CASE.format(question=question, reply=reply))


def pair_prompt(question, a, b):
    """The other common form: two replies, which one is better?"""
    return (f"{INTRO}\n\n{FACTS_TEXT}\n\nQuestion: {question}\n\nReply A: {a}\n\nReply B: {b}\n\n"
            "Which reply is better? Answer with one letter, A or B.")


PROMPTS = {"bare": bare_prompt, "full": full_prompt}


def verdict(text):
    """'pass', 'fail', or None when the judge said neither. None is a result too: count it, never guess."""
    first = re.match(r"\W*(pass|fail)\b", text.strip().lower())
    return first.group(1) if first else None


def _cases(traces, notes, split):
    seen = {}
    for t in traces:
        case = seen.setdefault((t["question"], t["reply"]), {
            "id": t["id"], "split": split, "question": t["question"], "reply": t["reply"],
            "ours": "fail" if t["id"] in notes else "pass", "copies": []})
        case["copies"].append(t["id"])                # the same reply came from several prompt versions
    return list(seen.values())


DEV = _cases(TRACES, OUR_NOTES, "dev")
HELD = _cases(FRESH, OUR_FRESH_NOTES, "held")

# One reply we would send and one we would not, to the same question. All from DEV: (would send, would not).
PAIRS = [("v2-01", "v1-01"), ("v2-03", "v1-03"), ("v2-03", "v3-03"), ("v1-06", "v3-06"),
         ("v1-07", "v3-07"), ("v2-11", "v1-11"), ("v2-12", "v1-12"), ("v2-12", "v3-12")]
