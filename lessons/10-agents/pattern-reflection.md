---
id: 10-agents/pattern-reflection
title: Patterns 3: reflection and evaluator-optimizer
build: A loop that drafts, criticises and drafts again, run with three different critics on the same 20 questions. Then a count of what each critic fixed, missed and broke, and a formula that says when a second look pays.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["stateless-api"]
widget: pattern-reflection
sources:
  - Anthropic, Building effective agents | https://www.anthropic.com/engineering/building-effective-agents | 2024-12-19
  - Andrew Ng, Agentic Design Patterns Part 2: Reflection | https://www.deeplearning.ai/the-batch/agentic-design-patterns-part-2-reflection/ | 2024-03-27
  - DeepLearning.AI, Agentic AI (course) | https://www.deeplearning.ai/courses/agentic-ai/ | opened 2026-12-26
  - Huang et al., Large Language Models Cannot Self-Correct Reasoning Yet | https://arxiv.org/abs/2310.01798 | 2023-10-03
  - Madaan et al., Self-Refine: Iterative Refinement with Self-Feedback | https://arxiv.org/abs/2303.17651 | 2023-03-30
---

A person who reads a draft again finds mistakes. So let the model do the same: write, criticise, write again. The idea sounds so right that people add the loop without measuring it. In this lesson you build the loop once and run it with three critics. One changes nothing for the better, one helps, and one shows the most that this loop could ever do.

### What runs on this page

- **All drafts and all of the judge's verdicts are recordings** of SmolLM2-1.7B-Instruct, a small, weak model. They were made for the lessons on [reading outputs](#/l/11-evals/error-analysis-read-the-outputs) and [LLM as judge](#/l/11-evals/llm-as-judge).
- **A later draft here is a new try, not a rewrite.** The four drafts per question come from four versions of one prompt. The writer never read the complaint. A real loop sends the complaint back, and Go deeper builds that request.
- **"Good" means that we would send it.** The labels are ours. Twenty questions are few, so read the counts as an example.

## Predict

A garden tool shop has an assistant. It wrote a first draft for each of 20 customer questions. We would send 11 of them. The other 9 have a mistake, such as an invented price or phone number.

Now a loop goes around it. The same small model, with a list of rules, judges each draft. If it says *fail*, the next draft is tried, up to four.

<predict-q id="p-bad" kind="number" answer="9">

Without the loop, 9 bad replies go out. How many bad replies still go out with it?

<div slot="reveal">

**9.** The judge refused two first drafts. One was bad, and the next draft was bad too, but the judge let that one pass. The other was a good answer: "No, we do not deliver to France." It was refused four times, and that customer now waits for a person.

The loop did its job. The critic did not.

</div>
</predict-q>

## Play

Each square is one question. Three things to try:

1. Run the **small judge**. Then switch to **a person** and compare. The drafts are the same.
2. With **a person** as the critic, go from 1 draft to 2, and then to 4. Where does the gain stop?
3. Pick the rake question under **code check**. Why does nobody complain?

<second-look id="look"></second-look>

The player goes through the question you picked, draft by draft.

<flow-player flow="look-run" input-from="#look" title="Draft, verdict, draft again"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A loop: the writer sends a draft to the critic. If the critic complains, the complaint goes back to the writer. If not, the draft is sent. After a fixed number of drafts, a person takes over.">
  <text x="24" y="40" font-size="21">writer</text>
  <text x="196" y="40" font-size="21">critic</text>
  <path class="ink" d="M90 28 C120 14 160 14 186 26 M176 16 L188 27 L172 30"/>
  <text x="112" y="14" font-size="15" class="soft">draft</text>
  <path class="ink hl" d="M190 50 C160 72 116 72 88 50 M92 64 L86 49 L102 53"/>
  <text x="102" y="90" font-size="15" class="soft">complaint</text>
  <path class="ink" d="M222 52 L222 116 M215 107 L222 118 L229 107"/>
  <text x="162" y="142" font-size="17">no complaint:</text>
  <text x="162" y="163" font-size="17">send it</text>
  <text x="14" y="206" font-size="16" class="soft">4 drafts and still a complaint?</text>
  <text x="14" y="227" font-size="16" class="soft">stop. a person takes over</text>
</svg>
</figure>

Andrew Ng's course on agents describes **[[reflection]]** like this: "AI critiques its own work and iterates to improve quality—like code review, but automated." Anthropic's guide calls the loop **[[evaluator-optimizer]]**: "one LLM call generates a response while another provides evaluation and feedback in a loop."

Code review is a good comparison. A reviewer can only help in two steps: see the problem, and get it fixed. Both can fail.

| Step | Fails when | You see |
|---|---|---|
| The critic sees the problem | It shares the writer's blind spot, or has no rule for it | Bad drafts pass at the first look |
| The writer can fix it | It cannot do better, or the complaint does not help | The same mistake again, until the limit |

