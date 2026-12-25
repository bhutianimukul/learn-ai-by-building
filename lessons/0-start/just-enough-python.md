---
id: 0-start/just-enough-python
title: Just enough Python
build: The Python that every later lesson uses, in five fill-the-gap cells that end in a word-pair counter that guesses the next word.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: []
widget: just-enough-python
sources:
  - Python docs 3.14, Tutorial: An Informal Introduction to Python | https://docs.python.org/3.14/tutorial/introduction.html | 2026-12-24
  - Python docs 3.14, Tutorial: More Control Flow Tools | https://docs.python.org/3.14/tutorial/controlflow.html | 2026-12-24
  - Python docs 3.14, Tutorial: Data Structures | https://docs.python.org/3.14/tutorial/datastructures.html | 2026-12-24
  - Python docs 3.14, Tutorial: Input and Output | https://docs.python.org/3.14/tutorial/inputoutput.html | 2026-12-24
  - Python docs 3.14, Tutorial: Errors and Exceptions | https://docs.python.org/3.14/tutorial/errors.html | 2026-12-24
  - Python docs 3.14, Tutorial: Classes | https://docs.python.org/3.14/tutorial/classes.html | 2026-12-24
  - Python docs 3.14, Built-in Types | https://docs.python.org/3.14/builtins/stdtypes.html | 2026-12-24
  - Python docs 3.14, Built-in Functions | https://docs.python.org/3.14/builtins/functions.html | 2026-12-24
  - Python docs 3.14, Format Specification Mini-Language | https://docs.python.org/3.14/library/string.html#formatspec | 2026-12-24
  - Python docs 3.14, The assert statement | https://docs.python.org/3.14/reference/simple_stmts.html#the-assert-statement | 2026-12-24
  - Python docs 3.14, Data model: special method names | https://docs.python.org/3.14/reference/datamodel.html | 2026-12-24
  - Python docs 3.14, typing | https://docs.python.org/3.14/library/typing.html | 2026-12-24
  - Python docs 3.14, Programming FAQ | https://docs.python.org/3.14/faq/programming.html | 2026-12-24
  - Python docs, What's new in Python 3.14 | https://docs.python.org/3.14/whatsnew/3.14.html | 2025-10-07
  - Python docs, What's New In Python 3.12 | https://docs.python.org/3.14/whatsnew/3.12.html | 2026-12-24
  - Pyodide, Version 314.0.8 | https://pyodide.org/en/stable/index.html | 2026-11-13
  - Karpathy, minbpe base.py | https://github.com/karpathy/minbpe/blob/29bee94abd4dcb2bc1f12c3426c5fea04f893baf/minbpe/base.py | 2024-02-19
  - Karpathy, minbpe basic.py | https://github.com/karpathy/minbpe/blob/cf120a4eab2cd194d014320dd8d92ceb42487af9/minbpe/basic.py | 2024-02-18
  - Karpathy, nanoGPT data/shakespeare_char/prepare.py | https://github.com/karpathy/nanoGPT/blob/36c7db8c44486cb543dcdc101dcc897ffede6be9/data/shakespeare_char/prepare.py | 2023-03-08
  - Karpathy, microgpt.py | https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95 | 2026-02-11
  - Karpathy, micrograd engine.py | https://github.com/karpathy/micrograd/blob/5bb639209a5217b543d899dfc23ea968252fa9c1/micrograd/engine.py | 2020-04-18
  - Karpathy, The spelled-out intro to neural networks and backpropagation: building micrograd | https://www.youtube.com/watch?v=VMj-3S1tku0 | 2022-08-16
  - Anthropic, anthropic-sdk-python README | https://github.com/anthropics/anthropic-sdk-python/blob/main/README.md | 2026-12-20
  - Anthropic, Streaming Messages | https://platform.claude.com/docs/en/build-with-claude/streaming | opened 2026-12-25
  - Paszke et al., PyTorch: An Imperative Style, High-Performance Deep Learning Library | https://arxiv.org/abs/1912.01703 | 2019-12-03
  - GitHub, Octoverse 2024 | https://blog.github.com/news-insights/octoverse/octoverse-2024/ | 2024-10-29
  - GitHub, Octoverse 2025 | https://blog.github.com/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/ | 2025-10-28
  - GitHub, Octoverse 2026 | https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/ | 2026-10-28
  - MDN, Default parameters | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters | opened 2026-12-25
  - MDN, Truthy | https://developer.mozilla.org/en-US/docs/Glossary/Truthy | opened 2026-12-25
  - MDN, Array.prototype.at() | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at | opened 2026-12-25
  - MDN, Map | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map | opened 2026-12-25
  - MDN, Iterator.zip() | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator/zip | opened 2026-12-25
---

Every later lesson asks you to write Python: a [[tokenizer]], a neural network, an agent loop. You already program, so this lesson skips what a variable is. It covers what Python does differently from JavaScript or Java, because those differences are what stop people halfway through a later lesson. You finish with a word-pair counter that guesses the next word, which is the seed of a language model.

## Predict

<predict-q id="p-zip" kind="number" answer="2">

Here is a list of three numbers, and one line you will meet again in the tokenizer lesson. What number does this print?

```python
ids = [5, 6, 7]
pairs = list(zip(ids, ids[1:]))
print(len(pairs))
```

<div slot="reveal">

**2.** The pairs are `(5, 6)` and `(6, 7)`.

- `ids[1:]` is a **slice**: a copy of the list from position 1 to the end, so `[6, 7]`.
- `zip` walks the two lists side by side, one pair per step, and stops when the shorter one runs out. It says nothing about the item left over. `list(...)` collects the pairs.

So `zip(ids, ids[1:])` means "each item with the one after it". JavaScript only gained `Iterator.zip` in late 2026, so most JavaScript you have read uses an index loop that stops at `length - 1`.

</div>
</predict-q>

## Play

A slice is the Python move you will use most, so start there. Type a list and a slice. The boxes that light up are what Python returns, worked out again each time you type.

<slice-play id="slice-in"></slice-play>

Three things to try before reading on. Type them, or press the buttons under the slice:

1. Type `1:` and then `:-1`. One drops the first item, the other drops the last.
2. Type `-2:` and then `-2` without the colon. A slice gives a list. A single position gives one item.
3. Type `2:99` and then `99`. A slice that runs off the end is fine. A single position that runs off the end is an error.

## The idea

Most Python in this course is two containers and a handful of moves. A **list** is an ordered sequence that can grow: a JavaScript array, a Java `ArrayList`. A **dict** maps keys to values and remembers the order you added them: a JavaScript `Map`, a Java `LinkedHashMap`. Here are the moves, on one short list:

```python
ids = [5, 6, 5, 6, 7]
```

### Slices

You just used a [[slice]]. `ids[start:stop]` copies out the items from position `start` up to `stop`, **not including** `stop`. An empty side means "from the start" or "to the end". A negative number counts from the right.

<figure class="hand-note wide">
<svg viewBox="0 0 640 200" role="img" aria-label="The list 5, 6, 5, 6, 7 drawn as five cells. Positions 0 to 5 are written on the edges between the cells. The same edges counted from the right are minus 5 to minus 1. The slice ids[1:-1] covers the cells between edge 1 and edge minus 1, which are 6, 5, 6.">
  <path class="ink" d="M30 28 L430 28 M30 84 L430 84 M30 28 L30 84 M110 28 L110 84 M190 28 L190 84 M270 28 L270 84 M350 28 L350 84 M430 28 L430 84"/>
  <g font-size="26">
    <text x="62" y="66">5</text><text x="142" y="66">6</text><text x="222" y="66">5</text><text x="302" y="66">6</text><text x="382" y="66">7</text>
  </g>
  <g font-size="18">
    <text x="24" y="108">0</text><text x="104" y="108">1</text><text x="184" y="108">2</text><text x="264" y="108">3</text><text x="344" y="108">4</text><text x="424" y="108">5</text>
  </g>
  <text class="soft" x="16" y="130" font-size="17">-5</text><text class="soft" x="96" y="130" font-size="17">-4</text><text class="soft" x="176" y="130" font-size="17">-3</text><text class="soft" x="256" y="130" font-size="17">-2</text><text class="soft" x="336" y="130" font-size="17">-1</text>
  <path class="ink hl" d="M110 140 Q112 154 126 154 L334 154 Q348 154 350 140"/>
  <text x="150" y="184" font-size="20">ids[1:-1]  →  [6, 5, 6]</text>
  <text x="456" y="50" font-size="17">the numbers sit on</text>
  <text x="456" y="72" font-size="17">the edges, not on</text>
  <text x="456" y="94" font-size="17">the items</text>
  <path class="ink" d="M452 60 Q440 92 434 100"/>
  <text class="soft" x="456" y="130" font-size="15">so stop is never included</text>
</svg>
</figure>

<predict-q id="i-slice" kind="choice">

`ids = [5, 6, 5, 6, 7]`. What is `ids[1:-1]`?

- `[6, 5, 6, 7]`
- <span data-correct>`[6, 5, 6]`</span>
- `[5, 6, 5, 6]`
- An error, because 1 is bigger than -1

<div slot="reveal">

`[6, 5, 6]`: everything except the first and the last. With 5 items, -1 means position 4, so the slice runs from 1 up to, but not including, 4.

</div>
</predict-q>

### zip, enumerate and range

`zip(a, b)` walks two lists side by side and gives one [[tuple]] per step: a small fixed group of values in round brackets, such as `(5, 6)`, that cannot be changed once made. Zip a list with itself shifted by one and you get every neighbouring pair:

