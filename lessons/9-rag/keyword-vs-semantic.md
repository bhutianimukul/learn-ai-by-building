---
id: 9-rag/keyword-vs-semantic
title: Keyword against semantic, side by side
build: Run both searches on the same questions, record who wins each one, find out why, and test how far the count can be trusted.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "cosine-similarity", "python-comprehensions"]
widget: keyword-vs-semantic
sources:
  - Thakur et al., BEIR: A Heterogeneous Benchmark for Zero-shot Evaluation of Information Retrieval Models | https://arxiv.org/abs/2104.08663 | 2021-10-21
  - Sciavolino et al., Simple Entity-Centric Questions Challenge Dense Retrievers | https://arxiv.org/abs/2109.08535 | 2022-02-22
---

"Keyword search for codes and names, semantic search for everyday questions." You will hear this rule in every design meeting about search. In this lesson you test it. You put both searches next to each other, ask the same questions, and record which one puts the right page higher. Then you look at *why* each side won, and one of the wins turns out to be an accident.

### What runs on this page

- **The documents** are the 25 pages of the Brindle Lockers handbook, an invented company, with 30 labelled questions. The questions and their right pages were fixed before any search was run.
- **Both searches run here.** BM25 counts words, as built in [keyword search](#/l/9-rag/keyword-search-bm25). The search by meaning compares recorded [[embeddings|embedding]] of all-MiniLM-L6-v2, a small open model, as built in [semantic search](#/l/9-rag/semantic-search).
- **A second collection**, four invented reports with 60 questions, appears in Break it. There the page uses a table of recorded results.

## Predict

<predict-q id="p-codes" kind="choice">

Ten of the 30 questions use the document's own words or codes, such as "What does error E41 mean?" and "Which battery is part BT-7704?". On how many of these ten does BM25 rank the right page higher than the search by meaning?

- 8 or more
- About 5
- <span data-correct>None</span>

<div slot="reveal">

**None.** On nine of them both searches have the right page at the same place, first. On the tenth, "How long does a pickup code work?", meaning wins.

The usual rule says codes belong to keyword search. In a collection of 25 pages, "error" and "battery" are already enough for the search by meaning. The code is not needed to find the page. Keep that in mind when somebody shows you a small demo.

</div>
</predict-q>

## Play

One box, two lists. Each new question with a right page is added to the count at the bottom.

1. Pick "The doors are frozen shut". Which side wins, and which words did the other side match?
2. Pick "A driver left the company, how do we remove their access?". Now the other side wins. Look at the words that earned its points.
3. Pick "Locker shows E17". Who wins?
4. Type a question of your own. The words answer at once. For the meaning, load the model (about 23 MB, once). Then choose the page that *you* think is right.

<side-by-side id="sbs"></side-by-side>

The player follows the right page through both searches, for the question in the box.

<flow-player flow="two-rulers" input-from="#sbs" title="One page, two measurements"></flow-player>

## The idea

A search is a way to put pages in order. To compare two searches, you need three things: the same pages, the same questions, and the right page for each question, decided beforehand.

Then every question is a small race. The **place** of the right page is its position in the list, and 1 is best. The side with the smaller place wins. Equal places are a tie.

<catch-up id="cosine-similarity">

In this lesson: the search by meaning gives each of the 25 pages one cosine, so it always returns all 25. BM25 returns only the pages that share a word with the question.

</catch-up>

| Question | Words | Meaning | Winner |
|---|---|---|---|
| The doors are frozen shut | 15 | 1 | meaning |
| Is it safe to release on Friday evening? | 1 | 8 | words |
| Locker shows E17 | 1 | 1 | tie |

The first row is [[vocabulary mismatch|vocabulary-mismatch]]: the page says "freezing weather" and never "frozen". BM25 still lists that page, at 15, but the only word it matched there is `the`. The second row is the opposite. The page about deploying says "Do not deploy after 15:00 on a Friday". One exact word, `friday`, points at it. The model turned the whole question into one point, and the closest page to that point is "Support hours".

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Words: one shared rare word is enough, no shared word is fatal. Meaning: the whole question becomes one point, so a rare word can drown.">
  <text x="12" y="34" font-size="21">words</text>
  <text x="110" y="34" font-size="18">one rare shared word is enough</text>
  <path class="ink hl" d="M108 42 Q230 49 350 41"/>
  <text x="110" y="62" font-size="17" class="soft">no shared word: the page is invisible</text>
  <text x="12" y="112" font-size="21">meaning</text>
  <text x="110" y="112" font-size="18">the whole question becomes one point</text>
  <path class="ink hl" d="M108 120 Q250 127 396 119"/>
  <text x="110" y="140" font-size="17" class="soft">other words still land nearby. one word can drown</text>
</svg>
</figure>

<predict-q id="p-none" kind="choice">

BM25 does not return the right page at all, because no word matches. Meaning has it at place 12. Who wins the question?

- <span data-correct>Meaning. Twelfth is better than not found</span>
- Nobody. Both are useless
- It should not be counted

<div slot="reveal">

**Meaning**, under the rule we just set. You could object that nobody reads place 12, and you would have a point. The rule is a choice, and step 4 shows that it changes the result.

</div>
</predict-q>

If you know A/B tests, this is a paired one: the same question goes to both sides. That removes a lot of noise, because a hard question is hard for both. The comparison ends there. In an A/B test the users bring the questions. Here somebody wrote them, and how they were written can decide the winner.

## Code along

Already loaded: `QUESTIONS`, and `by_words(text)` and `by_meaning(text)`. Each returns page ids, best first.

### Step 1: judge one question

<py-cell id="s1-winner" title="Step 1 · place and winner" uses="handbook,bm25,handbook_vectors,two_searches">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
NOT_FOUND = 999

def place(ranking, answers):
    for position, doc_id in enumerate(ranking, start=1):
        if doc_id in answers:
            return position
    return ____                          # BM25 leaves out pages that share no word

def winner(words_place, meaning_place):
    if words_place == meaning_place:
        return "tie"
    return "words" if ____ else "meaning"

for q in QUESTIONS[15:20]:
    w, m = place(by_words(q["text"]), q["answers"]), place(by_meaning(q["text"]), q["answers"])
    print(f"{winner(w, m):8} words {w:3}  meaning {m:2}  {q['text']}")
</script>
<script type="text/x-python" data-part="solution">
NOT_FOUND = 999

def place(ranking, answers):
    for position, doc_id in enumerate(ranking, start=1):
        if doc_id in answers:
            return position
    return NOT_FOUND                     # BM25 leaves out pages that share no word

def winner(words_place, meaning_place):
    if words_place == meaning_place:
        return "tie"
    return "words" if words_place < meaning_place else "meaning"

for q in QUESTIONS[15:20]:
    w, m = place(by_words(q["text"]), q["answers"]), place(by_meaning(q["text"]), q["answers"])
    print(f"{winner(w, m):8} words {w:3}  meaning {m:2}  {q['text']}")
</script>
<script type="text/x-python" data-part="check">
assert place(["a", "b", "c"], ["c"]) == 3, f"c is third, so its place is 3. Yours: {place(['a', 'b', 'c'], ['c'])}."
_lost = place(["a"], ["z"])
assert _lost is not None, "A page that is not in the list needs a number, or it cannot be compared. Return NOT_FOUND."
assert _lost > 100, f"A page that was not returned got place {_lost}. A small number would make it win. Return NOT_FOUND, which is larger than any real place."
assert winner(15, 1) == "meaning", "Words have the page at 15 and meaning at 1. The smaller place is the better one, so meaning wins: words win when words_place < meaning_place."
assert winner(1, 8) == "words" and winner(2, 2) == "tie", "1 against 8 is a win for words, and 2 against 2 is a tie."
</script>
<div data-hint>A missing page must lose against any real place. There is a constant for that on the first line.</div>
<div data-hint>1 is the best place, so words win when <code>words_place &lt; meaning_place</code>.</div>
</py-cell>

### Step 2: all 30 questions

<py-cell id="s2-ledger" title="Step 2 · the ledger" uses="handbook,bm25,handbook_vectors,two_searches,side_by_side" needs="s1-winner">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
rows = [(q["id"], place(by_words(q["text"]), q["answers"]), place(by_meaning(q["text"]), q["answers"]))
        for q in QUESTIONS]                            # (question id, words place, meaning place)

def ledger(rows):
    won = {"words": [], "meaning": [], "tie": []}
    for qid, w, m in rows:
        won[____].append(qid)
    return won

def first_in_either(rows):
    # On how many questions does AT LEAST ONE side have the right page first?
    return sum(____ == 1 for qid, w, m in rows)

for side, ids in ledger(rows).items():
    print(f"{side:8} {len(ids):2}  {' '.join(ids)}")
print("right page first: words", sum(w == 1 for _, w, m in rows), " meaning", sum(m == 1 for _, w, m in rows),
      " either", first_in_either(rows))
</script>
<script type="text/x-python" data-part="solution">
rows = [(q["id"], place(by_words(q["text"]), q["answers"]), place(by_meaning(q["text"]), q["answers"]))
        for q in QUESTIONS]                            # (question id, words place, meaning place)

def ledger(rows):
    won = {"words": [], "meaning": [], "tie": []}
    for qid, w, m in rows:
        won[winner(w, m)].append(qid)
    return won

def first_in_either(rows):
    # On how many questions does AT LEAST ONE side have the right page first?
    return sum(min(w, m) == 1 for qid, w, m in rows)

for side, ids in ledger(rows).items():
    print(f"{side:8} {len(ids):2}  {' '.join(ids)}")
print("right page first: words", sum(w == 1 for _, w, m in rows), " meaning", sum(m == 1 for _, w, m in rows),
      " either", first_in_either(rows))
</script>
<script type="text/x-python" data-part="check">
_l = ledger([("a", 1, 2), ("b", 3, 1), ("c", 1, 1)])
assert _l == {"words": ["a"], "meaning": ["b"], "tie": ["c"]}, f"a goes to words, b to meaning, c is a tie. Yours: {_l}. The key is the answer of winner(w, m)."
_e = first_in_either([("a", 1, 2), ("b", 3, 1), ("c", 1, 1), ("d", 2, 2)])
assert _e != 1, "You counted only the questions where both sides have it first. One side is enough: take the smaller place."
assert _e == 3, f"a, b and c have the page first on at least one side, d on neither, so 3. Yours: {_e}. Use min(w, m)."
assert {s: len(i) for s, i in ledger(rows).items()} == {"words": 5, "meaning": 10, "tie": 15}, "Keep `rows` as it was given."
</script>
<div data-hint><code>winner(w, m)</code> returns exactly the three keys of the dictionary.</div>
<div data-hint>At least one side first means that the better of the two places is 1: <code>min(w, m)</code>.</div>
</py-cell>

Words win **5**, meaning wins **10**, and **15** are ties. The words have the right page first on 18 questions, meaning on 23, and at least one of them on 27. So neither side contains the other. Those 27 are the most that a perfect chooser between the two could reach.

### Step 3: did it win for a good reason?

BM25 can say where its points came from. `explain` returns one row per matching word. Some of those words, such as `do` and `we`, say nothing about the subject. Compute the share of the points that such words earned.

<py-cell id="s3-why" title="Step 3 · audit the five wins" uses="handbook,bm25,handbook_vectors,two_searches,side_by_side" needs="s1-winner,s2-ledger">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
index = build_index(TEXTS)
</script>
<script type="text/x-python" data-part="starter">
def points_for(q):
    # [(word, points)] that the RIGHT page earned
    return [(word, points) for word, _, _, _, points in explain(q["text"], q["answers"][0], index)]

def small_share(q):
    points = points_for(q)
    small = sum(p for word, p in points if ____)       # SMALL_WORDS is a set of common words
    return small / ____

for q in QUESTIONS:
    if q["id"] in ledger(rows)["words"]:
        print(f"{q['id']}  small words earned {small_share(q):4.0%}  {q['text']}")
        print("      ", "  ".join(f"{word} {p:.2f}" for word, p in points_for(q)))
</script>
<script type="text/x-python" data-part="solution">
def points_for(q):
    # [(word, points)] that the RIGHT page earned
    return [(word, points) for word, _, _, _, points in explain(q["text"], q["answers"][0], index)]

def small_share(q):
    points = points_for(q)
    small = sum(p for word, p in points if word in SMALL_WORDS)       # SMALL_WORDS is a set of common words
    return small / sum(p for word, p in points)

for q in QUESTIONS:
    if q["id"] in ledger(rows)["words"]:
        print(f"{q['id']}  small words earned {small_share(q):4.0%}  {q['text']}")
        print("      ", "  ".join(f"{word} {p:.2f}" for word, p in points_for(q)))
</script>
<script type="text/x-python" data-part="check">
_q = {q["id"]: q for q in QUESTIONS}
_s = small_share(_q["q18"])
assert _s != 0, "Every word that matched in q18 is a small word, so the share is 1, not 0. Is your test the right way round? word in SMALL_WORDS"
assert _s <= 1.0001, f"A share cannot exceed 1. Yours is {_s:.2f}. Divide by the points of ALL matching words, not by their number."
assert abs(_s - 1) < 1e-9, f"In q18 all the points come from a, the, do and we, so the share is 1. Yours: {_s:.2f}. Divide by the sum of all points."
assert abs(small_share(_q["q25"]) - 0.05) < 0.01, f"In q25 only `a` is small: 0.11 of 2.32, about 5%. Yours: {small_share(_q['q25']):.0%}."
</script>
<div data-hint>The first gap is a membership test: <code>word in SMALL_WORDS</code>.</div>
<div data-hint>The whole is <code>sum(p for word, p in points)</code>.</div>
</py-cell>

Look at q18, about the driver. The right page earned **100%** of its points from `a`, `the`, `do` and `we`. Nothing connects a driver who left with a courier account. The courier page happens to contain "We do not create courier accounts ourselves", and in this handbook `we` is rare enough to count. That is a win on paper and an accident in fact.

q20 (`friday`), q22 (`connection`) and q25 (`acknowledge`, `page`) are fair wins. q22 is "The machine has lost its internet connection", and its right page is the one about error E17: `connection` earns 1.32 points there, and the small words `has` and `the` earn 0.81 and 0.08. In q17 the word is `never`, from "Never read a pickup code out over the phone". Judge for yourself.

### Step 4: change what "wins" means

A user who reads three results does not care whether the page was fifth or eighth. Count only the questions where one side has the page in the first `k` and the other does not.

<py-cell id="s4-rule" title="Step 4 · another rule, another score" uses="handbook,bm25,handbook_vectors,two_searches,side_by_side" needs="s1-winner,s2-ledger">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def only_one(rows, k):
    """(ids that only words has in the first k, ids that only meaning has)"""
    only_words = [qid for qid, w, m in rows if ____]
    only_meaning = [qid for qid, w, m in rows if ____]
    return only_words, only_meaning

for k in (1, 3, 5):
    a, b = only_one(rows, k)
    print(f"first {k}:  only words {len(a)}  only meaning {len(b)}   {a}  {b}")
</script>
<script type="text/x-python" data-part="solution">
def only_one(rows, k):
    """(ids that only words has in the first k, ids that only meaning has)"""
    only_words = [qid for qid, w, m in rows if w <= k < m]
    only_meaning = [qid for qid, w, m in rows if m <= k < w]
    return only_words, only_meaning

for k in (1, 3, 5):
    a, b = only_one(rows, k)
    print(f"first {k}:  only words {len(a)}  only meaning {len(b)}   {a}  {b}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = only_one([("x", 1, 2), ("y", 3, 9), ("z", 7, 3), ("v", 5, 6)], 3)
assert "x" not in _a, "x is at 1 and 2. Both are in the first three, so it is not a win under this rule. Words must have it (w <= k) AND meaning must not (m > k)."
assert "v" not in _a, "v is at 5 and 6, outside the first three on both sides. Test w <= k as well."
assert _a == ["y"] and _b == ["z"], f"With k = 3 only y is a win for words (3 is still in the first three) and only z for meaning. Yours: {_a} and {_b}."
assert [tuple(map(len, only_one(rows, k))) for k in (1, 3, 5)] == [(4, 9), (3, 5), (2, 4)], "The counts for the 30 questions should be 4 and 9, 3 and 5, 2 and 4."
</script>
<div data-hint>Two conditions together: one side has it, <code>w &lt;= k</code>, and the other does not, <code>m &gt; k</code>.</div>
<div data-hint>Python lets you write both at once: <code>w &lt;= k &lt; m</code>.</div>
</py-cell>

| Rule | Words win | Meaning wins |
|---|---|---|
| Higher place | 5 | 10 |
| Only one has it first | 4 | 9 |
| Only one has it in the first 3 | 3 | 5 |
| Only one has it in the first 5 | 2 | 4 |

Under the last three rules words win fewer than five questions, and at the first five so does meaning. Nothing changed in the searches. Choose the rule from how the results will be used, and choose it before you look.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Same searches, same questions: 5 to 10 by place, 2 to 4 when only the first five results count. Fix the rule first.">
  <text x="12" y="34" font-size="20">by place</text>
  <text x="190" y="34" font-size="20">5 : 10</text>
  <text x="12" y="70" font-size="20">in the first 5</text>
  <text x="190" y="70" font-size="20">2 : 4</text>
  <text x="270" y="54" font-size="17" class="soft">same searches</text>
  <text x="12" y="112" font-size="20">fix the rule before you count</text>
  <path class="ink hl" d="M10 121 Q140 128 268 120"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: throw the small words away.** One win came from `do` and `we`. Many search engines offer a list of [[stop words|stop-words]] to ignore. Remove ours from the pages and from the questions.

<predict-q id="b1-p" kind="number" answer="18">

BM25 had the right page first on 18 of 30 questions. How many is it without the small words?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no small words" uses="handbook,bm25,handbook_vectors,two_searches,side_by_side">
<script type="text/x-python" data-part="starter">
def content_words(text):
    return [word for word in tokenize(text) if word not in SMALL_WORDS]

by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
lean, _ = make_searches(TEXTS, lambda texts: build_index(texts, content_words), search, embed)

before = [(q["id"], place(by_words(q["text"]), q["answers"]), place(by_meaning(q["text"]), q["answers"])) for q in QUESTIONS]
after = [(q["id"], place(lean(q["text"]), q["answers"]), row[2]) for q, row in zip(QUESTIONS, before)]

for name, rows in (("all words", before), ("no small words", after)):
    print(f"{name:15} right page first: {sum(w == 1 for _, w, m in rows)}   ", tally(rows))
for old, new in zip(before, after):
    if old[1] != new[1]:
        print(f"   {old[0]}  words place {old[1]:2} -> {new[1]}")
</script>
</py-cell>

<div slot="why">

**Still 18.** The same count, with other questions behind it. q12 and q14 moved up to first place, because misleading small words are gone. q18 and q13 were first and are now not found at all. In q13, "The app says my order arrived but there is nothing inside", small words were the only thing the page and the question shared.

The ledger moves from 5, 10, 15 to 4, 10, 16. So the accident is gone, and with it the fifth win for words. Whether words win five questions or four depends on a word list.

A total that does not move can hide questions that did. Always print which ones changed. You know this from a test suite with the same number of failures before and after a change.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: other documents.** So far meaning leads by 10 to 5. Now the same code, with the same settings and the same model, runs on another collection: four invented reports, cut into 96 pieces, with 60 questions. The places were computed before and stored as a table, and the lesson's script checks every row.

<predict-q id="b2-p" kind="choice">

Who wins more questions there?

- Meaning, by about 2 to 1 again
- About even
- <span data-correct>Words, by about 2 to 1</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same race elsewhere" uses="side_by_side">
<script type="text/x-python" data-part="starter">
print("handbook, 30 questions: {'words': 5, 'meaning': 10, 'tie': 15}")
print("reports,  60 questions:", tally(REPORTS))

KINDS = {"n": "names the company", "r": "a similar fact in another report", "p": "uses the words of the piece"}
for letter, kind in KINDS.items():
    print(f"   {kind:34}", tally([row for row in REPORTS if row[0][1] == letter]))

print("the largest gaps for words:")
for qid, w, m, text in sorted(REPORTS, key=lambda row: row[1] - row[2])[:3]:
    print(f"   words {w:2}  meaning {m:2}  {text}")
</script>
</py-cell>

<div slot="why">

**Words, 22 to 12.** The leader changed with the documents and the questions. "What did the two local newspapers write about?" has its piece first by words and at place 52 of 96 by meaning.

Part of the reason is in the questions. Twenty of them were written with the words of the piece on purpose, and there words win 5 and meaning 0. The others name a company or its project, and the title in front of each piece carries that name.

So a sentence such as "semantic search beats keyword search" is incomplete. Beats it on *what*, asked by *whom*?

</div>
</break-it>

## In real models

What we expect to last:

- **The two sides fail on different questions.** On the handbook at least one had the right page first on 27 of 30, where the better one alone managed 23. On the reports it was 42 of 60 against 37.
- **The winner belongs to the collection and the questions**, not to the method.
- **BM25 can explain itself, an embedding cannot.** You can list the words that earned a score. Nobody can list the reasons for a cosine of 0.41.

Public benchmarks show the same flip on a larger scale.

**BEIR** (2021) ran the same search systems on 18 datasets they had not been trained for. Its authors write that searches by meaning "perform strongly on certain datasets, while on many other datasets perform significantly worse than BM25". They name two causes: a large shift from the training data, as with biomedical text, and a different task. <claim-tag kind="documented"></claim-tag>

**EntityQuestions** (2021) is a set of plain questions about named people and places, such as "Where was Arve Furset born?". The authors compared BM25 with DPR, a search by meaning trained on question and answer pairs. The number is how often a right passage was in the first 20:

| | DPR | BM25 |
|---|---|---|
| Natural Questions, the kind it was trained on | **80.1%** | 64.4% |
| EntityQuestions | 49.7% | **72.0%** |

The same model and the same code, with only the questions replaced. They found that such models "can only generalize to common entities unless the question pattern is explicitly observed during training". <claim-tag kind="documented"></claim-tag> Both papers tested models of their time. Newer models may do better. None was tested on these sets here.

**What to do with this as an engineer**

1. Collect 30 or more real questions from your logs and mark the right page for each.
2. Run both searches. Print the ledger with the ids, not only the totals.
3. Read every win and ask whether it was for a good reason.
4. If both sides have fair wins, [join them](#/l/9-rag/hybrid-search). If one side never wins, leave it out and save the work.

## Go deeper

### Could the count be luck?

Meaning won 10 of the 15 questions that were not ties. A fair coin also lands 10 to 5 now and then. How often? The [[sign test|sign-test]] answers exactly that. Ignore the ties. Suppose each remaining question were a coin flip between two equally good searches. Compute the chance of a split at least this uneven, in either direction.

With $n$ decided questions, there are $2^n$ equally likely results. The number of results where side A wins exactly $i$ is "n choose i", `comb(n, i)` in Python. Add them up for every $i$ from 0 to the smaller count, double the sum for the other direction, and divide by $2^n$.

By hand for 1 against 3: $n = 4$, 16 results. A wins 0 in one of them and 1 in four of them. Twice 5 is 10, and 10 of 16 is 0.625. A split of 3 to 1 is no evidence at all.

<py-cell id="d1-sign" title="Exercise · the sign test" uses="side_by_side">
<script type="text/x-python" data-part="starter">
from math import comb

def sign_test(a, b):
    """The chance of a split at least as uneven as a against b, if every win were a fair coin."""
    n = a + b
    one_side = sum(comb(n, i) for i in range(____))      # i = 0 up to AND including the smaller count
    return min(1.0, ____)

print(f"1 against 3:    {sign_test(1, 3):.3f}")
print(f"handbook, 5:10  {sign_test(5, 10):.3f}")
reports = tally(REPORTS)
print(f"reports, 22:12  {sign_test(reports['words'], reports['meaning']):.3f}")
print("15 decided questions. How uneven must they be?")
for a in (5, 4, 3, 2):
    print(f"   {a:2} against {15 - a}: {sign_test(a, 15 - a):.3f}")
</script>
<script type="text/x-python" data-part="solution">
from math import comb

def sign_test(a, b):
    """The chance of a split at least as uneven as a against b, if every win were a fair coin."""
    n = a + b
    one_side = sum(comb(n, i) for i in range(min(a, b) + 1))      # i = 0 up to AND including the smaller count
    return min(1.0, 2 * one_side / 2 ** n)

print(f"1 against 3:    {sign_test(1, 3):.3f}")
print(f"handbook, 5:10  {sign_test(5, 10):.3f}")
reports = tally(REPORTS)
print(f"reports, 22:12  {sign_test(reports['words'], reports['meaning']):.3f}")
print("15 decided questions. How uneven must they be?")
for a in (5, 4, 3, 2):
    print(f"   {a:2} against {15 - a}: {sign_test(a, 15 - a):.3f}")
</script>
<script type="text/x-python" data-part="check">
_v = sign_test(1, 3)
assert abs(_v - 0.125) > 1e-9, "You left out the smaller count itself. range(n) stops before n, so use range(min(a, b) + 1)."
assert abs(_v - 0.3125) > 1e-9, "That is one direction only. The split could have gone the other way too, so double it."
assert abs(_v - 0.625) < 1e-9, f"For 1 against 3 the answer is 10 of 16, 0.625. Yours: {_v:.4f}. Twice the sum, divided by 2 ** n."
assert abs(sign_test(10, 5) - sign_test(5, 10)) < 1e-12, "10 against 5 is as uneven as 5 against 10. Use the smaller of the two: min(a, b)."
assert sign_test(4, 4) == 1.0, "An even split is no evidence at all, so the answer is 1. Keep the min(1.0, ...)."
</script>
<div data-hint><code>range(x)</code> stops before x. To include the smaller count, use <code>min(a, b) + 1</code>.</div>
<div data-hint>Double the sum and divide by the number of results: <code>2 * one_side / 2 ** n</code>.</div>
</py-cell>

**0.302** for the handbook and **0.121** for the reports. If the two searches were equally good, a split like 5 to 10 would still appear in about 3 of 10 such tests. So neither result shows that one side is better, not even on its own collection. With 15 decided questions you need 3 against 12 (0.035) before chance falls below 5%, a common limit.

What survives? Every single win is a fact: BM25 did put the deploy page first. The *kinds* of failure are visible too, because you can read them. The totals are weak evidence. The lesson on [comparing two versions](#/l/11-evals/comparing-two-versions) goes further.

### Why one word can drown

BM25 adds up one amount per matching word, so a rare word keeps its full weight, however long the question is. An embedding model reads all the words and returns one list of 384 numbers. Every word must share that space.

Look at the codes. For "Locker shows E17" the page about E17 gets a cosine of 0.574 and the page about E41 gets 0.500. The model sees two pages about a locker that shows an error, and the code moves the score a little. BM25 gives 2.96 and 1.06. It was a tie because the right page is first both times, but the margins differ. In a collection with hundreds of error pages, a small margin has many more chances to be overtaken. That is our reasoning, not a measurement: this handbook has two such pages. <claim-tag kind="inferred"></claim-tag>

The reverse also holds. Ask for `E42`, which does not exist. BM25 returns an empty list, which is honest. The search by meaning always returns 25 pages, so something always looks like a result. [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) deals with that.

### When the word search misses its own specialty

Exact words are the strength of BM25 only if both sides spell them the same. The [[tokenizer|tokenizer]] of our BM25 keeps `bt-7704` as one word. A customer types `BT7704`, or `bt 7704`. Neither matches.

One repair adds each code a second time without its separator, on the pages and in the questions. The original words stay.

<py-cell id="d2-codes" title="Exercise · one code, three spellings" uses="handbook,bm25">
<script type="text/x-python" data-part="starter">
import re

CODE = re.compile(r"\b([a-z]{1,3})[- ]?(\d{2,})\b")       # 1 to 3 letters, maybe - or a space, 2 or more digits

def with_codes(text):
    words = tokenize(text)
    for letters, digits in CODE.findall(text.lower()):
        code = ____                                        # bt and 7704 -> bt7704
        if ____:                                           # do not count the same word twice
            words.append(code)
    return words

plain, better = build_index(TEXTS), build_index(TEXTS, with_codes)
for typed in ("BT-7704", "BT7704", "bt 7704", "E-41", "E42"):
    print(f"{typed:8} before {[d for d, _ in search(typed, plain)]}   after {[d for d, _ in search(typed, better)]}")
</script>
<script type="text/x-python" data-part="solution">
import re

CODE = re.compile(r"\b([a-z]{1,3})[- ]?(\d{2,})\b")       # 1 to 3 letters, maybe - or a space, 2 or more digits

def with_codes(text):
    words = tokenize(text)
    for letters, digits in CODE.findall(text.lower()):
        code = letters + digits                            # bt and 7704 -> bt7704
        if code not in words:                              # do not count the same word twice
            words.append(code)
    return words

plain, better = build_index(TEXTS), build_index(TEXTS, with_codes)
for typed in ("BT-7704", "BT7704", "bt 7704", "E-41", "E42"):
    print(f"{typed:8} before {[d for d, _ in search(typed, plain)]}   after {[d for d, _ in search(typed, better)]}")
</script>
<script type="text/x-python" data-part="check">
assert with_codes("part BT-7704") == ["part", "bt-7704", "bt7704"], f"The original words stay and the joined code is added at the end. Yours: {with_codes('part BT-7704')}."
assert with_codes("error E41") == ["error", "e41"], f"e41 is already a word, so it must not be added again, or it would count twice. Yours: {with_codes('error E41')}. Add it only if code not in words."
_i = build_index(TEXTS, with_codes)
for _t in ("BT-7704", "BT7704", "bt 7704"):
    assert [d for d, _ in search(_t, _i)][:1] == ["battery-swap"], f"{_t} should find battery-swap. Is the joined code lower case and without - or space?"
assert search("E42", _i) == [], "E42 is in no page, so it must still find nothing."
</script>
<div data-hint>Joining two strings is <code>letters + digits</code>.</div>
<div data-hint>The second gap: <code>code not in words</code>.</div>
</py-cell>

The pattern has a price. It also joins "to 40" into `to40`, a word that nobody will search for. That is harmless here, and in a large index it is a lot of extra words. Test such a rule on your own codes before you trust it.

### Can a rule choose the side?

A perfect chooser would have the right page first on 27 handbook questions and 42 report questions. So why not look at the question and send it to the better search? Such a component is called a [[router]]. The lesson's script tries two simple rules. The table shows the right page first:

| Rule | Handbook, of 30 | Reports, of 60 |
|---|---|---|
| Always words | 18 | 37 |
| Always meaning | 23 | 27 |
| A digit in the question: words. Otherwise meaning | 23 | 28 |
| Up to 4 words long: words. Otherwise meaning | 23 | 27 |
| A perfect chooser | 27 | 42 |

Neither rule beats the better single search on either collection. The clue you need, whether the page uses the same words as the question, is not in the question. You learn it only by searching. Running both and joining the lists needs no such guess, and that is one argument for [hybrid search](#/l/9-rag/hybrid-search).

### What you pay for each side

| | Keyword | Semantic |
|---|---|---|
| Before the first search | Count words. No model | Run a model over every page |
| For each question | Look up a few words | Run the model once, then compare |
| A new product name | Works as soon as the page is indexed | The model has never seen it. It may land anywhere |
| Another language in the question | Finds only shared words, such as names | Works if the model was trained on both languages |
| A wrong result | Print the matching words | Compare cosines, and guess |
| Changing it | Rebuild the word index | A new model means embedding every page again |

### Common bugs

| Symptom | Usual cause | Check |
|---|---|---|
| One side never wins | Its index is old, empty or built from other text | Count the documents in both indexes |
| Words look terrible | Pages that were not returned were skipped, or counted as place 0 | Give a missing page a place worse than any real one |
| Meaning looks perfect | The questions were copied from the output of a model that read the pages | Use questions from logs |
| The comparison flips between two runs | Ties in the scores are ordered at random | Break ties by id |
| Meaning loses everywhere after an upgrade | Pages embedded with the old model, questions with the new one | Store the model name with every vector |
| "No difference" | Only totals were compared | Print the ids that changed |

### Harder exercises

1. Write five questions of your own for each side, before you run them. Type them in the box. How many go the way you predicted?
2. Take the ten questions that meaning won. For each, change one word so that BM25 wins. What did you have to know to choose that word?
3. Rewrite `winner` so that a win needs a gap of at least 3 places. How many wins remain on `rows`, and on `REPORTS`?
4. A colleague suggests removing the ties from the report, because "they carry no information". What does the number of ties tell you about paying for two searches?

### Interview questions

**When does keyword search beat semantic search?**
When the page and the question share a rare exact word: a code, a name, a term. It also helps on text far from what the embedding model was trained on, as BEIR reports. But measure it. In our small handbook the code questions were ties, because other words were enough.

**You have 30 labelled questions and semantic search wins 10 to 5 with 15 ties. Do you switch keyword search off?**
No. A split of 5 to 10 happens in about 30% of tests between equal searches. And the five wins are questions you would lose. Look at them, see whether they are real, and collect more questions.

**How would you make the comparison fair?**
The same documents and the same text on both sides, questions from real users, right pages decided before the search runs, a rule for winning that is chosen beforehand, and a place for pages that are not found.

**Search by meaning finds nothing for a new product name. Why, and what do you do?**
The model has no useful position for a word it never learned, so the rest of the question decides. Keyword search finds the name as soon as the page is indexed. Run both and join them.

**Your BM25 finds nothing for a part number that is clearly in the manual.**
The two sides cut the text differently. Print the tokens of the question and of the page. Then add a normal form for codes to both, and test that the ordinary words still match.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="27">

On the 30 handbook questions, words had the right page first 18 times and meaning 23 times. At least one of them had it first on how many, and what does that number mean?

<div slot="answer">

27. It is the most that a perfect chooser between the two could reach. It is larger than 23, so each side finds pages first that the other does not.

</div>
</recall-q>
<recall-q id="r2">

BM25 won the question about the driver who left. Why should you not be proud of that win, and how did you find out?

<div slot="answer">

All its points came from `a`, `the`, `do` and `we`. You see it by listing the points per matching word. Without small words the page is not found at all.

</div>
</recall-q>
<recall-q id="r3">

Meaning led 10 to 5 on the handbook, and words led 22 to 12 on the reports. Name two things that this does and does not show.

<div slot="answer">

It shows that the leader can change with the documents and the way the questions were written, and that single wins are real. It does not show that one method is better: 5 to 10 has a chance of about 30% between equal searches, and 22 to 12 about 12%.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="beir-paper-2021,entityquestions-paper,robertson-zaragoza-bm25,sbert-semantic-search-docs"></res-list>