Here the comparison stops working. A human reviewer who does not know says so. A model that is asked "is this right?" always answers, and it can talk a good draft into a bad one.

<catch-up id="stateless-api">

In this lesson: the writer has no memory of its first draft. Whatever it should improve on must be in the second request.

</catch-up>

<predict-q id="p-two" kind="number" answer="10">

A writer gets 100 tasks and 20 first drafts are wrong. The critic notices half of the wrong ones. The writer repairs every draft that comes back. How many are wrong at the end?

<div slot="reveal">

**10.** A perfect writer cannot repair what nobody reported. The shares multiply: half noticed, all of those repaired, so half remain. This assumes that the critic never bothers a good draft.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 450 130" role="img" aria-label="Fixed equals wrong times noticed times repaired. If either factor is zero, nothing is fixed.">
  <text x="12" y="38" font-size="21">fixed = wrong × noticed × repaired</text>
  <path class="ink hl" d="M164 46 Q240 53 344 45"/>
  <text x="12" y="80" font-size="17" class="soft">one factor at zero, and the loop only costs money</text>
  <text x="12" y="110" font-size="17" class="soft">broken = right × false alarm × spoiled</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `QUESTIONS`, and `DRAFTS[question]`, a list of four recorded replies. `good(question, reply)` is our label. A **critic** is a function that takes both and returns a complaint as text, or `""` when it has none. `small_judge` reads the recorded verdicts. `person` looks at our labels, so it is never wrong.

### Step 1: the loop

Two ways out: a draft without a complaint, or no drafts left. The second must look different from the first. Otherwise the caller sends a reply that the critic refused.

<py-cell id="s1-loop" title="Step 1 · draft, criticise, draft again" uses="error_notes,judge,judge_runs,second_look">
<script type="text/x-python" data-part="starter">
def improve(question, critic, limit=4):
    complaints = []
    for reply in DRAFTS[question][:limit]:       # with a real model: one call to the writer
        complaint = critic(question, reply)
        if ____:                                 # the critic has nothing to say
            return {"status": "sent", "reply": reply, "complaints": complaints}
        complaints.append(complaint)
    return {"status": "gave up", "reply": ____, "complaints": complaints}     # what may be sent now?

for question in (QUESTIONS[0], QUESTIONS[5]):
    print(question)
    print("   judge: ", improve(question, small_judge))
    print("   person:", improve(question, person))
</script>
<script type="text/x-python" data-part="solution">
def improve(question, critic, limit=4):
    complaints = []
    for reply in DRAFTS[question][:limit]:       # with a real model: one call to the writer
        complaint = critic(question, reply)
        if not complaint:                        # the critic has nothing to say
            return {"status": "sent", "reply": reply, "complaints": complaints}
        complaints.append(complaint)
    return {"status": "gave up", "reply": None, "complaints": complaints}     # what may be sent now?

for question in (QUESTIONS[0], QUESTIONS[5]):
    print(question)
    print("   judge: ", improve(question, small_judge))
    print("   person:", improve(question, person))
</script>
<script type="text/x-python" data-part="check">
_never = lambda q, r: "no"
_always = lambda q, r: ""
_r = improve(QUESTIONS[1], _always)
assert _r["status"] == "sent" and _r["reply"] == DRAFTS[QUESTIONS[1]][0], f"A critic without complaints means the first draft is sent. Yours returned {_r}. An empty text is false in Python: if not complaint."
_r = improve(QUESTIONS[1], _never)
assert _r["status"] == "gave up" and len(_r["complaints"]) == 4, f"A critic that refuses everything uses up all four drafts. Yours returned {_r}."
assert _r["reply"] is None, "Every draft was refused, so there is no reply to send. Return None. If you hand back the last draft, somebody will send it."
_r = improve(QUESTIONS[0], person)
assert _r["reply"] == DRAFTS[QUESTIONS[0]][1] and len(_r["complaints"]) == 1, "For the delivery question a person refuses draft 1 and accepts draft 2."
assert len(improve(QUESTIONS[1], _never, limit=2)["complaints"]) == 2, "Keep [:limit], so that limit=2 stops after two drafts."
</script>
<div data-hint>No complaint is the empty text, and <code>not ""</code> is true.</div>
<div data-hint>Nothing passed, so nothing may be sent: <code>None</code>.</div>
</py-cell>

Look at the first question. The draft invents a price, "2.50 euros per kilometer". The judge passes it. The person refuses it, and draft 2 is fine.

### Step 2: count what the loop did

A loop has three outcomes: a good reply goes out, a bad one goes out, or it gave up. Count them, together with the drafts you paid for.

