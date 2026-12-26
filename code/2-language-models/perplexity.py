"""Perplexity: how many equally likely choices is a model as unsure as?

Run:  python perplexity.py      (a few seconds)

Needs only the Python standard library, code/_lib/names_lab.py and code/_lib/name_net.py from this repository.

The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, 6 to 9 in Go deeper:
  1. by hand: three colours       4. tested on its own names      7. the floor: the program that made the names
  2. every model of this module   5. better number, worse names   8. is the difference real?
  3. two workers, one number      6. letter by letter             9. the same model, bigger tokens

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from name_net import examples, forward, net_loss, new_net, train
from names_lab import (ENDS, HELD, MIDDLES, STARTS, TRAIN, VOWELS, count_table, dice, follows, make_names, mean_loss, mixed,
                       next_probs, write_name)


def close(got, want, within=0.006):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. By hand
def perplexity(probs):
    return math.exp(sum(-math.log(p) for p in probs) / len(probs))


even, biased = perplexity([1 / 3] * 5), perplexity([0.8, 0.8, 0.8, 0.8, 0.1])
print(f"1. even {even:.3f}   biased {biased:.3f}   as a root {(1 / math.prod([0.8, 0.8, 0.8, 0.8, 0.1])) ** (1 / 5):.3f}")
close(even, 3), close(biased, 1.894, 0.001), close(perplexity([0.8] * 4), 1.25)
close(perplexity([1 / 2, 1 / 8]), 4)

# 2. Every model of this module
tables = {back: count_table(TRAIN, back) for back in (0, 1, 2, 3)}
best = {0: 0.01, 1: 0.01, 2: 0.05, 3: 0.1}


def given(back, add, names):
    """The probability that the table gave to each symbol that came."""
    return [next_probs(tables[back], before, add)[after] for name in names for before, after in follows(name, back)]


scores = {back: perplexity(given(back, best[back], HELD)) for back in tables}
net = train(new_net(), examples(TRAIN))
scores["net"] = math.exp(net_loss(net, examples(HELD)))
print("2.", {k: round(v, 2) for k, v in scores.items()}, " bigram with add one:", round(perplexity(given(1, 1, HELD)), 2))
for key, want in ((0, 15.50), (1, 7.18), (2, 6.45), (3, 8.00), ("net", 5.92)):
    close(scores[key], want)
close(perplexity(given(1, 1, HELD)), 7.48), close(math.exp(math.log(20)), 20)
assert len(given(2, 0.05, HELD)) == 1402

# 3. Two workers
short, long = [n for n in HELD if len(n) <= 5], [n for n in HELD if len(n) > 5]
a, b = given(2, 0.05, short), given(2, 0.05, long)
right = math.exp((len(a) * math.log(perplexity(a)) + len(b) * math.log(perplexity(b))) / (len(a) + len(b)))
print(f"3. short {perplexity(a):.2f} ({len(a)})   long {perplexity(b):.2f} ({len(b)})   plain average {(perplexity(a) + perplexity(b)) / 2:.2f}   right {right:.2f}")
assert (len(short), len(long), len(a), len(b)) == (84, 116, 465, 937)
close(perplexity(a), 7.23), close(perplexity(b), 6.10), close((perplexity(a) + perplexity(b)) / 2, 6.66), close(right, scores[2], 1e-9)
each = [perplexity(given(2, 0.05, [name])) for name in HELD]
print(f"   average of 200 perplexities, one for each name: {sum(each) / 200:.2f}")
close(sum(each) / 200, 6.92)

# 4. Tested on its own names
own = perplexity(given(3, 0, TRAIN))
print(f"4. three back, nothing added, on its own names: {own:.2f}")
close(own, 4.18)

# 5. A better number, worse names
for add, want, rule in ((0.1, 8.00, 0.369), (0.001, 11.99, 0.006)):
    roll = dice(1)
    names = [write_name(tables[3], roll, 3, add) for _ in range(1000)]
    broken = sum(map(mixed, names)) / 1000
    print(f"5. add {add}: perplexity {perplexity(given(3, add, HELD)):.2f}   rule broken {broken:.1%}   {names[:5]}")
    close(perplexity(given(3, add, HELD)), want), close(broken, rule, 0.0011)

# 6. Letter by letter
places = {}
for name in HELD:
    for i, (before, after) in enumerate(follows(name, 2)):
        places.setdefault(i, []).append(next_probs(tables[2], before, 0.05)[after])
by_place = {i: round(perplexity(p), 1) for i, p in places.items() if len(p) >= 100}
print("6. by place:", by_place)
assert by_place == {0: 16.7, 1: 5.7, 2: 9.7, 3: 4.2, 4: 6.6, 5: 4.6, 6: 4.4}


# 7. The floor
def chance(name):
    """The probability that one draw of the name program gives this name."""
    def rest(text, vowels, syllables):
        if syllables == 0:
            return ENDS.count(text) / len(ENDS)
        return sum(1 / len(MIDDLES) * 1 / len(vowels) * rest(text[len(m) + 1:], vowels, syllables - 1)
                   for m in MIDDLES if text.startswith(m) and text[len(m):len(m) + 1] in vowels)
    total = 0
    for vowels in VOWELS.values():
        for start, p in [("", 0.15)] + [(s, 0.85 / len(STARTS)) for s in STARTS]:
            after = name[len(start):]
            if name.startswith(start) and after[:1] in vowels:
                total += 0.5 * p * 1 / len(vowels) * (0.6 * rest(after[1:], vowels, 1) + 0.4 * rest(after[1:], vowels, 2))
    return total


def floor(names):
    return math.exp(-sum(math.log(chance(name)) for name in names) / sum(len(name) + 1 for name in names))


more = make_names(6000)[1000:]
print(f"7. floor: held-out {floor(HELD):.2f}   training names {floor(TRAIN):.2f}   5,000 more names {floor(more):.2f}   network on those {math.exp(net_loss(net, examples(more))):.2f}")
close(floor(HELD), 4.86), close(floor(TRAIN), 4.80), close(floor(more), 4.80), close(math.exp(net_loss(net, examples(more))), 5.92)
assert own < floor(TRAIN)

# 8. Is the difference real?
table_cost = [sum(-math.log(p) for p in given(2, 0.05, [name])) for name in HELD]
net_cost = [sum(-math.log(forward(net, c)[2][y]) for c, y in examples([name])) for name in HELD]
letters = [len(name) + 1 for name in HELD]
roll, ratios = dice(1), []
for _ in range(1000):
    ids = [int(roll() * 200) for _ in range(200)]
    ratios.append(math.exp(sum(table_cost[i] - net_cost[i] for i in ids) / sum(letters[i] for i in ids)))
ratios.sort()
ratio = scores[2] / scores["net"]
print(f"8. table / network {ratio:.3f}, 95% between {ratios[25]:.3f} and {ratios[974]:.3f}; network better on {sum(n < t for n, t in zip(net_cost, table_cost))} of 200 names")
close(ratio, 1.090, 0.001), close(ratios[25], 1.055, 0.001), close(ratios[974], 1.128, 0.001)
assert sum(n < t for n, t in zip(net_cost, table_cost)) == 117

# 9. The same model, bigger tokens
total, pairs = sum(table_cost), sum(math.ceil(n / 2) for n in letters)
print(f"9. per letter {math.exp(total / 1402):.2f}   per chunk of two {math.exp(total / pairs):.2f} ({pairs} chunks)   bits for each symbol {total / 1402 / math.log(2):.2f}")
close(math.exp(total / pairs), 32.17), close(total / 1402 / math.log(2), 2.69)
assert pairs == 753
print("All numbers of the lesson hold.")
