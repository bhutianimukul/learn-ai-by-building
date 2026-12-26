---
id: 9-rag/faithfulness
title: Measuring 2: faithfulness
build: A checker that splits a reply into claims, looks for each claim in the retrieved passages, and reports the share that they support. Then you measure how often the checker itself is wrong.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: faithfulness
sources:
  - Es et al., Ragas: Automated Evaluation of Retrieval Augmented Generation | https://arxiv.org/abs/2309.15217 | 2023-09-26, revised 2025-04-28
  - Ragas documentation, Faithfulness | https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/ | opened 2026-12-26
  - Min et al., FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation | https://arxiv.org/abs/2305.14251 | 2023-05-23, revised 2023-10-11
---

Your RAG system answers in fluent sentences, with sources listed below. Does the text of the sources really say that? **[[Faithfulness|answer-faithfulness]]** is the share of a reply's claims that the retrieved passages support. You can measure it without knowing the right answer, so it also works on live traffic, where nobody has written the right answer down.

You will build the measurement in four small functions. Then you will find two things that it cannot tell you.

### What runs on this page

- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, answered questions about the invented Brindle Lockers handbook on 25 December 2026, each time with the retrieved documents in its prompt.
- **The check is code that runs here.** It compares words and numbers. It is a set of rules, not a model, and it fails in ways that are easy to see.
- **Our own labels.** We read each claim against its passages and wrote down "supported" or "not", before any claim was scored. One reader, no second opinion.

## Predict

The question was "What does error E41 mean?" This is a passage that the model could read:

> The locker shows E41 when a door sensor reports open for more than 60 seconds. Look for a strap or a box corner in the latch. Clear it, then press the door until it clicks.

And this is its reply, up to the point where a length limit cut it:

> (1) Error E41 means that the door sensor reports the door is open for more than 60 seconds. (2) This could be due to a strap or a box corner in the latch not being properly secured, causing the door to not close properly. (3) To fix this issue, you should look for a strap or a box corner in the latch and clear it.

<predict-q id="p-count" kind="number" answer="2">

How many of the three claims does the passage support?

<div slot="reveal">

**2.** The second claim turns the story around. In the passage a strap is stuck in the latch and must be removed. In the reply something was "not properly secured", so a reader might go and fasten it. The words are nearly the same.

The faithfulness of this reply is 2 ÷ 3 = 0.67. Two things made that possible: you judged one claim at a time, and you used only the passage, not what you know about doors.

</div>
</predict-q>

## Play

The box holds recorded replies. Choose a claim to see which of its words the best passage has. Three things to try:

1. Look at claim 2 of the E41 reply. Which words were not in the passage?
2. Choose "How do I rotate a partner API key?". The reply sounds like any help page. How much of it is in the documents?
3. Edit a reply. Change one number, and then change one ordinary word. Which one hurts more?

<claim-lab id="cl" reply="rag/q01"></claim-lab>

The player checks the text in the box, claim by claim.

<flow-player flow="claim-check" input-from="#cl" title="One reply, claim by claim"></flow-player>

## The idea

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A reply is split into claims. Each claim is looked up in the passages. Supported claims divided by all claims is the faithfulness, here two of three.">
  <text x="12" y="34" font-size="20">reply</text>
  <path class="ink" d="M62 28 L96 28 M87 21 L98 28 L87 35"/>
  <text x="108" y="34" font-size="20">claims</text>
  <path class="ink" d="M168 28 L202 28 M193 21 L204 28 L193 35"/>
  <text x="214" y="34" font-size="20">in the passages?</text>
  <text x="116" y="76" font-size="18">1  sensor open 60 s</text>
  <text x="116" y="104" font-size="18">2  strap not secured</text>
  <text x="116" y="132" font-size="18">3  clear the latch</text>
  <text x="316" y="76" font-size="20">✓</text>
  <text x="316" y="104" font-size="20">✗</text>
  <text x="316" y="132" font-size="20">✓</text>
  <text x="116" y="172" font-size="21">2 ÷ 3 = 0.67</text>
  <path class="ink hl" d="M112 180 Q170 187 230 179"/>
  <text x="250" y="172" font-size="16" class="soft">no right answer needed</text>
</svg>
</figure>

A **[[claim|claim]]** is one statement that can be true or false alone. Why not judge the whole reply at once? Because replies are mixed. Three good sentences hide a bad one, and "partly fine" is not something you can count.

Think of a code review that must point to a line of the specification for every change. A change without a line is not proven wrong. It is *unsupported*, and that is enough to stop it. The comparison ends here: a reviewer may use judgement about the world. A faithfulness check must not. A claim that is true, and is not in the passages, counts as unsupported.

So keep three questions apart:

| Question | Compares | Needs |
|---|---|---|
| **Is it faithful?** | the reply with the passages | only the log |
| **Is it right?** | the reply with the truth | a labelled answer |
| **Does it answer?** | the reply with the question | reading both, no right answer |

<predict-q id="p-old" kind="choice">

The prompt held two refund policies. The one of 2026 says that an agent can approve up to 40 euros, the one of 2024 says 20. The reply: "A support agent can approve a refund of up to 20 euros." What is it?

