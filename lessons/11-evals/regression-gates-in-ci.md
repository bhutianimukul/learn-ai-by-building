---
id: 11-evals/regression-gates-in-ci
title: Evals in the workflow 1: regression gates in CI
build: A gate that compares two eval runs and answers with an exit code. It refuses missing evidence, protects a short list of must-pass examples, does not go red on noise, and comes with its own false-alarm rate and a GitHub Actions workflow to run it.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["eval-basics"]
widget: regression-gates-in-ci
sources:
  - GitHub Docs, Workflow syntax for GitHub Actions | https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | opened 2026-12-26
  - GitHub Docs, Events that trigger workflows | https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows | opened 2026-12-26
  - GitHub Docs, About protected branches | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches | opened 2026-12-26
  - GitHub Docs, Troubleshooting required status checks | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks | opened 2026-12-26
  - GitHub Docs, Setting exit codes for actions | https://docs.github.com/en/actions/how-tos/create-and-publish-actions/set-exit-codes | opened 2026-12-26
  - GitHub Docs, Secure use reference | https://docs.github.com/en/actions/reference/security/secure-use | opened 2026-12-26
  - GitHub, actions/checkout releases | https://github.com/actions/checkout/releases | opened 2026-12-26
  - GitHub, actions/setup-python releases | https://github.com/actions/setup-python/releases | opened 2026-12-26
  - GitHub, actions/upload-artifact releases | https://github.com/actions/upload-artifact/releases | opened 2026-12-26
  - OpenAI, Evaluation best practices | https://developers.openai.com/api/docs/guides/evaluation-best-practices | opened 2026-12-26
---

A colleague edits one line of a prompt and opens a pull request. The tests are green, because no test reads the model's answers. An eval would have noticed, if somebody had run it. A [[gate|release-gate]] in CI runs it for them, and blocks the merge when quality drops.

The script behind such a gate is short. The hard part is that a pass rate moves on its own. In this lesson you write the gate, and then you test the gate.

### What runs on this page