```python
list(zip(ids, ids[1:]))     # [(5, 6), (6, 5), (5, 6), (6, 7)]
```

Two more tools replace an index loop:

- `for i, x in enumerate(ids)` gives the position and the item together, like `ids.entries()`.
- `range(3)` is 0, 1, 2. The stop is not included, the same rule as a slice.

The `for i, x in …` part is [[unpacking]]: a tuple is split into separate names, like `const [i, x] = pair`.

<predict-q id="i-pairs" kind="choice">

All three at once. What is the last line this prints?

```python
names = ["ada", "bo", "cy"]
for i, (left, right) in enumerate(zip(names, names[1:])):
    print(i, left, right)
```

- `2 bo cy`
- <span data-correct>`1 bo cy`</span>
- `1 ('bo', 'cy')`
- `2 cy ada`

<div slot="reveal">

`1 bo cy`. Three names make two neighbouring pairs, and `enumerate` numbers them from 0, so the two lines are `0 ada bo` and `1 bo cy`. The brackets in `i, (left, right)` mirror the shape of each item: a position, then a pair.

</div>
</predict-q>

### Dicts

Now count how often each pair appears, with a [[dict]]:

```python
counts = {}
for pair in zip(ids, ids[1:]):
    counts[pair] = counts.get(pair, 0) + 1
# counts is {(5, 6): 2, (6, 5): 1, (6, 7): 1}
```

Two things here differ from JavaScript:

- **The key is a tuple.** Tuples are compared by their contents, so `(5, 6)` is the same key every time. A JavaScript `Map` would treat two `[5, 6]` arrays as two keys.
- **A missing key is an error.** `counts[pair]` raises `KeyError`, where JavaScript gives `undefined`. `counts.get(pair, 0)` gives 0 instead.

To pick the winner: `max(counts, key=counts.get)`. Looping over a dict gives its keys, and `key=` is a function that `max` calls on each one to get the value to compare. Here that is the count, so the winner is `(5, 6)`.

<predict-q id="i-max" kind="choice">

`counts` is `{(5, 6): 2, (6, 5): 1, (6, 7): 1}`. Someone forgets `key=` and writes `max(counts)`. What comes back?

- `(5, 6)`, the most frequent pair
- <span data-correct>`(6, 7)`</span>
- `2`, the highest count
- An error

<div slot="reveal">

`(6, 7)`. Without `key=`, `max` compares the keys themselves, and `(6, 7)` is the largest tuple. The counts are never looked at, and nothing warns you.

</div>
</predict-q>

### Comprehensions

A [[comprehension]] builds a new list or dict from a loop, written as one expression. Read it from the middle: the loop first, then the filter, then what is kept.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 240" role="img" aria-label="A list comprehension read in three parts: first the loop, for x in ids; second the filter, if x is greater than 5; third what to keep, x times 10. Below it, the same thing written as a for loop with an if and an append.">
  <text x="10" y="34" font-size="19">[ x*10   for x in ids   if x&gt;5 ]</text>
  <path class="ink" d="M22 42 L70 42 M92 42 L196 42 M216 42 L282 42"/>
  <text x="22" y="66" font-size="16">3. keep</text>
  <text x="112" y="66" font-size="16">1. loop</text>
  <text x="216" y="66" font-size="16">2. filter</text>
  <text class="soft" x="10" y="108" font-size="16">the same thing, unrolled:</text>
  <text x="10" y="138" font-size="18">out = []</text>
  <text x="10" y="164" font-size="18">for x in ids:</text>
  <text x="34" y="190" font-size="18">if x &gt; 5:</text>
  <text x="58" y="216" font-size="18">out.append(x*10)</text>
  <path class="ink hl" d="M178 222 L246 222"/>
</svg>
</figure>

<predict-q id="i-comp" kind="choice">

`ids = [5, 6, 5, 6, 7]`. What is `[x * 10 for x in ids if x > 5]`?

- `[50, 60, 50, 60, 70]`
- <span data-correct>`[60, 60, 70]`</span>
- `[6, 6, 7]`
- `[60, 70]`

<div slot="reveal">

`[60, 60, 70]`. For each `x` in `ids`, if `x > 5`, keep `x * 10`. In JavaScript: `ids.filter(x => x > 5).map(x => x * 10)`.

With curly brackets and `key: value` the same form builds a dict: `{x: x * x for x in ids}` is `{5: 25, 6: 36, 7: 49}`.

</div>
</predict-q>

## Code along

Five steps build a word-pair counter that guesses the next word. Each cell has gaps marked `____`. Fill them and press **Run**. The check tells you what it saw, and each step carries your code into the next.

### Step 1: slice the tokens

A language model learns by guessing the next [[token]] (for now, a word) at every position. So the training data is the same list twice, shifted by one: what the model sees, and what it should answer.

<py-cell id="s1-slice" title="Step 1 · inputs, targets and the last n">
<script type="text/x-python" data-part="starter">
tokens = "the cat sat on the mat the cat ran".split()     # cut at the spaces: a list of 9 words

def inputs_and_targets(tokens):
    inputs = tokens[____]      # every token except the last
    targets = tokens[____]     # every token except the first
    return inputs, targets     # two values, returned as one tuple

def last_n(tokens, n):
    return tokens[____]        # only the last n tokens

x, y = inputs_and_targets(tokens)     # and unpacked again
print(x)
print(y)
print(last_n(tokens, 3))
</script>
<script type="text/x-python" data-part="solution">
tokens = "the cat sat on the mat the cat ran".split()     # cut at the spaces: a list of 9 words

def inputs_and_targets(tokens):
    inputs = tokens[:-1]       # every token except the last
    targets = tokens[1:]       # every token except the first
    return inputs, targets     # two values, returned as one tuple

def last_n(tokens, n):
    return tokens[-n:]         # only the last n tokens

x, y = inputs_and_targets(tokens)     # and unpacked again
print(x)
print(y)
print(last_n(tokens, 3))
</script>
<script type="text/x-python" data-part="check">
_x, _y = inputs_and_targets(["a", "b", "c", "d"])
assert isinstance(_x, list) and isinstance(_y, list), "inputs and targets should both be lists. A single position such as tokens[-1] gives one item. A slice with a colon, such as tokens[:-1], gives a list."
assert _x == ["a", "b", "c"], f"inputs should be every token except the last: ['a', 'b', 'c']. You returned {_x!r}. The slice is tokens[:-1]: start left empty, stop at -1."
assert _y == ["b", "c", "d"], f"targets should be every token except the first: ['b', 'c', 'd']. You returned {_y!r}. The slice is tokens[1:]."
_got = last_n(["a", "b", "c", "d", "e"], 2)
assert _got != "d", "You returned one item. tokens[-n] without a colon is a single item. tokens[-n:] is the last n items."
assert _got == ["d", "e"], f"last_n(['a', 'b', 'c', 'd', 'e'], 2) should be ['d', 'e']. You returned {_got!r}. Count from the right with a negative start: tokens[-n:]."
</script>
<div data-hint>"Except the last" is a slice with an empty start and a stop of <code>-1</code>: <code>tokens[:-1]</code>.</div>
<div data-hint>"Except the first" starts at position 1 and has an empty stop: <code>tokens[1:]</code>.</div>
<div data-hint>The last n items start n places from the right: <code>tokens[-n:]</code>. Keep the colon.</div>
</py-cell>

`x[i]` is what the model sees and `y[i]` is the word it should guess. `last_n` keeps only the most recent tokens, as a model with a limited memory must.

### Step 2: count pairs in a dict

Count how often each word is followed by each other word. This is the same loop the tokenizer lesson uses on bytes.

<py-cell id="s2-count" title="Step 2 · count_pairs" needs="s1-slice">
<script type="text/x-python" data-part="starter">
def count_pairs(tokens):
    counts = {}
    for cur, nxt in zip(tokens, ____):         # each token with the one after it
        counts[(cur, nxt)] = ____ + 1          # the count so far, or 0 if the pair is new
    return counts

counts = count_pairs(tokens)
for i, (pair, n) in enumerate(counts.items()):
    print(i, pair, n)
</script>
<script type="text/x-python" data-part="solution">
def count_pairs(tokens):
    counts = {}
    for cur, nxt in zip(tokens, tokens[1:]):               # each token with the one after it
        counts[(cur, nxt)] = counts.get((cur, nxt), 0) + 1   # the count so far, or 0 if the pair is new
    return counts

counts = count_pairs(tokens)
for i, (pair, n) in enumerate(counts.items()):
    print(i, pair, n)
</script>
<script type="text/x-python" data-part="check">
_got = count_pairs(["a", "b", "a", "b", "c"])
assert isinstance(_got, dict), "count_pairs should return the counts dict."
assert ("a", "a") not in _got, "You paired each token with itself. The second argument of zip should be the list shifted by one: tokens[1:]."
assert _got.get(("a", "b")) == 2, f"('a', 'b') appears twice in a b a b c. You counted {_got.get(('a', 'b'))!r}. Add 1 to the count so far: counts.get((cur, nxt), 0) + 1."
assert _got == {("a", "b"): 2, ("b", "a"): 1, ("b", "c"): 1}, f"Expected {{('a', 'b'): 2, ('b', 'a'): 1, ('b', 'c'): 1}}. You returned {_got!r}."
assert count_pairs(["a"]) == {}, "One token has no pairs, so the result should be an empty dict."
</script>
<div data-hint>"The one after it" is the same list without its first item: <code>tokens[1:]</code>.</div>
<div data-hint><code>counts[(cur, nxt)]</code> raises <code>KeyError</code> the first time a pair is seen. <code>counts.get((cur, nxt), 0)</code> gives 0 instead.</div>
</py-cell>

