"""Training against inference: the two lives of a model, measured.

Run:  python training-vs-inference.py
Needs only the Python standard library.

A model has two lives. Training reads data and changes the model's numbers.
Inference uses the finished numbers to answer, and changes none of them.
This script does both to a next-word count model, saves the model to a file
in between, and then trains a one-number model by nudging, which is how a
neural network is trained.
"""

import copy
import json
import os
import random
import tempfile
import time

# ---------------------------------------------------------------------------
# The count model. A model is plain data: {"context": 1, "table": {...}}.
# table["the"] == {"cat": 2, "mat": 1} means: after "the", "cat" came twice.
# ---------------------------------------------------------------------------


def split_words(text):
    """Lower-case words, with punctuation at either end removed."""
    stripped = (w.strip(".,;:!?\"'()[]") for w in text.lower().split())
    return [w for w in stripped if w]


def train(text, context=1):
    """Training: read the text once and count which word follows each context."""
    words = split_words(text)
    table = {}
    for i in range(context, len(words)):
        key = " ".join(words[i - context:i])
        row = table.setdefault(key, {})
        row[words[i]] = row.get(words[i], 0) + 1   # the only line that writes a number
    return {"context": context, "table": table}


def next_probs(model, words):
    """Inference: look up one row and turn its counts into probabilities. Writes nothing."""
    key = " ".join(words[-model["context"]:])
    row = model["table"].get(key, {})
    total = sum(row.values())
    return {w: n / total for w, n in sorted(row.items(), key=lambda kv: -kv[1])}


def generate(model, words, n, seed=0):
    """The generate loop: predict, pick one word by its probability, add it, repeat."""
    rng = random.Random(seed)
    out = list(words)
    for _ in range(n):
        probs = next_probs(model, out)
        if not probs:
            break   # nothing ever followed this word in training
        out.append(rng.choices(list(probs), weights=list(probs.values()))[0])
    return out


def count_changes(old, new):
    """The instrument of this lesson: how many numbers differ between two models?"""
    changed = 0
    for context, row in new["table"].items():
        old_row = old["table"].get(context, {})
        for word, count in row.items():
            if old_row.get(word, 0) != count:
                changed += 1
    return changed


TEXT = ("the cat sat on the mat. the cat ate the fish. "
        "the dog sat on the rug. the dog ate the bone.")

# ---------------------------------------------------------------------------
# Life one: training writes the numbers.
# ---------------------------------------------------------------------------

empty = {"context": 1, "table": {}}
model = train(TEXT)
print("1. Training")
for context, row in model["table"].items():
    print(f"   {context:>5} -> {row}")
print("   numbers changed by training:", count_changes(empty, model))
assert count_changes(empty, model) == 16
assert sum(sum(row.values()) for row in model["table"].values()) == 21   # 22 words, 21 additions
assert next_probs(model, ["the"])["cat"] == 0.25                          # 2 out of 8

# ---------------------------------------------------------------------------
# The file in between: the saved numbers are the model.
# ---------------------------------------------------------------------------

path = os.path.join(tempfile.gettempdir(), "model.json")
with open(path, "w") as f:
    json.dump(model, f)
size = os.path.getsize(path)
del model                                   # only the file is left
with open(path) as f:
    loaded = json.load(f)
os.remove(path)
print(f"\n2. Frozen: {size} bytes of JSON, from {len(TEXT)} bytes of text")
assert size == 267
assert loaded == train(TEXT)                # the file holds everything the model is

# ---------------------------------------------------------------------------
# Life two: inference reads the numbers and changes none.
# ---------------------------------------------------------------------------

frozen = copy.deepcopy(loaded)
outputs = [generate(loaded, ["the"], 6, seed=seed) for seed in range(1000)]
different = len({tuple(o) for o in outputs})
print("\n3. Inference")
print("   one answer:", " ".join(outputs[1]))
print(f"   1,000 calls gave {different} different answers and changed "
      f"{count_changes(frozen, loaded)} numbers")
assert count_changes(frozen, loaded) == 0
assert different > 1                        # the variety comes from the seed, not from learning

# Cost: training grows with the text. One inference call does not.
print(f"\n   {'words read':>10} {'train time':>11} {'model file':>11} {'one call':>10}")
sizes = []
for copies in (5000, 10000, 20000):
    big_text = " ".join([TEXT] * copies)
    t0 = time.perf_counter()
    big = train(big_text)
    train_s = time.perf_counter() - t0
    t0 = time.perf_counter()
    for _ in range(20000):
        next_probs(big, ["the"])
    call_s = (time.perf_counter() - t0) / 20000
    sizes.append(len(json.dumps(big)))
    print(f"   {copies * 22:>10,} {train_s * 1000:>8.0f} ms {sizes[-1]:>5} bytes {call_s * 1e6:>7.2f} µs")
