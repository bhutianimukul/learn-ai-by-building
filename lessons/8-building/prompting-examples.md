---
id: 8-building/prompting-examples
title: Prompting 2: examples
build: A sorting prompt with zero to eight solved examples, scored on 40 labelled inputs, then the same examples reordered, unbalanced and mislabelled, to see what a model takes from them.
minutes: 19
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["messages-list", "eval-basics", "next-token-prediction"]
widget: prompting-examples
sources:
  - Brown et al., Language Models are Few-Shot Learners (GPT-3) | https://arxiv.org/abs/2005.14165 | 2020-05-28
  - Zhao et al., Calibrate Before Use: Improving Few-Shot Performance of Language Models | https://arxiv.org/abs/2102.09690 | 2021-02-19
  - Lu et al., Fantastically Ordered Prompts and Where to Find Them | https://arxiv.org/abs/2104.08786 | 2021-04-18
  - Min et al., Rethinking the Role of Demonstrations | https://arxiv.org/abs/2202.12837 | 2022-02-25
  - Agarwal et al., Many-Shot In-Context Learning | https://arxiv.org/abs/2404.11018 | 2024-04-17
  - Cobbina and Zhou, Where to show Demos in Your Prompt | https://arxiv.org/abs/2507.22887 | 2025-07-30
  - Anthropic, Prompting best practices | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | opened 2026-12-25
  - OpenAI, Prompt engineering | https://developers.openai.com/api/docs/guides/prompt-engineering | opened 2026-12-25
  - OpenAI, Reasoning best practices | https://developers.openai.com/api/docs/guides/reasoning-best-practices | opened 2026-12-25
  - Google, Prompt design strategies (Gemini API) | https://ai.google.dev/gemini-api/docs/prompting-strategies | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - OpenAI, GPT-6 Luna | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - Hugging Face TB, SmolLM2-1.7B-Instruct model card | https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct | opened 2026-12-25
  - Honeycomb, All the Hard Stuff Nobody Talks About when Building Products with LLMs | https://www.honeycomb.io/blog/hard-stuff-nobody-talks-about-llm | 2023-05-26
  - Swiggy, Hermes V3: Building Swiggy's Conversational AI Analyst | https://medium.com/swiggy-bytes/hermes-v3-building-swiggys-conversational-ai-analyst-a41057a2279d | 2025-09-03
---

Some jobs are easier to show than to describe. So you put a few solved cases into the [[prompt]], ahead of the real input. That is [[few-shot prompting|few-shot-prompting]]. It often helps, and it also carries things you never meant to say: which answer came last, and which answer came most often. In this lesson you add examples to one prompt, score every version on 40 labelled inputs, and then change only the order, the balance and the labels of the examples.

### What runs on this page

- **The replies are a recording of a real model.** The makers of this site ran SmolLM2-1.7B-Instruct, a small open model with 1.7 billion [[weights]], on 25 December 2026, on rented GitHub Actions machines. Settings: always take the most likely next [[token]], at most 4 new tokens. It is far weaker than Claude or GPT.
- **There are two sets of inputs.** A main set of 40, which everything was chosen on, and a second set of 24 that was run once at the end. The two runs landed on machines with different processors (an AMD EPYC 9V74 and an AMD EPYC 7763). So this page compares prompts inside one set, and never a number of one set with a number of the other.
- **The scores are computed by your code**, from those recorded replies.
- **The stand-in cannot show any of this.** With no key, this site's `chat()` is answered by a few hundred lines of rules, which do not read examples.
- **With your own key**, one optional cell sends 20 of the inputs to a real vendor model. We had no key, so this page claims no result for Claude or GPT.

The job is the same on every request: read one commit subject (the first line of a commit message) and answer with one of four words. `fix` for a repaired mistake, `feat` for something new a user can do, `docs` for words written for people, `chore` for work no user sees.

## Predict

The prompt is one line: `Label each commit subject with one word: fix, feat, docs or chore.` Then the subject. On 40 subjects, ten of each kind, the model answered `feat` 31 times. It got 1 of the ten `docs` subjects right.

Now two solved examples go in front. One is a `fix`. One is a `feat`. Neither is `docs`.

<predict-q id="p-docs" kind="number" answer="9">

How many of the ten `docs` subjects does the model get right now?

<div slot="reveal">

**9 of 10**, without one `docs` example. (On these 40 subjects only: this run was not repeated on the second set.)

So the examples did not teach each label. They did not teach the form of a reply either: with no examples, all 40 replies were already one of the four words. They changed which word. The number of replies that said `feat` went from 31 to 14, and the number that said `docs` went from 1 to 13. That counts replies, right or wrong. Why, this recording cannot say. No run here tested a reason.

Add a `docs` and a `chore` example, and `docs` falls from 9 right to 2. We cannot explain that either. Examples move a model's answers in ways you did not choose, so you measure them.

</div>
</predict-q>

## Play

Every reply in this box is from the recording, on the main set of 40. The counts are computed from the replies in your browser.

<shot-lab id="lab"></shot-lab>

Two things to try:

1. Press **0**, **2**, **4** and **8** examples in turn. Watch **right**, and the bars that count what the model said.
2. Stay on **8**. One of the four labels is never said. Find it in the bars.

The player below shows one request being built, example by example, for the subject you picked. It stops twice to ask you a question. Answer both before you press the other buttons in the box above: they show the answers.

<flow-player flow="shots" input-from="#lab" title="One request, with more and more examples"></flow-player>

## The idea

An example is a solved case: an input, and the output you want for it. No examples is called [[zero-shot]]. A few is called few-shot.

Nothing in the model changes when it reads an example. No training happens and its weights stay as they were. The examples are text in the request, and the next request starts from nothing.

<catch-up id="next-token-prediction">

In this lesson: each recorded reply is the most likely next tokens after the whole list of messages, examples included. Change the list and the most likely reply can change.

</catch-up>

With a chat model, a natural place for an example is the conversation itself: an earlier `user` message with the input, and an `assistant` message with the answer, as if the model had already done the job correctly.

<catch-up id="messages-list">

In this lesson: a request with two examples carries five messages. Four are the examples, written by you, two of them in the assistant's name. The fifth is the real subject.

</catch-up>

<figure class="hand-note">
<svg viewBox="0 0 440 232" role="img" aria-label="A request with two examples drawn as a list of five messages: user, assistant, user, assistant, user. The first four are written by you. The model writes only the sixth.">
  <text x="12" y="26" font-size="17" class="soft">user</text>
  <text x="112" y="26" font-size="18">Commit: fix crash when cart…  Label:</text>
  <text x="12" y="56" font-size="17" class="soft">assistant</text>
  <text x="112" y="56" font-size="18">fix</text>
  <text x="12" y="86" font-size="17" class="soft">user</text>
  <text x="112" y="86" font-size="18">Commit: add apple pay…  Label:</text>
  <text x="12" y="116" font-size="17" class="soft">assistant</text>
  <text x="112" y="116" font-size="18">feat</text>
  <path class="ink" d="M100 8 Q92 62 100 122"/>
  <text x="300" y="72" font-size="16" class="soft">you wrote these four</text>
  <text x="12" y="156" font-size="17" class="soft">user</text>
  <text x="112" y="156" font-size="18">Commit: remove console logs  Label:</text>
  <text x="12" y="196" font-size="17" class="soft">assistant</text>
  <text x="112" y="196" font-size="20">?</text>
  <path class="ink hl" d="M106 204 Q130 210 150 203"/>
  <text x="160" y="198" font-size="16">the only part the model writes</text>
</svg>
</figure>

Here is what you saw in the box, with the labels of the examples taking turns:

| Examples | Right, of 40 |
|---|---|
| none | 15 |
| 2 | 25 |
| 4 | 26 |
| 8 | 25 |

Two examples were worth ten more correct answers. In this order, six more added nothing. (The two-example run exists for these 40 only.)

Then the player changed only the order of the eight: grouped by label, the two `chore` examples last. 25 became 33, and `chore` went from never said to said 8 times. A third order, with the two `fix` examples last, scored 30. One set of examples gave 25, 30 and 33.

Do not read "the last label wins" into that. In the first order the very last example is a `chore`, and `chore` was never said.

All of that was found while looking at these 40 subjects, so it could be an accident of the set. The three orders were therefore run once more, on the second set: 24 subjects nobody had looked at. Such a set is called a [[held-out set|held-out-set]].

<predict-q id="p-held" kind="choice">

On the 24 unseen subjects, did the order of the same eight examples still change the score?