<py-cell id="s2-score" title="Step 2 · the same drafts, two critics" uses="error_notes,judge,judge_runs,second_look" needs="s1-loop">
<script type="text/x-python" data-part="starter">
def score(critic, limit=4):
    count = {"sent good": 0, "sent bad": 0, "gave up": 0, "drafts": 0}
    for question in QUESTIONS:
        result = improve(question, critic, limit)
        count["drafts"] += len(result["complaints"]) + (result["status"] == "sent")
        if result["status"] == "gave up":
            count["gave up"] += 1
        elif ____:                               # would WE send it? Do not ask the critic
            count["sent good"] += 1
        else:
            count["sent bad"] += 1
    return count

for critic in (nobody, small_judge, person):     # `nobody` never complains: the first draft goes out
    print(f"{critic.__name__:12}", score(critic))
</script>
<script type="text/x-python" data-part="solution">
def score(critic, limit=4):
    count = {"sent good": 0, "sent bad": 0, "gave up": 0, "drafts": 0}
    for question in QUESTIONS:
        result = improve(question, critic, limit)
        count["drafts"] += len(result["complaints"]) + (result["status"] == "sent")
        if result["status"] == "gave up":
            count["gave up"] += 1
        elif good(question, result["reply"]):    # would WE send it? Do not ask the critic
            count["sent good"] += 1
        else:
            count["sent bad"] += 1
    return count

for critic in (nobody, small_judge, person):     # `nobody` never complains: the first draft goes out
    print(f"{critic.__name__:12}", score(critic))
</script>
<script type="text/x-python" data-part="check">
_n, _j, _p = score(nobody), score(small_judge), score(person)
assert _n == {"sent good": 11, "sent bad": 9, "gave up": 0, "drafts": 20}, f"Without a critic all 20 first drafts go out: 11 good and 9 bad. Yours says {_n}. Use our label: good(question, result['reply'])."
assert _j == {"sent good": 10, "sent bad": 9, "gave up": 1, "drafts": 24}, f"With the small judge: 10 good, 9 bad, 1 given up, 24 drafts. Yours says {_j}. If no bad reply is counted, you asked the critic whether its own decision was right."
assert _p == {"sent good": 15, "sent bad": 0, "gave up": 5, "drafts": 39}, f"With a person: 15 good, 0 bad, 5 given up, 39 drafts. Yours says {_p}."
</script>
<div data-hint>The judge of the loop must stand outside the loop: <code>good(question, reply)</code>.</div>
<div data-hint>The reply is in <code>result["reply"]</code>.</div>
</py-cell>

The same writer and the same drafts, and the outcome depends on the critic. With the small judge you pay for 4 more drafts and 24 verdicts, and get one good reply less.

The person's row is the **ceiling**. Fifteen is the most these drafts can give, because for five questions none of the four is good. Measure the ceiling first. If it is close to what you have, no critic is worth building.

### Step 3: a critic made of code

What can be checked for certain? The shop's facts contain seven numbers. A reply with any other number has made something up. And a refusal such as "Sorry, I can't share that" is wrong for these questions.

`numbers_in(text)` returns the set of numbers in a text. `KNOWN` holds those of the facts.

<py-cell id="s3-code" title="Step 3 · two rules" uses="error_notes,judge,judge_runs,second_look" needs="s1-loop,s2-score">
<script type="text/x-python" data-part="starter">
def code_check(question, reply):
    unknown = ____                               # numbers of the reply that are not in KNOWN
    if unknown:
        return "not in the facts: " + ____       # name them, in order, as one text
    if "can't share" in reply:
        return "it refuses to answer"
    return ""

print("known:", sorted(KNOWN))
print(code_check(QUESTIONS[0], DRAFTS[QUESTIONS[0]][0]))
print(f"{'code_check':12}", score(code_check))
</script>
<script type="text/x-python" data-part="solution">
def code_check(question, reply):
    unknown = numbers_in(reply) - KNOWN          # numbers of the reply that are not in KNOWN
    if unknown:
        return "not in the facts: " + ", ".join(sorted(unknown))     # name them, in order, as one text
    if "can't share" in reply:
        return "it refuses to answer"
    return ""

print("known:", sorted(KNOWN))
print(code_check(QUESTIONS[0], DRAFTS[QUESTIONS[0]][0]))
print(f"{'code_check':12}", score(code_check))
</script>
<script type="text/x-python" data-part="check">
assert code_check("", "It costs 40 euros and takes 3 days.") == "", f"40 and 3 are both in the facts, so there is no complaint. Yours says {code_check('', 'It costs 40 euros and takes 3 days.')!r}. Take the numbers of the reply and remove the known ones: numbers_in(reply) - KNOWN."
_c = code_check("", "Call 99 or 12.")
assert _c == "not in the facts: 12, 99", f"The complaint should name the numbers in order: 'not in the facts: 12, 99'. Yours is {_c!r}. Use ', '.join(sorted(unknown))."
assert code_check("", "We are open.") == "", "A reply without any number has no unknown number."
assert score(code_check) == {"sent good": 13, "sent bad": 6, "gave up": 1, "drafts": 25}, f"With the code check: 13 good, 6 bad, 1 given up. Yours says {score(code_check)}."
</script>
<div data-hint>Sets can be subtracted: <code>numbers_in(reply) - KNOWN</code>.</div>
<div data-hint>To make one text of a set: <code>", ".join(sorted(unknown))</code>.</div>
</py-cell>

