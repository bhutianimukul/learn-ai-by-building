"""Assembling a GPT: every part of module 3 in one forward pass, with the shape printed at every step.

Run:  python assembling-a-gpt.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The model is new: all its numbers are random, so its predictions are worth nothing. "Training microgpt" changes that.
The pieces are in code/_lib/micro_gpt.py, which stands on attention.py, residual_stack.py and feed_forward.py.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. symbols become rows: a row of E plus a row of P
  2. a block: attention, then feed-forward, each behind a norm and with a plus
  3. the whole model, from symbols to scores
  4. where the numbers are
  5. without P, a one-block model cannot see the order of earlier letters
  6. too long a text: only P has a limit
  7. every trained number of GPT-2 small
  8. a test that finds a missing mask
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
import micro_gpt
from attention import matmul, softmax, transpose
from micro_gpt import count, encode, gpt, new_gpt, next_letter, run_block
from names_lab import SYMBOLS
from residual_stack import add, layer_norm


def shape(table):
    return len(table), len(table[0])


def embed(model, ids):
    return [add(model["E"][i], model["P"][t]) for t, i in enumerate(ids)]


def gap(A, B):
    return max(abs(a - b) for x, y in zip(A, B) for a, b in zip(x, y))


def gpt2_count(d, layers, vocab=50257, context=1024):
    """Every trained number of a GPT-2: weights, biases, and the gain and shift of each layer norm. U is E."""
    attention = 4 * d * d + 4 * d                   # Q K V O, each with a bias per output
    neurons = 2 * d * 4 * d + 4 * d + d
    norms = 2 * 2 * d
    return vocab * d + context * d + layers * (attention + neurons + norms) + 2 * d


def prefix_is_stable(model, text):
    """More letters at the end must not change the scores of the letters before."""
    full = gpt(model, encode(text))
    return all(gap(gpt(model, encode(text[:n])), full[:n]) < 1e-9 for n in range(1, len(text)))


def main():
    model, text = new_gpt(), ".mi"
    ids = encode(text)
    X = embed(model, ids)
    print("1.", text, "->", ids, "-> rows", shape(X))
    assert ids == [0, 11, 8] and shape(X) == (3, 12)

    for n, block in enumerate(model["blocks"], 1):
        X = run_block(X, block, model["heads"])
        print(f"2. after block {n}:", shape(X))
        assert shape(X) == (3, 12)

    scores = matmul([layer_norm(row) for row in X], transpose(model["U"]))
    assert scores == gpt(model, ids) and shape(scores) == (3, 20)
    probs = next_letter(model, text)
    top = sorted(probs.items(), key=lambda p: -p[1])
    print("3. scores", shape(scores), " most likely", [(s, round(p, 3)) for s, p in top[:3]], " least", round(top[-1][1], 3))
    assert probs == dict(zip(SYMBOLS, softmax(scores[-1]))) and 0.03 < top[-1][1] < top[0][1] < 0.08

    block = 4 * 12 * 12 + 2 * 48 * 12
    print("4.", count(model), "numbers: E", 20 * 12, " P", 12 * 12, " blocks 2 x", block, " U", 20 * 12)
    assert count(model) == 4080 == 240 + 144 + 2 * block + 240 and block == 1728 and round(100 * 2 * block / 4080) == 85
    assert count(new_gpt(layers=4)) == 4080 + 2 * 1728 == 7536 and count(new_gpt(d=24)) == 15072

    print("5. the last row for .ami against .mai")
    for layers in (1, 2):
        for keep in (True, False):
            m = new_gpt(layers=layers)
            if not keep:
                m["P"] = [[0.0] * 12 for _ in m["P"]]
            g = gap(gpt(m, encode(".ami"))[-1:], gpt(m, encode(".mai"))[-1:])
            print(f"   {layers} block{'s' * (layers > 1)}, {'with' if keep else 'no'} P: {g:.6f}")
            assert (g < 1e-12) == (layers == 1 and not keep)

    m = new_gpt()
    m["P"] = [[0.0] * 12 for _ in range(100)]
    print("6. no positions, 100 symbols:", shape(gpt(m, encode("." + "mi" * 49 + "m"))))
    try:
        gpt(new_gpt(), encode("." + "mi" * 6))
        raise AssertionError("13 symbols should not fit")
    except ValueError as e:
        print("   with P:", e)

    print("7. GPT-2, computed:", [f"{gpt2_count(d, n):,}" for d, n in ((768, 12), (1024, 24), (1280, 36), (1600, 48))])
    assert gpt2_count(768, 12) == 124_439_808 and gpt2_count(1600, 48) == 1_557_611_200
    assert 50257 * 768 == 38_597_376 and 1024 * 768 == 786_432 and 12 * 768 ** 2 + 13 * 768 == 7_087_872

    good = prefix_is_stable(new_gpt(), ".mira")
    keep, micro_gpt.hide_future = micro_gpt.hide_future, lambda scores: scores
    bad = prefix_is_stable(new_gpt(), ".mira")
    micro_gpt.hide_future = keep
    print("8. stable prefix with the mask:", good, " without:", bad)
    assert good and not bad
    print("all checks passed")


if __name__ == "__main__":
    main()
