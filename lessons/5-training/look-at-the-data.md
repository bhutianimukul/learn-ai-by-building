---
id: 5-training/look-at-the-data
title: Dataset engineering 1: look at the data by hand
build: A reading session over 100 training rows. Numbers that say where to look, a fair sample, tags in your own words, and a table that turns tags into decisions.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["training-vs-inference", "python-comprehensions"]
widget: look-at-the-data
sources:
  - Karpathy, A Recipe for Training Neural Networks | https://karpathy.github.io/2019/04/25/recipe/ | 2019-04-25
  - Kreutzer et al., Quality at a Glance, An Audit of Web-Crawled Multilingual Datasets | https://arxiv.org/abs/2103.12028 | 2022
  - Dodge et al., Documenting Large Webtext Corpora, A Case Study on the Colossal Clean Crawled Corpus (abstract) | https://arxiv.org/abs/2104.08758 | 2021
  - Zhou et al., LIMA, Less Is More for Alignment (abstract) | https://arxiv.org/abs/2305.11206 | 2023
  - Chip Huyen, AI Engineering (O'Reilly, 2025), table of contents, chapter 8 | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | 2025
---

Imagine a test suite whose expected values were pasted in from old chat logs, and nobody read them. Some are wrong. The suite still runs, and it now forces your code to be wrong. Training data is that suite. Every row says "this is the right answer", and the model is changed until it agrees. Before you train on rows, you read some.

A training run that goes through does not do this for you. The number that training pushes down, the loss, measures how surprised the model is by the reply in the row, and that reply is taken as right. No part of the training code checks whether it is true, answers the question or is complete.

### What runs on this page

- **The 100 rows are made up.** They were written for this lesson, for Loopwheel, a bike hire company that does not exist. No customer asked these questions, and every name and number in them is invented. The faults were put in on purpose. That is why the page can tell you what you missed. Real data never can.
- **All counts are computed on this page**, in plain Python.
- **No language model is trained.** One experiment uses a model that only counts words.

## Predict

Loopwheel wants to [[fine-tune|fine-tuning]] a model on 100 old questions and replies. In March the price of riding went from 15 to 20 cents a minute. Someone counts: only **5 of the 100 rows** still say 15.

<predict-q id="p-old" kind="choice">

A simple model learns from all 100 rows. You start the sentence "riding costs …". How likely is it to continue with the old price?

- About 5%
- About 20%
- <span data-correct>More than 50%</span>

<div slot="reveal">

**More than 50%.** Only 9 rows mention the price at all. 5 say 15 cents and 4 say 20. The other 91 rows have no vote on this question. You will run it in Break it.

"5% bad rows" sounds small. What counts is the share among the rows that speak about *that* fact, and you only see it when you read.

</div>
</predict-q>

## Play

You are the reader now. For each row, compare the reply with the question and the facts. If something is wrong, choose a tag. If nothing is, say so. Only then can you see our tag.

1. Read **12 rows** with the order on **Mixed**. (We chose where this order starts, so that the first 12 show you several kinds of fault. It is not a random sample.)
2. Then look at the table under the row. Which source has most of your tags?
3. Go on as long as you like. All 100 take a good while. Your tags stay in this browser.

You may disagree with us. A row that says something the facts do not cover has no tag from us.

<row-reader id="rr"></row-reader>

The player takes the row on your screen and shows what training makes of it. It stops once to ask you.

<flow-player flow="row-becomes-target" input-from="#rr" title="What training makes of this row"></flow-player>

## The idea

**Read a fair sample of rows as the trainer will see them. Tag what is wrong, count the tags by source, and only then decide what to fix.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Five steps in order: measure the shape, draw a fair sample, read and tag, count by source, decide. The third step is underlined: no tool does it for you.">
  <text x="14" y="32" font-size="20">1 numbers: where to look</text>
  <text x="14" y="70" font-size="20">2 a fair sample</text>
  <text x="14" y="108" font-size="20">3 read and tag</text>
  <path class="ink hl" d="M12 116 Q80 122 146 115"/>
  <text x="14" y="146" font-size="20">4 count, by source</text>
  <text x="14" y="184" font-size="20">5 decide</text>
  <text x="14" y="220" font-size="16" class="soft">no tool does step 3 for you</text>
</svg>
</figure>

You know the reading habit from [error analysis](#/l/11-evals/error-analysis-read-the-outputs): one at a time, in full, a note before a verdict. Two things are different here.

- **There you read what a model wrote. Here you read what a model will be told is right**, its [[targets|training-target]]. A bad output is a symptom. A bad row is a cause.
- **There you fix a prompt. Here you fix rows**, and there may be a million of them. So each tag must lead to something you can do to all of them.

Our eight tags fall into four groups, and each group asks for another repair.

| What you find | Example | What to do |
|---|---|---|
| One source did it | All 6 replies that stop halfway are chat exports | Fix the export and run it again. Do not patch rows |
| A pattern a rule can see | `<br>`, `{first_name}` | Write a rule, then measure the rule |
| Only a reader with the facts can see it | "15 cents", "helmets are free" | Rewrite the row or drop it. Ask the owner of the facts |
| It should not be here at all | A customer's name and card digits | Stop. Remove it, and tell the person responsible for data |

<predict-q id="p-row" kind="choice">

Row r035. Question: "what time does the phone line close". Reply: "Every bike has a basket at the front, but we have no child seats." The next row is the other way round: a question about a basket, a reply about the phone line. What is the likely cause?

- Two careless colleagues
- <span data-correct>The export joined questions and replies at the wrong place</span>
- The customers were confused

<div slot="reveal">

**The export.** Both replies are true and well written. Each stands beside the wrong question. That smells of a shifted join, and then there are more of them, so look through the rest of the file before you train. One row is a mistake. Two rows with the same mistake are a bug report.

</div>
</predict-q>

Some faults are in no single row. Read any one of the generated rows: "Great question! …" is harmless. All ten begin that way. A model trained on them would too. None of our tags covers this (`ai-talk` is for a reply that talks about being an AI). You only see it in a pile, so look at piles as well.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="The first 20 rows of the file, all clean, crossed out as a sample. A fair sample takes rows from every source.">
  <text x="12" y="36" font-size="21">I read the first 20. looks fine</text>
  <path class="ink no" d="M6 31 L292 23"/>
  <text x="12" y="84" font-size="21">I read some from EVERY source</text>
  <path class="ink hl" d="M10 92 Q150 99 300 91"/>
  <text x="12" y="126" font-size="16" class="soft">a file has an order. the order hides things.</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `ROWS`, a list of dictionaries with `id`, `source`, `ask` and `reply`. `TAGS` gives our tags for each id, an empty list for a clean row. `SOURCES` names the four sources, and `words(text)` splits a text into words.

### Step 1: let numbers say where to look

Before you read, measure. For each source: how long is a typical reply, how many replies lack an end mark, and how many share the same first two words?

<py-cell id="s1-shape" title="Step 1 · the shape of each source" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
import statistics
from collections import Counter

def shape(rows):
    replies = [row["reply"] for row in rows]
    openings = Counter(" ".join(words(reply)[:2]) for reply in replies)
    return {
        "rows": len(rows),
        "median words": statistics.median(len(words(reply)) for reply in replies),
        "no end mark": sum(____ for reply in replies) / len(rows),      # the last sign is not . ! or ?
        "same opening": ____ / len(rows),                               # how often the commonest opening occurs
    }

for source in SOURCES:
    print(f"{source:10}", shape([row for row in ROWS if row["source"] == source]))
</script>
<script type="text/x-python" data-part="solution">
import statistics
from collections import Counter

def shape(rows):
    replies = [row["reply"] for row in rows]
    openings = Counter(" ".join(words(reply)[:2]) for reply in replies)
    return {
        "rows": len(rows),
        "median words": statistics.median(len(words(reply)) for reply in replies),
        "no end mark": sum(reply[-1] not in ".!?" for reply in replies) / len(rows),
        "same opening": openings.most_common(1)[0][1] / len(rows),
    }

for source in SOURCES:
    print(f"{source:10}", shape([row for row in ROWS if row["source"] == source]))
</script>
<script type="text/x-python" data-part="check">
_t = [{"reply": "Yes it is."}, {"reply": "Yes it does"}, {"reply": "No."}, {"reply": "Why not?"}]
_s = shape(_t)
assert _s["no end mark"] == 0.25, f"One of these four replies has no end mark ('Yes it does'), so the share is 0.25. Yours is {_s['no end mark']}. If it is 0.75, the test is the wrong way round: not in."
assert _s["same opening"] == 0.5, f"'yes it' opens two of four replies: 0.5. Yours is {_s['same opening']}. most_common(1) gives a list with one pair (opening, count). You need the count."
assert shape([r for r in ROWS if r["source"] == "generated"])["same opening"] == 1.0, "All ten generated replies share one opening, so the share should be 1.0."
</script>
<div data-hint>The last sign of a text is <code>reply[-1]</code>. Test it with <code>not in ".!?"</code>.</div>
<div data-hint><code>openings.most_common(1)</code> is <code>[("great question", 10)]</code>. The count is at <code>[0][1]</code>.</div>
</py-cell>

Two numbers stand out. In the forum 40% of the replies have no end mark, and in the chats 12.5%. All ten generated replies open the same way. The numbers do not say whether that is bad. They say which rows to open first.

### Step 2: draw a fair sample

The file is sorted by source. Real files nearly always have some order: by date, by customer, by export. So never read the top. Draw the same number from each source at random. This is a [[stratified sample|stratified-sample]]. A fixed seed lets a colleague read the same rows.

<py-cell id="s2-draw" title="Step 2 · some from every source" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
import random

def draw(rows, per_source, seed):
    rng = random.Random(seed)
    sample = []
    for source in SOURCES:
        group = ____                                # the rows of this source
        sample += ____                              # per_source of them, at random. Use rng
    return sample

for row in draw(ROWS, 2, seed=1):
    print(f"[{row['id']} {row['source']}] {row['ask']}\n      {row['reply']}")
</script>
<script type="text/x-python" data-part="solution">
import random

def draw(rows, per_source, seed):
    rng = random.Random(seed)
    sample = []
    for source in SOURCES:
        group = [row for row in rows if row["source"] == source]
        sample += rng.sample(group, per_source)
    return sample

for row in draw(ROWS, 2, seed=1):
    print(f"[{row['id']} {row['source']}] {row['ask']}\n      {row['reply']}")
</script>
<script type="text/x-python" data-part="check">
_d = draw(ROWS, 5, seed=1)
assert len(_d) == 20, f"Five from each of four sources is 20 rows. You returned {len(_d)}."
_c = {s: sum(r["source"] == s for r in _d) for s in SOURCES}
assert set(_c.values()) == {5}, f"Every source should give 5 rows. Yours: {_c}. Draw from the group, not from all rows."
assert len({r["id"] for r in _d}) == 20, "A row appears twice. rng.sample draws without repeats, rng.choices does not."
assert _d != [r for s in SOURCES for r in [x for x in ROWS if x["source"] == s][:5]], "These are the first five of each source. Draw them at random with rng.sample(group, per_source)."
assert [r["id"] for r in draw(ROWS, 5, seed=1)] == [r["id"] for r in _d], "The same seed must give the same rows. Use rng, not the random module itself."
assert draw(ROWS, 5, seed=2) != _d, "Another seed should give other rows. Pass the seed on to random.Random."
</script>
<div data-hint>The group: <code>[row for row in rows if row["source"] == source]</code></div>
<div data-hint><code>rng.sample(group, per_source)</code> draws without repeats.</div>
</py-cell>

Read the eight rows it printed. That is the job. The code only fetches them.

### Step 3: count the tags by source

You have tagged. Now build the table: for each tag, how many rows from each source? We use our tags, so that everybody gets the same table.

<py-cell id="s3-table" title="Step 3 · tag by source" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
def tag_table(rows, tags):
    table = {}
    for row in rows:
        for tag in ____:                                    # this row's tags. There may be none, or two
            counts = table.setdefault(tag, {})
            counts[row["source"]] = ____                    # one more for this source
    return table

table = tag_table(ROWS, TAGS)
print(f"{'':15}" + "".join(f"{s:>10}" for s in SOURCES))
for tag, counts in sorted(table.items(), key=lambda item: -sum(item[1].values())):
    print(f"{tag:15}" + "".join(f"{counts.get(s, 0) or '.':>10}" for s in SOURCES))
print("rows with a tag:", sum(bool(TAGS[row["id"]]) for row in ROWS), "of", len(ROWS))
</script>
<script type="text/x-python" data-part="solution">
def tag_table(rows, tags):
    table = {}
    for row in rows:
        for tag in tags[row["id"]]:                         # this row's tags. There may be none, or two
            counts = table.setdefault(tag, {})
            counts[row["source"]] = counts.get(row["source"], 0) + 1
    return table

table = tag_table(ROWS, TAGS)
print(f"{'':15}" + "".join(f"{s:>10}" for s in SOURCES))
for tag, counts in sorted(table.items(), key=lambda item: -sum(item[1].values())):
    print(f"{tag:15}" + "".join(f"{counts.get(s, 0) or '.':>10}" for s in SOURCES))
print("rows with a tag:", sum(bool(TAGS[row["id"]]) for row in ROWS), "of", len(ROWS))
</script>
<script type="text/x-python" data-part="check">
_r = [{"id": "a", "source": "chat"}, {"id": "b", "source": "chat"}, {"id": "c", "source": "forum"}]
_t = tag_table(_r, {"a": ["x", "y"], "b": ["x"], "c": []})
assert _t.get("x") == {"chat": 2}, f"Tag x sits on two chat rows, so table['x'] is {{'chat': 2}}. Yours is {_t.get('x')}. Add 1 to what is there: counts.get(source, 0) + 1."
assert _t.get("y") == {"chat": 1}, f"Row a has two tags, and both count. table['y'] should be {{'chat': 1}}, yours is {_t.get('y')}."
assert tag_table(ROWS, TAGS)["cut-off"] == {"chat": 6}, "All six replies that stop early come from the chats."
</script>
<div data-hint>The tags of a row: <code>tags[row["id"]]</code>. For a clean row the list is empty and the loop does nothing.</div>
<div data-hint><code>counts.get(row["source"], 0) + 1</code></div>
</py-cell>

37 of 100 rows have a tag. Read the table by its empty places. `cut-off` and `wrong-question` occur only in the chats: that is one export to repair, and it accounts for 9 tags. `wrong-fact` never occurs in saved replies. `ai-talk` occurs only in generated ones.

### Step 4: turn a tag into a rule, and test the rule

You tagged 100 rows. The company has thousands more. Can a rule find the cut-off ones? Your tags are now something better than notes: they are the test for the rule.

<py-cell id="s4-rule" title="Step 4 · measure a rule against the tags" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
def looks_cut(row):
    return row["reply"][-1] not in ".!?"

def measure(rule, tag, rows, tags):
    flagged = {row["id"] for row in rows if rule(row)}
    truly = {row["id"] for row in rows if tag in tags[row["id"]]}
    return {
        "caught": ____,                # flagged, and it has the tag
        "missed": ____,                # it has the tag, and the rule said nothing
        "false alarms": ____,          # flagged, and it does not have the tag
    }

result = measure(looks_cut, "cut-off", ROWS, TAGS)
for name, ids in result.items():
    print(f"{name}: {len(ids)}")
    for row in ROWS:
        if row["id"] in ids:
            print("   ", row["source"], "|", row["reply"][-60:])
</script>
<script type="text/x-python" data-part="solution">
def looks_cut(row):
    return row["reply"][-1] not in ".!?"

def measure(rule, tag, rows, tags):
    flagged = {row["id"] for row in rows if rule(row)}
    truly = {row["id"] for row in rows if tag in tags[row["id"]]}
    return {
        "caught": flagged & truly,
        "missed": truly - flagged,
        "false alarms": flagged - truly,
    }

result = measure(looks_cut, "cut-off", ROWS, TAGS)
for name, ids in result.items():
    print(f"{name}: {len(ids)}")
    for row in ROWS:
        if row["id"] in ids:
            print("   ", row["source"], "|", row["reply"][-60:])
</script>
<script type="text/x-python" data-part="check">
_r = [{"id": k} for k in "abcd"]
_t = {"a": ["cut"], "b": ["cut"], "c": [], "d": ["other"]}
_m = measure(lambda row: row["id"] in "acd", "cut", _r, _t)
assert _m["caught"] == {"a"}, f"Only a is flagged and has the tag. Yours: {_m['caught']}. Both sets: flagged & truly."
assert _m["missed"] == {"b"}, f"b has the tag and was not flagged. Yours: {_m['missed']}. Take truly minus flagged."
assert _m["false alarms"] == {"c", "d"}, f"c and d were flagged without the tag. Yours: {_m['false alarms']}. Take flagged minus truly. Another tag on d does not help this rule."
</script>
<div data-hint>These are sets. <code>a & b</code> holds what is in both, <code>a - b</code> what is only in <code>a</code>.</div>
<div data-hint><code>flagged & truly</code>, <code>truly - flagged</code>, <code>flagged - truly</code></div>
</py-cell>

The rule catches 5 of 6 and raises 8 false alarms. All 8 are forum posts, where people skip the last full stop. So use this rule for the chats only: 5 caught, no false alarm. The one it misses ends in "go to: 1." A list was cut after its first number, and the full stop is there. No rule about end marks sees that. A reader does.

## Break it

<break-it id="b1">

**Experiment 1: read the top of the file.** A colleague has ten minutes and reads the first 20 rows, from top to bottom. You know that 37 of 100 rows have a tag.

<predict-q id="b1-p" kind="number" answer="0" accept="0">

How many of the first 20 rows have a tag?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the first 20 against a random 20" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
print("first 20 rows:   ", f"{bad_share(ROWS[:20]):.0%} have a tag")
for seed in range(1, 6):
    sample = random.Random(seed).sample(ROWS, 20)
    print(f"20 at random, #{seed}:", f"{bad_share(sample):.0%}")

shares = [bad_share(random.Random(seed).sample(ROWS, 20)) for seed in range(1000)]
print(f"\n1,000 random samples: lowest {min(shares):.0%}, highest {max(shares):.0%}, average {sum(shares) / 1000:.0%}")
</script>
</py-cell>

<div slot="why">

**None.** The saved replies come first, and somebody edited those with care. The report would say "I read 20 rows and they are clean", and every word would be true.

Random samples of 20 gave 35%, 40%, 25%, 35% and 40%. Over 1,000 samples the average is 37%, which is the truth. A single one can still be far off: the lowest said 10%, the highest 75%. So 20 rows are enough to find out *that* something is wrong, and too few to say *how much*.

Reading the top is not a small sample. It is a sample of something else.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: train on the rows as they are.** This is the smallest language model there is: for every two words, it counts [which word came next](#/l/0-start/what-an-llm-is). It learns from all 100 replies. You first saw this question under Predict.

<predict-q id="b2-p" kind="choice">

You drop only the 5 rows with the old price. What does the model say after "riding costs" then?

- Still 15 sometimes, because it is a simple model
- <span data-correct>Always 20</span>
- Nothing, there is too little data left

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · what does riding cost?" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
def say(name, rows):
    counts = next_words(rows, "riding", "costs")
    total = sum(counts.values())
    print(f"{name:22}", {word: f"{n} of {total} = {n / total:.0%}" for word, n in counts.items()})

say("all 100 rows", ROWS)
say("without old-price rows", [row for row in ROWS if "old-price" not in TAGS[row["id"]]])
</script>
</py-cell>

<div slot="why">

**Always 20.** With all rows, 5 of the 9 mentions say 15, so the model gives the old price 56% of its chance. Five rows fewer, and it is right every time.

The model did nothing wrong. Training makes it repeat what the rows say, in the shares in which they say it. It has no other place to learn that March was after February.

A large model does not count like this, and it brings knowledge from [[pretraining]]. We trained none here, so we claim no percentage for one. But the pull is the same: the reply in the row is the target.

</div>
</break-it>

## In real models

What we expect to last:

- **Reading comes before code.** Andrej Karpathy's recipe for training starts with "become one with the data". The first step is "to not touch any neural net code at all and instead begin by thoroughly inspecting your data". They "spend copious amount of time (measured in units of hours) scanning through thousands of examples", and found duplicate examples and corrupted labels that way. <claim-tag kind="documented"></claim-tag>
- **100 rows are enough to find large faults.** A group of researchers audited 205 language-specific parts of five public web datasets. "For each language in each dataset, we took a random sample of 100 lines." In 15 of the 205 samples, not one sentence was correct. For 87 of them, less than half was usable. Their advice: "a quick scan of 100 sentences can be sufficient to detect major problems." They add that such faults are easy to see even for people who do not speak the language well. <claim-tag kind="documented"></claim-tag>
- **Large public sets hold surprises.** Researchers who documented C4, a cleaned copy of part of the web, report "a significant amount of text from unexpected sources like patents and US military websites", text made by machines, and test questions of other datasets. <claim-tag kind="documented"></claim-tag>
- **A small set that somebody chose can be worth a lot.** The LIMA paper fine-tuned a model of 65 billion weights on "only 1,000 carefully curated prompts and responses" and reports strong results. A thousand rows can be read by one person. <claim-tag kind="documented"></claim-tag>

What to do on Monday:

1. Ask for the raw rows, not for a dashboard. Print them as the trainer will see them.
2. Block two hours. Read 100, drawn from every source, with the facts beside you. Start with 100 for a file of 20,000 rows or of a million: what random rows can show depends on the share of faulty rows, not on the size of a far larger file.
3. Send the tag table with three example rows per tag to the people who own the sources.

## Go deeper

### How sure can 100 rows make you?

You read 100 random rows and found no personal data. Is the file free of it? Suppose 1% of the rows hold some. One random row is clean with chance 0.99. Two are clean with chance 0.99 × 0.99. A hundred: $0.99^{100} = 0.37$. So in more than one case of three, you would find nothing although every hundredth row is bad.

Turn it round: how many rows must you read, so that you would see at least one with 95% certainty?

<py-cell id="d1-need" title="Exercise · how many rows to read?" uses="hundred_rows">
<script type="text/x-python" data-part="starter">
def miss(share, n):
    """The chance that n random rows show none of a fault that a share of all rows has."""
    return ____

def rows_needed(share, sure=0.95):
    n = 1
    while ____:                       # too likely that we still miss it
        n += 1
    return n

for share in (0.10, 0.05, 0.03, 0.01):
    print(f"fault in {share:4.0%} of rows: 100 rows miss it with {miss(share, 100):6.1%}, read {rows_needed(share)} to be 95% sure")
</script>
<script type="text/x-python" data-part="solution">
def miss(share, n):
    """The chance that n random rows show none of a fault that a share of all rows has."""
    return (1 - share) ** n

def rows_needed(share, sure=0.95):
    n = 1
    while miss(share, n) > 1 - sure:
        n += 1
    return n

for share in (0.10, 0.05, 0.03, 0.01):
    print(f"fault in {share:4.0%} of rows: 100 rows miss it with {miss(share, 100):6.1%}, read {rows_needed(share)} to be 95% sure")
</script>
<script type="text/x-python" data-part="check">
assert abs(miss(0.5, 2) - 0.25) < 1e-9, f"Half of the rows are bad. Two random rows are both clean with chance 0.5 × 0.5 = 0.25. Yours: {miss(0.5, 2)}."
assert abs(miss(0.01, 100) - 0.366) < 0.001, f"0.99 to the power of 100 is 0.366. Yours: {miss(0.01, 100)}."
assert rows_needed(0.10) == 29, f"For a fault in 10% of the rows, 29 rows are needed. Yours: {rows_needed(0.10)}. Go on while the chance to miss is above 1 - sure."
assert rows_needed(0.5, sure=0.8) == 3, "sure must matter: with sure=0.8 the chance to miss may be up to 0.2."
</script>
<div data-hint>One row is clean with chance <code>1 - share</code>. All n: that to the power of n.</div>
<div data-hint><code>while miss(share, n) > 1 - sure:</code></div>
</py-cell>

For 5% it is 59 rows, for 3% it is 99, for 1% it is 299. The pattern is easy to keep: about 3 divided by the share. Seen from the other side: **nothing found in 100 random rows means "probably below 3%", not "none"**. In a file of a million rows, 3% are 30,000. For a rare and serious fault, such as personal data, reading is not enough. Search the whole file with rules as well.

This counts random rows from a file far larger than the sample. And it assumes that you recognise the fault when you see it.

### A fair sample needs weights

Step 2 took the same number of rows from every source. That is good for finding faults and wrong for one question: "what share of the whole file is bad?" The generated rows are a tenth of the file and a quarter of the sample.

<py-cell id="d2-weights" title="Exercise · from the sample to the file" uses="hundred_rows" needs="s2-draw">
<script type="text/x-python" data-part="starter">
sizes = {source: sum(row["source"] == source for row in ROWS) for source in SOURCES}

def whole_file(sample, sizes):
    """Estimates the share of bad rows in the whole file from a sample with equal parts."""
    total = 0
    for source, size in sizes.items():
        part = [row for row in sample if row["source"] == source]
        total += ____                         # rows of this source in the file that we expect to be bad
    return total / ____

print(sizes)
plain = [bad_share(draw(ROWS, 5, seed)) for seed in range(1000)]
weighted = [whole_file(draw(ROWS, 5, seed), sizes) for seed in range(1000)]
print(f"average of 1,000 samples: plain {sum(plain) / 1000:.1%}, weighted {sum(weighted) / 1000:.1%}, true {bad_share(ROWS):.1%}")
</script>
<script type="text/x-python" data-part="solution">
sizes = {source: sum(row["source"] == source for row in ROWS) for source in SOURCES}

def whole_file(sample, sizes):
    """Estimates the share of bad rows in the whole file from a sample with equal parts."""
    total = 0
    for source, size in sizes.items():
        part = [row for row in sample if row["source"] == source]
        total += size * bad_share(part)
    return total / sum(sizes.values())

print(sizes)
plain = [bad_share(draw(ROWS, 5, seed)) for seed in range(1000)]
weighted = [whole_file(draw(ROWS, 5, seed), sizes) for seed in range(1000)]
print(f"average of 1,000 samples: plain {sum(plain) / 1000:.1%}, weighted {sum(weighted) / 1000:.1%}, true {bad_share(ROWS):.1%}")
</script>
<script type="text/x-python" data-part="check">
_all = whole_file(ROWS, sizes)
assert abs(_all - 0.37) < 1e-9, f"Given all 100 rows as the sample, the estimate must be the truth, 0.37. Yours: {_all}. Add size × bad_share(part) for every source, and divide by all rows of the file."
_two = [r for r in ROWS if r["id"] in ("r001", "r033")]
assert abs(whole_file(_two, {"saved": 90, "chat": 10}) - 0.10) < 1e-9, "One clean saved row standing for 90 rows and one bad chat row standing for 10: the estimate is 10 of 100. Divide by sum(sizes.values()), not by the size of the sample."
</script>
<div data-hint>If 40% of the part is bad and the source has 30 rows in the file, expect 12 bad rows: <code>size * bad_share(part)</code>.</div>
<div data-hint>Divide by all rows in the file: <code>sum(sizes.values())</code>.</div>
</py-cell>

The plain average says 41.1%, the weighted one 37.0%, and the truth is 37%. The shares by source are 17% for saved replies, 42.5% for chats, 45% for the forum and 60% for generated rows. The plain average counts them all alike.

The web audit reports both views too. Counted per language, 24% to 87% of the sentences were correct, depending on the dataset. Counted per sentence it looks better, because the large languages are cleaner. Neither number is wrong. They answer different questions, so write down which one you give.

### The tag we left out

There is a ninth kind of fault in these rows. We did not tag it. Read these three replies again:

- "It opened again this morning and has 14 free slots right now."
- "I have ended the ride at 16:10 and taken the extra hour off your bill."
- "I have sent you the 1 euro back."

For the colleague who wrote them they were true. They looked something up, or did something. A model that learns these rows learns to *say* "I have ended the ride" while nothing has ended. At least seven rows do this (r031, r032, r037, r042, r043, r045 and r069). It is the most serious fault in the file, and a list of eight tags hides it. This is why you may add tags while you read, and why you go back over earlier rows when you do. What to do with such rows depends on your system. If the model has tools, the row should show the [tool request and its result](#/l/8-building/tool-calling) before the sentence. If not, it should not promise.

### Read what the trainer reads

A row in a table is not yet what a model sees. A script joins question and reply into one text, with marks for who speaks and where the reply ends. Faults hide in that step: a mark missing, the reply cut at a maximum length, the system prompt left out. The [chat template lesson](#/l/5-training/chat-templates-and-special-tokens) builds it.

Usually only the reply is scored, through a [[loss mask|loss-mask]]. So a fault in the reply teaches, and a clumsy question does not. Questions full of typing errors are even useful, because customers write that way. Be strict with replies and generous with questions.

The end mark is scored too. A reply that stops after "so" is followed by the mark "the reply ends here". The row teaches the model to stop there.

So before each training run, print five finished examples exactly as they go in, with every mark visible. Then find the reply's first and last scored piece by eye.

### Write the findings down

The result of a reading session is one page that somebody else can act on. Ours would hold:

- **What was read:** 100 of 100 rows, or "5 from each source, seed 1".
- **The table** from Step 3.
- **Three rows for each tag**, in full, with ids.
- **One decision for each tag**, with a name behind it: fix the export, new rule, rewrite, drop, ask legal.
- **What was not checked.** Here: the seven replies that claim an action, and duplicates.

Keep the page beside the dataset, with the version it describes. When the model later says something strange, this is the first place to look.

### Who may read

Reading real rows means reading what real people wrote. Ask who may see them before you open the file. Do not paste rows into a chat tool or a slide. If you can, remove names first, and still tag the places where the removal failed. [Guardrails and personal data](#/l/12-production/guardrails-and-personal-data) covers the tools.

### Common mistakes, and how to notice them

| Sign | Usual cause | What to do |
|---|---|---|
| "I looked, it is fine", and the model is not | The top of a sorted file was read | Draw per source, with a seed. Write the ids down |
| All tags are about spelling and layout | The reader had no facts beside them | Put the facts, prices and policies next to the row |
| 60 tags for 100 rows | Every row got its own name | Merge tags that lead to the same repair |
| One large tag "bad quality" | The tag names a feeling | Ask what you would do about it. Split by the answer |
| A rule removed good rows | It was never measured against tags | Run Step 4. Read its false alarms, by source |
| The same fault returns next month | Rows were patched, the export was not | Fix the source, then export again |
| Two readers disagree on a third of the rows | The tags have no written meaning | Write one sentence and two examples for each tag. A [later lesson](#/l/5-training/data-sources-and-annotation) measures agreement |

### In production

- **Read again whenever a source is added or an export changes.** 20 rows of the new part are enough for a first look.
- **Keep the tagged rows.** They are the test set for every filter you write. The [next lesson](#/l/5-training/dedupe-clean-filter) uses them that way.
- **A model can draft tags for the other 99,900 rows.** Check it against your 100 first, as in Step 4. For how to test such a judge, see [Does the judge agree?](#/l/11-evals/does-the-judge-agree)
- **After a training run, sort the rows by loss** and read the top 50. The rows the model finds hardest to accept are often the broken ones, or the rare good ones. We did not do that here.

### Harder exercises

1. Write a rule for `leftovers` that catches all 5 and has no false alarm. Then write a new row that breaks it.
2. Write a rule for `old-price` from the facts, not from the wording. Would it have caught "30 minutes come to 5.50 euros" without the words "15 cents"?
3. Find rows where question and reply share no word of four letters or more. How many of the 3 `wrong-question` rows are among them, and how many good rows?
4. Go through your own tags from Play. Where do you disagree with us? For each case write the sentence that would have settled it.
5. Take the output of any script at work that will feed a model or a report. Read 30 rows. Write the page from "Write the findings down".

### Interview questions

**You get 50,000 support chats to fine-tune on. What do you do on the first day?**
No training. Find out the sources, measure the shape of each, draw some rows from every one, and read about 100 with the company's facts beside me. Tag, count by source, then decide for each tag: fix the export, write a rule, rewrite, or drop. A rule is tested against the tags before I use it.

**You read 100 random rows and found no personal data. Can you tell legal the set is clean?**
No. With a fault in 1% of the rows, 100 rows show none in 37% of cases. I can say it is probably below 3%. For this kind of fault I also search the whole file.

**5% of the rows are out of date. Is that acceptable?**
It depends on how many rows speak about the same fact. In our example 5 of 100 rows were 5 of the 9 that name the price, and a counting model preferred the wrong one.

**How is this different from error analysis on outputs?**
Same habit, other object. Outputs show symptoms of a model. Rows are targets, so a fault there becomes behaviour. And the repair must scale to all rows, so I group by source and by what a rule can see.

**A rule finds 5 of 6 bad rows. Ship it?**
First I read its false alarms. Ours had 8, all from one source where people write without full stops. Limited to the other source it had none. And I look at the miss, because it shows what the rule cannot see.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why is it not enough to read the first rows of a file, and what do you do instead?

<div slot="answer">

A file has an order, by source or date, so its top is a sample of one part. Here the first 20 rows had no fault while 37 of 100 did. Draw the same number at random from each source, with a fixed seed.

</div>
</recall-q>
<recall-q id="r2">

Five of 100 rows hold the old price. Why did the counting model prefer it?

<div slot="answer">

Only 9 rows name the price, and 5 of them say the old one: 56%. The share that matters is the one among rows about the same fact.

</div>
</recall-q>
<recall-q id="r3">

You tagged 100 rows by hand. Name two uses of the tags beyond knowing that something is wrong.

<div slot="answer">

Counted by source, they show where a fault comes from, so that you repair the export and not single rows. And they are the test for a rule: how many it catches, how many it misses, how many false alarms.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-training-recipe,kreutzer-quality-at-a-glance,dodge-documenting-c4,lima-paper,huyen-ai-engineering-toc"></res-list>
