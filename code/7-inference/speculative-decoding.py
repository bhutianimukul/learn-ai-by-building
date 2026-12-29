"""Speculative decoding: a draft model guesses, the target checks several guesses in one pass, the probabilities stay exact.

Run:  python speculative-decoding.py

No key needed, nothing is sent anywhere. Standard library only. Both models are count tables of made-up names
(code/_lib/draft_verify.py). Passes are counted, time is calculated from a stated price per guess.

  1. the rule on three words, exactly
  2. rounds of real guesses
  3. the shares after ".mi", right and wrong
  4. how fast, for several numbers of guesses
  5. the worst draft model: same names, no speed
  6. the best number of guesses, and the bill
  7. guessing by copying
  8. reading a server's numbers
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import draft_verify
from draft_verify import accept_chance, draft_probs, leftover, one_round, pick, plain, speculate, target_probs
from names_lab import SYMBOLS, dice, mixed
from two_phases import arithmetic_ms, pass_ms, reading_ms

print("1. three words")
p, q = {"cat": 0.5, "dog": 0.3, "bird": 0.2}, {"cat": 0.7, "dog": 0.2, "bird": 0.1}
kept = {x: q[x] * accept_chance(p, q, x) for x in p}
refused = 1 - sum(kept.values())
total = {x: kept[x] + refused * leftover(p, q)[x] for x in p}
print("   kept", {x: round(v, 2) for x, v in kept.items()}, " refused", round(refused, 2), " total", {x: round(v, 2) for x, v in total.items()})
assert all(abs(total[x] - p[x]) < 1e-9 for x in p) and abs(refused - 0.2) < 1e-9

print("2. six passes")
roll, text = dice(1), "."
for _ in range(6):
    text += one_round(text, 4, roll)
print("  ", text)
assert text == ".lavothor.fam"

print("3. the first letter after '.mi', 8,000 times")


def shares():
    roll = dice(3)
    first = [one_round(".mi", 1, roll)[0] for _ in range(8000)]
    return {x: round(first.count(x) / 8000, 2) for x in "ndr"}


right = shares()
draft_verify.leftover = lambda p, q: p                   # the colleague's repair
wrong = shares()
draft_verify.leftover = leftover
wanted = {x: round(target_probs(".mi")[x], 2) for x in "ndr"}
print("   target", wanted, " right", right, " drawn from p", wrong)
assert wanted == {"n": 0.5, "d": 0.2, "r": 0.2} and right == {"n": 0.49, "d": 0.2, "r": 0.2} and wrong == {"n": 0.46, "d": 0.15, "r": 0.27}
assert (round(draft_probs(".mi")["r"], 2), round(draft_probs(".mi")["d"], 2)) == (0.16, 0.04)

print("4. speed")
table = {}
for k in (1, 2, 4, 8):
    text, rounds = speculate(".", 3000, k, dice(1))
    each = len(text) / rounds
    table[k] = (round(each, 2), round(each / (1 + 0.05 * k), 2), round(each / (1 + 0.3 * k), 2))
    print(f"   k = {k}: {table[k][0]} letters a pass, speed {table[k][1]} (c = 0.05), {table[k][2]} (c = 0.3)")
assert table == {1: (1.66, 1.58, 1.28), 2: (2.12, 1.93, 1.33), 4: (2.57, 2.14, 1.17), 8: (2.86, 2.05, 0.84)}

print("5. names that break the vowel rule, in 150 texts of 2,000 letters")


def blind(text):
    return {x: 1 / len(SYMBOLS) for x in SYMBOLS}


def draft_alone(n, roll):
    text = ""
    while len(text) < n:
        text += pick(draft_probs("." + text), roll())
    return text


def broken(texts):
    names = [name for text in texts for name in text.split(".")[:-1] if name]
    return round(100 * sum(map(mixed, names)) / len(names), 2), len(names)


seeds = range(1, 151)
alone = broken(plain(".", 2000, dice(s)) for s in seeds)
helped = broken(speculate(".", 2000, 4, dice(s))[0] for s in seeds)
blindly = broken(speculate(".", 2000, 4, dice(s), blind)[0] for s in seeds)
weak = broken(draft_alone(2000, dice(s)) for s in range(1, 11))
print(f"   target alone {alone}, with the draft {helped}, with blind guesses {blindly}, the draft alone {weak}")
assert (alone[0], helped[0], blindly[0]) == (0.79, 0.81, 0.83) and min(alone[1], helped[1], blindly[1]) > 41_000 and 37 < weak[0] < 43
text, rounds = speculate(".", 6000, 4, dice(1), blind)
print(f"   blind: {len(text) / rounds:.2f} letters a pass, speed at c = 0.3: {len(text) / rounds / 2.2:.2f}")
assert round(len(text) / rounds, 2) == 1.43 and round(len(text) / rounds / 2.2, 2) == 0.65

print("6. the formula")


def per_pass(a, k):
    return sum(a ** i for i in range(k + 1))


def best_k(a, c):
    return max(range(21), key=lambda k: per_pass(a, k) / (1 + k * c))


for a in (0.8, 0.5, 0.15):
    print("  ", a, [(c, best_k(a, c), round(per_pass(a, best_k(a, c)) / (1 + best_k(a, c) * c), 2)) for c in (0.05, 0.2)])
assert (best_k(0.8, 0.05), best_k(0.8, 0.2), best_k(0.15, 0.2)) == (8, 4, 0)
assert [round(per_pass(a, k), 2) for a, k in ((0.6, 2), (0.7, 3), (0.8, 5))] == [1.96, 2.53, 3.69]
assert round(6 / per_pass(0.8, 5), 2) == 1.63 and round(6 / per_pass(0.3, 5), 1) == 4.2
assert round(pass_ms(1), 2) == round(pass_ms(6), 2) == round(pass_ms(200), 2) == 4.32
assert arithmetic_ms(295) < reading_ms() < arithmetic_ms(296)

print("7. copying")
PROMPT = "def total ( items ) : s = 0 for x in items : s = s + x . price return s # rename price to cost :".split()
ANSWER = "def total ( items ) : s = 0 for x in items : s = s + x . cost return s".split()


def lookup(tokens, n, k):
    tail = tokens[-n:]
    for i in range(len(tokens) - n - 1, -1, -1):
        if tokens[i:i + n] == tail:
            return tokens[i + n:i + n + k]
    return []


def passes(n, k):
    done, count = 0, 0
    while done < len(ANSWER):
        for guess in lookup(PROMPT + ANSWER[:done], n, k):
            if done == len(ANSWER) or guess != ANSWER[done]:
                break
            done += 1
        done += 1
        count += 1
    return count


print("  ", len(ANSWER), "tokens, passes:", [passes(n, 5) for n in (1, 2, 3)])
assert len(ANSWER) == 23 and [passes(n, 5) for n in (1, 2, 3)] == [10, 9, 8]

print("8. vLLM's example")
print(f"   rate {10 / 129:.3f}, tokens a pass {1 + 10 / 43:.2f}")
assert 43 * 3 == 129 and sum([39, 1, 0, 3]) == 43 and 1 * 1 + 3 * 3 == 10
assert round(per_pass(0.5, 5) - 1, 2) == 0.97 and round((per_pass(0.5, 5) - 1) / 5, 2) == 0.19
print("all checks passed")
