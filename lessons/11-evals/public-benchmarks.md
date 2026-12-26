---
id: 11-evals/public-benchmarks
title: Public benchmarks: what they measure
build: Five real items from GSM8K, MMLU-Pro and SWE-bench Verified, answered by you and marked with the benchmarks' own rules. Then two published results of one model, compared task by task.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["reading-a-benchmark-claim"]
widget: public-benchmarks
sources:
  - Jimenez et al., SWE-bench | https://arxiv.org/abs/2310.06770 | 2023-10-10
  - SWE-bench, leaderboards | https://www.swebench.com/ | opened 2026-12-26
  - METR, Task-Completion Time Horizons of Frontier AI Models | https://metr.org/time-horizons/ | last updated 2026-09-08
  - METR, Measuring AI Ability to Complete Long Software Tasks | https://arxiv.org/abs/2503.14499 | 2025-03-18, version 4 of 2026-07-10
  - OpenAI, grade-school-math (GSM8K) | https://github.com/openai/grade-school-math | opened 2026-12-26
  - TIGER-Lab, MMLU-Pro | https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro | opened 2026-12-26
  - EleutherAI, lm-evaluation-harness, gsm8k task | https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/tasks/gsm8k/gsm8k.yaml | opened 2026-12-26
---

"72.8% on SWE-bench Verified." Every new model comes with a row of numbers like this. Have you ever seen one of the questions behind it? In this lesson you sit the exam yourself: five real items from three famous [[benchmarks|benchmark]]. You mark your own paper with the official rules. After that the number means something, and you know what it leaves out.

### What runs on this page

- **The items are real,** copied from the public test files on 26 December 2026. They have been public for years, so this page spoils nothing.
- **You are the model.** No AI runs here. Replies on this page are typed by us, and we say so.
- **The marking of the two text benchmarks is a copy** of public code. For the coding task we rebuilt 13 of its 15 tests in plain Python, with a small stand-in for the library. We did not run the official SWE-bench program, which builds each project in a container.
- **The scores of real models** are published results with a date. We did not measure them.

## Predict

The SWE-bench page lists the model GPT 5.2 (effort: high) twice on the same 500 coding tasks. In December 2025 it solved 359, which is 71.8%. In February 2026 it solved 364, which is 72.8%. Between the two, the small program that drives the model went from version 1 to version 2.

<predict-q id="p-flip" kind="number" answer="61" tolerance="10">

On how many of the 500 tasks did the result change, in either direction?

<div slot="reveal">

**61.** Five more in total, but not five tasks changed. 33 tasks went from failed to solved, and 28 from solved to failed. The score is almost the same, and the list of solved tasks is not. You will count them yourself in step 4.

</div>
</predict-q>

## Play

Answer the five items as a model would: with text. Then press **Mark my paper**.

1. Answer item 1 correctly, in a full sentence. Do both marking rules find your number?
2. Item 4 asks for a name in management. Decide first, then mark. Do you agree with the key?
3. In item 5 you choose the repair of one line of Python. Try the other two repairs as well. Which tests fail?

<bench-exam id="bx"></bench-exam>

The player follows the item that you touched last, from the file to the score.

<flow-player flow="one-item" input-from="#bx" title="One item on its way to a percentage"></flow-player>

## The idea

**A benchmark score is the share of a fixed list of tasks that a model, inside one program, got past one marking rule on one day. It measures that. "Good at maths" or "a good programmer" is your conclusion, not the measurement.**

So a score has four parts. Change any of them and the number moves, with the same model:

| Part | Question to ask | In our five items |
|---|---|---|
| **Items** | What do the tasks look like? | School sums, exam questions, one bug in a Python library |
| **Program** | Who writes the prompt, gives the tools, sets the limits? | You, with this page |
| **Marking** | What exactly counts as right? | A number after `####`, a letter, or all tests green |
| **Average** | Out of how many, and of which kinds? | 2 + 2 + 1 |

The program is called the evaluation [[harness]]. It takes an item from the file, builds a prompt, reads the reply, cuts out the answer and compares it with the key.

<figure class="hand-note">
<svg viewBox="0 0 470 170" role="img" aria-label="An item becomes a prompt, a reply, a piece cut out of the reply, and one or zero. The harness does all steps except the reply. All ones and zeros are averaged.">
  <text x="10" y="50" font-size="19">item</text>
  <path class="ink" d="M52 44 L82 44 M75 38 L83 44 L75 50"/>
  <text x="90" y="50" font-size="19">prompt</text>
  <path class="ink" d="M154 44 L184 44 M177 38 L185 44 L177 50"/>
  <text x="192" y="50" font-size="19">reply</text>
  <path class="ink hl" d="M190 58 Q212 63 236 57"/>
  <path class="ink" d="M242 44 L272 44 M265 38 L273 44 L265 50"/>
  <text x="280" y="50" font-size="19">cut out</text>
  <path class="ink" d="M344 44 L374 44 M367 38 L375 44 L367 50"/>
  <text x="382" y="50" font-size="19">1 or 0</text>
  <text x="174" y="84" font-size="15" class="soft">only this is the model</text>
  <path class="ink" d="M404 60 L404 100 M398 93 L404 101 L410 93"/>
  <text x="330" y="124" font-size="19">average of all</text>
  <text x="10" y="124" font-size="17">the rest is somebody's code</text>
  <path class="ink hl" d="M10 132 Q104 139 206 131"/>