- No: the three orders scored the same there
- <span data-correct>Yes: the order with chore last was the best one there too</span>
- Yes, but there it was the worst of the three

<div slot="reveal">

**Yes.** The three orders scored 15, 15 and 18 of 24, and `chore` last was the 18.

Read each set's three numbers on their own. The sets hold different subjects and ran on different machines, so a spread of 8 here and 3 there does not say the effect shrank. Order moved the score in both, and three orders cannot tell you by how much.

</div>
</predict-q>

Research on older models (see Go deeper) found that examples can carry three kinds of thing. You intend only the second:

1. **The shape of the exchange**: what a reply looks like, and what the possible answers are.
2. **The rule**: which inputs get which answer.
3. **Accidents of the list**: which answer is common in it, and where each answer sits.

Here the first was not needed: the instruction names the four words, and every reply was one of them with no examples at all. The third is what you just watched.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A common mistake, crossed out: more examples means better. The right version, with the recording's numbers: 2 examples 25, 4 examples 26, 8 examples 25. Same 8 reordered: 25, 30, 33.">
  <text x="10" y="30" font-size="21">more examples = better</text>
  <path class="ink no" d="M6 25 L236 18"/>
  <text x="246" y="30" font-size="17" class="soft">no</text>
  <text x="10" y="74" font-size="18">2 examples → 25</text>
  <text x="10" y="100" font-size="18">4 examples → 26</text>
  <text x="10" y="126" font-size="18">8 examples → 25</text>
  <path class="ink" d="M8 140 L210 140"/>
  <text x="10" y="170" font-size="18">same 8, reordered:</text>
  <text x="10" y="200" font-size="22">25 · 30 · 33</text>
  <path class="ink hl" d="M8 210 Q80 218 150 209"/>
  <text x="10" y="238" font-size="15" class="soft">one small model, 40 inputs</text>
</svg>
</figure>

You know examples from software: a table of cases in a test often says more than a paragraph of rules. The comparison stops at the third kind. A test table means the same in any row order. This list did not.

These are one small model's numbers, and yours will differ. The method carries over, and you build it now.

## Code along

Three steps. Replace each gap marked `____` and press **Run**. A gap left in gives `name '____' is not defined`. The recording is already loaded: `RUNS` holds the replies, `DEV` the 40 inputs with their labels, `EXAMPLES` the examples of each variant. A variant is one recorded prompt: `k0`, `k2`, `k4` and `k8` have that many examples.

### Step 1: put the examples into the conversation

Each example becomes two messages, in exactly the format of the real input, down to the line break. Google's guide for Gemini advises identical formats, and a difference would be one more thing you changed without meaning to.

<py-cell id="s1-build" title="Step 1 · build_messages" uses="example_runs">
<script type="text/x-python" data-part="starter">
def build_messages(instruction, examples, text):
    messages = []
    for subject, label in examples:
        messages.append({"role": "user", "content": f"Commit: {subject}\nLabel:"})
        messages.append(____)                      # the solved half, as a message: {"role": ..., "content": ...}
    messages.append({"role": "user", "content": f"Commit: {text}\nLabel:"})
    messages[0]["content"] = instruction + "\n\n" + messages[0]["content"]     # the instruction opens the first message
    return messages

for m in build_messages(INSTRUCTION, EXAMPLES["k2"], "remove console logs"):
    print(m["role"].ljust(9), repr(m["content"]))
</script>
<script type="text/x-python" data-part="solution">
def build_messages(instruction, examples, text):
    messages = []
    for subject, label in examples:
        messages.append({"role": "user", "content": f"Commit: {subject}\nLabel:"})
        messages.append({"role": "assistant", "content": label})                      # the solved half, as a message: {"role": ..., "content": ...}
    messages.append({"role": "user", "content": f"Commit: {text}\nLabel:"})
    messages[0]["content"] = instruction + "\n\n" + messages[0]["content"]     # the instruction opens the first message
    return messages

for m in build_messages(INSTRUCTION, EXAMPLES["k2"], "remove console logs"):
    print(m["role"].ljust(9), repr(m["content"]))
</script>
<script type="text/x-python" data-part="check">
_ex = [("fix the cart", "fix"), ("add a wishlist", "feat")]
_got = build_messages("Sort it.", _ex, "bump lodash")
assert isinstance(_got, list) and all(isinstance(m, dict) and set(m) == {"role", "content"} for m in _got), f"build_messages should return a list of messages, each a dictionary with exactly the keys role and content. You returned {_got!r}."
assert len(_got) == 5, f"Two examples and one real input make 5 messages: two per example, then the input. You returned {len(_got)}."
assert [m["role"] for m in _got] == ["user", "assistant", "user", "assistant", "user"], f"The roles must take turns, ending with user: the label of each example is said by the assistant. Your roles: {[m['role'] for m in _got]}."
assert _got[1]["content"] != "Label: fix", "The user message already ends with 'Label:'. The assistant message holds only the label itself, here 'fix', so that the model's own reply will be only a label too."
assert _got[1]["content"] == "fix" and _got[3]["content"] == "feat", f"The assistant message of an example holds its label and nothing else. Expected 'fix' and 'feat'. You have {_got[1]['content']!r} and {_got[3]['content']!r}."
assert _got[0]["content"] == "Sort it.\n\nCommit: fix the cart\nLabel:", f"The first message is the instruction, an empty line, then the first example's subject. You have {_got[0]['content']!r}."
assert _got[4]["content"] == "Commit: bump lodash\nLabel:", f"The last message is the real input, in the same format as the examples. You have {_got[4]['content']!r}."
assert build_messages("Sort it.", [], "bump lodash") == [{"role": "user", "content": "Sort it.\n\nCommit: bump lodash\nLabel:"}], "With no examples there is one message: the instruction, an empty line, and the input."
assert build_messages(INSTRUCTION, EXAMPLES["k8"], DEV[0]["text"]) == recorded_messages("k8", DEV[0]["text"]), "Your messages differ from the ones that were recorded for eight examples. Compare the output above with the pattern: user, assistant, user, assistant, and so on."
</script>
<div data-hint>A message is a dictionary with the keys <code>"role"</code> and <code>"content"</code>, and the solved half is said by the assistant. The errors <code>string indices must be integers</code> and <code>tuple indices must be integers</code> both mean that you appended something else: the bare <code>label</code>, or a pair in round brackets.</div>
<div data-hint>The line is <code>messages.append({"role": "assistant", "content": label})</code>.</div>
</py-cell>

You have just written words in the model's name, and nothing in the request marks them as yours. Experiment 2 below shows what wrong ones did.

### Step 2: read the label and keep score

<catch-up id="eval-basics">

In this lesson: the examples of the eval are the 40 commit subjects in `DEV`, the check is "the first word of the reply equals the label a person chose", and the pass rate is the count of right answers out of 40.

</catch-up>

The 40 inputs you score on are never used as examples: an input that is both could be answered by copying. And a pass rate alone hides what this lesson is about, so `score` also counts how often the model said each label.

<py-cell id="s2-score" title="Step 2 · read_label and score" uses="example_runs">
<script type="text/x-python" data-part="starter">
import re

def read_label(reply):
    words = re.findall(r"[a-z]+", reply.lower())     # runs of letters: "Chore\n" gives ["chore"]
    return ____                                      # the first word, or "" when there is none

def score(replies, items=DEV):
    wrong = []
    said = {name: 0 for name in LABELS + ["other"]}
    for item, reply in zip(items, replies):
        got = read_label(reply)
        said[got if got in LABELS else "other"] += 1
        if ____:                                     # this reply does not carry the item's label
            wrong.append({"text": item["text"], "label": item["label"], "got": got})
    return {"right": len(items) - len(wrong), "total": len(items), "wrong": wrong, "said": said}

for name in ["k0", "k2", "k4", "k8"]:
    result = score(RUNS[name])
    print(f"{name}  right {result['right']:2} of {result['total']}   said {result['said']}")
</script>
<script type="text/x-python" data-part="solution">
import re

def read_label(reply):
    words = re.findall(r"[a-z]+", reply.lower())     # runs of letters: "Chore\n" gives ["chore"]
    return words[0] if words else ""                 # the first word, or "" when there is none

def score(replies, items=DEV):
    wrong = []
    said = {name: 0 for name in LABELS + ["other"]}
    for item, reply in zip(items, replies):
        got = read_label(reply)
        said[got if got in LABELS else "other"] += 1
        if got != item["label"]:                     # this reply does not carry the item's label
            wrong.append({"text": item["text"], "label": item["label"], "got": got})
    return {"right": len(items) - len(wrong), "total": len(items), "wrong": wrong, "said": said}

