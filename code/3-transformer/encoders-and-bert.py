"""Encoders: BERT and masked language models. Every number of the lesson.

    python3 code/3-transformer/encoders-and-bert.py            about 25 seconds: uses the finished weights
    python3 code/3-transformer/encoders-and-bert.py --train    trains both models again first, about 25 seconds more

Standard library only. The names come from code/_lib/names_lab.py, a small program. The model is code/_lib/blank_model.py.
"""
import copy
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import blank_model as B
from blank_weights import BOTH, LEFT
from name_net import examples, forward, new_net, train
from names_lab import HELD, SYMBOLS, TRAIN, dice, mixed

DATA, TEST = B.blanks(TRAIN), B.blanks(HELD)
VOWELS = "aeiou"


def near(got, want, room=0.006):
    assert abs(got - want) <= room, f"the lesson says {want}, this run gives {got:.4f}"
    return got


def top(p, n=5):
    return ", ".join(f"{SYMBOLS[i]} {p[i]:.0%}" for i in sorted(range(20), key=lambda i: -p[i])[:n])


def say(model, text, side):
    ids = B.to_tokens(text)
    return B.fill(model, ids, ids.index(B.MASK), side)


if "--train" in sys.argv:
    print("0. Training, 20,000 blanks each")
    for side, finished in (("both", BOTH), ("left", LEFT)):
        model = B.new_model()
        losses = B.train_blanks(model, DATA, 20000, side)
        same = sum(a == b for a, b in zip(B.pack(model).split(), B.pack(finished).split()))
        print(f"   {side}: loss of each tenth {[round(v, 2) for v in losses]}, {same} of {B.size_of(model)} weights as in blank_weights.py")
        near(B.grade(model, TEST, side)[1], {"both": 3.15, "left": 5.80}[side], 0.1)

print("1. The two models")
print(f"   {B.size_of(BOTH)} numbers each, {len(DATA)} blanks to learn from, {len(TEST)} to grade")
assert (B.size_of(BOTH), len(DATA), len(TEST)) == (566, 4863, 1202)
for text in ("n_len", "n_lan", "_ilen", "ni_en"):
    print(f"   {text}: both sides {top(say(BOTH, text, 'both'))}   |   left {top(say(LEFT, text, 'left'))}")
ids = B.to_tokens("n_len")
for side, model in (("both", BOTH), ("left", LEFT)):
    places, _, heads, _ = B.look(model, ids, 2, side)
    print(f"   {side}: places {places}, shares", [[round(s, 2) for s in h[3]] for h in heads])

print("2. Held-out blanks")
vowels = [e for e in TEST if SYMBOLS[e[2]] in VOWELS]
first = [e for e in vowels if not any(SYMBOLS[t] in VOWELS for t in e[0][1:e[1]])]
for label, data, want in (("all", TEST, ((.478, 3.15), (.287, 5.80))), ("vowels", vowels, None), ("first vowel of the name", first, None)):
    for n, (side, model) in enumerate((("both", BOTH), ("left", LEFT))):
        share, value = B.grade(model, data, side)
        if want:
            near(share, want[n][0]), near(value, want[n][1])
        print(f"   {label:<24} {len(data):>4} blanks, {side:<4}: right {share:.1%}, perplexity {value:.2f}")
print(f"   the both-sides model with the right side hidden: {B.grade(BOTH, TEST, 'left')}")

print("3. One blank, learned four times")
model = B.new_model()
example = (B.to_tokens("n_len"), 2, SYMBOLS.index("i"))
print("  ", [round(B.learn(model, *example, "both", 0.1), 3) for _ in range(4)])

print("4. Experiment 1: the answer left in place")
open_book = [(ids[:i] + [answer] + ids[i + 1:], i, answer) for ids, i, answer in DATA]
cheat = B.new_model()
losses = B.train_blanks(cheat, open_book, 1000, "both")
print("   loss of each tenth:", [round(v, 2) for v in losses])
print(f"   answer in place: {B.grade(cheat, [(ids[:i] + [a] + ids[i + 1:], i, a) for ids, i, a in TEST], 'both')}, real blanks: {B.grade(cheat, TEST, 'both')}")

print("5. Experiment 2: all vowels blank, 5 times for each of the 200 names")


def draw(p, roll):
    r, edge = roll(), 0
    for i, v in enumerate(p):
        edge += v
        if r < edge:
            return i
    return p.index(max(p))


def write_vowels(name, roll, one_by_one):
    ids = B.to_tokens(name)
    places = [i for i, t in enumerate(ids) if SYMBOLS[t] in VOWELS]
    for i in places:
        ids[i] = B.MASK
    seen = ids[:]
    for i in places:
        ids[i] = draw(B.fill(BOTH, ids if one_by_one else seen, i), roll)
    return "".join(SYMBOLS[t] for t in ids[1:-1])


for one_by_one, want in ((False, .440), (True, .027)):
    roll = dice(1)
    made = [write_vowels(name, roll, one_by_one) for name in HELD for _ in range(5)]
    print(f"   {'one by one' if one_by_one else 'all at once'}: {near(sum(map(mixed, made)) / 1000, want, .015):.1%} mix the vowels", made[:20:5])
print("   n_l_n, both blanks at once:", top(say(BOTH, "n_l_n", "both")))

print("6. The left-to-right network of module 2 as a blank filler")
net = train(new_net(), examples(TRAIN))


def score(name):
    return sum(math.log(forward(net, context)[2][answer]) for context, answer in examples([name]))


right = right_vowels = passes = 0
for name in HELD:
    for k, letter in enumerate(name):
        tries = [name[:k] + s + name[k + 1:] for s in SYMBOLS[1:]]
        ok = max(tries, key=score)[k] == letter
        right, right_vowels, passes = right + ok, right_vowels + ok * (letter in VOWELS), passes + len(tries) * (len(name) + 1)
glance = sum(max(range(20), key=lambda i: forward(net, context)[2][i]) == answer for context, answer in examples(HELD) if answer)
print(f"   only the letters before: {glance / 1202:.1%} right. Every one of 19 letters tried: {near(right / 1202, .429, .01):.1%} right "
      f"(vowels {right_vowels / len(vowels):.1%}), {passes / 1202:.0f} predictions for each blank")

print("7. BERT's way to hide: 15%, then 80 / 10 / 10")


def hide(ids, roll):
    seen, answers = ids[:], [None] * len(ids)
    for i in range(1, len(ids) - 1):
        if roll() < 0.15:
            answers[i] = ids[i]
            r = roll()
            seen[i] = B.MASK if r < 0.8 else 1 + int(roll() * 19) if r < 0.9 else ids[i]
    return seen, answers


roll, asked, masked, same = dice(4), 0, 0, 0
for name in TRAIN * 5:
    ids = B.to_tokens(name)
    seen, answers = hide(ids, roll)
    for a, s in zip(answers, seen):
        if a is not None:
            asked, masked, same = asked + 1, masked + (s == B.MASK), same + (s == a)
print(f"   {asked} of {5 * len(DATA)} letters asked ({asked / 5 / len(DATA):.1%}), {masked / asked:.1%} of them hidden, {same / asked:.1%} unchanged")