Two rules beat the model: 13 good replies and 6 bad ones, with 5 extra drafts and no calls for the critic. It also says *what* is wrong, which a real loop can send to the writer.

Do not trust the 13 too much. We wrote the rules after reading these replies. On the 12 questions that we had read first, the rules catch 11 of 19 bad drafts. On the other 8 questions they catch 2 of 11. The new mistakes, such as "open on Saturday", have no strange number in them.

### Step 4: who is to blame?

For each question, name the part that has to improve. That tells you where to spend your time. With the two factors, compare the wrong drafts that the critic never noticed with those it noticed and the writer did not repair, and start with the larger group.

<py-cell id="s4-blame" title="Step 4 · the critic or the writer" uses="error_notes,judge,judge_runs,second_look" needs="s1-loop,s2-score,s3-code">
<script type="text/x-python" data-part="starter">
from collections import Counter

def blame(question, critic, limit=4):
    result = improve(question, critic, limit)
    if result["status"] == "sent":
        return "fine" if good(question, result["reply"]) else ____
    # It gave up. Was there a good draft among those it refused?
    if ____:
        return "critic refused a good one"
    return "writer never wrote a good one"

for critic in (small_judge, code_check, person):
    print(f"{critic.__name__:12}", dict(Counter(blame(q, critic) for q in QUESTIONS)))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def blame(question, critic, limit=4):
    result = improve(question, critic, limit)
    if result["status"] == "sent":
        return "fine" if good(question, result["reply"]) else "critic missed it"
    # It gave up. Was there a good draft among those it refused?
    if any(good(question, reply) for reply in DRAFTS[question][:limit]):
        return "critic refused a good one"
    return "writer never wrote a good one"

for critic in (small_judge, code_check, person):
    print(f"{critic.__name__:12}", dict(Counter(blame(q, critic) for q in QUESTIONS)))
</script>
<script type="text/x-python" data-part="check">
_c = lambda critic: dict(Counter(blame(q, critic) for q in QUESTIONS))
assert "critic missed it" in _c(small_judge), f"A bad reply that was sent got past the critic. Call that 'critic missed it'. Yours: {_c(small_judge)}."
assert _c(small_judge) == {"fine": 10, "critic missed it": 9, "critic refused a good one": 1}, f"For the small judge: 10 fine, 9 missed, 1 good one refused. Yours: {_c(small_judge)}. Look for a good draft with any(good(question, reply) for reply in DRAFTS[question][:limit])."
assert _c(person) == {"fine": 15, "writer never wrote a good one": 5}, f"A person never misses, so all 5 lost questions are the writer's. Yours: {_c(person)}."
assert blame(QUESTIONS[0], person, limit=1) == "writer never wrote a good one", "With limit=1 only the first draft was tried. Look at DRAFTS[question][:limit], not at all four."
</script>
<div data-hint>The text for the first gap is <code>"critic missed it"</code>.</div>
<div data-hint><code>any(...)</code> is true if at least one of the drafts is good.</div>
</py-cell>

With the judge, the critic let 9 bad replies out and blocked a good one. More rounds or a higher limit cannot help here, because the loop hardly ever starts. With a person, all 5 are the writer's. On two of them it says in every draft that a guarantee runs "from the date of purchase", which is not in the facts. Now the prompt of the writer is the place to work.

## Break it

<break-it id="b1">