for name in ["k0", "k2", "k4", "k8"]:
    result = score(RUNS[name])
    print(f"{name}  right {result['right']:2} of {result['total']}   said {result['said']}")
</script>
<script type="text/x-python" data-part="check">
assert read_label("fix") == "fix", f"read_label('fix') should be 'fix'. You returned {read_label('fix')!r}."
assert read_label("Chore\n") == "chore", f"read_label('Chore\\n') should be 'chore': lower case, first word. You returned {read_label('Chore' + chr(10))!r}. Return the first item of `words`, not the reply."
assert read_label("feat: add search") == "feat", "For a reply with several words, return only the first: words[0]."
try:
    read_label("")
except IndexError:
    raise AssertionError("read_label('') raised IndexError: an empty reply has no first word, so words[0] fails. Return words[0] if words else \"\".")
assert read_label("") == "" and read_label("42") == "", "A reply with no letters must give '' and not raise an error. `words[0] if words else \"\"` does that."
assert read_label("not a fix") == "not" and read_label("base image") == "base", f"read_label returns the first word, whatever it is. For 'not a fix' that is 'not', and you returned {read_label('not a fix')!r}. Do not search the reply for a label: a reply that starts with another word is a wrong answer, and score must see it."
_two = [{"text": "a", "label": "fix"}, {"text": "b", "label": "docs"}]
_r = score(["fix", "feat"], _two)
assert isinstance(_r, dict) and {"right", "total", "wrong", "said"} <= set(_r), "score should return the dictionary with right, total, wrong and said."
assert [w["text"] for w in _r["wrong"]] != ["a"], "Your `wrong` list holds the reply that was right and misses the one that was wrong: the test is the wrong way round. A reply is wrong when the label you read differs from the item's label: `got != item[\"label\"]`."
assert len(_r["wrong"]) != 2 or _r["wrong"][0]["text"] != "a", "A right answer landed in `wrong`. The test is `got != item[\"label\"]`: compare the label you read with the item's label."
assert [w["text"] for w in _r["wrong"]] == ["b"], f"Of the replies fix and feat for a fix and a docs subject, only the second is wrong. Your wrong list: {[w['text'] for w in _r['wrong']]}. The test is `got != item[\"label\"]`, with `got` and not the raw `reply`, which can be 'Chore' with a capital."
assert len(score(["feature"], [{"text": "c", "label": "feat"}])["wrong"]) == 1, "The reply 'feature' is not the label feat, but it is missing from your `wrong` list. Only the first word counts, and it must equal the label: `got != item[\"label\"]`, not a test with `in` or `startswith`."
assert score(["fix", "fix", "fix"], _two + [{"text": "c", "label": "fix"}])["right"] == 2, "For replies fix, fix, fix on labels fix, docs, fix, two are right. If you got 1, you returned the number of wrong answers. Right is len(items) - len(wrong)."
assert _r["right"] == 1, f"One of the two is right. You returned right = {_r['right']!r}. Right is everything that is not wrong: len(items) - len(wrong)."
assert score(["Chore"], [{"text": "c", "label": "chore"}])["right"] == 1, "The reply 'Chore' with a capital C must count as chore. Compare `got`, which read_label has lower-cased, not the raw `reply`."
assert score(RUNS["k0"][:4], DEV[:4])["total"] == 4 and score(RUNS["k0"][:4], DEV[:4])["right"] == 2, "score must work on any list of items, not only on 40. Use len(items), not a number."
assert [score(RUNS[n])["right"] for n in ["k0", "k2", "k4", "k8"]] == [15, 25, 26, 25], f"The four runs should score 15, 25, 26, 25. Yours: {[score(RUNS[n])['right'] for n in ['k0', 'k2', 'k4', 'k8']]}."
assert score(RUNS["k2"])["said"]["other"] == 1, "One reply to k2 is not a label at all ('base'). It should be counted under 'other'."
</script>
<div data-hint><code>words[0]</code> is the first word, but it fails on an empty list. <code>words[0] if words else ""</code> handles both.</div>
<div data-hint>A reply is wrong when <code>got != item["label"]</code>: compare the label you read, not the raw reply.</div>
</py-cell>

Read `said`, not only the score. With eight examples the model said `feat` 24 times and `chore` not once. A score of 25 does not tell you that a whole label is missing.

### Step 3: is a difference bigger than what order alone does?

You try a new set of examples and the score goes up by 5. Before you believe it, compare it with the noise: how far the score moves when nothing you care about has changed. You know one source of it already. The same examples in three orders scored 25, 30 and 33.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="A ruler from 25 to 33 marked order alone moved the score this far. A gain of 5 sits inside it and is marked not a result. A gain of 11 reaches past it and is marked worth a look.">
  <path class="ink" d="M20 60 L260 60 M20 52 L20 68 M260 52 L260 68"/>
  <text x="12" y="44" font-size="18">25</text>
  <text x="246" y="44" font-size="18">33</text>
  <text x="56" y="90" font-size="16" class="soft">order alone: 8 inputs</text>
  <path class="ink" d="M20 124 L170 124"/>
  <text x="178" y="130" font-size="17">+5: inside</text>
  <path class="ink hl" d="M20 164 L290 164"/>
  <text x="20" y="190" font-size="17">+11: past it. worth a look</text>
</svg>
</figure>

<py-cell id="s4-noise" title="Step 3 · order_noise and beyond_noise" uses="example_runs" needs="s2-score">
<script type="text/x-python" data-part="starter">
ORDERS = ["k8", "fix_last", "chore_last"]          # the same eight examples in three orders

def right(variant):
    return score(RUNS[variant])["right"]

def order_noise(variants=ORDERS):
    rights = [right(v) for v in variants]
    return ____                                    # the gap between the best order and the worst

def beyond_noise(a, b):
    """True when two variants differ by MORE than reordering alone moved the score.
    a and b are names such as "k8": compare their scores, right(a) and right(b)."""
    return ____

print("order alone moves the score by", order_noise())
for a, b in [("k0", "k8"), ("k8", "varied"), ("k0", "policy"), ("k8", "policy_k8")]:
    print(f"{a:7} {right(a):2}   {b:10} {right(b):2}   beyond the noise: {beyond_noise(a, b)}")
</script>
<script type="text/x-python" data-part="solution">
ORDERS = ["k8", "fix_last", "chore_last"]          # the same eight examples in three orders

def right(variant):
    return score(RUNS[variant])["right"]

def order_noise(variants=ORDERS):
    rights = [right(v) for v in variants]
    return max(rights) - min(rights)               # the gap between the best order and the worst

def beyond_noise(a, b):
    """True when two variants differ by MORE than reordering alone moved the score.
    a and b are names such as "k8": compare their scores, right(a) and right(b)."""
    return abs(right(a) - right(b)) > order_noise()

print("order alone moves the score by", order_noise())
for a, b in [("k0", "k8"), ("k8", "varied"), ("k0", "policy"), ("k8", "policy_k8")]:
    print(f"{a:7} {right(a):2}   {b:10} {right(b):2}   beyond the noise: {beyond_noise(a, b)}")
</script>
<script type="text/x-python" data-part="check">
assert order_noise() != 33, "order_noise returned the best score. It is the gap: max(rights) - min(rights)."
assert order_noise() == 8, f"The three orders score 25, 30 and 33, so the gap is 8. You returned {order_noise()!r}."
assert order_noise(["k8", "fix_last"]) == 5, "order_noise must use the variants it is given: for k8 and fix_last the gap is 5."
assert order_noise(["chore_last", "k8", "fix_last"]) == 8, f"For the scores 33, 25, 30 the gap is 8, and you returned {order_noise(['chore_last', 'k8', 'fix_last'])!r}. The best and the worst can sit anywhere in the list: use max(rights) - min(rights), not the last minus the first."
assert beyond_noise("policy_k8", "k8") is True, "policy_k8 scores 36 and k8 scores 25. A difference of 11 is more than 8, so this should be True."
assert beyond_noise("k8", "policy_k8") is True, "The order of the two arguments must not matter: 25 against 36 is the same difference as 36 against 25. Use abs(right(a) - right(b))."
assert beyond_noise("k8", "varied") is False, "varied scores 30 and k8 scores 25. A difference of 5 is inside the 8 that order alone produced, so this should be False."
assert beyond_noise("k8", "chore_last") is False, "k8 and chore_last differ by exactly 8, which IS the noise. Only a difference greater than it counts: use >, not >=."
_real_noise = order_noise
order_noise = lambda variants=None: 2
_follows = beyond_noise("fix_last", "k8")
order_noise = _real_noise
assert _follows is True, "beyond_noise must ask order_noise() for the noise, not use a number typed in. When the check swapped in a noise of 2, a difference of 5 was still not beyond it. Write abs(right(a) - right(b)) > order_noise()."
assert beyond_noise("k0", "k8") is True and beyond_noise("k0", "policy") is False, "k0 against k8 is 10 apart (True). k0 against policy is 1 apart (False)."
</script>
<div data-hint>The gap is <code>max(rights) - min(rights)</code>.</div>
<div data-hint><code>abs(right(a) - right(b)) > order_noise()</code>. <code>abs</code> makes the order of a and b irrelevant. If Python says <code>unsupported operand type(s) for -: 'str' and 'str'</code>, you subtracted the two names. Subtract their scores: <code>right(a) - right(b)</code>.</div>
</py-cell>