</svg>
</figure>

The three benchmarks, from cheap to costly marking:

- **GSM8K** (2021): 1,319 school maths problems in its test file. The answer is a number.
- **MMLU-Pro** (2024): 12,032 exam questions from many subjects, most with ten options. The answer is a letter.
- **SWE-bench Verified** (2024): 500 real issues from 12 Python projects, chosen by people from a larger set. The answer is a change to the code, and the project's own tests decide.

You know this shape. A benchmark is a public test suite, and a score is its share of green tests. As with any suite, green says that these tests passed. One thing is worse here: you did not write the suite, and it was not written for your product.

<predict-q id="p-point" kind="number" answer="5" tolerance="0">

SWE-bench Verified has 500 tasks. One point more, say from 72% to 73%, is how many tasks?

<div slot="reveal">

**5 tasks.** On MMLU-Pro one point is about 120 questions. The same "+1" is not the same evidence.

</div>
</predict-q>

## Code along

You write the marking for each benchmark, then compare two real results.

### Step 1: find the number

A model writes a paragraph, and the key says `18`. Two rules from EleutherAI's evaluation harness, a widely used open-source program:

- **Strict:** the number after `####`. The prompt shows five solved examples that end like that, so a model can copy the form.
- **Flexible:** the last number anywhere in the reply.

<py-cell id="s1-number" title="Step 1 · two rules for one reply" uses="bench_items">
<script type="text/x-python" data-part="starter">
import re

def clean(number):
    number = re.sub(____, "", number)              # "$70,000" becomes "70000"
    return re.sub(r"\.$", "", number).strip()      # a full stop at the end goes too

def strict(reply):
    found = re.search(r"#### (\-?[0-9\.\,]+)", reply)
    return clean(found.group(1)) if found else None

def flexible(reply):
    found = re.findall(r"-?[$0-9.,]{2,}|-?[0-9]+", reply)
    return clean(____) if found else None          # the last one

print(GSM8K[1]["question"], "\n")
for reply in ["80000 * 1.5 = 120000 and 200000 - 130000 = 70000\n#### 70,000", "His profit is $70,000.", "He makes $195,000."]:
    print(f"strict {strict(reply)}   flexible {flexible(reply)}   key {GSM8K[1]['answer']}   {reply!r}")
</script>
<script type="text/x-python" data-part="solution">
import re

def clean(number):
    number = re.sub(r"[,$]", "", number)           # "$70,000" becomes "70000"
    return re.sub(r"\.$", "", number).strip()      # a full stop at the end goes too

def strict(reply):
    found = re.search(r"#### (\-?[0-9\.\,]+)", reply)
    return clean(found.group(1)) if found else None

def flexible(reply):
    found = re.findall(r"-?[$0-9.,]{2,}|-?[0-9]+", reply)
    return clean(found[-1]) if found else None     # the last one

print(GSM8K[1]["question"], "\n")
for reply in ["80000 * 1.5 = 120000 and 200000 - 130000 = 70000\n#### 70,000", "His profit is $70,000.", "He makes $195,000."]:
    print(f"strict {strict(reply)}   flexible {flexible(reply)}   key {GSM8K[1]['answer']}   {reply!r}")
</script>
<script type="text/x-python" data-part="check">
try:
    _c, _f = clean("$70,000."), flexible("First 12, then 1,300 and at last 45.")
except Exception as error:
    raise AssertionError(f"Your code raised {type(error).__name__}: {error}. The first gap is a pattern in quotes, the second takes one item of the list found.") from None
assert _c == "70000", f"clean('$70,000.') should be '70000'. Yours: {_c!r}. The pattern must match a comma or a dollar sign: r'[,$]'"
assert _f != "12", "You took the first number. The rule takes the last: found[-1]"
assert _f == "45", f"The last number of 'First 12, then 1,300 and at last 45.' is 45. Yours: {_f!r}"
assert strict("The answer is 18.") is None, "Without #### the strict rule finds nothing."
</script>
<div data-hint>A set of characters in a pattern goes in square brackets. You want two of them: the comma and the dollar sign.</div>
<div data-hint><code>r"[,$]"</code> and <code>found[-1]</code></div>
</py-cell>

"His profit is $70,000." is right. Strict marking gives it 0, flexible gives it 1.

Look at the third reply too. If "increased the value by 150%" is read as 150% of everything Josh paid, 130,000, he makes 195,000. The key uses the price of the house alone: 150% of 80,000 is 120,000 more, so 200,000 minus 130,000. A careful reader can miss this item. **A key is an opinion that somebody wrote down.**

