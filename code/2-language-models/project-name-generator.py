"""Project: a name generator with your tokenizer. Every number of the lesson.

    python3 code/2-language-models/project-name-generator.py

About 20 seconds. Standard library only. The names come from code/_lib/names_lab.py, a small program: no person's name
was collected. The finished generator is written to a temporary folder.
"""
import math
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import name_kit as K
from name_net import forward, train
from names_lab import HELD, NAMES, TRAIN, count_table, dice, make_names, mixed, write_name

TEST = make_names(1400)[1000:]                      # 400 more names from the same program. Looked at once, at the end
assert make_names(1400)[:1000] == NAMES


def near(got, want, room=0.006):
    assert abs(got - want) <= room, f"the lesson says {want}, this run gives {got:.4f}"
    return got


def per_letter(net, tok, names):
    return math.exp(K.surprise(net, tok, names)[0] / K.letters(names))


def per_token(net, tok, names):
    total, count = K.surprise(net, tok, names)
    return math.exp(total / count)


def build(merges, seed=1, passes=1):
    tok = K.make_tok(TRAIN, merges)
    return train(K.token_net(len(tok["pieces"]), seed=seed), K.token_examples(TRAIN, tok), passes), tok


def made_by(net, tok, temperature=1, n=500):
    roll = dice(1)
    return [K.write(net, tok, roll, temperature) for _ in range(n)]


def line(r):
    return "  ".join(f"{k} {v:.1%}" for k, v in r.items())


print("1. The tokenizer")
net, tok = build(5)
print("   first five merges:", tok["pieces"][20:], " in how many names:", {p: sum(p in n for n in TRAIN) for p in tok["pieces"][20:]})
assert tok["pieces"][20:] == ["th", "ll", "rn", "nd", "en"]
for name in ("nithen", "fende"):
    print("  ", name, [tok["pieces"][i] for i in K.to_ids(name, tok)], K.to_ids(name, tok))

print("2. How many merges? (random start 1; 200 held-out names, 1,402 letters with end marks)")
WANT = {0: (5.92, 5.92, .808), 5: (7.14, 5.70, .890), 10: (7.95, 5.68, .844), 20: (10.37, 6.12, .634), 40: (16.04, 6.49, .480),
        80: (22.87, 6.45, .434)}
for merges, (a, b, c) in WANT.items():
    n, t = build(merges)
    size = sum(len(row) for key in "EHO" for row in n[key])
    r = K.report(made_by(n, t), TRAIN)
    print(f"   {merges:>2} merges: {len(t['pieces']):>3} tokens, {size:>4} numbers, {len(K.token_examples(HELD, t)):>4} held-out tokens, "
          f"per token {near(per_token(n, t, HELD), a):.2f}, per letter {near(per_letter(n, t, HELD), b):.2f}, {line(r)}")
    near(r["usable"], c, .02)
print("   per letter, random starts 1 to 5:")
for merges in (0, 5, 10):
    print(f"   {merges:>2} merges:", [round(per_letter(*build(merges, seed), HELD), 2) for seed in range(1, 6)])

print("3. Temperature, 500 names each")
for t, want in ((.3, .554), (.5, .79), (.7, .882), (1, .89), (1.2, .82), (1.5, .776)):
    r = K.report(made_by(net, tok, t), TRAIN)
    print(f"   {t}: {line(r)}")
    near(r["usable"], want, .02)
print("   names at 1:", made_by(net, tok)[:8])
print("   names at 0.3:", made_by(net, tok, .3)[:8])
table, roll = count_table(TRAIN, 2), dice(1)
print("   count table, 2 back:", line(K.report([write_name(table, roll, 2, .05) for _ in range(500)], TRAIN)))

print("4. The folder")
with tempfile.TemporaryDirectory() as folder:
    K.save_folder(folder, net, tok, "nithen")
    print("  ", {p.name: p.stat().st_size for p in sorted(Path(folder).iterdir())}, "bytes")
    again, tok2, probe = K.read_folder(folder)
    assert (again, tok2) == (net, tok) and K.surprise(again, tok2, [probe["name"]])[0] == probe["surprise"]
    print("   probe:", probe)

print("5. Experiment 1: somebody else's tokenizer")
other = K.make_tok(TRAIN + ["pip"], 4)              # one new name with a new letter, and the size kept at 25
assert len(other["pieces"]) == len(tok["pieces"]) == 25
print("   nithen:", K.to_ids("nithen", tok), K.to_ids("nithen", other))
print("   rows with another meaning:", sum(a != b for a, b in zip(tok["pieces"], other["pieces"])))
print(f"   per letter {near(per_letter(net, tok, HELD), 5.70):.2f} -> {near(per_letter(net, other, HELD), 17.79, .02):.2f}")
print("   names:", made_by(net, other)[:8], line(K.report(made_by(net, other), TRAIN)))
print("   probe with the other tokenizer:", round(K.surprise(net, other, ["nithen"])[0], 3))
again = train(K.token_net(25), K.token_examples(TRAIN, other))
print(f"   trained again with it: {near(per_letter(again, other, HELD), 5.40):.2f}")

print("6. The test names, once")
plain, letters_only = build(0)
print(f"   {len(TEST)} names, {K.letters(TEST)} letters: 0 merges {near(per_letter(plain, letters_only, TEST), 5.80):.2f}, 5 merges {near(per_letter(net, tok, TEST), 5.59):.2f}")

print("7. More training")
longer, _ = build(5, passes=4)
print(f"   4 passes: held out {near(per_letter(longer, tok, HELD), 5.40, .02):.2f}, own {per_letter(longer, tok, TRAIN):.2f}, {line(K.report(made_by(longer, tok), TRAIN))}")

print("8. All the ways to cut a name")


def cuts(name):
    if name == "":
        return [[]]
    return [[i] + rest for i, piece in enumerate(tok["pieces"]) if i and name.startswith(piece) for rest in cuts(name[len(piece):])]


def chance(ids):
    ids, p = [0, 0, 0] + ids + [0], 1
    for i in range(3, len(ids)):
        p *= forward(net, ids[i - 3:i])[2][ids[i]]
    return p


for ids in cuts("fende"):
    print("  ", [tok["pieces"][i] for i in ids], f"{chance(ids):.3g}")
one = sum(-math.log(chance(K.to_ids(n, tok))) for n in HELD)
all_ = sum(-math.log(sum(chance(ids) for ids in cuts(n))) for n in HELD)
print(f"   {sum(len(cuts(n)) for n in HELD)} cuts of 200 names. One cut each {near(math.exp(one / 1402), 5.70):.2f}, all cuts {near(math.exp(all_ / 1402), 5.64):.2f}")

print("9. The rule in code")


def fresh(n, temperature=1, limit=5000):
    roll, out, tries = dice(1), [], 0
    while len(out) < n and tries < limit:
        tries += 1
        name = K.write(net, tok, roll, temperature)
        if name and not mixed(name) and name not in TRAIN and name not in out and 3 <= len(name) <= 9:
            out.append(name)
    return out, tries


for t in (.3, .7, 1):
    out, tries = fresh(100, t)
    print(f"   100 good names at {t}: {tries} tries", out[:6])