Read the four lines.

- **Examples against none, 15 and 25:** past the noise. On this model, examples helped.
- **A hand-picked set (`varied`), 30 against 25:** inside the noise. It may be better, but this measurement cannot show it. (Run on the 40 only.)
- **The rules in words alone (`policy`), 16 against 15:** four sentences that define the labels changed almost nothing.
- **Rules and examples together, 36:** the best score here, and past the noise against the examples alone.

On the 24 unseen subjects the same four prompts scored 8 (neither), 10 (rules), 15 (examples) and 19 (both): the same ranking. One story did not survive that second set, and Go deeper tells it: on the 40, the rules looked as if they only worked once the examples were there.

When two changes go into a prompt together, run each one alone before you give either the credit.

## Break it

<break-it id="b1">

**Experiment 1: every example has the same label.** A teammate collects eight examples from last week's bug-fix sprint. All eight are `fix`. Of the 40 inputs, ten are truly `fix`. With the balanced eight, the model said `fix` 11 times.

<predict-q id="b1-p" kind="number" answer="23" tolerance="3">

How many of the 40 replies say `fix` now?

</predict-q>

<py-cell id="b1-cell" uses="example_runs">
<script type="text/x-python" data-part="starter">
result = score(RUNS["fix8"])                     # the variant with eight fix examples
print("right", result["right"], "of 40      said", result["said"])
print()
for miss in result["wrong"]:
    if miss["got"] == "fix":
        print(f"  {miss['label']:6} answered fix:  {miss['text']}")
</script>
</py-cell>

<div slot="why">

**23**, where 10 are `fix`. That gap, said minus true, is the model's [[lean|label-bias]]: +13 towards `fix`. All ten real fixes were found, and 13 other subjects were called `fix` too, such as `tidy imports in payment module`. The score fell from 25 to 19. (Run on the 40 only.)

It did not answer `fix` to everything: it still said `feat` 14 times. And `chore` was never said, but that was so with the balanced eight too.

Nobody chooses eight `fix` examples on purpose. People take the examples at hand, and those come from one week, one team or one kind of customer.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: every example is labelled wrongly.** Take the eight balanced examples and shift each label by one: every `fix` is marked `feat`, every `feat` is marked `docs`, `docs` becomes `chore`, `chore` becomes `fix`. The format is perfect. All eight answers are false.

<predict-q id="b2-p" kind="choice">

With correct labels the score was 25, and with no examples 15. What is it now?

- About 25: the model ignores the labels and uses only the format
- <span data-correct>About 15: as bad as no examples</span>
- About 0: it follows the wrong labels faithfully

</predict-q>

<py-cell id="b2-cell" uses="example_runs">
<script type="text/x-python" data-part="starter">
for subject, label in EXAMPLES["rotated"]:
    print(f"  {label:6} {subject}")
print()
for variant in ["k0", "k8", "rotated"]:
    result = score(RUNS[variant])
    print(f"{variant:8} right {result['right']:2}   said {result['said']}")
</script>
</py-cell>

<div slot="why">

**15**, the same count as with no examples at all. It said `feat` 35 times and `fix` never, although ten of the subjects are fixes.

So on this model and these 40 subjects the labels mattered: correct ones gave 25, wrong ones 15. (Not repeated on the 24.) It did not follow the wrong rule faithfully either: all ten `feat` subjects were still labelled `feat`, not `docs`.

A paper from 2022 found the opposite on the models of its day: random labels "barely" hurt. Both are measurements of particular models. Either way, a wrong label in an example is a bug that no error message reports. Review examples the way you review test fixtures.

</div>
</break-it>

## In real models

The recording is one small model. What we expect to carry over to other models, from the papers in Go deeper and from what you measured:

- **Examples can change which answer is given, not only the form of a reply.** Here the replies were one label word even with no examples. Two examples cut `feat` from 31 replies to 14 (on the 40 only). No run here tested why.
- **More is not steadily better.** Past a few, each extra example costs tokens on every request and may add nothing. Four and eight scored 26 and 25 on the 40, and 15 and 15 on the 24.
- **The list has side effects.** Balance and order change the answers. How much depends on the model, so it is measured, not assumed.
- **Examples and instructions are not rivals.** Here neither the rules in words nor the examples alone reached what both reached, inside either set of inputs.
- **A change in examples is judged against the noise.** Reorder first, so you know how big the noise is.

<right-now checked="2026-12-25">

**What three vendors say about examples.** Each line is the vendor's own text, read on 25 December 2026. They do not agree. <claim-tag kind="documented"></claim-tag>

| Vendor page | What it says |
|---|---|
| Anthropic, prompting best practices | "Examples are one of the most reliable ways to steer Claude’s output format, tone, and structure." And: "Include 3–5 examples for best results." |
| Anthropic, same page, on which examples | "**Diverse:** Cover edge cases and vary enough that Claude doesn’t pick up unintended patterns." |
| Anthropic, same page, on layout | "Wrap examples in `<example>` tags (multiple examples in `<examples>` tags) so Claude can distinguish them from instructions." |
| Anthropic, same page, on models that think before they answer | "Multishot examples in your prompt shape how Claude approaches similar problems in its own thinking blocks." |
| OpenAI, prompt engineering | "The model implicitly "picks up" the pattern from those examples and applies it to a prompt. When providing examples, try to show a diverse range of possible inputs with the desired outputs." |
| OpenAI, reasoning best practices | "Reasoning models often don't need few-shot examples to produce good results, so try to write prompts without examples first." And: "Ensure that the examples align closely with your prompt instructions, as discrepancies between the two may produce poor results." |
| Google, prompt design strategies for Gemini | "We recommend to always include few-shot examples in your prompts." And: "if you include too many examples, the model may start to overfit the response to the examples." |

