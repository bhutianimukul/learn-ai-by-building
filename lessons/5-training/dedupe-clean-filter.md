---
id: 5-training/dedupe-clean-filter
title: Dataset engineering 2: remove duplicates, clean, filter
build: A pipeline that takes 400 rows down to the ones worth training on. Exact copies by key, near copies by MinHash and buckets, and filters tested against rows you have read.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["python-comprehensions", "python-slicing"]
widget: dedupe-clean-filter
sources:
  - Lee et al., Deduplicating Training Data Makes Language Models Better | https://arxiv.org/abs/2107.06499 | 2022
  - Penedo et al., The FineWeb Datasets | https://arxiv.org/abs/2406.17557 | 2024
  - Rae et al., Scaling Language Models (Gopher), appendix A | https://arxiv.org/abs/2112.11446 | 2021
  - Dodge et al., Documenting Large Webtext Corpora (C4, abstract) | https://arxiv.org/abs/2104.08758 | 2021
  - Hugging Face, datatrove, minhash.py | https://github.com/huggingface/datatrove/blob/main/src/datatrove/pipeline/dedup/minhash.py | opened 2026-12-26
  - Stanford CS336, course page with the data lectures | https://cs336.stanford.edu/ | opened 2026-12-26
---

In the [last lesson](#/l/5-training/look-at-the-data) you read 100 rows. Now the file has grown, because three systems exported the same rows again. You cannot read everything any more, so code must remove the copies and the rubbish. Code that deletes is dangerous: nobody sees what is gone. So this lesson measures every deletion.

### What runs on this page

- **The rows are made up.** The 100 rows of the last lesson were written for this course. The company, Loopwheel, does not exist.
- **The copies are made by our code**, 300 of them, with greetings, capitals, HTML tags or a missing word. So the page knows which rows belong together. Real data has no such answer key.
- **Everything is computed on this page**, in plain Python. No language model is trained. Results about training are quoted from papers.

## Predict

One of the 100 rows is wrong: it says the phone line opens at 6:00. It opens at 7:00. The rows are exported again and again, copies of copies too, until the file has 400 rows.

<predict-q id="p-copies" kind="choice">

How many of the 400 rows carry that mistake now?

- Still 1
- About 4, because the file is 4 times as large
- <span data-correct>24</span>

<div slot="reveal">

**24.** Copying is not fair. 27 of the 100 rows were never copied, and one was copied 23 times, because a row with many copies is more likely to be copied again. The same happens on the web: a text that is on many sites gets onto more.

In training, 24 rows pull 24 times. One mistake in a hundred is now 6 in a hundred.

</div>
</predict-q>

## Play

On the left is a row, on the right a copy that you may change as you like. The page cuts both texts into pieces of three words and makes 64 numbers from the pieces. It then looks for a band of numbers that agrees completely.

1. Press **Add a greeting**, then **Drop a word**. Does the copy still get caught?
2. Set the bands to **4 bands of 16**. What happens to the same copy?
3. Press **Change a number**. The copy now says something else. Is it still a "copy" for the code?

<copy-door id="cd"></copy-door>

The player walks through your two texts. It stops once and lets you count.

<flow-player flow="copy-meets-bucket" input-from="#cd" title="How two texts meet without being compared"></flow-player>

## The idea

**Equal texts get the same key. Similar texts land in the same bucket. Everything else is never compared. Filters drop bad rows, and each filter is tested on rows somebody has read.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The order of the pipeline: repair, filter, exact copies, near copies, and then read what was removed. The last step is underlined.">
  <text x="14" y="32" font-size="20">1 repair</text>
  <text x="14" y="70" font-size="20">2 filter</text>
  <text x="14" y="108" font-size="20">3 exact copies: a key</text>
  <text x="14" y="146" font-size="20">4 near copies: buckets</text>
  <text x="14" y="184" font-size="20">5 read what went out</text>
  <path class="ink hl" d="M12 192 Q90 199 200 191"/>
  <text x="14" y="226" font-size="16" class="soft">a delete has no error message</text>
</svg>
</figure>

**Exact copies are a dictionary.** Write each text in one normal form (small letters, no tags, single spaces) and use it as a key. Two rows with the same key are the same row. You know this from caches.

**Near copies are the hard part.** A greeting in front changes the key completely. So cut each text into [[shingles|shingle]], here runs of three words, and ask how many pieces two texts share. "Pieces in both, divided by pieces in either" is the [[Jaccard index|jaccard-index]]. ([Cleaning and metadata](#/l/9-rag/cleaning-and-metadata) builds both.)

<predict-q id="p-pairs" kind="number" answer="79800" accept="79800|79,800" tolerance="0">

400 rows. How many pairs would you have to compare? (Each row with each other row, each pair once.)

<div slot="reveal">

**400 × 399 ÷ 2 = 79,800.** For 400 rows a computer does that at once. For a million rows it is about 500 billion pairs. The work grows with the square, so at some size nobody can do it.

</div>
</predict-q>

**The way out is a hash table for "similar".** An ordinary hash sends similar texts to very different places. [[MinHash|minhash]] is made to do the opposite. It works in two moves.

*Move 1.* Give every piece a random-looking number and keep only the smallest. Do two texts have the same smallest number? The smallest over all pieces of both texts could come from any of them with equal chance. Only when it comes from a *shared* piece do the two texts agree. So the chance to agree is the Jaccard index. Do this with 64 different hash functions, and you have 64 numbers for a text, its signature. For a pair with Jaccard 75%, about 48 of the 64 agree.

*Move 2.* Cut the 64 numbers into 16 bands of 4. Use each band as a key. Two texts **meet** when all 4 numbers of at least one band agree.

| Jaccard index | one band agrees | at least one of 16 agrees |
|---|---|---|
| 75% | 0.75 × 0.75 × 0.75 × 0.75 = 32% | 99.8% |
| 50% | 6% | 64% |
| 25% | 0.4% | 6% |

Copies nearly always meet, and strangers rarely do. Only texts that meet are compared for real. This is called [[locality-sensitive hashing|lsh]].

<figure class="hand-note">
<svg viewBox="0 0 440 168" role="img" aria-label="A row of numbers cut into bands of four. One band agrees completely between two texts, so they meet. Another band agrees in three of four numbers, which does not count.">
  <text x="12" y="34" font-size="19">A:  7 2 9 4 | 3 3 8 1 | 5 …</text>
  <text x="12" y="70" font-size="19">B:  7 2 6 4 | 3 3 8 1 | 9 …</text>
  <path class="ink hl" d="M148 80 Q190 87 228 79"/>
  <text x="250" y="52" font-size="17">one whole band</text>
  <text x="250" y="74" font-size="17">agrees: they meet</text>
  <text x="12" y="122" font-size="17" class="soft">three of four in a band: does not count</text>
  <text x="12" y="150" font-size="17" class="soft">meeting is not proof. compare for real after it</text>
</svg>
</figure>

**Filters come from reading.** A filter is a guess about bad rows, written as code. You have something to test it with: the 100 rows with tags.

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `POOL`, the 400 rows. Each row has `id`, `source`, `ask`, `reply` and also `origin`, the answer key: copies share it. Your code must not use `origin`, only the checks may. `full(row)` gives question and reply as one text.

### Step 1: exact copies

<py-cell id="s1-key" title="Step 1 · one key for equal texts" uses="hundred_rows,copy_pool">
<script type="text/x-python" data-part="setup">
POOL = make_pool(ROWS)
</script>
<script type="text/x-python" data-part="starter">
def key(row):
    text = re.sub(r"<[^>]*>|&\w+;", " ", full(row))        # tags such as <br> and signs such as &nbsp; go out
    return " ".join(____)                                   # the words: runs of a-z and 0-9, in small letters

def exact(rows):
    first = {}
    for row in rows:
        ____                                                # remember this row, unless its key is already there
    return list(first.values())

print("rows:                ", len(POOL))
print("different raw texts: ", len({full(row) for row in POOL}))
print("different keys:      ", len(exact(POOL)))
</script>
<script type="text/x-python" data-part="solution">
def key(row):
    text = re.sub(r"<[^>]*>|&\w+;", " ", full(row))        # tags such as <br> and signs such as &nbsp; go out
    return " ".join(re.findall(r"[a-z0-9]+", text.lower()))

def exact(rows):
    first = {}
    for row in rows:
        first.setdefault(key(row), row)
    return list(first.values())

print("rows:                ", len(POOL))
print("different raw texts: ", len({full(row) for row in POOL}))
print("different keys:      ", len(exact(POOL)))
</script>
<script type="text/x-python" data-part="check">
def _r(reply, i=0):
    return {"id": f"t{i}", "ask": "Open?", "reply": reply, "source": "chat"}
assert key(_r("Yes, until 22:00.")) == "open yes until 22 00", f"The key of 'Open?' and 'Yes, until 22:00.' should be 'open yes until 22 00'. Yours: {key(_r('Yes, until 22:00.'))!r}. Small letters first, then re.findall(r'[a-z0-9]+', ...)."
assert key(_r("YES, <br>until  22:00")) == key(_r("Yes, until 22:00.")), "Capitals, tags, spaces and full stops must not change the key."
assert key(_r("Yes, until 23:00.")) != key(_r("Yes, until 22:00.")), "Another hour is another text. Keep the digits in the key."
_e = exact([_r("Yes.", 1), _r("YES", 2), _r("No.", 3)])
assert [r["id"] for r in _e] == ["t1", "t3"], f"Of 'Yes.', 'YES' and 'No.' the first and the third should stay. Yours: {[r['id'] for r in _e]}. first.setdefault(key, row) keeps what is already there."
assert len(exact(POOL)) == 260, f"260 different keys exist in the pool. Yours: {len(exact(POOL))}."
</script>
<div data-hint><code>re.findall(r"[a-z0-9]+", text.lower())</code> gives the list of words.</div>
<div data-hint><code>first.setdefault(key(row), row)</code> stores the row only when the key is new.</div>
</py-cell>

400 rows, 331 different raw texts, 260 different keys. The normal form found 71 copies that a plain comparison would have kept. 160 rows more than the original 100 are still there.

### Step 2: a signature

`number(piece)` turns a piece of text into a number, the same one each time. `hashed(numbers, i)` applies hash function number `i` to a whole list. Keep the smallest result of each.

<py-cell id="s2-sign" title="Step 2 · 64 numbers for a text" uses="hundred_rows,copy_pool" needs="s1-key">
<script type="text/x-python" data-part="starter">
def signature(text_pieces):
    numbers = [number(piece) for piece in text_pieces]
    return [____ for i in range(64)]                        # hash function i: its smallest value

def estimate(sig_a, sig_b):
    return ____                                             # the share of places where the two agree

copies = [row for row in exact(POOL) if row["origin"] == "r100"]
first = pieces(full(copies[0]))
print("exact  estimate")
for row in copies[1:6] + [exact(POOL)[0]]:
    other = pieces(full(row))
    print(f"{jaccard(first, other):5.0%}  {estimate(signature(first), signature(other)):5.0%}   {row['reply'][:58]}")
</script>
<script type="text/x-python" data-part="solution">
def signature(text_pieces):
    numbers = [number(piece) for piece in text_pieces]
    return [min(hashed(numbers, i)) for i in range(64)]

def estimate(sig_a, sig_b):
    return sum(a == b for a, b in zip(sig_a, sig_b)) / len(sig_a)

copies = [row for row in exact(POOL) if row["origin"] == "r100"]
first = pieces(full(copies[0]))
print("exact  estimate")
for row in copies[1:6] + [exact(POOL)[0]]:
    other = pieces(full(row))
    print(f"{jaccard(first, other):5.0%}  {estimate(signature(first), signature(other)):5.0%}   {row['reply'][:58]}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = {"one two three", "two three four"}, {"two three four", "three four five"}
_s = signature(_a)
assert len(_s) == 64, f"A signature has 64 numbers, one per hash function. Yours has {len(_s)}."
assert _s[5] == min(hashed([number(p) for p in _a], 5)), "Place 5 should hold the smallest value of hash function 5: min(hashed(numbers, i)). Do you pass i?"
assert estimate([1, 2, 3, 4], [1, 9, 3, 8]) == 0.5, f"Two of four places agree, so 0.5. Yours: {estimate([1, 2, 3, 4], [1, 9, 3, 8])}."
assert estimate([1, 2, 3, 4], [4, 3, 2, 1]) == 0, "Compare place by place with zip. The same number in another place does not count."
</script>
<div data-hint><code>min(hashed(numbers, i))</code></div>
<div data-hint><code>sum(a == b for a, b in zip(sig_a, sig_b)) / len(sig_a)</code></div>
</py-cell>

The estimates are rough. That is fine, because they only decide who gets compared.

### Step 3: buckets

One dictionary for each band. Rows with the same 4 numbers in a band fall into the same bucket. Then compare for real, but only the pairs from the buckets. `groups(n, pairs)` is given: it joins pairs into groups, so that A–B and B–C put all three together.

<py-cell id="s3-bucket" title="Step 3 · only compare rows that meet" uses="hundred_rows,copy_pool" needs="s1-key,s2-sign">
<script type="text/x-python" data-part="starter">
def bucket_pairs(signatures, bands=16, per_band=4):
    pairs = set()
    for band in range(bands):
        buckets = {}
        for i, sig in enumerate(signatures):
            part = tuple(____)                               # the numbers of this band
            buckets.setdefault(part, []).append(i)
        for group in buckets.values():
            pairs |= {(x, y) for at, x in enumerate(group) for y in group[at + 1:]}
    return pairs

rows = exact(POOL)
sets = [pieces(full(row)) for row in rows]
met = bucket_pairs([signature(s) for s in sets])
near = {(i, j) for i, j in met if ____}                      # compared for real: at least 50% alike
kept = groups(len(rows), near)

print("all pairs:       ", len(rows) * (len(rows) - 1) // 2)
print("pairs that met:  ", len(met))
print("of them near:    ", len(near))
print("groups of copies:", len(kept))
</script>
<script type="text/x-python" data-part="solution">
def bucket_pairs(signatures, bands=16, per_band=4):
    pairs = set()
    for band in range(bands):
        buckets = {}
        for i, sig in enumerate(signatures):
            part = tuple(sig[band * per_band:(band + 1) * per_band])
            buckets.setdefault(part, []).append(i)
        for group in buckets.values():
            pairs |= {(x, y) for at, x in enumerate(group) for y in group[at + 1:]}
    return pairs

rows = exact(POOL)
sets = [pieces(full(row)) for row in rows]
met = bucket_pairs([signature(s) for s in sets])
near = {(i, j) for i, j in met if jaccard(sets[i], sets[j]) >= 0.5}
kept = groups(len(rows), near)

print("all pairs:       ", len(rows) * (len(rows) - 1) // 2)
print("pairs that met:  ", len(met))
print("of them near:    ", len(near))
print("groups of copies:", len(kept))
</script>
<script type="text/x-python" data-part="check">
_g = [[1, 2, 3, 4], [1, 2, 9, 9], [8, 8, 3, 4], [1, 7, 3, 7]]
_p = bucket_pairs(_g, bands=2, per_band=2)
assert (0, 1) in _p, f"Rows 0 and 1 agree in the whole first band, [1, 2]. They should meet. Yours: {_p}. The slice goes from band * per_band to (band + 1) * per_band."
assert (0, 2) in _p, "Rows 0 and 2 agree in the second band, [3, 4]. Does your slice move with the band?"
assert (0, 3) not in _p, "Rows 0 and 3 agree in two places, but in no whole band. They must not meet."
assert len(met) == 370, f"370 pairs should meet. Yours: {len(met)}."
assert len(near) == 329, f"329 of the pairs that met are at least 50% alike. Yours: {len(near)}. The test is jaccard(sets[i], sets[j]) >= 0.5."
</script>
<div data-hint>Band 0 is <code>sig[0:4]</code>, band 1 is <code>sig[4:8]</code>. In general: <code>sig[band * per_band:(band + 1) * per_band]</code>.</div>
<div data-hint><code>jaccard(sets[i], sets[j]) >= 0.5</code></div>
</py-cell>

370 comparisons instead of 33,670, about 1 in 90. If we do compare all pairs, 350 are at least 50% alike. The buckets found 329 of them. The 21 missed pairs do little harm, because a group holds together through its other pairs: 101 groups for 100 originals. One copy got away.

### Step 4: filters, tested on rows you have read

Write rules, and run them on the 100 tagged rows. A rule may be used on the whole pool only when you know what it does here.

<py-cell id="s4-filter" title="Step 4 · rules with reasons" uses="hundred_rows,copy_pool">
<script type="text/x-python" data-part="starter">
RULES = {
    "code":        has_code,                                          # given: tags, &amp;, {first_name}
    "promise":     lambda row: bool(re.search(r"one moment|i will (check|forward)|let me ask", row["reply"].lower())),
    "ai-talk":     lambda row: "as an ai" in row["reply"].lower(),
    "too short":   lambda row: len(words(row["reply"])) < 3,
    "stops early": lambda row: ____,                                  # no . ! ? at the end, and only in the chats
}

def reasons(row):
    return ____                                                       # the names of ALL rules that fire

dropped = [row for row in ROWS if reasons(row)]
good_lost = [row for row in dropped if not TAGS[row["id"]]]
for name in RULES:
    print(f"{name:12} {sum(name in reasons(row) for row in ROWS)}")
print(f"dropped {len(dropped)} of 100, good rows among them: {len(good_lost)}")
left = [tag for row in ROWS if not reasons(row) for tag in TAGS[row["id"]]]
print("tags on rows that no rule saw:", {tag: left.count(tag) for tag in TAG_NAMES if tag in left})
</script>
<script type="text/x-python" data-part="solution">
RULES = {
    "code":        has_code,                                          # given: tags, &amp;, {first_name}
    "promise":     lambda row: bool(re.search(r"one moment|i will (check|forward)|let me ask", row["reply"].lower())),
    "ai-talk":     lambda row: "as an ai" in row["reply"].lower(),
    "too short":   lambda row: len(words(row["reply"])) < 3,
    "stops early": lambda row: row["source"] == "chat" and row["reply"][-1] not in ".!?",
}

def reasons(row):
    return [name for name, rule in RULES.items() if rule(row)]

dropped = [row for row in ROWS if reasons(row)]
good_lost = [row for row in dropped if not TAGS[row["id"]]]
for name in RULES:
    print(f"{name:12} {sum(name in reasons(row) for row in ROWS)}")
print(f"dropped {len(dropped)} of 100, good rows among them: {len(good_lost)}")
left = [tag for row in ROWS if not reasons(row) for tag in TAGS[row["id"]]]
print("tags on rows that no rule saw:", {tag: left.count(tag) for tag in TAG_NAMES if tag in left})
</script>
<script type="text/x-python" data-part="check">
def _q(source, reply):
    return {"id": "t", "source": source, "ask": "?", "reply": reply}
assert "stops early" in reasons(_q("chat", "You can add a card, so")), "A chat reply that ends in 'so' stops early. Test the last sign: row['reply'][-1] not in '.!?'."
assert "stops early" not in reasons(_q("forum", "they picked mine up quickly")), "In the forum people skip the full stop. The rule should only fire when row['source'] == 'chat'."
assert reasons(_q("chat", "That is all I know.")) == [], "A normal reply gives an empty list of reasons."
_two = reasons(_q("forum", "lol<br>"))
assert isinstance(_two, list) and set(_two) == {"code", "too short"} , f"'lol<br>' breaks two rules, code and too short, and both should be named. Yours: {_two}."
assert len([r for r in ROWS if reasons(r)]) == 17, "The five rules together should drop 17 of the 100 rows."
</script>
<div data-hint><code>row["source"] == "chat" and row["reply"][-1] not in ".!?"</code></div>
<div data-hint><code>[name for name, rule in RULES.items() if rule(row)]</code></div>
</py-cell>

17 rows out, no good row lost. That is the pleasant half. 37 rows were tagged, so **20 bad rows passed every rule**. Look at what they are: wrong facts, old prices, answers to another question. They are clean, complete, friendly sentences. A filter sees form. Whether "the phone line is closed until 6:00" is true is not in its form.

And be careful with "no good row lost". We wrote these rules after reading these very rows. The honest test is the next 100.

## Break it

<break-it id="b1">

**Experiment 1: the order of the steps.** 64 of the 400 rows contain code such as `<p>` or `{first_name}`. You must remove copies and you must filter those rows. Does it matter which comes first?

<predict-q id="b1-p" kind="choice">

Pipeline A removes copies first, then rows with code. Pipeline B does it the other way round. How many of the 100 originals are still there at the end?

- The same in both
- More in A
- <span data-correct>More in B</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · three orders" uses="hundred_rows,copy_pool">
<script type="text/x-python" data-part="setup">
POOL = make_pool(ROWS)
</script>
<script type="text/x-python" data-part="starter">
def no_code(rows):
    return [row for row in rows if not has_code(row)]

runs = {                                                     # dedupe is steps 1 to 3 in one function
    "A  copies, then filter        ": no_code(dedupe(POOL)),
    "B  filter, then copies        ": dedupe(no_code(POOL)),
    "C  repair, copies, then filter": no_code(dedupe([repair(row) for row in POOL])),
}
for name, rows in runs.items():
    print(name, len(rows), "rows, originals still there:", len({row["origin"] for row in rows}))

lost = {row["origin"] for row in runs["B  filter, then copies        "]} - {row["origin"] for row in runs["A  copies, then filter        "]}
print("\nlost only by A, although we have no complaint about them:")
for row in ROWS:
    if row["id"] in lost and not TAGS[row["id"]]:
        print("  ", row["id"], row["reply"][:70])
</script>
</py-cell>

<div slot="why">

**B keeps more: 95 originals against 85.** Take a reply that exists three times: plain, with a greeting, and with `<p>` around it. Pipeline A keeps one of the three and does not look which. If it keeps the one with `<p>`, the next step throws it out, and the two good copies are already gone. Ten originals vanished this way, seven of them without any fault. No step made a mistake that its own log would show.

**C is better still: 97.** Taking the tags out *repairs* a row that would have been deleted. The three that are missing hold unfilled blanks or forum code, and those deserve it.

So: repair first, then filter, then remove copies (on our pool this also leaves 97). Or, when you remove copies, choose the best row of a group instead of the first. Print the number of groups that lost all their rows. It should be zero, or you should know why.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a borrowed filter.** DeepMind published the rules for the web text behind its Gopher model. One of them removes "any document that does not contain between 50 and 100,000 words". It comes from a serious paper. A colleague puts it into Loopwheel's pipeline.

<predict-q id="b2-p" kind="number" answer="0" accept="0">

How many of the 100 rows survive?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · how short is too short?" uses="hundred_rows,copy_pool">
<script type="text/x-python" data-part="starter">
print("longest row:", max(len(words(full(row))) for row in ROWS), "words\n")
for at_least in (50, 10, 8, 3):
    out = [row for row in ROWS if len(words(row["reply"])) < at_least]
    good = [row for row in out if not TAGS[row["id"]]]
    print(f"at least {at_least:2} words: {100 - len(out):3} rows stay, {len(good)} good rows lost")

print("\ngood rows that 'at least 10' throws away:")
for row in ROWS:
    if len(words(row["reply"])) < 10 and not TAGS[row["id"]]:
        print(f"   [{row['source']}] {row['ask']} -> {row['reply']}")
</script>
</py-cell>

<div slot="why">

**None.** The longest row has 34 words, question included. The rule was made for web pages, where a page of 20 words is usually a menu. Here 20 words are a good answer.

The softer versions are more dangerous, because they look sensible. "At least 10 words" drops 13 rows, and 5 of them are good: "You have to be 16 or older." is short because the question was simple. A model trained on the rest learns that every answer must be long.

A threshold belongs to the data it was set on. Take over the *idea* of a published filter, look at your own rows on both sides of the line, and set the number there.

</div>
</break-it>

## In real models

What we expect to last:

- **Large text collections are full of copies.** In C4, a cleaned part of the web, one text of 61 words occurs 61,036 times. That was after the makers of C4 had already removed duplicates. <claim-tag kind="documented"></claim-tag>
- **Removing them changes the model.** Lee and others report that models trained on the reduced data "emit memorized text ten times less frequently" and need fewer steps for the same or better accuracy. <claim-tag kind="documented"></claim-tag>
- **More removal is not always better.** The makers of FineWeb, a public set of 15 trillion tokens, first removed copies across all 96 snapshots of the web at once. From the oldest ones, up to 90% disappeared. Models trained on the rest hardly improved. In a test on one old snapshot, what was *kept* was worse than what was *removed*. They looked at the texts and saw why: "originally kept data contains more ads, incoherent lists of keywords and generally badly formatted text". Our reading: good texts are copied often, and much junk is unique. They then removed copies inside each snapshot only, and that worked. <claim-tag kind="documented"></claim-tag>
- **Filters are chosen by experiment.** The same team had 16 candidate filters, trained small models with each and kept three. The well-known rule "drop lines without an end mark" helped the most of all the C4 rules, but it removed about 30% of all tokens. They left it out and found milder ones. <claim-tag kind="documented"></claim-tag>
- **A filter has victims.** Researchers looked at what C4's list of blocked words had removed. It "disproportionately removes text from and about minority individuals". <claim-tag kind="documented"></claim-tag>

| | Pieces | Bands | Counts as a copy |
|---|---|---|---|
| This lesson | 3 words | 16 of 4 | 50% alike, checked |
| FineWeb | 5 words | 14 of 8 | sharing a bucket is enough. Aimed at 75% alike |
| Lee and others | 5 words | 450 of 20 | Jaccard above 80%, then a slower comparison |
| Gopher | 13 words | not stated | Jaccard above 80% |

<right-now checked="2026-12-26">

**The open tool behind FineWeb** is datatrove from Hugging Face. Its MinHash step has the defaults of the table: pieces of 5, 14 buckets, 8 hashes in each. Its code comments now warn about Experiment 1: "Quality filters applied after `MinhashDedupFilter` can remove the kept document even when the discarded copies would have passed, so the cluster loses every copy." We read the source and did not run it. Source: [minhash.py](https://github.com/huggingface/datatrove/blob/main/src/datatrove/pipeline/dedup/minhash.py)

</right-now>

## Go deeper

### From pairs to groups

The buckets give pairs. You need groups, and one row from each. If A is like B, and B is like C, all three form a group. The FineWeb paper describes the same transitive step, and Lee and others look for "connected components". Build it: walk from row to row along the pairs until nothing new turns up.

<py-cell id="d1-groups" title="Exercise · follow the chain" uses="hundred_rows,copy_pool">
<script type="text/x-python" data-part="starter">
def clusters(n, pairs):
    friends = {i: set() for i in range(n)}
    for a, b in pairs:
        ____                                      # both directions
        friends[b].add(a)
    out, seen = [], set()
    for start in range(n):
        if start in seen:
            continue
        group, todo = [], [start]
        seen.add(start)
        while todo and len(group) < n:            # the second test stops a wrong version that runs in circles
            i = todo.pop()
            group.append(i)
            for j in friends[i]:
                if ____:                          # nobody has visited j yet
                    seen.add(j)
                    todo.append(j)
        out.append(sorted(group))
    return out

print(clusters(6, {(0, 1), (1, 2), (4, 5)}))

rows = drop_exact(make_pool(ROWS))
sets = [pieces(full(row)) for row in rows]
near = {p for p in bucket_pairs([signature(s) for s in sets]) if jaccard(sets[p[0]], sets[p[1]]) >= 0.5}
worst = min(((jaccard(sets[a], sets[b]), a, b) for g in clusters(len(rows), near) for a in g for b in g if a < b), default=(1, 0, 0))
print(f"\nin one group, but only {worst[0]:.0%} alike:")
for i in worst[1:]:
    print("  ", rows[i]["reply"])
</script>
<script type="text/x-python" data-part="solution">
def clusters(n, pairs):
    friends = {i: set() for i in range(n)}
    for a, b in pairs:
        friends[a].add(b)
        friends[b].add(a)
    out, seen = [], set()
    for start in range(n):
        if start in seen:
            continue
        group, todo = [], [start]
        seen.add(start)
        while todo and len(group) < n:            # the second test stops a wrong version that runs in circles
            i = todo.pop()
            group.append(i)
            for j in friends[i]:
                if j not in seen:
                    seen.add(j)
                    todo.append(j)
        out.append(sorted(group))
    return out

print(clusters(6, {(0, 1), (1, 2), (4, 5)}))

rows = drop_exact(make_pool(ROWS))
sets = [pieces(full(row)) for row in rows]
near = {p for p in bucket_pairs([signature(s) for s in sets]) if jaccard(sets[p[0]], sets[p[1]]) >= 0.5}
worst = min(((jaccard(sets[a], sets[b]), a, b) for g in clusters(len(rows), near) for a in g for b in g if a < b), default=(1, 0, 0))
print(f"\nin one group, but only {worst[0]:.0%} alike:")
for i in worst[1:]:
    print("  ", rows[i]["reply"])
</script>
<script type="text/x-python" data-part="check">
assert clusters(6, {(0, 1), (1, 2), (4, 5)}) == [[0, 1, 2], [3], [4, 5]], f"0-1 and 1-2 join 0, 1 and 2. Row 3 is alone. Yours: {clusters(6, {(0, 1), (1, 2), (4, 5)})}."
assert clusters(4, {(0, 3), (2, 3), (1, 2)}) == [[0, 1, 2, 3]], f"0-3, 3-2, 2-1 is one chain of four. Yours: {clusters(4, {(0, 3), (2, 3), (1, 2)})}. Store each pair in both directions."
assert len(clusters(len(rows), near)) == 101, "The pool should give 101 groups."
</script>
<div data-hint><code>friends[a].add(b)</code></div>
<div data-hint><code>if j not in seen:</code></div>
</py-cell>

The two replies at the end are only 19% alike. Each is a copy of a copy, and rows in between connect them. Here that is right: they have the same origin. In a large pool a chain can also connect strangers, one small step at a time, until a "group" holds half the file. So print the size of the largest groups and read a few rows from both ends.

### Which row of the group stays?

Our `dedupe` keeps the first. That is a decision too, only a hidden one. Better reasons, in order: it passes all filters, it comes from the source you trust most, it is the newest. Never let similarity decide between an old and a new version. "Riding costs 15 cents a minute" and "riding costs 20 cents a minute" are nearly the same text and not the same fact. [Cleaning and metadata](#/l/9-rag/cleaning-and-metadata) shows what goes wrong.

### Tune the step

For a pair with Jaccard index *s*, one band of *r* numbers agrees with chance $s^r$. It fails with $1 - s^r$. All *b* bands fail with $(1 - s^r)^b$. So the pair meets with chance $1 - (1 - s^r)^b$. Drawn over *s*, this is a step: near 0 on the left, near 1 on the right. A handy guess for the place of the step is $(1/b)^{1/r}$.

<py-cell id="d2-step" title="Exercise · who meets, in three real settings?" uses="hundred_rows,copy_pool">
<script type="text/x-python" data-part="starter">
def meets(s, bands, per_band):
    return ____

def step_at(bands, per_band):
    return ____

for name, bands, per_band in (("this lesson", 16, 4), ("FineWeb", 14, 8), ("Lee and others", 450, 20)):
    row = "  ".join(f"{s:.0%}: {meets(s, bands, per_band):5.1%}" for s in (0.25, 0.5, 0.6, 0.75, 0.8))
    print(f"{name:15} step near {step_at(bands, per_band):.0%}   {row}")

rows = drop_exact(make_pool(ROWS))
sets = [pieces(full(row)) for row in rows]
signatures = [signature(s) for s in sets]
print("\nour pool, 350 pairs are at least 50% alike")
for bands, per_band in ((32, 2), (16, 4), (8, 8), (4, 16)):
    met = bucket_pairs(signatures, bands, per_band)
    found = sum(jaccard(sets[a], sets[b]) >= 0.5 for a, b in met)
    print(f"{bands:2} bands of {per_band:2}: {len(met):3} comparisons, {found} found")
</script>
<script type="text/x-python" data-part="solution">
def meets(s, bands, per_band):
    return 1 - (1 - s ** per_band) ** bands

def step_at(bands, per_band):
    return (1 / bands) ** (1 / per_band)

for name, bands, per_band in (("this lesson", 16, 4), ("FineWeb", 14, 8), ("Lee and others", 450, 20)):
    row = "  ".join(f"{s:.0%}: {meets(s, bands, per_band):5.1%}" for s in (0.25, 0.5, 0.6, 0.75, 0.8))
    print(f"{name:15} step near {step_at(bands, per_band):.0%}   {row}")

rows = drop_exact(make_pool(ROWS))
sets = [pieces(full(row)) for row in rows]
signatures = [signature(s) for s in sets]
print("\nour pool, 350 pairs are at least 50% alike")
for bands, per_band in ((32, 2), (16, 4), (8, 8), (4, 16)):
    met = bucket_pairs(signatures, bands, per_band)
    found = sum(jaccard(sets[a], sets[b]) >= 0.5 for a, b in met)
    print(f"{bands:2} bands of {per_band:2}: {len(met):3} comparisons, {found} found")
</script>
<script type="text/x-python" data-part="check">
assert abs(meets(0.5, 1, 2) - 0.25) < 1e-9, f"One band of two numbers: both agree with 0.5 × 0.5 = 0.25. Yours: {meets(0.5, 1, 2)}."
assert abs(meets(0.5, 2, 1) - 0.75) < 1e-9, f"Two bands of one number: 1 minus the chance that both fail, 0.75. Yours: {meets(0.5, 2, 1)}."
assert abs(step_at(16, 4) - 0.5) < 1e-9, f"16 bands of 4: the fourth root of 1/16 is 0.5. Yours: {step_at(16, 4)}."
</script>
<div data-hint><code>1 - (1 - s ** per_band) ** bands</code></div>
<div data-hint><code>(1 / bands) ** (1 / per_band)</code></div>
</py-cell>

FineWeb's setting has its step near 72%, and a pair that is 75% alike meets in 77% of cases. Lee and others use 9,000 numbers for each text and get a very sharp step: at 60% a pair meets in 1.6% of cases, at 80% in 99.5%. The price of that sharpness is 9,000 numbers to compute and store for each text, where this lesson keeps 64.

To miss fewer pairs, take more bands or fewer numbers in each. You pay with comparisons: in our pool, 32 bands of 2 find all 350 pairs with 806, against 370 for 16 bands of 4. 8 bands of 8 find 132, and 4 of 16 find 21. A missed pair makes no noise. So on a sample that is small enough, compare all pairs once and count what the buckets missed.

### Short texts are hard

One changed word touches up to three pieces. In a reply of 200 words that is nothing. In one of 10 words it is a third. Our limit of 50% would be far too loose for web pages, and FineWeb's 75% too strict for our rows: at 70% our pool gives 126 groups instead of 101. Look at pairs just above and just below your limit before you choose it.

Text that is added everywhere has the opposite effect. "Kind regards, your Loopwheel team" makes different short replies more alike. Take such fixed parts out before you compare.

### Copies inside a text

Everything here treats a row as one unit. A legal notice at the end of a million different pages is not found that way: each page is different. Lee and others have a second tool that finds any run of 50 tokens that occurs twice. C4 removed copies over windows of three lines, by FineWeb's account.

### When a model is the filter

Rules see form. To judge content, large projects use a trained classifier: score a sample of texts, train a small model on the scores and run it on everything. FineWeb-Edu was made this way, to keep educational text. There, a large language model gave the scores. Three warnings. The classifier learns the taste of whoever gave the scores. It needs a test on rows it has not seen. And its threshold needs the same reading on both sides of the line as a word count.

### Common bugs, and how to find them

| Symptom | Usual cause | What to do |
|---|---|---|
| The pipeline "removed 40%" and nobody knows what | No reasons are stored | Keep every dropped row with its reasons |
| A topic is gone from the model | All copies of it lost, as in Experiment 1 | Count groups without a survivor. Repair and filter first |
| The job runs for days | One bucket holds a million rows, for example all empty texts | Drop empty and tiny texts first. Log the largest bucket |
| Signatures of two runs do not fit | Python's own `hash()` for text changes between runs | Use a fixed hash such as CRC or SHA, and store the seed |
| Copies survive between files | Each file was handled alone | Compare across files, or decide on purpose not to, as FineWeb did |
| A great test score, a poor launch | Copies sit on both sides of the split | Remove copies **before** you split. [Lesson 4](#/l/5-training/test-set-leakage) measures it |

### In production

- **Never delete. Mark.** Write the reasons into a column and select at the end. Then a wrong rule costs a new selection, not a new import.
- **Report by source.** A rule that drops 2% of all rows and 60% of one source is a bug or a finding.
- **Read 20 removed rows for each rule, at every change.**
- **Compare before and after** with an evaluation, not with row counts. The smaller set is better only if the model trained on it is.
- **Copies on purpose** are allowed: repeating rare, good rows is a known way to give them weight. Do it as the last step, and write the factor down.

**A plan for 5 million rows from four exports:**

1. Keep the raw files. Give each row its export name.
2. Repair, then filter. Tag a sample by hand to test each rule.
3. Exact copies: one key per row, across all four exports.
4. Near copies: all pairs is out of reach, so use signatures and bands. Choose the bands on a small sample where you can compare all pairs. Log the largest bucket.
5. Groups: read the largest, keep the best row of each, count groups without a survivor.
6. Split, then compare by evaluation.

It will miss wrong facts, old prices, answers to other questions, and a notice repeated inside different rows.

### Harder exercises

1. Change `dedupe` so that it keeps the best row of a group: no code first, then the source order saved, chat, forum, generated. How many originals does pipeline A keep now?
2. Take "Kind regards, your Loopwheel team" and "Hi!" out in the normal form. How many keys are left after Step 1?
3. Write a rule that finds replies about another question than the one asked. How many good rows does it cost?
4. Write ten new rows in the style of the pool, five good and five bad, before you look at the rules again. How many of the bad ones do the five rules catch?
5. Remove copies in two halves of the pool separately, then together. How many groups does the split miss?

### Interview questions

**How do you find near-duplicates in 100 million documents?**
Normal form and exact keys first. Then shingles, MinHash signatures and bands: documents that agree in a whole band become candidates, and only those are compared. Then connected components, and one document from each, chosen by quality and date.

**Why does MinHash work?**
The smallest hash over both texts is equally likely to come from any of their pieces. The two minima are equal exactly when it comes from a shared one. So the chance to agree is the Jaccard index, and many hash functions estimate it.

**Filter first or remove duplicates first?**
Repair, filter, then remove copies. Otherwise the copy that was kept may be the one the filter rejects, and the good copies are already gone. In our pool that lost 10 of 100 originals.

**A teammate wants to use the filter rules from a well-known paper. Your answer?**
The ideas yes, the numbers no. A minimum of 50 words removes all 100 of our rows. I run each rule on rows I have read, look at both sides of its line, and check it by source.

**Your filters have no false alarms on the tagged rows. Done?**
No. The rules were written after reading those rows, so I test on new ones. And 20 of 37 bad rows passed, because they are wrong in content and not in form. For those I need the facts, a judge that I have tested, or people.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How do two similar texts land in the same bucket, without being compared?

<div slot="answer">

Cut each text into pieces. For each of many hash functions keep the smallest value: the signature. Cut the signature into bands and use each band as a key. Texts that agree in one whole band meet. Only those are compared for real.

</div>
</recall-q>
<recall-q id="r2">

Why did "remove copies, then filter" lose more originals than the other order?

<div slot="answer">

It kept one copy of each group without looking which. When that one had code in it, the filter dropped it, and the good copies were already gone: 85 originals left, against 95. Repairing first left 97.

</div>
</recall-q>
<recall-q id="r3">

Five rules dropped 17 rows and no good one. Which bad rows did they not see, and why?

<div slot="answer">

20 rows, mostly wrong facts, old prices and answers to another question. A rule sees the form of a text. These rows have good form and wrong content.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="lee-dedup-2022,fineweb-paper,gopher-paper,datatrove-minhash,cs336-course,dodge-documenting-c4"></res-list>
