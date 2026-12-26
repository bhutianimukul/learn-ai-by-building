---
id: 5-training/distillation
title: Distillation
build: A student net with 27 numbers, trained on the softened answers of a teacher with 147. You write the temperature, the slope and the training loop, and compare with training on labels.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["softmax", "temperature"]
widget: distillation
sources:
  - Hinton, Vinyals and Dean, Distilling the Knowledge in a Neural Network | https://arxiv.org/abs/1503.02531 | 2015
  - Sanh et al., DistilBERT, a distilled version of BERT | https://arxiv.org/abs/1910.01108 | 2019
  - Kim and Rush, Sequence-Level Knowledge Distillation (abstract) | https://arxiv.org/abs/1606.07947 | 2016
  - Stanton et al., Does Knowledge Distillation Really Work? (abstract) | https://arxiv.org/abs/2106.05945 | 2021
  - DeepSeek-AI, DeepSeek-R1 | https://arxiv.org/abs/2501.12948 | 2025
  - OpenAI, Terms of Use | https://openai.com/policies/row-terms-of-use/ | 2026-01-01
  - Anthropic, Commercial Terms of Service | https://www.anthropic.com/legal/commercial-terms | 2025-06-17
---

A label says "this pump is worn". An experienced mechanic says "worn, but nearly failing, and certainly not fine". The second answer teaches more. [[Distillation|distillation]] uses this: a trained model, the **teacher**, answers with probabilities, and a smaller model, the **student**, learns to give the same probabilities. You build it here, for two very small nets.

### What runs on this page

- **The pumps are invented.** Each reading is two numbers, heat and shaking, both centred on 0. Each pump is fine, worn or failing.
- **The teacher is a real trained net.** It has 24 hidden units and 147 numbers, and it learned from 1,500 labelled readings before you came. Its numbers are stored in the page.
- **The students are trained in your browser**, with 4 hidden units and 27 numbers each.
- **No language model was distilled** for this lesson. What is said about them comes from papers, with links.

## Predict

A student may learn from 20 readings only. Student A gets the 20 labels. Student B gets no labels. It gets the teacher's three probabilities for the same 20 readings.

<predict-q id="p-who" kind="choice">

Both students are the same size and start from the same random numbers. Who is right more often on 1,000 new readings?

- Student A: labels are the truth, the teacher can be wrong
- <span data-correct>Student B: three probabilities say more than one label</span>
- No difference: the readings are the same

<div slot="reveal">

**Student B.** Over eight tries with different readings, A was right on 87.9% and B on 92.6% on average. The teacher itself reaches 93.2%. You will run this in Step 3. There is one catch about where B's advantage comes from, and you will meet it there too.

</div>
</predict-q>

## Play

Each map shows a net's answer for every point. Heat goes to the right and shaking goes up. Strong colour means a sure answer. The marks are the readings that a student learned from.

1. Press **Other readings** a few times. Which student's map changes more?
2. Set the readings to 80. What happens to the gap between the two students?
3. Go back to 20 and try temperature 1 and temperature 10. Look at the student from the teacher.

<pump-school id="school"></pump-school>

The player follows one reading, the one the teacher is least sure about.

<flow-player flow="distil-one-reading" input-from="#school" title="One reading, from teacher to student"></flow-player>

## The idea

A net gives a score for each answer, and [[softmax]] turns the scores into probabilities. A label is much poorer: a 1 for the right answer and a 0 for all others.

<catch-up id="softmax">

In this lesson: a net gives three scores, for fine, worn and failing. After softmax they are three probabilities that add up to 1.

</catch-up>