Seven different pairs, with `('the', 'cat')` seen twice, printed in the order each was first seen. `counts.items()` gives `(key, value)` tuples, and the loop unpacks each into `pair` and `n`.

### Step 3: build a vocabulary with comprehensions

A model works with numbers, not words. So every word gets an id. The name `stoi` ("string to integer") is the one you will see in real model code.

<py-cell id="s3-vocab" title="Step 3 · build_vocab and encode" needs="s1-slice">
<script type="text/x-python" data-part="starter">
def build_vocab(tokens):
    words = sorted(set(tokens))                  # each word once, in alphabetical order
    return {w: i for i, w in ____}               # word -> id

def encode(words, stoi):
    return [____ for w in words if w in stoi]    # the ids of the words we know; skip the rest

stoi = build_vocab(tokens)
print(stoi)
print(encode(tokens, stoi))
print(encode(["the", "dog", "sat"], stoi))
</script>
<script type="text/x-python" data-part="solution">
def build_vocab(tokens):
    words = sorted(set(tokens))                  # each word once, in alphabetical order
    return {w: i for i, w in enumerate(words)}   # word -> id

def encode(words, stoi):
    return [stoi[w] for w in words if w in stoi]   # the ids of the words we know; skip the rest

stoi = build_vocab(tokens)
print(stoi)
print(encode(tokens, stoi))
print(encode(["the", "dog", "sat"], stoi))
</script>
<script type="text/x-python" data-part="check">
_v = build_vocab(["b", "a", "b", "c"])
assert isinstance(_v, dict), "build_vocab should return a dict."
assert _v == {"a": 0, "b": 1, "c": 2}, f"build_vocab(['b', 'a', 'b', 'c']) should number the sorted unique words: {{'a': 0, 'b': 1, 'c': 2}}. You returned {_v!r}. Loop over enumerate(words), which gives (0, 'a'), (1, 'b'), (2, 'c')."
_e = encode(["c", "a", "zzz", "b"], _v)
assert _e != ["c", "a", "b"], "You returned the words themselves. The front of the comprehension is what gets kept: look each word up with stoi[w]."
assert _e == [2, 0, 1], f"encode(['c', 'a', 'zzz', 'b']) should be [2, 0, 1]: look each known word up and skip 'zzz'. You returned {_e!r}."
</script>
<div data-hint><code>enumerate(words)</code> gives <code>(0, 'cat')</code>, <code>(1, 'mat')</code>, … and the comprehension unpacks each into <code>i</code> and <code>w</code>.</div>
<div data-hint>The front of a list comprehension is the value to keep. Here it is the id of the word: <code>stoi[w]</code>.</div>
</py-cell>

`set` removes repeats and `sorted` fixes the order, so the ids are the same on every run. `"dog"` was never seen, so `encode` skips it. The tokenizer lesson has a better answer than skipping.

### Step 4: a function with a default, and key=

Now use the counts: given a word, which words most often come next? Return the `k` most frequent. A caller who leaves `k` out should get only the single best one, so `k` needs a default value in the `def` line.

<py-cell id="s4-next" title="Step 4 · next_words" needs="s1-slice,s2-count">
<script type="text/x-python" data-part="starter">
def next_words(counts, word, k=____):
    # Keep the pairs that start with `word`:  {next word: count}
    after = {nxt: n for (cur, nxt), n in counts.items() if cur == word}
    ranked = sorted(after, key=____, reverse=True)    # most frequent first
    return ranked[:k]

counts = count_pairs(tokens)
print(next_words(counts, "the"))          # k is left out, so its default is used
print(next_words(counts, "the", k=2))     # k passed by name
print(next_words(counts, "dog"))          # a word we never saw
</script>
<script type="text/x-python" data-part="solution">
def next_words(counts, word, k=1):
    # Keep the pairs that start with `word`:  {next word: count}
    after = {nxt: n for (cur, nxt), n in counts.items() if cur == word}
    ranked = sorted(after, key=after.get, reverse=True)    # most frequent first
    return ranked[:k]

counts = count_pairs(tokens)
print(next_words(counts, "the"))          # k is left out, so its default is used
print(next_words(counts, "the", k=2))     # k passed by name
print(next_words(counts, "dog"))          # a word we never saw
</script>
<script type="text/x-python" data-part="check">
_c = {("a", "x"): 1, ("a", "y"): 3, ("a", "z"): 2, ("b", "x"): 9}
_one = next_words(_c, "a")
assert isinstance(_one, list), "next_words should return a list."
assert len(_one) == 1, f"With k left out, next_words should return only the single most frequent next word. You returned {len(_one)} words: {_one!r}. Make the default k=1."
_all = next_words(_c, "a", k=3)
assert _all != ["z", "y", "x"], "You sorted the words by their letters, not by their counts. sorted needs key=after.get: a function that takes a word and returns its count."
assert _all == ["y", "z", "x"], f"After 'a' the counts are y: 3, z: 2, x: 1, so next_words(counts, 'a', k=3) should be ['y', 'z', 'x']. You returned {_all!r}. Rank by count with key=after.get."
assert _one == ["y"], f"The most frequent word after 'a' is 'y'. You returned {_one!r}."
assert next_words(_c, "nope") == [], "A word that was never seen has no next words, so the result should be an empty list."
</script>
<div data-hint>A default is written in the <code>def</code> line: <code>k=1</code>. Callers who leave <code>k</code> out get 1.</div>
<div data-hint><code>key=</code> wants a function that takes one word and returns the number to sort by. <code>after.get</code> is such a function: <code>after.get("cat")</code> is the count of <code>"cat"</code>. Pass it without brackets.</div>
<div data-hint>The same thing written as a small unnamed function: <code>key=lambda w: after[w]</code>.</div>
</py-cell>

Two habits to keep from that function:

- **A [[keyword argument]].** The caller writes `k=2`, naming the parameter, where JavaScript would pass an options object.
- **`key=` takes a function of one item,** not a two-argument comparator like the one JavaScript's `sort` takes. `lambda w: after[w]` is Python's `w => after[w]`. A [[lambda]] holds one expression and no more.

### Step 5: f-strings and assert

Last, show the result and guard it. An [[f-string]] is a string with an `f` in front: anything in curly brackets is worked out and put in. After a colon comes a format: `:.2f` is two digits after the decimal point, and `:>6` is right-aligned in six characters.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 196" role="img" aria-label="The parts of an f-string field. In f, quote, open brace, p colon point 2 f, close brace: p is the value, the colon starts the format, point 2 f means two digits after the decimal point, and greater-than 6 means right-aligned in 6 characters. Without the f in front, nothing is formatted.">
  <text x="16" y="42" font-size="27">f"{p:.2f}"</text>
  <path class="ink hl" d="M58 52 L132 52"/>
  <text x="16" y="88" font-size="17">p      the value</text>
  <text x="16" y="112" font-size="17">:      then how to show it</text>
  <text x="16" y="136" font-size="17">.2f    2 digits after the point</text>
  <text x="16" y="160" font-size="17">&gt;6     right-aligned, 6 wide</text>
  <text class="soft" x="16" y="186" font-size="15">no f in front: the braces print as they are</text>
</svg>
</figure>

An [[assert]] is a line that must be true. If it is false, the program stops and shows the message after the comma. Every check in this course is one. The assert below is already written. It allows a tiny gap instead of testing `total == 1`, because decimal fractions are not stored exactly: `0.1 + 0.2` is `0.30000000000000004`.

<py-cell id="s5-show" title="Step 5 · probabilities and table" needs="s1-slice,s2-count">
<script type="text/x-python" data-part="starter">
def probabilities(counts, word):
    after = {nxt: n for (cur, nxt), n in counts.items() if cur == word}
    total = sum(after.values())
    return {w: n / total for w, n in after.items()}

def table(probs):
    total = sum(probs.values())
    assert abs(total - 1) < 1e-9, f"These probabilities add up to {total}, not 1."
    rows = [f"{____} {____}" for w, p in probs.items()]    # w right-aligned in 6; p with 2 decimals
    return "\n".join(rows)                                 # one row per line

print(table(probabilities(count_pairs(tokens), "the")))
</script>
<script type="text/x-python" data-part="solution">
def probabilities(counts, word):
    after = {nxt: n for (cur, nxt), n in counts.items() if cur == word}
    total = sum(after.values())
    return {w: n / total for w, n in after.items()}

def table(probs):
    total = sum(probs.values())
    assert abs(total - 1) < 1e-9, f"These probabilities add up to {total}, not 1."
    rows = [f"{w:>6} {p:.2f}" for w, p in probs.items()]    # w right-aligned in 6; p with 2 decimals
    return "\n".join(rows)                                  # one row per line

