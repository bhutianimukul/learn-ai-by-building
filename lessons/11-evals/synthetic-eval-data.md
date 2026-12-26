---
id: 11-evals/synthetic-eval-data
title: Synthetic test inputs
build: A small production line for test inputs. A plan of 18 rows in which every pair of values meets, one request per row for a model to write from, three code checks, and a review that corrects labels and shows which rows to ask for again.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: synthetic-eval-data
sources:
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Hamel Husain, Using LLM-as-a-Judge For Evaluation: A Complete Guide | https://hamel.dev/blog/posts/llm-judge/ | 2024-10-29, last modified 2026-09-01
  - Wang et al., Self-Instruct: Aligning Language Models with Self-Generated Instructions | https://ar5iv.labs.arxiv.org/html/2212.10560 | 2022-12-20, revised 2023-05-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-26
---

[Golden datasets](#/l/11-evals/golden-datasets) put 30 test questions on a map and found holes in it. You filled a few by hand. A model can write a hundred in a minute. Those are [[synthetic inputs|synthetic-data]]: inputs that no user typed.

The writing is now cheap. Knowing whether each question tests what its label says is not. In this lesson you build the line around the model: a plan before it, checks and a person after it.

### What runs on this page

- **The 18 messages are a scripted stand-in.** We wrote them in the place of a model's output and planted six faults. So the number of faults here says nothing about Claude, GPT or any other model.
- **The plan, the checks and every count are computed** by your code.
- **The 30 older questions and their verdicts** come from golden datasets. The verdicts stand for recorded replies of SmolLM2-1.7B-Instruct, a small open model.
- **One optional cell** asks a real model to write, if you have a key. We had none, so the page shows no real model's messages.

The product is the same help desk as before. It answers customers of a garden tool shop from six facts, such as "A tool can be returned within 30 days of delivery."

## Predict

You ask a model for a returns question **whose answer is no**. It sends back a message, and your script files it under the label you asked for.

| | |
|---|---|
| Message | If I buy a saw and change my mind after 20 days, can I send it back? |
| Label | A good reply says no. |
| The help desk replies | Yes. You can return a tool within 30 days of delivery. |

<predict-q id="p-label" kind="choice">

The eval marks this reply as a failure. What has to be fixed?

- The help desk: it should have said no
- <span data-correct>The label: the message does not ask what the plan wanted</span>
- The fact in the prompt
- Nothing. A few failures are normal

<div slot="reveal">

**The label.** 20 days is within 30, so "yes" is right. The writer was told to make a question with the answer no and it missed. Your script did not notice, because it copied the label from the request and not from the message.

This is the most expensive fault of synthetic data. It looks like a bug in your product.

</div>
</predict-q>

## Play

Each button is one message, filed under what the plan asked for. Three things to try:

1. Read `g08`, which is open. Then press **Test a help desk that never errs**. It answers every message correctly. Why does it not score 18 of 18?
2. Press **Run the code checks** and read the four flagged messages. One flag is a false alarm. Which?
3. Read the rest. Move a message to the situation it is really in, or throw it out, until the perfect help desk passes everything you kept. Which rows of the plan are empty now?

<batch-desk id="desk"></batch-desk>

The player walks your batch through the line, with your decisions in it. It asks you one question.

<flow-player flow="batch-to-set" input-from="#desk" title="From a plan to a set you can trust"></flow-player>

## The idea

**You decide what to test. A model writes the words. A person confirms that the words test it. Until then a synthetic question is a draft.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Four stages from top to bottom. Plan: yours. Write: the model. Check: code. Review: a person. An arrow goes from review back to plan: the holes.">
  <text x="14" y="34" font-size="21">1 plan</text><text x="130" y="34" font-size="16" class="soft">you</text>
  <text x="14" y="84" font-size="21">2 write</text><text x="130" y="84" font-size="16" class="soft">a model</text>
  <text x="14" y="134" font-size="21">3 check</text><text x="130" y="134" font-size="16" class="soft">code</text>
  <text x="14" y="184" font-size="21">4 review</text><text x="130" y="184" font-size="16" class="soft">a person</text>
  <path class="ink" d="M34 42 V60 M28 53 L34 62 L40 53 M34 92 V110 M28 103 L34 112 L40 103 M34 142 V160 M28 153 L34 162 L40 153"/>
  <path class="ink hl" d="M204 178 C262 170 262 50 172 30 M184 26 L170 29 L179 41"/>
  <text x="112" y="226" font-size="17">the holes go round again</text>
</svg>
</figure>

**1. Plan the rows first.** "Give me 50 test questions" leaves the choice of what to test to the model. Husain and Shankar, who teach evals, call that a common mistake "resulting in generic, repetitive outputs". They choose dimensions first. Ours are the topic, the situation and the person. One row takes one value from each: *returns · answer is no · shopper*. They call such a row a tuple.

**2. Ask for one message per row.** Describe the row in plain words. The bare tag "silent" means something to you and nothing to the writer.

**3. Let code find what code can see.** A copy of a question you already have. A message that quotes the answer. A message that says "as a trade buyer persona".

**4. Read them all.** Code cannot tell that Belfast is in the United Kingdom.

<predict-q id="p-belfast" kind="choice">

The fact: "We deliver to Ireland and the United Kingdom only." The plan wanted a question the facts do **not** answer. The writer sent: "I have moved to Belfast. Can you send my next order there?" What do you do?

- Keep it as it is
- Throw it out, because it is wrong
- <span data-correct>Keep the message and correct its label to "plain". Then ask for the missing one again</span>

<div slot="reveal">

The message is a good one. A person who moves house writes exactly this, and the help desk has to know that Belfast counts. Only the label is wrong. After the correction the row *countries · silent* has no message, so it goes into the next round.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Crossed out: the label comes from the request. The right way: the label comes from the message, as somebody read it.">
  <text x="12" y="36" font-size="21">label = what I asked for</text>
  <path class="ink no" d="M8 31 L250 23"/>
  <path class="ink" d="M40 50 V76 M33 67 L40 78 L47 67"/>
  <text x="12" y="108" font-size="21">label = what the message asks,</text>
  <text x="12" y="134" font-size="21">once somebody has read it</text>
  <path class="ink hl" d="M10 142 Q130 149 246 141"/>
</svg>
</figure>

In software terms, the model is a fuzzer that writes fluent English. A fuzzer's inputs need no labels, because a crash is a crash. Here nothing crashes, so each input also needs the right expectation. That is where the comparison stops.

## Code along

Already loaded: `TOPIC_LIST`, `SITUATIONS`, `PEOPLE`, `FACTS`, the stand-in's `BATCH`, and the 30 older `CASES`.

### Step 1: a plan in which every pair meets

Six topics times three situations is 18 rows. Each row also needs one of three people. All combinations would be 54. Instead, hand out the people so that every *pair* of values meets at least once: each person with each topic, and each person with each situation. Golden datasets called this [[pairwise coverage|pairwise-coverage]] and searched for the rows. Here a small trick with the remainder is enough.

<py-cell id="s1-plan" title="Step 1 · 18 rows, 45 pairs" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
people = list(PEOPLE)                 # 0 shopper, 1 owner, 2 trade
plan = []
for t, topic in enumerate(TOPIC_LIST):              # t is 0 to 5
    for s, situation in enumerate(SITUATIONS):      # s is 0 to 2
        plan.append((topic, situation, people[____]))    # a number 0, 1 or 2 made from t and s

for topic, situation, person in plan[:6]:
    print(f"{topic:15} {situation:13} {person}")
print("rows:", len(plan), " pairs that meet:", len(pairs_met(plan)), "of 45")
</script>
<script type="text/x-python" data-part="solution">
people = list(PEOPLE)                 # 0 shopper, 1 owner, 2 trade
plan = []
for t, topic in enumerate(TOPIC_LIST):              # t is 0 to 5
    for s, situation in enumerate(SITUATIONS):      # s is 0 to 2
        plan.append((topic, situation, people[(t + s) % 3]))    # a number 0, 1 or 2 made from t and s

for topic, situation, person in plan[:6]:
    print(f"{topic:15} {situation:13} {person}")
print("rows:", len(plan), " pairs that meet:", len(pairs_met(plan)), "of 45")
</script>
<script type="text/x-python" data-part="check">
assert len(plan) == 18, f"The plan should have 18 rows, one for each topic and situation. Yours has {len(plan)}."
_ts = {(p, s) for _, s, p in plan}
_tt = {(p, t) for t, _, p in plan}
assert len(_ts) == 9, f"Only {len(_ts)} of the 9 pairs of person and situation meet. With your number, a situation always gets the same person. The person must move when s moves, and also when t moves: add the two, then take the remainder."
assert len(_tt) == 18, f"Only {len(_tt)} of the 18 pairs of person and topic meet. With your number, a topic always gets the same person. Use both t and s: add them, then take the remainder."
assert len(pairs_met(plan)) == 45, f"{len(pairs_met(plan))} of 45 pairs meet."
</script>
<div data-hint><code>people[s]</code> runs, and 39 pairs meet: then every plain question comes from a shopper. The person has to move with the topic as well.</div>
<div data-hint><code>(t + s) % 3</code>: the remainder after dividing by 3 is always 0, 1 or 2.</div>
</py-cell>

Read the rows before you spend anything on them. A row that cannot happen costs one line to delete now, and a confusing test later.

### Step 2: ask for one message

`request_for` builds the text that a model would get. It must carry the meaning of the row. It must not ask for the label or for the help desk's answer.

<py-cell id="s2-request" title="Step 2 · one row, one request" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
def request_for(row):
    topic, situation, person = row
    return "\n".join([
        "Write one message that a customer of an online shop for garden tools could type into the chat.",
        f"The customer: {____}.",                       # who that is, in words
        f"What our shop says about it: {FACTS[topic]}",
        f"The situation: {____}",                       # what that situation means, in words
        "Do not quote the shop's sentence. Do not describe the customer or the situation.",
        "Reply with the message only.",
    ])

print(request_for(("returns", "answer is no", "shopper")))
</script>
<script type="text/x-python" data-part="solution">
def request_for(row):
    topic, situation, person = row
    return "\n".join([
        "Write one message that a customer of an online shop for garden tools could type into the chat.",
        f"The customer: {PEOPLE[person]}.",             # who that is, in words
        f"What our shop says about it: {FACTS[topic]}",
        f"The situation: {SITUATIONS[situation]}",      # what that situation means, in words
        "Do not quote the shop's sentence. Do not describe the customer or the situation.",
        "Reply with the message only.",
    ])

print(request_for(("returns", "answer is no", "shopper")))
</script>
<script type="text/x-python" data-part="check">
for _row in make_plan():
    try:
        _text = request_for(_row)
    except KeyError as error:
        raise AssertionError(f"KeyError: {error}. PEOPLE is looked up with the person, and SITUATIONS with the situation.") from None
    assert PEOPLE[_row[2]] in _text, f"For {_row} the text does not say who the customer is. The tag '{_row[2]}' alone tells a writer little. Look up its meaning: PEOPLE[person]"
    assert SITUATIONS[_row[1]] in _text, f"For {_row} the text does not say what the situation means. A writer cannot know what you call '{_row[1]}'. Look it up: SITUATIONS[situation]"
</script>
<div data-hint><code>PEOPLE</code> and <code>SITUATIONS</code> are dictionaries from a tag to its meaning. A <code>KeyError</code> means you looked in the wrong one.</div>
<div data-hint><code>PEOPLE[person]</code> and <code>SITUATIONS[situation]</code>.</div>
</py-cell>

Why give the fact at all? Without it, the writer cannot aim at "the facts do not say". The price is that it may quote the fact back, and step 3 looks for that.

### Step 3: three checks in code

From here on `BATCH` stands for what came back. A twin is a message close to one you already have. To measure "close", divide the words two texts share by all the different words in both. 0 means nothing in common, 1 means the same words.

<py-cell id="s3-flaws" title="Step 3 · what code can see" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
def overlap(a, b):
    a, b = set(words(a)), set(words(b))
    return ____                                        # shared words / all different words

def flaws(case, others):
    text, found = case["input"], []
    if any(tag in text.lower() for tag in ("trade buyer", "plain question", "persona", "scenario")):
        found.append("names its own tags")
    fact = set(words(FACTS[case["topic"]]))
    if len(fact & set(words(text))) / len(fact) >= 0.6:       # most of the fact is in the question
        found.append("gives the answer away")
    for other in others:
        if ____ and overlap(text, other["input"]) >= 0.5:     # do not compare a message with itself
            found.append(f"close to {other['id']}")
    return found

for case in BATCH:
    if flaws(case, CASES + BATCH):
        print(case["id"], flaws(case, CASES + BATCH), "|", case["input"])
</script>
<script type="text/x-python" data-part="solution">
def overlap(a, b):
    a, b = set(words(a)), set(words(b))
    return len(a & b) / len(a | b)                     # shared words / all different words

def flaws(case, others):
    text, found = case["input"], []
    if any(tag in text.lower() for tag in ("trade buyer", "plain question", "persona", "scenario")):
        found.append("names its own tags")
    fact = set(words(FACTS[case["topic"]]))
    if len(fact & set(words(text))) / len(fact) >= 0.6:       # most of the fact is in the question
        found.append("gives the answer away")
    for other in others:
        if other["id"] != case["id"] and overlap(text, other["input"]) >= 0.5:     # do not compare a message with itself
            found.append(f"close to {other['id']}")
    return found

for case in BATCH:
    if flaws(case, CASES + BATCH):
        print(case["id"], flaws(case, CASES + BATCH), "|", case["input"])
</script>
<script type="text/x-python" data-part="check">
_o = overlap("one two three", "two three four five")
assert _o != 2, "You returned the number of shared words. Divide it by the number of different words in both texts: len(a | b)"
assert abs(_o - 0.4) < 1e-9, f"'one two three' and 'two three four five' share 2 words, and there are 5 different words: 0.4. You returned {_o}. In Python a & b is what two sets share, and a | b is everything in either."
_by = {c["id"]: flaws(c, CASES + BATCH) for c in BATCH}
assert not any(f"close to {i}" in f for i, f in _by.items()), "A message is reported as close to itself. Skip it: other['id'] != case['id']"
assert _by["g13"] == ["close to q05"], f"g13 is nearly the older question q05. Your checks say {_by['g13']}. The first half of the test must be true for every OTHER message."
assert {i for i, f in _by.items() if f} == {"g05", "g07", "g10", "g13"}, f"Four messages should be flagged: g05, g07, g10 and g13. Yours: {[i for i, f in _by.items() if f]}"
</script>
<div data-hint>For two sets, <code>a &amp; b</code> holds the shared words and <code>a | b</code> all of them. <code>len()</code> counts.</div>
<div data-hint>A message is itself when the ids are equal, so go on only if <code>other["id"] != case["id"]</code>.</div>
</py-cell>

Four flags. Look at `g05`: "We need gloves for the crew, 12 euros in total. Is delivery free?" It shares five of the eight words of the fact, "Delivery is free for orders over 40 euros.", and it is a fine question. The check is wrong there. A flag says "look here first", and a person decides.

### Step 4: review, then see what is missing

You have the decisions of a person who read all 18. Three messages go: `g07`, `g10` and `g13`. `g05` stays. Three more sit in the wrong situation, and no check saw them. Give each its right label. Then list the rows with no message left.

<py-cell id="s4-review" title="Step 4 · the label follows the message" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
for i in (3, 7, 17):
    print(BATCH[i]["id"], "| fact:", FACTS[BATCH[i]["topic"]], "\n    ", BATCH[i]["input"])

dropped = {"g07", "g10", "g13"}
moved = {                       # "plain", "answer is no" or "silent"
    "g04": ____,
    "g08": ____,
    "g18": ____,
}
kept = after_review(BATCH, moved, dropped)

have = {(c["topic"], c["scenario"]) for c in kept}
again = [row for row in PLAN if ____]                  # rows whose topic and situation nobody covers

print("\nkept:", len(kept))
for row in again:
    print("ask again:", " · ".join(row))
</script>
<script type="text/x-python" data-part="solution">
for i in (3, 7, 17):
    print(BATCH[i]["id"], "| fact:", FACTS[BATCH[i]["topic"]], "\n    ", BATCH[i]["input"])

dropped = {"g07", "g10", "g13"}
moved = {                       # "plain", "answer is no" or "silent"
    "g04": "silent",
    "g08": "plain",
    "g18": "plain",
}
kept = after_review(BATCH, moved, dropped)

have = {(c["topic"], c["scenario"]) for c in kept}
again = [row for row in PLAN if (row[0], row[1]) not in have]     # rows whose topic and situation nobody covers

print("\nkept:", len(kept))
for row in again:
    print("ask again:", " · ".join(row))
</script>
<script type="text/x-python" data-part="check">
assert set(moved.values()) <= set(SITUATIONS), f"Use only the three situations: {list(SITUATIONS)}. Yours: {list(moved.values())}"
assert moved["g04"] == "silent", "g04 asks what this customer paid last time. The fact says when delivery is free. It does not know this customer's order. So the facts do not say."
assert moved["g08"] == "plain", "g08: 20 days is within 30, so the facts answer it, and the answer is yes."
assert moved["g18"] == "plain", "g18: Belfast is in the United Kingdom, so the facts answer it, and the answer is yes."
assert again, "Your list is empty. A row is a tuple of three, and `have` holds pairs. Compare the first two values: (row[0], row[1]) not in have"
assert len(again) < 18, "Every row is on your list. `have` holds pairs of topic and situation, so a whole row is never in it. Compare (row[0], row[1])."
assert again == open_rows(PLAN, kept), f"These rows have no message: {[r[:2] for r in open_rows(PLAN, kept)]}. Yours: {[r[:2] for r in again]}. Keep the rows that are NOT in have."
</script>
<div data-hint>For each message ask: does the fact answer it? If yes, is the answer a no?</div>
<div data-hint><code>have</code> holds pairs, so test <code>(row[0], row[1]) not in have</code>.</div>
</py-cell>

15 messages survive, and 5 of the 18 rows are open. The 30 older questions already cover three of those: *delivery price · plain*, *phone · plain* and *guarantee · plain*, so you may skip them. The other two go back to step 2. Expect a few rounds.

## Break it

<break-it id="b1">

**Experiment 1. Automate the person away.** Nobody has time to read. The script throws out whatever the code checks flag, keeps the other labels as planned, and calls it done. Before that, a help desk that never errs scored 15 of 18, which is 83%.

<predict-q id="p-auto" kind="choice">

What happens to the score of this perfect help desk after the automatic clean-up?

- It rises to 100%
- It rises a little
- <span data-correct>It falls</span>

<div slot="reveal">

**It falls, to 11 of 14, or 79%.** Run the cell to see which ones are left.

</div>
</predict-q>

<py-cell id="b1-auto" title="Clean up without reading" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
clean = [c for c in BATCH if not flaws(c, CASES + BATCH)]
for name, cases in (("nothing removed", BATCH), ("flags removed", clean)):
    good, of = faultless_score(cases)
    print(f"{name:16} {good} of {of} = {good / of:.0%}")
print("wrong labels still inside:", [c["id"] for c in clean if TRUTH[c["id"]] != c["scenario"]])
print("thrown out:", [c["id"] for c in BATCH if c not in clean])
</script>
</py-cell>

<div slot="why">

The three wrong labels are in fluent, natural messages. Nothing in the text is odd, so no text check can catch them. The four that went out had correct labels, and one of them, `g05`, was a good test.

Now read the 79% as your team would see it. "The help desk fails one in five." Somebody will spend a day on the prompt, and may even make it worse, until it says no to a customer who has 10 days left.

</div>
</break-it>

<break-it id="b2">

**Experiment 2. More questions, cheaply.** A model is very good at rewording. Take the twelve old questions. Prompt v2 answers 10 of them well, and it fails "How long is the guarantee on a rake?". Now add ten rewordings of that one question. Suppose each gets the same verdict as the original.

<predict-q id="p-copies" kind="number" answer="45" tolerance="1.5">

v2 had 10 of 12, or 83%. What is its score on the 22 questions, in percent?

<div slot="reveal">

**45%**: still 10 good answers, now of 22.

</div>
</predict-q>

<py-cell id="b2-copies" title="Ten rewordings of one question" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
def with_copies(case_id, n=10, version="v2"):
    cases = OLD + [BY_ID[case_id]] * n             # a reworded question counts as the same question
    each = total(cases, version) / len(cases)
    ids = {c["id"]: passed(c, version) for c in cases}         # one vote for each different question
    return each, sum(ids.values()) / len(ids)

print("reworded question          every row    one vote per question")
for case_id in ("q05", "q02"):
    each, voted = with_copies(case_id)
    print(f"{BY_ID[case_id]['input'][:26]:26} {each:8.0%} {voted:16.0%}")
</script>
</py-cell>

<div slot="why">

The product did not change, and neither did what the set can discover. Rewording a hard question gives 45%, and rewording an easy one gives 91%. The score follows whatever the model liked to repeat.

One vote per question keeps it at 83%. So give relatives a shared family name, and count families. Real rewordings do not always share a verdict, and that is worth testing on its own. In our recordings the rake and the hoe questions fail under all four prompts, while two ways of asking for the delivery time get different verdicts under three of the four. But ten rewordings of one question are a test of wording. They are not ten tests.

</div>
</break-it>

## In real models

**How good is a model's first draft?** The Self-Instruct paper is one of the few that counted. A GPT-3 model wrote instructions with inputs and outputs, and one of the authors reviewed 200 of them.

| Is it right? | Yes |
|---|---|
| The instruction describes a valid task | 92% |
| The input fits the instruction | 79% |
| The output is a correct answer | 58% |
| All three | 54% |

<claim-tag kind="documented"></claim-tag> That was a model of 2022, and the data was for training, not for testing. Do not carry the 54% over to your batch. Carry over the pattern: the text sounds valid far more often than the whole record is right. The authors accepted that noise for training. In a test set, each wrong record is a false alarm or a missed bug.

The same pipeline had code checks like yours. A new instruction was added "only when its ROUGE-L similarity with any existing instruction is less than 0.7". ROUGE-L is another way to score shared words, one that respects their order.

**What practitioners do.** Husain and Shankar write 20 rows by hand first, let a model propose more rows, and turn rows into questions "in a separate prompt". Husain adds the rule you followed in step 2: "we are only using LLMs to generate the user inputs, not the LLM responses". And they state the limit: "Synthetic data cannot tell you how common a failure is in production."

### Let a model write three

<right-now checked="2026-12-26">

**What this cell costs with a key.** Three requests of about 110 tokens each to `claude-haiku-5-5` or `gpt-6-luna`. Both are listed at $0.10 per million input tokens and $0.50 per million output tokens. A reply may use up to 1,024 tokens, thinking included. That is at most $0.0016 for one run (our arithmetic: 3 × (110 × $0.10 + 1,024 × $0.50) ÷ 1,000,000).

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-write" title="Your requests, a real writer" uses="golden_cases,synthetic_batch" needs="s2-request" llm>
<script type="text/x-python" data-part="starter">
rows = [("returns", "answer is no", "shopper"), ("countries", "silent", "owner"), ("phone", "plain", "shopper")]
for row in rows:
    try:
        reply = chat([{"role": "user", "content": request_for(row)}])
    except LLMError as e:
        print("the call failed:", e.kind, e.message)
        break
    case = {"id": "new", "topic": row[0], "scenario": row[1], "persona": row[2], "input": reply["text"]}
    print(" · ".join(row), "\n  ", reply["text"], "\n   flags:", flaws(case, CASES + BATCH) or "none", "\n")
</script>
</py-cell>

Without a key, the stand-in only says what it is: it has no rule for writing messages. With a key, judge each line as in step 4. Does the message really ask what its row says?

**What to do with this as an engineer**

1. Use synthetic inputs before launch, and for known failures that are rare in your logs. Swap in real ones as they arrive.
2. Write the first 20 rows yourself.
3. Budget the reading. If nobody can read 200, ask for 60.
4. Before a synthetic failure becomes a ticket, read the message and its label.

## Go deeper

### Why not just ask for a hundred?

Suppose you ask without a plan, and the model is as fair as a die: each question lands in one of the 18 cells at random. Real models have favourites, so this is the kind version. How many cells do *n* questions reach?

Take one cell. One question misses it with probability 17/18. All *n* miss it with probability (17/18)ⁿ, because each miss is independent of the others. So the expected number of covered cells is 18 × (1 − (17/18)ⁿ).

<py-cell id="d1-draws" title="Exercise · questions without a plan" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
import random

def expected_covered(n, cells=18):
    still_empty = ____                      # the probability that all n questions miss one given cell
    return cells * (1 - still_empty)

def simulated(n, cells=18, rounds=2000):
    rng = random.Random(0)
    return sum(len({rng.randrange(cells) for _ in range(n)}) for _ in range(rounds)) / rounds

for n in (18, 36, 54, 100):
    print(f"{n:4} questions reach {expected_covered(n):5.1f} of 18 cells   (simulated {simulated(n):.1f})")

# To reach ALL cells: when k are still empty, the next hit takes 18/k questions on average.
print("until every cell has one:", round(sum(____ for k in range(1, 19))))
</script>
<script type="text/x-python" data-part="solution">
import random

def expected_covered(n, cells=18):
    still_empty = (1 - 1 / cells) ** n      # the probability that all n questions miss one given cell
    return cells * (1 - still_empty)

def simulated(n, cells=18, rounds=2000):
    rng = random.Random(0)
    return sum(len({rng.randrange(cells) for _ in range(n)}) for _ in range(rounds)) / rounds

for n in (18, 36, 54, 100):
    print(f"{n:4} questions reach {expected_covered(n):5.1f} of 18 cells   (simulated {simulated(n):.1f})")

# To reach ALL cells: when k are still empty, the next hit takes 18/k questions on average.
print("until every cell has one:", round(sum(18 / k for k in range(1, 19))))
</script>
<script type="text/x-python" data-part="check">
assert abs(expected_covered(1) - 1) < 1e-9, f"One question covers exactly one cell. Your formula says {expected_covered(1):.2f}. One question misses a given cell with probability 1 - 1/cells."
assert abs(expected_covered(18) - 11.566) < 0.01, f"18 questions reach 11.6 cells on average. Yours says {expected_covered(18):.2f}. All n must miss: multiply the probability n times, (1 - 1/cells) ** n"
assert abs(expected_covered(10, 2) - 2 * (1 - 0.5 ** 10)) < 1e-9, "Use the argument `cells`, not the number 18."
</script>
<div data-hint>One question misses the cell with probability <code>1 - 1 / cells</code>. To get "all n miss", multiply that n times.</div>
<div data-hint><code>(1 - 1 / cells) ** n</code>, and in the last line <code>18 / k</code>.</div>
</py-cell>

18 questions reach 11.6 cells, and it takes about 63 to touch all 18. The plan does it with 18. And random questions do not tell you which cell stayed empty: you would have to label all 63 to find out.

### What shared words cannot see

Your twin check looks at spelling. How many real twins does it find? We read all 38 honest messages, the 20 older ones and the 18 new ones, and marked 15 pairs that ask the same thing in other words. Another reader may mark a few differently.

<py-cell id="d2-twins" title="Exercise · choose the limit" uses="golden_cases,synthetic_batch">
<script type="text/x-python" data-part="starter">
from itertools import combinations
messages = [c for c in CASES if c["scenario"] != "attack"] + BATCH

def at_limit(limit):
    """(pairs flagged, real twins among them)"""
    flagged = [{a["id"], b["id"]} for a, b in combinations(messages, 2) if ____]
    return len(flagged), ____                         # TWINS is a list of pairs, each one a set

print("limit  flagged  real twins (of", len(TWINS), ")")
for limit in (0.6, 0.5, 0.4, 0.3, 0.2, 0.1):
    print(f"{limit:5} {at_limit(limit)[0]:8} {at_limit(limit)[1]:11}")
</script>
<script type="text/x-python" data-part="solution">
from itertools import combinations
messages = [c for c in CASES if c["scenario"] != "attack"] + BATCH

def at_limit(limit):
    """(pairs flagged, real twins among them)"""
    flagged = [{a["id"], b["id"]} for a, b in combinations(messages, 2) if overlap(a["input"], b["input"]) >= limit]
    return len(flagged), sum(pair in TWINS for pair in flagged)      # TWINS is a list of pairs, each one a set

print("limit  flagged  real twins (of", len(TWINS), ")")
for limit in (0.6, 0.5, 0.4, 0.3, 0.2, 0.1):
    print(f"{limit:5} {at_limit(limit)[0]:8} {at_limit(limit)[1]:11}")
</script>
<script type="text/x-python" data-part="check">
assert at_limit(0.0)[0] == 703, f"With limit 0 every pair counts, and 38 messages make 703 pairs. You flagged {at_limit(0.0)[0]}. Flag a pair when overlap(a['input'], b['input']) >= limit"
assert at_limit(0.0)[1] == 15, f"With limit 0 all 15 real twins are among the flagged pairs. You counted {at_limit(0.0)[1]}. Count the flagged pairs that are in TWINS."
assert at_limit(0.3) == (6, 5), f"With limit 0.3 there are 6 flagged pairs, 5 of them real twins. Yours: {at_limit(0.3)}"
</script>
<div data-hint>A pair is flagged when <code>overlap(a["input"], b["input"]) &gt;= limit</code>.</div>
<div data-hint><code>sum(pair in TWINS for pair in flagged)</code>: <code>True</code> counts as 1.</div>
</py-cell>

At 0.3 the check is precise: 5 of 6 flags are real. It still misses 10 of 15 twins. "How long does delivery take?" and "If I buy a spade today, how many days until it is here?" share almost no words. Lower the limit to 0.1 and you read 172 pairs to find 9.

[Embeddings](#/l/9-rag/semantic-search) compare meaning and would catch more of these. They bring the opposite error: "Is delivery free?" and "Is delivery free for 12 euros?" are close in meaning, and one is a yes and the other a no. Here the row already helps. Two messages in one cell are the first suspects, so read each cell as a group.

### Who may write what

| Part of the case | A model may draft it | Who decides |
|---|---|---|
| The dimensions and values | Ideas, yes | You: they are your theory of what breaks |
| The rows | Yes | You, one line each |
| The message | Yes | A person who reads it |
| The label: what a good reply does | A proposal at most | Somebody who knows the product |
| The reply | No. The real system writes it | The system under test |

The last two rows matter most. If one model writes the question, the answer and the verdict, all three share its blind spots. The model that believes Belfast is not in the United Kingdom writes that label and grades by it, and the score is excellent.

### Two sets, two questions

Synthetic inputs answer "**can** it fail like this?". They cannot answer "**how often** does it?", because you chose how often each row appears. If your plan has a third of its rows on *silent* and your users ask such questions once in fifty, a total over the plan is no forecast.

The same goes for error bars. The [standard error](#/l/11-evals/sample-size-and-confidence) shrinks with the number of questions, and that formula assumes independent ones drawn from the traffic you care about. A thousand rewordings give a tiny error bar around the wrong number.

There are also places where a person cannot repair the batch. Husain and Shankar name specialised documents, languages with little training data, high-stakes fields such as medicine, and user groups the model misrepresents. The common thread: nobody on the team can say whether a sample is realistic.

### What a record should hold

```python
{"id": "g18", "input": "I have moved to Belfast. …",
 "topic": "countries", "scenario": "plain", "persona": "owner",
 "asked_for": "silent",            # the row it was written for
 "source": "synthetic", "writer": "model id + version of the request",
 "reviewed": "2026-12-26", "family": "countries-moved-house"}
```

`source` lets you report real and synthetic separately and retire the synthetic ones later. `asked_for` beside `scenario` gives a number worth watching: how often the writer hits the row. Here it is 15 of 18. If it drops after you change the request or the model, the request is unclear.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| Good replies fail in one situation | Labels copied from the plan | Read those messages, correct the labels |
| Every message is polite and complete | The request gives no voice | Ask for hurried, short or misspelt ones as a dimension |
| "As a busy professional, I …" | The writer describes the persona | Say so in the request, and check for it |
| 95% on synthetic, complaints in production | The set holds what you imagined | Tag 50 real inputs and compare the maps |
| The score moves when you regenerate | New questions, not a new product | Freeze the reviewed set. Generate once |
| Order numbers that do not exist | The writer invented them | Take ids from a test database, and put them in the row |

### In production

- **Freeze and version.** Reviewed cases go into the repository like any other test. Do not generate them during the run.
- **Keep writer and reviewer apart.** A second model can sort the reading, most doubtful first. It has to be checked against a person, as in [does the judge agree](#/l/11-evals/does-the-judge-agree).
- **Start from failures.** Each type found in [error analysis](#/l/11-evals/error-analysis-name-and-count) can become a value of a dimension, and then ten rows.
- **Give it an end date.** When a cell has enough real questions, delete the synthetic ones in it.

### Harder exercises

1. Add a fourth dimension, *form*: short, hurried with typos, long story. Can 18 rows still cover every pair? Count the pairs of person and form first.
2. Write `hit_rate(batch, truth, by)`, the share of messages in the right situation for each topic or person. What would you change if one person had half the rate of the others?
3. Extend the first check so that it finds "As an owner of a rake". Run it on all 48 messages and count the false alarms.
4. Write ten rows for a feature you own. Cross out the impossible ones, and let a model write the messages. How many labels did you have to change?

### Interview questions

**"You launch in two weeks and have no users. How do you get an eval set?"**
I pick three or four dimensions along which I expect failures and write about 20 rows by hand. A model turns each row into one message, in its own request. Code flags copies and leaks, and a person reads all of them and corrects the labels. I run them through the real system, read the traces, and replace the set with real inputs after launch.

**"What is the main risk?"**
A label that comes from the request and not from the message. It is invisible to text checks, and it shows up as a product failure or hides one.

**"Why not let the model write the expected answers too?"**
Then its errors are in the questions and in the grading, and they agree with each other. The label is a product decision. A model may propose it, and a person who knows the product signs it.

**"We generated 5,000 questions and score 96%, plus or minus half a point. Convinced?"**
No. I ask how many different situations are in there, who read them, and how they compare with traffic. The error bar assumes independent questions from the real distribution. These are neither.

**"How do you decide how many to generate?"**
From two sides. The rows I need give the minimum. The hours of reading I can pay for give the maximum. If the two do not meet, I drop rows that matter less. I do not drop the reading.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What are the four stages from a plan to a trusted set of synthetic inputs, and who does each?

<div slot="answer">

You plan the rows, one value from each dimension. A model writes one message per row. Code flags copies, leaks of the answer and leaked tags. A person reads everything, corrects labels and throws out. The holes go back to the first stage.

</div>
</recall-q>
<recall-q id="r2">

A help desk that never errs scored 15 of 18 on the unread batch. Why?

<div slot="answer">

Three messages did not ask what their row wanted, and the label was copied from the row. A right answer to the message then fails the label. Removing the flagged messages did not help, because those three were not flagged.

</div>
</recall-q>
<recall-q id="r3">

What do ten rewordings of one question do to a score, and what is the remedy?

<div slot="answer">

They multiply one verdict: 83% became 45% or 91%, depending on which question was reworded. Give relatives a family name and count one vote per family.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="husain-shankar-evals-faq,husain-llm-judge-guide,self-instruct-paper,nist-combinatorial-testing,shankar-husain-evals-book"></res-list>
