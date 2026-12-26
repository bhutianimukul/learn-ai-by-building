---
id: 1-neural-networks/baseline-first
title: When a simple baseline beats a neural network or an LLM
build: Three tasks with three approaches each, from "always say the same" to a network or a language model, in one honest table. Then a monthly bill that decides which one to ship.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["python-comprehensions", "expected-value"]
widget: baseline-first
sources:
  - Grinsztajn, Oyallon and Varoquaux, Why do tree-based models still outperform deep learning on tabular data? | https://arxiv.org/abs/2207.08815 | 2022-07-18
  - Hegselmann et al., TabLLM: Few-shot Classification of Tabular Data with Large Language Models | https://arxiv.org/abs/2210.10723 | v2, 2023-03-17
  - Ferrari Dacrema, Cremonesi and Jannach, Are We Really Making Much Progress? | https://arxiv.org/abs/1907.06902 | v3, 2019-08-16
  - Language Models for Text Classification: Is In-Context Learning Enough? | https://arxiv.org/abs/2403.17661 | v2, 2024-04-14
  - Google, Rules of Machine Learning | https://developers.google.com/machine-learning/guides/rules-of-ml | opened 2026-12-26
---

Somebody shows you a neural network that is right 92% of the time. Is that good? You cannot know until you have seen what ten lines of code get on the same examples. That number is the [[baseline]]. In this lesson you build baselines for three tasks. One beats the network, one ties with a language model, and one loses. Then you turn the results into a bill.

### What runs on this page