print(table(probabilities(count_pairs(tokens), "the")))
</script>
<script type="text/x-python" data-part="check">
_t = table({"cat": 2 / 3, "mat": 1 / 3})
assert "0.6666" not in _t, "The probability is printed in full. Give it a format after a colon: {p:.2f} means 2 digits after the decimal point."
assert not _t.startswith("cat"), "The word is not right-aligned. {w:>6} pads it on the left to 6 characters: '   cat'."
assert _t == "   cat 0.67\n   mat 0.33", f"table should give two lines, '   cat 0.67' and '   mat 0.33'. You returned {_t!r}. The two fields are {{w:>6}} and {{p:.2f}}, with one space between them."
_one = table({"the": 1.0})
assert _one == "   the 1.00", f"A probability of 1 should print as 1.00. You printed {_one!r}. Without the f at the end, .2 means two digits in all. {{p:.2f}} means two digits after the decimal point."
_five = {w: n / 22 for w, n in zip("vwxyz", (1, 3, 6, 6, 6))}
try:
    table(_five)
except AssertionError:
    raise AssertionError(f"Your assert fired on five correct probabilities. They add up to {sum(_five.values())!r}, because decimal fractions are not stored exactly. Do not compare with ==. Allow a tiny gap: abs(total - 1) < 1e-9.") from None
try:
    table({"cat": 0.5, "mat": 0.4})
except AssertionError as _e:
    assert "0.9" in str(_e), "Keep the message that came with the starter, so that a failure shows the total."
else:
    raise AssertionError("Your assert did not fire for probabilities of 0.5 and 0.4, which add up to 0.9. The condition should be true only when total is 1, give or take a tiny gap: abs(total - 1) < 1e-9. Without abs, every total below 1 passes.")
</script>
<div data-hint>Each gap is a name, a colon and a format. The word is <code>w</code> and the probability is <code>p</code>.</div>
<div data-hint>The two fields are <code>{w:&gt;6}</code> and <code>{p:.2f}</code>, with one space between them.</div>
<div data-hint>If the check says your assert fired: decimal fractions are stored approximately, so <code>0.1 + 0.2</code> is <code>0.30000000000000004</code>. Keep the tiny gap the starter allows: <code>abs(total - 1) &lt; 1e-9</code>.</div>
</py-cell>

After `the` came `cat` twice and `mat` once, so the table says `cat 0.67` and `mat 0.33`. That is a complete, very small language model: given a word, a probability for each word that could come next. Run it on your own sentence. Then add `"dog"` to the list of words and read what the assert says.

<py-cell id="s6-yours" title="Your counter on your own text" needs="s1-slice,s2-count,s5-show">
<script type="text/x-python" data-part="starter">
tokens = "the cat sat on the mat the cat ran".split()     # put your own sentence here
counts = count_pairs(tokens)

for word in ["the", "cat"]:
    print(f"after {word!r}:")
    print(table(probabilities(counts, word)))
</script>
</py-cell>

## Break it

<break-it id="b1">

**Experiment 1: a default that remembers.** `remember` adds a token to a history list. The list is optional, so it has a default of `[]`. The cell calls it twice, each time without a list.

<predict-q id="b1-p" kind="choice">

What does the second call print?

- `['cat']`
- <span data-correct>`['the', 'cat']`</span>
- `['the']`
- An error

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the shared default">
<script type="text/x-python" data-part="starter">
def remember(token, history=[]):
    history.append(token)
    return history

def remember_fixed(token, history=None):
    if history is None:           # None means "the caller gave no list"
        history = []              # so make a new one, on every call
    history.append(token)
    return history

print(remember("the"))
print(remember("cat"))
</script>
</py-cell>

<div slot="why">

`['the', 'cat']`. The Python tutorial marks this as an "Important warning": "The default value is evaluated only once." The `[]` is made when the `def` line runs, not on each call, so every call that leaves `history` out gets that same list. JavaScript does the opposite: MDN notes that there "a new object is created each time the function is called."

In an AI app this is a real leak. A chat helper written as `def ask(question, messages=[])` keeps one list for the whole server process, so one user's conversation shows up in the next user's.

`remember_fixed` is the cure. `None` is Python's `null`, and `x is None` is the test for it. Change both calls to `remember_fixed` and run again: `['the']`, then `['cat']`. The rule: never use a list or a dict as a default.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a word that is not in the dict.** `stoi` knows three words. The second call asks for `"dog"`.

<predict-q id="b2-p" kind="choice">

What does the second `print` show?

- `2 ids`, with `None` in place of the missing word
- `1 ids`, because the missing word is skipped
- <span data-correct>Nothing. It raises `KeyError`</span>
- `2 ids`, with `-1` in place of the missing word

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · read the traceback" expect-error>
<script type="text/x-python" data-part="starter">
stoi = {"cat": 0, "mat": 1, "the": 2}

def encode(words):
    return [stoi[w] for w in words]

def report(words):
    ids = encode(words)
    return f"{len(ids)} ids"

print(report(["the", "cat"]))
print(report(["the", "dog"]))
</script>
</py-cell>

<div slot="why">

`KeyError: 'dog'`. In JavaScript `stoi["dog"]` is `undefined`, the program carries on, and the damage shows up far from the cause. Python stops at the line that asked.

Open **Full traceback** under the error. A [[traceback]] is the list of calls that were in progress when the error happened. Read it from the bottom:

```
Traceback (most recent call last):
  File "your code", line 11, in <module>
    print(report(["the", "dog"]))
          ~~~~~~^^^^^^^^^^^^^^^^
  File "your code", line 7, in report
    ids = encode(words)
  File "your code", line 4, in encode
    return [stoi[w] for w in words]
            ~~~~^^^
KeyError: 'dog'
```

1. **The last line says what went wrong:** the kind of error and its detail. Here the key `'dog'` was missing.
2. **The entry just above says where:** line 4, inside `encode`. The `~~~~^^^` marks sit under the exact part of the line that failed: `stoi[w]`.
3. **The entries above that say how you got there:** line 11 called `report`, which called `encode` on line 7. The most recent call is last.

Two ways to fix it. To skip unknown words, add `if w in stoi` to the end of the comprehension. To get `None` for them, use `stoi.get(w)`.

</div>
</break-it>

## In real models

"Real models" here means real AI code. The well-known pieces of it below use the constructs from this lesson, and use them the same way. Every line below is copied from the linked file. Only the spaces at the start of some lines were removed.