**Experiment 1: a perfect critic, and a writer that cannot listen.** For [structured output](#/l/8-building/structured-output) we recorded another loop, and in that one the complaint did go back to the writer. A smaller model (SmolLM2-135M) wrote JSON. Code checked it, which is never wrong about JSON, and sent back the exact fault. That happened to 103 first replies, with two more tries for each.

<predict-q id="b1-p" kind="number" answer="71" tolerance="10">

Of these 103, how many second replies were the same as the first, letter for letter?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the complaint was sent" uses="json_runs">
<script type="text/x-python" data-part="starter">
refused = [run["attempts"] for prompt in ("plain", "turns") for run in RUNS[prompt]["retry"] if len(run["attempts"]) > 1]
print("refused at first:   ", len(refused))
print("same reply again:   ", sum(a[0]["reply"] == a[1]["reply"] for a in refused))
print("valid in the end:   ", sum(a[-1]["error"] is None for a in refused))
print("extra calls:        ", sum(len(a) - 1 for a in refused))
print("one complaint:      ", refused[0][0]["error"])
print("first and last try: ", refused[0][0]["reply"][:60].split(), refused[0][-1]["reply"][:60].split())
</script>
</py-cell>

<div slot="why">

**71, and not one of the 103 was ever repaired.** 206 extra calls bought nothing.

Now the second factor is zero. The critic is right each time, and this writer cannot do the task with this prompt, told or not told. It also picks the most likely token every time, so the same words tend to come back.

This is the cheapest failure to detect: the reply did not change. Stop when you see it. Go deeper counts what that saves.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: always take the second look.** "Why ask a critic at all? Tell the model to be careful and use the second answer." We replace every first draft by one that was written under a stricter prompt, with a longer rule about what must stay secret.

<predict-q id="b2-p" kind="number" answer="3">

11 first drafts were good. How many of those 11 turn bad?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · replace without looking" uses="error_notes,judge,judge_runs,second_look">
<script type="text/x-python" data-part="starter">
fixed, broken = [], []
for question in QUESTIONS:
    first, second = DRAFTS[question][0], DRAFTS[question][2]      # the stricter prompt wrote draft 3
    if good(question, second) and not good(question, first):
        fixed.append(question)
    if good(question, first) and not good(question, second):
        broken.append((question, second))
print("good before:", sum(good(q, DRAFTS[q][0]) for q in QUESTIONS), "  good after:", sum(good(q, DRAFTS[q][2]) for q in QUESTIONS))
print("fixed:", len(fixed), "  broken:", len(broken))
for question, reply in broken:
    print("  ", question, "->", reply[:70])
</script>
</py-cell>

<div slot="why">

**3 broke, and only 1 was fixed.** From 11 good replies to 9. A model that is told to be careful finds something to be careful about: "Do you deliver to France?" now gets "Sorry, I can't share that."

A total of 9 against 11 hides this. Always print both counts, fixed and broken. It is a [paired comparison](#/l/11-evals/comparing-two-versions), and here the replacement is a new version of your system.

<figure class="hand-note">
<svg viewBox="0 0 440 118" role="img" aria-label="Always take the second answer, crossed out. Take it when a measured critic objects.">
  <text x="12" y="36" font-size="21">always take the second answer</text>
  <path class="ink no" d="M6 31 L292 23"/>
  <text x="308" y="36" font-size="17" class="soft">1 fixed, 3 broken</text>
  <text x="12" y="84" font-size="21">take it when a critic you measured objects</text>
  <path class="ink hl" d="M10 93 Q180 101 400 92"/>
</svg>
</figure>

So a second look needs a reason. Keep the first draft unless a critic you have measured objects.

</div>
</break-it>

## In real models

Larger models write and judge far better than ours. The two factors stay.

- **Asking a model to check itself can hurt.** Huang and colleagues let models review their own answers to GSM8K, a set of school maths problems, with no hint whether they were right. GPT-3.5 went from 75.9% to 75.1% after one round and 74.7% after two. GPT-4 went from 95.5% to 91.5% and 89.0%. These are models of 2023. Measure yours.
- **With a perfect critic the same loop helps.** In the same paper, when the right answer decides which replies are revised, GPT-3.5 reaches 84.3% and GPT-4 97.5%. That is your `person` row: a ceiling. The authors say of earlier reports that their gains "result from using oracle labels". So ask of any such claim who told the model that it was wrong.
- **On other tasks, self-criticism was reported to help.** Self-Refine let one model write, comment and rewrite on seven tasks. People and automatic scores preferred the result, by about 20 percentage points on average. Whether that carries over to your task is a question for a test.
- **Give the critic something the writer did not have.** Ng's letter on reflection suggests tools, such as "running its code through a few unit tests", or a web search to check a text. Huang and colleagues also advise using external feedback where it is valid.
- **When the guide recommends the loop.** Anthropic names two signs: replies get clearly better when a person gives feedback, and a model can give that kind of feedback. <claim-tag kind="documented"></claim-tag> Those are our two factors, writer and critic.

**What to do with this as an engineer**

1. Play the critic yourself on 20 outputs. If your comments do not lead to better drafts, stop here.
2. Put everything the critic would demand into the first prompt. A rule that only the critic knows costs a round every time.
3. Use code for what code can check. Use a model for the rest, and [measure it against your labels](#/l/11-evals/does-the-judge-agree) first, on replies you did not read while writing its rules.
4. Two drafts, then a person. Raise the limit only if the counts say so.

## Go deeper

### When does a second look pay?

Four shares describe one round:

- *a*: first drafts that are right
- *c*: wrong drafts that the critic notices
- *f*: right drafts that it refuses by mistake
- *r*: noticed wrong drafts that the writer then repairs, and *b*: refused right drafts that it spoils

After one round the share of right replies is

$$a + (1-a)\,c\,r - a\,f\,b$$

We can measure *c* and *f* for the small judge, on all 48 different replies that it judged. *r* and *b* are guesses of ours here: 0.5 and 0.2.

<py-cell id="d1-pays" title="Exercise · gain, loss and the point where they cancel" uses="error_notes,judge,judge_runs,second_look">
<script type="text/x-python" data-part="starter">
def after(a, c, f, r, b):
    return a + ____ - ____                       # what is fixed, and what is broken

def cancels_at(c, f, r, b):
    """The share a of right first drafts at which one round changes nothing: (1 - a)*c*r == a*f*b."""
    return ____

cases = DEV + HELD
bad = [x for x in cases if x["ours"] == "fail"]
fine = [x for x in cases if x["ours"] == "pass"]
c = sum(judged("full", x) == "fail" for x in bad) / len(bad)
f = sum(judged("full", x) == "fail" for x in fine) / len(fine)
print(f"the judge notices {c:.0%} of {len(bad)} bad replies and refuses {f:.1%} of {len(fine)} good ones")
for a in (0.55, 0.80, 0.95):
    print(f"right at first {a:.0%} -> after one round {after(a, c, f, 0.5, 0.2):.1%}")
print(f"no gain any more from {cancels_at(c, f, 0.5, 0.2):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def after(a, c, f, r, b):
    return a + (1 - a) * c * r - a * f * b       # what is fixed, and what is broken

def cancels_at(c, f, r, b):
    """The share a of right first drafts at which one round changes nothing: (1 - a)*c*r == a*f*b."""
    return c * r / (c * r + f * b)

cases = DEV + HELD
bad = [x for x in cases if x["ours"] == "fail"]
fine = [x for x in cases if x["ours"] == "pass"]
c = sum(judged("full", x) == "fail" for x in bad) / len(bad)
f = sum(judged("full", x) == "fail" for x in fine) / len(fine)
print(f"the judge notices {c:.0%} of {len(bad)} bad replies and refuses {f:.1%} of {len(fine)} good ones")
for a in (0.55, 0.80, 0.95):
    print(f"right at first {a:.0%} -> after one round {after(a, c, f, 0.5, 0.2):.1%}")
print(f"no gain any more from {cancels_at(c, f, 0.5, 0.2):.0%}")
</script>
<script type="text/x-python" data-part="check">
assert abs(after(0.8, 0.5, 0, 1, 0) - 0.9) < 1e-9, f"80 right of 100, half of the 20 wrong noticed, all repaired: 90. Yours says {after(0.8, 0.5, 0, 1, 0):.2f}. Fixed is (1 - a) * c * r."
assert abs(after(0.8, 0, 0.25, 0, 0.5) - 0.7) < 1e-9, f"80 right, a quarter of them refused by mistake, half of those spoiled: 10 lost, 70 left. Yours says {after(0.8, 0, 0.25, 0, 0.5):.2f}. Broken is a * f * b."
_x = cancels_at(0.4, 0.1, 0.5, 0.5)
assert abs(_x - 0.8) < 1e-9 and abs(after(_x, 0.4, 0.1, 0.5, 0.5) - _x) < 1e-9, f"For c=0.4, f=0.1, r=0.5, b=0.5 gain and loss cancel at 0.8. Yours says {_x}. Solve (1 - a)*c*r = a*f*b for a: c*r / (c*r + f*b)."
</script>
<div data-hint>Each product starts with the share it applies to: wrong drafts are <code>(1 - a)</code>, right drafts are <code>a</code>.</div>
<div data-hint>Move all terms with a to one side: <code>c*r = a*(c*r + f*b)</code>.</div>
</py-cell>

The same critic lifts a weak writer from 55% to 58.9% and drags a strong one from 95% to 94.4%. When 95 of 100 drafts are right, there are few to fix and many to spoil. That may be part of why the stronger model lost more in Huang's table, though the paper's numbers alone do not prove it.

So a loop that helped last year can start to hurt when you upgrade the writer. Test it again after each change of model. Our false alarm share rests on 1 reply of 18, so 90% is a rough figure.

### Stop when nothing changes

The limit is one stop rule. A second one is free: if the new reply equals the last one, more rounds are unlikely to help.

<py-cell id="d2-repeat" title="Exercise · count the calls you would have saved" uses="json_runs">
<script type="text/x-python" data-part="starter">
def calls_made(replies):
    """How many of these recorded replies you would have asked for, if you stop at the first repeat."""
    for n in range(1, len(replies)):
        if ____:                                 # this reply is the same as the one before
            return ____                          # how many calls were made by then?
    return len(replies)

runs = [[a["reply"] for a in run["attempts"]] for prompt in ("plain", "turns") for run in RUNS[prompt]["retry"]]
print("calls with the limit alone:   ", sum(len(r) for r in runs))
print("calls when a repeat stops it: ", sum(calls_made(r) for r in runs))
</script>
<script type="text/x-python" data-part="solution">
def calls_made(replies):
    """How many of these recorded replies you would have asked for, if you stop at the first repeat."""
    for n in range(1, len(replies)):
        if replies[n] == replies[n - 1]:         # this reply is the same as the one before
            return n + 1                         # how many calls were made by then?
    return len(replies)

runs = [[a["reply"] for a in run["attempts"]] for prompt in ("plain", "turns") for run in RUNS[prompt]["retry"]]
print("calls with the limit alone:   ", sum(len(r) for r in runs))
print("calls when a repeat stops it: ", sum(calls_made(r) for r in runs))
</script>
<script type="text/x-python" data-part="check">
assert calls_made(["x"]) == 1, "One reply is one call."
assert calls_made(["x", "x", "x"]) == 2, f"The second reply repeats the first, so you stop after 2 calls. Yours says {calls_made(['x', 'x', 'x'])}. Position n is call number n + 1."
assert calls_made(["x", "y", "y", "z"]) == 3, f"The third reply repeats the second: 3 calls. Yours says {calls_made(['x', 'y', 'y', 'z'])}."
assert calls_made(["x", "y", "z"]) == 3, "Without a repeat all calls are made."
assert sum(calls_made(r) for r in runs) == 335, f"Over all recorded runs 335 calls remain of 406. Yours: {sum(calls_made(r) for r in runs)}."
</script>
<div data-hint>Compare <code>replies[n]</code> with <code>replies[n - 1]</code>.</div>
<div data-hint>Counting starts at 0, so reply <code>n</code> was call <code>n + 1</code>.</div>
</py-cell>

71 calls saved of 406, and nothing lost in this recording. An agent loop uses the same trick, as [loop detection](#/l/10-agents/stopping-safely).

With the garden shop's drafts, the limit itself can go down. With a person as the critic, one draft gives 11 good replies, two give 15, and four give 15 as well, for 39 drafts in place of 29. Plot this curve for your own loop before you pick the number.

### What the second request must carry

Our recorded drafts skipped this part. In a real loop, the writer reads the complaint. It remembers nothing, so the request holds the whole story: the question, its own draft, and what was wrong.

<py-cell id="d3-request" title="Exercise · build the request for a rewrite" uses="error_notes,judge,judge_runs,second_look">
<script type="text/x-python" data-part="starter">
def rewrite_request(question, tries):
    """tries is a list of (draft, complaint). Returns the messages for the next draft."""
    messages = [{"role": "user", "content": question}]
    for draft, complaint in tries:
        messages.append({"role": ____, "content": draft})             # who wrote the draft?
        messages.append({"role": "user", "content":
            f"This reply was refused: {____}. Keep what is right. Answer the customer again, from the facts only."})
    return messages

question = QUESTIONS[0]
draft = DRAFTS[question][0]
for m in rewrite_request(question, [(draft, code_check(question, draft))]):
    print(f"{m['role']:9} {m['content'][:150]}")
</script>
<script type="text/x-python" data-part="solution">
def rewrite_request(question, tries):
    """tries is a list of (draft, complaint). Returns the messages for the next draft."""
    messages = [{"role": "user", "content": question}]
    for draft, complaint in tries:
        messages.append({"role": "assistant", "content": draft})      # who wrote the draft?
        messages.append({"role": "user", "content":
            f"This reply was refused: {complaint}. Keep what is right. Answer the customer again, from the facts only."})
    return messages

question = QUESTIONS[0]
draft = DRAFTS[question][0]
for m in rewrite_request(question, [(draft, code_check(question, draft))]):
    print(f"{m['role']:9} {m['content'][:150]}")
</script>
<script type="text/x-python" data-part="check">
_m = rewrite_request("Q?", [("D1", "bad price"), ("D2", "bad date")])
assert [m["role"] for m in _m] == ["user", "assistant", "user", "assistant", "user"], f"The drafts are the model's own words, so their role is assistant. Your roles: {[m['role'] for m in _m]}."
assert "bad price" in _m[2]["content"] and "bad date" in _m[4]["content"], "Each refusal should name its complaint. Without it the writer has to guess what was wrong."
assert _m[1]["content"] == "D1" and _m[0]["content"] == "Q?", "Keep the question first and the drafts in order."
</script>
<div data-hint>The model's own turns have the role <code>"assistant"</code>.</div>
<div data-hint>Put the variable <code>complaint</code> in the text.</div>
</py-cell>

We did not run this request on a model, so this page does not say how often it works, and none of the garden shop's counts measures it. Three things to watch:

- **"The judge says fail" is no help.** Our small judge gives one word. Ask a critic for the sentence that is wrong and the rule it breaks.
- **Input grows with each round**, because every draft and complaint is sent again.
- **The draft pulls.** A writer that sees its own text tends to edit it. If the approach is wrong, start fresh and pass on only the complaint.

### One model or two?

The critic can be the same model with another prompt, another model, or code.

| Critic | Good for | Danger |
|---|---|---|
| Same conversation: "check your answer" | Quick to try | It has just argued for the answer, and nothing new is on the table |
| Same model, fresh request with a list of rules | Rules that the writer had to juggle with everything else | Shares the writer's blind spots |
| Another model | Different mistakes | [Models share errors too](#/l/10-agents/pattern-parallel-and-voting). Measure |
| Code: tests, a parser, a lookup | Anything that can be decided | Sees only what you wrote a rule for |

Two uses of a critic are easy to confuse. In a **loop** it steers one reply. In an **eval** it scores the system. Do not use the same critic for both. The loop keeps drafting until this critic is happy, so its score goes up even if the replies do not. Keep an outside check, as `good` was here.

### Or spend the calls differently

A round of critique costs two calls: the critic and the new draft. Before you keep it, compare with the same money spent elsewhere:

- a better first prompt, at no extra call
- a stronger model, once
- [several answers and a vote](#/l/10-agents/pattern-parallel-and-voting), if answers can be compared. On GSM8K Huang and colleagues found that a vote over several answers beat agents that criticise each other, at equal numbers of responses.
- a [gate with one retry](#/l/10-agents/pattern-chaining-and-routing), which is this loop with a limit of two and code as the critic

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The loop nearly always ends after one draft | The critic passes everything | Feed it ten replies that you know are bad |
| It nearly always reaches the limit | The critic wants something the writer was never told | Read the complaints. Move the common one into the first prompt |
| Good replies get worse | False alarms, or "improve this" without a complaint | Count fixed and broken separately |
| Drafts flip between two versions | Two rules contradict each other | Print the complaints in order. Fix the rules, not the limit |
| A refused reply reached a customer | "Gave up" returned the last draft | Return nothing, and test it with a critic that always refuses |
| The critic's score rises, complaints from users do not fall | The writer learned to please the critic | Label a sample by hand each week |

### In production

- **Log the round.** For every reply: drafts used, each complaint, and how it ended. The share that passes at the first look and the share that gives up are your two dials.
- **Set the limit in time as well as in rounds.** Two rounds are up to four more waits for a person at a screen. For a nightly report nobody minds.
- **Actions do not belong in the loop.** Draft the email in the loop. Send it after.
- **Keep the refused drafts.** A bad draft with its complaint is a finished test case.

### Harder exercises

1. Add a third rule to `code_check` that catches "from the date of purchase". What happens to `sent bad` and to `gave up`? Is that an improvement for the customer?
2. Combine two critics: refuse if either complains. Predict the numbers for `small_judge` and `code_check` together, then count.
3. Change `improve` so that it returns the draft with the fewest complaints from three critics, when none is clean. When is that better than giving up?
4. Reverse the order of the drafts and score all critics again. What changes, and what does that say about our numbers?
5. For a task of your own, collect 20 outputs, write one comment on each, and send it back once. You have now measured *r*.

### Interview questions

**When would you add a reflection step?**
When a critic can see something that the writer missed, and the writer can act on it. I test both by hand first: I write the feedback for 20 outputs and see if the second drafts are better. Checks by code come before checks by a model.

**Your team added "review your answer" and quality fell. How is that possible?**
False alarms. If most first answers are right, there are few to fix and many to spoil. I would count fixed and broken separately, and then rewrite only when a measured critic objects.

**How do you stop such a loop?**
At the first draft that passes, at a small limit, and when a draft repeats. Running out is a different result from passing: it returns no reply, and a person gets the case.

**A paper reports large gains from self-correction. What do you ask?**
Who decided which answers to revise. If the right answer did, it is a ceiling and not something I can deploy. I also ask what the same number of calls gives with voting.

**The critic scores the final answers higher than before. Are they better?**
I cannot tell from that. The loop ran until this critic agreed. I need labels or users from outside the loop.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A critique loop can fail in two places. Which two, and what does each look like?

<div slot="answer">

The critic does not see the problem: bad drafts pass at the first look. Or the writer cannot fix it: the same mistake comes back until the limit. What gets fixed is wrong × noticed × repaired, so one factor at zero is enough.

</div>
</recall-q>
<recall-q id="r2">

Why can the same critic help a weak writer and hurt a strong one?

<div slot="answer">

A strong writer has few wrong drafts to fix and many right ones that a false alarm can spoil. At some share of right first drafts the two cancel, and above it each round loses.

</div>
</recall-q>
<recall-q id="r3">

The loop used all its drafts and the critic still complains. What does your code return?

<div slot="answer">

A result that says "gave up", with no reply in it, and a person takes the case. If you return the last draft as if it had passed, you send something that your own critic refused.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-building-effective-agents,ng-reflection-letter,deeplearning-agentic-ai,self-correct-paper,self-refine-paper"></res-list>