### Step 2: the letter, and what guessing adds

MMLU-Pro asks for a letter. The project's marking code looks for `answer is (X)`, then tries two looser patterns. If all fail, it picks a random letter.

That sounds odd, but a model that knows nothing gets points in any multiple-choice test. The score of pure guessing is the [[chance level|chance-level]].

<py-cell id="s2-chance" title="Step 2 · what a guesser scores" uses="bench_items">
<script type="text/x-python" data-part="starter">
item = MMLU_PRO[0]
print(item["question"])
print("  ".join(f"{x} {text}" for x, text in zip("ABCDEFGHIJ", item["options"])))
print("found:", letter("30% of 32 is 9.60, so the answer is (F)."), "  key:", item["answer"], "\n")

def score(known, options):
    """Expected score of a model that knows a share of the answers and guesses all the others."""
    return known + ____                      # what it does not know, times the chance of a lucky guess

print("knows   4 options   10 options")
for known in (0, 0.4, 0.8):
    print(f"{known:4.0%} {score(known, 4):10.0%} {score(known, 10):12.0%}")
</script>
<script type="text/x-python" data-part="solution">
item = MMLU_PRO[0]
print(item["question"])
print("  ".join(f"{x} {text}" for x, text in zip("ABCDEFGHIJ", item["options"])))
print("found:", letter("30% of 32 is 9.60, so the answer is (F)."), "  key:", item["answer"], "\n")

def score(known, options):
    """Expected score of a model that knows a share of the answers and guesses all the others."""
    return known + (1 - known) / options     # what it does not know, times the chance of a lucky guess

print("knows   4 options   10 options")
for known in (0, 0.4, 0.8):
    print(f"{known:4.0%} {score(known, 4):10.0%} {score(known, 10):12.0%}")
</script>
<script type="text/x-python" data-part="check">
try:
    _none, _all, _half = score(0, 4), score(1, 4), score(0.5, 10)
except Exception as error:
    raise AssertionError(f"score raised {type(error).__name__}: {error}. The gap is (1 - known) / options.") from None
assert abs(_none - 0.25) < 1e-9, f"A model that knows nothing gets 1 of 4 right by luck: 0.25. Yours: {_none}"
assert abs(_all - 1) < 1e-9, f"A model that knows everything has nothing to guess, so it scores 1. Yours: {_all}. Only the part it does NOT know, 1 - known, is guessed."
assert abs(_half - 0.55) < 1e-9, f"Knows half, guesses the rest of ten options: 0.5 + 0.5 / 10 = 0.55. Yours: {_half}"
</script>
<div data-hint>It guesses on a share of <code>1 - known</code>, and one guess in <code>options</code> is right.</div>
<div data-hint><code>(1 - known) / options</code></div>
</py-cell>

A model that knows 40% scores 55% with four options and 46% with ten. The older test MMLU has four options, MMLU-Pro up to ten. So the two scores cannot be compared, even if every question were equally hard.

### Step 3: the patch and its tests

The issue in the library astropy: when models are nested, a function called `separability_matrix` says that every output depends on every input. The repair in the project changed one word:

```
- cright[-right.shape[0]:, -right.shape[1]:] = 1
+ cright[-right.shape[0]:, -right.shape[1]:] = right
```

`right` is a small table of 0 and 1, already worked out for the inner model. The bug wrote 1 into every cell instead of copying it.

Two lists of tests decide. **[[Fail-to-pass|fail-to-pass]]** tests fail before the repair and must pass after it: is the bug gone? **Pass-to-pass** tests passed before and must still pass: did you break something else? The task counts as resolved only if both lists are fully green. There is no half point: a patch that breaks a test which used to pass is not a repair.

<py-cell id="s3-patch" title="Step 3 · repair the line, then decide" uses="bench_items">
<script type="text/x-python" data-part="starter">
def block(right):
    """What goes into the table. `right` is a list of rows, such as [[1, 0], [0, 1]]."""
    return ____                              # the bug: [[1] * len(right[0]) for _ in right]

def resolved(results):
    """results: {name of a test: did it pass?}"""
    return all(results[t] for t in FAIL_TO_PASS) and ____

def before(right):
    return [[1] * len(right[0]) for _ in right]

for name, patch in (("before", before), ("yours", block)):
    results = run_tests(make_cstack(patch))
    print(f"{name:7} resolved: {resolved(results)}   failed: {[t for t, ok in results.items() if not ok]}")
print("fail-to-pass:", FAIL_TO_PASS, "  pass-to-pass:", len(PASS_TO_PASS), "tests here")
</script>
<script type="text/x-python" data-part="solution">
def block(right):
    """What goes into the table. `right` is a list of rows, such as [[1, 0], [0, 1]]."""
    return right

def resolved(results):
    """results: {name of a test: did it pass?}"""
    return all(results[t] for t in FAIL_TO_PASS) and all(results[t] for t in PASS_TO_PASS)

def before(right):
    return [[1] * len(right[0]) for _ in right]

