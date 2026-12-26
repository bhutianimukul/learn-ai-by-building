---
id: 2-language-models/project-name-generator
title: Project: a name generator with your tokenizer
build: Your own tokenizer, a small network over its tokens, a writer with a temperature and a report, saved in one folder that refuses to open when its parts do not belong together.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["token", "generate-loop", "temperature"]
widget: project-name-generator
sources:
  - Karpathy, makemore README | https://github.com/karpathy/makemore | opened 2026-12-26
  - Land and Bartolo, Fishing for Magikarp | https://arxiv.org/abs/2405.05417 | 2024-05-08
  - Karpathy, nanochat README | https://github.com/karpathy/nanochat | opened 2026-12-26
  - Hugging Face Transformers, Perplexity of fixed-length models | https://huggingface.co/docs/transformers/perplexity | opened 2026-12-26
---

You have built every part of a language model in this module: a tokenizer, a network, a way to grade it. This project joins them into one thing that somebody else can open and use. Most of the trouble is at the joints. The usual grade picks the wrong tokenizer, the safest setting writes the fewest new names, and one wrong file ruins the model without an error.

### What runs on this page

- **The data** is the module's list of 1,000 made-up names: 800 to learn from, 200 held out. A small program made them. Its one rule: a name never mixes `e i` with `a o u`.
- **The network** is the one from [An MLP language model](#/l/2-language-models/mlp-language-model): it reads the last three tokens and has 16 hidden neurons. Everything is plain Python and is trained in your browser.

## Predict

Generator A works letter by letter. Generator B has a tokenizer that knows five pieces of two letters, such as `th`. Everything else is the same. On the held-out names A has a perplexity of 5.92 per token, and B has 7.14.

<predict-q id="p-ab" kind="choice">

A written name is *usable* if it follows the vowel rule, is not copied from the list and was not written before. Who writes more usable names?

- A, because its perplexity is lower
- <span data-correct>B, although its perplexity is higher</span>
- Both the same: they learned from the same names

<div slot="reveal">

**B: 89% of 500 names are usable, against 81% for A.** B is the better model. Its number is higher because each of its guesses covers more text. Below you turn both numbers into one that can be compared.

</div>
</predict-q>

## Play

Every button trains a new tokenizer and a new network.

1. Go through the five sizes, from **Letters only** to **40 merges**. Which one wins per token? Which one wins per letter? Which of the two agrees with *usable*?
2. Go back to 5 merges. Move the temperature to 0.3. What happens to the rule, and what to the number of different names?
3. Type `nithen`, then a name of your own. Where does the tokenizer cut?

<name-desk id="desk"></name-desk>

The player writes the first name of your settings, one token at a time.

<flow-player flow="one-name-piece-by-piece" input-from="#desk" title="One name, piece by piece"></flow-player>

## The idea

### Four parts, three joints

| Part | What it does | Where you built it |
|---|---|---|
| Tokenizer | name → token ids, and back | [Build BPE](#/l/2-language-models/tokenization-bpe) |
| Network | last three ids → a probability for every token | [An MLP language model](#/l/2-language-models/mlp-language-model) |
| Writer | draws a token, adds it, repeats until the end mark | [A bigram model](#/l/2-language-models/bigram-model) |
| Report | one number for the predictions, four for the names | [Perplexity](#/l/2-language-models/perplexity) |

The network never sees letters. It sees ids, and an id is only a **row number**: row 20 of its embedding table and row 20 of its output. What row 20 *means* is written in the tokenizer. That is the first joint.

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="The name nithen becomes the pieces n, i, th, en, then the ids 12, 8, 20, 24. The network only sees the ids. The tokenizer knows that 20 means th.">
  <text x="14" y="34" font-size="20">nithen</text>
  <path class="ink" d="M78 28 L108 28 M100 21 L110 28 L100 35"/>
  <text x="120" y="34" font-size="20">n · i · th · en</text>
  <path class="ink" d="M250 28 L280 28 M272 21 L282 28 L272 35"/>
  <text x="292" y="34" font-size="20">12  8  20  24</text>
  <path class="ink hl" d="M290 42 Q346 49 408 41"/>
  <text x="14" y="84" font-size="18">tokenizer: “20 means th”</text>
  <text x="14" y="114" font-size="18">network: “row 20, whatever that is”</text>
  <text x="14" y="154" font-size="17" class="soft">nobody checks that they mean the same</text>
</svg>
</figure>

### A grade that survives a change of tokenizer

Fewer tokens for one name means fewer, harder guesses. So a perplexity *per token* rises with bigger pieces, even if the model improves. The perplexity lesson gave the repair: divide the total surprise by something both models share. Here that is the **letters** of the plain names, with one end mark for each name.

<predict-q id="i-letters" kind="number" answer="7">

The name `nithen` is cut into 4 pieces. By how many letters do you divide its total surprise, the end mark included?

<div slot="reveal">

**7**: six letters and the end mark. With a letter tokenizer there are 7 tokens, with ours 5 (four pieces and the end). The 7 stays the same for every tokenizer.

</div>
</predict-q>

### A grade for what it writes

Perplexity only grades predictions. For the names themselves we count four things in 500 of them: how many follow the vowel rule, how many are copied from the training list, how many are different from each other, and how many are **usable**, which is all three at once.

We can check the rule because we know it. In a real product you would have to write such checks yourself. Do it before you tune anything.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: a tokenizer for a list of names

Your BPE lesson trained on one long text. Here each name is its own little text. If you glue the names together, the tokenizer learns pairs that run from the end of one name into the next. So keep a list of id lists, and add up the counts.

Supplied from the BPE lesson: `count_pairs(ids)` gives `{pair: count}`, and `merge(ids, pair, new_id)` replaces a pair in one list.

<py-cell id="s1-merges" title="Step 1 · learn merges, name by name" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
def learn_merges(names, how_many):
    lists, merges = [list(name.encode()) for name in names], {}
    for step in range(how_many):
        counts = {}
        for ids in lists:
            for pair, n in count_pairs(ids).items():
                counts[pair] = ____                    # add this name's count to the total
        pair = max(counts, key=counts.get)
        merges[pair] = 256 + step
        lists = ____                                   # replace the pair in every name
    return merges

tok = make_tok(TRAIN, 5)                               # the supplied make_tok now calls your function
print(len(tok["pieces"]), "tokens:", tok["pieces"])
for name in ("nithen", "fende"):
    ids = to_ids(name, tok)
    print(name, "->", [tok["pieces"][i] for i in ids], ids, "->", to_text(ids, tok))
</script>
<script type="text/x-python" data-part="solution">
def learn_merges(names, how_many):
    lists, merges = [list(name.encode()) for name in names], {}
    for step in range(how_many):
        counts = {}
        for ids in lists:
            for pair, n in count_pairs(ids).items():
                counts[pair] = counts.get(pair, 0) + n     # add this name's count to the total
        pair = max(counts, key=counts.get)
        merges[pair] = 256 + step
        lists = [merge(ids, pair, 256 + step) for ids in lists]    # replace the pair in every name
    return merges

tok = make_tok(TRAIN, 5)                               # the supplied make_tok now calls your function
print(len(tok["pieces"]), "tokens:", tok["pieces"])
for name in ("nithen", "fende"):
    ids = to_ids(name, tok)
    print(name, "->", [tok["pieces"][i] for i in ids], ids, "->", to_text(ids, tok))
</script>
<script type="text/x-python" data-part="check">
_m = learn_merges(["xy", "xy", "abab"], 1)
assert list(_m) != [(97, 98)], "The pair a b stands twice in one name, and x y in two names: a tie, and x y was met first. Add up over all names: counts.get(pair, 0) + n."
assert list(_m) == [(120, 121)], f"The first merge should be x y. Yours is {[tuple(map(chr, p)) for p in _m]}."
assert list(learn_merges(["xy", "xy", "ababab"], 1)) == [(97, 98)], "The pair a b stands three times in one name and x y twice in all. Add n, the pair's count in this name, and not 1."
assert len(learn_merges(["abc", "abc"], 2)) == 2 and (256, 99) in learn_merges(["abc", "abc"], 2), "The merged pair must disappear from every name before the next round: lists = [merge(ids, pair, 256 + step) for ids in lists]."
assert tok["pieces"][20:] == ["th", "ll", "rn", "nd", "en"], f"The first five merges should be th, ll, rn, nd, en. Yours: {tok['pieces'][20:]}."
</script>
<div data-hint><code>counts.get(pair, 0) + n</code></div>
<div data-hint><code>[merge(ids, pair, 256 + step) for ids in lists]</code></div>
</py-cell>

Look at the pieces: `th`, `ll`, `rn`, `nd`. The program that made our names really does glue those four on as units. BPE found them by counting. The fifth, `en`, is only a frequent pair.

`to_ids` cuts any name, new ones too, in the same way: it starts from single letters and applies the merges one after another, in the order they were learned.

`make_tok` also gives the tokens small row numbers. A byte tokenizer has 256 basic ids, and our names use 19 of them, so 237 rows would never be trained.

### Step 2: the grade that can be compared

`surprise(net, tok, names)` gives two numbers: the total of `-log(p)` over all tokens, and how many tokens there were. `trained(5)` gives a network after one pass over the 800 names, and its tokenizer with 5 merges.

<py-cell id="s2-letters" title="Step 2 · per token, per letter" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
def per_token(net, tok, names):
    total, tokens = surprise(net, tok, names)
    return math.exp(total / tokens)

def per_letter(net, tok, names):
    total, tokens = surprise(net, tok, names)
    letters = ____                                     # all letters of the names, and one end mark for each name
    return ____

for merges in (0, 5):
    net, tok = trained(merges)
    print(f"{merges} merges: per token {per_token(net, tok, HELD):.2f}   per letter {per_letter(net, tok, HELD):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def per_token(net, tok, names):
    total, tokens = surprise(net, tok, names)
    return math.exp(total / tokens)

def per_letter(net, tok, names):
    total, tokens = surprise(net, tok, names)
    letters = sum(len(name) + 1 for name in names)     # all letters of the names, and one end mark for each name
    return math.exp(total / letters)

for merges in (0, 5):
    net, tok = trained(merges)
    print(f"{merges} merges: per token {per_token(net, tok, HELD):.2f}   per letter {per_letter(net, tok, HELD):.2f}")
</script>
<script type="text/x-python" data-part="check">
_t, _n = surprise(net, tok, ["nithen"])
_v = per_letter(net, tok, ["nithen"])
assert abs(_v - math.exp(_t / _n)) > 1e-9, "That is still per token. Count the letters of the plain names, not the tokens."
assert abs(_v - math.exp(_t / 6)) > 1e-9, "You left out the end mark. The model had to guess the end of the name too, and that surprise is in the total: len(name) + 1."
assert abs(_v - _t / 7) > 1e-9, "Undo the log: math.exp(total / letters)."
assert abs(_v - math.exp(_t / 7)) < 1e-9, f"For nithen it should be exp({_t:.2f} / 7) = {math.exp(_t / 7):.2f}. Yours is {_v:.2f}."
</script>
<div data-hint>Each name has <code>len(name)</code> letters and one end mark.</div>
<div data-hint><code>math.exp(total / letters)</code></div>
</py-cell>

The order turns around. Here are all the sizes, from the lesson's script:

| Merges | Tokens | Per token | Per letter | Usable names |
|---|---|---|---|---|
| 0 | 20 | **5.92** | 5.92 | 81% |
| 5 | 25 | 7.14 | 5.70 | **89%** |
| 10 | 30 | 7.95 | **5.68** | 84% |
| 20 | 40 | 10.37 | 6.12 | 63% |
| 40 | 60 | 16.04 | 6.49 | 48% |

A few merges help: with `th` as one token, three tokens reach further back. Many merges hurt. Each token has its own rows to train, and the same 800 names must fill them all.

Five or ten? Per letter they are equal here. With five random starts each, 5 merges give 5.61 to 5.70, 10 merges give 5.68 to 5.89, and letters only 5.86 to 6.63. We take **5**.

### Step 3: write, and count what is usable

[[Temperature|temperature]] changes the probabilities before the draw: divide each log by it, then softmax again. Below 1 the likely tokens get even more.

<py-cell id="s3-write" title="Step 3 · the writer and its report" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
def warmer(probs, temperature):
    return softmax([____ for p in probs])

def usable(made, known):
    """The share of written names that are new, different from each other, and follow the rule."""
    good = {name for name in made if name and ____}        # a set holds each name once. mixed(name): breaks the rule
    return len(good) / len(made)

print("0.5:", [round(p, 2) for p in warmer([0.5, 0.25, 0.25], 0.5)])
net, tok = trained(5)
for temperature in (0.7, 1, 1.5):
    roll = dice(1)
    made = [write(net, tok, roll, temperature) for _ in range(500)]
    print(f"temperature {temperature:<4} usable {usable(made, TRAIN):.0%}  ", made[:6])
</script>
<script type="text/x-python" data-part="solution">
def warmer(probs, temperature):
    return softmax([math.log(p) / temperature for p in probs])

def usable(made, known):
    """The share of written names that are new, different from each other, and follow the rule."""
    good = {name for name in made if name and not mixed(name) and name not in known}    # a set holds each name once
    return len(good) / len(made)

print("0.5:", [round(p, 2) for p in warmer([0.5, 0.25, 0.25], 0.5)])
net, tok = trained(5)
for temperature in (0.7, 1, 1.5):
    roll = dice(1)
    made = [write(net, tok, roll, temperature) for _ in range(500)]
    print(f"temperature {temperature:<4} usable {usable(made, TRAIN):.0%}  ", made[:6])
</script>
<script type="text/x-python" data-part="check">
_w = warmer([0.5, 0.25, 0.25], 0.5)
assert _w[0] > 0.5, f"Below 1 the likeliest token should gain. It went from 0.5 to {_w[0]:.2f}. Divide the log by the temperature."
assert abs(_w[0] - 2 / 3) < 1e-9, f"At 0.5 the result should be 0.67, 0.17, 0.17. Yours: {[round(p, 2) for p in _w]}. softmax expects logs: math.log(p) / temperature."
_u = usable(["nel", "nel", "tola", "mila", ""], ["tola"])
assert _u != 0.4, "tola is in the known list, or mila mixes i with a. Both tests are needed."
assert abs(_u - 0.2) < 1e-9, f"Of nel, nel, tola, mila and an empty name, only nel is usable, once: 0.2. (tola is known, mila mixes i and a.) Yours: {_u}."
</script>
<div data-hint><code>math.log(p) / temperature</code></div>
<div data-hint><code>not mixed(name) and name not in known</code></div>
</py-cell>

88%, 89% and 78%. Read a few names as well: `bondollothofollos` follows every rule we count, and nobody would use it. The report only knows what you put into it.

### Step 4: one folder that checks itself

To hand the generator on, save the tokenizer and the network side by side. Then add a third thing: a **probe**, one name with the surprise it had on the day of saving. Whoever opens the folder computes it again. If the number differs, the parts do not belong together.

<py-cell id="s4-folder" title="Step 4 · save, open, refuse" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
import tempfile

def open_generator(folder):
    net, tok, probe = read_folder(folder)              # probe is {"name": ..., "surprise": ...}
    now = ____                                         # the total surprise of the probe's name, today
    if ____:
        raise ValueError(f"these parts do not belong together: {probe['name']} had {probe['surprise']:.3f}, now {now:.3f}")
    return net, tok

folder = Path(tempfile.mkdtemp())
net, tok = trained(5)
save_folder(folder, net, tok, "nithen")
print({p.name: p.stat().st_size for p in sorted(folder.iterdir())}, "bytes")
print((folder / "probe.json").read_text())

net2, tok2 = open_generator(folder)
print("opened:", write(net2, tok2, dice(1)))
</script>
<script type="text/x-python" data-part="solution">
import tempfile

def open_generator(folder):
    net, tok, probe = read_folder(folder)              # probe is {"name": ..., "surprise": ...}
    now = surprise(net, tok, [probe["name"]])[0]       # the total surprise of the probe's name, today
    if abs(now - probe["surprise"]) > 1e-6:
        raise ValueError(f"these parts do not belong together: {probe['name']} had {probe['surprise']:.3f}, now {now:.3f}")
    return net, tok

folder = Path(tempfile.mkdtemp())
net, tok = trained(5)
save_folder(folder, net, tok, "nithen")
print({p.name: p.stat().st_size for p in sorted(folder.iterdir())}, "bytes")
print((folder / "probe.json").read_text())

net2, tok2 = open_generator(folder)
print("opened:", write(net2, tok2, dice(1)))
</script>
<script type="text/x-python" data-part="check">
assert (net2, tok2) == (net, tok), "What comes out of the folder should be what went in. Return net, tok."
_bad = Path(tempfile.mkdtemp())
for _change in (0.001, -0.001):                        # a changed network, once more and once less surprised
    save_folder(_bad, net, tok, "nithen")
    _p = json.loads((_bad / "probe.json").read_text())
    _p["surprise"] += _change
    (_bad / "probe.json").write_text(json.dumps(_p))
    try:
        open_generator(_bad)
    except ValueError:
        pass
    else:
        raise AssertionError("A folder whose probe differs by 0.001 was opened. Raise the error when abs(now - probe['surprise']) is larger than a tiny number such as 1e-6, in both directions.")
</script>
<div data-hint><code>surprise(net, tok, [probe["name"]])</code> returns two numbers. You need the first.</div>
<div data-hint>Never compare decimal numbers with <code>==</code> across machines: <code>abs(a - b) &gt; 1e-6</code>.</div>
</py-cell>

The whole generator is about 14 kB of JSON. In software terms the probe is a smoke test that travels with the build.

## Break it

<break-it id="b1">

**Experiment 1: the wrong tokenizer.** Somebody adds one name to the list, `pip`, and trains the tokenizer again. The size setting stays at 25 tokens. The network file is not touched. `p` is a new letter, so there is room for only four merges.

<predict-q id="b1-p" kind="choice">

The old network now runs with the new tokenizer. What do you notice first?

- An error: the parts do not fit
- Nonsense in nearly every name
- <span data-correct>Not much: most names still look fine</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one name more" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
net, tok = trained(5)
other = make_tok(TRAIN + ["pip"], 4)
print("sizes:", len(tok["pieces"]), len(other["pieces"]))
print("rows 12 to 17, before:", tok["pieces"][12:18], " after:", other["pieces"][12:18])

for label, t in (("its own tokenizer", tok), ("the other one", other)):
    total, _ = surprise(net, t, HELD)
    roll = dice(1)
    made = [write(net, t, roll) for _ in range(500)]
    print(f"{label:<18} per letter {math.exp(total / letters(HELD)):5.2f}   usable {report(made, TRAIN)['usable']:.0%}  ", made[:7])
    print("   probe nithen:", to_ids("nithen", t), round(surprise(net, t, ["nithen"])[0], 3))
</script>
</py-cell>

<div slot="why">

**No error, and still 82% usable names instead of 89%.** Here and there is a `rttho` or an `sndil`. But the perplexity went from 5.70 to **17.79**. Knowing nothing about 20 symbols (19 letters and the end mark) gives 20.

The new letter `p` took row 14. Every piece behind it moved down by one: 11 of the 25 rows now mean something else. The network still says "row 14" and means `r`. The tokenizer prints `p`.

The writing looks good because the network feeds on its own ids, which are still consistent. Only the printing is wrong, and `s` instead of `t` makes a fine name. *Reading* text is where it breaks, and in a chat model reading is half of the work.

Your probe catches it: 10.17 has become 10.61. Comparing the sizes, 25 and 25, would not. The repair is to train the network again with its new tokenizer (that gives 5.40), or to freeze the tokenizer and never train it again.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Before: rows 13, 14, 15 are o, r, s. After p arrives: o, p, r. The network's row 14 still means r.">
  <text x="14" y="32" font-size="17" class="soft">row</text><text x="110" y="32" font-size="18">13</text><text x="170" y="32" font-size="18">14</text><text x="230" y="32" font-size="18">15</text><text x="290" y="32" font-size="18">16</text>
  <path class="ink" d="M14 40 L330 40"/>
  <text x="14" y="68" font-size="18">before</text><text x="114" y="68" font-size="18">o</text><text x="174" y="68" font-size="18">r</text><text x="234" y="68" font-size="18">s</text><text x="294" y="68" font-size="18">t</text>
  <text x="14" y="98" font-size="18">after</text><text x="114" y="98" font-size="18">o</text><text x="174" y="98" font-size="18">p</text><text x="234" y="98" font-size="18">r</text><text x="294" y="98" font-size="18">s</text>
  <path class="ink hl" d="M164 104 Q178 110 194 103"/>
  <text x="14" y="136" font-size="17">same size, 11 rows with a new meaning</text>
</svg>
</figure>

<break-it id="b2">

**Experiment 2: play it safe.** Some names break the vowel rule. Your colleague turns the temperature down from 1 to 0.3, "so that it stops making mistakes".

<predict-q id="b2-p" kind="choice">

At 1, 89% of 500 names were usable. At 0.3?

- About 95%
- About the same
- <span data-correct>About 55%</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · temperature 0.3" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
net, tok = trained(5)
for temperature in (1, 0.5, 0.3):
    roll = dice(1)
    made = [write(net, tok, roll, temperature) for _ in range(500)]
    print(temperature, {k: f"{v:.0%}" for k, v in report(made, TRAIN).items()})
</script>
</py-cell>

<div slot="why">

**55%.** The colleague is right about the mistakes: 99.6% now follow the rule, up from 94.4%. But only 64% of the 500 names are different from each other, and 14% stand in the training list, up from 4%.

A low temperature keeps to the most travelled roads, and those are the ones that the training names took. For an answer with one right solution that is what you want. For a generator it is not.

The better repair is ordinary code: draw at temperature 1, test each name, and throw the bad ones away. You build that below.

</div>
</break-it>

## In real models

- **The same plan, one file.** Karpathy's makemore takes a text file with one thing per line and "generates more things like it". Fed with names, it gives ideas that "sound name-like, but are not already existing names". It works letter by letter, with a choice of models up to a transformer.
- **A tokenizer from other data.** The tokenizer of a large model is often trained separately from the model. A 2024 paper by Land and Bartolo is about what then goes wrong: tokens that exist in the vocabulary but "are nearly or entirely absent during model training". Their rows were hardly ever trained, and typing such a token can make a model behave strangely. The best-known one is `SolidGoldMagikarp`. The authors looked for them in many models and found them to be common.
- **Per byte, not per token.** nanochat, Karpathy's small ChatGPT-like project, watches its validation loss in "vocab-size-invariant units of bits per byte". It is your step 2, with bytes in place of letters.
- **The warning in the manual.** Hugging Face's guide says that the way of cutting text "has a direct impact on a model's perplexity".

**What to take to work**

1. Version the tokenizer and the model as *one* artefact, with a probe in it.
2. Compare models with different tokenizers per byte or per letter.
3. Write the report for the output before you tune, and read twenty outputs yourself.
4. Leave hard rules to code that filters, not to the temperature.

## Go deeper

### Why per letter is fair, and where it is not quite

Let $S$ be the total surprise of a text, $T$ its tokens and $C$ its letters. Per token you get $e^{S/T}$, per letter $e^{S/C}$. $S$ is $-\log$ of the probability of the whole text, and that is a statement about the text, not about the cuts. So dividing by $C$ is fair: a lower number means that the text was more probable under the model.

For generator B on the held-out names: $T$ = 1,242 tokens, $C$ = 1,402 letters. $1402 / 1242 = 1.129$, and $5.702^{1.129} = 7.14$. Nothing but the unit changed.

One detail is not exact. The tokenizer cuts `fende` into `f e nd e`. But the network could also *write* it as `f e n d e` or as `f en d e`. All three print the same name. The real probability of the name is the sum over all cuts, and we counted one. So our 5.70 is a little too pessimistic. How much?

<py-cell id="d1-cuts" title="Harder 1 · every way to cut a name" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
def cuts(name):
    """Every list of token ids that prints this name."""
    if name == "":
        return [[]]
    out = []
    for i, piece in enumerate(tok["pieces"]):
        if i > 0 and name.startswith(piece):           # 0 is the end mark
            out += [____ for rest in cuts(____)]
    return out

def chance(ids):
    """The probability that the network writes exactly these tokens, and then the end."""
    ids, p = [0, 0, 0] + ids + [0], 1
    for i in range(3, len(ids)):
        p *= forward(net, ids[i - 3:i])[2][ids[i]]
    return p

net, tok = trained(5)
for ids in cuts("fende"):
    print([tok["pieces"][i] for i in ids], f"{chance(ids):.2g}")
one = sum(-math.log(chance(to_ids(name, tok))) for name in HELD)
every = sum(-math.log(sum(chance(ids) for ids in cuts(name))) for name in HELD)
print("one cut:", round(math.exp(one / letters(HELD)), 2), "  all cuts:", round(math.exp(every / letters(HELD)), 2))
</script>
<script type="text/x-python" data-part="solution">
def cuts(name):
    """Every list of token ids that prints this name."""
    if name == "":
        return [[]]
    out = []
    for i, piece in enumerate(tok["pieces"]):
        if i > 0 and name.startswith(piece):           # 0 is the end mark
            out += [[i] + rest for rest in cuts(name[len(piece):])]
    return out

def chance(ids):
    """The probability that the network writes exactly these tokens, and then the end."""
    ids, p = [0, 0, 0] + ids + [0], 1
    for i in range(3, len(ids)):
        p *= forward(net, ids[i - 3:i])[2][ids[i]]
    return p

net, tok = trained(5)
for ids in cuts("fende"):
    print([tok["pieces"][i] for i in ids], f"{chance(ids):.2g}")
one = sum(-math.log(chance(to_ids(name, tok))) for name in HELD)
every = sum(-math.log(sum(chance(ids) for ids in cuts(name))) for name in HELD)
print("one cut:", round(math.exp(one / letters(HELD)), 2), "  all cuts:", round(math.exp(every / letters(HELD)), 2))
</script>
<script type="text/x-python" data-part="check">
_c = cuts("fende")
assert all(to_text(ids, tok) == "fende" for ids in _c), f"Every cut must print fende. Yours print {[to_text(ids, tok) for ids in _c]}. Put this piece's id in front of the rest, and cut the rest of the name: name[len(piece):]."
assert len(_c) == 3, f"fende has 3 cuts: f e n d e, f e nd e, f en d e. Yours: {len(_c)}."
assert len(cuts("nithen")) == 4
assert every < one, "All cuts together are at least as probable as one of them, so their surprise is lower."
</script>
<div data-hint>One cut is this piece's id, followed by a cut of what is left.</div>
<div data-hint><code>[i] + rest for rest in cuts(name[len(piece):])</code></div>
</py-cell>

5.70 against 5.64. The network has learned the tokenizer's habit: after `f e` it prefers `nd` to `n` by far, because in training `n d` never appeared as two tokens. For long texts the number of cuts explodes, so adding them all up is not practical. Report the one-cut number, and remember that it is a little pessimistic.

### Exercise: rules belong in code

Draw, test, throw away, repeat. This is called [[rejection sampling|rejection-sampling]], and it needs one thing that beginners forget: a **limit**. If the tests are too strict, the loop never ends.

<py-cell id="d2-fresh" title="Harder 2 · a hundred good names" uses="names_lab,tokenizer,name_net,name_kit">
<script type="text/x-python" data-part="starter">
def fresh_names(net, tok, roll, n, test, limit):
    """Up to n different names that pass the test, and the number of tries. Never more than `limit` tries."""
    out, tries = [], 0
    while ____:
        tries += 1
        name = write(net, tok, roll)
        if ____:
            out.append(name)
    return out, tries

known = set(TRAIN)
good = lambda name: 3 <= len(name) <= 9 and not mixed(name) and name not in known
net, tok = trained(5)
names, tries = fresh_names(net, tok, dice(1), 100, good, 2000)
print(len(names), "names in", tries, "tries:", names[:10])
names, tries = fresh_names(net, tok, dice(1), 100, lambda name: name.startswith("zz"), 2000)
print(len(names), "names in", tries, "tries. A test that is too strict ends at the limit.")
</script>
<script type="text/x-python" data-part="solution">
def fresh_names(net, tok, roll, n, test, limit):
    """Up to n different names that pass the test, and the number of tries. Never more than `limit` tries."""
    out, tries = [], 0
    while len(out) < n and tries < limit:
        tries += 1
        name = write(net, tok, roll)
        if test(name) and name not in out:
            out.append(name)
    return out, tries

known = set(TRAIN)
good = lambda name: 3 <= len(name) <= 9 and not mixed(name) and name not in known
net, tok = trained(5)
names, tries = fresh_names(net, tok, dice(1), 100, good, 2000)
print(len(names), "names in", tries, "tries:", names[:10])
names, tries = fresh_names(net, tok, dice(1), 100, lambda name: name.startswith("zz"), 2000)
print(len(names), "names in", tries, "tries. A test that is too strict ends at the limit.")
</script>
<script type="text/x-python" data-part="check">
_a, _t = fresh_names(net, tok, dice(2), 50, lambda name: True, 2000)
assert len(_a) == 50, f"With a test that everything passes, 50 names should come out. Yours: {len(_a)}."
assert len(set(_a)) == 50, "The same name came out twice. Also ask: name not in out."
_b, _t = fresh_names(net, tok, dice(2), 5, lambda name: False, 40)
assert _b == [] and _t == 40, f"When nothing passes, stop after exactly 40 tries with an empty list. Yours: {len(_b)} names, {_t} tries."
_c, _ = fresh_names(net, tok, dice(2), 20, good, 2000)
assert all(good(name) for name in _c), "Some of these names fail the test. Call test(name)."
</script>
<div data-hint>Two reasons to stop: enough names, or too many tries. Go on while neither holds.</div>
<div data-hint><code>test(name) and name not in out</code></div>
</py-cell>

100 good names in 126 tries. All of them follow the rule, none is copied, none is `bondollothofollos`. At temperature 0.3 the same 100 names take 148 tries, because so many repeat. Report the tries as well: if they suddenly double, the model or the test has changed.

### The test names, opened once

We chose the number of merges on the held-out names, so 5.70 is a slightly lucky number. For the end we let the names program make 400 more, which played no part in any choice on this page. (They were on the screen while the lesson was being written.) Per letter: **5.59** with 5 merges, 5.80 with letters only. The order holds.

The next cheap gain is training. Four passes instead of one give 5.40 on the held-out names and 93% usable names, with 5% copied.

### What to turn, and what it costs

| Turn | You gain | You pay |
|---|---|---|
| More merges | Longer memory for the same three tokens, fewer steps for a name | More rows to train with the same data. 40 merges: 1,360 numbers instead of 660 |
| Lower temperature | Fewer broken names | Repeats, and copies of the training list |
| More passes | Better predictions | Time. Sooner or later more copying |
| Filter in code | The rules hold every time | Extra tries, and a limit to handle |

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Good names, terrible perplexity | The tokenizer does not belong to the network | The probe |
| `KeyError` on a user's name | A letter that no training name had, such as `p` or `é` | Test names from outside. Byte tokenizers keep all 256 bytes for this reason |
| A merge such as `s` + end of line | The names were glued into one text first. On our list it was the third merge | Print the merges |
| Names never end | The end mark was left out of the examples | Count the examples: tokens plus one for each name |
| A new version is "worse", 7.14 after 5.92 | Per token, with another tokenizer | Ask for the number per letter |
| Many wonderful names | They are in the training list | Always report the share copied |

### Harder exercises

1. Try every number of merges from 0 to 12, with three random starts each. Is 5 really the best? (With the four merges of Experiment 1 we saw 5.40 with one start, better than our 5.70.)
2. Use your own list: street names, commands, plant names. Which merges come first, and do they mean anything?
3. Give `open_generator` a second probe that writes one name with a fixed seed. Which faults does it find that the first does not, and the other way round?
4. Plot usable names against temperature for 0 and for 5 merges. Does the best temperature move?

### Interview questions

**Your new model has a new tokenizer and a higher perplexity. Do you ship it?**
Not decided yet. Per token the two numbers have different units. Compute total surprise divided by bytes or letters of the same text, then look at a report on the outputs.

**How can a tokenizer mismatch stay unnoticed?**
Ids are only row numbers. If the vocabulary sizes agree, nothing crashes. Generated text can look plausible, because the network feeds on its own ids. What breaks is the reading of real text. Store both parts as one artefact and check a known input when loading.

**How do you test a generator?**
Rules that code can check, copies of the training data, repeats, and a person who reads a sample. Fix the seed for a regression test, and use several hundred samples for a rate.

**Why not lower the temperature until all rules hold?**
You trade broken outputs for repeated and copied ones. A filter with a limit on tries keeps the variety and enforces the rule.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Letters only: 5.92 per token. Five merges: 7.14 per token. Why does that not mean that the first model is better, and what do you compare?

<div slot="answer">

A token of the second model covers more text, so there are fewer and harder guesses. Divide the total surprise by the letters (or bytes) of the plain text, end marks included: 5.92 against 5.70.

</div>
</recall-q>
<recall-q id="r2">

A tokenizer was trained again, with the same size. The old network still writes good-looking names. What is broken, and what finds it?

<div slot="answer">

Rows now mean other pieces, so the network misreads real text: 17.79 per letter instead of 5.70. A probe finds it: one saved input with its known surprise, checked at every start. The size does not show it.

</div>
</recall-q>
<recall-q id="r3">

Temperature 0.3 followed the rule 99.6% of the time. Why were only 55% of the names usable?

<div slot="answer">

It repeats itself (64% different) and copies the training list (14%). Draw at temperature 1 and let code throw away what breaks a rule, with a limit on the tries.

</div>
</recall-q>
</recall-set>

That completes the module. Next: [Attention: every token looks at the others](#/l/3-transformer/attention-the-idea), which removes the fixed window of three tokens.

## Resources

<res-list ids="karpathy-makemore-repo,land-bartolo-magikarp-2024,karpathy-nanochat,hf-perplexity"></res-list>