- **Seconds of a call.** Made-up calls to a model, from the [boosting lesson](#/l/1-neural-networks/gradient-boosting): how long will each one take? A network is trained in your browser.
- **Support messages.** 270 messages we wrote for an invented bike rental company, in six categories. The language model's replies are a **recording** of SmolLM2-1.7B-Instruct, a small open model, from 26 December 2026. It is not Claude or GPT, and says nothing about them.
- **Digits.** Small pictures of 0 to 9, drawn by a program. No person wrote them.

## Predict

90 support messages must go into six categories. You counted words in 180 labelled messages and wrote a classifier of about ten lines. It gets **37 of 90** right. Now the language model, with 1.7 billion learned numbers, gets the same 90. Its prompt explains every category and says which wins when two fit.

<predict-q id="p-llm" kind="choice">

How many does the language model get right, with its replies taken as they are?

- About 75
- About 40
- <span data-correct>About 17</span>

<div slot="reveal">

**17 of 90.** Always giving the same answer gets 15. This small model called almost everything "safety". When its habit is measured and taken out, it gets 43. So the honest comparison is 37 against 43, and you will see how little that gap says. A larger model may do far better: measure it, against the same 37.

</div>
</predict-q>

## Play

The wrong shares below are measured on this page's three tasks. The money is yours to set: the starting values are invented. Try these:

1. On **messages**, find the number of requests from which the language model is the cheapest.
2. Set a mistake to $0.01. Which option wins now, and why is that not silly?
3. Switch to **seconds of a call**. Can you find any setting where the network wins?

<rung-bench id="rb"></rung-bench>

The player walks up from the cheapest option to the dearest, with your numbers. It stops once to ask you something.

<flow-player flow="three-rungs" input-from="#rb" title="Is the next step up worth it?"></flow-player>

## The idea

### Three numbers before any argument

A score alone means nothing. Put it between others:

1. **The floor.** Always say the most common answer, or the average. No learning at all.
2. **The simple one.** Counting, a line, one rule, the closest known example. An afternoon of work.
3. **The heavy one.** A network, or a language model.

The step from 1 to 2 shows that the inputs carry a signal. The step from 2 to 3 is what you pay for.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="Three steps: the floor, the simple one, the heavy one. The last step up is what you pay for.">
  <path class="ink" d="M16 164 L96 164 L96 104 L180 104 L180 78 L276 78"/>
  <path class="ink hl" d="M190 100 L190 82"/>
  <text x="18" y="186" font-size="17">floor</text>
  <text x="98" y="128" font-size="17">simple</text>
  <text x="184" y="66" font-size="17">heavy</text>
  <text x="112" y="30" font-size="16" class="soft">this step costs money</text>
  <path class="ink" d="M190 38 L190 70" stroke-dasharray="4 5"/>
</svg>
</figure>

It is a load test before you buy servers: first find out what the present machine does. The comparison stops here: a server that passes the test is fine, but a model that beats the baseline may still be too bad to use.

### Same exam, same effort

A comparison is fair when:

- all options answer the **same held-out examples**, which none was trained or tuned on ([splits](#/l/1-neural-networks/overfitting-and-splits));
- all get the **same effort**. Two weeks for the network and two minutes for the baseline measures the two weeks.

<predict-q id="i-fair" kind="choice">

Your network beats last year's rules, 81% to 74%. The network learned from this year's data. Nobody has touched the rules since. What do you know?

- That networks suit this task better
- <span data-correct>That this network beats rules nobody maintained</span>
- That the rules have a bug

<div slot="reveal">

Some of the 7 points may come from the fresh data and the fresh attention. Update the rules for a day, or train a simple model on the same data. Then compare again.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: the floor

The answer must come from the training labels. In production you do not know the labels of tomorrow. The mistake matters when the test set has another mix of labels than training: its own most common label then scores higher than the floor you could have had.

<py-cell id="s1-floor" title="Step 1 · always the same answer" uses="tickets">
<script type="text/x-python" data-part="starter">
from collections import Counter

def floor(train_labels, test_labels):
    """The most common training label, and the share of test labels it gets right."""
    answer = ____
    share = ____
    return answer, share

labels = lambda messages: [m["label"] for m in messages]
print("messages:", floor(labels(EXTRA + DEV), labels(HELD)))
print("digits:  ", floor(list(range(10)) * 60, list(range(10)) * 60))
print("logins:  ", floor(["fine"] * 970 + ["fraud"] * 30, ["fine"] * 97 + ["fraud"] * 3))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def floor(train_labels, test_labels):
    """The most common training label, and the share of test labels it gets right."""
    answer = Counter(train_labels).most_common(1)[0][0]
    share = sum(label == answer for label in test_labels) / len(test_labels)
    return answer, share

labels = lambda messages: [m["label"] for m in messages]
print("messages:", floor(labels(EXTRA + DEV), labels(HELD)))
print("digits:  ", floor(list(range(10)) * 60, list(range(10)) * 60))
print("logins:  ", floor(["fine"] * 970 + ["fraud"] * 30, ["fine"] * 97 + ["fraud"] * 3))
</script>
<script type="text/x-python" data-part="check">
_a, _s = floor(["a", "a", "b"], ["b", "b", "a", "b"])
assert _a != "b", "You took the most common label of the test set. Tomorrow's labels are not known: use train_labels."
assert _a == "a", f"The most common label of ['a', 'a', 'b'] is 'a'. Yours is {_a!r}. most_common(1) returns a list with one (label, count) pair."
assert _s != 1, "Return a share between 0 and 1, not a count: divide by the number of test labels."
assert abs(_s - 0.25) < 1e-9, f"'a' is right for 1 of the 4 test labels, so 0.25. Yours is {_s}."
</script>
<div data-hint><code>Counter(train_labels).most_common(1)[0][0]</code> is the most common label.</div>
<div data-hint><code>sum(label == answer for label in test_labels) / len(test_labels)</code></div>
</py-cell>

17% for messages, 10% for digits, and **97% for logins**, without finding a single fraud. A model that reports "96% right" there is worse than nothing. That is why such tasks need [precision and recall](#/l/1-neural-networks/metrics-precision-recall).

### Step 2: count words

[[Naive Bayes|naive-bayes]] counts, for each category, how many of its messages contain each word. A new message goes to the category in which its words are most usual. Each share is `(count + 1) / (messages + 2)`: the additions keep a word never seen from giving 0. The shares are multiplied, or, to avoid tiny numbers, their logarithms are added.

<py-cell id="s2-words" title="Step 2 · a classifier that counts" uses="tickets,baseline_lab">
<script type="text/x-python" data-part="starter">
import math
from collections import Counter

def count_words(messages):
    model, sizes = {label: Counter() for label in LABELS}, Counter()
    for m in messages:
        sizes[m["label"]] += 1
        ____                                                # words(text) gives the different words
    return model, sizes

def sort_message(model, sizes, text):
    def score(label):
        n = sizes[label]
        return math.log(n) + sum(____ for w in words(text))
    return max(LABELS, key=score)

model, sizes = count_words(EXTRA + DEV)
right = sum(sort_message(model, sizes, m["text"]) == m["label"] for m in HELD)
print("right:", right, "of", len(HELD))
print(sort_message(model, sizes, "I want my deposit back"))
</script>
<script type="text/x-python" data-part="solution">
import math
from collections import Counter

def count_words(messages):
    model, sizes = {label: Counter() for label in LABELS}, Counter()
    for m in messages:
        sizes[m["label"]] += 1
        model[m["label"]].update(words(m["text"]))          # words(text) gives the different words
    return model, sizes

def sort_message(model, sizes, text):
    def score(label):
        n = sizes[label]
        return math.log(n) + sum(math.log((model[label][w] + 1) / (n + 2)) for w in words(text))
    return max(LABELS, key=score)

model, sizes = count_words(EXTRA + DEV)
right = sum(sort_message(model, sizes, m["text"]) == m["label"] for m in HELD)
print("right:", right, "of", len(HELD))
print(sort_message(model, sizes, "I want my deposit back"))
</script>
<script type="text/x-python" data-part="check">
_m, _z = count_words([{"label": "billing", "text": "refund my refund"}, {"label": "billing", "text": "my invoice"}, {"label": "repair", "text": "flat tyre"}])
assert _m["billing"]["my"] == 2, f"'my' is in both billing messages, so its count is 2. Yours is {_m['billing']['my']}. Update the counter of the message's own label."
assert _m["billing"]["refund"] == 1, "Count messages, not mentions: 'refund' twice in one message counts once. words(text) returns a set."
_full = {label: Counter({"bike": 1}) for label in LABELS}
_full["safety"] = Counter({"bike": 9, "smoke": 1})
_n = Counter({label: 10 for label in LABELS})
assert sort_message(_full, _n, "smoke") == "safety", "Only safety messages had 'smoke', so it should win. Higher counts must give a higher score."
_n2 = Counter({label: 2 for label in LABELS}); _n2["other"] = 100
_c2 = {label: Counter() for label in LABELS}; _c2["repair"]["flat"] = 2; _c2["other"]["flat"] = 5
assert sort_message(_c2, _n2, "flat flat tyre") == "repair", "'flat' was in 2 of 2 repair messages and 5 of 100 others. Divide the count by the size of the category: (count + 1) / (n + 2)."
assert right == 37, f"This classifier gets 37 of 90. Yours gets {right}. Take math.log of (count + 1) / (n + 2) for every word."
</script>
<div data-hint>A <code>Counter</code> has <code>.update(some_set)</code>, which adds 1 for each item.</div>
<div data-hint><code>math.log((model[label][w] + 1) / (n + 2))</code></div>
</py-cell>

**37 of 90**, against a floor of 15. Now the recorded model, on the same 90 messages:

| Approach | Right of 90 | Safety messages found, of 15 |
|---|---|---|
| Always the same category | 15 | 0, unless it says "safety" |
| Counting words | 37 | 9 |
| Recorded model, reply as given | 17 | 15 |
| Recorded model, habit taken out | 43 | 13 |

"Habit taken out" means that each category's average score is subtracted, a step from the [ticket project](#/l/8-building/project-classification-at-scale). It was the best of four variants on 90 *practice* messages, so we take it. Another variant got 51 here, but we saw that only afterwards. Choosing it now would be choosing on the exam.

Is 43 better than 37? On 16 messages only the counting was right, on 22 only the model. Fair coins split 38 flips at least that unevenly **42% of the time**. So these 90 messages cannot tell the two apart ([more on this test](#/l/11-evals/comparing-two-versions)).

### Step 3: tell the line what you know

Now the seconds of a call. A row is `(output, attached, hour, cached)`: output in hundreds of tokens, attached text in thousands of tokens, the hour, and 1 if the attached text was cached. A line on these four columns misses by 2.23 seconds. But you know the system: *cached text costs no time*, and *between 14:00 and 18:00 every output token is slower*. A line cannot say "unless" or "between". So say it for the line, in columns.

<py-cell id="s3-columns" title="Step 3 · a line against a network" uses="stage_lab,baseline_lab">
<script type="text/x-python" data-part="starter">
def columns(row):
    output, attached, hour, cached = row
    return (output,
            ____,                                           # output, but only in the slow hours, else 0
            ____)                                           # attached, but only if not cached, else 0

def miss(guess):
    return round(typical_miss([guess(row) for row in NEW_ROWS], NEW_SECONDS), 2)

plain = fit_line(ROWS, SECONDS)[1]
weights, line = fit_line([columns(row) for row in ROWS], SECONDS)
network = fit_network(ROWS, SECONDS)                        # 16 hidden neurons, 60 rounds: a second or three
print("typical miss on 1,000 new calls, in seconds")
print("  always the average:    ", miss(lambda row: average(SECONDS)))
print("  line, the 4 columns:   ", miss(plain))
print("  line, your 3 columns:  ", miss(lambda row: line(columns(row))))
print("  network, the 4 columns:", miss(network))
print("your line:", [round(w, 2) for w in weights])
</script>
<script type="text/x-python" data-part="solution">
def columns(row):
    output, attached, hour, cached = row
    return (output,
            output if 14 <= hour < 18 else 0,               # output, but only in the slow hours, else 0
            0 if cached else attached)                      # attached, but only if not cached, else 0

def miss(guess):
    return round(typical_miss([guess(row) for row in NEW_ROWS], NEW_SECONDS), 2)

plain = fit_line(ROWS, SECONDS)[1]
weights, line = fit_line([columns(row) for row in ROWS], SECONDS)
network = fit_network(ROWS, SECONDS)                        # 16 hidden neurons, 60 rounds: a second or three
print("typical miss on 1,000 new calls, in seconds")
print("  always the average:    ", miss(lambda row: average(SECONDS)))
print("  line, the 4 columns:   ", miss(plain))
print("  line, your 3 columns:  ", miss(lambda row: line(columns(row))))
print("  network, the 4 columns:", miss(network))
print("your line:", [round(w, 2) for w in weights])
</script>
<script type="text/x-python" data-part="check">
assert columns((10, 4, 15, 1))[2] != 4, "The last column is turned round: cached text costs no time, so with cached = 1 it must be 0."
assert tuple(columns((10, 4, 15, 0))) == (10, 10, 4), f"At 15:00, not cached, 10 of output and 4 attached give (10, 10, 4). Yours gives {tuple(columns((10, 4, 15, 0)))}. The middle column holds the output again, not a 1."
assert tuple(columns((10, 4, 20, 1))) == (10, 0, 0), f"At 20:00 and cached both extra columns are 0. Yours gives {tuple(columns((10, 4, 20, 1)))}."
assert columns((10, 4, 18, 0))[1] == 0 and columns((10, 4, 14, 0))[1] == 10, "The slow hours start at 14:00 and end before 18:00."
</script>
<div data-hint><code>output if 14 &lt;= hour &lt; 18 else 0</code></div>
<div data-hint><code>0 if cached else attached</code></div>
</py-cell>

**1.00 for your line, 1.78 for the network.** The rule that made the data misses by 0.99, because the data contains luck, so your line has almost nothing left to gain. Its weights can be read too: 1.03 seconds per hundred tokens, 0.75 more in slow hours, 0.8 per thousand tokens attached.

Be fair, though. We planted this rule, so our knowledge was perfect. Without it, the network beats the plain line easily, 1.78 to 2.23.

### Step 4: the bill

A score does not decide. Money does: a fixed cost per month, a price per call, and what each mistake costs. That last part is an [[expected value|expected-value]].

<py-cell id="s4-bill" title="Step 4 · which one do you ship?">
<script type="text/x-python" data-part="starter">
OPTIONS = {                                                 # wrong: measured. The money: invented
    "one queue for all": {"wrong": 75 / 90, "per_call": 0,      "fixed": 0},
    "counting words":    {"wrong": 53 / 90, "per_call": 0,      "fixed": 200},
    "language model":    {"wrong": 47 / 90, "per_call": 0.0005, "fixed": 500},
}

def bill(option, requests, per_mistake):
    """Dollars per month."""
    return ____

def cheapest(options, requests, per_mistake):
    return ____                                             # the name

for requests in (1_000, 10_000, 100_000):
    row = {name: round(bill(o, requests, 0.10)) for name, o in OPTIONS.items()}
    print(f"{requests:>7} messages:", row, "->", cheapest(OPTIONS, requests, 0.10))
</script>
<script type="text/x-python" data-part="solution">
OPTIONS = {                                                 # wrong: measured. The money: invented
    "one queue for all": {"wrong": 75 / 90, "per_call": 0,      "fixed": 0},
    "counting words":    {"wrong": 53 / 90, "per_call": 0,      "fixed": 200},
    "language model":    {"wrong": 47 / 90, "per_call": 0.0005, "fixed": 500},
}

def bill(option, requests, per_mistake):
    """Dollars per month."""
    return option["fixed"] + requests * (option["per_call"] + option["wrong"] * per_mistake)

def cheapest(options, requests, per_mistake):
    return min(options, key=lambda name: bill(options[name], requests, per_mistake))    # the name

for requests in (1_000, 10_000, 100_000):
    row = {name: round(bill(o, requests, 0.10)) for name, o in OPTIONS.items()}
    print(f"{requests:>7} messages:", row, "->", cheapest(OPTIONS, requests, 0.10))
</script>
<script type="text/x-python" data-part="check">
_o = {"wrong": 0.2, "per_call": 0.01, "fixed": 50}
_b = bill(_o, 1000, 0.5)
assert abs(_b - 60) > 1e-9, "The mistakes are missing: requests * wrong * per_mistake."
assert abs(_b - 150) > 1e-9, "The price of the calls is missing: requests * per_call."
assert abs(_b - 160) < 1e-9, f"50 fixed + 1000 calls * 0.01 + 1000 * 0.2 mistakes * 0.5 = 160. Yours is {_b}. The fixed cost is paid once a month, not per request."
_c = cheapest({"a": _o, "b": {"wrong": 0.1, "per_call": 0.01, "fixed": 50}}, 1000, 0.5)
assert _c == "b", f"'b' makes half the mistakes for the same price, so the answer is its name, 'b'. Yours is {_c!r}."
</script>
<div data-hint>Fixed, plus requests times (price per call + wrong share × cost of a mistake).</div>
<div data-hint><code>min(options, key=lambda name: bill(options[name], requests, per_mistake))</code></div>
</py-cell>

Three volumes, three winners. At 1,000 messages a month even sorting is not worth its upkeep. At 10,000, counting wins with $789. At 100,000, the model wins with $5,772 against $6,089, *if* its lead of 6 messages in 90 is real. You just saw that it may not be.

<figure class="hand-note">
<svg viewBox="0 0 440 178" role="img" aria-label="Call time: the line with known columns wins. Messages: a tie. Digits: the network beats the average image, 92 to 85 percent.">
  <text x="14" y="30" font-size="18">call time</text><text x="150" y="30" font-size="18">line 1.00 s, network 1.78 s</text>
  <path class="ink hl" d="M150 38 C180 42 210 36 234 40"/>
  <text x="14" y="76" font-size="18">messages</text><text x="150" y="76" font-size="18">counting 37, model 43: a tie</text>
  <text x="14" y="122" font-size="18">digits</text><text x="150" y="122" font-size="18">average 85%, network 92%</text>
  <path class="ink hl" d="M250 130 C290 134 330 128 364 132"/>
  <text x="14" y="164" font-size="16" class="soft">no approach wins everywhere. so measure</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a baseline with no effort.** On the digits, the simple approach compares a picture with the *average* 0, the average 1 and so on, and takes the closest. On 600 test pictures it gets 85.2%, and a network with 16 hidden neurons gets 92.2%. A win for the network. Now give the baseline five more minutes: compare with every single training picture and copy the label of the closest one ([[nearest neighbour|nearest-neighbour]]). The cell below is quicker: it tests on only the first 200 of the 600.

<predict-q id="b1-p" kind="choice">

What happens to the network's win?

- It grows: single pictures are noisy
- It shrinks, but stays
- <span data-correct>It is gone. The better baseline is ahead</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one more baseline" uses="digit_lab">
<script type="text/x-python" data-part="starter">
import math

train_set = many(range(1, 31))                              # 600 pictures by 30 made-up writers
test_set = many(range(51, 61))                              # the first 200 of the 600 test pictures

averages = average_images(train_set)
net = train(new_net(16), train_set, 8)                      # 8 passes over the pictures

def nearest(image):
    return min(train_set, key=lambda e: math.dist(e[0], image))[1]    # distance over all 64 pixels

for name, answer in (("closest average", lambda x: closest(averages, x)), ("network", lambda x: guess(net, x)), ("nearest picture", nearest)):
    print(f"{name:<16}{sum(answer(image) == digit for image, digit, _ in test_set)} of 200")
</script>
</py-cell>

<div slot="why">

**160, 171 and 184 of 200.** On all 600 test pictures the script gets 85.2%, 92.2% and **96.3%**. The network had only beaten a weak baseline.

This happens in research too. In 2019 three researchers looked at 18 neural recommendation methods from leading conferences. They could reproduce 7 with reasonable effort, and 6 of those "can often be outperformed with comparably simple heuristic methods", such as nearest neighbours.

The nearest picture is not free: it carries all 600 pictures, 38,400 numbers, and reads them all for every answer. The network keeps 1,210. That can be a good reason to choose the network. "It is more accurate" was not. In the [next lesson](#/l/1-neural-networks/project-digit-classifier) you find out why the network lags behind.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: take the labels away.** Counting learned from 30 labelled messages per category. On the first day of a product you have two or five.

<predict-q id="b2-p" kind="choice">

With 5 labels per category, how many of 90 does counting get? (With 30 it got 37, and the floor is 15.)

- About 35
- <span data-correct>About 25</span>
- About 15

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · fewer labels" uses="tickets,baseline_lab" needs="s2-words">
<script type="text/x-python" data-part="starter">
for n in (1, 2, 5, 10, 15, 30):
    model, sizes = count_words(per_category(EXTRA + DEV, n))
    right = sum(sort_message(model, sizes, m["text"]) == m["label"] for m in HELD)
    print(f"{n:>3} labels per category: {right} of 90   ", "#" * right)
print("recorded model, habit taken out: 43 of 90")
</script>
</py-cell>

<div slot="why">

**25, 25, 25, 30, 33, 37.** The counting classifier knows only words it has seen, so it needs examples. The language model read a great deal of text before it met your messages. That is what it brings: a start without a labelled training set.

It did not start from nothing, though. Its habit was measured on 90 messages without labels, and the variant was chosen on 90 with labels.

So the usual order is: label some messages to test on, prompt a model on day one, collect labels while it runs, and at some hundreds of labels ask again whether something small does the job.

</div>
</break-it>

## In real models

- **Tables.** Grinsztajn and colleagues compared tree models and networks on 45 table datasets, with a large search for good settings on both sides. In 2022 trees "remain state-of-the-art on medium-sized data", about 10,000 rows.
- **A language model on tables.** The TabLLM paper turns each row into a sentence for a language model. One of its nine datasets predicts from census data whether somebody earns much. The measure is [[AUC|auc]], where 0.5 is a coin and 1 is perfect:

| Labelled rows | 0 | 4 | 16 | 64 | 256 | all |
|---|---|---|---|---|---|---|
| Language model (TabLLM) | 0.84 | 0.84 | 0.84 | 0.84 | 0.87 | 0.92 |
| Boosted trees (XGBoost) | – | 0.50 | 0.77 | 0.82 | 0.87 | 0.93 |

It is your second experiment again. The model knows about jobs and income before it sees a row. With 256 labels the trees have caught up. On most of the paper's other datasets they catch up earlier.

- **Text.** A study of 16 text datasets (2024) finds that "fine-tuning smaller and more efficient language models can still outperform few-shot approaches of larger language models". The large ones it tested are of the LLaMA 2 generation. Newer models need a new measurement.
- **Advice from practice.** Rule 1 of Google's Rules of Machine Learning is "Don't be afraid to launch a product without machine learning." Rule 4: "Keep the first model simple and get the infrastructure right."

**What to do with this as an engineer**

1. Ask every proposal for three numbers on the same examples: floor, simple, heavy.
2. Give the simple one a real day of work, and write down what was tried.
3. Decide with the bill, and check first that the gap is not luck.
4. Keep the baseline in your tests. It is also your fallback on the day the big model is down.

## Go deeper

### Was the network treated fairly?

You gave the line two facts. What did the network get? So far, one setting. The lesson's script tries ten: 8, 16 and 32 hidden neurons, 60 to 400 rounds, two random starts each. The winner is chosen on 300 calls kept aside: 32 neurons and 200 rounds. It misses by **1.59** on new calls. The best new-call score of any of the ten is 1.57.

| Model on the same 300 calls | Typical miss on 1,000 new ones |
|---|---|
| The average | 4.51 |
| A line, 4 columns | 2.23 |
| The network from step 3 | 1.78 |
| The best network of ten | 1.59 |
| Boosting, from the [boosting lesson](#/l/1-neural-networks/gradient-boosting) | 1.33 |
| A line, 3 hand-made columns | 1.00 |
| The planted rule itself | 0.99 |

So more effort helped the network, and did not change the order. With 30,000 calls instead of 300 the network might well find the rule. We did not test that.

Why does it have a hard time? The rule has sharp borders: at 13:59 a token costs one thing, at 14:00 another. A network of bent lines must build such a step from steep pieces, and has some 50 calls from the slow hours to learn it from. A tree makes a step with one question. You made it with one `if`.

The digits are the opposite case. A single pixel says nearly nothing. What counts is how pixels go together, and nobody can write that down as three columns. There, learned features win over the average picture.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Can you say the rule in a sentence? Then write it. Do you have hundreds of labels? Then a simple model. Neither? Then a language model.">
  <text x="14" y="30" font-size="17">can you say the rule?</text>
  <text x="40" y="54" font-size="17">→ write it down</text>
  <path class="ink hl" d="M58 60 C90 64 130 58 158 62"/>
  <text x="14" y="92" font-size="17">hundreds of labels?</text>
  <text x="40" y="116" font-size="17">→ a small model</text>
  <text x="14" y="154" font-size="17">neither?</text>
  <text x="40" y="178" font-size="17">→ ask a language model</text>
</svg>
</figure>

### Exercise: could the gap be luck?

Two options answered the same examples. The examples that both got right, or both wrong, say nothing about which is better. Look only at the others. If the two were equally good, each of them would be a fair coin flip. The [[sign test|sign-test]] asks how often fair coins would split at least this unevenly.

With `n` flips, exactly `i` heads happen in `math.comb(n, i)` of the `2 ** n` equally likely sequences. Add these up from 0 to the smaller count, and double, because the split could have gone the other way.

<py-cell id="d1-luck" title="Exercise · how often does luck do this?">
<script type="text/x-python" data-part="starter">
import math

def luck(a, b):
    """a, b: lists of True and False, one per example, in the same order."""
    a_only = ____
    b_only = sum(y and not x for x, y in zip(a, b))
    n, k = a_only + b_only, min(a_only, b_only)
    return a_only, b_only, ____

def pair(both, a_only, b_only, neither):
    a = [True] * both + [True] * a_only + [False] * b_only + [False] * neither
    b = [True] * both + [False] * a_only + [True] * b_only + [False] * neither
    return a, b

print("counting / model, 90 messages:  ", luck(*pair(21, 16, 22, 31)))
print("network / nearest, 600 pictures:", luck(*pair(540, 13, 38, 9)))
</script>
<script type="text/x-python" data-part="solution">
import math

def luck(a, b):
    """a, b: lists of True and False, one per example, in the same order."""
    a_only = sum(x and not y for x, y in zip(a, b))
    b_only = sum(y and not x for x, y in zip(a, b))
    n, k = a_only + b_only, min(a_only, b_only)
    return a_only, b_only, min(1.0, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n)

def pair(both, a_only, b_only, neither):
    a = [True] * both + [True] * a_only + [False] * b_only + [False] * neither
    b = [True] * both + [False] * a_only + [True] * b_only + [False] * neither
    return a, b

print("counting / model, 90 messages:  ", luck(*pair(21, 16, 22, 31)))
print("network / nearest, 600 pictures:", luck(*pair(540, 13, 38, 9)))
</script>
<script type="text/x-python" data-part="check">
_a, _b, _p = luck(*pair(5, 0, 5, 5))
assert (_a, _b) == (0, 5), f"Here A alone is right 0 times and B alone 5 times. Yours says {(_a, _b)}. Count the places where x is right and y is not."
assert abs(_p - 1 / 32) > 1e-9, "Double it: a split of 5 to 0 would have surprised you just as much."
assert abs(_p - 1 / 16) < 1e-9, f"Five flips, all on one side: 2 * 1 / 32 = 0.0625. Yours is {_p}. Sum comb(n, i) for i from 0 to k, k included."
assert luck(*pair(0, 3, 3, 0))[2] == 1.0, "For an even split the doubled sum passes 1. Cap it with min(1.0, ...)."
</script>
<div data-hint><code>sum(x and not y for x, y in zip(a, b))</code></div>
<div data-hint><code>min(1.0, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n)</code></div>
</py-cell>

0.42 for the messages: no evidence of a difference. 0.0006 for the network against the nearest picture: luck is a poor explanation. "No evidence" is not "equal". With 90 messages, a real difference of a few points stays invisible.

### Exercise: from which volume does the heavy one pay?

Two bills are two straight lines over the number of requests. The heavy one starts higher, because it costs more to look after. It can rise more slowly, because it makes fewer mistakes. Where they cross is the [[break-even point|break-even-point]].

<py-cell id="d2-even" title="Exercise · break-even">
<script type="text/x-python" data-part="starter">
def break_even(simple, heavy, per_mistake):
    """Requests per month from which `heavy` is cheaper. None if it never is. Heavy has the higher fixed cost."""
    saved = ____                                            # dollars saved by heavy, per request
    if ____:
        return None
    return (heavy["fixed"] - simple["fixed"]) / saved

counting = {"wrong": 53 / 90, "per_call": 0, "fixed": 200}
model = {"wrong": 47 / 90, "per_call": 0.0005, "fixed": 500}
for cost in (0.005, 0.01, 0.10, 1.00):
    n = break_even(counting, model, cost)
    print(f"a mistake costs ${cost:<6}", "never" if n is None else f"from {n:,.0f} messages a month")
</script>
<script type="text/x-python" data-part="solution">
def break_even(simple, heavy, per_mistake):
    """Requests per month from which `heavy` is cheaper. None if it never is. Heavy has the higher fixed cost."""
    saved = (simple["wrong"] - heavy["wrong"]) * per_mistake - (heavy["per_call"] - simple["per_call"])
    if saved <= 0:
        return None
    return (heavy["fixed"] - simple["fixed"]) / saved

counting = {"wrong": 53 / 90, "per_call": 0, "fixed": 200}
model = {"wrong": 47 / 90, "per_call": 0.0005, "fixed": 500}
for cost in (0.005, 0.01, 0.10, 1.00):
    n = break_even(counting, model, cost)
    print(f"a mistake costs ${cost:<6}", "never" if n is None else f"from {n:,.0f} messages a month")
</script>
<script type="text/x-python" data-part="check">
_s, _h = {"wrong": 0.3, "per_call": 0.0, "fixed": 100}, {"wrong": 0.1, "per_call": 0.05, "fixed": 400}
_n = break_even(_s, _h, 1.0)
assert _n is not None, "0.2 fewer mistakes at $1 each save $0.20 per request, and the call costs $0.05 more. So it does pay at some volume. Check the sign."
assert abs(_n - 1500) > 1e-6, "You left out the price of the calls: take the difference in per_call away from what is saved."
assert abs(_n - 2000) < 1e-6, f"It saves 0.20 - 0.05 = $0.15 per request, and 300 more fixed: 300 / 0.15 = 2,000. Yours is {_n}."
assert break_even(_s, _h, 0.1) is None, "At $0.10 per mistake it saves $0.02 and costs $0.05 more per call. No volume repairs that: return None."
</script>
<div data-hint>Fewer mistakes times their price, minus the extra price per call.</div>
<div data-hint>If nothing is saved per request, more requests only make it worse: <code>saved &lt;= 0</code>.</div>
</py-cell>

At $0.10 per mistake the lines cross at 48,649 messages a month. At $0.005 they never do: a call costs more than it saves. Notice what the formula depends on most: the gap of 6 in 90, which could be luck. If the true gap is 2 in 90, the break-even point at $0.10 is about 174,000. So get the gap right before you argue about the price of a token.

### What the bill leaves out

| | Counting or a line | Your own network | A language model behind an API |
|---|---|---|---|
| Data needed | labels, some hundreds | labels, often thousands | a prompt, and labels for the test |
| Time to answer | almost none | almost none for a small one | a network call, and the model's time |
| When it is wrong | you can read the weights or counts | hard to see | hard to see |
| When the world changes | train again in seconds | train again, check again | edit the prompt, test again |
| What can surprise you | new words, new ranges | the same, and training itself | prices, limits, a new model version |
| New category tomorrow | needs examples | needs examples | one more line in the prompt |

The last line is often the real reason for a language model. Not accuracy, but how fast you can change your mind.

### Use both

You need not choose one for everything. Three patterns that keep the baseline:

- **First the rule, then the model.** Whatever a sure rule decides never reaches the model. See [when not to use an LLM](#/l/8-building/when-not-to-use-an-llm).
- **Two votes.** Where the small and the large one agree, decide. Where not, ask a person. The [ticket project](#/l/8-building/project-classification-at-scale) measures this.
- **Fallback.** When the model times out, the baseline answers. You know exactly how much worse it is, because you measured it.

### Common bugs in a comparison

| Symptom | Usual cause | How to check |
|---|---|---|
| "96% right" impresses everybody | Nobody computed the floor | Share of the most common label |
| The new model wins by a lot | The old one was trained on less or older data | Train both on the same rows |
| The new model wins by a little | Luck | Count the examples where only one is right |
| The win is gone in production | The best of many tries was picked on the test set | One final run on examples nobody has used |
| The baseline is terrible | A bug in the baseline. Nobody looks for those | Give it the care you gave the model |
| Baseline and model are both near 100% | The label hides in the inputs, or test rows are in the training set | Drop columns one at a time, search for duplicates |

The fifth line matters most. A bad result of your own model makes you look for a bug. A bad result of the baseline makes you happy.

### Harder exercises

1. Add word pairs ("not working", "money back") to the counting classifier. Decide with `EXTRA` for training and `DEV` for testing whether they help, and only then look at `HELD`.
2. Write 20 keyword rules for the six categories, in 15 minutes, reading only `DEV`. How do they compare with 37 of 90? How much of the difference comes from knowing the domain?
3. In step 3, move the slow hours in `columns` to 13:00 to 17:00. A wrong belief costs how much? Is it still better than the network?

### Interview questions

**Your team wants an LLM to route support tickets. What do you ask first?**
What does the most common queue get, and what does a simple classifier on past tickets get, on the same held-out tickets? How many labelled tickets are there? What does a wrong route cost? Then the bill at our volume. If there are no labels, start with the model and collect them.

**A model has 94% accuracy. Good?**
It depends on the floor. If 95% of the cases have the same label, it is worse than a constant. Ask for the floor, for a simple baseline and for precision and recall on the rare class.

**When do you expect a neural network to beat a line or trees?**
When single inputs mean little and their arrangement counts (pixels, sound, text), and when there is much data. On tables with meaningful columns and some thousands of rows, trees or a line with good columns are hard to beat.

**The complex model is 1 point better. Ship it?**
First: is the point real? Count the examples where only one is right. Then: what is it worth at our volume, against the running cost, the slower answer and the work of looking after it? Often the baseline ships, and the complex model waits until the volume is there.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which three numbers do you want before you believe that a model is good?

<div slot="answer">

The floor (always the most common answer, or the average), a simple baseline that got real effort, and the model. All on the same held-out examples.

</div>
</recall-q>
<recall-q id="r2">

A line with three hand-made columns beat a network, 1.00 to 1.78 seconds. What did the columns bring, and when would that not work?

<div slot="answer">

Knowledge of the system: cached text costs no time, and some hours are slower. It does not work when nobody can say the rule, as with pixels, where single inputs mean almost nothing.

</div>
</recall-q>
<recall-q id="r3">

What does a language model bring to a sorting task that a small classifier cannot, and when does that advantage fade?

<div slot="answer">

It works without labelled training examples, and a new category is one more line in the prompt. The advantage fades as labels arrive: often after some hundreds, a small model catches up.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="grinsztajn-trees-tabular,tabllm-paper,dacrema-much-progress,google-rules-of-ml"></res-list>