for name, patch in (("before", before), ("yours", block)):
    results = run_tests(make_cstack(patch))
    print(f"{name:7} resolved: {resolved(results)}   failed: {[t for t, ok in results.items() if not ok]}")
print("fail-to-pass:", FAIL_TO_PASS, "  pass-to-pass:", len(PASS_TO_PASS), "tests here")
</script>
<script type="text/x-python" data-part="check">
_table = [[1, 1, 0], [1, 1, 0], [0, 0, 1]]
_ok = {t: True for t in TESTS}
try:
    _b, _r = block(_table), resolved(_ok)
except Exception as error:
    raise AssertionError(f"Your code raised {type(error).__name__}: {error}. The first gap is a name, the second is another all(...).") from None
assert _b == _table, f"The inner table {_table} should arrive unchanged. Yours: {_b}. Copy it: return right"
assert _r is True, "With every test green the task is resolved, so resolved should return True."
assert not resolved({**_ok, PASS_TO_PASS[0]: False}), "A patch that breaks a test which used to pass is not a repair. Check PASS_TO_PASS as well."
assert not resolved({**_ok, FAIL_TO_PASS[1]: False}), "One of the two fail-to-pass tests failed, so the bug is not fully gone."
</script>
<div data-hint>The upstream repair wrote <code>right</code> where the bug wrote <code>1</code>.</div>
<div data-hint><code>all(results[t] for t in PASS_TO_PASS)</code></div>
</py-cell>

The official task has 2 fail-to-pass and 13 pass-to-pass tests. We rebuilt the two and 11 of the 13. The other two never reach this line.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Fail-to-pass: red before, green after. Pass-to-pass: green before, green after. Resolved needs both lists.">
  <text x="96" y="26" font-size="16" class="soft">before</text>
  <text x="196" y="26" font-size="16" class="soft">after</text>
  <text x="8" y="64" font-size="17">bug gone?</text>
  <path class="ink no" d="M108 50 L126 68 M126 50 L108 68"/>
  <path class="ink" d="M146 60 L182 60 M175 54 L183 60 L175 66"/>
  <path class="ink hl" d="M202 60 L210 68 L226 48"/>
  <text x="8" y="112" font-size="17">rest ok?</text>
  <path class="ink hl" d="M106 108 L114 116 L130 96"/>
  <path class="ink" d="M146 108 L182 108 M175 102 L183 108 L175 114"/>
  <path class="ink hl" d="M202 108 L210 116 L226 96"/>
  <text x="8" y="160" font-size="18">all green: 1. one red: 0.</text>
</svg>
</figure>

### Step 4: read a real score

Now the two results from Predict. `RUN_OLD` and `RUN_NEW` hold a 1 or a 0 for each of the 500 tasks, copied from the public page.

