"""A sampler with every common dial, and a very small word model to turn them on.

    write(["the"], 12)                                   # greedy, no dials: it runs into a loop
    write(["the"], 12, {"frequency": 1})                 # one request with its own settings
    write(["the"], 12, {"temperature": 1, "seed": 7})    # and its own dice

The model counts which word follows which in TEXT. Its score for a word is log(count + 0.1), rounded to two decimals.
Scores are dictionaries {word: score}. A word that was cut has the score minus infinity.
The order of the stages is Hugging Face's: penalties, temperature, top-k, top-p, min-p, then the pick.
Used by the lesson "Sampling in depth". Standard library only. widgets/sampling-in-depth.js holds a JavaScript copy.
"""
import math

TEXT = ("the server is down . the team restarts the server . the server is up . the log is full . "
        "the disk is full . the team clears the disk . the server is fine .").split()
WORDS = sorted(set(TEXT))                                # 13 words, the full stop is one of them
CUT = -math.inf
OFF = {"repetition": 1, "frequency": 0, "presence": 0, "temperature": 0, "top_k": 0, "top_p": 1, "min_p": 0, "seed": 0}


def next_scores(history):
    """The model: one score per word, for the word after the last one."""
    pairs = list(zip(TEXT, TEXT[1:]))
    return {w: round(math.log(pairs.count((history[-1], w)) + 0.1), 2) for w in WORDS}


def softmax(scores):
    top = max(scores.values())
    exps = {w: math.exp(s - top) for w, s in scores.items()}
    total = sum(exps.values())
    return {w: e / total for w, e in exps.items()}


def dice(seed):
    """A repeatable source of random numbers between 0 and 1."""
    state = seed % 2147483646 + 1

    def roll():
        nonlocal state
        state = state * 48271 % 2147483647
        return state / 2147483647

    for _ in range(5):                                   # the first rolls of small seeds look alike
        roll()
    return roll


# ---------- the stages: scores in, scores out ----------

def repetition_penalty(scores, seen, penalty):
    return {w: (s / penalty if s > 0 else s * penalty) if w in seen else s for w, s in scores.items()}


def count_penalties(scores, written, frequency=0, presence=0):
    return {w: s - frequency * written.count(w) - presence * (w in written) for w, s in scores.items()}


def with_temperature(scores, temperature):
    return {w: s / temperature for w, s in scores.items()}


def keep_only(scores, keep):
    return {w: s if w in keep else CUT for w, s in scores.items()}


def ranked(scores):
    return sorted(scores, key=scores.get, reverse=True)


def top_k(scores, k):
    return keep_only(scores, ranked(scores)[:k]) if k else scores


def top_p(scores, p):
    if p >= 1:
        return scores
    probs, keep, total = softmax(scores), [], 0
    for w in ranked(scores):
        keep.append(w)
        total += probs[w]
        if total >= p:
            break
    return keep_only(scores, keep)


def min_p(scores, m):
    if m <= 0:
        return scores
    bar = max(scores.values()) + math.log(m)
    return {w: s if s >= bar else CUT for w, s in scores.items()}


# ---------- one request ----------

def pick(scores, r):
    """The word in whose slice of the line from 0 to 1 the number r falls."""
    edge = 0
    for w, p in softmax(scores).items():
        edge += p
        if r < edge:
            return w
    return ranked(scores)[0]                             # r fell into the rounding gap at the very end


def choose(prompt, written, settings, roll):
    """One new word. `roll` is only called when there is something to roll for."""
    s = next_scores(prompt + written)
    s = repetition_penalty(s, prompt + written, settings["repetition"])
    s = count_penalties(s, written, settings["frequency"], settings["presence"])
    if settings["temperature"] == 0:
        return ranked(s)[0]
    s = with_temperature(s, settings["temperature"])
    s = min_p(top_p(top_k(s, settings["top_k"]), settings["top_p"]), settings["min_p"])
    return pick(s, roll())


def write(prompt, n, settings=None):
    """A whole request: its own settings, its own dice, its own history."""
    settings = {**OFF, **(settings or {})}
    roll, written = dice(settings["seed"]), []
    for _ in range(n):
        written.append(choose(prompt, written, settings, roll))
    return " ".join(written)


def show(scores, title="", top=5):
    """The best words with their scores and probabilities."""
    probs = softmax(scores)
    print(title + "  " + ", ".join(f"{w} {scores[w]:.2f} ({probs[w]:.0%})" for w in ranked(scores)[:top] if scores[w] > CUT))
