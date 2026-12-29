"""Quantization: weights as small integers with a scale, and what that does to a small trained GPT.

Run:  python quantization.py          (11 seconds on our machine:it scores 200 names many times)

No key needed, nothing is sent anywhere. Standard library only. The GPT has 4,080 weights and writes made-up names. It was
stored with 62 levels per table, so it had been rounded once before this script begins. The numbers for Mistral 7B on an
H100 are a best-case calculation from published figures. That model is not run here.

  1. eight weights by hand: codes and back
  2. two codes in one byte
  3. the whole GPT at 8 to 2 bits, one scale per table or per row
  4. what gets faster
  5. the same model, written with one loud neuron
  6. int() instead of round()
  7. a zero point for one-sided numbers
  8. which tables deserve more bits
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from micro_gpt import count, names_loss, tables
from micro_gpt_weights import trained_gpt
from names_lab import HELD
from round_weights import TABLE_NAMES, WEIGHTS_BY_HAND, bits_per_weight, quantize, restore, round_model, stretch
from two_phases import MISTRAL, pass_ms


def close(a, b, by=0.0006):
    assert abs(a - b) <= by, (a, b)


print("1. there and back")
for bits, codes_wanted, worst in ((8, [74, -32, 11, -127, 47, -83, 24, 5], 0.005), (4, [4, -2, 1, -7, 3, -5, 1, 0], 0.090), (2, [1, 0, 0, -1, 0, -1, 0, 0], 0.580)):
    codes, scales = quantize(WEIGHTS_BY_HAND, bits)
    error = max(abs(a - b) for a, b in zip(WEIGHTS_BY_HAND, restore(codes, scales)))
    print(f"   {bits} bits: {codes}, scale {scales[0]:.3f}, worst error {error:.3f}")
    assert codes == codes_wanted and error <= scales[0] / 2 + 1e-12
    close(error, worst)

print("2. two codes in a byte")
codes, _ = quantize(WEIGHTS_BY_HAND, 4)
data = bytes((a + 8) | (b + 8) << 4 for a, b in zip(codes[::2], codes[1::2]))
assert [half - 8 for byte in data for half in (byte & 15, byte >> 4)] == codes and len(data) == 4
print("  ", data.hex(" "))
for bits, gb in ((16, 14.48), (bits_per_weight(8, 32), 7.69), (bits_per_weight(4, 32), 4.07)):
    print(f"   Mistral 7B at {bits:4} bits: {MISTRAL['weights'] * bits / 8e9:5.2f} GB")
    close(MISTRAL["weights"] * bits / 8e9, gb, 0.006)

print("3. the GPT, 200 names that it never saw")
model = trained_gpt()
assert count(model) == 4080
full = names_loss(model, HELD)
print(f"   as trained {full:.3f}")
close(full, 1.642)
for bits, table, row in ((8, 1.642, 1.642), (6, 1.645, 1.642), (5, 1.650, 1.644), (4, 1.712, 1.649), (3, 1.936, 1.710), (2, 3.188, 3.147)):
    a, b = names_loss(round_model(model, bits), HELD), names_loss(round_model(model, bits, 12), HELD)
    print(f"   {bits} bits: {a:.3f} with a scale per table, {b:.3f} per row")
    close(a, table)
    close(b, row)

print("4. one pass on an H100, at best")
for bits, write in ((16, 4.32), (8.5, 2.30), (4.5, 1.22)):
    small = {**MISTRAL, "bytes_per_weight": bits / 8}
    print(f"   {bits:4} bits: 1,000 tokens {pass_ms(1000, small):.2f} ms, one token {pass_ms(1, small):.2f} ms")
    close(pass_ms(1000, small), 14.63, 0.006)
    close(pass_ms(1, small), write, 0.006)

print("5. one loud neuron in each block")
few = HELD[:30]
twin = stretch(model)
assert names_loss(twin, few) == names_loss(model, few)
per_table, per_row = names_loss(round_model(twin, 4), few), names_loss(round_model(twin, 4, 12), few)
print(f"   4 bits: {per_table:.3f} with a scale per table, {per_row:.3f} per row")
close(per_table, 2.826)
close(per_row, 1.662)
loud, _ = quantize([w for row in twin["blocks"][0]["keys"] for w in row], 4)
assert (loud.count(0), len(loud)) == (554, 576)

print("6. cut instead of round")
for to_integer, want in ((round, 1.662), (int, 1.746)):
    small = round_model(model, 8)
    for new, old in zip(tables(small), tables(model)):
        for i, row in enumerate(old):
            scale = max(map(abs, row)) / 7
            new[i] = [to_integer(w / scale) * scale for w in row]
    print(f"   4 bits, {to_integer.__name__:5}: {names_loss(small, few):.3f}")
    close(names_loss(small, few), want)

print("7. a zero point")
after_relu = [0.0, 0.3, 1.2, 2.55, 0.9, 0.0, 1.75, 0.45]
low, high = min(0, min(after_relu)), max(after_relu)
scale = (high - low) / 15
zero = round(-low / scale)
error = max(abs(v - (round(v / scale) + zero - zero) * scale) for v in after_relu)
codes, scales = quantize(after_relu, 4)
middle = max(abs(a - b) for a, b in zip(after_relu, restore(codes, scales)))
print(f"   scale {scale:.3f} and error {error:.3f}, zero in the middle: {scales[0]:.3f} and {middle:.3f}")
for got, want in ((scale, 0.170), (error, 0.060), (scales[0], 0.364), (middle, 0.171)):
    close(got, want)

print("8. one table at a time at 2 bits, 60 names")
some = HELD[:60]
before = names_loss(model, some)
hurt = {n: names_loss(round_model(model, 2, 12, only=[n]), some) - before for n in range(15)}
order = sorted(hurt, key=hurt.get, reverse=True)
for n in order[:4]:
    print(f"   {TABLE_NAMES[n]:15} {hurt[n]:+.3f}")
assert set(order[:2]) == {0, 14}
size = [len(t) * len(t[0]) for t in tables(model)]
assert size[0] + size[14] == 480
mixed = round_model(round_model(model, 3, 12, only=range(1, 14)), 6, 12, only=[0, 14])
bits = sum(s * bits_per_weight(6 if n in (0, 14) else 3, 12) for n, s in enumerate(size)) / 4080
print(f"   two tables at 6 bits, the rest at 3: {bits:.2f} bits, loss {names_loss(mixed, HELD):.3f}")
close(bits, 4.69, 0.006)
close(names_loss(mixed, HELD), 1.667)
print("all checks passed")