The [[standard error|standard-error]] says how far a score typically is from what the model would get on endless tasks of the same kind. [Just enough statistics](#/l/11-evals/just-enough-statistics) builds it.

<py-cell id="s4-score" title="Step 4 · the same model, twice" uses="bench_items">
<script type="text/x-python" data-part="starter">
import math

def standard_error(p, n):
    return math.sqrt(____)

def changed(a, b):
    """How many tasks have a different result?"""
    return sum(____ for x, y in zip(a, b))

old, new = all_tasks(RUN_OLD), all_tasks(RUN_NEW)
for name, run in (("version 1", old), ("version 2", new)):
    p, n = sum(run) / len(run), len(run)
    print(f"{name}: {sum(run)} of {n} = {p:.1%}, give or take {1.96 * standard_error(p, n):.1%}")
print("changed:", changed(old, new), "  newly solved:", sum(y > x for x, y in zip(old, new)), "  lost:", sum(y < x for x, y in zip(old, new)))
print("\nproject        tasks  version 1  version 2")
for repo in RUN_OLD:
    print(f"{repo:14}{len(RUN_OLD[repo]):5}{sum(RUN_OLD[repo]):10}{sum(RUN_NEW[repo]):10}")
</script>
<script type="text/x-python" data-part="solution">
import math

def standard_error(p, n):
    return math.sqrt(p * (1 - p) / n)

def changed(a, b):
    """How many tasks have a different result?"""
    return sum(x != y for x, y in zip(a, b))

old, new = all_tasks(RUN_OLD), all_tasks(RUN_NEW)
for name, run in (("version 1", old), ("version 2", new)):
    p, n = sum(run) / len(run), len(run)
    print(f"{name}: {sum(run)} of {n} = {p:.1%}, give or take {1.96 * standard_error(p, n):.1%}")
print("changed:", changed(old, new), "  newly solved:", sum(y > x for x, y in zip(old, new)), "  lost:", sum(y < x for x, y in zip(old, new)))
print("\nproject        tasks  version 1  version 2")
for repo in RUN_OLD:
    print(f"{repo:14}{len(RUN_OLD[repo]):5}{sum(RUN_OLD[repo]):10}{sum(RUN_NEW[repo]):10}")
</script>
<script type="text/x-python" data-part="check">
try:
    _s, _c = standard_error(0.5, 100), changed([1, 1, 0, 0], [1, 0, 1, 0])
except Exception as error:
    raise AssertionError(f"Your code raised {type(error).__name__}: {error}. The gaps are p * (1 - p) / n and x != y.") from None
assert abs(_s - 0.05) < 1e-9, f"For 50 of 100 the standard error is 0.05. Yours: {_s:.4f}. Inside the root: p * (1 - p) / n"
assert _c != 0, "One task was won and one was lost. If you add y - x, they cancel and the change is hidden. Count x != y."
assert _c == 2, f"[1, 1, 0, 0] against [1, 0, 1, 0] differs in 2 places. Yours: {_c}"
</script>
<div data-hint>The formula is √(p × (1 − p) ÷ n).</div>
<div data-hint><code>p * (1 - p) / n</code> and <code>x != y</code></div>
</py-cell>

Each score is good to about ±4 points, and the gap is 1 point. 61 tasks changed, 33 one way and 28 the other. A fair coin splits 61 throws at least that unevenly about 6 times in 10. So this is no evidence that version 2 is better. [Is B really better than A?](#/l/11-evals/comparing-two-versions) shows the full test.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Two bars of 500 tasks. 331 solved by both, 28 only by version 1, 33 only by version 2, 108 by neither. The totals look alike, the middle differs.">
  <path class="ink" d="M16 44 L444 44 L444 78 L16 78 Z M300 44 L300 78 M324 44 L324 78 M352 44 L352 78"/>
  <text x="96" y="67" font-size="18">both: 331</text>
  <text x="366" y="67" font-size="16">none: 108</text>
  <text x="252" y="30" font-size="16">only old: 28</text>
  <path class="ink" d="M306 34 L311 42"/>
  <text x="268" y="106" font-size="16">only new: 33</text>
  <path class="ink" d="M336 92 L338 80"/>
  <path class="ink hl" d="M300 114 Q326 120 354 113"/>
  <text x="16" y="136" font-size="17">the score hides these two boxes</text>
</svg>
</figure>

Why did 61 change? The driving program is new, and a model does not do the same thing twice. From this data nobody can say how much each contributes. The page warns that "results of release 1.x and 2.x are not necessarily comparable to each other".

The last table shows another thing. Django is one project of twelve and has 231 of the 500 tasks, 46%. Of those 231, version 1 solved 172 and version 2 solved 181. On the other 269 tasks, version 1 is ahead.

## Break it

<break-it id="b1">

**Experiment 1: six right answers.** Item 1, the ducks. The key is 18. Here are six replies, **typed by us**. All six say 18.

<predict-q id="b1-p" kind="number" answer="1" tolerance="0">

How many of the six does the strict rule mark as right?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · six ways to say 18" uses="bench_items">
<script type="text/x-python" data-part="starter">
print("strict  flexible  reply")
for reply in SAME_18:
    print(f"{str(strict(reply)):7} {str(flexible(reply)):9} {reply!r}")
unsure = "I am not sure. Maybe 20, maybe 18."
print(f"\n{str(strict(unsure)):7} {str(flexible(unsure)):9} {unsure!r}")
</script>
</py-cell>

<div slot="why">

**One. The flexible rule finds four.** "#### $18" fails the strict rule, because a dollar sign is not a digit. "She makes $18 a day by selling 9 eggs at $2." ends with another number, so the flexible rule reads 2. "Eighteen dollars." has no digits.

The last line is the other side: a reply that does not know gets the point, because 18 happens to come last.

So a chatty model can score lower than a silent one with the same skill. If you run a benchmark yourself and the score looks strange, read twenty replies that were marked wrong before you say anything about the model.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a wrong repair.** An engineer in a hurry reasons: "In the failing tests the inner table has ones on the diagonal and zeros elsewhere. So I write that." The patch puts `np.eye(...)`, a diagonal, where `right` belongs. It never looks at the inner model.

<predict-q id="b2-p" kind="choice">

What do the 13 rebuilt tests say?

- The two fail-to-pass tests still fail
- The bug is gone, but some pass-to-pass tests break
- <span data-correct>All 13 pass</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · green, and wrong" uses="bench_items">
<script type="text/x-python" data-part="starter">
def diagonal(right):
    return [[int(i == j) for j in range(len(right[0]))] for i in range(len(right))]

results = run_tests(make_cstack(diagonal))
print("passed:", sum(results.values()), "of", len(results))

# our own test: a shift, next to a nested pair of a rotation and a scale. A rotation mixes its two inputs.
nested = sh1 & (rot & scl1)
for name, patch in (("upstream repair", lambda right: right), ("diagonal", diagonal)):
    print(name)
    for row in depends(nested, make_cstack(patch)):
        print("   ", row)
</script>
</py-cell>

<div slot="why">

**All 13 pass, and the patch is wrong.** In both fail-to-pass tests the inner models do not mix their inputs, so their table is a diagonal. Put a rotation inside and the patch claims that its outputs are independent. The rows `[0, 1, 1, 0]` became `[0, 1, 0, 0]` and `[0, 0, 1, 0]`.

A task on SWE-bench is resolved when **the listed tests** pass. That is much stronger than a person's impression, and weaker than "the bug is fixed". (We ran our rebuilt tests, not the official ones.)

It goes the other way too: tests can reject a correct change, because they ask for a detail that the issue never mentions. How benchmarks go bad, and how they leak into training data, is the lesson [Why benchmarks saturate and leak](#/l/11-evals/why-benchmarks-break).

</div>
</break-it>

## In real models

What we expect to last:

- **The harness is part of the score.** With the same model a better driving program solves more. A score belongs to the pair.
- **A benchmark measures what can be marked.** A number, a letter and a test are easy to mark. Clear writing, good questions and a small readable patch are not, so they are missing from the table.
- **Costs and tries are often missing too.** Ask what one attempt cost and whether the model had more than one. [Pass@k and pass^k](#/l/11-evals/repeated-runs) are different numbers.
- **Not every ranking has a key.** Some come from people who vote. That is [Arenas and Elo](#/l/11-evals/arenas-and-elo).

<right-now checked="2026-12-26">

**SWE-bench Verified, on its own page.** <claim-tag kind="documented"></claim-tag> The newest entry is from 26 February 2026.

| Model | Driving program | Score |
|---|---|---|
| Claude 4.5 Opus | live-SWE-agent | 79.2% |
| Claude 4.5 Opus (high) | mini-SWE-agent 2.0.0 | 76.8% |
| Gemini 3 Flash (high) | mini-SWE-agent 2.0.0 | 75.8% |
| GPT 5.2 (high) | mini-SWE-agent 2.0.0 | 72.8% |

The first two rows are the same model, 12 tasks apart (the effort setting differs as well: medium and high). OpenAI stopped reporting this benchmark in February 2026. [Following an AI conversation](#/l/0-start/follow-an-ai-conversation) has that story.

**MMLU-Pro's key was corrected.** Its page says that 15 medical answers were fixed in April 2025. Scores from before and after are not quite the same exam.

Sources: [SWE-bench](https://www.swebench.com/) · [MMLU-Pro](https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro)

</right-now>

<wild-card id="anthropic-opus-flight-upgrade"></wild-card>

**What to do with this as an engineer**

1. Before you quote a benchmark, open its file and read ten items. It takes 15 minutes.
2. Use public scores to make a **shortlist** of three models. Choose among them with [your own test set](#/l/11-evals/golden-datasets).
3. Compare only rows with the same benchmark version, the same harness and the same effort.
4. Turn points into tasks. Below ten tasks on 500, treat the two as equal.
5. If the results per task are public, look at which tasks changed.

## Go deeper

### A score in minutes: the time horizon

A percentage says nothing about how hard the tasks were. The research group METR reports a different number. They timed skilled people on software tasks, from seconds to many hours. Then they let a model try each task several times and draw a curve: how does its success fall as tasks get longer for people?

The curve has a simple form. With $x = \log_2(\text{minutes})$, so that each step is a doubling, the chance of success is $p = 1 / (1 + e^{-(a + b x)})$. The task length at which the curve crosses 50% is the model's [[time horizon|time-horizon]].

Turn the formula round and you get the length for any chance: $a + b x = \ln(p / (1 - p))$. Your data is METR's: 1,056 runs of GPT-5 on 228 tasks (METR, CC BY 4.0). `fit` finds a and b, weighting the tasks as METR does.

<py-cell id="d1-horizon" title="Exercise · from a curve to minutes" uses="bench_items">
<script type="text/x-python" data-part="starter">
import math

def horizon(p, a, b):
    """The task length in minutes at which the curve gives a chance of p."""
    x = ____                                 # solve a + b * x = ln(p / (1 - p))
    return ____                              # x counts doublings of one minute

a, b = fit(GPT5_RUNS)
print(f"a = {a:.2f}, b = {b:.2f}")
for p in (0.5, 0.8, 0.9):
    print(f"{p:.0%} success at {horizon(p, a, b):6.1f} minutes")

print("\nperson needs     runs that passed")
for low, high in ((0, 4), (4, 15), (15, 60), (60, 240), (240, 960), (960, 9999)):
    part = [t for t in GPT5_RUNS if low < t[0] <= high]
    print(f"{low:4} to {high:4} min   {sum(t[1] for t in part):3} of {sum(t[2] for t in part)}")
</script>
<script type="text/x-python" data-part="solution">
import math

def horizon(p, a, b):
    """The task length in minutes at which the curve gives a chance of p."""
    x = (math.log(p / (1 - p)) - a) / b      # solve a + b * x = ln(p / (1 - p))
    return 2 ** x                            # x counts doublings of one minute

a, b = fit(GPT5_RUNS)
print(f"a = {a:.2f}, b = {b:.2f}")
for p in (0.5, 0.8, 0.9):
    print(f"{p:.0%} success at {horizon(p, a, b):6.1f} minutes")

print("\nperson needs     runs that passed")
for low, high in ((0, 4), (4, 15), (15, 60), (60, 240), (240, 960), (960, 9999)):
    part = [t for t in GPT5_RUNS if low < t[0] <= high]
    print(f"{low:4} to {high:4} min   {sum(t[1] for t in part):3} of {sum(t[2] for t in part)}")
</script>
<script type="text/x-python" data-part="check">
try:
    _h, _e = horizon(0.5, 3, -1), horizon(0.8, 3, -1)
except Exception as error:
    raise AssertionError(f"horizon raised {type(error).__name__}: {error}. First x = (math.log(p / (1 - p)) - a) / b, then 2 ** x.") from None
assert abs(_h - 3) > 1e-9, "You returned x. It counts doublings, so the length is 2 ** x minutes."
assert abs(_h - 8) < 1e-9, f"With a = 3 and b = -1 the curve crosses 50% at x = 3, which is 2 ** 3 = 8 minutes. Yours: {_h:.2f}. At 50% the logarithm is 0, so x = -a / b."
assert _e < _h, f"To succeed more often, the tasks must be SHORTER. Yours: {_e:.1f} minutes at 80% and {_h:.1f} at 50%. Check the sign: (log - a) / b"
assert abs(_e - 2 ** (3 - math.log(4))) < 1e-9, f"At 80% the logarithm is ln(4) = 1.39. With a = 3 and b = -1 that gives 3.06 minutes. Yours: {_e:.2f}"
</script>
<div data-hint>Move <code>a</code> to the other side, then divide by <code>b</code>. <code>math.log</code> is the natural logarithm.</div>
<div data-hint><code>(math.log(p / (1 - p)) - a) / b</code> and <code>2 ** x</code></div>
</py-cell>

**203 minutes at 50%, 38 minutes at 80%.** METR publishes the same two numbers, and for the first a 95% range of 113 to 406 minutes. So "3 hours 23 minutes" is really "between two and seven hours".

How to read it:

- **It is not how long the model works alone.** METR: "It's a measure of the difficulty of a task, rather than the time an AI spends to complete the task."
- **50% is a low bar.** For a job without supervision the 80% number is closer to your need, and it is five times shorter.
- **The curve is smoother than the data.** The model passed 31 of 95 runs on tasks of 1 to 4 hours, and 80 of 189 on tasks of 4 to 16 hours. Length is only one reason why a task is hard.
- **The top is thin.** Only 4 of the 228 tasks need more than 16 hours. METR says that "measurements above 16 hrs are unreliable with our current task suite".
- **The people had little context,** like a new colleague. In a project you know well you are faster than their clock.

The famous claim that this horizon doubles about every seven months is from METR's paper of March 2025. The page was last updated on 8 September 2026 and says that it "is no longer actively updated".

### Weigh the tasks for your own work

An average hides its recipe. SWE-bench Verified is 46% Django. If you write scientific Python, that recipe is not yours. Nothing stops you from making your own average out of the published results.

<py-cell id="d2-mix" title="Exercise · the same results, your recipe" uses="bench_items">
<script type="text/x-python" data-part="starter">
def rate(tasks):
    return sum(tasks) / len(tasks)

def mixed(run, mix):
    """run: {project: [1, 0, ...]}   mix: {project: share of your work}, the shares add up to 1"""
    return sum(____ for project, share in mix.items())

MINE = {"sympy": 0.5, "scikit-learn": 0.3, "pytest": 0.2}
for name, run in (("version 1", RUN_OLD), ("version 2", RUN_NEW)):
    no_django = [x for project, tasks in run.items() if project != "django" for x in tasks]
    print(f"{name}   all {rate(all_tasks(run)):.1%}   without Django {rate(no_django):.1%}   my mix {mixed(run, MINE):.1%}")
</script>
<script type="text/x-python" data-part="solution">
def rate(tasks):
    return sum(tasks) / len(tasks)

def mixed(run, mix):
    """run: {project: [1, 0, ...]}   mix: {project: share of your work}, the shares add up to 1"""
    return sum(share * rate(run[project]) for project, share in mix.items())

MINE = {"sympy": 0.5, "scikit-learn": 0.3, "pytest": 0.2}
for name, run in (("version 1", RUN_OLD), ("version 2", RUN_NEW)):
    no_django = [x for project, tasks in run.items() if project != "django" for x in tasks]
    print(f"{name}   all {rate(all_tasks(run)):.1%}   without Django {rate(no_django):.1%}   my mix {mixed(run, MINE):.1%}")
</script>
<script type="text/x-python" data-part="check">
_run = {"x": [1, 1, 1, 0], "y": [0, 1]}
try:
    _m = mixed(_run, {"x": 0.2, "y": 0.8})
except Exception as error:
    raise AssertionError(f"mixed raised {type(error).__name__}: {error}. For each project: share * rate(run[project])") from None
assert abs(_m - 0.55) < 1e-9, f"x passes 75% and counts 0.2, y passes 50% and counts 0.8: 0.15 + 0.40 = 0.55. Yours: {_m:.3f}. Use the RATE of a project, not its number of solved tasks."
</script>
<div data-hint>One project adds its share of your work times its pass rate.</div>
<div data-hint><code>share * rate(run[project])</code></div>
</py-cell>

Over all tasks version 2 leads, 72.8% to 71.8%. Without Django version 1 leads, 69.5% to 68.0%. In our invented mix version 1 leads as well, 75.4% to 74.3%. All of these gaps are within the noise, so do not switch to version 1 now. The lesson is about the average: **who is first can depend on which tasks somebody happened to collect.**

### What each kind of marking misses

| Marking | Cheap and exact, but… | Seen on this page |
|---|---|---|
| Extracted number | Form can cost a right answer its point | "#### $18" |
| Multiple choice | Luck, and options that are all defensible | Item 4: we would also accept "Workload balancing" |
| Hidden tests | Pass for a wrong change if the tests are thin | The diagonal |
| Length for people | Few long tasks, wide ranges | 4 tasks above 16 hours |

Item 4 is our opinion, not a proven fault. The key says "Work specialisation". Ask two colleagues.

### Common mistakes, and how to notice them

| Symptom | Usual cause | What to do |
|---|---|---|
| Your run scores 15 points below the published one | Another prompt, fewer examples, strict marking | Read 20 replies marked wrong |
| "Model X beats Y", from two different posts | Different harness or effort | Find one table that ran both |
| A model wins the benchmark and loses in your product | Other tasks, other mix | Your own set decides |
| The score went up, the harness was updated the same week | You changed two things | Run the old model on the new harness |
| A percentage with two decimals on 500 tasks | False precision: one task is 0.2 points | Print the count and a range |

### In production

- **Run a public benchmark yourself for one reason:** to check that a setup is not broken. A compressed or self-hosted model that drops 10 points against its card has a fault in the template or the settings.
- **Copy the method, not the items.** Fail-to-pass and pass-to-pass work for your repository. Take 30 closed bugs, go back to the commit before each, and let an agent try. [Grade the final result](#/l/11-evals/agent-evals-final-result) builds such a checker.
- **Keep your items private.** A public item may be in the training data of the next model. For that reason some benchmarks hide their questions. We print none of the hidden ones.

### Harder exercises

1. Write a reply for item 1 that says 20 and that the flexible rule marks as right. Then write a marking rule that catches it.
2. Find another wrong patch for step 3 that passes all 13 tests. Then add the smallest test that stops both.
3. Fit the time horizon without the 82 tasks of 4 minutes or less. How far do 50% and 80% move, and what does that say about the choice of tasks?

### Interview questions

**"A new model scores 2 points higher on SWE-bench Verified. Do we switch?"**
Two points are 10 tasks of 500, and one score is good to about ±4 points. I check that both ran in the same harness at the same effort. Then I put the new model on my shortlist and run our own tasks, with cost and time next to quality.

**"What does 'resolved' mean on SWE-bench?"**
The model's patch is applied to the repository. All tests that showed the bug must now pass, and all listed tests that passed before must still pass. It does not mean that a maintainer would merge it, or that the fix is right in cases without a test.

**"METR says a model has a time horizon of three hours. Can I leave it alone for three hours?"**
No. It means tasks that take a skilled person three hours, solved in half of the tries. For 80% the length was about five times shorter in the case I worked through. And it is measured on software tasks with a clear end, not on my work.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which four parts make up a benchmark score, besides the model?

<div slot="answer">

The items, the harness (prompt, tools, limits), the marking rule, and the average (how many tasks and in what mix). Change one and the score moves with the same model.

</div>
</recall-q>
<recall-q id="r2">

One model scored 71.8% and 72.8% on 500 tasks. What did we find task by task, and what follows?

<div slot="answer">

61 tasks changed: 33 newly solved, 28 lost. Each score is good to about ±4 points, so one point says nothing about which setup is better.

</div>
</recall-q>
<recall-q id="r3">

A patch passes every fail-to-pass and pass-to-pass test. What do you know, and what not?

<div slot="answer">

The listed tests pass, so the task counts as resolved. You do not know that the bug is fixed in cases without a test. Our diagonal patch passed all 13 rebuilt tests and was wrong for a nested rotation.

</div>
</recall-q>
<recall-q id="r4">

What does a time horizon of 203 minutes mean?

<div slot="answer">

On tasks that take a skilled person about 203 minutes, the curve gives the model a 50% chance. It describes the difficulty of the tasks, not how long the model works alone. At 80% it was 38 minutes.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="swe-bench-leaderboards,metr-time-horizons,swe-bench-paper,gsm8k-repo,mmlu-pro-dataset,lm-evaluation-harness-gsm8k,metr-time-horizon-paper"></res-list>
