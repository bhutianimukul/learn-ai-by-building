---
id: 2-language-models/wordpiece-unigram-and-normalisation
title: WordPiece, Unigram, normalisation and pre-tokenization
build: The other two ways to cut words into pieces, run on the same text as BPE, and the cleaning step that changes text before any of them sees it.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["bytes-and-unicode"]
widget: wordpiece-unigram-and-normalisation
sources:
  - Hugging Face LLM Course, chapter 6, Normalization and pre-tokenization | https://huggingface.co/learn/llm-course/chapter6/4 | opened 2026-12-26
  - Hugging Face LLM Course, chapter 6, WordPiece tokenization | https://huggingface.co/learn/llm-course/chapter6/6 | opened 2026-12-26
  - Hugging Face LLM Course, chapter 6, Unigram tokenization | https://huggingface.co/learn/llm-course/chapter6/7 | opened 2026-12-26
  - Kudo, Subword Regularization | https://arxiv.org/abs/1804.10959 | 2018-04-29
  - Google Research, BERT, tokenization.py | https://github.com/google-research/bert/blob/master/tokenization.py | opened 2026-12-26
  - Google Research, BERT, multilingual.md | https://github.com/google-research/bert/blob/master/multilingual.md | opened 2026-12-26
  - Google, SentencePiece, README and doc/normalization.md | https://github.com/google/sentencepiece | opened 2026-12-26
  - Unicode Standard Annex 15, Unicode Normalization Forms, version 18.0.0 | https://www.unicode.org/reports/tr15/ | 2026-08-12
---

