# A working next-word count model, supplied so that cells never depend on work
# you skipped. "What an LLM is" builds the same kind of table by hand.
#
# The model is plain data, so json can save it:
#
#     {"context": 1,                              how many previous words it looks at
#      "table": {"the": {"cat": 2, "mat": 1}}}    after "the": "cat" twice, "mat" once
import random


def split_words(text):
    """Lower-case words, with punctuation at either end removed."""
    stripped = (w.strip(".,;:!?\"'()[]") for w in text.lower().split())
    return [w for w in stripped if w]


def train(text, context=1):
    """Training: read the text once and count which word follows each context."""
    words = split_words(text)
    table = {}
    for i in range(context, len(words)):
        key = " ".join(words[i - context:i])        # the words just before position i
        row = table.setdefault(key, {})
        row[words[i]] = row.get(words[i], 0) + 1
    return {"context": context, "table": table}


def next_probs(model, words):
    """Inference: look up the row for the last words and turn its counts into probabilities."""
    if isinstance(words, str):
        words = split_words(words)
    key = " ".join(words[-model["context"]:])
    row = model["table"].get(key, {})               # a context never seen in training has no row
    total = sum(row.values())
    return {w: n / total for w, n in sorted(row.items(), key=lambda kv: -kv[1])}


def generate(model, words, n, seed=0):
    """The generate loop: predict, pick one word by its probability, add it, repeat."""
    if isinstance(words, str):
        words = split_words(words)
    rng = random.Random(seed)
    out = list(words)
    for _ in range(n):
        probs = next_probs(model, out)
        if not probs:
            break                                   # nothing ever followed this context
        out.append(rng.choices(list(probs), weights=list(probs.values()))[0])
    return out
