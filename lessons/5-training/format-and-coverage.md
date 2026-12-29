---
id: 5-training/format-and-coverage
title: Dataset engineering 3: format and check coverage
build: A checker for the training file, a table of topics and lengths, the gaps against what users really ask, and a list of rows to write.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["training-vs-inference", "python-comprehensions"]
widget: format-and-coverage
sources:
  - Bai et al., LongWriter, Unleashing 10,000+ Word Generation from Long Context LLMs | https://arxiv.org/abs/2408.07055 | 2024-08-13
  - Zhou et al., LIMA, Less Is More for Alignment | https://arxiv.org/abs/2305.11206 | 2023
  - OpenAI, Fine-tuning best practices | https://developers.openai.com/api/docs/guides/fine-tuning-best-practices | opened 2026-12-26
  - Hugging Face TRL, Dataset formats and types | https://huggingface.co/docs/trl/dataset_formats | opened 2026-12-26
  - Chip Huyen, AI Engineering (O'Reilly, 2025), chapter summaries, chapter 8 | https://github.com/chiphuyen/aie-book/blob/main/chapter-summaries.md | 2025
---

You have [read the rows](#/l/5-training/look-at-the-data) and [removed copies and rubbish](#/l/5-training/dedupe-clean-filter). What is left is good. Is it enough? A test suite can be green because nobody wrote a test for the broken part. A training file has the same weakness: it cannot tell you what is not in it.

### What runs on this page

- **Everything about Loopwheel is made up**: the company, the 100 rows, the topics, two weeks of 50 questions each, and twelve spare rows. All were written for this course. No rider asked anything.
- **Two small models are really trained here**, by counting words. One guesses the topic of a question. The other writes replies. Neither is a neural network, so read their scores as a picture of the effect, not as a forecast for your model.
- **No language model is fine-tuned.** Results about real ones are quoted from papers.

## Predict

A small model learns the topic of a question from Loopwheel's 100 rows. It is then asked 50 new questions and gets 29 right. You may add six rows to the file.

<predict-q id="p-six" kind="choice">

You add six good rows about the price, a topic that has 15 rows already. What happens to the score?

- It rises by 3 or more, because more data helps
- <span data-correct>It stays at 29</span>
- It falls below 20

<div slot="reveal">

**It stays at 29.** One price question more is right, and one question about a ride is now wrong. Six rows on a topic the file did not have at all bring the score to 33. You will do both in the next part.

The number of rows is the easiest thing to count and says little. *Which* rows is the question.

</div>
</predict-q>

## Play

The table counts the rows for each topic and each length of the reply. *Asked* is how many of last week's 50 questions had this topic. *Right* is how the small model does on the 50 questions of the next week.

1. Find the row that is empty. How many people asked about it?
2. Add **six new rows about the price**, then **six about lost things**. Watch the total.
3. Set the rows to **only rows without a fault**. Which cells become empty now? Tap a cell to read its rows.

<coverage-table id="ct"></coverage-table>

The player takes the topic of the cell you tapped and works out how many rows to write. It stops once to ask you.

<flow-player flow="questions-against-rows" input-from="#ct" title="From questions to a list of rows"></flow-player>

## The idea

**Put every row in one checked format. Count good rows by topic and by length. Lay the counts next to what users ask. Write rows for the gaps, not for the total.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="A table with topics as lines and lengths as columns. The line lost is empty. Next to it stands: 7 people asked. A note says a file cannot show what is not in it.">
  <text x="66" y="32" font-size="16" class="soft">short</text><text x="116" y="32" font-size="16" class="soft">mid</text><text x="160" y="32" font-size="16" class="soft">long</text>
  <text x="14" y="66" font-size="19">bike</text><text x="78" y="66" font-size="19">3</text><text x="122" y="66" font-size="19">8</text><text x="170" y="66" font-size="19">2</text>
  <text x="14" y="100" font-size="19">price</text><text x="78" y="100" font-size="19">0</text><text x="122" y="100" font-size="19">6</text><text x="170" y="100" font-size="19">3</text>
  <text x="14" y="134" font-size="19">lost</text><text x="78" y="134" font-size="19">0</text><text x="122" y="134" font-size="19">0</text><text x="170" y="134" font-size="19">0</text>
  <path class="ink hl" d="M12 142 Q90 149 196 141"/>
  <text x="206" y="134" font-size="17">7 asked!</text>
  <text x="14" y="184" font-size="16" class="soft">the file alone never shows</text>
  <text x="14" y="206" font-size="16" class="soft">the line that is missing</text>
</svg>
</figure>

**Format.** A trainer reads one shape, line by line. The usual container is [[JSONL|jsonl]]: a text file with one complete JSON object on each line. For question and reply, a common shape is a list of messages, each with a role and a text. The last one is the reply the model should learn.

**Coverage.** The [[coverage of a dataset|data-coverage]] is how well its rows spread over the cases the model will meet. You need two things to see it. First, dimensions: here the topic and the length of the reply. Second, something to compare with. A table of the file alone shows full and empty cells, but an empty cell is only a problem if somebody asks for it.

<predict-q id="p-list" kind="choice">

You make the list of topics by reading the 100 rows. Which gap can your table never show?

- A topic with only long replies
- A topic where all rows have a fault
- <span data-correct>A topic that no row is about</span>

<div slot="reveal">

**A topic that no row is about.** It is not on your list, so it has no line, so there is no zero to see. In our case that is lost things. The list of topics must come from the questions people ask, not from the file.

</div>
</predict-q>

**Count good rows only.** Loopwheel has 15 rows about the price, and 9 of them have no fault. The help line has 5 rows, and 2 are good. A cell full of wrong rows is worse than an empty one: it teaches the mistake.

**Length is a dimension too.** A reply that ends after ten words also teaches "stop after ten words". Nobody writes that lesson on purpose.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="More rows is crossed out. Next to it: which rows? Six on a full topic, plus 0. Six on the missing topic, plus 4.">
  <text x="12" y="34" font-size="20">more rows</text>
  <path class="ink no" d="M8 29 L104 24"/>
  <text x="128" y="34" font-size="20">which rows?</text>
  <path class="ink hl" d="M126 43 Q176 49 230 42"/>
  <text x="12" y="82" font-size="18">6 on a full topic: + 0 right answers</text>
  <text x="12" y="112" font-size="18">6 on the missing one: + 4</text>
</svg>
</figure>

Compare with test coverage, which counts lines of code that ran. A covered line may still be wrong, and a covered cell may hold bad rows. The comparison ends here: code has a known number of lines, while nobody can hand you the full list of things users will ask.

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `GOOD`, the 63 rows without a fault. Each has `ask`, `reply` and `topic`. `band(text)` gives `"short"` (up to 9 words), `"medium"` (10 to 19) or `"long"`.

### Step 1: one shape, and a checker

`to_line` writes a row as one line. `problems` reads a line as the trainer would, and says what is wrong. Half the trouble comes from lines that somebody edited by hand.

<py-cell id="s1-format" title="Step 1 · write and check the file" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="setup">
GOOD = [row for row in with_topics(ROWS) if not TAGS[row["id"]]]
EDITED = [
    '{"messages": [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello!"},]}',
    '{"messages": [{"role": "user", "content": "Is there a basket?"}]}',
    '{"messages": [{"role": "user", "content": "Any lights?"}, {"role": "assistant", "content": "  "}]}',
    '{"messages": [{"role": "user", "content": "Any gears?"}, {"role": "bot", "content": "Three."}, {"role": "assistant", "content": "Three."}]}',
    '{"prompt": "How old?", "completion": "16 or older."}',
]
</script>
<script type="text/x-python" data-part="starter">
def to_line(row):
    messages = [{"role": "user", "content": row["ask"]}, ____]
    return json.dumps({"messages": messages}, ensure_ascii=False)

def problems(line):
    try:
        row = json.loads(line)
    except json.JSONDecodeError:
        return ["not JSON"]
    messages = row.get("messages") if isinstance(row, dict) else None
    if not messages:
        return ["no messages"]
    out = []
    if any(m.get("role") not in ("system", "user", "assistant") for m in messages):
        out.append("unknown role")
    if any(____ for m in messages):                       # a text that is missing, or only spaces
        out.append("empty text")
    if ____:                                              # the last message must be the reply to learn
        out.append("no reply at the end")
    return out

lines = [to_line(row) for row in GOOD]
print(lines[0], "\n")
print("our lines with a problem:", sum(bool(problems(line)) for line in lines), "of", len(lines))
for line in EDITED:
    print(problems(line), line[:64])
</script>
<script type="text/x-python" data-part="solution">
def to_line(row):
    messages = [{"role": "user", "content": row["ask"]}, {"role": "assistant", "content": row["reply"]}]
    return json.dumps({"messages": messages}, ensure_ascii=False)

def problems(line):
    try:
        row = json.loads(line)
    except json.JSONDecodeError:
        return ["not JSON"]
    messages = row.get("messages") if isinstance(row, dict) else None
    if not messages:
        return ["no messages"]
    out = []
    if any(m.get("role") not in ("system", "user", "assistant") for m in messages):
        out.append("unknown role")
    if any(not (m.get("content") or "").strip() for m in messages):
        out.append("empty text")
    if messages[-1].get("role") != "assistant":
        out.append("no reply at the end")
    return out

lines = [to_line(row) for row in GOOD]
print(lines[0], "\n")
print("our lines with a problem:", sum(bool(problems(line)) for line in lines), "of", len(lines))
for line in EDITED:
    print(problems(line), line[:64])
</script>
<script type="text/x-python" data-part="check">
_l = to_line({"ask": "Two\nlines?", "reply": "Yes.\nBoth."})
assert "\n" not in _l, "A line break inside a text must stay inside the one line. json.dumps does that for you."
assert json.loads(_l)["messages"] == [{"role": "user", "content": "Two\nlines?"}, {"role": "assistant", "content": "Yes.\nBoth."}], f"The second message should have the role 'assistant' and the reply as its content. Yours: {_l}"
def _m(*pairs):
    return json.dumps({"messages": [{"role": r, "content": c} for r, c in pairs]})
assert problems(_m(("user", "Hi"), ("assistant", "Hello!"))) == [], f"A correct line has no problems. Yours: {problems(_m(('user', 'Hi'), ('assistant', 'Hello!')))}."
assert problems(_m(("user", "Hi"), ("assistant", "   "))) == ["empty text"], "A reply of three spaces is empty. Use .strip() before you test it."
assert problems(_m(("user", "Hi"), ("assistant", None))) == ["empty text"], "content can also be null, which is None in Python. (m.get('content') or '') turns it into an empty text."
assert problems(_m(("user", "Hi"), ("assistant", "Hello!"), ("user", "Thanks"))) == ["no reply at the end"], "Here the user speaks last. Look at messages[-1]."
</script>
<div data-hint>The reply is a message too: <code>{"role": "assistant", "content": row["reply"]}</code>.</div>
<div data-hint><code>not (m.get("content") or "").strip()</code> and <code>messages[-1].get("role") != "assistant"</code></div>
</py-cell>

All 63 lines are fine, and all five edited ones are caught. The last of the five is a correct row in *another* common shape. Mixed shapes in one file are normal when several people collect rows, and they are a problem: the trainer reads one shape, so convert those rows.

### Step 2: the table

A plain counter only knows cells that it has seen. A missing cell does not say "0", it says nothing. So begin with a zero in every cell.

<py-cell id="s2-table" title="Step 2 · count, and show the zeros" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="setup">
GOOD = [row for row in with_topics(ROWS) if not TAGS[row["id"]]]
</script>
<script type="text/x-python" data-part="starter">
def table(rows):
    counts = ____                                         # {(topic, length): 0} for all TOPICS and all BANDS
    for row in rows:
        cell = ____                                       # the topic, and the length of the REPLY
        if cell in counts:                                # rows about "other" have no line
            counts[cell] += 1
    return counts

have = table(GOOD)
print(f"{'':9}" + "".join(f"{b:>8}" for b in BANDS))
for topic in TOPICS:
    print(f"{topic:9}" + "".join(f"{have[topic, b]:8}" for b in BANDS))
print("\nempty cells:", sum(n == 0 for n in have.values()), "of", len(have))
</script>
<script type="text/x-python" data-part="solution">
def table(rows):
    counts = {(topic, b): 0 for topic in TOPICS for b in BANDS}
    for row in rows:
        cell = (row["topic"], band(row["reply"]))
        if cell in counts:                                # rows about "other" have no line
            counts[cell] += 1
    return counts

have = table(GOOD)
print(f"{'':9}" + "".join(f"{b:>8}" for b in BANDS))
for topic in TOPICS:
    print(f"{topic:9}" + "".join(f"{have[topic, b]:8}" for b in BANDS))
print("\nempty cells:", sum(n == 0 for n in have.values()), "of", len(have))
</script>
<script type="text/x-python" data-part="check">
_t = table([])
assert len(_t) == 27, f"9 topics times 3 lengths are 27 cells, also for an empty file. Yours has {len(_t)}."
_t = table([{"topic": "bike", "ask": "a very long question " * 6, "reply": "Yes."}])
assert _t["bike", "short"] == 1, "The question is long, the reply 'Yes.' is short. Measure row['reply']: that is what the model learns to write."
_t = table([{"topic": "other", "ask": "Hi", "reply": "Hello!"}])
assert sum(_t.values()) == 0, "A row about 'other' should not be counted, and should not cause an error."
assert table(GOOD)["bike", "medium"] == 8, f"There are 8 good rows about the bike with a medium reply. Yours: {table(GOOD)['bike', 'medium']}."
</script>
<div data-hint>A dictionary with two loops: <code>{(topic, b): 0 for topic in TOPICS for b in BANDS}</code></div>
<div data-hint><code>(row["topic"], band(row["reply"]))</code></div>
</py-cell>

12 of 27 cells are empty. Must you fill all twelve? Not yet. Nobody may need a long reply about the brakes.

### Step 3: what do they ask?

`WEEK_1` holds 50 questions. Each has a topic and a `band`: the length a good answer needs. (These labels are ours, written with the questions. In your project somebody has to set them.)

<py-cell id="s3-gaps" title="Step 3 · empty cells that somebody needs" uses="hundred_rows,coverage_desk" needs="s2-table">
<script type="text/x-python" data-part="starter">
def demand(questions):
    asked = {}
    for q in questions:
        cell = (q["topic"], q["band"])
        asked[cell] = asked.get(cell, 0) + 1
    return asked

def gaps(have, asked):
    """[(times asked, topic, length)], most asked first: asked for, but no row."""
    out = [(n, topic, b) for (topic, b), n in asked.items() if ____]
    return sorted(out, reverse=True)

holes = gaps(have, demand(WEEK_1))
for n, topic, b in holes:
    print(f"{n} questions need a {b} reply about {topic}: no row")
print("\nquestions that fall into a hole:", sum(n for n, _, _ in holes), "of", len(WEEK_1))
</script>
<script type="text/x-python" data-part="solution">
def demand(questions):
    asked = {}
    for q in questions:
        cell = (q["topic"], q["band"])
        asked[cell] = asked.get(cell, 0) + 1
    return asked

def gaps(have, asked):
    """[(times asked, topic, length)], most asked first: asked for, but no row."""
    out = [(n, topic, b) for (topic, b), n in asked.items() if have.get((topic, b)) == 0]
    return sorted(out, reverse=True)

holes = gaps(have, demand(WEEK_1))
for n, topic, b in holes:
    print(f"{n} questions need a {b} reply about {topic}: no row")
print("\nquestions that fall into a hole:", sum(n for n, _, _ in holes), "of", len(WEEK_1))
</script>
<script type="text/x-python" data-part="check">
_have = {("bike", "short"): 0, ("bike", "long"): 2, ("lost", "long"): 0, ("ride", "long"): 0}
_g = gaps(_have, {("bike", "short"): 1, ("bike", "long"): 5, ("lost", "long"): 3, ("other", "short"): 4})
assert _g == [(3, "lost", "long"), (1, "bike", "short")], f"Expected lost/long (3 times) and then bike/short (once). Yours: {_g}. bike/long has 2 rows, nobody asked ride/long, and 'other' is not in the table."
assert len(gaps(have, demand(WEEK_1))) == 7, f"7 cells are asked for and empty. Yours: {len(gaps(have, demand(WEEK_1)))}."
</script>
<div data-hint>The table <code>have</code> holds a 0 for every empty cell. Topics such as "other" are not in it, so use <code>.get</code>.</div>
<div data-hint><code>have.get((topic, b)) == 0</code></div>
</py-cell>

Seven cells matter, not twelve, and 18 of the 50 questions fall into them. Two kinds of hole are mixed here. *Lost* has no row of any length. *Price, short* has 9 good rows, but all are wordy: "price of the day pass?" wants four words and gets a paragraph.

### Step 4: the shopping list

How many rows for each topic? One simple rule: aim at 100 rows in the mix of the questions, and give even the rarest topic at least 5.

<py-cell id="s4-list" title="Step 4 · how many rows to write" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="setup">
GOOD = [row for row in with_topics(ROWS) if not TAGS[row["id"]]]
</script>
<script type="text/x-python" data-part="starter">
def to_write(good, asked, questions=50, goal=100, least=5):
    """good: rows we have for a topic. asked: how many of the questions had this topic."""
    want = ____                                           # its share of the goal, rounded, but not under `least`
    return ____                                           # never a negative number

total = 0
for topic in TOPICS:
    good = sum(row["topic"] == topic for row in GOOD)
    asked = sum(q["topic"] == topic for q in WEEK_1)
    n = to_write(good, asked)
    total += n
    print(f"{topic:9} asked {asked}   good rows {good:2}   write {n:2}")
print("together:", total)
</script>
<script type="text/x-python" data-part="solution">
def to_write(good, asked, questions=50, goal=100, least=5):
    """good: rows we have for a topic. asked: how many of the questions had this topic."""
    want = max(least, round(asked / questions * goal))
    return max(0, want - good)

total = 0
for topic in TOPICS:
    good = sum(row["topic"] == topic for row in GOOD)
    asked = sum(q["topic"] == topic for q in WEEK_1)
    n = to_write(good, asked)
    total += n
    print(f"{topic:9} asked {asked}   good rows {good:2}   write {n:2}")
print("together:", total)
</script>
<script type="text/x-python" data-part="check">
assert to_write(0, 7) == 14, f"7 of 50 questions is 14 of 100 rows, and there are none yet: 14. Yours: {to_write(0, 7)}."
assert to_write(2, 2) == 3, f"2 of 50 would be 4 rows, but the least is 5. With 2 there, 3 are missing. Yours: {to_write(2, 2)}."
assert to_write(13, 6) == 0, f"Wanted 12, there are 13: write 0, not -1. Yours: {to_write(13, 6)}."
assert to_write(0, 3, questions=30, goal=200) == 20, "3 of 30 questions is a tenth, so 20 of 200 rows. Use the arguments, not fixed numbers."
</script>
<div data-hint>The share is <code>asked / questions</code>. Times <code>goal</code>, rounded.</div>
<div data-hint><code>max(least, round(asked / questions * goal))</code>, then <code>max(0, want - good)</code></div>
</py-cell>

36 rows to write, 14 of them about lost things. For the ride and the bike: none. "We need more data" has become a list that one person can work through.

## Break it

<break-it id="b1">

**Experiment 1: a little coverage.** The six rows about lost things brought four of seven questions right. Rows cost work. So a colleague writes only three.

<predict-q id="b1-p" kind="number" answer="0" accept="0" tolerance="0">

How many of the seven questions about lost things does the model get right with three rows?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · none, three, six" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="starter">
rows = with_topics(ROWS)
price = [row for row in SPARE if row["topic"] == "price"]
lost = [row for row in SPARE if row["topic"] == "lost"]

def report(name, more):
    result = score_by_topic(train(rows + more), WEEK_2)
    print(f"{name:14} {sum(right for right, _ in result.values())} of 50, lost things {result['lost'][0]} of 7")

report("as it is", [])
report("6 x price", price)
report("3 x lost", lost[:3])
report("6 x lost", lost)

print("\nwithout a row about lost things, the model says:")
model = train(rows)
for q in WEEK_2:
    if q["topic"] == "lost":
        print(f"   {guess(model, q['ask']):8} {q['ask']}")
</script>
</py-cell>

<div slot="why">

**None.** The table now says 3 instead of 0, the hole looks closed, and nothing has changed for the riders. Three rows hold too few of the words people use, and the bike has 19 rows, some of which say "basket" too. The big neighbour wins.

So a number in a cell is not yet coverage. How many rows are enough depends on the model and on how different the questions are. Only a test on that cell can say it. That is why the score has to be split by topic: 29 of 50 hides 0 of 7.

Look at the last lines too. Without a row the model does not say "I do not know this". It gives each question to some other topic.

These are seven questions, and the rows and the questions were written for the same page. Take the direction, not the size.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: "keep the replies short".** Somebody drops every reply of 15 words or more, because short is friendlier. 24 of the 63 good rows are left. Then a second small model learns to write from them. It looks at its last two words and picks a next word it has seen there, until it picks "end".

<predict-q id="b2-p" kind="number" answer="0" accept="0" tolerance="0">

The model that learned from all 63 replies wrote 500 texts, and 118 of them had 20 words or more. How many of 500 will have that length after the change?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · it writes as long as it has read" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="starter">
GOOD = [row for row in with_topics(ROWS) if not TAGS[row["id"]]]
brief = [row for row in GOOD if size(row["reply"]) < 15]

for name, rows in (("all good rows", GOOD), ("under 15 words", brief)):
    n = lengths(learn_to_write([row["reply"] for row in rows]))
    print(f"{name}: {len(rows)} rows, {len({row['topic'] for row in rows if row['topic'] in TOPICS})} topics")
    print(f"   longest reply it has read {max(size(row['reply']) for row in rows)}, longest it wrote {n[-1]}")
    print(f"   middle length {n[250]}, texts with 20 words or more: {sum(x >= 20 for x in n)} of 500\n")

long_asked = [q["ask"] for q in WEEK_1 if q["band"] == "long"]
print(len(long_asked), "of 50 riders need a long answer, for example:", long_asked[0])
</script>
</py-cell>

<div slot="why">

**None of 500.** The longest reply it has read has 14 words, and the longest it wrote has 19. (It can join pieces of two replies, so it gets a little further than its data.) Meanwhile 10 of 50 riders need a long answer: "ride will not stop in the app, what do i do".

The topics are still there, all eight. A table of topics alone would show a smaller file and no new hole. The middle length hardly moved either, from 13 to 12 words. Only the column "long" went to zero.

Large models show the same effect. The next section has the measurement.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 126" role="img" aria-label="Longest reply read: 14 words. Longest reply written: 19 words. It writes about as long as it has read.">
  <text x="12" y="34" font-size="19">longest reply it read:   14 words</text>
  <text x="12" y="66" font-size="19">longest reply it wrote:  19 words</text>
  <text x="12" y="106" font-size="19">it writes as long as it has read</text>
  <path class="ink hl" d="M10 115 Q130 122 262 114"/>
</svg>
</figure>

## In real models

What we expect to last:

- **A fine-tuned model writes about as long as its rows.** The authors of LongWriter found that the models they tested stop near 2,000 words, whatever the user asks for. They trained one 9-billion-weight model on three versions of the same rows, with nothing longer than 500, 1,000 and 2,000 words. The models reached about 600, 900 and 1,800 words. Then they added 6,000 rows with long replies, and the limit moved past 10,000. Their sentence for it: "one can only speak as long as one has read". <claim-tag kind="documented"></claim-tag>
- **Good small sets are drawn by topic.** LIMA was fine-tuned on 1,000 rows. For the part from Stack Exchange the authors split the sites into two groups, technical and other, and drew 200 rows from each. For wikiHow they drew one of 19 categories first and then an article in it. In their tests, more varied questions and better replies helped, while "scaling up quantity alone might not". <claim-tag kind="documented"></claim-tag>
- **The mix is learned too.** OpenAI's guide gives the example: "If 60% of the assistant responses in the data says "I cannot answer this," but at inference time only 5% of responses should say that, you will likely get an overabundance of refusals." <claim-tag kind="documented"></claim-tag>
- **Quality, coverage, quantity.** Chip Huyen's *AI Engineering* names these three criteria for a dataset in every phase of training. The amount makes the headlines, but good rows "with sufficient coverage" are "just as important". <claim-tag kind="documented"></claim-tag>

<right-now checked="2026-12-26">

**Shapes a trainer accepts.** The documentation of TRL, a training library from Hugging Face, calls our shape "conversational" and shows it with a `messages` column. It also shows `prompt` and `completion` columns, as in our fifth edited line. OpenAI's guide asks for JSONL in the shape of its chat requests, with at least 10 lines. But its own pages say: "The self-serve fine-tuning API and dashboard shut down on December 15, 2026." The advice about data stays useful, the button is gone. Sources: [TRL](https://huggingface.co/docs/trl/dataset_formats), [OpenAI, file format](https://developers.openai.com/api/docs/guides/supervised-fine-tuning), [OpenAI, best practices](https://developers.openai.com/api/docs/guides/fine-tuning-best-practices)

</right-now>

## Go deeper

### How many rows does a cell need?

Three rows gave nothing, six gave four of seven. Was that bad luck with the three? Six rows can be cut to three in 20 ways. Try every choice of every size and take the average. Such a picture, score against number of rows, is a learning curve. Here it is drawn for one cell.

<py-cell id="d1-curve" title="Exercise · a learning curve for one topic" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="starter">
from itertools import combinations

rows = with_topics(ROWS)
lost = [row for row in SPARE if row["topic"] == "lost"]

def right_on_lost(more):
    return score_by_topic(train(rows + list(more)), WEEK_2)["lost"][0]

def curve(k):
    """All ways to choose k of the 6 rows: (average, worst, best) number of right answers."""
    results = [____ for some in ____]
    return sum(results) / len(results), min(results), max(results)

for k in range(7):
    mean, worst, best = curve(k)
    print(f"{k} rows: on average {mean:.2f} of 7   (from {worst} to {best})")
</script>
<script type="text/x-python" data-part="solution">
from itertools import combinations

rows = with_topics(ROWS)
lost = [row for row in SPARE if row["topic"] == "lost"]

def right_on_lost(more):
    return score_by_topic(train(rows + list(more)), WEEK_2)["lost"][0]

def curve(k):
    """All ways to choose k of the 6 rows: (average, worst, best) number of right answers."""
    results = [right_on_lost(some) for some in combinations(lost, k)]
    return sum(results) / len(results), min(results), max(results)

for k in range(7):
    mean, worst, best = curve(k)
    print(f"{k} rows: on average {mean:.2f} of 7   (from {worst} to {best})")
</script>
<script type="text/x-python" data-part="check">
assert curve(6) == (4.0, 4, 4), f"There is one way to choose all six, with 4 right. Yours: {curve(6)}."
assert curve(3) == (0.0, 0, 0), f"No choice of three rows gets a question right. Yours: {curve(3)}. Loop over combinations(lost, k)."
_c = curve(5)
assert abs(_c[0] - 14 / 6) < 1e-9, f"Over the six ways to leave one row out, the average is 2.33. Yours: {_c[0]:.2f}. Does each choice go through right_on_lost?"
</script>
<div data-hint><code>combinations(lost, k)</code> gives every choice of k rows.</div>
<div data-hint><code>[right_on_lost(some) for some in combinations(lost, k)]</code></div>
</py-cell>

0, 0, 0, 0, then 0.47, 2.33 and 4. For three rows nothing happens, whichever three you take. After that each row helps, and the curve is still rising at six. So the honest answer to "is six enough?" is: write more. A curve that has become flat, where many more rows hardly move the score, would say the opposite.

A large model that has read half the web needs fewer rows, since it knows what "umbrella" means. The method stays the same: hold back questions for the cell, train on more and more rows, and look for the place where it goes flat.

### The limit that empties a column

Trainers have a longest row they accept, and many cut off the rest. The reply stands at the end of the row. So the cut hits replies, and it hits the long ones. Real limits count [[tokens|token]]. We count words.

<py-cell id="d2-cut" title="Exercise · which rows lose their end?" uses="hundred_rows,coverage_desk">
<script type="text/x-python" data-part="setup">
GOOD = [row for row in with_topics(ROWS) if not TAGS[row["id"]]]
</script>
<script type="text/x-python" data-part="starter">
def after_cut(row, limit):
    """The words of the reply that survive when question + reply may have `limit` words."""
    room = ____                                           # what the question leaves
    return row["reply"].split()[:room]

def loses_end(row, limit):
    return ____

for limit in (35, 30, 25, 20):
    hit = [row for row in GOOD if loses_end(row, limit)]
    print(f"limit {limit}: {len(hit):2} of 63 rows cut   ", {b: sum(band(row['reply']) == b for row in hit) for b in BANDS})

row = GOOD[3]
print("\nwith limit 25, the model learns:", " ".join(after_cut(row, 25)))
</script>
<script type="text/x-python" data-part="solution">
def after_cut(row, limit):
    """The words of the reply that survive when question + reply may have `limit` words."""
    room = max(0, limit - len(row["ask"].split()))
    return row["reply"].split()[:room]

def loses_end(row, limit):
    return len(after_cut(row, limit)) < len(row["reply"].split())

for limit in (35, 30, 25, 20):
    hit = [row for row in GOOD if loses_end(row, limit)]
    print(f"limit {limit}: {len(hit):2} of 63 rows cut   ", {b: sum(band(row['reply']) == b for row in hit) for b in BANDS})

row = GOOD[3]
print("\nwith limit 25, the model learns:", " ".join(after_cut(row, 25)))
</script>
<script type="text/x-python" data-part="check">
_r = {"ask": "a b c", "reply": "1 2 3 4"}
assert after_cut(_r, 5) == ["1", "2"], f"The question takes 3 of 5 words, so 2 words of the reply stay. Yours: {after_cut(_r, 5)}."
assert after_cut(_r, 2) == [], f"The question alone is too long: nothing of the reply stays. Yours: {after_cut(_r, 2)}. A negative room would cut from the wrong end, so use max(0, ...)."
assert loses_end(_r, 7) is False and loses_end(_r, 6) is True, "3 + 4 words fit into 7 exactly, and not into 6."
</script>
<div data-hint><code>max(0, limit - len(row["ask"].split()))</code></div>
<div data-hint>Compare the number of words that stay with the number of words in the reply.</div>
</py-cell>

At 25 words, all 14 long replies lose their end, and 2 medium ones. The rows are still in the file, and the table from Step 2 still counts them. But what the model sees is a reply that stops in the middle. You filtered such rows out in the [last lesson](#/l/5-training/dedupe-clean-filter), and here the trainer makes new ones. So count what is cut, before you train. Then raise the limit, split the row, or drop it on purpose.

### Which dimensions?

Topic and length are a start. Others that often matter: the language, the kind of user, the length of the conversation, how the question is written (typed on a phone or in full sentences), and what the right reaction is: answer, ask back, or refuse.

Do not take them all. Nine topics, three lengths and four kinds of user are 108 cells, and 63 rows cannot fill 108 cells. Choose a dimension when the *right reply* changes with it. For three or more dimensions, count pairs instead of full cells: [Golden datasets](#/l/11-evals/golden-datasets) builds that.

And look at one dimension that is not about users: the **source**. If every row about refunds comes from the chat logs, the model learns the tone of the chat for refunds. Topic by source is one more small table.

### Coverage is not balance

Coverage asks whether a cell has enough rows. Balance asks what share each cell has. Our rule in Step 4 mixes the two: the share of the traffic, and a floor of 5.

The floor breaks the balance on purpose. The help line gets 5 rows in 100, although 2 of 50 questions would mean 4. Rare cases need more than their share, or the model hardly sees them. The price is a small shift: the model expects them a bit too often. For questions this is mild. For *reactions* it is not. If you collect many examples of refusing, because refusals are hard to get right, you teach refusing as a habit. For each refusal, add a similar question that should be answered.

You can also reach a balance by repeating rare rows. That raises their weight, and it adds no new wording. In Experiment 1 the model lacked words, not weight.

### Whose topics?

The topics are a decision. Three ways to get them:

1. **Read and name.** Take 100 questions from the traffic, write a short name on each, then merge names. This finds what you did not expect. [Error analysis](#/l/11-evals/error-analysis-name-and-count) uses the same method.
2. **Rules or a model that labels.** Needed once there are thousands. Check it against 50 to 100 labels set by a person, topic by topic.
3. **Group by similarity.** [Clustering](#/l/1-neural-networks/clustering) proposes groups, and a person names them.

Always keep the pile "other", and read it. When it grows, a topic is missing. In our file it holds 5 rows, mostly thanks and small talk.

### The traffic is not the truth either

Week 1 shows what people ask today, of today's assistant. People stop asking what never worked. A new product, a new season or a new price brings new questions. So add cases that you know will come, mark them as planned, and compare the table with fresh traffic every month.

And 50 questions are few. A topic with 2 of 50 may be 1% or 10% of the real traffic. Take several hundred before you argue about small shares. [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) shows how to compute the range.

### Common bugs, and how to find them

| Symptom | Usual cause | What to do |
|---|---|---|
| The trainer stops at line 4,812 | A line break inside a text that was written by hand, or a comma too many | Write lines with `json.dumps` only. Run the checker on every line first |
| Training runs, and nothing is learned | The reply sits under a key the trainer does not read | Print what the trainer sees for three rows, not your file |
| No empty cells in the table | The table was counted from the rows, so cells without rows are missing | Start with a zero in every cell |
| Good total score, angry users of one kind | The hole is hidden by the total | Score by cell |
| Replies became short after a clean-up | A filter emptied the long column | Print the table before and after every filter |
| Replies stop in the middle | The trainer's limit cut long rows | Count cut rows before training |
| The model refuses too much | Refusals are far more common in the file than in use | Count reactions as a dimension |

### In production

- **Put the checker in CI.** Every change to the data runs it, like a test. A bad line should fail in seconds, not after an hour on a rented GPU.
- **Store the table with the model.** When a user complains about lost things a year from now, you can look up how many rows the model had.
- **Write a gap's test first.** Collect ten real questions for the cell, keep them out of training, then write rows until the score there is good. The [next lesson](#/l/5-training/test-set-leakage) shows how such questions get into the training file by accident.
- **New rows go through the same steps as old ones**: read, check, remove copies. Rows made to order are often all alike.

### Harder exercises

1. Make the table for topic and `source`. Which topic depends most on one source?
2. Replace the three bands by the length each question *needs*: for each topic, compare the average `band` asked for with the average there is. Where is the file too wordy?
3. Label topics by rules (for example "refund", "invoice", "charged" → money) and compare with `TOPIC_OF`. Which topic do your rules get wrong most often?
4. Add the six lost rows to `GOOD` twice, so that they count double. How many of the seven questions are right now? Compare with six different rows.
5. Change `to_write` so that it plans topic *and* length. What is the smallest number of rows that leaves no hole from Step 3?

### Interview questions

**You have 5,000 rows for fine-tuning a support model. How do you know whether that is enough?**
I would not begin with the number. I take a few hundred real questions, name the topics, and make a table of topic by length for both the questions and the good rows. Empty cells with traffic come first. Then a learning curve for the cells that matter: if it is still rising, more rows help.

**Your table shows no empty cell. What can still be wrong?**
The topics may come from the file, so a missing topic has no line. The rows may have faults. Three rows in a cell can be as good as none. A dimension may be missing, and the trainer may cut the long rows.

**After fine-tuning, the model gives short replies to everything. Why?**
Probably the rows are short, or the limit cut them. I compare the lengths of the replies in the file, after the cut, with what users need. In LongWriter, models trained on replies of at most 500 words reached about 600.

**Should the training mix equal the traffic mix?**
As a start, yes, with a floor for rare cases that matter. Then I check for side effects: too many refusals in the file give too many in use.

**A teammate wants 1,000 more rows on the biggest topic, because they are cheap. Your answer?**
I ask for that topic's learning curve. If it is flat, those rows change little. In our small test six rows on a full topic changed nothing in total, and six on a missing topic brought four more right answers of 50.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why can a table made from the training file not show the worst gap?

<div slot="answer">

A topic that no row is about is not on the list, so it has no line and no zero. The list of topics must come from what users ask.

</div>
</recall-q>
<recall-q id="r2">

A cell went from 0 to 3 rows. Is it covered?

<div slot="answer">

Not known. In our test three rows gave 0 of 7 right and six gave 4 of 7. Hold back questions for that cell and measure. Also check that the rows are good.

</div>
</recall-q>
<recall-q id="r3">

What happened when every reply of 15 words or more was dropped, and what did LongWriter find?

<div slot="answer">

All eight topics stayed, but the small model wrote no text of 20 words or more. In LongWriter, a model trained on replies of at most 500, 1,000 and 2,000 words reached about 600, 900 and 1,800.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="longwriter-paper,lima-paper,openai-finetuning-best-practices,trl-dataset-formats,huyen-ai-engineering-summaries"></res-list>