- **Two real eval runs.** They are the grades from [Your first eval](#/l/8-building/first-eval): a recording of a small open model, SmolLM2-1.7B-Instruct, that sorted the same 100 support messages under prompt A and under prompt B.
- **Simulated pull requests.** To see how often a gate is wrong, you need hundreds of pull requests whose true effect is known. We make them up from settings that are printed beside them.
- **A workflow file for GitHub Actions**, as text. **We did not run that workflow.** We ran the gate script in a terminal, and we read every setting in GitHub's docs on 26 December 2026.

## Predict

A pull request changes a comment. The prompt, the model and the code stay the same. CI runs the eval twice, once for main and once for the pull request, on the same 100 examples. The model is not deterministic: on 20 of the examples it passes in about half of its runs.

The gate says: fail if the pull request passes fewer examples than main.

<predict-q id="p-false" kind="choice">

How often does this gate block the pull request that changed nothing?

- Almost never
- About 1 time in 20
- <span data-correct>More than 4 times in 10</span>
- Always

<div slot="reveal">

**More than 4 times in 10.** Each run is a new draw of those 20 examples. The second score is higher about as often as it is lower, and sometimes they tie. In 500 simulated pull requests that changed nothing, this gate went red on 44.6%.

After a week of that, people press "re-run" without reading. A gate that nobody believes protects nothing.

</div>
</predict-q>

## Play

Each square is one simulated pull request, and ✗ means the job went red. Try three things:

1. Read the first number: pull requests that break nothing. Then switch the rule to **the range**.
2. Stay on **the range** and move the slider to **10 in 100**. How many bad changes get in? Now take 400 examples.
3. Pick one pull request below the grid and tick **15 grades never came back**. Look at the exit code.

<gate-bench id="bench"></gate-bench>

The player follows the pull request you picked through the job.

<flow-player flow="gate-run" input-from="#bench" title="One pull request through the gate"></flow-player>

## The idea

A CI job understands one thing: the exit code of your script. 0 is green, any other number is red. So a gate is a function from two eval runs to a number. Three questions decide it, in this order.

<figure class="hand-note">
<svg viewBox="0 0 460 236" role="img" aria-label="Three questions in order. One: is every grade there? If not, exit 2. Two: did a must-pass example fail? If so, exit 1. Three: is the whole range of the change below zero? If so, exit 1. Otherwise exit 0, and if the score is lower, say so in the report.">
  <text x="12" y="32" font-size="19">1 is every grade there?</text>
  <path class="ink" d="M262 26 L322 26 M312 19 L324 26 L312 33"/>
  <text x="334" y="32" font-size="18">no: exit 2</text>
  <text x="12" y="82" font-size="19">2 did a must-pass one fail?</text>
  <path class="ink" d="M262 76 L322 76 M312 69 L324 76 L312 83"/>
  <text x="334" y="82" font-size="18">yes: exit 1</text>
  <text x="12" y="132" font-size="19">3 is the whole range a drop?</text>
  <path class="ink" d="M262 126 L322 126 M312 119 L324 126 L312 133"/>
  <text x="334" y="132" font-size="18">yes: exit 1</text>
  <path class="ink" d="M40 146 L40 172 M33 163 L40 174 L47 163"/>
  <text x="12" y="198" font-size="19">exit 0</text>
  <path class="ink hl" d="M10 206 Q38 211 66 205"/>
  <text x="86" y="198" font-size="16" class="soft">lower, but not surely? green, and the report</text>
  <text x="86" y="220" font-size="16" class="soft">says "unclear" so that a person reads it</text>
</svg>
</figure>

**1. Is the evidence complete?** If 15 requests timed out, the two runs no longer cover the same examples, and their rates cannot be compared. That is not a pass. It is no result.

**2. Did a must-pass example fail?** Some inputs may never break: a deletion request, a legal phrase, last month's incident. Put them on a short list of [[must-pass examples|must-pass-example]]. One failure there is enough, and it needs no statistics.

**3. Is the drop larger than the noise?** Both scores move by luck, so the change between them has a [[range|confidence-interval]], as in [sample size and confidence intervals](#/l/11-evals/sample-size-and-confidence). The gate goes red only when the whole range lies below zero.

Work one out. Main passes 80 of 100 and the pull request 70 of 100. The supplied function gives a range from −21.9 to +1.9 points.

<predict-q id="p-range" kind="choice">

What does question 3 say about this pull request?

- Red: 70 is lower than 80
- <span data-correct>Not red: "no change" is still inside the range</span>
- Red: most of the range is below zero

<div slot="reveal">

**Not red.** The range ends at +1.9, so it still contains zero. With 100 examples, a measured drop of 10 points can be luck. The gate stays green and reports "unclear".

You may dislike that answer. You should. Step 4 measures what it costs.

</div>
</predict-q>

You know this as a flaky test, but one thing is different. A flaky test is a bug you can fix or delete. Here the wobble belongs to the thing you measure, and it stays.

## Code along

Four steps. Replace each `____` and press **Run**. Supplied: `RUN_A` and `RUN_B`, the real grades as `{example id: 1 or 0}`, and `change_range(main_passed, new_passed, n)`, the 95% range of the change.

### Step 1: compare the two runs

Main runs prompt B. The pull request brings prompt A. First collect the facts, with names and not only counts.

<py-cell id="s1-compare" title="Step 1 · the facts" uses="ci_gate">
<script type="text/x-python" data-part="starter">
def compare(main, new, must_pass=()):
    names = sorted(set(main) | set(new) | set(must_pass))      # an example that exists on one side only counts too
    missing = [k for k in names if ____]                       # no grade on main's side, or none on the new side
    both = [k for k in names if k not in missing]
    return {"n": len(both), "missing": missing,
            "main_passed": sum(main[k] for k in both), "new_passed": sum(new[k] for k in both),
            "broke": [k for k in both if ____],                # passed on main, fails now
            "fixed": [k for k in both if main[k] < new[k]],
            "must_failed": [k for k in both if k in must_pass and not new[k]]}

facts = compare(RUN_B, RUN_A)
print("examples:", facts["n"], " missing:", facts["missing"])
print("main:", facts["main_passed"], " this change:", facts["new_passed"])
print("broke:", facts["broke"])
print("fixed:", facts["fixed"])
</script>
<script type="text/x-python" data-part="solution">
def compare(main, new, must_pass=()):
    names = sorted(set(main) | set(new) | set(must_pass))      # an example that exists on one side only counts too
    missing = [k for k in names if main.get(k) is None or new.get(k) is None]      # no grade on one side
    both = [k for k in names if k not in missing]
    return {"n": len(both), "missing": missing,
            "main_passed": sum(main[k] for k in both), "new_passed": sum(new[k] for k in both),
            "broke": [k for k in both if main[k] > new[k]],    # passed on main, fails now
            "fixed": [k for k in both if main[k] < new[k]],
            "must_failed": [k for k in both if k in must_pass and not new[k]]}

facts = compare(RUN_B, RUN_A)
print("examples:", facts["n"], " missing:", facts["missing"])
print("main:", facts["main_passed"], " this change:", facts["new_passed"])
print("broke:", facts["broke"])
print("fixed:", facts["fixed"])
</script>
<script type="text/x-python" data-part="check">
def _c(*a):
    try:
        return compare(*a)
    except KeyError as e:
        raise AssertionError(f"compare raised KeyError for {e}: an example that is on one side only was not put in `missing`. Use .get, which gives None for it: main.get(k) is None or new.get(k) is None.") from None
    except TypeError as e:
        raise AssertionError(f"compare raised TypeError: {e}. A grade of None reached the sums. It belongs in `missing`: main.get(k) is None or new.get(k) is None.") from None
_f = _c({"a": 1, "b": 0, "c": 1}, {"a": 0, "b": 1, "c": 1})
assert _f["missing"] == [], f"All three examples have grades, but you call {_f['missing']} missing. A grade of 0 is a grade: the example failed. Test for None: main.get(k) is None or new.get(k) is None."
assert _f["broke"] != ["b"], "You have broke and fixed the wrong way round. An example broke when main passed it (1) and the new run fails it (0): main[k] > new[k]."
assert _f["broke"] == ["a"], f"Only example a passed on main and fails now. Your list is {_f['broke']}. The test is main[k] > new[k]."
assert _c({"a": 0}, {"a": 0})["broke"] == [], "An example that failed on main and fails now did not break: it was already broken. Compare the two grades: main[k] > new[k]."
_g = _c({"a": 1, "b": 1, "c": 1}, {"a": 1, "b": None})
assert _g["missing"] == ["b", "c"], f"b came back as None and c is not in the new run at all, so both are missing. Yours: {_g['missing']}."
assert _c({"a": None}, {"a": 1})["missing"] == ["a"], "A grade can be missing on main's side too. Test both sides."
assert _c({"a": 1}, {"a": 1}, {"old-name"})["missing"] == ["old-name"], "A must-pass example that is in neither run is missing. Keep the first line of the function."
assert (facts["main_passed"], facts["new_passed"], len(facts["broke"]), len(facts["fixed"])) == (32, 24, 14, 6), "Leave the last lines of the cell as they were: main is RUN_B, the new run is RUN_A."
</script>
<div data-hint>A dictionary's <code>.get(k)</code> gives <code>None</code> both when the key is absent and when the stored grade is <code>None</code>. <code>not new.get(k)</code> is not the same test: it is also true for a grade of 0.</div>
<div data-hint><code>main.get(k) is None or new.get(k) is None</code>, and <code>main[k] &gt; new[k]</code>.</div>
</py-cell>

Prompt A passes 24 and prompt B 32. Behind the 8 points are 14 examples that broke and 6 that got fixed. The names matter more than the totals, because a person can open them.

### Step 2: the verdict

Now the three questions, in order. The function returns a status and the reason in words.

<py-cell id="s2-verdict" title="Step 2 · the verdict" uses="ci_gate" needs="s1-compare">
<script type="text/x-python" data-part="starter">
def verdict(facts):
    if ____:                                                   # question 1
        return "no evidence", f"{len(facts['missing'])} examples have no grade on one side"
    if facts["must_failed"]:                                   # question 2
        return "fail", "must-pass examples failed: " + ", ".join(facts["must_failed"])
    low, high = change_range(facts["main_passed"], facts["new_passed"], facts["n"])
    if ____:                                                   # question 3: ALL of the range is a drop
        return "fail", f"the change is between {100 * low:+.1f} and {100 * high:+.1f} points: all of it is a drop"
    if facts["new_passed"] < facts["main_passed"]:
        return "unclear", f"lower, but the change could be anything from {100 * low:+.1f} to {100 * high:+.1f} points"
    return "pass", "not lower than main"

print("real runs:        ", verdict(compare(RUN_B, RUN_A)))
print("the other way:    ", verdict(compare(RUN_A, RUN_B)))
print("with a must-pass: ", verdict(compare(RUN_B, RUN_A, {"acco3d"})))      # "I want to delete my account and all my data."
</script>
<script type="text/x-python" data-part="solution">
def verdict(facts):
    if facts["missing"] or not facts["n"]:                     # question 1
        return "no evidence", f"{len(facts['missing'])} examples have no grade on one side"
    if facts["must_failed"]:                                   # question 2
        return "fail", "must-pass examples failed: " + ", ".join(facts["must_failed"])
    low, high = change_range(facts["main_passed"], facts["new_passed"], facts["n"])
    if high < 0:                                               # question 3: ALL of the range is a drop
        return "fail", f"the change is between {100 * low:+.1f} and {100 * high:+.1f} points: all of it is a drop"
    if facts["new_passed"] < facts["main_passed"]:
        return "unclear", f"lower, but the change could be anything from {100 * low:+.1f} to {100 * high:+.1f} points"
    return "pass", "not lower than main"

print("real runs:        ", verdict(compare(RUN_B, RUN_A)))
print("the other way:    ", verdict(compare(RUN_A, RUN_B)))
print("with a must-pass: ", verdict(compare(RUN_B, RUN_A, {"acco3d"})))      # "I want to delete my account and all my data."
</script>
<script type="text/x-python" data-part="check">
def _v(main_passed, new_passed, n=100, missing=(), must_failed=()):
    try:
        return verdict({"n": n, "missing": list(missing), "main_passed": main_passed, "new_passed": new_passed, "broke": [], "fixed": [], "must_failed": list(must_failed)})[0]
    except ZeroDivisionError:
        raise AssertionError("verdict divided by zero: no example had a grade on both sides. That is no evidence too. Test facts['missing'] or not facts['n'].") from None
assert _v(80, 80, 85, missing=["x"]) == "no evidence", f"One example has no grade, so there is nothing to compare. Yours says {_v(80, 80, 85, missing=['x'])!r}. The first test is facts['missing']: a list with something in it is true."
assert _v(80, 80) == "pass", f"Nothing is missing and the scores are equal, so this passes. Yours says {_v(80, 80)!r}. The first gap must be true only when grades are missing, the second only when high < 0."
assert _v(80, 70) != "fail", "80 against 70 of 100 has a range from -21.9 to +1.9, and you fail it. That tests low < 0, or the plain drop. The whole range is a drop only when its upper end is below zero: high < 0."
assert _v(80, 70) == "unclear", f"80 against 70 of 100 should be unclear. Yours says {_v(80, 70)!r}."
assert _v(80, 60) == "fail", f"80 against 60 of 100 has a range from -32.4 to -7.6. All of it is a drop, so it fails. Yours says {_v(80, 60)!r}."
assert _v(80, 80, must_failed=["x"]) == "fail", "Keep question 2 as it was: a failed must-pass example is a fail, whatever the totals say."
assert _v(0, 0, 0) == "no evidence", "With no examples at all, the answer is no evidence, not a pass. Test facts['missing'] or not facts['n'] first."
</script>
<div data-hint>Question 1: <code>facts["missing"]</code> is a list, and a list with something in it is true. An eval that returned nothing at all is no evidence either, so add <code>or not facts["n"]</code>.</div>
<div data-hint>Question 3: the range runs from <code>low</code> to <code>high</code>. All of it lies below zero when <code>high &lt; 0</code>.</div>
</py-cell>

The first line is the honest answer for 100 examples: 8 points lower, and the range runs from −20.4 to +4.4. The third line blocks the same pull request because of one message, "I want to delete my account and all my data." Prompt B reads it correctly and prompt A does not. Naming what must never break is the cheapest strong rule you have.

### Step 3: the report and the exit code

CI reads the number, and people read the report. The script produces both. Which statuses should stop the merge is a decision, so it stands in a table at the top.

<py-cell id="s3-gate" title="Step 3 · a number for CI, a report for people" uses="ci_gate" needs="s1-compare,s2-verdict">
<script type="text/x-python" data-part="starter">
EXIT = {"pass": 0, "unclear": 0, "fail": ____, "no evidence": ____}      # 0 is green. Any other number is red

def gate(main, new, must_pass=()):
    facts = compare(main, new, must_pass)
    status, reason = verdict(facts)
    print(f"## Eval gate: {status}")
    print(f"- {reason}")
    if not facts["missing"]:
        print(f"- main {rate(facts['main_passed'], facts['n'])}, this change {rate(facts['new_passed'], facts['n'])}")
    print(f"- broke {len(facts['broke'])}: {', '.join(facts['broke'][:10]) or 'none'}")
    print(f"- fixed {len(facts['fixed'])}")
    return ____                                                          # the number for this status

code = gate(RUN_B, RUN_A, must_pass={"acco3d"})
print("\nexit code:", code)
# In the real script the last line is:  sys.exit(gate(main, new, must_pass))
</script>
<script type="text/x-python" data-part="solution">
EXIT = {"pass": 0, "unclear": 0, "fail": 1, "no evidence": 2}            # 0 is green. Any other number is red

def gate(main, new, must_pass=()):
    facts = compare(main, new, must_pass)
    status, reason = verdict(facts)
    print(f"## Eval gate: {status}")
    print(f"- {reason}")
    if not facts["missing"]:
        print(f"- main {rate(facts['main_passed'], facts['n'])}, this change {rate(facts['new_passed'], facts['n'])}")
    print(f"- broke {len(facts['broke'])}: {', '.join(facts['broke'][:10]) or 'none'}")
    print(f"- fixed {len(facts['fixed'])}")
    return EXIT[status]                                                  # the number for this status

code = gate(RUN_B, RUN_A, must_pass={"acco3d"})
print("\nexit code:", code)
# In the real script the last line is:  sys.exit(gate(main, new, must_pass))
</script>
<script type="text/x-python" data-part="check">
assert isinstance(code, int) and not isinstance(code, bool), f"gate should return a whole number, and yours returned {code!r}. Return EXIT[status]. A shell cannot use a word as an exit code, and True would exit with 1."
assert EXIT["no evidence"] != 0, "Missing evidence exits with 0, which is green. Then a broken eval lets every change in. Give it a number that is not 0."
assert EXIT["fail"] != 0, "A failed gate exits with 0, which CI shows as green. Any number except 0 is red. The usual choice is 1."
assert EXIT["fail"] != EXIT["no evidence"], "Use two different numbers, so that a log can tell a regression (1) from a broken eval (2)."
import contextlib as _cl, io as _io
def _q(*a):
    with _cl.redirect_stdout(_io.StringIO()):
        return gate(*a)
assert _q(RUN_A, RUN_B) == 0 and _q(RUN_B, RUN_A) == 0, "A pass and an unclear result both exit with 0. Return EXIT[status], and keep those two at 0."
assert _q(RUN_B, RUN_A, {"acco3d"}) == EXIT["fail"], "With acco3d on the must-pass list the status is fail. Return EXIT[status]."
</script>
<div data-hint>Shell convention: 0 means success. Use 1 for a regression and 2 for "the gate could not judge".</div>
<div data-hint>The status is a key of the table: <code>EXIT[status]</code>.</div>
</py-cell>

We let "unclear" merge. That choice belongs to your team, and it has a price. The last step measures it.

### Step 4: test the gate itself

`imaginary_pr(seed, n, drop)` makes the two runs of one simulated pull request that truly breaks `drop` in 100. Send 500 of them through a rule and count the red ones.

<py-cell id="s4-measure" title="Step 4 · false alarms and misses" uses="ci_gate" needs="s1-compare,s2-verdict,s3-gate">
<script type="text/x-python" data-part="starter">
def any_drop(main, new):                          # the gate from Predict
    return int(sum(new.values()) < sum(main.values()))

def our_gate(main, new):
    return EXIT[verdict(compare(main, new))[0]]

def how_often_red(rule, n, drop, prs=500):
    red = 0
    for seed in range(prs):
        main, new = imaginary_pr(seed, n, drop)
        red += ____                               # 1 when this rule stops the pull request
    return ____                                   # the share of all of them

print("examples  truly broken   any drop   our gate")
for n, drop in [(100, 0), (100, 5), (100, 10), (100, 20), (400, 0), (400, 5), (400, 10)]:
    print(f"{n:8} {drop:7} in 100 {how_often_red(any_drop, n, drop):10.1%} {how_often_red(our_gate, n, drop):10.1%}")
</script>
<script type="text/x-python" data-part="solution">
def any_drop(main, new):                          # the gate from Predict
    return int(sum(new.values()) < sum(main.values()))

def our_gate(main, new):
    return EXIT[verdict(compare(main, new))[0]]

def how_often_red(rule, n, drop, prs=500):
    red = 0
    for seed in range(prs):
        main, new = imaginary_pr(seed, n, drop)
        red += rule(main, new) != 0               # 1 when this rule stops the pull request
    return red / prs                              # the share of all of them

print("examples  truly broken   any drop   our gate")
for n, drop in [(100, 0), (100, 5), (100, 10), (100, 20), (400, 0), (400, 5), (400, 10)]:
    print(f"{n:8} {drop:7} in 100 {how_often_red(any_drop, n, drop):10.1%} {how_often_red(our_gate, n, drop):10.1%}")
</script>
<script type="text/x-python" data-part="check">
assert how_often_red(lambda m, n: 2, 100, 0, prs=10) == 1.0, f"A rule that always answers 2 stops every pull request, so the share is 1. Yours is {how_often_red(lambda m, n: 2, 100, 0, prs=10)}. Count a red as rule(main, new) != 0, so that exit code 2 counts once, and divide by prs."
assert how_often_red(lambda m, n: 0, 100, 0, prs=10) == 0.0, "A rule that always answers 0 stops nothing, so the share is 0. Exit code 0 is green."
_x = how_often_red(any_drop, 100, 0)
assert abs(_x - 0.446) < 1e-9, f"The simple gate should be red on 44.6% of the pull requests that change nothing. Yours says {_x:.1%}. Call the rule with (main, new), in that order."
</script>
<div data-hint>The rule returns an exit code. Anything but 0 is red: <code>rule(main, new) != 0</code>. Python counts <code>True</code> as 1.</div>
<div data-hint>The share is <code>red / prs</code>.</div>
</py-cell>

Read the table twice. In the rows with 0, a red is a [[false alarm|false-alarm]]: 44.6% for the simple gate, none in 500 for yours. In the other rows a green is a miss, and there your gate looks poor. With 100 examples it stops a real 10-point drop only 30.2% of the time, and a 5-point drop almost never.

With 400 examples it stops the 10-point drop 99.2% of the time. No wording of the rule gives you that for free. A small eval can be quiet or it can be sensitive.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Two ways to be wrong. A false alarm: red, and nothing was broken. A miss: green, and something was broken. A stricter rule trades one for the other. More examples reduce both.">
  <text x="14" y="30" font-size="20">two ways to be wrong</text>
  <text x="14" y="68" font-size="17">red, nothing broken:</text>
  <text x="14" y="92" font-size="19">a false alarm</text>
  <text x="14" y="126" font-size="17">green, something broken:</text>
  <text x="14" y="150" font-size="19">a miss</text>
  <text x="14" y="188" font-size="16" class="soft">another rule swaps one for the other.</text>
  <text x="14" y="216" font-size="18">more examples cut both</text>
  <path class="ink hl" d="M12 224 Q100 231 204 223"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: ten small steps down.** Your eval has 400 examples and main passes 336 of them, 84%. Ten pull requests arrive, one after the other. Each really loses 8 examples, 2 points, and each is compared with the main it will be merged into.

<predict-q id="b1-p" kind="number" answer="0">

How many of the ten does your gate stop?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · against the last merge, against the last release" uses="ci_gate">
<script type="text/x-python" data-part="starter">
scores = [336 - 8 * i for i in range(11)]           # main before the first pull request, then after each of the ten

def red(before, after, n=400):
    return change_range(before, after, n)[1] < 0

print("PR   score   against the last merge   against the last release")
for i in range(1, 11):
    print(f"{i:2} {scores[i] / 400:7.0%} {'RED' if red(scores[i - 1], scores[i]) else 'green':>18} {'RED' if red(scores[0], scores[i]) else 'green':>24}")
</script>
</py-cell>

<div slot="why">

**None.** Each step is inside the noise, and together they take the product from 84% to 64%. The gate was right ten times about the question it was asked: is this one change clearly worse?

So ask a second question. Keep the grades of the last release, and compare with those too. That comparison goes red at the third pull request. It does not blame the third pull request alone. It says that the branch has slid, and that somebody should look before the next release.

You know this from page-load budgets: nobody ships a slow page, and after a year the page is slow. The answer is the same, a fixed reference point.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the timeouts that raise the score.** A pull request makes the prompt much longer. Now 15 of the 100 requests time out, and they are the hardest ones. A colleague's script computes the pass rate over the answers that came back. Main passed 80 of 100. Of the 85 that returned, 70 pass.

<predict-q id="b2-p" kind="choice">

What does the colleague's gate see?

- A drop from 80% to 70%
- <span data-correct>A rise from 80% to 82%</span>
- No change

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · what the average hides" uses="ci_gate" needs="s1-compare,s2-verdict,s3-gate">
<script type="text/x-python" data-part="starter">
main = {f"e{i:03}": int(i < 80) for i in range(100)}                               # stand-in grades: 80 pass
new = {f"e{i:03}": None if i >= 85 else int(i < 70) for i in range(100)}           # 70 pass, 15 fail, 15 never came back

came_back = [grade for grade in new.values() if grade is not None]
print(f"colleague's gate: main {sum(main.values()) / 100:.0%}, new {sum(came_back) / len(came_back):.0%}: green")
print()
print("exit code:", gate(main, new))
</script>
</py-cell>

<div slot="why">

**A rise.** 70 of 85 is 82%. The pull request broke 10 examples and lost 15 more, and the average went up, because the lost ones were failures on main as well.

Your gate exits with 2, before it computes any rate. The person who reads "15 examples have no grade" knows what to fix: a timeout, a rate limit, or a prompt that has become too slow.

A crashed test runner that reports "0 failures" is the same bug. Absence of failures is not evidence.

</div>
</break-it>

## In real models

What we expect to last:

- **The exit code is the contract.** The gate works in any CI system, because all of them read it.
- **Run both sides today, on the same examples.** A stored score from last month compares two sets, two days and perhaps two versions of the model.
- **Evidence, then must-pass, then size.** In that order, and with a separate exit code for "could not judge".
- **Know the gate's two error rates** before you ask people to trust it.
- **Compare with the last release too.** Small steps are invisible one at a time.

OpenAI's guide on evals gives the general advice: "Set up continuous evaluation (CE) to run evals on every change". Most changes in a repository do not touch what the model sees, so the workflow below first checks whether this one does.

### The workflow file

This is a complete file. It expects three things in your repository: `evals/run_eval.py`, your own eval, which writes `{"example id": 1, 0 or null}`; `evals/gate.py`, this lesson's script together with `ci_gate.py`; and `evals/must-pass.txt`, one id per line.

<right-now checked="2026-12-26">

**Not run.** We did not run this workflow on GitHub, and we have no run to show. The gate command was run in a terminal. The `git` lines were not tested. The action versions are the newest major versions on each action's release page on 26 December 2026: checkout v7.0.1, setup-python v7.1.0, upload-artifact v7.0.2. <claim-tag kind="documented"></claim-tag> for each setting, on the pages linked below.

```yaml
# .github/workflows/eval-gate.yml
name: Eval gate
on:
  pull_request:

permissions:
  contents: read            # everything not listed is set to none

concurrency:
  group: eval-gate-${{ github.ref }}
  cancel-in-progress: true  # a new push stops the old, paid run

jobs:
  eval-gate:
    runs-on: ubuntu-latest
    timeout-minutes: 20     # the default is 360
    defaults:
      run:
        shell: bash         # this turns pipefail on. See below
    env:
      BASE: origin/${{ github.base_ref }}
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0    # all branches, so that main can be compared
          persist-credentials: false

      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"

      - name: Does this change touch anything the model sees?
        id: scope
        run: |
          if git diff --quiet "$BASE...HEAD" -- prompts src/assistant evals .github/workflows/eval-gate.yml; then
            echo "needed=no" >> "$GITHUB_OUTPUT"
          else
            echo "needed=yes" >> "$GITHUB_OUTPUT"
          fi

      - name: Put main next to this change
        if: steps.scope.outputs.needed == 'yes'
        run: git worktree add ../main "$BASE"

      - name: Run the eval on both, with this change's examples
        if: steps.scope.outputs.needed == 'yes'
        env:
          MODEL_API_KEY: ${{ secrets.EVAL_API_KEY }}
        run: |
          python evals/run_eval.py --source ../main --out main.json
          python evals/run_eval.py --source . --out new.json

      - name: Gate
        if: steps.scope.outputs.needed == 'yes'
        run: |
          python evals/gate.py --main main.json --new new.json --must-pass evals/must-pass.txt | tee -a "$GITHUB_STEP_SUMMARY"

      - name: Keep the grades
        if: ${{ !cancelled() && steps.scope.outputs.needed == 'yes' }}
        uses: actions/upload-artifact@v7
        with:
          name: eval-grades
          overwrite: true
          path: |
            main.json
            new.json
```

The job alone blocks nothing. In the branch's protection rule, make `eval-gate` a [[required status check|required-check]].

Sources: [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) · [Events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) · [Protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [checkout releases](https://github.com/actions/checkout/releases) · [setup-python releases](https://github.com/actions/setup-python/releases) · [upload-artifact releases](https://github.com/actions/upload-artifact/releases)

</right-now>

### Three traps in that file

**The pipe that turns red into green.** The gate's output goes through `tee`, so that the report lands on the job's summary page. The exit code of a shell pipeline is the exit code of its last command, and `tee` always succeeds. GitHub's default on Linux is `bash -e {0}`, without `pipefail`. Only when you write `shell: bash` is "`-o pipefail` … also applied". We ran the same failing gate command in a terminal both ways:

```
bash -e step.sh                                  exit code 0     green, with "fail" in the report
bash --noprofile --norc -eo pipefail step.sh     exit code 1     red
```

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="The gate exits with 1, tee exits with 0. Without pipefail the last command counts, so the step is green. With pipefail the failure counts, so the step is red.">
  <text x="14" y="34" font-size="20">gate | tee</text>
  <text x="150" y="34" font-size="17">gate says 1, tee says 0</text>
  <path class="ink" d="M14 46 Q120 51 330 45"/>
  <text x="14" y="80" font-size="17">the last one counts:</text>
  <text x="210" y="80" font-size="19">0, green</text>
  <path class="ink no" d="M206 75 L282 71"/>
  <text x="14" y="114" font-size="17">with pipefail:</text>
  <text x="210" y="114" font-size="19">1, red</text>
  <path class="ink hl" d="M206 121 Q236 125 264 120"/>
  <text x="14" y="142" font-size="16" class="soft">on GitHub: write shell: bash</text>
</svg>
</figure>

**The path filter that blocks everybody.** It is tempting to write `paths: [prompts/**]` under `on: pull_request`. But when a required workflow is skipped by a path filter, its check stays "Pending" and blocks the merge. A job that starts and decides that it has nothing to do reports success. That is why the first step above asks the question inside the job.

**The pull request from a fork.** GitHub does not pass secrets to workflows that a fork triggers, except `GITHUB_TOKEN`. So the eval has no key, the script fails, and the check is red. That is the safe outcome. Do not repair it by switching to `pull_request_target` and checking out the fork's code: that runs a stranger's code next to your secrets. `actions/checkout` now refuses to do it by default: from version 7, and in the July 2026 updates of older versions.

### One team that gates, and one that does not

GitHub's Copilot team runs most of its offline tests in CI. A team at Block keeps live model calls out of CI on purpose. Read the first problem and decide what you would do.

<wild-card id="github-copilot-offline-evals" ask></wild-card>

<wild-card id="block-testing-pyramid-agents"></wild-card>

They do not contradict each other. Block's reasons are cost, time and flakiness: the first two are your budget, and the third is what this lesson is about.

**What to do with this as an engineer**

1. Start with a must-pass list of ten examples and the evidence check. Both work on day one, at any size of eval.
2. Add the range rule when you have 100 examples or more, and print "unclear" in words.
3. Measure the false alarms: run the gate ten times on a pull request that changes nothing.
4. Put the report where the reviewer already looks.
5. Compare with the last release once a day, and before each release.

## Go deeper

### The range is wider than it has to be

`change_range` treats the two runs as if they had used two separate sets of examples. They used the same ones. If 70 examples pass on both sides every time, those 70 add no noise to the change, yet the formula counts them.

Look only at the examples that flipped. If the pull request changes nothing, a flip is as likely to be a break as a fix, like a coin toss. Say 14 broke and 6 got fixed, so 20 flips. Each flip adds +1 or −1 to "broke minus fixed". One such step has a variance of 1, variances add up, and so 20 flips have a variance of 20 and a standard error of √20 ≈ 4.5. The gate goes red when

$$\text{broke} - \text{fixed} > 1.96 \times \sqrt{\text{broke} + \text{fixed}}$$

For the real runs: 14 − 6 = 8, and 1.96 × 4.47 = 8.8. Still not red, but close.

<py-cell id="d1-flips" title="Exercise · a gate that counts the flips" uses="ci_gate" needs="s1-compare,s2-verdict,s3-gate,s4-measure">
<script type="text/x-python" data-part="starter">
import math

def flip_gate(main, new):
    facts = compare(main, new)
    broke, fixed = len(facts["broke"]), len(facts["fixed"])
    return int(____)                       # 1 when broke is ahead by more than 1.96 standard errors

print("the real runs:", flip_gate(RUN_B, RUN_A))
print("examples  truly broken   our gate   the flips")
for n, drop in [(100, 0), (100, 5), (100, 10), (400, 0), (400, 5)]:
    print(f"{n:8} {drop:7} in 100 {how_often_red(our_gate, n, drop):10.1%} {how_often_red(flip_gate, n, drop):11.1%}")
</script>
<script type="text/x-python" data-part="solution">
import math

def flip_gate(main, new):
    facts = compare(main, new)
    broke, fixed = len(facts["broke"]), len(facts["fixed"])
    return int(broke - fixed > 1.96 * math.sqrt(broke + fixed))      # ahead by more than 1.96 standard errors

print("the real runs:", flip_gate(RUN_B, RUN_A))
print("examples  truly broken   our gate   the flips")
for n, drop in [(100, 0), (100, 5), (100, 10), (400, 0), (400, 5)]:
    print(f"{n:8} {drop:7} in 100 {how_often_red(our_gate, n, drop):10.1%} {how_often_red(flip_gate, n, drop):11.1%}")
</script>
<script type="text/x-python" data-part="check">
def _runs(broke, fixed, same=30):
    a = {f"b{i}": 1 for i in range(broke)} | {f"f{i}": 0 for i in range(fixed)} | {f"s{i}": 1 for i in range(same)}
    b = {f"b{i}": 0 for i in range(broke)} | {f"f{i}": 1 for i in range(fixed)} | {f"s{i}": 1 for i in range(same)}
    return a, b
assert flip_gate(*_runs(0, 0)) == 0, "No flips at all must be green. With > and not >=, 0 is not ahead of 0."
assert flip_gate(*_runs(3, 15)) == 0, "15 fixed and 3 broken is an improvement, and your gate stops it. Do not take the absolute value: only breaks that are ahead of the fixes are a regression."
assert flip_gate(*_runs(14, 6)) == 0, "14 broken and 6 fixed: the lead is 8 and the limit is 1.96 x sqrt(20) = 8.8, so this is green. Did you take the square root of the sum of broke and fixed?"
assert flip_gate(*_runs(15, 5)) == 1, "15 broken and 5 fixed: the lead is 10 and the limit is 8.8, so this is red. The rule is broke - fixed > 1.96 * math.sqrt(broke + fixed)."
assert flip_gate(*_runs(15, 5, same=900)) == 1, "The examples that did not flip must not change the answer. Count only broke and fixed."
</script>
<div data-hint>The lead is <code>broke - fixed</code>. Its standard error is <code>math.sqrt(broke + fixed)</code>.</div>
<div data-hint><code>broke - fixed &gt; 1.96 * math.sqrt(broke + fixed)</code></div>
</py-cell>

Same examples, same bill, and the share of real 10-point drops that it stops goes from 30.2% to 64.6%. It costs a few false alarms, 1.6% here. This is the better rule for question 3. The lesson used the range first because it also works when the two runs have different examples, and because its answer is in points.

With few flips the coin-toss approximation is rough. [Is B really better than A?](#/l/11-evals/comparing-two-versions) has the exact count.

### A fixed bar

Some promises are not relative. "At least 90% of refund requests go to a person" is a bar, and main may already be below it. An eval result against a bar has three outcomes, not two. The supplied `wilson(passed, n)` gives the range of one pass rate.

<py-cell id="d2-bar" title="Exercise · above, below, or cannot tell" uses="eval_stats">
<script type="text/x-python" data-part="starter">
def bar_status(passed, n, bar):
    low, high = wilson(passed, n)
    if ____:                         # even the worst rate that fits the result reaches the bar
        return "above"
    if ____:                         # even the best rate that fits the result misses it
        return "below"
    return "cannot tell"

for passed, n in [(46, 50), (34, 34), (35, 35), (96, 100), (83, 100)]:
    low, high = wilson(passed, n)
    print(f"{passed:3} of {n:3} = {passed / n:4.0%}   range {low:.1%} to {high:.1%}   {bar_status(passed, n, 0.90)}")
</script>
<script type="text/x-python" data-part="solution">
def bar_status(passed, n, bar):
    low, high = wilson(passed, n)
    if low >= bar:                   # even the worst rate that fits the result reaches the bar
        return "above"
    if high < bar:                   # even the best rate that fits the result misses it
        return "below"
    return "cannot tell"

for passed, n in [(46, 50), (34, 34), (35, 35), (96, 100), (83, 100)]:
    low, high = wilson(passed, n)
    print(f"{passed:3} of {n:3} = {passed / n:4.0%}   range {low:.1%} to {high:.1%}   {bar_status(passed, n, 0.90)}")
</script>
<script type="text/x-python" data-part="check">
assert bar_status(46, 50, 0.9) == "cannot tell", f"46 of 50 is 92%, but the range runs from 81.2% to 96.8% and contains 90%. Yours says {bar_status(46, 50, 0.9)!r}. Compare the ends of the range with the bar, not the measured rate."
assert bar_status(96, 100, 0.9) == "above", f"96 of 100 has a range from 90.2% to 98.4%. All of it reaches 90%, so the answer is above. Yours says {bar_status(96, 100, 0.9)!r}. Above means low >= bar."
assert bar_status(83, 100, 0.9) == "below", f"83 of 100 has a range from 74.5% to 89.1%. None of it reaches 90%, so the answer is below. Yours says {bar_status(83, 100, 0.9)!r}. Below means high < bar."
assert bar_status(34, 34, 0.9) == "cannot tell" and bar_status(35, 35, 0.9) == "above", "34 of 34 cannot prove 90%, and 35 of 35 just can. Use low >= bar for above."
</script>
<div data-hint>"Above" must hold for every rate in the range, so test the lowest one: <code>low &gt;= bar</code>.</div>
<div data-hint>"Below" must hold for every rate too, so test the highest one: <code>high &lt; bar</code>.</div>
</py-cell>

You need 35 passes out of 35 before "at least 90%" is supported at all. Now decide what "cannot tell" does. For a style rule, let it merge. For a safety rule, block it: there the burden of proof is on the change. That is one line in the exit table, and it is worth more discussion than the statistics.

### "It's flaky, just re-run it"

A red job has a button beside it. Suppose the flip gate stops a real 10-point drop, and the author presses the button, up to three tries in all.

<py-cell id="d3-rerun" title="Three tries" uses="ci_gate" needs="s1-compare,s2-verdict,s3-gate,s4-measure,d1-flips">
<script type="text/x-python" data-part="starter">
def gets_in(rule, n, drop, tries, prs=500):
    """The share of bad pull requests that are green on at least one try."""
    count = 0
    for pr in range(prs):
        count += any(rule(*imaginary_pr(100_000 * t + pr, n, drop)) == 0 for t in range(tries))
    return count / prs

for tries in (1, 2, 3):
    print(f"{tries} tries: a change that breaks 10 in 100 gets in {gets_in(flip_gate, 100, 10, tries):.0%} of the time")
</script>
</py-cell>

One try lets in 35%, three tries 71%. The gate did not change. Its users did.

Make a second run add evidence instead of replacing it. Put both runs together, 200 graded answers per side, and judge once. A simple version: the script reads the earlier grades from the artifact and appends. If re-running must stay possible, count it and show the count in the report. If people press the button every day, measure the gate's false alarms on a change that does nothing, then fix the rule or grow the eval.

### Which mistake is worse?

Every rule trades [[false alarms|false-alarm]] for misses. Two questions settle where you want to stand.

| | A false alarm costs | A miss costs |
|---|---|---|
| A summary for internal use | An hour of one engineer | Little, and somebody notices |
| A support assistant | An hour, and some trust in the gate | Wrong answers until the next check |
| A step that sends money | An hour | Money, and perhaps it cannot be undone |

The gate is not your only net. A miss of 3 points can still be found by the nightly comparison with the last release, or [on live traffic](#/l/11-evals/online-evals-and-ab-tests). So set the merge gate to stop large breaks at once and quietly, and let slower checks find the slow ones.

There is a sharper setting for changes that should not alter quality at all, such as a move to a cheaper model. There you ask the author to show that the drop is at most, say, 3 points: green only when `low > -0.03`. It reverses the burden of proof, and it needs far more examples. With 100 per side at 80%, the range reaches 11 points below zero even when nothing changed, so this gate could never be green.

### What a gate run costs

Take 200 examples, two sides, 1,000 tokens in and 200 out per request, on a model at $2 per million input tokens and $10 per million output tokens. That is 400 requests and $1.60 (our arithmetic). With ten pushes a day, $16. Four ways to pay less:

- **Skip changes that the model cannot see**, as the workflow's first step does.
- **Cancel the old run** when a new push arrives.
- **Two stages.** The must-pass list on every push, the full set once when the pull request is ready.
- **Reuse main's grades for the same day.** Key them by main's commit, the eval set and the model name. Older grades bring back the problem of comparing two days.

A judge model that grades the answers has its own bill, and its own errors. If the judge or its prompt changes in the same pull request, both sides must be graded by the same judge.

### Who guards the gate?

The pull request brings its own copy of `evals/`. So its author can fix a failing prompt or remove the failing example, and both make the job green. Three habits help:

- **Run both sides on the same examples**, as the workflow does. A deleted example then disappears from both runs, so print the number of examples in the report.
- **Ask for a second reviewer** on `evals/`, the must-pass list and the workflow file. GitHub's code owners feature does this, when the branch rule also has "Require review from Code Owners" turned on.
- **Change examples and prompts in separate pull requests** when you can. Then a drop has one cause.

GitHub's security guide also advises: "Pin actions to a full-length commit SHA". The workflow above uses version tags, because they are readable in a lesson. A tag can be moved to other code, and a full commit hash cannot.

### Where the comparison with a test suite stops

A test suite says "this case is broken". A gate on a pass rate says "the average moved, probably". So the usual reflex, to find the failing line, does not work. Start from the list of examples that broke, read five of them, and look for what they share. [Error analysis](#/l/11-evals/error-analysis-read-the-outputs) is that skill.

And a test suite that is green for a year is a good sign. An eval that is green for a year may only be old: users have moved on, and the set has not.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The report says "fail" and the job is green | A pipe without `pipefail`, or `\|\| true` in the step | Send a change that breaks a must-pass example, once, on purpose |
| Pull requests wait for a check that never starts | A path filter on a required workflow | Decide inside the job |
| Red on changes to the README | The gate goes red on any drop | Run it ten times on a pull request that changes nothing |
| Green on the day the provider was down | Missing grades were dropped, or an exception was caught and logged | Turn the key off and look at the exit code. It should be 2 |
| Score jumps when nobody changed a prompt | The model behind the name changed, or the eval set did | Log the model id and a hash of the set in the report |
| Everybody merges with "unclear" | The eval is too small for the changes you make | Step 4's table, with your own numbers |
| A must-pass example is never checked | It was renamed in the set | Treat an unknown id as missing evidence, as `compare` does |
| Slow decline, always green | Only the last merge is the reference | Compare with the last release |

### In production

- **Test the gate like any other safety device.** Once a month, open a pull request that must go red. An alarm that has never rung is an assumption.
- **Keep the grades of every run**, not only the rate. With grades you can change the rule later and replay old pull requests through it.
- **Give people a way past the gate, and log it.** A provider outage must not stop a security fix. A named person, a reason, and a list that somebody reads every week.
- **Hosted models change under you.** Run the eval on main every night as well. A drop there has no pull request to blame. The Copilot team's daily run is that idea.

### Harder exercises

1. Add a fourth status, `slide`: the change is fine against main, but clearly worse than the last release. Which exit code should it have, and who should be told?
2. Give each example three runs instead of one, and grade it as passed when at least two pass. Simulate it with 20 flaky examples that pass on half of their runs. Do the false alarms of `any_drop` fall? Now let the flaky ones pass 80% of the time, and explain the difference.
3. Write `examples_needed(drop, rule)`: the smallest n of 100, 200, 400, 800 at which the rule stops that drop in at least 80% of simulated pull requests. Compare the range with the flips.
4. The report has groups: billing, bugs, account, shipping. Gate each group with the flip rule. With four groups, how often does at least one go red when nothing changed? Simulate it before you ship it.
5. Write the exit table for an assistant that can issue refunds. Defend each number to somebody who wants to ship today.

### Interview questions

**How would you stop a prompt change from making a product worse?**
Run an eval on the pull request and on main, on the same examples, and let the script's exit code decide. Three questions in order: is all the evidence there, did a must-pass example fail, and is the drop larger than the noise. The report lists the examples that broke. And a nightly comparison with the last release catches what single gates cannot see.

**The gate fails on changes that cannot matter. What do you do?**
Measure the false-alarm rate by running it on a change that does nothing. If the rule is "any drop", expect 4 in 10 or more when outputs vary. Replace the rule with a range or a count of flips, and move the examples that matter to a must-pass list. Do not add a retry: it also lets real drops in.

**Your gate has 100 examples. What can it promise?**
It can stop large breaks, about 20 points, almost every time. A 10-point drop gets past it often: in our simulation the range rule stopped 30% of them and the flip rule 65%. For smaller drops you need more examples, or a slower check with more data.

**Why should missing results fail the gate?**
Because missing results are not random. The hard inputs time out and hit limits. Drop them, and the average rises. A gate that is green when the eval is broken is worse than no gate, because people rely on it.

**What would you check first in someone else's CI gate?**
Whether it has ever been red. Then the exit code: a pipe without `pipefail`, or a swallowed exception. Then what it compares with, how many examples it has, and who can change the examples.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="is all the evidence there, did a must-pass example fail, is the whole range a drop">

Name the three questions of the gate, in order, and the exit code each can lead to.

<div slot="answer">

Is every grade there? If not, exit 2: no evidence. Did a must-pass example fail? Exit 1. Is the whole range of the change below zero? Exit 1. Otherwise exit 0, and a lower score is reported as "unclear".

</div>
</recall-q>
<recall-q id="r2">

A gate goes red whenever the score is lower than main's. On 20 of 100 examples the model passes in half of its runs. How often is it red for a change that does nothing, and why is a retry button not the fix?

<div slot="answer">

More than 4 times in 10: the second score is lower about as often as it is higher. A retry lets real regressions in as well. In the simulation a 10-point drop got past the better gate 35% of the time with one try and 71% with three.

</div>
</recall-q>
<recall-q id="r3">

Ten pull requests each lose 2 points, and the gate is green ten times. What was wrong, and what do you add?

<div slot="answer">

Each step is inside the noise when it is compared with the last merge, so the gate cannot see the slide from 84% to 64%. Add a second comparison with a fixed reference: the grades of the last release. In the lesson it went red at the third pull request.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="github-workflow-syntax,github-required-checks-troubleshooting,github-secure-use,openai-evaluation-best-practices,husain-your-ai-product-needs-evals"></res-list>