In [Tokenization: build BPE](#/l/2-language-models/tokenization-bpe) you built the [[tokenizer]] behind most chat models. The models that turn text into vectors for search often use a different one. And before any of them cuts a word, a cleaning step may have changed your text without telling you. This lesson opens both.

### What runs on this page

- **Three small tokenizer trainers, for real**, on any text you type.
- **Slices of two published vocabularies**: all-MiniLM-L6-v2, the model of the [semantic search lesson](#/l/9-rag/semantic-search), and Google's t5-small. A slice holds every piece that can occur in our sample words, so on those words it cuts exactly as the full file does.
- **No language model runs**, and neither vendor's own library does. The cutting code is ours, checked against the full vocabulary files on 26 December 2026.

## Predict

<predict-q id="p-resume" kind="number" answer="0">

A search model, all-MiniLM-L6-v2, reads two texts: `Résumé` (the document) and `resume` (to continue). In how many [[tokens|token]] do the two lists differ?

<div slot="reveal">

**0.** Both become the one token `resume`, id 13746. The capital and both accents were removed before the vocabulary was consulted. No setting in the search code can tell these two words apart, because the model never receives the difference.

GPT-4o's tokenizer keeps them apart: `Résumé` and `resume` are two different tokens there.

</div>
</predict-q>

## Play

Three methods learn from the same text and stop at the same vocabulary size. Then each cuts the same word.

<cut-lab id="cut-box"></cut-lab>

Try these:

1. Start as it is, with the word `pugs`. It is not in the text. Three methods, three different cuts.
2. Change the word to `hugz`. One of the three gives up on the whole word.
3. Press **Accents**, then change **Clean the text first**. Watch the word and the vocabulary change.

Now one word, step by step. The player uses the text, word and size from the box.

<flow-player flow="one-word-three-cuts" input-from="#cut-box" title="One word, three ways to cut it"></flow-player>

## The idea

A tokenizer is a small pipeline. BPE is only its third stage.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="Three stages. Clean: Résumé, becomes resume with a comma. Split: resume and the comma. Cut: pieces from the vocabulary. The first stage can lose text for good.">
  <text x="12" y="30" font-size="21">1 clean</text>
  <text x="112" y="30" font-size="16">"Résumé," → "resume,"</text>
  <path class="ink" d="M40 40 L40 62 M33 54 L40 64 L47 54"/>
  <text x="12" y="92" font-size="21">2 split</text>
  <text x="112" y="92" font-size="18">resume   ,</text>
  <path class="ink" d="M40 102 L40 124 M33 116 L40 126 L47 116"/>
  <text x="12" y="154" font-size="21">3 cut</text>
  <text x="112" y="154" font-size="18">pieces → ids</text>
  <path class="ink hl" d="M10 38 Q60 44 96 36"/>
  <text x="12" y="198" font-size="18">what stage 1 drops,</text>
  <text x="12" y="222" font-size="18">nobody downstream can see</text>
</svg>
</figure>

1. **[[Normalisation|text-normalisation]]** cleans the text: lower case, accents, odd forms of the same character.
2. **[[Pre-tokenization|pre-tokenization]]** splits it into words. Pieces never cross a split.
3. **The cut** turns each word into pieces from a fixed list, the [[vocabulary]].

Stage 3 comes in three kinds. Take this word list: `hug` 10 times, `pug` 5, `pun` 12, `bun` 4, `hugs` 5.

**BPE** merges the pair of neighbours with the highest count. That is `u` + `g`, 20 times.

**[[WordPiece|wordpiece]]** also merges, but it divides the count by how common the two halves are:

```
score = count of the pair / (count of the left half × count of the right half)
```

`u` occurs 36 times and `g` 20 times, so `ug` scores 20 / (36 × 20) = 0.028. The pair `g` + `s` occurs only 5 times. But `s` occurs only 5 times in total, always after `g`.

<predict-q id="p-gs" kind="number" answer="0.05" tolerance="0.001">

What does `g` + `s` score? (`g` 20 times, `s` 5 times, the pair 5 times.)

<div slot="reveal">

5 / (20 × 5) = **0.05**, higher than 0.028. WordPiece merges `gs` first, and BPE merges `ug` first. The score asks: "are these two seen together more than their own counts would suggest?"

</div>
</predict-q>

WordPiece writes `##` in front of a piece that continues a word: `##gs`. To cut a new word it forgets the order of the merges. It takes **the longest piece that fits**, from the left, and repeats.

**[[Unigram|unigram-tokenizer]]** goes the other way. It starts with a huge list of pieces and throws out the ones it misses least. Every piece that stays has a score, a [[log probability|log-probability]]: 0 would be certain, and rarer pieces are more negative. The cut is **the split with the highest total**. If two splits tie, the scores do not decide between them, and the program's own tie rule does (the code in step 3 keeps the one whose last piece starts later).

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="BPE replays its merges in order. WordPiece takes the longest piece from the left. Unigram takes the best total score over all splits.">
  <text x="14" y="34" font-size="22">BPE</text><text x="150" y="34" font-size="19">replay the merges, in order</text>
  <text x="14" y="84" font-size="22">WordPiece</text><text x="150" y="84" font-size="19">longest piece from the left</text>
  <text x="14" y="134" font-size="22">Unigram</text><text x="150" y="134" font-size="19">best total over every split</text>
  <path class="ink hl" d="M148 142 Q260 150 372 140"/>
  <text x="14" y="176" font-size="17" class="soft">same word, same size, different pieces</text>
</svg>
</figure>

A database makes the same choice: a greedy plan takes the best-looking next step, and an optimiser compares whole plans. The comparison stops there. A bad query plan is only slow, while a bad cut gives the model different input.

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: one line separates WordPiece from BPE

`tally` counts pieces and pairs in the word list. The two trainers share everything except the score.

<py-cell id="s1-score" title="Step 1 · the WordPiece score" uses="subword_lab">
<script type="text/x-python" data-part="starter">
split = {w: list(w) for w in WORDS}            # "hug" -> ["h", "u", "g"]
singles, pairs = tally(split, WORDS)

def bpe_score(pair):
    return pairs[pair]

def wordpiece_score(pair):
    left, right = pair
    return ____

for pair in pairs:
    print(pair, bpe_score(pair), round(wordpiece_score(pair), 3))
print("BPE merges first:      ", max(pairs, key=bpe_score))
print("WordPiece merges first:", max(pairs, key=wordpiece_score))
</script>
<script type="text/x-python" data-part="solution">
split = {w: list(w) for w in WORDS}            # "hug" -> ["h", "u", "g"]
singles, pairs = tally(split, WORDS)

def bpe_score(pair):
    return pairs[pair]

def wordpiece_score(pair):
    left, right = pair
    return pairs[pair] / (singles[left] * singles[right])

for pair in pairs:
    print(pair, bpe_score(pair), round(wordpiece_score(pair), 3))
print("BPE merges first:      ", max(pairs, key=bpe_score))
print("WordPiece merges first:", max(pairs, key=wordpiece_score))
</script>
<script type="text/x-python" data-part="check">
_ug, _gs = wordpiece_score(("u", "g")), wordpiece_score(("g", "s"))
assert _ug != 20, "That is the plain count, which is BPE's score. Divide it by the counts of the two halves."
assert abs(_ug - 20 / (36 + 20)) > 1e-9, "You added the two counts. The formula multiplies them: singles[left] * singles[right]."
assert abs(_ug - 20 / 36 * 20) > 1e-9, "a / b * c divides only by b. Put brackets round the product: pairs[pair] / (left count * right count)."
assert abs(_ug - 20 / 720) < 1e-9 and abs(_gs - 0.05) < 1e-9, f"(u, g) should score 20 / (36 * 20) = 0.028 and (g, s) 5 / (20 * 5) = 0.05. You got {_ug:.3f} and {_gs:.3f}."
</script>
<div data-hint><code>singles["u"]</code> is how often the piece "u" occurs. You need it for both halves.</div>
<div data-hint>The count of the pair, divided by (count of left × count of right).</div>
</py-cell>

The other five pairs all score 0.028: in this list each letter pair contains a `u`, and the partner never appears without it.

### Step 2: cut with the longest piece

<py-cell id="s2-longest" title="Step 2 · WordPiece encoding" uses="subword_lab">
<script type="text/x-python" data-part="starter">
def longest_match(word, vocab):
    pieces, start = [], 0
    while start < len(word):
        for end in range(len(word), start, -1):          # the whole rest first, then one letter less
            piece = ("##" if start else "") + word[start:end]
            if ____:
                break
        else:                                            # no break: not even one letter fits
            return ["[UNK]"]
        pieces.append(piece)
        start = ____
    return pieces

for word in ["resume", "unhappiness", "unhelpful"]:
    print(word, "->", longest_match(word, MINILM))
</script>
<script type="text/x-python" data-part="solution">
def longest_match(word, vocab):
    pieces, start = [], 0
    while start < len(word):
        for end in range(len(word), start, -1):          # the whole rest first, then one letter less
            piece = ("##" if start else "") + word[start:end]
            if piece in vocab:
                break
        else:                                            # no break: not even one letter fits
            return ["[UNK]"]
        pieces.append(piece)
        start = end
    return pieces

for word in ["resume", "unhappiness", "unhelpful"]:
    print(word, "->", longest_match(word, MINILM))
</script>
<script type="text/x-python" data-part="check">
_v = {"h", "##u", "##g", "hu", "##gs"}
_got = longest_match("hugs", _v)
assert _got != ["hugs"], "You accepted a piece that is not in the vocabulary. Test: piece in vocab."
assert _got == ["hu", "##gs"], f"With pieces h, ##u, ##g, hu, ##gs the word hugs is ['hu', '##gs']. You returned {_got}. After a piece, the next one starts where it ended."
assert longest_match("hugz", _v) == ["[UNK]"], "z has no piece, so the whole word must become ['[UNK]']."
assert longest_match("unhelpful", MINILM) == ["un", "##hel", "##pf", "##ul"], f"unhelpful should give un, ##hel, ##pf, ##ul. You returned {longest_match('unhelpful', MINILM)}."
</script>
<div data-hint>The vocabulary is a set of strings, with the ## included. Is this piece in it?</div>
<div data-hint>The next piece starts where this one stopped: at <code>end</code>.</div>
</py-cell>

Look at `unhelpful`: `un`, `##hel`, `##pf`, `##ul`. The vocabulary does contain `##ful`. But `##hel` was the longest piece at that moment, and after it `##pf` was. Greedy cutting never goes back.

### Step 3: cut with the best total

Trying every split of a long word is too slow. The trick: the best split of the first 5 letters is found from the best splits of the first 0, 1, 2, 3 and 4 letters. This is the [[Viterbi algorithm|viterbi]], a use of dynamic programming.

`T5` holds real scores from t5-small. The sign `▁` stands for the space before a word.

<py-cell id="s3-best" title="Step 3 · Unigram encoding" uses="subword_lab">
<script type="text/x-python" data-part="starter">
def best_cut(word, scores):
    best = [(0.0, 0)]                          # best[end] = (total of the first `end` letters, start of the last piece)
    for end in range(1, len(word) + 1):
        options = []
        for start in range(end):
            piece = word[start:end]
            if piece in scores:
                total = ____                   # the best for everything before this piece, plus this piece
                options.append((total, start))
        best.append(____)                      # keep the option with the highest total
    pieces, end = [], len(word)
    while end:                                 # walk back from the end
        start = best[end][1]
        pieces.append(word[start:end])
        end = start
    return pieces[::-1], round(best[-1][0], 2)

for word in ["▁unhelpful", "▁unhappiness", "▁hugs"]:
    print(word, "->", best_cut(word, T5))
</script>
<script type="text/x-python" data-part="solution">
def best_cut(word, scores):
    best = [(0.0, 0)]                          # best[end] = (total of the first `end` letters, start of the last piece)
    for end in range(1, len(word) + 1):
        options = []
        for start in range(end):
            piece = word[start:end]
            if piece in scores:
                total = best[start][0] + scores[piece]    # the best for everything before this piece, plus this piece
                options.append((total, start))
        best.append(max(options))              # keep the option with the highest total
    pieces, end = [], len(word)
    while end:                                 # walk back from the end
        start = best[end][1]
        pieces.append(word[start:end])
        end = start
    return pieces[::-1], round(best[-1][0], 2)

for word in ["▁unhelpful", "▁unhappiness", "▁hugs"]:
    print(word, "->", best_cut(word, T5))
</script>
<script type="text/x-python" data-part="check">
_s = {"a": -1.0, "b": -1.0, "c": -5.0, "ab": -3.0, "bc": -2.0}
_got = best_cut("abc", _s)
assert _got[1] != -8.0, "You kept the worst option. Scores are negative and closer to 0 is better, so use max, not min."
assert _got == (["a", "bc"], -3.0), f"For abc with these scores the best split is a + bc = -3.0. You returned {_got}. The total is best[start][0] (everything before the piece) + scores[piece]."
assert best_cut("▁unhappiness", T5) == (["▁un", "h", "app", "iness"], -35.91), f"▁unhappiness should be ▁un, h, app, iness with -35.91. You returned {best_cut('▁unhappiness', T5)}."
</script>
<div data-hint><code>best[start][0]</code> is the best total for the letters before this piece.</div>
<div data-hint><code>max(options)</code> compares the totals first, because the total is the first item of each pair.</div>
</py-cell>

`unhelpful` becomes `▁un`, `help`, `ful`. For `▁unhappiness`, always taking the longest piece would give `▁un hap pin e s s`, with a total of −41.61. The best total is −35.91.

### Step 4: the cleaning step

BERT, the model that made WordPiece known, lower-cases the text, takes characters apart (`é` becomes `e` plus a separate accent mark), and deletes the marks. Unicode calls the taken-apart form **NFD**, and gives accent marks the category `Mn`.

<py-cell id="s4-clean" title="Step 4 · clean like BERT" uses="subword_lab" needs="s2-longest">
<script type="text/x-python" data-part="starter">
import unicodedata

def clean(text):
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if ____)

for text in ["Résumé", "US", "naïve", "कुल", "कल"]:
    print(text, "->", clean(text))
</script>
<script type="text/x-python" data-part="solution">
import unicodedata

def clean(text):
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")

for text in ["Résumé", "US", "naïve", "कुल", "कल"]:
    print(text, "->", clean(text))
</script>
<script type="text/x-python" data-part="check">
assert clean("é") != "\u0301", "You kept the marks and dropped the letters. Keep a character when its category is NOT Mn."
assert clean("Résumé") == "resume", f"clean('Résumé') should be 'resume'. You returned {clean('Résumé')!r}. Drop every character whose unicodedata.category is 'Mn'."
assert clean("a b, 5") == "a b, 5", f"Spaces, digits and punctuation should stay. You returned {clean('a b, 5')!r}. Only the category Mn goes."
assert clean("कुल") == "कल", f"clean('कुल') should be 'कल': only the vowel sign goes. You returned {clean('कुल')!r}. Test the category, not the alphabet."
assert longest_match(clean("Résumé"), MINILM) == ["resume"], "After cleaning, the word should be the single piece 'resume'."
</script>
<div data-hint><code>unicodedata.category(c)</code> gives a two-letter code such as <code>"Ll"</code> for a small letter or <code>"Mn"</code> for an accent mark.</div>
<div data-hint>Keep <code>c</code> when its category is not <code>"Mn"</code>.</div>
</py-cell>

The last two lines are the serious ones. In Hindi, `कुल` means "total" and `कल` means "tomorrow" (or "yesterday"). The sign for the vowel u is also category `Mn`. After cleaning they are the same word.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 150" role="img" aria-label="Accent removal is not only for accents. Hindi total becomes Hindi tomorrow.">
  <text x="12" y="34" font-size="21">"just removes accents"</text>
  <path class="ink no" d="M8 29 L212 22"/>
  <text x="12" y="80" font-size="24">कुल → कल</text>
  <path class="ink hl" d="M10 90 Q60 97 118 88"/>
  <text x="140" y="80" font-size="18">total → tomorrow</text>
  <text x="12" y="126" font-size="18">it removes vowels too</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: one strange letter.** The vocabulary below was learned from the word list. It can spell every word made of its letters. We add one letter it never saw.

<predict-q id="b1-p" kind="number" answer="1">

`hugz` has four letters, and three of them are known. How many tokens does WordPiece make of it?

<div slot="reveal">

**1**: `[UNK]`, for the whole word.

</div>
</predict-q>

<py-cell id="b1-cell" title="One unknown letter" uses="subword_lab" needs="s2-longest">
<script type="text/x-python" data-part="starter">
vocab, merges = train_wordpiece(WORDS, 11)
print("vocabulary:", vocab)
for word in ["hugs", "pugs", "hugz", "hug🙂", "zebra"]:
    print(word, "->", longest_match(word, vocab))
</script>
</py-cell>

<div slot="why">

BERT's published code does the same: if any part of a word has no piece, the word becomes one [[unknown token|unknown-token]]. `hugz`, `hug🙂` and `zebra` are now the same input, and `hug` is lost with the letter `z`. With the full MiniLM vocabulary, `I love my dog 🐶` ends in `[UNK]`: the model knows that something was there, and not what.

A byte-level BPE cannot fail like this. Every byte has a token, so the worst case is many tokens, not lost text.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the tidy form.** Unicode has a stronger cleaning form, **NFKC**. It replaces look-alike characters by the plain ones: the joined letters `ﬁ` become `fi`, a circled ① becomes `1`. SentencePiece, the library behind T5's tokenizer, uses its own variant of NFKC by default.

<predict-q id="b2-p" kind="number" answer="25">

A document says a value is `2⁵`, which is 32. What does NFKC turn `2⁵` into?

<div slot="reveal">

**25.** The small raised 5 becomes an ordinary 5.

</div>
</predict-q>

<py-cell id="b2-cell" title="NFKC on eight strings">
<script type="text/x-python" data-part="starter">
import unicodedata

texts = ["ﬁle", "①", "m²", "2⁵", "25", "½ cup", "1½", "x₁"]
for text in texts:
    print(repr(text), "->", repr(unicodedata.normalize("NFKC", text)))
print(len(set(texts)), "different strings became", len({unicodedata.normalize("NFKC", t) for t in texts}))
</script>
</py-cell>

<div slot="why">

`2⁵` and `25` are now one string. `1½` became `11⁄2`. Nothing raised an error, and every later stage works perfectly on the wrong number. The Unicode standard warns that the K forms "must not be blindly applied to arbitrary text".

For finding text, NFKC is often useful: someone who types `file` should find `ﬁle`. For keeping text, it is not. Store the original, and clean a copy for the search. (This cell runs Python's NFKC. SentencePiece's own variant was not run.)

</div>
</break-it>

## In real models

- **WordPiece** belongs to BERT and its relatives. You meet it today inside many small [[embedding]] models and rerankers. all-MiniLM-L6-v2 has 30,522 pieces, lower-cases its text, and drops accents.
- **Unigram** belongs to T5 and its relatives. The Hugging Face course names ALBERT, T5, mBART, Big Bird and XLNet. t5-small has 32,000 scored pieces and 100 extra markers. It keeps case and accents: our run cuts `▁résumé` into `▁ré`, `sum`, `é`.
- **BPE** is what the current open chat models use. The [BPE lesson](#/l/2-language-models/tokenization-bpe) has a dated table.

So a retrieval system often holds two tokenizers: one in the embedding model, one in the chat model. They do not see the same text.

**What Google said about it.** BERT's notes on its multilingual model are open about the trade: "We understand that accent markers have substantial meaning in some languages, but felt that the benefits of reducing the effective vocabulary make up for this." The page now marks that uncased model "not recommended". It says the newer cased one "fixes normalization issues in many languages, so it is recommended in languages with non-Latin alphabets".

**What to do as an engineer**

1. Before you choose an embedding model, tokenize 50 real strings from your users and print the pieces. Look for `[UNK]`, lost case, and lost vowel signs.
2. If your users write Hindi, avoid a model whose cleaning step strips marks. Test pairs such as `कुल` and `कल`.
3. Search for exact things (part numbers, `US` against `us`, names) with [keyword search](#/l/9-rag/keyword-vs-semantic) on text you cleaned yourself.
4. Use the tokenizer file that ships with the model. Its cleaning rules are part of the model.

## Go deeper

### The three on the same text, side by side

Same words, same final size. This cell uses the supplied trainers. Change `size` and see where they start to agree.

<py-cell id="d0-side" title="Three vocabularies of equal size" uses="subword_lab">
<script type="text/x-python" data-part="starter">
size = 11
bpe, merges = train_bpe(WORDS, size)
wordpiece, _ = train_wordpiece(WORDS, size)
unigram = train_unigram(WORDS, size)

print("BPE      ", [p for p in bpe if len(p) > 1])
print("WordPiece", [p for p in wordpiece if len(p.replace("##", "")) > 1])
print("Unigram  ", [p for p in unigram if len(p) > 1])
for word in ["hugs", "pugs", "bug"]:
    print(word, encode_bpe(word, merges), encode_wordpiece(word, wordpiece), best_split(word, unigram)[0])
</script>
</py-cell>

At size 11, seven places are taken by single letters, so each method chose four longer pieces:

| | Learned | `pugs` | `bug` |
|---|---|---|---|
| BPE | `ug un hug pun` | `p ug s` | `b ug` |
| WordPiece | `##gs hu hugs hug` | `p ##u ##gs` | `b ##u ##g` |
| Unigram | `hug pun bun hugs` | `p u g s` | `b u g` |

BPE kept the reusable ending `ug`. WordPiece spent places on the rare ending `gs`. Our Unigram kept whole words, because whole words explain this short list best, and so it has nothing for a new word. With 36 words this shows how the methods work, not which is better. A real training text has far more words than the vocabulary has places, so whole words cannot win everywhere.

### How WordPiece is trained, and what nobody outside Google knows

The score from step 1 is the one in the Hugging Face course. The course also says: "Google never open-sourced its implementation of the training algorithm of WordPiece." The encoding is documented, because BERT's `tokenization.py` is public and calls itself "a greedy longest-match-first algorithm". The training rule is a reconstruction. If someone asks how BERT's vocabulary was made, that is the honest answer.

The score has a weakness you can see in step 1. A pair of two rare pieces that always occur together scores very high, even if it occurs twice in a billion words. The product in the denominator is what rewards it. A real trainer therefore needs a minimum count.

### How Unigram is trained

Kudo's paper gives the loop:

1. "Heuristically make a reasonably big seed vocabulary from the training corpus." Ours is every substring up to 8 letters.
2. Give each piece a probability. The model assumes that each piece occurs independently of its neighbours, so a split's probability is the product of its pieces' probabilities, and its logarithm is the sum of their scores.
3. For each piece, work out how much worse the training text would be explained without it. This is its loss.
4. Sort, and keep the best share: "η is 80, for example", so 80%. Never remove single characters, so that every word can still be spelled.
5. Repeat until the vocabulary has the size you want.

How badly a text is explained is one number: for every word, minus the score of its best split, times how often the word occurs, all added up. Lower is better. For the seed vocabulary of our list (19 pieces, 236 counts in total) it is 118.16.

Now step 3, the heart of the method. Which pieces can go for free?

<py-cell id="d1-remove" title="Exercise · what does a piece save?" uses="subword_lab">
<script type="text/x-python" data-part="starter">
counts = seed_pieces(WORDS)                     # every substring and how often it occurs
scores = scores_of(counts)                      # log(count / total)

def cost_of_removing(piece):
    """How much the loss of the word list rises without this piece."""
    rest = ____                                 # the scores of all other pieces
    return ____                                 # loss without it, minus loss with it. loss_of(WORDS, scores) helps

for piece in sorted((p for p in counts if len(p) > 1), key=cost_of_removing):
    print(f"{piece:5} seen {counts[piece]:2} times, removing it costs {cost_of_removing(piece):5.2f}")
</script>
<script type="text/x-python" data-part="solution">
counts = seed_pieces(WORDS)                     # every substring and how often it occurs
scores = scores_of(counts)                      # log(count / total)

def cost_of_removing(piece):
    """How much the loss of the word list rises without this piece."""
    rest = {p: s for p, s in scores.items() if p != piece}
    return loss_of(WORDS, rest) - loss_of(WORDS, scores)

for piece in sorted((p for p in counts if len(p) > 1), key=cost_of_removing):
    print(f"{piece:5} seen {counts[piece]:2} times, removing it costs {cost_of_removing(piece):5.2f}")
</script>
<script type="text/x-python" data-part="check">
assert len(scores) == len(counts), "The scores dictionary lost a piece. Build a new dictionary for rest instead of deleting from scores."
_hug = cost_of_removing("hug")
assert _hug > -1, f"Removing 'hug' gave {_hug:.2f}. A missing piece cannot make the text better explained: it is loss without, minus loss with."
assert abs(_hug - 24.68) < 0.01, f"Removing 'hug' should cost 24.68. You got {_hug:.2f}. rest must hold every piece except this one."
assert abs(cost_of_removing("ug")) < 1e-6, f"Removing 'ug' should cost 0. You got {cost_of_removing('ug'):.2f}."
</script>
<div data-hint>A dictionary comprehension with <code>if p != piece</code> makes the copy without it.</div>
<div data-hint><code>loss_of(WORDS, rest) - loss_of(WORDS, scores)</code>.</div>
</py-cell>

`ug` occurs 20 times, and removing it costs nothing. Every word that contains it has a better split without it. BPE would have chosen exactly that piece first. BPE asks "how often do I see it?". Unigram asks "would I miss it?".

**What our trainer leaves out.** Our scores come from plain substring counts, as in the course. That counts `u` 36 times although most words never use a separate `u`. Kudo's version re-estimates the probabilities in every round with the **EM algorithm**: guess the splits from the probabilities, then recompute the probabilities from the splits, and repeat. The final vocabularies differ. The shape of the loop does not.

### Cutting a word in more than one way, on purpose

Because every split has a probability, Unigram can do something the other two cannot do directly: draw a random split, with better ones more often. Kudo calls it **subword regularization**. A model that sees `un help ful` today and `un help f ul` tomorrow learns not to depend on one spelling. BPE and WordPiece give one fixed answer.

The paper takes each split's probability to a power α and rescales so that they add up to 1. With α = 0 all splits are equally likely. A larger α moves towards the single best one.

<py-cell id="d2-sample" title="Exercise · the chance of each split" uses="subword_lab">
<script type="text/x-python" data-part="starter">
import math

def all_splits(word):
    if not word:
        return [[]]
    return [[word[:i]] + rest for i in range(1, len(word) + 1) if word[:i] in T5 for rest in all_splits(word[i:])]

def chances(word, alpha):
    """Every split with its chance of being drawn, best first."""
    splits = all_splits(word)
    weights = [____ for split in splits]            # exp(alpha * total score of the split)
    total = sum(weights)
    return sorted(((w / total, s) for w, s in zip(weights, splits)), reverse=True)

print(len(all_splits("▁unhelpful")), "ways to cut ▁unhelpful")
for alpha in [0, 0.2, 1]:
    print("alpha", alpha)
    for chance, split in chances("▁unhelpful", alpha)[:3]:
        print(f"   {chance:.1%}", split)
</script>
<script type="text/x-python" data-part="solution">
import math

def all_splits(word):
    if not word:
        return [[]]
    return [[word[:i]] + rest for i in range(1, len(word) + 1) if word[:i] in T5 for rest in all_splits(word[i:])]

def chances(word, alpha):
    """Every split with its chance of being drawn, best first."""
    splits = all_splits(word)
    weights = [math.exp(alpha * sum(T5[p] for p in split)) for split in splits]
    total = sum(weights)
    return sorted(((w / total, s) for w, s in zip(weights, splits)), reverse=True)

print(len(all_splits("▁unhelpful")), "ways to cut ▁unhelpful")
for alpha in [0, 0.2, 1]:
    print("alpha", alpha)
    for chance, split in chances("▁unhelpful", alpha)[:3]:
        print(f"   {chance:.1%}", split)
</script>
<script type="text/x-python" data-part="check">
_flat = chances("▁unhelpful", 0)
assert abs(_flat[0][0] - 1 / 27) < 1e-9, f"With alpha 0 all 27 splits are equally likely: 1/27 = 3.7%. You got {_flat[0][0]:.1%}. alpha multiplies the total score inside exp."
_top = chances("▁unhelpful", 1)[0]
assert _top[1] == ["▁un", "help", "ful"], f"With alpha 1 the best split should come first. Yours was {_top[1]}. Did you use minus the score?"
assert abs(_top[0] - 0.941) < 0.001, f"With alpha 1 the best split has a chance of 94.1%. You got {_top[0]:.1%}. Add up the scores of all pieces in the split, then take exp."
</script>
<div data-hint>The total score of a split is <code>sum(T5[p] for p in split)</code>.</div>
<div data-hint>A log becomes a probability again with <code>math.exp</code>. Multiply by alpha before that.</div>
</py-cell>

`▁unhelpful` has 27 possible cuts. With α = 1 the best one has a chance of 94.1%, with α = 0.2 it has 29.4%, and with α = 0 it has 3.7%. This is used while training a model. When a trained model is used, take the best split every time, or the same prompt gives different ids.

### Pre-tokenization decides what a piece can be

The three families split before they cut, and they do it differently. For `Hello, how are  you?` (two spaces before "you") the Hugging Face course shows:

| Family | Rule | Pieces it hands on |
|---|---|---|
| BERT | split at spaces, and make every punctuation mark its own word | `Hello` `,` `how` `are` `you` `?` |
| GPT-2 | a pattern that keeps the space at the front of a word | `Hello` `,` `Ġhow` `Ġare` `Ġ` `Ġyou` `?` |
| T5 | split at spaces only, and mark the start of a word | `▁Hello,` `▁how` `▁are` `▁you?` |

`Ġ` is how GPT-2's files print a space. Three consequences:

- **BERT forgets spaces.** `2 000` and `2  000` give the same pieces, and nothing records that there was a space before `you` and none before `?`. Its cleaning has already dropped capitals and accents too. You cannot rebuild the text from the tokens. That is fine for a model that only reads.
- **A model that writes needs the spaces.** GPT-2 keeps them all. That is one reason a model that writes text does not use BERT's splitter.
- **SentencePiece treats a space as a character** (`▁`), so joining the pieces gives the text back: its README promises "lossless" detokenization. The promise is about the text after normalisation. If its cleaning turned `2⁵` into `25`, you get `25` back, without loss.

Languages written without spaces between words, such as Chinese, Japanese and Thai, break the idea "split at spaces". BERT's code puts a space around every Chinese character, so no piece ever holds two of them. SentencePiece can run on whole sentences and learn longer pieces.

### The four Unicode forms

One visible `é` can be stored in two ways: as one character, or as `e` followed by an accent mark. They look the same on screen and are different strings.

| Form | What it does | `é` | `2⁵` |
|---|---|---|---|
| NFC | join where possible | 1 character | `2⁵` |
| NFD | take apart | 2 characters | `2⁵` |
| NFKC | replace look-alikes, then join | 1 character | `25` |
| NFKD | replace look-alikes, then take apart | 2 characters | `25` |

NFC and NFD only change how the same text is stored. The K forms (K for compatibility) change the text itself.

A practical trap: a tokenizer with no normaliser gives different tokens for the two storage forms of `café`. The user sees two identical words, and the cache, the exact-match rule and the token count disagree. Apply **NFC** to text when it enters your system. It is the safe one. [Cleaning and metadata](#/l/9-rag/cleaning-and-metadata) builds that step for documents.

### Trade-offs

| | BPE | WordPiece | Unigram |
|---|---|---|---|
| Direction | grows | grows | shrinks |
| Learns by | pair count | pair count, corrected for the halves | rise in loss |
| You must store | the merges, in order | the list of pieces | pieces with scores |
| Cuts by | replaying merges | longest match | best total |
| Never-seen character | spelled in bytes, if byte-level | whole word becomes `[UNK]` | that character becomes unknown |
| Several cuts of one word | not directly | no | yes, with probabilities |

You will rarely choose between them: the model you use has chosen. The table helps you to guess how a tokenizer will fail before you test it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Search cannot tell `US` from `us`, or `कुल` from `कल` | An uncased, accent-stripping normaliser in the embedding model | Print the pieces of both strings |
| Whole words missing from the model's view | One unknown character turned the word into `[UNK]` | Count `[UNK]` over a day of real queries |
| Numbers changed: `2⁵` is now `25` | NFKC in your pipeline, or in the tokenizer | Compare the text before and after cleaning, log the differences |
| Two identical-looking strings, different token counts | One is NFC, the other NFD | `len(text)` differs, then apply NFC to both |
| Accuracy falls after re-exporting a model | The cleaning settings were lost, for example lower-casing is now off | Tokenize a fixed list of strings in both versions and compare the ids |
| `##` appears in output shown to users | Pieces were joined without the WordPiece rule | Join pieces that start with `##` to the one before |

The fifth row deserves a test in your repository: 20 strings with capitals, accents, an emoji, Hindi and a superscript, and the ids you expect. It costs milliseconds and catches a silent mismatch. We describe these bugs from the mechanism; only the strings shown above were run.

### Interview questions

**What is the difference between BPE and WordPiece?**
Training: BPE merges the most frequent pair, WordPiece the pair with the highest count divided by the product of its halves' counts, as reconstructed publicly. Encoding: BPE replays merges in order, WordPiece takes the longest vocabulary match from the left. A classic WordPiece turns a word with an unknown character into `[UNK]`.

**How does Unigram choose a segmentation, and at what cost?**
It maximises the sum of log probabilities with Viterbi. For a word of n characters and pieces of at most m characters that is about n × m lookups, instead of a number of splits that can double with every letter.

**Why would you train with several segmentations of the same word?**
It is noise in the input, like small changes to images: the model depends less on one exact cut and copes better with typos and unusual text. Kudo reports gains especially with little training data and on text from other fields.

**A search system fails on Hindi, but the same words are found in English. Where do you look?**
At the tokens first. Check for `[UNK]` and for deleted vowel signs caused by accent stripping. Then check whether the model was trained on Hindi at all. A correct tokenizer does not make a model know a language.

**Is normalisation safe?**
NFC is, for nearly all uses. Lower-casing, accent stripping and NFKC lose information. They can help matching, so apply them to a copy used for search and keep the original.

### Harder exercises

1. Change `share` in `train_unigram` from 0.2 to 0.01 and to 0.9. Does the final vocabulary change? Why would it?
2. Write `join_wordpiece(pieces)` that rebuilds a word from its pieces. Then show two different texts with the same BERT pieces.
3. Give `longest_match` a fallback: an unknown character becomes `[UNK]`, and the rest of the word is kept. What would a model trained with the old rule make of it?
4. Take 100 strings from a product you know. Count how many change under NFC, under NFKC, and under BERT's cleaning.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

BPE, WordPiece, Unigram: how does each one cut a word it has never seen?

<div slot="answer">

BPE replays its merges in the order they were learned. WordPiece takes the longest known piece from the left, again and again. Unigram takes the split whose scores have the highest total.

</div>
</recall-q>
<recall-q id="r2">

An uncased BERT-style model gives the same vector for `कुल` and `कल`. Which stage caused it, and can better search code fix it?

<div slot="answer">

Normalisation: it deletes characters of category Mn, which includes some Hindi vowel signs. Search code cannot fix it, because the model never receives the difference. Use another model, or a second search on the original text.

</div>
</recall-q>
<recall-q id="r3" answer="25">

What does NFKC make of `2⁵`, and what is the safe habit?

<div slot="answer">

`25`. Keep the original text, and apply NFKC only to a copy used for matching. NFC is the form that is safe to apply everywhere.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hf-llm-course-tokenizers,kudo-subword-regularization,sentencepiece-repo,bert-tokenization-py,unicode-tr15"></res-list>