Two notes on reading this table. A reasoning model is one that writes out private working, often called thinking, before its answer. OpenAI's reasoning page names o3, o4-mini and GPT-4.1 as its examples, so it was written for models older than today's. And we found nothing on these pages about the order of the examples among themselves or the balance of their labels, and no number for how much examples help. (Google's page does say that the order of the parts of a prompt, the block of examples included, "can sometimes affect the response".) For those, the evidence is the research in Go deeper, and your own set. <claim-tag kind="not-public"></claim-tag>

Sources: [Anthropic: prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) · [OpenAI: prompt engineering](https://developers.openai.com/api/docs/guides/prompt-engineering) · [OpenAI: reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices) · [Google: prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies)

</right-now>

Notice where the vendors put the examples. Anthropic's page wraps them in tags inside the prompt. OpenAI's page puts them in the `developer` message, its name for the instructions an application sends. This lesson used earlier turns of the conversation. All three are in use. Go deeper has what we saw when we tried two of them on this small model.

### The same inputs on a real model

This cell is optional. It sends the first 20 of the 40 inputs, five of each label, with the examples of one variant, through `chat()`.

<right-now checked="2026-12-25">

**What this cell costs with a key.** It makes 20 requests to the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`. Both are listed at $0.10 per million input tokens and $0.50 per million output tokens. Each request may write at most 1,024 output tokens, thinking included. Allowing 500 input tokens a request, one run costs at most about $0.011 (our arithmetic: 20 × 500 × $0.10 and 20 × 1,024 × $0.50, per million), and usually far less. It is the only cell in this lesson that can spend money.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="Your key: one variant, 20 requests" uses="example_runs" llm>
<script type="text/x-python" data-part="starter">
variant = "k0"                                   # then try "k8", "fix8", "rotated", "policy_k8"

items = DEV[:20]                                 # the first 20 inputs, five of each label: 20 requests, never more
replies, answered_by = [], "nobody"
for item in items:
    try:
        reply = chat(recorded_messages(variant, item["text"]))
        replies.append(reply["text"])
        answered_by = reply["model"]
    except LLMError as e:                        # a failed call is a wrong answer, not a crash
        replies.append(f"error {e.kind}")

result = score(replies, items)
print("answered by:", answered_by)
print(f"{variant}  right {result['right']} of {result['total']}   said {result['said']}")
for miss in result["wrong"][:8]:
    print(f"   {miss['label']:6} got {miss['got']!r:10} {miss['text']}")
</script>
</py-cell>

Without a key the stand-in answers. It says what it is, 20 times, and scores 0 of 20 with every reply under `other`. That shows the scoring code working on something that is not doing the task, and nothing more.

With a key, start with `k0`. If a large model already gets 20 of 20 with no examples, then for this task the examples are a cost with no benefit, which is what OpenAI's page suggests you check first. Then try `fix8` and `rotated`, and see whether a large model is pulled the same way.

### Two teams, two ways to pick examples

Read the question on the second card before you open it.

<wild-card id="honeycomb-fixed-examples"></wild-card>

<wild-card id="swiggy-hermes-retrieved-examples" ask></wild-card>

**What to do with this as an engineer**

1. Build the labelled set first, and never use its inputs as examples.
2. Run with no examples. That number is the one to beat.
3. Add a few examples that cover every answer, in one identical format, with labels a second person has checked.
4. Reorder them at least three ways. The spread is your noise.
5. Count what the model says, not only how often it is right.
6. Keep an example only if the gain is past the noise. Each one is paid for on every request.

## Go deeper

### What each count did, label by label

The totals 15, 25, 26, 25 hide most of what happened.

<py-cell id="d1-labels" title="Right answers per label" uses="example_runs">
<script type="text/x-python" data-part="starter">
print("variant      fix feat docs chore   right")
for variant in ["k0", "k2", "k4", "k8", "fix_last", "chore_last", "varied", "policy", "policy_k8"]:
    hits = {name: 0 for name in LABELS}
    for item, reply in zip(DEV, RUNS[variant]):
        if read_label(reply) == item["label"]:
            hits[item["label"]] += 1
    print(f"{variant:11} {hits['fix']:4} {hits['feat']:4} {hits['docs']:4} {hits['chore']:5}   {sum(hits.values()):5}")
</script>
</py-cell>

**None to two: 15 to 25.** With no examples, all ten `feat` subjects were right, because nearly everything was called `feat`. Two examples broke that habit. `docs` went from 1 to 9. `chore` went from 0 to 1.

**Two to four: 25 to 26.** The total hardly moved and its parts moved a lot. `fix` went from 6 to 10 and `chore` from 1 to 4. `docs` fell from 9 to 2: seven `docs` subjects that were right are now called `feat`. The step added two examples, a `docs` one (`update readme with setup steps`) and a `chore` one (`bump stripe sdk to 14.2`), and the model got worse at `docs`. We do not have an explanation.

**Four to eight: 26 to 25.** `docs` recovered to 5. `chore` fell from 4 to 0.

A total that stands still while its parts swap places is common with examples. It is the reason `score` returns `said`, and the reason to print a table like this one before you trust a total.

**The best run** still fails four inputs, and all four are `chore` subjects called `feat`: `move tests next to source files`, `replace moment with date fns`, `add makefile targets for lint and test`, `convert cart service to typescript`. One of them begins with "add", as half of the `feat` subjects do. A next round of examples would aim at exactly these.

### Measure the lean

Experiment 1 gave you one lean: `fix` said 23 times where 10 are `fix`, so +13. This cell does the same subtraction for every label. There are ten subjects of each label, so a model with no preference says each label about ten times. Plus means said too often.

<py-cell id="s3-lean" title="Exercise · lean" uses="example_runs" needs="s2-score">
<script type="text/x-python" data-part="starter">
def lean(replies, items=DEV):
    """For each label: times the model said it, minus times it is the true label."""
    said = score(replies, items)["said"]
    return {name: said[name] - ____ for name in LABELS}

for variant in ["k8", "fix_last", "chore_last", "fix8"]:
    print(f"{variant:11} right {score(RUNS[variant])['right']:2}   lean {lean(RUNS[variant])}")
    print("            the labels of its examples, in order:", " ".join(label for _, label in EXAMPLES[variant]))
</script>
<script type="text/x-python" data-part="solution">
def lean(replies, items=DEV):
    """For each label: times the model said it, minus times it is the true label."""
    said = score(replies, items)["said"]
    return {name: said[name] - sum(item["label"] == name for item in items) for name in LABELS}

for variant in ["k8", "fix_last", "chore_last", "fix8"]:
    print(f"{variant:11} right {score(RUNS[variant])['right']:2}   lean {lean(RUNS[variant])}")
    print("            the labels of its examples, in order:", " ".join(label for _, label in EXAMPLES[variant]))
</script>
<script type="text/x-python" data-part="check">
_three = [{"text": "a", "label": "fix"}, {"text": "b", "label": "fix"}, {"text": "c", "label": "docs"}]
_l = lean(["fix", "feat", "feat"], _three)
assert isinstance(_l, dict) and set(_l) == set(LABELS), f"lean should return one number for each of the four labels. You returned {_l!r}."
assert _l != {"fix": -9, "feat": -8, "docs": -10, "chore": -10}, "You subtracted 10. That is right for the 40 inputs, and wrong for any other set. Count the true labels in `items`: sum(item[\"label\"] == name for item in items)."
assert _l["feat"] == 2, f"The model said feat twice and no item is feat, so the lean for feat is +2. You returned {_l['feat']}."
assert _l == {"fix": -1, "feat": 2, "docs": -1, "chore": 0}, f"For replies fix, feat, feat on items fix, fix, docs the lean is fix -1, feat +2, docs -1, chore 0. You returned {_l}. The sign is said minus true."
assert sum(lean(RUNS["k8"]).values()) == 0, "When every reply is a label, the four leans add up to 0."
assert lean(RUNS["fix8"]) == {"fix": 13, "feat": 4, "docs": -7, "chore": -10}, f"With eight fix examples the lean should be fix +13, feat +4, docs -7, chore -10. You returned {lean(RUNS['fix8'])}."
assert lean(RUNS["chore_last"])["chore"] == -2 and lean(RUNS["k8"])["chore"] == -10, "chore_last should lean -2 on chore, and k8 should lean -10."
</script>
<div data-hint>How many items truly have this label: <code>sum(item["label"] == name for item in items)</code>. Python counts <code>True</code> as 1.</div>
<div data-hint>If Python says <code>unsupported operand type(s) for -: 'int' and 'list'</code>, you subtracted a list. Subtract a count: wrap it in <code>sum(...)</code> or <code>len(...)</code>.</div>
</py-cell>

Three things to read in that output.

- **Balance.** `fix8` has eight `fix` examples, and `fix` leans +13.
- **Order.** `k8`, `fix_last` and `chore_last` are the same eight examples. The lean on `chore` goes from −10 (never said), to −5, to −2.
- **It is not a simple rule.** In `k8` the very last example is a `chore`, and `chore` is never said. Three orders are too few to read a rule from.

### Where the examples go

There are three common places for examples, and this lesson's recording uses only the first.

| Place | What it looks like |
|---|---|
| Earlier turns | A `user` message with the input and an `assistant` message with the answer, per example |
| Inside one message | The instruction, then the examples under a heading or inside tags, then the real input |
| The system or developer message | The same block, in the part of the request that holds your standing instructions |

Before the recording, we tried the first two on 40 other subjects, and a third layout that is plain text with no chat format: no `user` and `assistant` turns at all, only the lines of text. That first look ran in a desktop browser, not on the machine that made the recording, so do not set these numbers beside the ones above. With eight examples, earlier turns gave 24 of 40. One message with the examples under the heading `Examples:` gave 14 of 40, with 36 replies of `feat`. The plain text with no chat format gave 30 of 40, and one reply that was not a label.

One more layout failed outright. With the eight examples in one message that ended in `Label:`, the 1.7 billion weight model answered `Commit:` 39 times out of 40. It was continuing the list with a ninth example instead of answering. We think the cause is a format that reads like a document to continue: a message that looks like an unfinished list got the list finished. That is a guess from one run. The other one-message layout, under `Examples:`, gave only labels.

We chose the format by a rule written down beforehand: fewest replies that are not labels, then the higher score. That rule picked earlier turns. The plain-text layout scored higher on those 40 and lost on its one stray reply. A different rule would have picked a different format, which is a fair warning about any single number on this page.

Two smaller models of the same family were tried too, the ones this site can run in your browser, on the same 40 other subjects. With four examples, the 135 million weight chat model called every subject `fix` in one layout and wrote noise such as `snd2` in the other. Its sibling without chat training wrote stray words with no examples (26 of 40 replies were not labels). With four or eight examples whose labels took turns it answered `chore` 39 and 40 times of 40, and with eight `fix` examples it answered `fix` 40 times. Neither could do the task, so this page had nothing to teach with them.

### Fix the lean in code: calibration

If a prompt makes the model lean towards `feat`, you can measure that lean and subtract it. The method is from the 2021 paper by Zhao and co-authors that named the biases.

A model does not produce a label directly. It produces a score for every token it knows, and the reply starts with the highest. The recording kept, for four variants, the scores of the four label tokens. It also kept those four scores for one more request, in which the commit subject is the two characters `N/A`. That input says nothing. So whatever the model prefers for it comes from the model and the prompt, not from any commit: from the model's own habits, the instruction, the examples and their order.

The fix: subtract the `N/A` scores from each real input's scores, then take the highest.

<py-cell id="d2-calibrate" title="Exercise · subtract what the model prefers before it reads a commit" uses="example_runs">
<script type="text/x-python" data-part="starter">
def pick(scores):
    return LABELS[scores.index(max(scores))]            # the label with the highest score

def calibrated(scores, na):
    return pick(____)                                   # each score minus the N/A score of the same label

def right_from_scores(variant, calibrate):
    na = NA_SCORES[variant]
    got = [calibrated(s, na) if calibrate else pick(s) for s in SCORES[variant]]
    return sum(g == item["label"] for g, item in zip(got, DEV))

for variant in ["policy", "fix8", "k8", "policy_k8"]:
    print(f"{variant:10} N/A scores {NA_SCORES[variant]}   right {right_from_scores(variant, False)} -> {right_from_scores(variant, True)}")
</script>
<script type="text/x-python" data-part="solution">
def pick(scores):
    return LABELS[scores.index(max(scores))]            # the label with the highest score

def calibrated(scores, na):
    return pick([s - n for s, n in zip(scores, na)])    # each score minus the N/A score of the same label

def right_from_scores(variant, calibrate):
    na = NA_SCORES[variant]
    got = [calibrated(s, na) if calibrate else pick(s) for s in SCORES[variant]]
    return sum(g == item["label"] for g, item in zip(got, DEV))

for variant in ["policy", "fix8", "k8", "policy_k8"]:
    print(f"{variant:10} N/A scores {NA_SCORES[variant]}   right {right_from_scores(variant, False)} -> {right_from_scores(variant, True)}")
</script>
<script type="text/x-python" data-part="check">
assert calibrated([5.0, 6.0, 1.0, 1.0], [0.0, 3.0, 0.0, 0.0]) == "fix", "Scores 5, 6, 1, 1 with N/A scores 0, 3, 0, 0 become 5, 3, 1, 1, so the answer is fix. Subtract label by label: [s - n for s, n in zip(scores, na)]."
assert calibrated([5.0, 6.0, 1.0, 1.0], [0.0, 0.0, 0.0, 0.0]) == "feat", "With N/A scores of 0 nothing changes, so the answer is the plain highest: feat."
assert right_from_scores("k8", False) == 25, "Without calibration the scores give the same 25 as the replies for k8."
assert right_from_scores("policy", True) == 27, f"The policy prompt goes from 16 to 27 with calibration. You got {right_from_scores('policy', True)}."
assert [right_from_scores(v, True) for v in ["fix8", "k8", "policy_k8"]] == [27, 31, 34], f"Calibrated: fix8 27, k8 31, policy_k8 34. You got {[right_from_scores(v, True) for v in ['fix8', 'k8', 'policy_k8']]}."
</script>
<div data-hint><code>zip(scores, na)</code> pairs each score with the N/A score of the same label. Subtract inside a list comprehension.</div>
</py-cell>

Three of the four improve: 16 to 27, 19 to 27, 25 to 31. One gets worse: the best prompt goes from 36 to 34. Its replies leaned least of the four (`feat` +4, `chore` −4). Its `N/A` scores are not more level than the others', though: they span 3.95, against 2.64 for the rules alone and 3.64 for the eight examples. So "there was little to correct" is not what the numbers show, and we do not know why the correction cost it two answers.

Three cautions. We tried this after we had seen the replies, so it is an exploration, not a planned test. Scores of this kind are only available where the API or the model lets you read them, and a later lesson covers which do. And calibration changes the answer after the model has run. It does not make the prompt better.

### On subjects the prompt had never been scored on

We chose what to say in this lesson while looking at 40 subjects. A score on the inputs you looked at flatters whatever you chose. The cure is a held-out set: inputs kept aside and scored once, at the end.

The recording has one: 24 subjects written for another lesson as hard cases, six of each label, such as `npe in cart svc when coupon is null` and `fix broken link in contributing guide`, which is a `docs` change. Seven variants were run on it, once, after the statements about the 40 had been fixed in writing.

That run landed on a rented machine with a different processor (an AMD EPYC 7763; the 40 were run on an AMD EPYC 9V74). The model file, the library and the settings were the same, but we did not test whether the processor changes any reply. The subjects differ too, and so does their number. So a score on the 24 and a score on the 40 differ for at least three reasons at once, and no difference between them is an effect of anything. Compare variants inside one set. Then ask whether the same comparison, inside the other set, points the same way.

<py-cell id="d3-held" title="Exercise · the same comparison inside each set" uses="example_runs">
<script type="text/x-python" data-part="starter">
def gains(runs, items):
    """Right answers gained over no examples: by the rules in words, by eight examples, and by both."""
    r = {name: score(runs[name], items)["right"] for name in ["k0", "policy", "k8", "policy_k8"]}
    return {"words": r["policy"] - r["k0"], "examples": ____, "both": ____}

print("gains inside the 40:    ", gains(RUNS, DEV))
print("gains inside the 24 new:", gains(HELD_RUNS, HELD))
print()
for title, runs, items in [("the 40", RUNS, DEV), ("the 24 new, on another machine: read this block on its own", HELD_RUNS, HELD)]:
    print(title)                                  # one block per set, so no line sets a 40 beside a 24
    for name in HELD_RUNS:
        result = score(runs[name], items)
        print(f"  {name:10} {result['right']:2} of {result['total']}   said {result['said']}")
</script>
<script type="text/x-python" data-part="solution">
def gains(runs, items):
    """Right answers gained over no examples: by the rules in words, by eight examples, and by both."""
    r = {name: score(runs[name], items)["right"] for name in ["k0", "policy", "k8", "policy_k8"]}
    return {"words": r["policy"] - r["k0"], "examples": r["k8"] - r["k0"], "both": r["policy_k8"] - r["k0"]}

print("gains inside the 40:    ", gains(RUNS, DEV))
print("gains inside the 24 new:", gains(HELD_RUNS, HELD))
print()
for title, runs, items in [("the 40", RUNS, DEV), ("the 24 new, on another machine: read this block on its own", HELD_RUNS, HELD)]:
    print(title)                                  # one block per set, so no line sets a 40 beside a 24
    for name in HELD_RUNS:
        result = score(runs[name], items)
        print(f"  {name:10} {result['right']:2} of {result['total']}   said {result['said']}")
</script>
<script type="text/x-python" data-part="check">
_g = gains(RUNS, DEV)
assert isinstance(_g, dict) and set(_g) == {"words", "examples", "both"}, "gains should return a dictionary with the keys words, examples and both."
assert _g["examples"] != 25, "examples is a gain, not a score: subtract the score with no examples, r[\"k8\"] - r[\"k0\"]."
assert _g["both"] != 11, "both is measured from no examples, like the other two: r[\"policy_k8\"] - r[\"k0\"]. You measured it from the eight examples."
assert _g == {"words": 1, "examples": 10, "both": 21}, f"On the 40: words +1, examples +10, both +21. You returned {_g}."
assert gains(HELD_RUNS, HELD) == {"words": 2, "examples": 7, "both": 11}, f"On the 24 new subjects: words +2, examples +7, both +11. You returned {gains(HELD_RUNS, HELD)}."
</script>
<div data-hint>Each gain is that variant's score minus the score of <code>k0</code>. The examples alone are <code>k8</code>, and both together are <code>policy_k8</code>.</div>
</py-cell>

What pointed the same way inside both sets:

- **Examples against none.** Inside the 40: 15 with none, 25 with eight. Inside the 24: 8 with none, 15 with eight.
- **More examples did not help further.** Four and eight examples scored 26 and 25 inside the 40, and 15 and 15 inside the 24.
- **Order moves the score.** Inside the 24 the three orders gave 15, 15 and 18. `chore` last was the best order in both sets, and in the first order `chore` was never said in either.
- **The ranking** of none, words, examples and both.

What did not:

- **"Only together."** Inside the 40 the two gains were 1 and 10 and the joint gain 21. Inside the 24 they are 2 and 7 and the joint gain 11. A story built on the first set, that the rules need the examples in order to work, does not survive the second.
- **Which order is worst.** Inside the 40, the order with the labels taking turns was the lowest. Inside the 24 it ties with another.

What stays unknown is **the size of the order noise**. The three orders spread over 8 right answers inside the 40 and over 3 inside the 24. Those are two measurements on different subjects, different counts and different machines, from three orders each. They do not say the noise shrank. They say it was not zero either time.

Four of this lesson's experiments were not run on the 24 at all: two examples, eight `fix` examples, the hand-picked set and the wrong labels. Their numbers stand on the 40 alone.

### Choose examples for each request

A fixed list of examples has to serve every input. The alternative is to keep a large pool of solved cases and pick, for each request, the few that are most like the input. The second wild card above is a company doing this with a vector search, a search by meaning that a later module builds. The idea can be tried with something much simpler: count shared words.

<py-cell id="d4-nearest" title="Exercise · the k most similar examples" uses="example_runs">
<script type="text/x-python" data-part="starter">
POOL = list(dict.fromkeys(EXAMPLES["k8"] + EXAMPLES["varied"][2:] + EXAMPLES["fix8"][2:]))   # 19 solved cases, none twice

def shared(a, b):
    return len(set(a.lower().split()) & set(b.lower().split()))             # words the two subjects share

def nearest(text, pool, k):
    """The k pool examples that share the most words with `text`. Ties keep the pool's order."""
    ranked = sorted(pool, key=____, reverse=True)
    return ranked[:k]

for subject in ["fix typo in the readme", "add unit tests for the refund api"]:
    print(subject)
    for example in nearest(subject, POOL, 3):
        print("     ", example)
</script>
<script type="text/x-python" data-part="solution">
POOL = list(dict.fromkeys(EXAMPLES["k8"] + EXAMPLES["varied"][2:] + EXAMPLES["fix8"][2:]))   # 19 solved cases, none twice

def shared(a, b):
    return len(set(a.lower().split()) & set(b.lower().split()))             # words the two subjects share

def nearest(text, pool, k):
    """The k pool examples that share the most words with `text`. Ties keep the pool's order."""
    ranked = sorted(pool, key=lambda example: shared(text, example[0]), reverse=True)
    return ranked[:k]

for subject in ["fix typo in the readme", "add unit tests for the refund api"]:
    print(subject)
    for example in nearest(subject, POOL, 3):
        print("     ", example)
</script>
<script type="text/x-python" data-part="check">
_pool = [("bump react to 19", "chore"), ("fix typo in guide", "docs"), ("fix crash in cart", "fix")]
_n = nearest("fix typo in readme", _pool, 2)
assert isinstance(_n, list) and len(_n) == 2, f"nearest should return a list of k examples. You returned {_n!r}."
assert all(isinstance(e, tuple) and len(e) == 2 for e in _n), "Return the examples themselves, each a (subject, label) pair, not their scores."
assert _n[0] == ("fix typo in guide", "docs"), f"'fix typo in readme' shares three words with 'fix typo in guide', more than with any other. It should come first. You returned {_n}. The key compares `text` with the example's subject, which is example[0]."
assert _n == [("fix typo in guide", "docs"), ("fix crash in cart", "fix")], f"Second is 'fix crash in cart' with two shared words. You returned {_n}."
_long = [("fix typo", "docs"), ("fix typo in the old guide page", "docs")]
assert nearest("fix typo in readme", _long, 1) == [_long[1]], "Rank by the number of shared words and nothing else. 'fix typo in the old guide page' shares three words with the input and 'fix typo' shares two, so the longer one is nearer. Do not divide by the length of the subject."
_tie_a, _tie_z = ("alpha fix", "fix"), ("zeta fix", "fix")
assert nearest("fix it", [_tie_a, _tie_z], 2) == [_tie_a, _tie_z] and nearest("fix it", [_tie_z, _tie_a], 2) == [_tie_z, _tie_a], "Two examples that share the same number of words must stay in the pool's order. Yours were reordered, probably by the alphabet. Let the key return only the count, shared(text, example[0]): sorted() keeps ties in their original order, with reverse=True too."
assert nearest("fix typo in the readme", POOL, 1) == [("fix typo in contributing guide", "docs")], "On the real pool, the nearest example to 'fix typo in the readme' is the docs example about a typo."
</script>
<div data-hint>The key is a function of one example: <code>lambda example: shared(text, example[0])</code>. An example is a pair, so its subject is <code>example[0]</code>. The error <code>'tuple' object has no attribute 'lower'</code> means the whole pair was passed to <code>shared</code>.</div>
</py-cell>

Look at the first result. The subject `fix typo in the readme` starts with the word "fix", and the nearest example is a `docs` example about a typo: the right neighbour for a tricky case. A fixed list would need luck to contain it.

We did not run this through the model, so this page has no score for it. Treat it as a method to test, with two things to watch for. Similar examples often share a label, so the list for one request can be as lopsided as `fix8`. And the list is now different on every request, so the stable beginning of the prompt, which a later lesson uses to cut cost, gets shorter.

### What examples cost

Examples are sent again on every request. The recording counted the tokens of each request with the model's own [[tokenizer]], the code that cuts text into tokens.

<py-cell id="d5-cost" title="Tokens per request, and the bill for a million requests" uses="example_runs">
<script type="text/x-python" data-part="starter">
PRICE = 0.10                                      # dollars per million input tokens, the cheapest current models
for variant in ["k0", "k2", "k4", "k8", "policy", "policy_k8"]:
    tokens = TOKENS_IN[variant]
    print(f"{variant:10} {tokens:4} tokens in   {score(RUNS[variant])['right']:2} right   ${tokens * PRICE:6.2f} per million requests")
</script>
</py-cell>

Four examples take a request from 60 tokens to 156, and eight take it to 247, about four times as many, for the same one-word answer. At $0.10 per million input tokens a million requests cost $6.00 without examples and $24.70 with eight (our arithmetic). The prompt that scored best here is the longest, at 317 tokens.

At these sizes the money is small. It stops being small with long examples, such as whole documents with their summaries, or with hundreds of them. Two things then matter. Vendors bill input they have seen before at a lower rate, called prompt caching, so examples placed before the changing input are cheaper on repeat. OpenAI's guide says to put "examples and reference material you reuse before the user’s changing input." And a model with a different tokenizer will count differently: these counts are SmolLM2's, not Claude's or GPT's.

### What the papers measured

**GPT-3, 2020.** Few-shot is an older machine learning term. Its meaning for prompts was made familiar by Brown and 30 co-authors, in the paper that introduced GPT-3. Their definition: few-shot is "the setting where the model is given a few demonstrations of the task at inference time as conditioning", "but no weight updates are allowed". (Inference time is when a trained model is used. A demonstration is an example. The [[context window|context-window]] is the most text a model can work with in one request.) They ran each task three ways: few-shot, with "as many demonstrations as will fit into the model’s context window (typically 10 to 100)"; one-shot; and zero-shot, "where no demonstrations are allowed and only an instruction in natural language is given to the model". Their summary figure says "few-shot performance increases more rapidly" with model size than zero-shot does. The paper also reports cases with no gain: on one benchmark the three settings scored 88.3%, 89.7% and 88.6%, "showing no clear in-context learning".

That last phrase, [[in-context learning|in-context-learning]], is the research name for a model picking up a task from its prompt. The authors were careful about the word "learning". The terms, they wrote, "are intended to remain agnostic on the question of whether the model learns new tasks from scratch at inference time or simply recognizes patterns seen during training". Your Predict result, 9 of 10 `docs` right with no `docs` example, was at least not a label learned from its own examples. Whether the model recognised a task or learned one, this recording cannot say.

**Order and balance, 2021.** Zhao and four co-authors showed how fragile this was on GPT-3 and GPT-2: "the choice of prompt format, training examples, and even the order of the training examples can cause accuracy to vary from near chance to near state-of-the-art." They named three causes. Models were "biased towards outputting answers that are (1) frequent in the prompt (majority label bias), (2) towards the end of the prompt (recency bias), and (3) common in the pre-training data (common token bias)." Pre-training data is the text a model was trained on. The third fits what you saw with no examples: 31 answers of `feat`, before any example could have caused it.

Lu and four co-authors scored every order of the same few examples and found some orders near the best known result and others near a coin flip. Two of their findings matter in practice: the effect was "present across model sizes (even for the largest current models)", and "a given good permutation for one model is not transferable to another." So the order that scored 33 here is not a recipe.

**Do the labels even matter? 2022.** Min and six co-authors replaced the correct labels in the examples with random ones and found that this "barely hurts performance", across 12 models. What the examples supplied, they argued, was "(1) the label space, (2) the distribution of the input text, and (3) the overall format of the sequence." Experiment 2 here went the other way: wrong labels cost ten answers. The two differ in several ways at once. Their labels were random and ours were shifted in a fixed pattern, their models were not chat models, and ours is one model on 40 inputs. Their paper reports a drop of 0 to 5 percentage points for nearly all its models, and notes that the trend can depend on the dataset.

**Since then.** Those papers measured models of 2020 to 2022, several of them about the size of the one recorded here. Two later results, of which we read only the abstracts. With long context windows, Agarwal and 14 co-authors (2024) went to "hundreds or thousands of examples" and saw "significant performance gains", at a cost that "increases linearly". And Cobbina and Zhou (2025) moved one block of examples to different places in the prompt on ten open models and report that "Smaller models are most affected by this sensitivity, though even large models remain marginally affected on complex tasks."

We found no vendor measurement of order or balance effects on a current hosted model. <claim-tag kind="not-public"></claim-tag>

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| One answer is given far too often | The examples are lopsided, or the favoured answer sits last | Print `said` and `lean`. Count the labels in the examples. Reorder and run again |
| An answer is never given | No example has it, or the model avoids the word | `said` shows a zero. Add an example of it, then look at the word itself: a rare word such as `chore` may need a plainer name |
| The reply continues the list instead of answering | Examples and input sit in one block that reads like a document | Use earlier turns, or mark the examples off and state the question after them |
| Replies copy the wording of one example | Examples too alike, or too few | Vary the examples. Check new replies for long runs of words shared with an example |
| A new example made things worse | It changed the balance or the order as well as the content | Change one thing. Compare against the order noise |
| The score looks excellent | An input of the test set is also an example | Compare the two lists in code before every run |
| Score fine in testing, poor in production | Examples drawn from one week, team or customer | Compare the labels of the examples with the labels of real traffic |
| The model contradicts the instructions | An example breaks a rule the instructions state | Check every example against the instructions, in review |
| A model upgrade changed the answers | The best order and count belong to one model | Re-run the set on every model change, as for any prompt |

### In production

- **Examples are data, with an owner.** Keep them in a file under version control, with who labelled each one and when. A wrong label is a silent bug.
- **They age.** When the product changes, an example can become wrong without anyone editing it. Run the labelled set on a schedule, not only when the prompt changes.
- **Keep the test set and the examples apart, in code.** One assert that the two lists share no input prevents the most flattering bug in this lesson.
- **Count answers in production.** The share of each label over a day is cheap to log. A sudden move in it is the earliest sign of a lean.
- **Know when to stop adding.** With a few hundred labelled cases and a fixed list of answers, a small trained [[classifier]], a model whose only output is one of a fixed list of labels, is often cheaper and steadier than a long prompt. The lesson on problems that do not need an LLM trains one on 200 commit subjects.

### Harder exercises

1. Write `per_label(variant)`, which returns for each label how many of its ten subjects were right. Use it to find the variant with the best `chore` score and the one with the worst `docs` score among those with eight examples.
2. `beyond_noise` uses three orders. Write `agree(variants)`, which returns the inputs that every one of the three orders gets right, and the inputs that all three get wrong. How many inputs changed their answer with the order? Is that more or fewer than the 8 that the totals show, and why can it be more?
3. Change `lean` so that it also reports `other`. Which recorded variant has a reply that is not a label, and what would a production system do with that reply?
4. In the calibration cell, subtract the `N/A` scores of a different variant, for example calibrate `fix8` with the `N/A` scores of `k8`. What happens to the score, and what does that say about when the `N/A` request has to be repeated?
5. With your key: run `k0` in the optional cell. If the model is right on all 20, design three inputs on which you expect it to need an example, and say which label policy they test.
6. Extend `nearest` so that it never returns more than two examples with the same label. Why might that matter more than similarity?

### Interview questions

**What is few-shot prompting, and how is it different from fine-tuning?**
You put a few solved cases in the prompt, before the real input. Nothing in the model changes: no weights are updated, and the next request starts from nothing again. Fine-tuning changes the weights with many examples, once, ahead of time. Few-shot costs tokens on every request. Fine-tuning costs a training run and a model to look after.

**Your classifier prompt has six examples and predicts one label far too often. Where do you look?**
At the examples before the model. Count the labels in them, and look at which label comes last. Then count the predicted labels on a labelled set and compare with the true counts. Fix the balance or the order, change one thing, and score the whole set again.

**A teammate reordered the examples and the score moved four percentage points on 50 inputs. Is the new order better?**
Not on that evidence. Four percentage points on 50 is two inputs. Score several orders to see how far the score moves by order alone, and treat a difference inside that spread as noise. Then check a held-out set.

**When would you not add examples?**
When a prompt without them already passes the set. When the model is a reasoning model and its vendor says to try without first. When the replies start to copy an example's wording or its label. And when cost matters: examples are paid for on every request.

**You have 2,000 labelled examples. What are your options?**
A fixed handful in the prompt. A handful chosen for each request by similarity to the input. Hundreds in a long context, if the price allows. Or a small trained classifier, which for a fixed list of labels may beat all three. Measure them on the same held-out set.

**How do you choose which examples go in?**
Cover every answer and the awkward cases, keep the format of every example identical to the real input, keep the labels in line with the instructions, have a second person check the labels, and never use an input from the test set.

**Two changes went into a prompt together, new instructions and new examples, and the score rose. Who gets the credit?**
Nobody yet. Run each change alone. In this lesson the rules in words alone scored 16, the examples alone 25, and both 36, against 15 for neither. On those 40 inputs the pair did more than its parts. On 24 held-out inputs the two gains roughly added up. So the ranking was stable and the story about why was not, which is the usual reason to hold a set back.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="the shape of the exchange, the rule, and accidents of the list: balance and order">

The examples in a prompt can carry three kinds of thing. Name them, say which one you intended, and say which one the recorded model did not need.

<div slot="answer">

The shape of the exchange (what a reply looks like and what the possible answers are), the rule (which input gets which answer), and accidents of the list (which answer is most common in it and where each one sits). You intended the rule. The recorded model did not need the shape: with no examples every reply was already one of the four words.

</div>
</recall-q>
<recall-q id="r2">

The same eight examples were sent in three orders. What happened to the score, and what do you do with that number afterwards?

<div slot="answer">

On the main 40 the score was 25, 30 and 33: order alone moved it by 8. That spread is the noise on that set. A later change to the examples counts as a gain only if it moves the score by more than that, so 30 for a hand-picked set against 25 was not a result, and 36 for words plus examples was. On the 24 held-out subjects order moved the score too (15, 15, 18).

</div>
</recall-q>
<recall-q id="r3">

A prompt's score is fine, but you suspect the examples are steering the answers. What two things do you print, and what did they show when all eight examples were `fix`?

<div slot="answer">

How often the model said each label, and the lean: said minus true, per label. With eight `fix` examples the model said `fix` 23 times where 10 were `fix`, a lean of +13. It never said `chore`, but it did not with the balanced eight either, so that part is not the work of the lopsided list.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="gpt3-paper,zhao-calibrate-before-use,lu-fantastically-ordered-prompts,min-rethinking-demonstrations,agarwal-many-shot-icl,cobbina-demo-position,anthropic-prompting-best-practices,openai-prompt-engineering-guide,openai-reasoning-best-practices,gemini-prompting-strategies,honeycomb-hard-stuff-post,swiggy-hermes-v3-post,smollm2-1-7b-instruct-card"></res-list>