**minbpe**, the reference tokenizer that the tokenizer lesson follows. A slice, `zip`, a tuple as a dict key and `.get`, all in two lines ([base.py, lines 20 to 21](https://github.com/karpathy/minbpe/blob/29bee94abd4dcb2bc1f12c3426c5fea04f893baf/minbpe/base.py#L20-L21)):

```python
for pair in zip(ids, ids[1:]): # iterate consecutive elements
    counts[pair] = counts.get(pair, 0) + 1
```

Then an `assert` as a guard, a dict comprehension, `max` with `key=`, and a `lambda` ([basic.py](https://github.com/karpathy/minbpe/blob/cf120a4eab2cd194d014320dd8d92ceb42487af9/minbpe/basic.py#L21)):

```python
assert vocab_size >= 256
...
vocab = {idx: bytes([idx]) for idx in range(256)} # int -> bytes
...
pair = max(stats, key=stats.get)
...
pair = min(stats, key=lambda p: self.merges.get(p, float("inf")))
```

**nanoGPT**, preparing its training text. `with` and a file, an f-string with a format (`:,` adds thousands separators), a dict comprehension over `enumerate`, a list comprehension, and a slice that keeps the first 90% ([prepare.py](https://github.com/karpathy/nanoGPT/blob/36c7db8c44486cb543dcdc101dcc897ffede6be9/data/shakespeare_char/prepare.py#L19-L39)):

```python
with open(input_file_path, 'r') as f:
    data = f.read()
...
print(f"vocab size: {vocab_size:,}")
...
stoi = { ch:i for i,ch in enumerate(chars) }
...
def encode(s):
    return [stoi[c] for c in s] # encoder: take a string, output a list of integers
...
train_data = data[:int(n*0.9)]
```

**microgpt**, a whole language model in about 200 lines of plain Python. A comprehension with a condition that reads a file, the `Value` class with `__add__`, `zip` inside a comprehension, unpacking, and an f-string with formats ([microgpt.py](https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95)):

```python
docs = [line.strip() for line in open('input.txt') if line.strip()]
...
class Value:
    ...
    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        return Value(self.data + other.data, (self, other), (1, 1))
...
matrix = lambda nout, nin, std=0.08: [[Value(random.gauss(0, std)) for _ in range(nin)] for _ in range(nout)]
...
x = [t + p for t, p in zip(tok_emb, pos_emb)] # joint token and position embedding
...
token_id, target_id = tokens[pos_id], tokens[pos_id + 1]
...
print(f"step {step+1:4d} / {num_steps:4d} | loss {loss.data:.4f}", end='\r')
```

That `Value` is the class you can start yourself in Go deeper. `matrix` is a nested comprehension, which makes a new list for every row. The older library it grew from, micrograd, ends its `Value` with a `__repr__` of the same kind ([engine.py, lines 93 to 94](https://github.com/karpathy/micrograd/blob/5bb639209a5217b543d899dfc23ea968252fa9c1/micrograd/engine.py#L93-L94)):

```python
def __repr__(self):
    return f"Value(data={self.data}, grad={self.grad})"
```

**A vendor library.** The first example in the README of Anthropic's Python library. Every argument is passed by name, and the conversation is a list of dicts ([README](https://github.com/anthropics/anthropic-sdk-python/blob/main/README.md)):

```python
message = client.messages.create(
    max_tokens=1024,
    messages=[
        {
            "role": "user",
            "content": "Hello, Claude",
        }
    ],
    model="claude-opus-5-6",
)
```

And the same vendor's streaming example ([Streaming Messages](https://platform.claude.com/docs/en/build-with-claude/streaming)). `with` opens the connection and closes it when the block ends, even after an error. The `for` loop receives the reply a piece at a time, while it is still being written:

```python
with client.messages.stream(
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello"}],
    model="claude-opus-5-6",
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
```

What lasts:

- **AI code is ordinary Python around a few heavy libraries.** The loops, dicts and classes are the ones in this lesson. The arithmetic on millions of numbers is handed to a library such as NumPy (the next lesson) or PyTorch. The PyTorch authors put "Be Pythonic" first among their design principles, and wrote that "every aspect of PyTorch is a regular Python program under the full control of its user."
- **Short and dense is the house style.** Research code leans on slices, `zip` and comprehensions, so one line often does what ten lines do elsewhere. Read such a line from the inside out: find the loop first, then the filter, then what is kept.
- **Calls are made with keyword arguments, and data travels as lists of dicts.** Both examples from Anthropic's library above work this way.
- **`assert` is used as a cheap guard,** in research code and in every exercise here.

<right-now checked="2026-12-25">

**Python version.** The cells on this site run Python 3.14 in your browser, through Pyodide 314.0.8. Python 3.14 was released on 7 October 2025. Rules and changes you will meet:

- "Dictionary order is guaranteed to be insertion order" since Python 3.7.
- `zip(a, b, strict=True)`, which raises an error when the lengths differ, exists since Python 3.10.
- Since Python 3.12 an f-string may reuse its own quote character inside the curly brackets, and a list, dict or set comprehension no longer adds an entry of its own to a traceback.
- Python 3.14 adds a second kind of prefixed string. `t"..."` looks like an f-string but gives back a `Template` object, not a string. Type hints are also no longer worked out at the moment a function is defined.

**Where Python stands.** GitHub's yearly Octoverse report, in its own words. October 2024: "Python overtook JavaScript as the most popular language on GitHub". October 2025: "TypeScript overtook both Python and JavaScript in August 2025", while "Python remains dominant for AI and data science workloads" and "now powers nearly half of all new AI repositories". October 2026: "That order held in 2026, with TypeScript first, Python second, and JavaScript third."

**Vendor libraries.** Anthropic's Python library states "Python 3.10+" as its requirement, and its README example uses the model id `claude-opus-5-6` (README last changed 20 December 2026). <claim-tag kind="documented"></claim-tag>

Sources: [What's new in Python 3.14](https://docs.python.org/3.14/whatsnew/3.14.html) · [What's New In Python 3.12](https://docs.python.org/3.14/whatsnew/3.12.html) · [Built-in Types: dict](https://docs.python.org/3.14/builtins/stdtypes.html#mapping-types-dict) · [Built-in Functions: zip](https://docs.python.org/3.14/builtins/functions.html#zip) · [Pyodide](https://pyodide.org/en/stable/index.html) · [Octoverse 2024](https://blog.github.com/news-insights/octoverse/octoverse-2024/) · [Octoverse 2025](https://blog.github.com/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/) · [Octoverse 2026](https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/) · [anthropic-sdk-python README](https://github.com/anthropics/anthropic-sdk-python/blob/main/README.md)

</right-now>

**What to do with this as an engineer**

1. When a cell fails, read the last line of the error first, then the line number just above it.
2. Never use a list or a dict as a default argument. Use `None`.
3. Before you `zip` two lists that should match, check their lengths or pass `strict=True`.
4. After any step you are unsure of, write an `assert` with a message. It costs one line and turns a silent wrong answer into a loud one.
5. When a change shows up where you did not expect it, ask `a is b`: are these two names for one list?

## Go deeper

### Python for people who know another language

One row per construct. The last column is the part that catches people.

| Construct | Python | JavaScript or Java | Where Python bites |
|---|---|---|---|
| Blocks | a colon, then indented lines | curly brackets | Indentation is the structure. One line indented wrongly is a different program, or an `IndentationError`. |
| Length | `len(a)` | `a.length`, `a.size()` | It is a function, for lists, dicts and strings alike. |
| Last item | `a[-1]` | `a.at(-1)` | Negative positions count from the right. `a[-1]` on an empty list is an `IndexError`. |
| Slice | `a[1:3]`, `a[::-1]` | `a.slice(1, 3)`, `a.toReversed()` | The stop is not included. A slice out of range is silent; a single position out of range raises. |
| Tuple | `(5, 6)` | none in JavaScript; a record in Java | Cannot be changed. Compared by contents, so it works as a dict key. `(5)` is just 5; a one-item tuple is `(5,)`. |
| Dict | `d[k]`, `d.get(k, 0)`, `k in d` | `Map`, `LinkedHashMap` | `d[k]` raises `KeyError` when the key is missing. Order is the order of first insertion. |
| Loop with position | `for i, x in enumerate(a)` | `a.entries()`, or an index loop | Writing `range(len(a))` works but is seldom needed. |
| Two lists at once | `zip(a, b)` | `Iterator.zip([a, b])` in new JavaScript; otherwise an index loop | Stops at the shorter list without a word. `strict=True` makes that an error. |
| Counting loop | `range(n)`, `range(a, b, step)` | `for (i = a; i < b; i += step)` | The stop is not included. |
| Comprehension | `[f(x) for x in a if ok(x)]` | `a.filter(ok).map(f)` | The result comes first and the filter last. |
| Default argument | `def f(x, k=1)` | default parameters | The default is made once, when `def` runs. |
| Keyword argument | `f(x, k=2)` | an options object | After a `*` in the `def` line, arguments must be passed by name. |
| Extra arguments | `*args`, `**kwargs` | rest parameters `...args` | `*args` is a tuple of the extra positional arguments, `**kwargs` a dict of the extra named ones. |
| Small function | `lambda x: x * 2` | `x => x * 2` | One expression only. No statements. |
| Sort or pick by | `sorted(a, key=len)`, `max(d, key=d.get)` | a comparator `(a, b) => …` | `key` takes one item and returns what to compare. It is not a comparator. |
| Sorting in place | `a.sort()` returns `None` | `a.sort()` returns the array | `a = a.sort()` leaves you with `None`. Use `sorted(a)` for a new list. |
| Class | `def __init__(self, x)` | a constructor, `this` | `self` is written out as the first parameter of every method. |
| Special methods | `__repr__`, `__add__`, `__len__` | `toString()`; no operator overloading | Python calls them for you: `print(v)`, `a + b`, `len(v)`. |
| String formatting | `f"{x:.2f}"` | a template literal with `x.toFixed(2)` | Forget the `f` and the curly brackets are printed as they are. |
| True and false | `None`, `0`, `""`, `[]`, `{}` are false | `[]` and `{}` are true in JavaScript | `if x:` cannot tell 0 from "missing". |
| Nothing | `None`, tested with `x is None` | `null` and `undefined` | A function with no `return` gives back `None`. |
| Same value or same object | `==` or `is` | `equals` or `==` in Java | `[1, 2] == [1, 2]` is `True`; `[1, 2] is [1, 2]` is `False`. The opposites are `!=` and `is not`. |
| Logic | `and`, `or`, `not` | `&&`, `!` | `or` gives back one of its two sides, not `True` or `False`: `0 or 5` is 5. |
| Division | `7 / 2` is 3.5, `7 // 2` is 3 | `7 / 2` is 3 for Java ints | `/` always gives a decimal number. `**` is "to the power of". |
| Joining text | `"-".join(parts)` | `parts.join("-")` | `join` belongs to the separator, not to the list. |
| Imports | `import math`, `from math import sqrt`, `import numpy as np` | `import … from …` | `import x as y` only renames. `np` for NumPy is a habit, not a rule. |

What this lesson leaves out on purpose: decorators, `async` and `await`, the `match` statement, exceptions beyond reading them, and how packages are installed. Each is explained in the lesson that first needs it.

### How a slice is worked out

Here is the explorer from Play again, with a step-by-step view under it. Type a list and a slice, then press play or step forward. It stops twice to ask what you expect.

<slice-play id="slice-deep" slice="-2:"></slice-play>

<flow-player flow="slice-steps" input-from="#slice-deep" title="A slice, one step at a time"></flow-player>

Both follow the rule in the Python reference exactly. For `s[i:j]` with a list of length `n`:

1. An empty `i` becomes 0. An empty `j` becomes `n`.
2. A negative `i` or `j` has `n` added to it: "the index is relative to the end of sequence s: `len(s) + i` or `len(s) + j` is substituted."
3. Anything still below 0 becomes 0, and anything above `n` becomes `n`. This is why a slice never raises.
4. The result is the items at positions `k` with `i <= k < j`. If `i` is not less than `j`, the result is empty.

With a step, `s[i:j:k]`, the positions are `i`, `i + k`, `i + 2k` and so on, "stopping when j is reached (but never including j)". A negative step walks from right to left, and then the empty values mean the opposite ends. `s[::-1]` is the whole list reversed.

Three consequences are worth knowing:

- **A slice is a copy, one level deep.** The tutorial: "All slice operations return a new list containing the requested elements." The outer list is new, but any lists inside it are shared. This is called a [[shallow copy]], and the next section shows where it bites.
- **`-0` is 0.** The reference says so in passing: "But note that -0 is still 0." So `tokens[-n:]` with `n = 0` is `tokens[0:]`, the whole list, when you wanted none of it. `last_n` from step 1 has this bug. Guard it with `if n == 0: return []`.
- **Strings slice the same way.** `"tokenizer"[:5]` is `"token"`. Text is cut into fixed-size pieces this way in the lessons on search.

The same thing in real Python. Change a line and press **Run**.

<py-cell id="d-slices" title="Scratchpad · slices">
<script type="text/x-python" data-part="starter">
a = ["the", "cat", "sat", "on", "the", "mat"]

print(a[1:])       # try a[:-1], a[-2:], a[::2], a[::-1]
print(a[-1])       # one item, not a list. Now try a[6]
print(a[2:99])     # runs off the end. Is that an error?
</script>
</py-cell>

### Names, copies and one row twice

`b = a` does not copy a list. It gives the same list a second name, called an [[alias]], so a change made through `b` shows up through `a`. JavaScript and Java treat arrays and objects the same way. Type your own list and watch each line run.

<div><label for="names-list">Your list</label> <input id="names-list" type="text" value="[1, 2, 3]" autocomplete="off"></div>

<flow-player flow="py-names" input-from="#names-list" title="Two names, one list"></flow-player>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 230" role="img" aria-label="Two names, a and b, both point at one list, 1, 2, 3. The idea that b = a makes a copy is crossed out. The right way to copy is b = a[:], or a.copy(), or list(a).">
  <path class="ink" d="M150 24 L304 24 L304 74 L150 74 Z"/>
  <text x="178" y="58" font-size="22">[1, 2, 3]</text>
  <text x="34" y="42" font-size="24">a</text>
  <path class="ink" d="M58 36 L140 42 M130 35 L141 42 L130 49"/>
  <text x="34" y="86" font-size="24">b</text>
  <path class="ink" d="M58 78 L140 60 M128 56 L141 60 L132 69"/>
  <text x="96" y="112" font-size="17">one list, two names</text>
  <text x="14" y="154" font-size="18">b = a   makes a copy</text>
  <path class="ink no" d="M10 148 L208 148"/>
  <text x="14" y="190" font-size="18">b = a[:]   is a copy</text>
  <path class="ink hl" d="M56 196 L98 196"/>
  <text class="soft" x="14" y="214" font-size="15">so are a.copy() and list(a)</text>
</svg>
</figure>

Lists and dicts are [[mutable]], which means changeable in place. Numbers, strings and tuples are not, so sharing those is safe, as long as what is inside them cannot change either.

Aliasing also catches people who never wrote `b = a`. You need a table with 2 rows and 3 columns, all zeros, to fill in later. `[0] * 3` gives one row, so `[[0] * 3] * 2` should give two. Run the cell, which sets one cell of the table to 1.

<py-cell id="d-grid" title="Try it · one row, twice">
<script type="text/x-python" data-part="starter">
grid = [[0] * 3] * 2          # looks like 2 rows of 3 zeros
# grid = [[0] * 3 for _ in range(2)]     # the fix: build each row separately

grid[0][0] = 1
print(grid)
print(grid[0] is grid[1])     # are the two rows the same object?
</script>
</py-cell>

It prints `[[1, 0, 0], [1, 0, 0]]` and `True`. `* 2` does not copy the row. It puts the same row in the list twice: two positions, one list. `is` asks "are these the very same object?", which is the question to ask whenever a change shows up somewhere you did not expect.

Now uncomment the second line and run again: `[[1, 0, 0], [0, 0, 0]]` and `False`. The comprehension runs `[0] * 3` once per row, so each row is a new list. This matters as soon as you store a model's numbers in nested lists. A table of weights built with `*` would have every row tied to every other row. microgpt, quoted in In real models, builds its tables with a nested comprehension.

### Loops: unpacking, and a comprehension unrolled

Two cells to run. The first is the kind of loop that the question in The idea asked about. The brackets in `i, (left, right)` are needed, because each item from `enumerate` has two parts: a position, and a pair.

<py-cell id="d-unpack" title="Try it · each item with the next">
<script type="text/x-python" data-part="starter">
ids = [5, 6, 5, 6, 7]

for i, (left, right) in enumerate(zip(ids, ids[1:])):
    print(i, left, right)

# Change ids[1:] to ids[2:] and run again. How many lines now, and why?
</script>
</py-cell>

The second shows that a comprehension is a loop. Press **Step through** to watch the loop fill `out`. The last line builds the same list in one go.

<py-cell id="d-unroll" title="Watch it · a comprehension is a loop" trace>
<script type="text/x-python" data-part="starter">
ids = [5, 6, 5, 6, 7]

out = []
for x in ids:
    if x > 5:
        out.append(x * 10)

same = [x * 10 for x in ids if x > 5]
print(out, same)
</script>
</py-cell>

### Functions: every kind of argument

You will read signatures such as `max(iterable, /, *, key=None)` in the documentation. The pieces:

- Arguments are **positional** (matched by order) or **keyword** (matched by name, `k=2`).
- `*args` in a `def` line collects any extra positional arguments into a tuple. `**kwargs` collects any extra keyword arguments into a dict.
- In a call, the same stars work in reverse: `f(*items)` spreads a list into positional arguments, and `f(**options)` spreads a dict into keyword arguments.
- In a signature, a bare `*` means "everything after this must be passed by name", and a `/` means "everything before this must be passed by position".

Libraries for models use `**kwargs` heavily, to pass settings through several layers of functions without naming each one. The cost is that a misspelt setting may be passed along silently instead of being rejected.

<py-cell id="d-args" title="Read it · *args and **kwargs">
<script type="text/x-python" data-part="starter">
def call_model(prompt, *args, temperature=1.0, **kwargs):
    print("prompt:", prompt)
    print("  args:", args)                # extra positional arguments, as a tuple
    print("  temperature:", temperature)
    print("  kwargs:", kwargs)            # extra keyword arguments, as a dict

call_model("hi")
call_model("hi", "extra", 42, temperature=0.2, max_tokens=100, stop=["\n"])

options = {"temperature": 0, "max_tokens": 5}
call_model("hi", **options)               # ** spreads a dict into keyword arguments
</script>
</py-cell>

### Generators and yield

A function that contains `yield` is a [[generator]]. Calling it runs nothing. It gives back an object that you loop over. Each time the loop asks for the next value, the function runs until its next `yield`, hands that value over, and pauses there with all its local variables kept. The tutorial describes it as: "Each time `next()` is called on it, the generator resumes where it left off."

This is how training code feeds a model a few examples at a time without loading everything into memory, and it is the shape of every streamed reply: values arrive one by one, when they are ready. The nearest thing in JavaScript is a generator function, `function*`.

<py-cell id="d1-batches" title="Exercise · batches with yield">
<script type="text/x-python" data-part="starter">
def batches(items, size):
    for start in range(0, len(items), ____):       # 0, size, 2 * size, ...
        ____                                       # hand over items[start:start + size] with yield

gen = batches(list(range(7)), 3)
print(gen)                  # a generator object: nothing has run yet
for batch in gen:
    print(batch)
</script>
<script type="text/x-python" data-part="solution">
def batches(items, size):
    for start in range(0, len(items), size):       # 0, size, 2 * size, ...
        yield items[start:start + size]            # hand over one batch, then pause here

gen = batches(list(range(7)), 3)
print(gen)                  # a generator object: nothing has run yet
for batch in gen:
    print(batch)
</script>
<script type="text/x-python" data-part="check">
import types
_g = batches([1, 2, 3, 4, 5, 6, 7], 3)
assert isinstance(_g, types.GeneratorType), "batches should be a generator. Use yield inside the loop, not return, and do not build a list first."
assert next(_g) == [1, 2, 3], "The first batch of [1, 2, 3, 4, 5, 6, 7] with size 3 should be [1, 2, 3]. Yield the slice items[start:start + size]."
assert list(_g) == [[4, 5, 6], [7]], "After the first batch, the rest should be [4, 5, 6] and then [7]. The last batch may be short. Is the step of range equal to size?"
assert list(batches([], 3)) == [], "An empty list gives no batches."
</script>
<div data-hint>The third argument of <code>range</code> is the step. Here the step is <code>size</code>.</div>
<div data-hint>Replace the second gap with a whole line: <code>yield items[start:start + size]</code>. The slice never raises, so the short last batch needs no special case.</div>
</py-cell>

A comprehension in round brackets is a generator too: `sum(x * x for x in ids)` adds the squares without building a list first.

### Files and with

`with` runs a block and guarantees a clean-up when the block ends, whether it ends normally or with an error. For a file, the clean-up is closing it. The tutorial: "It is good practice to use the `with` keyword when dealing with file objects." It is Java's try-with-resources.

Looping over an open file gives one line at a time, each still ending in its newline character (the last line of a file may have none). `line.strip()` removes spaces and newlines from both ends.

<py-cell id="d2-file" title="Exercise · read a file into a clean list">
<script type="text/x-python" data-part="starter">
import os, tempfile

path = os.path.join(tempfile.gettempdir(), "names.txt")
with open(path, "w", encoding="utf-8") as f:        # "w" means write
    f.write("emma\nolivia\n\n  ava  \n\nisabella\n")

def read_docs(path):
    with open(path, encoding="utf-8") as f:
        return [____ for line in f if ____]          # strip each line, and skip the empty ones

docs = read_docs(path)
print(docs)
</script>
<script type="text/x-python" data-part="solution">
import os, tempfile

path = os.path.join(tempfile.gettempdir(), "names.txt")
with open(path, "w", encoding="utf-8") as f:        # "w" means write
    f.write("emma\nolivia\n\n  ava  \n\nisabella\n")

def read_docs(path):
    with open(path, encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]   # strip each line, and skip the empty ones

docs = read_docs(path)
print(docs)
</script>
<script type="text/x-python" data-part="check">
_d = read_docs(path)
assert all(not s.endswith("\n") for s in _d), f"Some lines still end with a newline: {_d!r}. Looping over a file gives each line with its newline. line.strip() removes it."
assert "" not in _d, f"Empty lines were kept: {_d!r}. Add a condition at the end: if line.strip(). An empty string counts as false."
assert _d == ["emma", "olivia", "ava", "isabella"], f"Expected ['emma', 'olivia', 'ava', 'isabella']. You returned {_d!r}."
</script>
<div data-hint>Keep <code>line.strip()</code>, the line without its newline and outer spaces.</div>
<div data-hint>A blank line is <code>"\n"</code>, which counts as true. Stripped, it is <code>""</code>, which counts as false. So the condition is <code>if line.strip()</code>.</div>
</py-cell>

Your comprehension is how microgpt reads its training data. The line is quoted in In real models.

### None, zero and "or"

In an `if`, `None`, `0`, `""`, `[]` and `{}` all count as false, so `if not counts:` means "if the dict is empty". This is [[truthiness]]. JavaScript differs: there `[]` and `{}` count as true.

`None` is Python's `null`. Test for it with `x is None`, because `if not x` also catches a real 0 and an empty list.

A common shortcut for "use a default when nothing was given" is `x or default`. It is wrong whenever a false-looking value is a real setting:

```python
def pick_temperature(temperature=None):
    return temperature or 1.0        # bug: 0 is a real temperature
```

Temperature is a setting you will meet in the lesson on sampling, and 0 is one of its most used values. With this code, a caller who asks for 0 silently gets 1.0.

<py-cell id="d3-none" title="Exercise · keep the zero">
<script type="text/x-python" data-part="starter">
def pick_temperature(temperature=None):
    # None means "the caller did not say": use 1.0. Zero is a real setting and must stay 0.
    return 1.0 if ____ else temperature

print(pick_temperature())
print(pick_temperature(0.7))
print(pick_temperature(0))
</script>
<script type="text/x-python" data-part="solution">
def pick_temperature(temperature=None):
    # None means "the caller did not say": use 1.0. Zero is a real setting and must stay 0.
    return 1.0 if temperature is None else temperature

print(pick_temperature())
print(pick_temperature(0.7))
print(pick_temperature(0))
</script>
<script type="text/x-python" data-part="check">
assert pick_temperature() == 1.0, "With no argument the result should be the default, 1.0."
assert pick_temperature(0.7) == 0.7, "A temperature that was given should come back unchanged."
_z = pick_temperature(0)
assert _z == 0, f"pick_temperature(0) returned {_z!r}. Zero counts as false, so 'not temperature' throws it away just as 'temperature or 1.0' did. Test only for the missing value: temperature is None."
</script>
<div data-hint><code>a if condition else b</code> is Python's <code>condition ? a : b</code>.</div>
<div data-hint>The only value that means "not given" is <code>None</code>. Test for exactly that: <code>temperature is None</code>.</div>
</py-cell>

### A class with dunder methods

A later lesson builds a neural network from one small class called `Value`, which wraps a number. Start it here. Python calls methods with double underscores in their names by itself, at set moments. People call them [[dunder methods|dunder-method]], short for "double underscore".

<py-cell id="d-class" title="Exercise · class Value">
<script type="text/x-python" data-part="starter">
class Value:
    def __init__(self, data):
        self.data = ____                 # keep the number on this object

    def __repr__(self):                  # the text that print() shows
        return f"Value({self.data})"

    def __add__(self, other):            # Python calls this for:  self + other
        return Value(____)

a = Value(2.0)
b = Value(3.5)
print(a)
print(a + b)
print([a, b])
</script>
<script type="text/x-python" data-part="solution">
class Value:
    def __init__(self, data):
        self.data = data                 # keep the number on this object

    def __repr__(self):                  # the text that print() shows
        return f"Value({self.data})"

    def __add__(self, other):            # Python calls this for:  self + other
        return Value(self.data + other.data)

a = Value(2.0)
b = Value(3.5)
print(a)
print(a + b)
print([a, b])
</script>
<script type="text/x-python" data-part="check">
_a, _b = Value(2), Value(3)
assert getattr(_a, "data", None) == 2, f"Value(2).data should be 2. Yours is {getattr(_a, 'data', 'missing')!r}. In __init__, store the argument: self.data = data."
_s = _a + _b
assert not isinstance(_s, (int, float)), "a + b gave back a plain number. Wrap it, so that the result is a Value too: return Value(self.data + other.data)."
assert isinstance(_s, Value), f"a + b should be a new Value. You returned {_s!r}."
assert _s.data == 5, f"Value(2) + Value(3) should hold 5. Yours holds {_s.data!r}. Add the two numbers inside: self.data + other.data."
assert _a.data == 2 and _b.data == 3, "a + b must not change a or b. Build a new Value and leave self.data alone."
assert repr(_s) == "Value(5)", f"repr should be 'Value(5)'. Yours is {repr(_s)!r}."
</script>
<div data-hint><code>__init__</code> runs when you write <code>Value(2.0)</code>. Its job is to store what it was given: <code>self.data = data</code>.</div>
<div data-hint>The number inside each Value is <code>.data</code>. Add those two numbers and wrap the sum: <code>Value(self.data + other.data)</code>.</div>
<div data-hint>If you see <code>RecursionError</code>, you wrote <code>self + other</code> inside <code>__add__</code>, which calls <code>__add__</code> again without end.</div>
</py-cell>

Delete the two `__repr__` lines and run again. Python falls back to something like `<__main__.Value object at 0x…>`, which tells you nothing. Put them back.

In Java terms: `__init__` is the constructor, `self` is `this` written out as the first parameter, and `__repr__` is `toString()`. Fields are not declared; they exist once `__init__` assigns them. `__add__` has no match in Java or JavaScript: it decides what `+` means for your class, which is why model code can be written as plain arithmetic.

### More dunder methods

`a + b` calls `a.__add__(b)`. If `a` does not know how to add a `b`, Python gives `b` a chance by calling `b.__radd__(a)`, the "reflected" version. This matters sooner than you would think: `sum(values)` starts from the plain number 0, so its first step is `0 + values[0]`. An `int` cannot add a `Value`, so without `__radd__` the call fails.

<py-cell id="d4-dunder" title="Exercise · make * and sum() work">
<script type="text/x-python" data-part="starter">
class Value:
    def __init__(self, data):
        self.data = data

    def __repr__(self):
        return f"Value({self.data})"

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)    # accept plain numbers too
        return Value(self.data + other.data)

    def __mul__(self, other):               # self * other
        other = other if isinstance(other, Value) else Value(other)
        return Value(____)

    def __radd__(self, other):              # other + self, when other does not know how
        return ____

print(Value(2) * Value(4))
print(Value(2) + 1)
print(sum([Value(1), Value(2), Value(3)]))      # starts with 0 + Value(1)
</script>
<script type="text/x-python" data-part="solution">
class Value:
    def __init__(self, data):
        self.data = data

    def __repr__(self):
        return f"Value({self.data})"

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)    # accept plain numbers too
        return Value(self.data + other.data)

    def __mul__(self, other):               # self * other
        other = other if isinstance(other, Value) else Value(other)
        return Value(self.data * other.data)

    def __radd__(self, other):              # other + self, when other does not know how
        return self + other

print(Value(2) * Value(4))
print(Value(2) + 1)
print(sum([Value(1), Value(2), Value(3)]))      # starts with 0 + Value(1)
</script>
<script type="text/x-python" data-part="check">
_m = Value(3) * Value(4)
assert isinstance(_m, Value) and _m.data == 12, f"Value(3) * Value(4) should be Value(12). You returned {_m!r}. Multiply the two numbers inside: self.data * other.data."
assert (Value(3) * 2).data == 6, "Value(3) * 2 should work with a plain number on the right."
try:
    _r = 1 + Value(2)
except TypeError:
    raise AssertionError("1 + Value(2) raised TypeError. The int 1 does not know how to add a Value, so Python asks the Value through __radd__. Return self + other from it.") from None
assert isinstance(_r, Value) and _r.data == 3, f"1 + Value(2) should be Value(3). You returned {_r!r}. __radd__ can simply return self + other."
_s = sum([Value(1), Value(2), Value(3)])
assert isinstance(_s, Value) and _s.data == 6, f"The sum of Value(1), Value(2), Value(3) should be Value(6). You returned {_s!r}."
</script>
<div data-hint><code>__mul__</code> is <code>__add__</code> with a different sign: <code>Value(self.data * other.data)</code>.</div>
<div data-hint>Adding is the same in either order, so <code>__radd__</code> can hand the work to <code>__add__</code>: <code>return self + other</code>. Do not write <code>other + self</code>, which would call <code>__radd__</code> again without end.</div>
</py-cell>

Your `__radd__` is in the real class word for word: `def __radd__(self, other): return self + other` is line 52 of microgpt.

Optional viewing: Karpathy writes this class from an empty file in ["The spelled-out intro to neural networks and backpropagation: building micrograd"](https://www.youtube.com/watch?v=VMj-3S1tku0) (16 Aug 2022). The matching chapter is [starting the core Value object, at 19:09](https://www.youtube.com/watch?v=VMj-3S1tku0&t=1149s).

### Type hints: read them, do not trust them

Modern Python code writes types next to names: `def scale(x: float, factor: float = 2.0) -> float`. These are [[type hints|type-hint]]. They look like the types in TypeScript or Java, with one large difference, stated in the documentation: "The Python runtime does not enforce function and variable type annotations." Separate tools read them: editors, and checkers that you run like a linter.

<py-cell id="d-hints" title="Read it · hints are not checked when the code runs">
<script type="text/x-python" data-part="starter">
def scale(x: float, factor: float = 2.0) -> float:
    return x * factor

print(scale(1.5))
print(scale("ab", 3))          # the hint says float, and Python runs it anyway
print(scale.__annotations__)   # the hints are stored, for tools to read
</script>
</py-cell>

Hints you will see in AI code: `list[int]` (a list of ints), `dict[str, int]`, `tuple[int, int]`, `str | None` (a string or `None`), and `-> None` for a function that returns nothing.

### Reading a traceback, in full

The three rules from Break it cover most cases. The rest:

- **Start at the bottom, then find your own code.** When the error happens inside a library, the bottom entries are the library's files. Walk upwards to the last entry that is a file of yours. The mistake is almost always there.
- **The kind of error is a strong clue.** `KeyError`: a dict key is missing. `IndexError`: a position is past the end. `TypeError`: the wrong kind of value, such as `None` where a list was expected. `AttributeError`: that object has no such method or field, often because it is `None`. `NameError`: a misspelt or undefined name, which is also what an unfilled `____` gives you. `AssertionError`: a check was false.
- **"NoneType" means a `None` got in.** `'NoneType' object is not subscriptable` or `is not iterable` nearly always means you used the result of something that returns nothing, such as `a.sort()` or a function with no `return`.
- **A list, dict or set comprehension does not get its own entry** in Python 3.12 and later. The error is reported on the line of the function that holds it. The same loop in round brackets still gets one.

On this site the kind of error and its line number are the heading, the line is marked in your code, and the whole traceback is under **Full traceback**.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A function "remembers" things between calls | A list or dict as a default argument | Print `f.__defaults__`. Use `None` as the default |
| Changing one row changes every row | Rows made with `[[0] * n] * m` | `grid[0] is grid[1]` is `True`. Build rows with a comprehension |
| A list changed although "I only changed the copy" | `b = a` is a second name, not a copy | `a is b`. Copy with `a[:]` or `a.copy()` |
| `KeyError: 'dog'` | `d[k]` on a key that is not there | Use `d.get(k)`, or test `k in d` first |
| `'NoneType' object is not subscriptable` | Used the result of `a.sort()`, `a.append(x)` or a function with no `return` | Print the value on the line before |
| A score is computed without error on misaligned data | `zip` stopped at the shorter list | Compare the two lengths, or pass `strict=True` |
| `max(counts)` returns a strange key | `key=` was left out, so the keys were compared | `max(counts, key=counts.get)` |
| A setting of 0 behaves like the default | `x or default`, or `if not x` | Test `x is None` |
| `last_n(tokens, 0)` returns everything | `tokens[-0:]` is `tokens[0:]` | Handle `n == 0` separately |
| The output shows `{x}` literally | The `f` in front of the string is missing | Look at the first character of the string |
| `takes 1 positional argument but 2 were given` | A method was written without `self` | Read the `def` line of the method |
| `RecursionError` inside `__add__` or `__radd__` | The method calls itself through `+` | Work on `.data` inside `__add__`; return `self + other` from `__radd__` |

### In production

- **`assert` can be switched off.** The reference says the compiler "emits no code for an assert statement when optimization is requested" (the `-O` option). Use `assert` for things that must be true if your own code is right: tests, checks between steps, exercises. For anything that comes from a user or another system, test it with `if` and `raise ValueError(...)`, so that the check cannot be removed.
- **Lists hold everything in memory; generators do not.** A comprehension over a large file builds the whole list. The same expression in round brackets, or a function with `yield`, handles one item at a time.
- **Loops in plain Python are slow for arithmetic.** The code in this lesson is fine for thousands of items. For millions of numbers the loop moves into a library. The next lesson rewrites three loops as NumPy operations and times both.
- **Hints are checked by tools, not by Python.** Teams run a type checker alongside their tests. Nothing checks hints while the program runs, unless a library is added to do so.
- **A slice copies.** `tokens[1:]` on a list of ten million items makes a second list of nearly ten million. That is fine in a lesson and worth a thought in a data pipeline.
- **Relying on dict order is safe.** It has been part of the language since Python 3.7, so code such as the tokenizer's merge table may depend on it.

### Harder exercises

1. Write `window(tokens, size)` as a generator that yields every run of `size` neighbouring tokens: for `size=3`, `('the', 'cat', 'sat')`, `('cat', 'sat', 'on')` and so on. Use `zip` with three slices. Then make it work for any `size` with `zip(*[tokens[i:] for i in range(size)])`, and explain what the star does.
2. Give `count_pairs` a second parameter, `counts=None`, so that it can add to an existing dict or start a new one. Why must the default not be `{}`? Compare your answer with `get_stats` in minbpe's `base.py`, which solves the same problem.
3. `next_words` builds and sorts a dict on every call. Write `build_table(counts)` that returns `{word: [next words, most frequent first]}` once, using a dict comprehension with a nested call to `sorted`. Which is better if you ask for ten thousand words in a row, and why?
4. Add `__sub__`, `__neg__` and `__rmul__` to `Value`, writing each in one line by using the methods that already exist. Then make `Value(3) == Value(3)` true by adding `__eq__`. What stops working as a dict key when you do, and which other method brings it back?
5. Fix `last_n` so that `last_n(tokens, 0)` returns `[]`, and write three `assert` lines with messages that would have caught the bug.

### Interview questions

**What is the difference between a list and a tuple, and why can a tuple be a dict key?**
Both are ordered sequences. A list can be changed in place and a tuple cannot. A dict key must be hashable, which means its hash must never change. Built-in containers that can change, such as lists, are not allowed as keys. Tuples are also compared by their contents, so two equal tuples are the same key.

**What does this print, and why? `def f(x, acc=[]): acc.append(x); return acc`, called as `f(1)` and then `f(2)`.**
`[1]` and then `[1, 2]`. A default value is made once, when the `def` line runs, and every call that leaves the argument out shares it. The fix is `acc=None` and `if acc is None: acc = []` inside.

**What is the difference between `==` and `is`?**
`==` asks whether two values are equal. `is` asks whether two names refer to the very same object. Two separate lists with the same items are `==` but not `is`. Use `is` for `None`, and to find out whether two names are aliases.

**What do `*args` and `**kwargs` mean?**
In a definition they collect extra positional arguments into a tuple and extra keyword arguments into a dict. In a call the same stars spread a list or a dict out into separate arguments. They are used to pass arguments through a function that does not need to know them.

**How does `sorted(d, key=d.get, reverse=True)` work?**
Looping over a dict gives its keys, so the keys are what get sorted. `key` is a function called once per item to get the value to compare, and `d.get` returns the value stored under a key. The result is the keys in order of their values, largest first.

**What is a generator, and when would you use one?**
A function with `yield`. It produces values one at a time and pauses between them, keeping its local state. Use it when the whole result would not fit in memory or is not ready yet: reading a large file, feeding batches to training, or receiving a streamed reply.

**What does `a[::-1]` do, and what does `a[5:99]` do on a list of six items?**
The first is a reversed copy: a step of -1 with both ends left empty. The second is a list with the one item at position 5. Slice positions out of range are moved to the nearest end, so a slice never raises.

**Why should `assert` not be used to validate user input?**
Running Python with optimization switched on removes assert statements, so the check may not exist in production. Assert states what must be true if the code is right. Input from outside is checked with `if` and an exception.

**What is a shallow copy?**
A new outer container whose items are the same objects as before. `a[:]`, `a.copy()` and `list(a)` are all shallow. Changing an inner list through the copy changes it in the original too.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

`tokens = ["a", "b", "c", "d"]`. Without running anything: what are `tokens[:-1]`, `tokens[1:]` and `list(zip(tokens, tokens[1:]))`?

<div slot="answer">

`["a", "b", "c"]`, `["b", "c", "d"]`, and `[("a", "b"), ("b", "c"), ("c", "d")]`. The first slice drops the last item, the second drops the first, and zipping the list with itself shifted by one gives each item with the one after it. Four items make three pairs, because `zip` stops when the shorter list ends.

</div>
</recall-q>
<recall-q id="r2">

A helper is defined as `def add_message(msg, history=[])`. Why is that a bug, and what is the fix?

<div slot="answer">

The default list is made once, when the `def` line runs, and is shared by every call that leaves `history` out. Messages from earlier calls stay in it. The fix is `history=None` in the `def` line and `if history is None: history = []` inside the function.

</div>
</recall-q>
<recall-q id="r3">

`counts = {"mat": 3, "sofa": 1}`. What does `max(counts)` return, what does `max(counts, key=counts.get)` return, and why do they differ?

<div slot="answer">

`"sofa"` and `"mat"`. Looping over a dict gives its keys. Without `key=`, `max` compares the keys themselves, and `"sofa"` comes after `"mat"` in alphabetical order. With `key=counts.get`, `max` compares the value stored under each key, so it returns the key with the highest count.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="python-tutorial,python-programming-faq,python-format-spec,python-whatsnew-314,karpathy-microgpt,karpathy-minbpe,karpathy-nanogpt-prepare,karpathy-micrograd-video,anthropic-sdk-python"></res-list>