print(f"   the last training run took as long as about {train_s / max(call_s, 1e-9):,.0f} inference calls")
assert max(sizes) < 400                     # four times the text, almost the same file
assert train_s > call_s                     # one training run costs far more than one call

# ---------------------------------------------------------------------------
# Chatting is not training. Retraining is.
# ---------------------------------------------------------------------------

NEWS = "the fox sat on the box."            # written after the model was frozen
prompt = ["the", "fox", "sat", "on", "the", "box", "the", "fox"]
reply = generate(loaded, prompt, 4, seed=0)
new_model = train(TEXT + " " + NEWS)
print("\n4. Something new: the fox")
print("   told in the prompt, the model adds:", reply[len(prompt):],
      "and", count_changes(frozen, loaded), "numbers changed")
print("   retrained, it says after 'fox':", next_probs(new_model, ["fox"]),
      "and", count_changes(loaded, new_model), "numbers changed")
assert reply == prompt                      # nothing to add: there is no row for "fox"
assert next_probs(loaded, ["fox"]) == {}    # the old model is untouched
assert next_probs(new_model, ["fox"]) == {"sat": 1.0}
assert count_changes(loaded, new_model) == 6

# ---------------------------------------------------------------------------
# Fine-tuning in miniature: keep the numbers, go on training on new text.
# ---------------------------------------------------------------------------


def continue_training(model, text):
    """Add the counts from new text to a model that already has counts."""
    for context, row in train(text)["table"].items():
        old_row = model["table"].setdefault(context, {})
        for word, count in row.items():
            old_row[word] = old_row.get(word, 0) + count
    return model


MORE = "the server ate the memory. the server sat on the rack. the server ate the disk. "
tuned = continue_training(copy.deepcopy(loaded), MORE)
before, after = next_probs(loaded, ["the"])["cat"], next_probs(tuned, ["the"])["cat"]
print(f"\n5. Fine-tuned on servers: P(cat after the) went from {before:.3f} to {after:.3f},")
print("   and the count for the -> cat is still", tuned["table"]["the"]["cat"])
assert tuned["table"]["the"]["cat"] == 2    # nobody touched this number
assert round(after, 3) == 0.143             # 2 out of 14 now, not 2 out of 8

# ---------------------------------------------------------------------------
# The neural version, with one number. The model predicts w * x.
# Training nudges w so that the predictions get less wrong.
# ---------------------------------------------------------------------------

data = [(1, 3), (2, 6), (3, 9)]             # the hidden rule is y = 3 * x


def train_step(w, x, y, step_size):
    prediction = w * x
    error = prediction - y                  # positive means too high
    return w - step_size * error * x        # move against the error


def average_error(w):
    return sum(abs(w * x - y) for x, y in data) / len(data)


def run(step_size, passes):
    w = 0.0
    errors = [average_error(w)]
    for _ in range(passes):
        for x, y in data:
            w = train_step(w, x, y, step_size)
        errors.append(average_error(w))
    return w, errors


w, errors = run(step_size=0.1, passes=3)
print("\n6. One number, nudged")
print("   step size 0.1: average error", ", ".join(f"{e:.4f}" for e in errors), f"-> w = {w:.4f}")
assert errors == sorted(errors, reverse=True) and abs(w - 3) < 0.01   # the error only goes down
print("   inference on x = 10:", round(w * 10, 4), "(w is used, not changed)")

# A step that is too big: every nudge overshoots, and the error grows.
w_bad, errors_bad = run(step_size=0.5, passes=8)
print("   step size 0.5: average error", ", ".join(f"{e:.2f}" for e in errors_bad))
assert errors_bad == sorted(errors_bad) and errors_bad[-1] > 500       # the error only goes up

# Why: each step multiplies the distance from 3 by (1 - step * x * x).
for step, want in ((0.1, 0.054), (0.5, 1.75)):
    factor = 1.0
    for x, _ in data:
        factor *= 1 - step * x * x
    assert abs(factor - want) < 1e-9
print("   one pass multiplies the error by 0.054 at step 0.1, and by 1.75 at step 0.5")

print("\nAll checks passed.")