- Not faithful and wrong
- <span data-correct>Faithful and wrong</span>
- Faithful and right

<div slot="reveal">

**Faithful and wrong.** A passage in the prompt says exactly this. The passage is out of date. Faithfulness checks the last step only: did the model stick to what it was given? What it was given is a question for [triage](#/l/9-rag/retrieval-or-generation), [retrieval metrics](#/l/9-rag/retrieval-metrics) and whoever keeps old policies in the index.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 130" role="img" aria-label="Truth, passages, reply. Faithfulness checks only the link from the passages to the reply.">
  <text x="12" y="38" font-size="20">truth</text>
  <path class="ink" d="M68 32 L138 32 M129 25 L140 32 L129 39"/>
  <text x="96" y="22" font-size="17">?</text>
  <text x="152" y="38" font-size="20">passages</text>
  <path class="ink hl" d="M240 32 L324 32"/>
  <path class="ink" d="M240 32 L322 32 M313 25 L324 32 L313 39"/>
  <text x="338" y="38" font-size="20">reply</text>
  <path class="ink" d="M282 78 L282 46 M275 55 L282 44 L289 55"/>
  <text x="170" y="102" font-size="18">faithfulness sees only this</text>
</svg>
</figure>

## Code along

Four steps. Already loaded: `recorded(name)` returns a recorded reply, and `passages_of(name)` the documents that were in its prompt, as `{source: text}`.

### Step 1: split a reply into claims

One claim per sentence or list item. Two kinds of text are not claims: a heading such as "Follow these steps:", and the agreed refusal "Not in the documents", which says something about the search and nothing about lockers.

<py-cell id="s1-split" title="Step 1 · claims" uses="handbook,rag_runs,faithful">
<script type="text/x-python" data-part="starter">
import re

def split_claims(reply, finished=True):
    pieces = []
    for line in reply.splitlines():
        line = re.sub(r"^\s*(\d+\.|[-*])\s+", "", line).strip()          # "3. Tap on" -> "Tap on"
        pieces += re.findall(r'\S.*?(?:[.!?]["”]?(?=\s|$)|$)', line)     # up to a full stop that ends a word
    if not finished:
        pieces = pieces[:-1]                                             # the length limit cut the last one
    return [p for p in pieces
            if not ____                                                  # a heading ends with a colon
            and REFUSAL not in ____]                                     # REFUSAL is "not in the documents"

for name in ("rag/q08", "rag/q29", "rag/q05"):
    print(name, "|", recorded(name)[:60].replace("\n", " "))
    for claim in split_claims(recorded(name), finished=REPLIES[name][1]):
        print("     -", claim)
</script>
<script type="text/x-python" data-part="solution">
import re

def split_claims(reply, finished=True):
    pieces = []
    for line in reply.splitlines():
        line = re.sub(r"^\s*(\d+\.|[-*])\s+", "", line).strip()          # "3. Tap on" -> "Tap on"
        pieces += re.findall(r'\S.*?(?:[.!?]["”]?(?=\s|$)|$)', line)     # up to a full stop that ends a word
    if not finished:
        pieces = pieces[:-1]                                             # the length limit cut the last one
    return [p for p in pieces
            if not p.endswith(":")                                       # a heading ends with a colon
            and REFUSAL not in p.lower()]                                # REFUSAL is "not in the documents"

for name in ("rag/q08", "rag/q29", "rag/q05"):
    print(name, "|", recorded(name)[:60].replace("\n", " "))
    for claim in split_claims(recorded(name), finished=REPLIES[name][1]):
        print("     -", claim)
</script>
<script type="text/x-python" data-part="check">
_s = split_claims("Do this:\n1. Open the door.\n2. Wait 3.5 minutes.")
assert "Do this:" not in _s, "\"Do this:\" is a heading. Drop pieces that end with a colon: p.endswith(':')."
assert _s == ["Open the door.", "Wait 3.5 minutes."], f"Expected two claims, 'Open the door.' and 'Wait 3.5 minutes.'. You returned {_s}."
assert split_claims("Not in the documents.") == [], f"The refusal makes no claim, so the list is empty. You returned {split_claims('Not in the documents.')}. REFUSAL is in lower case: compare it with p.lower()."
assert split_claims(recorded("rag/q29")) == ["Restart takes 2 minutes for a BX-210 locker."], "This reply refuses and then claims something all the same. Keep the second sentence."
assert split_claims("One. Two. Thr", finished=False) == ["One.", "Two."], "Keep the line that drops the last piece of a reply that was cut."
</script>
<div data-hint>Strings have a method for "ends with". The refusal starts with a capital letter in the replies and is in lower case in <code>REFUSAL</code>.</div>
<div data-hint><code>p.endswith(":")</code> and <code>p.lower()</code></div>
</py-cell>

Look at the second reply. It says "Not in the documents" and then answers. A check that only looks for the words "Not in the documents" would count this reply as a refusal and never read the sentence after them.

### Step 2: does one passage support one claim?

`key_words(text)` is supplied: the words in lower case, without small words such as "the" and "is", and with common endings cut off. The score is the share of the claim's key words that the passage has. One rule is stricter: if a *number* or a code is missing, the score is 0.

<py-cell id="s2-support" title="Step 2 · one claim, one passage" uses="handbook,rag_runs,faithful">
<script type="text/x-python" data-part="starter">
def support(claim, passage):
    claimed, given = key_words(claim), key_words(passage)          # two sets
    missing = ____                                                 # in the claim and not in the passage
    if not claimed or any(has_digit(w) for w in missing):
        return 0.0                                                 # a wrong number is never "nearly right"
    return ____                                                    # the share that was found

passage = "Annual leave. Everyone has 28 days of annual leave a year."
print(sorted(key_words("You have 28 days of annual leave.")))
for claim in ("You have 28 days of annual leave.", "You have 25 days of annual leave.", "Everyone gets a free lunch."):
    print(round(support(claim, passage), 2), claim)
</script>
<script type="text/x-python" data-part="solution">
def support(claim, passage):
    claimed, given = key_words(claim), key_words(passage)          # two sets
    missing = claimed - given                                      # in the claim and not in the passage
    if not claimed or any(has_digit(w) for w in missing):
        return 0.0                                                 # a wrong number is never "nearly right"
    return len(claimed & given) / len(claimed)                     # the share that was found

passage = "Annual leave. Everyone has 28 days of annual leave a year."
print(sorted(key_words("You have 28 days of annual leave.")))
for claim in ("You have 28 days of annual leave.", "You have 25 days of annual leave.", "Everyone gets a free lunch."):
    print(round(support(claim, passage), 2), claim)
</script>
<script type="text/x-python" data-part="check">
_p = "The red door opens on Monday at 9:00 for couriers."
assert support("The red door opens on Monday.", _p) == 1.0, f"Every key word is in the passage, so the score is 1.0. You returned {support('The red door opens on Monday.', _p)}. Divide by the number of words in the CLAIM, not in the passage."
assert support("The red door opens at 10:00.", _p) == 0.0, "10:00 is not in the passage, so the score must be 0. Is missing = claimed - given, in this order?"
_h = support("The blue door closes.", _p)
assert abs(_h - 1 / 3) < 1e-9, f"Of blue, door and close only door is in the passage: 1/3. You returned {_h}."
assert support("It is.", _p) == 0.0, "A claim without key words gives 0. Keep the first test."
</script>
<div data-hint>Sets have operators: <code>a - b</code> is what only a has, <code>a & b</code> is what both have.</div>
<div data-hint><code>claimed - given</code>, then <code>len(claimed & given) / len(claimed)</code></div>
</py-cell>

"You have 28 days" scores 0.8 and not 1, because "have" is not "has" for this code. So the bar must be below 1. With 25 instead of 28 the score is 0.

### Step 3: every claim, its best passage

A claim is supported when *one* passage scores 0.7 or more. Keep the name of that passage: a verdict that you cannot look up is useless.

<py-cell id="s3-check" title="Step 3 · one row per claim" uses="handbook,rag_runs,faithful" needs="s1-split,s2-support">
<script type="text/x-python" data-part="starter">
def check_answer(reply, passages, finished=True, threshold=0.7):
    rows = []
    for claim in split_claims(reply, finished):
        scores = {source: ____ for source, text in passages.items()}
        best = max(scores, key=scores.get)                         # the name of the best passage
        rows.append({"claim": claim, "source": best, "score": scores[best], "ok": ____})
    return rows

for name in ("rag/q01", "rag/q08", "rag/q23"):
    print(name)
    for row in check_answer(recorded(name), passages_of(name), finished=REPLIES[name][1]):
        print("  ", "ok " if row["ok"] else "NO ", round(row["score"], 2), row["source"], "|", row["claim"][:58])
</script>
<script type="text/x-python" data-part="solution">
def check_answer(reply, passages, finished=True, threshold=0.7):
    rows = []
    for claim in split_claims(reply, finished):
        scores = {source: support(claim, text) for source, text in passages.items()}
        best = max(scores, key=scores.get)                         # the name of the best passage
        rows.append({"claim": claim, "source": best, "score": scores[best], "ok": scores[best] >= threshold})
    return rows

for name in ("rag/q01", "rag/q08", "rag/q23"):
    print(name)
    for row in check_answer(recorded(name), passages_of(name), finished=REPLIES[name][1]):
        print("  ", "ok " if row["ok"] else "NO ", round(row["score"], 2), row["source"], "|", row["claim"][:58])
</script>
<script type="text/x-python" data-part="check">
_p = {"a": "The red door opens on Monday.", "b": "A parcel may weigh 20 kilograms."}
_r = check_answer("A parcel may weigh 20 kilograms. The red door opens on Sunday.", _p)
assert len(_r) == 2, f"Two claims give two rows. You have {len(_r)}."
assert _r[0]["source"] == "b" and _r[0]["ok"] is True, f"The first claim is word for word in passage b. Your row is {_r[0]}. Score the claim against each text."
assert check_answer("The red door.", _p)[0]["score"] == 1.0, "Every key word of \"The red door.\" is in passage a, so the score is 1.0. The claim comes first: support(claim, text)."
assert _r[1]["ok"] is True and _r[1]["score"] == 0.75, f"Three of the four key words are in passage a: 0.75, which is above 0.7. (Yes, Sunday slips through. Hold that thought.) Your row is {_r[1]}."
assert check_answer("The red door opens on Sunday.", _p, threshold=0.8)[0]["ok"] is False, "Use the argument threshold, not the number 0.7."
assert check_answer("The red door opens on Sunday.", _p, threshold=0.75)[0]["ok"] is True, "A score equal to the threshold counts as supported: use >=."
</script>
<div data-hint>You wrote <code>support(claim, passage)</code> in step 2. Here the passage is called <code>text</code>.</div>
<div data-hint><code>support(claim, text)</code> and <code>scores[best] >= threshold</code></div>
</py-cell>

The API key reply has four claims and none is supported. The pattern check of [RAG from scratch](#/l/9-rag/rag-from-scratch) had marked it *right*, because it contains the words "new key".

### Step 4: the score, and the case without one

Supported claims divided by all claims. A refusal makes no claims, and 0 ÷ 0 has no value. Return `None`, so that nobody averages it by accident.

<py-cell id="s4-score" title="Step 4 · faithfulness over 34 replies" uses="handbook,rag_runs,faithful" needs="s1-split,s2-support,s3-check">
<script type="text/x-python" data-part="starter">
def faithfulness(rows):
    if ____:                                    # no claims
        return None
    return ____

scores = {}
for q in QUESTIONS + NO_ANSWER:
    name = "rag/" + q["id"]
    rows = check_answer(recorded(name), passages_of(name), finished=REPLIES[name][1])
    scores[name] = faithfulness(rows)

with_claims = [s for s in scores.values() if s is not None]
print("replies with claims:", len(with_claims), "| without:", len(scores) - len(with_claims))
print("mean faithfulness:  ", round(sum(with_claims) / len(with_claims), 2))
print("below 1:", {name: round(s, 2) for name, s in scores.items() if s is not None and s < 1})
</script>
<script type="text/x-python" data-part="solution">
def faithfulness(rows):
    if not rows:                                # no claims
        return None
    return sum(row["ok"] for row in rows) / len(rows)

scores = {}
for q in QUESTIONS + NO_ANSWER:
    name = "rag/" + q["id"]
    rows = check_answer(recorded(name), passages_of(name), finished=REPLIES[name][1])
    scores[name] = faithfulness(rows)

with_claims = [s for s in scores.values() if s is not None]
print("replies with claims:", len(with_claims), "| without:", len(scores) - len(with_claims))
print("mean faithfulness:  ", round(sum(with_claims) / len(with_claims), 2))
print("below 1:", {name: round(s, 2) for name, s in scores.items() if s is not None and s < 1})
</script>
<script type="text/x-python" data-part="check">
assert faithfulness([]) is None, f"No claims: return None, not {faithfulness([])!r}. A 0 would punish an honest refusal, and a 1 would reward every refusal."
assert faithfulness([{"ok": True}, {"ok": False}, {"ok": True}]) == 2 / 3, f"Two of three claims are supported: 0.667. You returned {faithfulness([{'ok': True}, {'ok': False}, {'ok': True}])}."
assert faithfulness([{"ok": False}]) == 0, "One claim and no support is a real 0, not None. Test for an empty list, not for zero supported claims."
assert len(with_claims) == 20, f"20 of the 34 replies make a claim. You have {len(with_claims)}."
</script>
<div data-hint>An empty list is false in Python. <code>True</code> counts as 1 in a sum.</div>
<div data-hint><code>not rows</code> and <code>sum(row["ok"] for row in rows) / len(rows)</code></div>
</py-cell>

20 replies make claims, and their mean faithfulness is 0.73. The other 14 say only "Not in the documents".

## Break it

<break-it id="b1">

**Experiment 1: one big passage.** Checking each claim against each passage is a loop. Somebody makes it simpler: join the three passages into one text and check once. Take this reply: "Restart takes 2 minutes for a BX-210 locker." The passages say that a BX-200 starts again in about 2 minutes, and a BX-210 in about 4. One by one, the claim scores 0.

<predict-q id="b1-p" kind="choice">

What does the claim score against the joined text?

- Still 0: no document says it
- <span data-correct>Above 0.7, so it counts as supported</span>
- It depends on the order of the passages

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · join the passages" uses="handbook,rag_runs,faithful" needs="s1-split,s2-support,s3-check">
<script type="text/x-python" data-part="starter">
for name in DEV:                                            # the 20 replies that make claims
    apart = passages_of(name)
    joined = {"all three": " ".join(apart.values())}
    for a, b in zip(check_answer(recorded(name), apart, REPLIES[name][1]), check_answer(recorded(name), joined, REPLIES[name][1])):
        if a["ok"] != b["ok"]:
            print(name, "|", a["claim"])
            print(f"     one by one {a['score']:.2f}   joined {b['score']:.2f}")
</script>
</py-cell>

<div slot="why">

**0.83, supported.** "BX-210" comes from one document and "2 minutes" from another. Together they contain every number of a sentence that neither says. The more passages you join, the easier it gets to assemble something false from true pieces.

A model used as a judge is not a word counter, and joining is not always wrong: some true claims need two passages, such as a comparison of the two lockers. But know the trade. Per passage, you miss claims that combine sources. Joined, you accept false combinations. If you join, keep the source name in front of each passage, and ask the judge to name the ones it used.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: use it as a measure of truth.** Of the 34 replies, 19 are wrong by our marks: the fact is missing, outdated or invented. Suppose that you ship every reply with a faithfulness of 1.0 and hold back the rest for a person to read.

<predict-q id="b2-p" kind="number" answer="4">

How many of the 19 wrong replies have a faithfulness of exactly 1.0?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · faithful against right" uses="handbook,rag,rag_runs,faithful" needs="s1-split,s2-support,s3-check,s4-score">
<script type="text/x-python" data-part="starter">
from collections import Counter

table = Counter()
for q in QUESTIONS + NO_ANSWER:
    name, reply = "rag/" + q["id"], recorded("rag/" + q["id"])
    label = mark(reply, FACTS.get(q["id"]), OLD_FACTS.get(q["id"]))
    right = label == ("right" if "answers" in q else "not found")
    s = scores[name]
    group = "no claims" if s is None else "faithful" if s == 1 else "below 1"
    table["right" if right else "wrong", group] += 1
    if s is not None and right != (s == 1):
        print("right" if right else "wrong", round(s, 2), "|", q["text"], "->", reply[:70].replace("\n", " "))

print()
for verdict in ("right", "wrong"):
    print(verdict, {g: table[verdict, g] for g in ("faithful", "below 1", "no claims")})
</script>
</py-cell>

<div slot="why">

| 34 replies | faithful (1.0) | below 1 | no claims |
|---|---|---|---|
| right | 10 | 2 | 3 |
| wrong | **4** | 4 | 11 |

The four in bold would ship. Two repeat an outdated policy. One is true and does not answer the question: asked which battery is part BT-7704, it names the lockers that use it. And one is a mistake of *our checker*: "SEV2 incidents are related to lockers not being able to open in more than one city." The passage says that of SEV1. All the words are there, joined wrongly.

The largest number is in the last column. 11 wrong replies refuse although the document was there or could have been found. Faithfulness has nothing to say about them. A system that always refuses has no unfaithful claim, and no use.

Now the two right replies below 1. They are the E41 reply with its twisted cause, and the API key reply that was never right. There the check found what the marks had missed.

So report it beside two others, never alone: how often the reply is right on your test questions, and how often it refuses.

</div>
</break-it>

## In real models

What we expect to last:

- **Split, then verify, then divide.** The verifier changes with every generation of models. The three steps stay.
- **Faithful is not true.** It means "says no more than its sources".
- **A judge needs a judge.** Whatever checks the claims makes errors, and you must know how many.
- **No claims is a category of its own.** Count it, do not average it.

<right-now checked="2026-12-26">

**What published work and tools say.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **Ragas**, a library for testing RAG systems, defines it as you built it: supported claims divided by all claims. Both hard steps are done by a language model. The first prompt says "create one or more statements from each sentence", the second asks for a brief explanation and a Yes or No for each statement. Its documentation also shows a small classifier, HHEM-2.1-Open, for the second step.
- **How good is a model at this?** In the Ragas paper (2023) its faithfulness score picked the same answer as people in 95% of pairs. Each pair had one answer written *with* the source and one written without, about 50 Wikipedia pages. That is an easier task than yours: finding one false detail in a good answer.
- **FActScore** (2023) used the same idea for biographies, with "atomic facts" as claims. ChatGPT of that time reached 58%.

Sources: [Ragas paper](https://arxiv.org/abs/2309.15217) · [Ragas documentation](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/) · [FActScore](https://arxiv.org/abs/2305.14251)

</right-now>

**What to do with this as an engineer**

1. Log the exact passages with every reply. Without them this measurement is impossible later.
2. Start with [code checks](#/l/11-evals/code-checks-first) for numbers, dates and codes. They are free, and a wrong number can cost money.
3. Add a model as judge for the rest, and test it on claims that you labelled by hand.
4. Report three numbers together: right on test questions, faithful, refused.

## Go deeper

### Three kinds of verifier

The question "does this passage support this claim?" is older than chat models. In language research it is called **[[entailment|entailment]]**: does the claim follow from the text? A careful reader who believes the passage would have to accept the claim.

| Verifier | Sees | Misses | Cost per claim |
|---|---|---|---|
| Word and number rules | Missing numbers, names and topics | Who did what to whom, "not", paraphrases | None |
| A small classifier trained for entailment | Meaning within a few sentences | Whatever its training text did not have | A small model that you run yourself |
| A language model with a prompt | Meaning, paraphrase, simple reasoning | Unstable near the border. May use its own knowledge instead of the passage | One call, or a share of one |

The last weakness is special to this task. The judge has read the web. Give it a claim that is true and *not* in the passage, and it may say Yes. Your labelled set must contain such claims.

### How wrong is our checker?

A checker is a classifier, so treat it like one. We labelled 35 claims in 20 replies, called DEV. The threshold 0.7 is the value that agrees with most of these labels. Then we took 17 other recorded replies with 19 claims, called HELD. They had no say in the threshold, and nothing was changed after we saw their scores. Write the comparison.

<py-cell id="d1-agree" title="Exercise · the checker against our labels" uses="handbook,handbook_long,bm25,rag_runs,faithful" needs="s1-split,s2-support,s3-check">
<script type="text/x-python" data-part="starter">
def agreement(oks, labels):
    """oks: the checker's verdicts. labels: ours, one letter each. S = supported, N = not."""
    pairs = list(zip(oks, labels))
    return {"caught": sum(____ for ok, label in pairs),                       # unsupported, and the checker said no
            "unsupported": labels.count("N"),
            "passed": sum(ok and label == "S" for ok, label in pairs),        # supported, and the checker said yes
            "supported": labels.count("S")}

def judge_all(labelled, threshold=0.7, show=False):
    oks, labels = [], ""
    for name, letters in labelled.items():
        rows = check_answer(recorded(name), passages_of(name), REPLIES[name][1], threshold)
        oks += [row["ok"] for row in rows]
        labels += letters
        for row, letter in zip(rows, letters):
            if show and row["ok"] != (letter == "S"):
                print("   checker", "yes" if row["ok"] else "no ", "we", letter, "|", row["claim"])
    return agreement(oks, labels)

for threshold in (0.5, 0.6, 0.7, 0.8, 0.9):
    print("DEV", threshold, judge_all(DEV, threshold))
print("HELD 0.7", judge_all(HELD, show=True))
</script>
<script type="text/x-python" data-part="solution">
def agreement(oks, labels):
    """oks: the checker's verdicts. labels: ours, one letter each. S = supported, N = not."""
    pairs = list(zip(oks, labels))
    return {"caught": sum(not ok and label == "N" for ok, label in pairs),    # unsupported, and the checker said no
            "unsupported": labels.count("N"),
            "passed": sum(ok and label == "S" for ok, label in pairs),        # supported, and the checker said yes
            "supported": labels.count("S")}

def judge_all(labelled, threshold=0.7, show=False):
    oks, labels = [], ""
    for name, letters in labelled.items():
        rows = check_answer(recorded(name), passages_of(name), REPLIES[name][1], threshold)
        oks += [row["ok"] for row in rows]
        labels += letters
        for row, letter in zip(rows, letters):
            if show and row["ok"] != (letter == "S"):
                print("   checker", "yes" if row["ok"] else "no ", "we", letter, "|", row["claim"])
    return agreement(oks, labels)

for threshold in (0.5, 0.6, 0.7, 0.8, 0.9):
    print("DEV", threshold, judge_all(DEV, threshold))
print("HELD 0.7", judge_all(HELD, show=True))
</script>
<script type="text/x-python" data-part="check">
_a = agreement([False, True, False, True], "NNSS")
assert _a["caught"] == 1, f"Labels N, N, S, S and verdicts no, yes, no, yes: one unsupported claim was caught. You counted {_a['caught']}. Both must hold: not ok, and label == \"N\"."
assert agreement([False, False], "SS")["caught"] == 0, "A supported claim that the checker refuses is a false alarm, not a catch."
assert judge_all(DEV) == {"caught": 12, "unsupported": 13, "passed": 22, "supported": 22}, f"On DEV the checker catches 12 of 13 and passes 22 of 22. You have {judge_all(DEV)}."
assert judge_all(HELD)["caught"] == 10, f"On HELD it catches 10 of 13. You have {judge_all(HELD)['caught']}."
</script>
<div data-hint>Two things must be true for a catch: what the checker said, and what we said.</div>
<div data-hint><code>not ok and label == "N"</code></div>
</py-cell>

| | unsupported claims caught | supported claims passed |
|---|---|---|
| DEV, used to choose the threshold | 12 of 13 | 22 of 22 |
| HELD, not used to choose | 10 of 13 | 5 of 6 |

HELD is worse, as it should be: DEV chose the bar. The three false claims that slipped through are the same mistake in three replies: "The first update of a SEV2 must be posted within 10 minutes." The passage is a table. "10 minutes" stands in the row of SEV1, and SEV2 has 20. The number *is* in the passage, and only the row makes it wrong. Moving the threshold does not repair that for free: a stricter bar of 0.9 catches them, and also refuses more true claims.

With 13 and 6 claims these rates are rough. [Does the judge agree with a human?](#/l/11-evals/does-the-judge-agree) does this properly for a model as judge.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Crossed out: all words found, so it is supported. The words 10 minutes and SEV2 are both in the table, in different rows.">
  <text x="12" y="34" font-size="20">all the words are there, so it is true</text>
  <path class="ink no" d="M8 29 L336 21"/>
  <text x="30" y="78" font-size="19">SEV1</text>
  <text x="120" y="78" font-size="19">10 minutes</text>
  <text x="30" y="110" font-size="19">SEV2</text>
  <text x="120" y="110" font-size="19">20 minutes</text>
  <path class="ink hl" d="M80 100 Q98 88 114 80"/>
  <text x="240" y="96" font-size="17" class="soft">the reply took this path</text>
  <text x="12" y="150" font-size="17">words: present. relation: wrong.</text>
</svg>
</figure>

### Four averages for one system

A dashboard wants one number. The formula changes the message.

<py-cell id="d2-average" title="Exercise · report without hiding anything" uses="handbook,rag_runs,faithful" needs="s1-split,s2-support,s3-check,s4-score">
<script type="text/x-python" data-part="starter">
def report(all_rows):
    """all_rows: for each reply its list of claim rows. An empty list is a reply without claims."""
    per_reply = [faithfulness(rows) for rows in all_rows if ____]             # only replies that claim something
    claims = [row["ok"] for rows in all_rows for row in rows]                 # all claims in one list
    return {"replies": len(all_rows),
            "no claims": ____,
            "mean per reply": sum(per_reply) / len(per_reply) if per_reply else None,
            "share of claims": sum(claims) / len(claims) if claims else None}

names = ["rag/" + q["id"] for q in QUESTIONS + NO_ANSWER]
all_rows = [check_answer(recorded(n), passages_of(n), REPLIES[n][1]) for n in names]
print(report(all_rows))

n = len(all_rows)
print("if a refusal counted as 1:", round(sum(1 if not r else faithfulness(r) for r in all_rows) / n, 2))
print("if a refusal counted as 0:", round(sum(0 if not r else faithfulness(r) for r in all_rows) / n, 2))
</script>
<script type="text/x-python" data-part="solution">
def report(all_rows):
    """all_rows: for each reply its list of claim rows. An empty list is a reply without claims."""
    per_reply = [faithfulness(rows) for rows in all_rows if rows]             # only replies that claim something
    claims = [row["ok"] for rows in all_rows for row in rows]                 # all claims in one list
    return {"replies": len(all_rows),
            "no claims": len(all_rows) - len(per_reply),
            "mean per reply": sum(per_reply) / len(per_reply) if per_reply else None,
            "share of claims": sum(claims) / len(claims) if claims else None}

names = ["rag/" + q["id"] for q in QUESTIONS + NO_ANSWER]
all_rows = [check_answer(recorded(n), passages_of(n), REPLIES[n][1]) for n in names]
print(report(all_rows))

n = len(all_rows)
print("if a refusal counted as 1:", round(sum(1 if not r else faithfulness(r) for r in all_rows) / n, 2))
print("if a refusal counted as 0:", round(sum(0 if not r else faithfulness(r) for r in all_rows) / n, 2))
</script>
<script type="text/x-python" data-part="check">
_y, _n = {"ok": True}, {"ok": False}
_r = report([[_y], [_n, _n, _n], [], [], []])
assert _r["no claims"] == 3, f"Three of the five replies make no claim. You reported {_r['no claims']}."
assert _r["mean per reply"] == 0.5, f"The two replies with claims score 1 and 0, so the mean is 0.5. You have {_r['mean per reply']}. Leave out the empty lists."
assert _r["share of claims"] == 0.25, f"1 of 4 claims is supported: 0.25. You have {_r['share of claims']}."
assert report([[_n]])["mean per reply"] == 0, "A reply whose claims all fail scores 0 and must stay in the mean. Filter on the rows, not on the score."
assert report([[]])["mean per reply"] is None, "With refusals only there is no mean. Keep the test for an empty list."
</script>
<div data-hint>A non-empty list counts as true. A score of 0 counts as false, so do not filter on the score.</div>
<div data-hint><code>rows</code> and <code>len(all_rows) - len(per_reply)</code></div>
</py-cell>

The same 34 replies give 0.84 (each refusal counted as 1), 0.73 (mean per reply), 0.66 (share of claims) or 0.43 (each refusal counted as 0). The highest treats every refusal as perfect. The lowest treats it as a lie. "Share of claims" gives a long reply more weight. We suggest the mean per reply, with the number of replies without claims beside it, and one definition that never changes.

### Ask a model

Now the version that you would run. Put the passages and the numbered claims into one prompt and ask for one verdict per claim. This is the core of it:

```text
Passages:
[1: incident-levels] SEV1: customers cannot open lockers in more than one city. SEV2: one city, …

Claims:
1. SEV2 incidents are related to lockers not being able to open in more than one city.

For each claim: do the passages say this? Use only the passages, not what you know.
Give one short reason, then a line "number: yes" or "number: no".
```

Asking for the reason first gives you something to read when you disagree. The code around the call has to survive a judge that skips a claim, or answers something else. Never fill a gap with a guess.

<py-cell id="d3-verdicts" title="Exercise · read the judge's verdicts" uses="handbook,rag_runs,faithful">
<script type="text/x-python" data-part="starter">
import re

def read_verdicts(text, count):
    """One True, False or None per claim. None: the judge gave no clear verdict on it."""
    found = {}
    for number, word in re.findall(r"^\s*(\d+)\s*[:.]\s*(yes|no)\b", text.lower(), re.M):
        found[int(number)] = ____
    return [____ for n in range(1, count + 1)]

# Three replies written by us. They stand in for a judge: no model was run.
clean = "The passage gives 72 hours.\n1: yes\nNo passage has a Settings page.\n2: no"
skipped = "1: yes\n3: no"
chatty = "All claims look fine to me!"
for text, count in ((clean, 2), (skipped, 3), (chatty, 2)):
    print(read_verdicts(text, count))
</script>
<script type="text/x-python" data-part="solution">
import re

def read_verdicts(text, count):
    """One True, False or None per claim. None: the judge gave no clear verdict on it."""
    found = {}
    for number, word in re.findall(r"^\s*(\d+)\s*[:.]\s*(yes|no)\b", text.lower(), re.M):
        found[int(number)] = word == "yes"
    return [found.get(n) for n in range(1, count + 1)]

# Three replies written by us. They stand in for a judge: no model was run.
clean = "The passage gives 72 hours.\n1: yes\nNo passage has a Settings page.\n2: no"
skipped = "1: yes\n3: no"
chatty = "All claims look fine to me!"
for text, count in ((clean, 2), (skipped, 3), (chatty, 2)):
    print(read_verdicts(text, count))
</script>
<script type="text/x-python" data-part="check">
assert read_verdicts("1: yes\n2: no", 2) == [True, False], f"Expected [True, False]. You returned {read_verdicts('1: yes' + chr(10) + '2: no', 2)}. Store whether the word is \"yes\"; the text \"no\" would count as true."
assert read_verdicts("1: yes\n3: no", 3) == [True, None, False], f"The judge skipped claim 2, so its place holds None: [True, None, False]. You returned {read_verdicts('1: yes' + chr(10) + '3: no', 3)}. Look the number up with found.get(n)."
assert read_verdicts("All fine!", 2) == [None, None], "No verdict lines: None for every claim. Never guess yes."
assert read_verdicts("2: No\n1: YES", 2) == [True, False], "The order of the lines must not matter."
</script>
<div data-hint><code>word</code> is the text "yes" or "no". Store a true or false value. For a missing number, a dictionary has a method that returns <code>None</code>.</div>
<div data-hint><code>word == "yes"</code> and <code>found.get(n)</code></div>
</py-cell>

Count the `None`s. If they are more than a few, repair the prompt or the format before you read any score. Then label 50 claims by hand, and run the comparison of the first exercise on the judge.

### What the splitter hides

We split at full stops. That is crude in three ways, and each has a repair:

- **Two facts in one sentence.** "It takes 4 minutes and the doors stay locked" is one claim for us. If one half is false, the whole is. A model can split it into two.
- **Lost references.** "They are lost after March." Who? The passages must supply the missing word, or the splitter must write it in: "Unused days are lost after March."
- **Splitting changes the number.** The same text is four claims as a list and one as a sentence. Compare systems only with the same splitter.

### At answer time

The same check can run before a reply is shown. An unsupported claim can be removed, sent back to the model once, or replaced by a refusal. Such a gate has costs. With a model as judge, users wait for one more call. Our checker would have stopped one of the six supported claims in HELD. And its misses reach users with your approval on them.

One compromise: code checks numbers before showing, and the rest is sampled and judged later. In [Citations](#/l/9-rag/citations) the model names the passage for each sentence, which makes the check easier.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| One passage at a time | No false combinations | Claims that need two passages fail |
| All passages at once | One call, combined claims pass | False combinations may pass |
| One call for all claims | Cheap | A judge may skip or blur claims in a long list |

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Faithfulness jumps after a prompt change | The model refuses more, and refusals count as 1 | Print the number of replies without claims |
| 100%, and users complain | Faithful to outdated or beside-the-point passages | Compare with the marks on test questions |
| Nothing is supported since Tuesday | The log holds passage ids, and the index was rebuilt | Log the text that was sent |

### Interview questions

**A reply has a faithfulness of 1.0. Is it correct?** Not necessarily. The passages can be outdated or beside the point, or the verifier can be wrong. In our recording 4 of the 19 wrong replies scored 1.0.

**Can a correct reply be unfaithful?** Yes, when the model answers from memory and happens to be right. For a RAG system that is still a fault: the user cannot check it, and next time the memory may be wrong.

**How do you trust the judge?** Label claims by hand, among them true ones that are not in the passages. Measure how many unsupported claims it catches and how many supported ones it lets through, on claims that were not used to write its prompt.
## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A reply makes 4 claims. 3 are supported by the passages. One is true, and in no passage. What is its faithfulness?

<div slot="answer">

3 ÷ 4 = 0.75. A true claim that the passages do not contain counts as unsupported. The check uses only the passages.

</div>
</recall-q>
<recall-q id="r2">

Name two ways in which a reply can have a faithfulness of 1.0 and still fail the user.

<div slot="answer">

The passage it repeats is outdated. Or the claim is true and does not answer the question. Also possible: the checker was fooled, because all the words were there and joined wrongly.

</div>
</recall-q>
<recall-q id="r3">

Why does a refusal get no score, and what do you report instead?

<div slot="answer">

It makes no claims, and 0 ÷ 0 has no value. Counting it as 1 rewards a system that always refuses, and counting it as 0 punishes honesty. Report the number of replies without claims beside the mean.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="es-ragas-paper,ragas-faithfulness-docs,min-factscore"></res-list>