Take a pump with heat 0.7 and shaking −0.6. The teacher says: fine 0.00, worn 0.39, failing 0.61. A label can only say "failing" or "worn". The teacher says that this pump is near the border. Such an answer is called a [[soft target|soft-target]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="The label says 0, 0, 1. The teacher says 0.00, 0.39, 0.61. The teacher's row also says how close the other states are.">
  <text x="112" y="28" font-size="15" class="soft">fine  worn  failing</text>
  <text x="12" y="62" font-size="19">label</text>
  <text x="120" y="62" font-size="19">0</text>
  <text x="168" y="62" font-size="19">0</text>
  <text x="224" y="62" font-size="19">1</text>
  <text x="12" y="104" font-size="19">teacher</text>
  <text x="108" y="104" font-size="19">.00</text>
  <text x="158" y="104" font-size="19">.39</text>
  <text x="214" y="104" font-size="19">.61</text>
  <path class="ink hl" d="M154 112 Q200 118 250 111"/>
  <text x="12" y="150" font-size="17">"near the border,</text>
  <text x="12" y="174" font-size="17">and surely not fine"</text>
  <text x="12" y="204" font-size="15" class="soft">a label cannot say that</text>
</svg>
</figure>

But a good teacher is often very sure. For a cold, quiet pump (heat −1.3, shaking 0.4) it says fine 0.998, worn 0.002, failing 0.000. That is almost a label again. The order of the other two answers is still in there, but it is too small to teach anything.

The repair is the [[temperature]]: divide every score by a number `T` before softmax. At `T = 4` the same pump gives fine 0.82, worn 0.17, failing 0.01. Now the student can see that worn is closer than failing.

<catch-up id="temperature">

In this lesson: the temperature is used in training, for the teacher and for the student. When the finished student works, `T` is 1.

</catch-up>

<predict-q id="i-soften" kind="number" answer="73" accept="73" tolerance="1">

A teacher has only two answers, with scores 4 and 0. At `T = 1` the first gets 98%. How many percent does it get at `T = 4`? (Softmax of 1 and 0 gives 0.73 and 0.27.)

<div slot="reveal">

**73%.** 4 ÷ 4 = 1 and 0 ÷ 4 = 0, so the scores become 1 and 0. The second answer went from 2% to 27%. The order did not change, only the gap.

</div>
</predict-q>

The student is trained to give the same softened probabilities. One detail is easy to miss. Softening makes the slopes of the loss small: Hinton and his co-authors show that they shrink with `1/T²`. So the loss is multiplied by `T²`, and then you can change `T` without changing the size of the steps.

<figure class="hand-note">
<svg viewBox="0 0 440 140" role="img" aria-label="The recipe: soften the teacher at T, soften the student at the same T, compare them, multiply by T squared.">
  <text x="12" y="30" font-size="19">teacher scores ÷ T, softmax</text>
  <text x="12" y="62" font-size="19">student scores ÷ T, softmax</text>
  <path class="ink" d="M262 24 Q280 26 280 40 Q280 54 262 57"/>
  <text x="292" y="46" font-size="19">compare</text>
  <text x="12" y="104" font-size="21">loss = T² × cross-entropy</text>
  <path class="ink hl" d="M74 112 Q86 116 98 111"/>
  <text x="12" y="132" font-size="15" class="soft">same T on both sides. afterwards the student runs at T = 1</text>
</svg>
</figure>

## Code along

Already loaded: `TEACHER`, `readings(count, seed)`, `new_net(hidden, seed)`, `scores(net, x)`, and `right(net, rows)`, the share of right answers.

### Step 1: soften the scores

<py-cell id="s1-soften" title="Step 1 · temperature" uses="teacher_student">
<script type="text/x-python" data-part="starter">
import math

def soften(z, T=1.0):
    exps = [math.exp(____) for v in z]            # the score v, divided by the temperature
    total = sum(exps)
    return [____ for e in exps]                   # each part of the total

for x in ([-1.3, 0.4], [0.7, -0.6]):
    z = scores(TEACHER, x)
    print("heat, shaking", x, " scores", [round(v, 2) for v in z])
    for T in (1, 4):
        print(f"   T={T}  ", {name: round(p, 3) for name, p in zip(STATES, soften(z, T))})
</script>
<script type="text/x-python" data-part="solution">
import math

def soften(z, T=1.0):
    exps = [math.exp(v / T) for v in z]           # the score v, divided by the temperature
    total = sum(exps)
    return [e / total for e in exps]              # each part of the total

for x in ([-1.3, 0.4], [0.7, -0.6]):
    z = scores(TEACHER, x)
    print("heat, shaking", x, " scores", [round(v, 2) for v in z])
    for T in (1, 4):
        print(f"   T={T}  ", {name: round(p, 3) for name, p in zip(STATES, soften(z, T))})
</script>
<script type="text/x-python" data-part="check">
_a, _b = soften([4, 0], 1), soften([4, 0], 4)
assert abs(sum(_a) - 1) < 1e-9, f"The probabilities must add up to 1. Yours add up to {sum(_a):.3f}. Divide each e by the total."
assert abs(_a[0] - 0.982) < 0.001, f"At T = 1, the scores 4 and 0 give 0.982 for the first. You have {_a[0]:.3f}."
assert _b[0] < _a[0], f"A higher temperature must make the answer less sure. At T = 4 the first answer should get 0.73, and yours gets {_b[0]:.3f}. Divide by T, do not multiply."
assert abs(_b[0] - 0.731) < 0.001, f"At T = 4 the scores become 1 and 0, so the first gets 0.731. You have {_b[0]:.3f}. Divide the score before exp, not the result after it."
</script>
<div data-hint>The new score is <code>v / T</code>.</div>
<div data-hint>The probability is <code>e / total</code>.</div>
</py-cell>

For both pumps the order of the three answers is the same at 1 and at 4. Only the gaps shrink.

### Step 2: the slope

The loss is `T²` times the [[cross-entropy]] between the teacher's soft answers `q` and the student's `p`. For training you need its slope for each student score. Because of the `T²`, it is short: `T × (p − q)`.

You do not have to believe that. The cell nudges each score a little and measures how the loss changes.

<py-cell id="s2-slopes" title="Step 2 · slope, checked by nudging" uses="teacher_student" needs="s1-soften">
<script type="text/x-python" data-part="starter">
def distil_loss(z, q, T):
    """z: the student's scores. q: the teacher's soft answers at T."""
    p = soften(z, T)
    return ____ * -sum(qk * math.log(pk) for qk, pk in zip(q, p))       # the factor in front of the cross-entropy

def distil_slopes(z, q, T):
    return [____ for pk, qk in zip(soften(z, T), q)]                    # one slope for each score

def nudged(z, q, T, h=1e-5):
    out = []
    for k in range(len(z)):
        up, down = z[:], z[:]
        up[k] += h
        down[k] -= h
        out.append((distil_loss(up, q, T) - distil_loss(down, q, T)) / (2 * h))
    return out

student = [1.0, 0.5, -0.5]
for T in (1, 2, 10):
    q = soften(scores(TEACHER, [0.7, -0.6]), T)
    print(f"T={T:2}  formula", [round(v, 3) for v in distil_slopes(student, q, T)], " nudged", [round(v, 3) for v in nudged(student, q, T)])
</script>
<script type="text/x-python" data-part="solution">
def distil_loss(z, q, T):
    """z: the student's scores. q: the teacher's soft answers at T."""
    p = soften(z, T)
    return T * T * -sum(qk * math.log(pk) for qk, pk in zip(q, p))      # the factor in front of the cross-entropy

def distil_slopes(z, q, T):
    return [T * (pk - qk) for pk, qk in zip(soften(z, T), q)]           # one slope for each score

def nudged(z, q, T, h=1e-5):
    out = []
    for k in range(len(z)):
        up, down = z[:], z[:]
        up[k] += h
        down[k] -= h
        out.append((distil_loss(up, q, T) - distil_loss(down, q, T)) / (2 * h))
    return out

student = [1.0, 0.5, -0.5]
for T in (1, 2, 10):
    q = soften(scores(TEACHER, [0.7, -0.6]), T)
    print(f"T={T:2}  formula", [round(v, 3) for v in distil_slopes(student, q, T)], " nudged", [round(v, 3) for v in nudged(student, q, T)])
</script>
<script type="text/x-python" data-part="check">
_z, _q = [1.0, 0.0], [0.5, 0.5]
_l = distil_loss(_z, _q, 2)
assert abs(_l - 2.8966) < 0.001, f"With student scores 1 and 0, teacher 0.5 and 0.5, and T = 2, the loss is 4 × 0.7241 = 2.897. You have {_l:.3f}. The factor is T squared: T * T."
_s = distil_slopes(_z, _q, 2)
assert _s[0] > 0, f"The student gives the first answer 0.62 and the teacher 0.50, so that score must fall and its slope must be positive. Yours is {_s[0]:.3f}. The order is student minus teacher."
assert abs(_s[0] - 0.2449) < 0.001, f"The first slope is 2 × (0.6225 − 0.5) = 0.245. You have {_s[0]:.3f}. Multiply the difference by T, once."
assert all(abs(a - b) < 1e-4 for a, b in zip(distil_slopes([1.0, 0.5, -0.5], [0.2, 0.3, 0.5], 3), nudged([1.0, 0.5, -0.5], [0.2, 0.3, 0.5], 3))), "The formula and the nudged slopes differ."
</script>
<div data-hint>The factor of the loss is <code>T * T</code>.</div>
<div data-hint>The slope is <code>T * (pk - qk)</code>. One T of the two is used up: the score was divided by T inside softmax.</div>
</py-cell>

The two columns agree. The slope is the student's answer minus the teacher's. When they are equal, it is zero, and the student stops learning from that reading.

### Step 3: school

Now train. The teacher answers once for each reading, and its answers never change. `step(net, x, slopes_for, rate)` is given: it does one step of [backpropagation](#/l/1-neural-networks/an-mlp) with the slopes you hand it.

<py-cell id="s3-school" title="Step 3 · three ways to learn from 20 readings" uses="teacher_student" needs="s1-soften,s2-slopes">
<script type="text/x-python" data-part="starter">
def distil(net, inputs, T=2.0, passes=60, rate=0.05):
    targets = [____ for x in inputs]                               # the teacher's soft answers at T
    for _ in range(passes):
        for x, q in zip(inputs, targets):
            step(net, x, lambda z: ____, rate)                     # z: the student's scores for x
    return net

test = readings(1000, seed=77)
totals = {"labels": 0, "teacher's top answer": 0, "teacher's soft answers": 0}
for s in range(1, 9):                                              # eight tries, each with 20 other readings
    rows = readings(20, seed=100 + s)
    inputs = [x for x, state in rows]
    top_only = [(x, top(scores(TEACHER, x))) for x in inputs]
    totals["labels"] += right(fit_labels(new_net(4, s), rows), test) / 8
    totals["teacher's top answer"] += right(fit_labels(new_net(4, s), top_only), test) / 8
    totals["teacher's soft answers"] += right(distil(new_net(4, s), inputs), test) / 8

print(f"teacher, {size(TEACHER)} numbers: {right(TEACHER, test):.1%}")
for name, share in totals.items():
    print(f"student, {size(new_net(4, 1))} numbers, from the {name}: {share:.1%}")
</script>
<script type="text/x-python" data-part="solution">
def distil(net, inputs, T=2.0, passes=60, rate=0.05):
    targets = [soften(scores(TEACHER, x), T) for x in inputs]      # the teacher's soft answers at T
    for _ in range(passes):
        for x, q in zip(inputs, targets):
            step(net, x, lambda z: distil_slopes(z, q, T), rate)   # z: the student's scores for x
    return net

test = readings(1000, seed=77)
totals = {"labels": 0, "teacher's top answer": 0, "teacher's soft answers": 0}
for s in range(1, 9):                                              # eight tries, each with 20 other readings
    rows = readings(20, seed=100 + s)
    inputs = [x for x, state in rows]
    top_only = [(x, top(scores(TEACHER, x))) for x in inputs]
    totals["labels"] += right(fit_labels(new_net(4, s), rows), test) / 8
    totals["teacher's top answer"] += right(fit_labels(new_net(4, s), top_only), test) / 8
    totals["teacher's soft answers"] += right(distil(new_net(4, s), inputs), test) / 8

print(f"teacher, {size(TEACHER)} numbers: {right(TEACHER, test):.1%}")
for name, share in totals.items():
    print(f"student, {size(new_net(4, 1))} numbers, from the {name}: {share:.1%}")
</script>
<script type="text/x-python" data-part="check">
_x = [0.7, -0.6]
_before = scores(new_net(4, 1), _x)
_after = soften(scores(distil(new_net(4, 1), [_x], passes=200), _x), 2)
_want = soften(scores(TEACHER, _x), 2)
assert scores(distil(new_net(4, 1), [_x], passes=1), _x) != _before, "The student did not change. The function you hand to step must return the slopes: distil_slopes(z, q, T)."
assert max(abs(a - b) for a, b in zip(_after, _want)) < 0.02, f"After 200 passes over one reading the student should answer like the teacher at T = 2: {[round(v, 2) for v in _want]}. Yours says {[round(v, 2) for v in _after]}. Soften the teacher's scores with the same T that the slopes use."
_got = totals["teacher's soft answers"]
assert abs(_got - 0.926) < 0.002, f"The average for the soft answers should be 92.6%. You have {_got:.1%}. The targets are soften(scores(TEACHER, x), T)."
</script>
<div data-hint>The targets come from the teacher: <code>soften(scores(TEACHER, x), T)</code>.</div>
<div data-hint>The slopes come from Step 2: <code>distil_slopes(z, q, T)</code>. An <code>OverflowError</code> means that <code>z</code> and <code>q</code> are the wrong way round: the student's scores come first.</div>
</py-cell>

From labels 87.9%, from the teacher's top answer 90.1%, from its soft answers 92.6%. The teacher has 93.2%, with more than five times as many numbers.

Two reasons are mixed here. The teacher's top answer beats the label because a label near the border is partly luck, and the teacher has averaged over 1,500 of them. The soft answer beats the top answer because it also says how near the border is.

**Now the catch.** This student was not too small to learn alone. Trained on the teacher's 1,500 labels, the same 27 numbers reach 93.6% on average over four starts, as good as the teacher. (The full script runs this.) So here distillation did not beat size. It replaced labels: 20 readings with a teacher did nearly the work of 1,500 with labels.

## Break it

<break-it id="b1">

**Experiment 1: forget the `T²`.** A colleague writes the loss without the factor. Then each slope is `(p − q) ÷ T` in place of `T × (p − q)`. Nothing crashes.

<predict-q id="b1-p" kind="choice">

At which temperature does the mistake hurt?

- At `T = 1`
- At all temperatures the same
- <span data-correct>The higher the temperature, the more</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · with and without T²" uses="teacher_student">
<script type="text/x-python" data-part="starter">
test = readings(1000, seed=77)

def school(T, factor):
    """Average over four students. factor is what stands in front of (p - q)."""
    total = 0
    for s in range(1, 5):
        net, inputs = new_net(4, s), [x for x, _ in readings(20, seed=100 + s)]
        targets = [soften(scores(TEACHER, x), T) for x in inputs]
        for _ in range(60):
            for x, q in zip(inputs, targets):
                step(net, x, lambda z: [factor * (p - t) for p, t in zip(soften(z, T), q)], 0.05)
        total += right(net, test) / 4
    return total

print("  T    with T²   without")
for T in (1, 2, 5, 20):
    print(f"{T:3}   {school(T, T):7.1%}   {school(T, 1 / T):7.1%}")
</script>
</py-cell>

<div slot="why">

At `T = 1` the two are the same. At `T = 20` the student reaches 93.0% with the factor and **57.7%** without. Its slopes are 400 times smaller, so after 60 passes it has hardly moved.

You could also repair it with a higher rate. But then every change of `T` asks for a new rate. And if you add a second loss on real labels, its slopes do not shrink, so the labels would quietly take over. That is why the paper asks for the `T²`.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a teacher with a bad habit.** Another teacher learned from 400 readings in which about half of the failing pumps were written down as "worn". The student sees 200 readings with that teacher's soft answers. It never sees a label.

<predict-q id="b2-p" kind="choice">

What will the student do on failing pumps?

- Find more of them than its teacher, because errors average out
- <span data-correct>Miss about as many as its teacher</span>
- Refuse to answer

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · learning a mistake" uses="teacher_student">
<script type="text/x-python" data-part="starter">
test = readings(1000, seed=77)
roll = dice(5)
records = [(x, 1 if state == 2 and roll() < 0.5 else state) for x, state in readings(400, seed=2)]
bad_teacher = fit_labels(new_net(8, 3), records, passes=12)

inputs = [x for x, _ in readings(200, seed=301)]
student = fit_teacher(new_net(4, 1), inputs, passes=20, teacher=bad_teacher)

failing = [row for row in test if row[1] == 2]
print(f"student agrees with its teacher: {agree(student, bad_teacher, test):.1%}")
print(f"right, all pumps:      teacher {right(bad_teacher, test):.1%}   student {right(student, test):.1%}")
print(f"failing pumps found:   teacher {right(bad_teacher, failing):.1%}   student {right(student, failing):.1%}")
</script>
</py-cell>

<div slot="why">

The student agrees with its teacher on **98.2%** of the pumps. That looks like success. But the teacher finds only 33.3% of the failing pumps, and the student 30.4%.

Agreement measures copying, not truth. Averaging removes luck. It does not remove a habit. So test the student on real labels that the teacher has never touched, and look at each group on its own.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**What the papers report.** <claim-tag kind="documented"></claim-tag>

| Case | Result |
|---|---|
| Hinton and others, 2015, handwritten digits | Large net: 67 test errors. Small net alone: 146. The same small net with soft targets at `T = 20`: 74 |
| Same, speech recognition | Ten models together: 61.1% of frames (short slices of sound) right. One distilled model: 60.8%. One model without: 58.9% |
| DistilBERT, 2019 | 40% smaller than BERT, "retaining 97% of its language understanding capabilities and being 60% faster" |
| DeepSeek-R1, 2025 | About 800,000 samples written with the large model. Smaller open models from 1.5 to 70 billion weights were fine-tuned on them |

None of these results tells you what your own student will lose against your own teacher. Only a test of that student can.

**What the vendors' terms say.** OpenAI's Terms of Use (effective 1 January 2026) list, among the things you may not do: "Use Output to develop models that compete with OpenAI." Anthropic's commercial terms (17 June 2025) forbid using the services "to build a competing product or service, including to train competing AI models". What counts as competing is a question for a lawyer, not for this page.

Sources: [Hinton et al.](https://arxiv.org/abs/1503.02531) · [DistilBERT](https://arxiv.org/abs/1910.01108) · [DeepSeek-R1, section 2.4](https://arxiv.org/abs/2501.12948) · [OpenAI terms](https://openai.com/policies/row-terms-of-use/) · [Anthropic terms](https://www.anthropic.com/legal/commercial-terms)

</right-now>

- **Two things share the name.** In the paper, the student copies probabilities. With language models, people often mean something simpler: the teacher writes answers, and the student is fine-tuned on that text. DeepSeek did the second. It is closer to "the teacher's top answer" in Step 3 than to soft targets.
- **Why the simpler way is common.** It needs only the teacher's text. For soft targets you need its probabilities for every token, and the same list of tokens on both sides.
- **The gain is in serving.** The student costs less for every request, for as long as it runs. The teacher is paid once for each training row.
- **Do not expect a perfect copy.** Stanton and others (2021) found "a surprisingly large discrepancy" between teacher and student, even when the student was big enough to match.

The team in the card below needed a fast, small model for one step. A language model labelled its training data offline. That is the "whole answers" kind, with labels in place of probabilities.

<wild-card id="intercom-small-model-language-detection"></wild-card>

**What to do with this as an engineer**

1. Ask first [whether you should train at all](#/l/5-training/should-you-fine-tune). A smaller model that you can buy may already pass your test.
2. Read the licence of the teacher and write down that you did.
3. Feed the teacher real inputs from your traffic, rare ones included. It needs no labels, so inputs are cheap.
4. Keep a test set with labels from people. Report the student's score on it next to its agreement with the teacher.
5. Store which teacher, version and temperature made each row. When the teacher is found wrong, you must know which rows to throw away.

## Go deeper

### The mechanism, in four lines

For one reading, with teacher scores `v` and student scores `z`:

1. `q = softmax(v ÷ T)`: computed once.
2. `p = softmax(z ÷ T)`: computed at every step.
3. Loss `= T² × −Σ q × log p`.
4. Slope for each student score `= T × (p − q)`.

Line 4 follows from two facts. The slope of cross-entropy for the input of softmax is `p − q`, as in [the loss straight from the scores](#/l/1-neural-networks/entropy-and-cross-entropy~the-loss-straight-from-the-scores). The input here is `z ÷ T`, so the slope for `z` is that divided by `T`. Times `T²`, one `T` remains.

If you also have labels, add their usual loss at `T = 1`. The paper found the best results with a clearly lower weight on the labels than on the soft targets.

### Learning a state it never saw

The paper has a famous test. The authors took all the 3s out of the student's training data. The student had never seen a 3. It still made only 206 errors on the test, 133 of them on the 1,010 threes. After one correction to a single number, the bias for the answer 3, it got 98.6% of the test's threes right.

Do the same with pumps, and more strictly. Take out every reading whose label is "failing". Then relabel the rest with the teacher's top answer, and take out every one that the teacher itself calls failing. In what is left, nobody ever names a failing pump first.

<py-cell id="d1-unseen" title="Harder 1 · failing pumps, never seen" uses="teacher_student">
<script type="text/x-python" data-part="starter">
def without(rows, state):
    """The rows whose state is not this one."""
    return ____

def found(net, rows, state):
    """Of the rows with this state, the share the net names correctly."""
    return right(net, ____)

test = readings(1000, seed=77)
rows = without(readings(400, seed=301), 2)                         # 2 is "failing"
rows = without([(x, top(scores(TEACHER, x))) for x, _ in rows], 2) # not even the teacher calls these failing
inputs = [x for x, _ in rows]
highest = max(soften(scores(TEACHER, x))[2] for x in inputs)
print(len(rows), f"readings. The teacher's highest probability for failing: {highest:.2f}")
print(f"failing pumps found in the test: teacher {found(TEACHER, test, 2):.1%}")
for s in (1, 2, 3, 4):                                             # four different starts
    plain = found(fit_labels(new_net(4, s), rows, passes=15), test, 2)
    soft = found(fit_teacher(new_net(4, s), inputs, T=2, passes=15), test, 2)
    print(f"   start {s}: student from top answers {plain:.1%}, from soft answers {soft:.1%}")
</script>
<script type="text/x-python" data-part="solution">
def without(rows, state):
    """The rows whose state is not this one."""
    return [row for row in rows if row[1] != state]

def found(net, rows, state):
    """Of the rows with this state, the share the net names correctly."""
    return right(net, [row for row in rows if row[1] == state])

test = readings(1000, seed=77)
rows = without(readings(400, seed=301), 2)                         # 2 is "failing"
rows = without([(x, top(scores(TEACHER, x))) for x, _ in rows], 2) # not even the teacher calls these failing
inputs = [x for x, _ in rows]
highest = max(soften(scores(TEACHER, x))[2] for x in inputs)
print(len(rows), f"readings. The teacher's highest probability for failing: {highest:.2f}")
print(f"failing pumps found in the test: teacher {found(TEACHER, test, 2):.1%}")
for s in (1, 2, 3, 4):                                             # four different starts
    plain = found(fit_labels(new_net(4, s), rows, passes=15), test, 2)
    soft = found(fit_teacher(new_net(4, s), inputs, T=2, passes=15), test, 2)
    print(f"   start {s}: student from top answers {plain:.1%}, from soft answers {soft:.1%}")
</script>
<script type="text/x-python" data-part="check">
_rows = [([0, 0], 0), ([0, 0], 1), ([0, 0], 2)]
assert [r[1] for r in without(_rows, 2)] == [0, 1], f"without(rows, 2) should keep the states 0 and 1. Yours kept {[r[1] for r in without(_rows, 2)]}."
_only = [r for r in test if r[1] == 2]
assert abs(found(TEACHER, test, 2) - right(TEACHER, _only)) < 1e-9, "found should look only at the rows whose state is the one asked for: [row for row in rows if row[1] == state]. On all rows you get the overall score instead."
assert len(rows) == 255, f"255 readings should be left. You have {len(rows)}."
</script>
<div data-hint>A row is <code>(x, state)</code>, so the state is <code>row[1]</code>.</div>
<div data-hint>One function keeps rows with <code>!=</code>, the other with <code>==</code>.</div>
</py-cell>

From top answers: 0%, from every start. From soft answers: 77%, 20%, 82% and 67% of the failing pumps. The knowledge came through readings of fine and worn ones. Each soft answer said how far that pump was from failing, and the student drew a border from it.

Do not hide the 20%. The students differ only in their random start. Our reading: the soft answers near the border say where failing begins, but not what lies far beyond it, and there each student guesses. The teacher finds 95.3%. A few readings from the missing group would be worth more than any temperature.

This cuts both ways. A student can pick up things from its teacher that you never put into your data, and no look at the inputs will show them.

### Very high temperature: matching the scores

What does a very high temperature do? For a small number `a`, `exp(a)` is almost `1 + a`. With `T` large, every score divided by `T` is small. Then the slope `T × (p − q)` turns into something simple. Move the student's scores so that their mean is 0, do the same with the teacher's, and take

$$\text{slope}_k \approx \frac{z_k - v_k}{N}$$

where `N` is the number of answers. The temperature is gone. The student now simply copies the teacher's scores, the unlikely ones included. The paper derives the same result.

<py-cell id="d2-limit" title="Harder 2 · the slope at high temperature" uses="teacher_student" needs="s2-slopes">
<script type="text/x-python" data-part="starter">
def centred(z):
    mean = sum(z) / len(z)
    return [____ for v in z]

def limit_slopes(z, v):
    """The slope of each student score when T is very high. z: student. v: teacher."""
    return [____ for a, b in zip(centred(z), centred(v))]

z, v = [1.0, 0.5, -0.5], scores(TEACHER, [0.7, -0.6])
for T in (1, 10, 100, 1000):
    print(f"T={T:5}", [round(d, 3) for d in distil_slopes(z, soften(v, T), T)])
print("limit  ", [round(d, 3) for d in limit_slopes(z, v)])
</script>
<script type="text/x-python" data-part="solution">
def centred(z):
    mean = sum(z) / len(z)
    return [v - mean for v in z]

def limit_slopes(z, v):
    """The slope of each student score when T is very high. z: student. v: teacher."""
    return [(a - b) / len(z) for a, b in zip(centred(z), centred(v))]

z, v = [1.0, 0.5, -0.5], scores(TEACHER, [0.7, -0.6])
for T in (1, 10, 100, 1000):
    print(f"T={T:5}", [round(d, 3) for d in distil_slopes(z, soften(v, T), T)])
print("limit  ", [round(d, 3) for d in limit_slopes(z, v)])
</script>
<script type="text/x-python" data-part="check">
assert abs(sum(centred([3.0, 1.0, 2.0]))) < 1e-9, "After centring, the scores must add up to 0. Subtract the mean from each."
assert all(abs(a - b) < 1e-9 for a, b in zip(limit_slopes([1.0, -1.0], [0.0, 0.0]), [0.5, -0.5])), f"For student scores 1 and -1, teacher 0 and 0: (1 - 0) / 2 = 0.5. You returned {limit_slopes([1.0, -1.0], [0.0, 0.0])}. Divide by the number of answers, and take student minus teacher."
assert all(abs(a - b) < 0.02 for a, b in zip(limit_slopes(z, v), distil_slopes(z, soften(v, 1000), 1000))), "The limit should be close to the slopes at T = 1000."
</script>
<div data-hint><code>v - mean</code></div>
<div data-hint><code>(a - b) / len(z)</code></div>
</py-cell>

At `T = 1` the slope for "fine" is about 0.5. In the limit it is about 3: the student is pushed hard to copy a score for an answer that nobody would give. This is good if those scores carry knowledge, and bad if they are noise. A very small student may not have room for them. The paper saw it: with only 30 units in each hidden layer, temperatures from 2.5 to 4 worked clearly better than higher or lower ones.

### From one answer to a whole text

A language model gives one list of probabilities for every token. So there are two places to distil.

| | What the student copies | What you need |
|---|---|---|
| Token by token | The probabilities of the next token, at every place of a text | The teacher's full probabilities, and the same tokens on both sides |
| Whole texts | Texts that the teacher wrote, used as ordinary training rows | Only the teacher's output |

Kim and Rush described both for translation in 2016. Their best student ran 10 times faster than its teacher, "with little loss in performance".

Both share a weak point. The student practises on texts that it did not write. Once it writes alone and makes a small mistake, it is in a place where no teacher has shown it what to do. [On-policy distillation](#/l/6-post-training/on-policy-distillation) works on that.

### Trade-offs

| Choice | Gains | Costs |
|---|---|---|
| Higher `T` | Unlikely answers teach too | Noise in those answers teaches too |
| More unlabelled inputs | Often the cheapest gain, since the teacher labels them | One teacher call for each |
| Adding a label loss | Corrects some of the teacher's mistakes | Needs labels, and a weight to choose |
| A smaller student | Cheaper on every request | At some size it can no longer follow |
| Several teachers, averaged | Steadier targets | Several times the teacher bill |

### Common bugs

| Symptom | Likely cause | Test |
|---|---|---|
| High `T` learns almost nothing | The `T²` is missing | Nudge a score and compare with your slope, as in Step 2 |
| Student is unsure about everything in production | It still runs with the training temperature | Log the largest probability. Set `T` to 1 |
| Targets differ from run to run | The teacher still runs with random dropout switched on | Ask the teacher twice for the same input |
| 98% agreement, many complaints | The teacher is wrong in one group | Score each group on human labels |
| Good on the test, poor in production | The inputs shown to the teacher were too clean | Compare them with last week's traffic |
| Loss does not reach 0 | Normal: the cross-entropy with soft targets has a floor, the teacher's own [[entropy]] | Subtract the teacher's entropy. What is left can go to 0 |

### In production

- **Count both bills.** The teacher is called once for each row, and the student for each request. With 200,000 rows and a million requests a month, the teacher's work is spread over many requests.
- **Give the student a way out.** When its largest probability is low, send the request to the teacher. [Routing between a cheap and a strong model](#/l/12-production/routing-cheap-and-strong) shows how to choose the limit.
- **A new teacher means a new student.** Keep the inputs, so that you can ask again.
- **Other ways to shrink a model** remove weights or store them with fewer bits. They change an existing model. Distillation trains a new one, so it can have any shape.

### Harder exercises

1. In the box of Play, use 2 hidden units and try temperatures 1 to 20 for a few sets of readings. Is a very small student more sensitive here too?
2. Add a label loss with weight 0.1 to `distil`, and use the bad teacher of Experiment 2. How many true labels does the student need before it finds more failing pumps than its teacher?
3. Show the student 200 readings of fine pumps only. Then look at what it says about failing ones, and compare with Harder 1. What does this tell you about choosing inputs?

### Interview questions

**What is distillation, and why not just train the small model on the labels?**
A student is trained to give the teacher's probabilities. They say more than a label: how sure, and how near the other answers are. They also exist for inputs that nobody labelled. If you have plenty of labels and the small model can learn from them, train it on them and compare: distillation may add nothing.

**What does the temperature do in distillation?**
It divides the scores of both models before softmax, so that small probabilities become large enough to teach. The loss is multiplied by `T²` to keep the slopes the same size. In use, the student runs at 1.

**Your student agrees with the teacher on 98% of the inputs. Ship it?**
Not on that number. It measures copying. I want the score on human labels, for each important group, next to the teacher's.

**You can only reach the teacher through an API that returns text. Can you distil?**
Yes, on whole texts: collect its answers, filter them, and fine-tune the student on them. I lose the probabilities. And I read the provider's terms first, because some forbid training competing models.

**Can a student be better than its teacher?**
On a test it can happen, since soft targets remove some luck. But it takes over the teacher's habits. If the teacher is wrong in one group, the student needs true labels there.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why do soft targets teach more than a label?

<div slot="answer">

They say how sure the teacher is and how near the other answers are. For a pump near the border: worn 0.39, failing 0.61. A label only says "failing".

</div>
</recall-q>
<recall-q id="r2">

Where does the temperature go, and what is the T² for?

<div slot="answer">

Teacher and student scores are both divided by T before softmax, in training only. The slopes shrink with 1/T², so the loss is multiplied by T². Without it, our student at T = 20 stayed at 57.7% in place of 93.0%.

</div>
</recall-q>
<recall-q id="r3">

What does agreement with the teacher not tell you?

<div slot="answer">

Whether the teacher is right. A student agreed with a bad teacher on 98.2% of the pumps, and both found only about a third of the failing ones. Test on human labels, group by group.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hinton-distillation,distilbert-paper,kim-rush-sequence-distillation,stanton-distillation"></res-list>
