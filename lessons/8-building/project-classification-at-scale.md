---
id: 8-building/project-classification-at-scale
title: Project: classification at scale
build: A program that sorts 10,000 support messages into six queues, sends each different text once, shows where it goes wrong in a confusion matrix, and is compared with a small classifier you train in the page.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["eval-basics", "softmax", "numpy-matmul"]
widget: project-classification-at-scale
sources:
  - Anthropic, Batch processing | https://platform.claude.com/docs/en/build-with-claude/batch-processing | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - Zhao et al., Calibrate Before Use, Improving Few-Shot Performance of Language Models | https://arxiv.org/abs/2102.09690 | 2021-02-19
---

A bike rental company gets 10,000 support messages. Each must go to one of six queues: billing, delivery, repair, account, safety or other. The safety queue is small and it matters most, because someone may be hurt.

You build the sorter as a night job. Then you find out whether to trust it, which is the harder half. It joins [Structured output](#/l/8-building/structured-output), [Your first eval](#/l/8-building/first-eval) and [Batching](#/l/12-production/batching-for-cost).

### What runs on this page

- **270 messages of our own**, with our own labels. The company does not exist. 90 are for practice (DEV), 90 are held out (HELD) and 90 are extra examples for training. Each of the three sets holds 15 messages per category.
- **Recorded replies of a real model**: SmolLM2 with 1.7 billion parameters, run on a server on 26 December 2026. It is a small, old-style model that fits in a browser. Its numbers say nothing about a larger model. The method is the same for both.
- **No model read 10,000 messages.** The night job runs on 10,000 generated texts, with a pretend batch service and labels from keyword rules. So it tests your plumbing, and the 90 held-out messages test the quality.

## Predict

Of 1,000 messages, 10 are about safety. A sorter finds 9 of these 10. Of the other 990, it wrongly sends 5 in 100 to the safety queue as well.

<predict-q id="p-rare" kind="choice">

Someone opens the safety queue. About how many of its messages are really about safety?

- 9 out of 10
- About half
- <span data-correct>About 15 in 100</span>

<div slot="reveal">

**About 15 in 100.** The queue holds the 9 real ones and 5% of 990, which is about 50 false ones. 9 out of 59 is 15%.

"Finds 9 of 10" and "15 of 100 are real" describe the same sorter.

</div>
</predict-q>

## Play

Every sorter below had the same messages. Rows are the true category, columns are what the sorter said. The diagonal is right.

<ticket-board id="board"></ticket-board>

Three things to try:

1. Start with **Names only**, then **Guide**. The guide explains each category in a sentence. Look at the shape of the table, not at the total.
2. Choose **Guide, shifted**. It uses the same replies of the same model. Nothing was sent again.
3. Move the traffic slider down to 1%, and read the line about the safety queue.

Click a number to read the messages behind it. The player shows how the shift treats the message you chose.

<flow-player flow="one-word-habit" input-from="#board" title="One message, before and after the shift"></flow-player>

## The idea

A pass rate says how often a sorter is wrong. The [[confusion matrix|confusion-matrix]] says how. It is a table with a row for each true category and a column for each answer. Two numbers are read from it:

- **[[Recall|recall-of-a-category]]** goes along a row. Of all safety messages, which share did you find?
- **[[Precision|precision-of-an-alarm]]** goes down a column. Of all messages in the safety queue, which share belongs there?

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="A confusion matrix. Along a row is recall: what did we miss. Down a column is precision: what is in the queue that should not be. One full column means the sorter has a favourite word.">
  <text x="12" y="30" font-size="20">read it two ways</text>
  <path class="ink" d="M40 50 L40 150 L140 150 L140 50 Z M73 50 L73 150 M107 50 L107 150 M40 83 L140 83 M40 117 L140 117"/>
  <path class="ink hl" d="M34 100 L150 100 M142 93 L152 100 L142 107"/>
  <text x="160" y="106" font-size="17">row: recall</text>
  <path class="ink hl" d="M90 44 L90 160 M83 152 L90 162 L97 152"/>
  <text x="50" y="182" font-size="17">column: precision</text>
  <text x="12" y="216" font-size="16" class="soft">one full column = a favourite word</text>
</svg>
</figure>

The guide gave this on DEV: 17 of 90 right. That number alone says "bad model" or "bad prompt". The table says more. Almost the whole safety column is full: the model answers `safety` to nearly everything, even to "Love the bike!".

<predict-q id="p-habit" kind="choice">

A sorter says `safety` to 85 of 90 messages. What is its recall for safety?

- About 17%
- About 50%
- <span data-correct>Close to 100%</span>

<div slot="reveal">

**Close to 100%**, here 15 of 15. If you always shout, you never miss. Its precision is 15 of 85, about 18%. So never accept one of the two numbers without the other.

</div>
</predict-q>

A fault with a pattern can often be repaired. Before a model writes a word, it has a score for every possible next [[token]]: the [[logits]]. For "Love the bike!" the word `safety` scores high. It scores high for every message. So ask another question: for which category is this score high **compared with its usual value**? That is one subtraction per category, and it needs no labels.

The other candidate is not a language model at all. **[[Logistic regression|logistic-regression]]** gives every word one weight per category: "refund" pulls towards billing. It adds up the weights of the words in a message, and softmax turns the six sums into shares. The weights are learned from labelled examples. It is the [[baseline]]: cheap, fast and a fair thing to beat.

<catch-up id="softmax">

In this project: six sums, one per category, become six shares that add up to 1. The largest share is the answer.

</catch-up>

## Code along

Four steps. Fill each gap marked `____` and press **Run**.

### Step 1: 10,000 messages, half the requests

Many messages are the same text in other clothes: "Where is my bike?", "WHERE IS MY BIKE?". The answer is the same, so ask once and keep it. This is a cache of finished answers, not the vendor's prompt cache, which [Prompt and semantic caching](#/l/12-production/prompt-and-semantic-caching) explains.

A batch returns its results in any order, and some fail. So each request carries a `custom_id`. Here the cache key is the id.

<py-cell id="s1-night" title="Step 1 · the night job" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="starter">
import hashlib

def cache_key(text, version):
    plain = ____                                         # lower case, and every run of spaces is one space
    return hashlib.sha256(f"{version}\n{plain}".encode()).hexdigest()[:32]

def sort_night(tickets, version, cache, batch=fake_batch):
    sent = 0
    for round_no in range(1, 5):                         # what failed is still missing, so it goes again
        todo = {}
        for text in tickets:
            key = cache_key(text, version)
            if ____:                                     # we have no answer for this text yet
                todo[key] = text
        if not todo:
            break
        sent += len(todo)
        for result in batch([{"custom_id": key, "text": text} for key, text in todo.items()], round_no):
            if ____:                                     # keep it only if it succeeded
                cache[result["custom_id"]] = result["label"]
    return [cache.get(cache_key(text, version)) for text in tickets], sent

night, cache = night_tickets(10_000), {}
labels, sent = sort_night(night, "guide-1", cache)
print(len(labels), "messages,", len(cache), "different texts,", sent, "requests")
print("the same night again:", sort_night(night, "guide-1", cache)[1], "requests")
</script>
<script type="text/x-python" data-part="solution">
import hashlib

def cache_key(text, version):
    plain = " ".join(text.lower().split())
    return hashlib.sha256(f"{version}\n{plain}".encode()).hexdigest()[:32]

def sort_night(tickets, version, cache, batch=fake_batch):
    sent = 0
    for round_no in range(1, 5):
        todo = {}
        for text in tickets:
            key = cache_key(text, version)
            if key not in cache:
                todo[key] = text
        if not todo:
            break
        sent += len(todo)
        for result in batch([{"custom_id": key, "text": text} for key, text in todo.items()], round_no):
            if result["type"] == "succeeded":
                cache[result["custom_id"]] = result["label"]
    return [cache.get(cache_key(text, version)) for text in tickets], sent

night, cache = night_tickets(10_000), {}
labels, sent = sort_night(night, "guide-1", cache)
print(len(labels), "messages,", len(cache), "different texts,", sent, "requests")
print("the same night again:", sort_night(night, "guide-1", cache)[1], "requests")
</script>
<script type="text/x-python" data-part="check">
assert cache_key("  Where is\n my  BIKE?", "a") == cache_key("where is my bike?", "a"), "'  Where is my  BIKE?' and 'where is my bike?' should give one key. Lower the text, split it at white space and join it with single spaces: \" \".join(text.lower().split())."
assert cache_key("Invoice 1001 is wrong", "a") != cache_key("Invoice 1002 is wrong", "a"), "Two different texts got one key. Change only capitals and spaces, and keep the words and numbers."
assert cache_key("how do i cancel?", "a") == __import__("hashlib").sha256(b"a\nhow do i cancel?").hexdigest()[:32], "The plain text of 'how do i cancel?' should be exactly that. Is something removed besides capitals and extra spaces?"
_log = []
def _spy(requests, round_no):
    _log.append(len(requests))
    return [{"custom_id": r["custom_id"], "type": "errored" if round_no == 1 and i == 0 else "succeeded", "label": r["text"].strip().lower()} for i, r in enumerate(requests)][::-1]
try:
    _out, _sent = sort_night(["A b", "c", "a  B", "d"], "v", {}, _spy)
except KeyError:
    raise AssertionError("A failed result has no label, and your code read one. Keep a result only when result[\"type\"] == \"succeeded\".") from None
assert _log[:1] == [3], f"Four messages with three different texts should be three requests in round 1. Yours sent {_log[:1]}. A text goes into todo when its key is not in the cache."
assert _log == [3, 1], f"In this test one of three requests fails. Round 2 should send only that one, so the rounds are [3, 1]. Yours were {_log}."
assert _out[1:2] == ["c"] and _out[3] == "d" and None not in _out, f"Each message should get the label of its own text. Yours: {_out}. The results come in another order, so use result['custom_id'] as the key."
assert (len(cache), sent) == (5047, 5100), f"On the 10,000 messages expect 5047 different texts and 5100 requests. Yours: {len(cache)} and {sent}."
</script>
<div data-hint><code>"a  b".split()</code> gives <code>["a", "b"]</code>, whatever the spaces. <code>" ".join(...)</code> puts one back.</div>
<div data-hint>The other gaps: <code>key not in cache</code>, and <code>result["type"] == "succeeded"</code>.</div>
</py-cell>

10,000 messages became 5,100 requests: 5,047 different texts, and 53 repeats of requests that failed. How much you save depends on your traffic. We invented this one, with four messages in ten from a few buttons.

### Step 2: the confusion matrix

<catch-up id="eval-basics">

In this project: 90 messages, each with the category a person chose. The check is equality. The new part is that you keep every wrong pair, not only the count.

</catch-up>

`judged("guide", DEV)` is given. It returns pairs of (true category, given category). The given one is `None` when the reply was no category.

<py-cell id="s2-matrix" title="Step 2 · count the pairs, read them two ways" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="starter">
def matrix(pairs):
    table = {truth: {said: 0 for said in (*LABELS, None)} for truth in LABELS}
    for truth, said in pairs:
        ____                                             # one more in this cell
    return table

def recall(table, label):
    """Of the messages that ARE this category, the share that was found."""
    return table[label][label] / ____

def precision(table, label):
    """Of the messages that were GIVEN this category, the share that is right."""
    given = ____                                         # the whole column
    return table[label][label] / given if given else None

for name in ("names", "guide"):
    table = matrix(judged(name, DEV))
    print(f"{name}: {right(table)} of 90 right. Safety: recall {recall(table, 'safety')}, precision {precision(table, 'safety')}")
    show(table)
    print()
</script>
<script type="text/x-python" data-part="solution">
def matrix(pairs):
    table = {truth: {said: 0 for said in (*LABELS, None)} for truth in LABELS}
    for truth, said in pairs:
        table[truth][said] += 1
    return table

def recall(table, label):
    return table[label][label] / sum(table[label].values())

def precision(table, label):
    given = sum(table[truth][label] for truth in LABELS)
    return table[label][label] / given if given else None

for name in ("names", "guide"):
    table = matrix(judged(name, DEV))
    print(f"{name}: {right(table)} of 90 right. Safety: recall {recall(table, 'safety')}, precision {precision(table, 'safety')}")
    show(table)
    print()
</script>
<script type="text/x-python" data-part="check">
_t = matrix([("billing", "account"), ("billing", "billing"), ("billing", None), ("account", "billing"), ("account", "billing"), ("safety", "safety")])
assert _t["billing"]["account"] == 1 and _t["account"]["billing"] == 2, f"One billing message was called account, and two account messages were called billing. Your table has {_t['billing']['account']} and {_t['account']['billing']}. The row is the truth: table[truth][said] += 1."
_r = recall(_t, "billing")
assert abs(_r - 1 / 3) < 1e-9, f"Three messages are billing and one was found, so recall is 1/3. Yours is {_r:.3f}. Divide by the whole ROW, with the unread reply: sum(table[label].values())."
_p = precision(_t, "billing")
assert _p is not None and abs(_p - 1 / 3) < 1e-9, f"Three messages were given 'billing' and one is right, so precision is 1/3. Yours is {_p}. Add up the COLUMN: sum(table[truth][label] for truth in LABELS)."
assert precision(_t, "repair") is None, "Nobody was given 'repair', so its precision does not exist and should be None."
_u = matrix([("safety", "safety"), ("safety", "repair"), ("other", "safety"), ("other", "safety"), ("repair", "safety")])
assert (recall(_u, "safety"), precision(_u, "safety")) == (0.5, 0.25), f"Here safety has recall 1/2 and precision 1/4. Yours: {recall(_u, 'safety')} and {precision(_u, 'safety')}. Did you exchange row and column?"
</script>
<div data-hint>The first index is the true category: <code>table[truth][said] += 1</code>.</div>
<div data-hint>A <code>ZeroDivisionError</code> in <code>recall</code> means that you divide by a column. The names prompt never says safety, so that column is empty. A row is one inner dictionary: <code>sum(table[label].values())</code>. A column takes the same key from every row: <code>sum(table[truth][label] for truth in LABELS)</code>.</div>
</py-cell>

Two prompts, two favourite words. With only the names, most answers are `delivery`, and not one safety message is found. With the guide, 85 of 90 are `safety`. The longer, clearer prompt scored lower: 17 against 29. We expected the opposite.

### Step 3: take the habit away

`SCORES[id]` holds six numbers for the guide prompt: the score of each category's first token, in the order of `LABELS`.

<py-cell id="s3-shift" title="Step 3 · above its own average" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="starter">
def averages(rows):
    """The average score of each category over many messages. No label is used."""
    return [____ for i in range(len(LABELS))]

def shifted(scores, average):
    above = ____                                         # each score minus the average of its category
    return LABELS[above.index(max(above))]

usual = averages([SCORES[r["id"]] for r in DEV])
print("usual score:", {label: round(u, 1) for label, u in zip(LABELS, usual)})
for rows, name in ((DEV, "DEV"), (HELD, "HELD")):
    table = matrix((r["label"], shifted(SCORES[r["id"]], usual)) for r in rows)
    print(f"\n{name}: {right(table)} of 90 right")
    show(table)
</script>
<script type="text/x-python" data-part="solution">
def averages(rows):
    return [sum(row[i] for row in rows) / len(rows) for i in range(len(LABELS))]

def shifted(scores, average):
    above = [score - usual for score, usual in zip(scores, average)]
    return LABELS[above.index(max(above))]

usual = averages([SCORES[r["id"]] for r in DEV])
print("usual score:", {label: round(u, 1) for label, u in zip(LABELS, usual)})
for rows, name in ((DEV, "DEV"), (HELD, "HELD")):
    table = matrix((r["label"], shifted(SCORES[r["id"]], usual)) for r in rows)
    print(f"\n{name}: {right(table)} of 90 right")
    show(table)
</script>
<script type="text/x-python" data-part="check">
_a = averages([[1, 2, 3, 4, 5, 6], [3, 2, 1, 0, 5, 10]])
assert [round(v, 9) for v in _a] == [2, 2, 2, 2, 5, 8], f"For two messages the averages should be [2, 2, 2, 2, 5, 8]. Yours: {_a}. For category i, add row[i] over all rows and divide by the number of rows."
_s = shifted([16, 10, 13, 11, 18, 12], [16, 7, 13, 11, 18, 12])
assert _s == "delivery", f"Safety has the highest score, 18, but 18 is usual for it. Delivery is 3 above its usual 7, so the answer is delivery. Yours: {_s!r}. Take score minus average, not the other way round."
assert shifted([5, 5, 5, 5, 5, 9], [6, 6, 6, 6, 6, 6]) == "other", "When all averages are equal, the shift changes nothing: the highest score wins."
</script>
<div data-hint>For one category: <code>sum(row[i] for row in rows) / len(rows)</code>.</div>
<div data-hint>Walk over both lists together: <code>[score - usual for score, usual in zip(scores, average)]</code>.</div>
</py-cell>

17 became 50 on the practice messages, and 43 on the held-out ones. The averages come from DEV, so 43 is the number to believe. The model knew more than it said.

The idea has a name in research: Zhao and others called theirs contextual calibration in 2021. They measured the habit with an input without content, "N/A". We used the average over real messages.

### Step 4: the baseline, in NumPy

<catch-up id="numpy-matmul">

In this project: `X` has one row per message and one column per word, and `W` has one row per word and one column per category. `X @ W` is one row of six sums per message.

</catch-up>

Each training message is a row of 0s and 1s: does it hold this word, or this pair of words? Training starts with all weights at 0 and repeats two lines. Compute the shares `P`. Then move every weight a little, against its error.

The error of one share is `P - Y`: the share the model gave, minus 1 for the right category and 0 for the others.

<py-cell id="s4-small" title="Step 4 · logistic regression" uses="tickets,ticket_runs" packages="numpy">
<script type="text/x-python" data-part="setup">
import numpy as np
def examples(rows, vocab):
    return to_rows([r["text"] for r in rows], vocab), np.eye(len(LABELS))[[LABELS.index(r["label"]) for r in rows]]
def test_on_held(W, vocab):
    said = [LABELS[i] for i in (examples(HELD, vocab)[0] @ W).argmax(axis=1)]
    return matrix(zip([r["label"] for r in HELD], said))
</script>
<script type="text/x-python" data-part="starter">
def train(X, Y, steps=100, rate=1.0, penalty=0.03):
    W = np.zeros((X.shape[1], Y.shape[1]))               # one weight per word and category
    for _ in range(steps):
        P = ____                                         # the shares, with softmax_rows(...)
        gradient = X.T @ (____) / len(X)                 # the errors, sent back to the words that were there
        gradient[:-1] += penalty * W[:-1]                # keep the weights small, except the last row
        W = W + ____                                     # a step of size rate, AGAINST the gradient
    return W

rows = DEV + EXTRA                                       # 180 messages, with our labels
vocab = vocabulary([r["text"] for r in rows])
X, Y = examples(rows, vocab)
table = test_on_held(train(X, Y), vocab)
print(X.shape, "|", right(table), "of 90 right on HELD")
show(table)
</script>
<script type="text/x-python" data-part="solution">
def train(X, Y, steps=100, rate=1.0, penalty=0.03):
    W = np.zeros((X.shape[1], Y.shape[1]))
    for _ in range(steps):
        P = softmax_rows(X @ W)
        gradient = X.T @ (P - Y) / len(X)
        gradient[:-1] += penalty * W[:-1]
        W = W + -rate * gradient
    return W

rows = DEV + EXTRA
vocab = vocabulary([r["text"] for r in rows])
X, Y = examples(rows, vocab)
table = test_on_held(train(X, Y), vocab)
print(X.shape, "|", right(table), "of 90 right on HELD")
show(table)
</script>
<script type="text/x-python" data-part="check">
_X = np.array([[1.0, 0.0, 1.0], [0.0, 1.0, 1.0]])
_Y = np.array([[1.0, 0.0], [0.0, 1.0]])
_W = train(_X, _Y, steps=1, rate=1.0, penalty=0.0)
assert _W.shape == (3, 2), f"W should have a row per word and a column per category, (3, 2) here. Yours is {_W.shape}."
assert _W[0, 0] > 0, f"Word 0 is only in a message of category 0, so its weight for category 0 must go UP. Yours went to {_W[0, 0]:.2f}. Use P - Y for the error, and a step with a minus: -rate * gradient."
assert abs(_W[0, 0] - 0.25) < 1e-9, f"After one step the first weight should be 0.25: the share was 0.5, the target 1, and the mean is over 2 messages. Yours is {_W[0, 0]:.3f}. P is softmax_rows(X @ W), and the step is -rate * gradient."
assert right(table) == 42, f"On HELD expect 42 of 90 right. Yours: {right(table)}."
</script>
<div data-hint>The sums are <code>X @ W</code>, and <code>softmax_rows</code> makes shares of them.</div>
<div data-hint>The error is <code>P - Y</code>. The step is <code>-rate * gradient</code>.</div>
</py-cell>

42 of 90. The shifted model has 43. One message apart is a tie. The table is not the same, though: the small classifier finds 8 of the 15 safety messages, the shifted model 13.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Right answers on 90 held-out messages: guide 17, names 25, small classifier 42, guide shifted 43. Guessing at random gives about 15.">
  <text x="12" y="28" font-size="19">right, of 90 held-out messages</text>
  <text x="12" y="62" font-size="17">guide</text><path class="ink" d="M170 56 L222 56"/><text x="232" y="62" font-size="17">17</text>
  <text x="12" y="92" font-size="17">names only</text><path class="ink" d="M170 86 L246 86"/><text x="256" y="92" font-size="17">25</text>
  <text x="12" y="122" font-size="17">small classifier</text><path class="ink" d="M170 116 L298 116"/><text x="308" y="122" font-size="17">42</text>
  <text x="12" y="152" font-size="17">guide, shifted</text><path class="ink hl" d="M170 146 L301 146"/><text x="311" y="152" font-size="17">43</text>
  <text x="12" y="182" font-size="16" class="soft">guessing: about 15. nobody here may sort alone.</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: real traffic.** The 90 test messages hold 15 of each category. Real traffic does not. Say 1 message in 100 is about safety. The shifted model finds 87% of the safety messages, and of what it calls safety on HELD, 38% is right.

<predict-q id="b1-p" kind="choice">

With real traffic, of 100 messages in the safety queue, about how many are really about safety?

- 38, it is the same sorter
- 20
- <span data-correct>3</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 10,000 messages with your traffic" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="starter">
print("our invented traffic:", MIX)
for name in ("guide, shifted", "small"):
    test = matrix(judged(name, HELD))
    big = at_scale(test, MIX, 10_000)                    # every row keeps its shares, and gets the size of your traffic
    queue = sum(big[truth]["safety"] for truth in LABELS)
    print(f"\n{name}: the safety queue gets {queue:.0f} messages, {big['safety']['safety']:.0f} of them real.",
          f"Missed: {100 - big['safety']['safety']:.0f}. Precision {precision(big, 'safety'):.0%}")
    show(big)
</script>
</py-cell>

<div slot="why">

**About 3.** The queue gets 2,887 messages and 87 are real. Recall does not change with the traffic, because it looks inside one row. That holds while your messages of each category are like the test ones. Precision does, because the other rows grew: 11 of 15 repair messages were called safety, and there are now 2,000 repair messages.

So precision from a balanced test set is not a fact about your queue. Report recall per category, and compute precision with your own traffic. All of it rests on 15 messages per row: one message is worth almost 7 points.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the prompt changes, the cache does not.** You improve the prompt. A colleague's cache key holds only the text, not the version of the prompt.

<predict-q id="b2-p" kind="number" answer="0">

The same 10,000 messages are sorted again with the new prompt. How many requests go out?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a key without a version" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="starter">
with_version = cache_key

def cache_key(text, version):                            # the colleague's key: the version is ignored
    return with_version(text, "")

night, cache = night_tickets(10_000), {}
print("prompt 1:", sort_night(night, "guide-1", cache)[1], "requests")
print("prompt 2:", sort_night(night, "guide-2", cache)[1], "requests")
cache_key, cache = with_version, {}
print("\nwith the version in the key")
print("prompt 1:", sort_night(night, "guide-1", cache)[1], "requests")
print("prompt 2:", sort_night(night, "guide-2", cache)[1], "requests")
</script>
</py-cell>

<div slot="why">

**None.** Every text has an answer already, from the old prompt. The job is fast, free and green, and your improvement never ran. Whoever compares the two prompts finds no difference at all, which is the sign to look for.

Put everything that can change the answer into the key: the version of the prompt, the model, the list of categories. [Prompts are code](#/l/8-building/prompt-versioning) builds such a version from a hash.

</div>
</break-it>

## In real models

What we expect to last:

- **Read the table before you change the prompt.** One full column is a habit. Two categories that swap are a missing rule. Scattered mistakes are missing ability. Each needs another repair.
- **Recall belongs to the sorter. Precision belongs to the sorter and your traffic.**
- **A baseline first.** Here it tied with the language model, on 180 examples.
- **Cost is rarely the problem of a sorter.** The mistakes are.

<right-now checked="2026-12-26">

**What this night would cost.** The guide prompt was 238 tokens on average, and the answer 2, counted by SmolLM2's own tokenizer. Another model counts differently. Claude Haiku 5.5 is listed at $0.10 per million input tokens and $0.50 per million output tokens, and half of that in a batch.

| 10,000 messages | Requests | Cost, about |
|---|---|---|
| each one live | 10,000 | $0.25 |
| each one in a batch | 10,000 | $0.12 |
| different texts only, in a batch | 5,100 | $0.06 |

A model that thinks before it answers writes many more output tokens, so set its effort low and measure. A batch holds up to 100,000 requests or 256 MB, and a `custom_id` is 1 to 64 letters, digits, hyphens or underscores. <claim-tag kind="documented"></claim-tag>

Sources: [Anthropic: batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) · [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing)

</right-now>

So the whole night costs less than one minute of a person's work. If a larger model makes fewer mistakes, pay for it. [Cost per successful task](#/l/12-production/cost-per-successful-task) does that sum properly.

### A company that measured both

<wild-card id="thumbtack-embeddings-beat-prompting" ask></wild-card>

## Go deeper

### Why would a better prompt score lower?

We do not know. The scores show this much: with the guide, `safety` has the highest average, 17.9, and billing follows with 15.9. The others are at 13.5 or below. Both words also stand in the two closing rules of the prompt. The paper by Zhao and others found a bias towards answers near the end of a prompt, and the lesson on [examples](#/l/8-building/prompting-examples) measures it. For our case it is a guess. To test it, move the closing rules and run again.

A prompt that reads better to you is a hypothesis.

### What the shift assumes

Subtracting an average has a hidden claim inside: **over many messages, each category should win about equally often**. DEV has 15 of each, so the claim holds there.

Now take the averages from real traffic. With 30% delivery messages, the average for `delivery` holds many real ones. It is too high, and subtracting it takes away part of the signal. So the common categories lose and the rare ones win too often. Two repairs: take the averages over a [[stratified sample|stratified-sample]] with equal parts, or, like the paper, use an input without content.

You also need the scores, and not every API returns them. Without them, fight the habit in the prompt, or use a different model.

### Exercise: send the doubtful ones to a person

43 of 90 is not good enough to sort alone. Perhaps the sorter knows when it is unsure. Take the **gap**: how far is the best shifted score above the second best? Then choose a limit on DEV. Above it the sorter decides, below it a person does.

<py-cell id="d1-gap" title="Exercise · a limit for the gap" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="setup">
def scored(rows):
    """(gap, was the answer right?) for each message, with the shifted scores of the guide."""
    out = []
    for r in rows:
        above = [s - u for s, u in zip(SCORES[r["id"]], USUAL)]
        out.append((gap(above), shifted(SCORES[r["id"]], USUAL) == r["label"]))
    return out
</script>
<script type="text/x-python" data-part="starter">
def gap(above):
    """How far the highest number is above the second highest."""
    return ____

def choose_limit(pairs, want=0.80):
    """The lowest limit at which at least `want` of the kept answers are right."""
    best = None
    for limit in sorted({g for g, ok in pairs}, reverse=True):
        kept = ____                                      # right or wrong, for every message at or above the limit
        if sum(kept) / len(kept) >= want:
            best = limit
    return best

limit = choose_limit(scored(DEV))
for rows, name in ((DEV, "DEV"), (HELD, "HELD")):
    kept = [ok for g, ok in scored(rows) if g >= limit]
    print(f"{name}: limit {limit:.2f} keeps {len(kept)} of 90, and {sum(kept)} of them are right ({sum(kept) / len(kept):.0%})")
</script>
<script type="text/x-python" data-part="solution">
def gap(above):
    first, second = sorted(above, reverse=True)[:2]
    return first - second

def choose_limit(pairs, want=0.80):
    best = None
    for limit in sorted({g for g, ok in pairs}, reverse=True):
        kept = [ok for g, ok in pairs if g >= limit]
        if sum(kept) / len(kept) >= want:
            best = limit
    return best

limit = choose_limit(scored(DEV))
for rows, name in ((DEV, "DEV"), (HELD, "HELD")):
    kept = [ok for g, ok in scored(rows) if g >= limit]
    print(f"{name}: limit {limit:.2f} keeps {len(kept)} of 90, and {sum(kept)} of them are right ({sum(kept) / len(kept):.0%})")
</script>
<script type="text/x-python" data-part="check">
_g = gap([1.0, 4.0, -2.0, 3.5, 0.0, 0.0])
assert abs(_g - 0.5) < 1e-9, f"The highest is 4.0 and the second 3.5, so the gap is 0.5. Yours is {_g}. Sort from high to low and subtract the second from the first."
_l = choose_limit([(5, True), (4, True), (3, False), (2, True), (1, True), (0, False)], 0.8)
assert _l == 1, f"In this test the limit 1 keeps five answers and four are right, which is 80%. A lower limit is 4 of 6. Expect 1. Yours is {_l}. kept needs every pair with g >= limit, not only the equal ones."
assert (len([1 for g, ok in scored(DEV) if g >= limit]), sum(ok for g, ok in scored(DEV) if g >= limit)) == (27, 22), "On DEV the limit should keep 27 messages with 22 right."
</script>
<div data-hint><code>sorted(above, reverse=True)</code> puts the best two first.</div>
<div data-hint><code>kept = [ok for g, ok in pairs if g >= limit]</code>. <code>True</code> counts as 1 in <code>sum</code>.</div>
</py-cell>

On DEV the limit keeps 27 messages and 22 are right, 81%. On HELD it keeps 18, and 12 are right: 67%. We asked for 80 and got 67. A limit chosen as the best of many on 90 messages fits those 90. So the gap helps, 67% against 48% for all messages, and its limit needs more data.

### Exercise: two sorters that agree

There is another way to find sure answers, and it needs no limit. The language model and the small classifier make different mistakes. So let them vote: when both say the same, decide. When not, ask a person.

<py-cell id="d2-agree" title="Exercise · decide only when both agree" uses="tickets,ticket_runs">
<script type="text/x-python" data-part="starter">
def agree(rows, one, two):
    """Pairs (true, given) for the messages where both sorters say the same category."""
    return ____

pairs = agree(HELD, "guide, shifted", "small")
print(len(pairs), "of 90 decided,", sum(truth == said for truth, said in pairs), "right")
</script>
<script type="text/x-python" data-part="solution">
def agree(rows, one, two):
    return [(r["label"], REPLIES[one][r["id"]]) for r in rows
            if REPLIES[one][r["id"]] == REPLIES[two][r["id"]]]

pairs = agree(HELD, "guide, shifted", "small")
print(len(pairs), "of 90 decided,", sum(truth == said for truth, said in pairs), "right")
</script>
<script type="text/x-python" data-part="check">
assert len(pairs) == 31, f"The two sorters agree on 31 of the 90 messages. Yours kept {len(pairs)}. Compare the two sorters with each other, not with the label."
assert sum(t == s for t, s in pairs) == 23, f"Of the 31, 23 are right. Yours: {sum(t == s for t, s in pairs)}. The first item of each pair is r['label'], the second is what the sorters said."
</script>
<div data-hint>The condition compares the sorters: <code>REPLIES[one][r["id"]] == REPLIES[two][r["id"]]</code>.</div>
<div data-hint>Put the label first in the pair: <code>(r["label"], REPLIES[one][r["id"]])</code>.</div>
</py-cell>

They agree on 31 and 23 are right, 74%. That leaves 59 for a person. For safety, turn the rule round: a message goes to that queue when **either** sorter says so.

<figure class="hand-note">
<svg viewBox="0 0 440 100" role="img" aria-label="Both say so: fewer false alarms. Either says so: fewer missed.">
  <text x="12" y="34" font-size="19">both say so</text><path class="ink" d="M150 28 L190 28 M182 21 L192 28 L182 35"/><text x="204" y="34" font-size="18">fewer false alarms</text>
  <text x="12" y="76" font-size="19">either says so</text><path class="ink hl" d="M150 70 L190 70 M182 63 L192 70 L182 77"/><text x="204" y="76" font-size="18">fewer missed</text>
</svg>
</figure>

### Ten messages in one request

The guide is long and a message is short, so most tokens are spent on the guide, again and again. Why not send ten messages with one guide? On HELD a request with ten messages had 411 tokens on average, against 2,381 for ten single ones. That is 83% fewer input tokens.

All 180 packed answers could be read, and none was missing. But they were other answers: 71 of the 90 held-out labels changed. 22 were right instead of 17, and `billing` replaced `safety` as the favourite word. So packing is another prompt, and it needs its own test. It also mixes messages from strangers in one request, which [Prompt attacks](#/l/8-building/prompt-attacks) warns about. If the guide is long enough, the vendor's prompt cache saves on it without mixing messages.

### Let the model teach the small one

A tempting plan: labels are expensive, so let the language model label the training set, and train the small classifier on that. It is called [[distillation]]. With the same 180 messages:

| Labels for training from | Right on HELD |
|---|---|
| us | 42 of 90 |
| the guide, shifted | 24 of 90 |
| the guide, raw | 15 of 90 |

The raw teacher said safety to nearly everything, and so does its student: 15 is every safety message and nothing else. The shifted teacher was right on 96 of the 180. Its student is much worse than the teacher. A few random mistakes in labels average out. Mistakes with a pattern are learned. So read the teacher's confusion matrix first, and check the terms of the vendor before you train on its output.

### How many labels does the small one need?

With 30, 60, 120 and 180 training messages it had 28, 29, 35 and 42 of the 90 right. It was still rising, so more labels would probably help. The language model needed no labels to reach its number, but you need labels to know the number. So the first labels are for the test, whichever sorter you choose. [Golden datasets](#/l/11-evals/golden-datasets) is about collecting them, and [Synthetic eval data](#/l/11-evals/synthetic-eval-data) about what made-up messages like ours can and cannot show.

### Where the training step comes from

The model gives the right category the share $p_y$. We want it near 1, so the loss of one message is $-\log p_y$: 0 when the share is 1, large when it is near 0. The share comes from softmax over the sums $z_k$:

$$p_k = \frac{e^{z_k}}{\sum_j e^{z_j}}, \qquad -\log p_y = -z_y + \log \sum_j e^{z_j}$$

How does the loss change when $z_k$ grows a little? The second part gives $p_k$. The first gives $-1$ if $k$ is the right category, else 0. Together that is $p_k - y_k$, which is the `P - Y` in your code. `X.T @` then collects, for each word, the errors of the messages that hold it.

The penalty pulls each weight towards 0. With 2,084 words and pairs and only 180 messages, the classifier could learn every message by heart. We chose the penalty, the number of steps and "words and pairs" with [[cross-validation]]: split the 180 into five parts, train on four, score the fifth, and take turns. The best of 16 settings had 75 of 180 right, and the worst 65. Only then did we score it on HELD.

### The winner on DEV was not the winner on HELD

We also shifted the short prompt, the one with only the names:

| | DEV | HELD |
|---|---|---|
| guide, shifted | **50** | 43 |
| names, shifted | 42 | **51** |

On HELD, 17 messages were right only with the guide and 25 only with the names, which chance can easily do. So 90 messages cannot tell these two apart. Do not switch because HELD says so: then HELD becomes your practice set. Take more messages.

For your purpose they do differ. The shifted names found 5 of the 15 safety messages, the guide 13. When one category matters more, the total is the wrong number to choose by.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Prompt a model | no training data, a new category in a minute | a test set, a habit you must find |
| Train a small classifier | no bill per message, you own it | labels for every category, training again when things change |
| [Embeddings](#/l/0-start/embeddings-map) and a small classifier | meaning, not only words | one more model |

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| One category is much too popular | a habit of the model, or of the prompt | the column of the confusion matrix, then the average scores |
| Labels are shifted by one | results joined by position | join by `custom_id`, and test with a shuffled batch |
| A new prompt changes nothing | the cache key has no version | count the requests of the second run |
| Good in the test, bad in the queue | the test is balanced, the traffic is not | compute the table with your traffic |
| The small classifier is perfect | test messages are in the training set | look for the same text in both |

In production, also give a daily sample from each queue to a person, and watch the share of each queue. A sudden change means other traffic or another model.

### Harder exercises

1. Run the same 90 messages through a model you use at work, and read its table.
2. Use the either-rule for safety with the shifted guide and the small classifier. Compute recall on HELD and the size of the queue for 10,000 messages.

### Interview questions

**"Classify ten million tickets. Where do you start?"**
With a few hundred labelled ones. Try a baseline and a prompted model, and read both confusion matrices. Then plan the run: remove repeats, use a batch, join by id, retry failures, put the prompt version in the key. Unsure messages go to people.

**"Your classifier has 95% accuracy. Is that good?"**
It depends on the categories. If 95% of the traffic is one category, saying it always gives 95%. Ask for recall per category, precision with the real traffic, and what a mistake in each direction costs.

**"When would you choose logistic regression over an LLM?"**
When the categories are stable, there are many labels for each, and volume or latency is high. Also as the first number to beat.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What is the difference between recall and precision for one category, and which of the two changes when the traffic changes?

<div slot="answer">

Recall goes along the row: of the messages that are safety, the share that was found. Precision goes down the column: of the messages called safety, the share that is right. Precision changes with the traffic. When a category is rare, the false alarms from the big categories fill its queue.

</div>
</recall-q>
<recall-q id="r2">

A model gives one category to nearly every message. How did the shift repair that without labels, and what does it assume?

<div slot="answer">

It compares each category's score with the average of that score over many messages, and picks the one that is highest above its usual value. It assumes that in the messages behind the average, each category is about equally common.

</div>
</recall-q>
<recall-q id="r3">

You sort 10,000 messages in a batch and keep the answers in a cache. What must be in the key, and why is the key also a good `custom_id`?

<div slot="answer">

The plain text and everything that can change the answer: prompt version, model, categories. Results come back in any order and some fail, so each needs an id. With the key as the id, a result goes straight into the cache, repeats are sent once, and what is still missing is sent again.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-batch-processing,anthropic-pricing,zhao-calibrate-before-use,thumbtack-embeddings-vs-prompting-paper,grab-llm-classification-post"></res-list>
