---
id: 12-production/cicd-canary-and-rollback
title: Ship 4: CI/CD, canary release and rollback
build: A release that ships itself. It gives a new prompt to 5 users in 100, compares them with everybody else in the same hours, and then goes on, waits, or takes the change back without asking a person. You also measure how often it is wrong.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["eval-basics"]
widget: cicd-canary-and-rollback
sources:
  - Google, The Site Reliability Workbook, ch. 16, Canarying Releases | https://sre.google/workbook/canarying-releases/ | opened 2026-12-26
  - Argo Rollouts, Analysis and Progressive Delivery | https://argo-rollouts.readthedocs.io/en/stable/features/analysis/ | opened 2026-12-26
  - OpenAI, Expanding on what we missed with sycophancy | https://openai.com/index/expanding-on-sycophancy/ | 2025-05-02
  - Anthropic, A postmortem of three recent issues | https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues | 2025-09-17
  - Wikipedia, Haybittle–Peto boundary | https://en.wikipedia.org/wiki/Haybittle%E2%80%93Peto_boundary | opened 2026-12-26
---

Your new prompt passed the eval in CI. The eval has 200 examples, and your users will send 57,600 questions today. Some of them look like nothing in the eval. So you do not give the prompt to everybody. You give it to a few users, watch, and take it back if it is worse.

With ordinary code, "worse" means errors, and you see them in minutes. A worse prompt returns status 200 and a polite, wrong answer. That changes what you compare and how long you wait.

### What runs on this page

Everything is a **simulation** of a help assistant. No model runs. A random generator decides which answers are wrong, from these settings of ours:

| Setting | Value |
|---|---|
| Traffic | 2,400 questions an hour, day and night |
| Right answers of the old version | 90 in 100. From 09:00 to 17:00 the questions are harder: 82 in 100 |
| Questions that get no answer | 1 in 100 |
| Answers that are judged right or wrong | 1 in 4, always correctly |

The last line is generous. A real judge makes mistakes, and [the alerts lesson](#/l/12-production/alerts-worth-waking-for) shows what they do to a number.

## Predict

The old version is right on 90 of 100 answers. The new one is much worse: 70 of 100. It goes to 5 users in 100. Your dashboard shows one line: the share of right answers over all users.

<predict-q id="p-dash" kind="number" answer="89" tolerance="0.05">

What does the dashboard show, in percent?

<div slot="reveal">

**89%.** 95 parts of 90 and 5 parts of 70: 0.95 × 90 + 0.05 × 70 = 89. One point down, on a line that moves by 8 points between night and day.

Google's workbook on reliability has the same example with errors: a canary that fails 20% of its requests, at 5% of the traffic, gives "an overall error rate of only 1%". The problem is large. It is hidden by everybody who does not have it.

</div>
</predict-q>

## Play

The band is the range of the change: new version minus old. It is wide at first and gets narrower with every judged answer. The release ends when the band clears one of the two dashed lines.

1. Look at the release that is **10 points worse**. In which hour does the whole band drop below 0?
2. Choose **nothing**. The new version is now the same as the old one. How many of 100 such releases are rolled back anyway?
3. Choose **4 points worse** and then judge **all** answers instead of 1 in 4. What happens to the hours?

<canary-bench id="bench"></canary-bench>

The player follows the release you picked.

<flow-player flow="canary-stage" input-from="#bench" title="One stage of a release"></flow-player>

## The idea

A [[canary|canary-release]] is a new version that a small share of users gets first, for a limited time, while you compare it. Google's workbook defines it as "a partial and time-limited deployment of a change in a service and its evaluation". The users who still have the old version are the [[control|control-group]].

[Prompt versioning](#/l/8-building/prompt-versioning~who-gets-the-new-version-first) has the split itself: a hash of the user id, so that nobody flips between two versions. Here you build the evaluation and the decision.

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="A pipeline. Tests, then the eval gate, then 5 users in 100, then 25, then 50, then everybody. From every stage with users an arrow leads back to the old version.">
  <text x="10" y="34" font-size="18">tests</text>
  <path class="ink" d="M54 28 L78 28 M70 21 L80 28 L70 35"/>
  <text x="86" y="34" font-size="18">eval gate</text>
  <path class="ink" d="M166 28 L190 28 M182 21 L192 28 L182 35"/>
  <text x="200" y="34" font-size="20">5%</text>
  <path class="ink" d="M232 28 L256 28 M248 21 L258 28 L248 35"/>
  <text x="264" y="34" font-size="20">25%</text>
  <path class="ink" d="M304 28 L326 28 M318 21 L328 28 L318 35"/>
  <text x="334" y="34" font-size="20">50%</text>
  <path class="ink" d="M374 28 L396 28 M388 21 L398 28 L388 35"/>
  <text x="404" y="34" font-size="20">all</text>
  <path class="ink hl" d="M196 44 Q250 52 366 43"/>
  <text x="196" y="76" font-size="16" class="soft">real users, compared every hour</text>
  <path class="ink" d="M214 88 L214 122 M282 88 L282 122 M350 88 L350 122 M207 113 L214 124 L221 113 M275 113 L282 124 L289 113 M343 113 L350 124 L357 113"/>
  <text x="196" y="150" font-size="20">worse? back to 0%</text>
  <text x="196" y="176" font-size="16" class="soft">the old version is still running</text>
  <text x="10" y="76" font-size="16" class="soft">before any user</text>
</svg>
</figure>

**1. Compare with the control, in the same hours.** Not with yesterday, and not with the whole. At 09:00 the questions get harder for both versions, and the difference between them stays what it was.

**2. Wait for answers, not for hours.** A drop is visible when enough answers of the new version have been judged. Hours are what those answers cost you.

**3. Three verdicts, not two.** The change has a [[range|confidence-interval]], as in [regression gates](#/l/11-evals/regression-gates-in-ci). All of it below zero: roll back. All of it above the drop you can live with, here −5 points: go on. Otherwise: wait.

The second rule is new. In the CI gate an unclear result was green. Here "not proven bad" is not enough to go on, because the next stage gives the change to five times as many users.

<predict-q id="p-three" kind="choice">

The new version was right on 106 of 118 judged answers, the old one on 90%. The range of the change is −5.7 to +5.4 points. What now?

- Go on: 89.8% is almost 90%
- Roll back: it is lower
- <span data-correct>Wait: the range still allows a drop of more than 5 points</span>

<div slot="reveal">

**Wait.** The new version may be equal, and it may be 5.7 points worse. Both fit 118 answers. After 237 judged answers at the same rate, the range is −4.1 to +3.9, and the release may go on.

</div>
</predict-q>

Errors need no judge and no patience. They get their own rule, which can act after 40 questions. That is the part you know from ordinary services.

## Code along

Four steps. Replace each `____` and press **Run**. One row of the simulation is ten minutes:

```
{"minute": 540, "stable": {"requests": 380, "errors": 4, "judged": 94, "right": 87},
                "canary": {"requests": 20, "errors": 0, "judged": 5, "right": 1}}
```

Minute 540 is 09:00. `stable` is the old version.

### Step 1: two versions, two totals

<py-cell id="s1-add" title="Step 1 · add up each version" uses="canary">
<script type="text/x-python" data-part="starter">
def add_up(rows, name):
    total = {field: sum(row[name][field] for row in rows) for field in ("requests", "errors", "judged", "right")}
    total["error_rate"] = ____ if total["requests"] else None        # of all questions
    total["right_rate"] = ____ if total["judged"] else None          # of the answers somebody looked at
    return total

draw = rng(1)
rows = [ten_minutes(540 + 10 * i, 5, RELEASES["worse"], draw) for i in range(24)]      # 4 hours, 5 users in 100
stable, canary = add_up(rows, "stable"), add_up(rows, "canary")
for name, t in [("stable", stable), ("canary", canary)]:
    print(f"{name}: errors {t['errors']} of {t['requests']} = {t['error_rate']:.1%}   right {t['right']} of {t['judged']} = {t['right_rate']:.1%}")
whole = (stable["right"] + canary["right"]) / (stable["judged"] + canary["judged"])
print(f"the dashboard, everything together: {whole:.1%}")
</script>
<script type="text/x-python" data-part="solution">
def add_up(rows, name):
    total = {field: sum(row[name][field] for row in rows) for field in ("requests", "errors", "judged", "right")}
    total["error_rate"] = total["errors"] / total["requests"] if total["requests"] else None        # of all questions
    total["right_rate"] = total["right"] / total["judged"] if total["judged"] else None             # of the answers somebody looked at
    return total

draw = rng(1)
rows = [ten_minutes(540 + 10 * i, 5, RELEASES["worse"], draw) for i in range(24)]      # 4 hours, 5 users in 100
stable, canary = add_up(rows, "stable"), add_up(rows, "canary")
for name, t in [("stable", stable), ("canary", canary)]:
    print(f"{name}: errors {t['errors']} of {t['requests']} = {t['error_rate']:.1%}   right {t['right']} of {t['judged']} = {t['right_rate']:.1%}")
whole = (stable["right"] + canary["right"]) / (stable["judged"] + canary["judged"])
print(f"the dashboard, everything together: {whole:.1%}")
</script>
<script type="text/x-python" data-part="check">
_row = {"minute": 0, "stable": {"requests": 200, "errors": 4, "judged": 50, "right": 40}, "canary": {"requests": 100, "errors": 10, "judged": 20, "right": 15}}
_s, _c = add_up([_row, _row], "stable"), add_up([_row], "canary")
assert _c["right_rate"] != 0.15, "You divided the right answers by all questions. Only 20 of the 100 were judged, and nobody knows about the other 80. Divide by total['judged']."
assert _c["right_rate"] == 0.75, f"15 of 20 judged answers were right, so the rate is 0.75. Yours is {_c['right_rate']}. Use total['right'] / total['judged']."
assert _c["error_rate"] != 0.5, "You divided the errors by the judged answers. Every question can fail, judged or not. Divide by total['requests']."
assert _c["error_rate"] == 0.1, f"10 of 100 questions failed, so the rate is 0.1. Yours is {_c['error_rate']}. Use total['errors'] / total['requests']."
assert _s["right_rate"] == 0.8 and _s["error_rate"] == 0.02, f"Two rows of 40 right of 50 judged make 80 of 100. Yours: {_s['right_rate']}. Use the sums in total."
assert add_up([], "canary")["right_rate"] is None, "With no rows there is no rate. Keep the `if ... else None`."
assert (stable["right"], canary["right"]) == (1840, 87), "Leave the lines below the function as they were."
</script>
<div data-hint>The two rates have different denominators. Every question can fail. Only a judged answer can be called right.</div>
<div data-hint><code>total["errors"] / total["requests"]</code> and <code>total["right"] / total["judged"]</code>.</div>
</py-cell>

Apart, the versions are 8 points from each other: 81.9% and 73.7%. Together they are 81.5%. Every metric you want to compare needs the version as a label on each request. The [receipt](#/l/12-production/versioning-prompts-and-models) of the versioning lesson is where it comes from.

### Step 2: how long will it take?

Ask this before the release, because the answer may be "three days". The lesson on [sample size](#/l/11-evals/sample-size-and-confidence) gives the number of judged answers that show a drop in 4 of 5 cases. The control is large here, so only the canary's own noise counts:

$$n = \frac{2.8^2 \times q\,(1-q)}{\text{drop}^2} \qquad q = \text{the share of right answers if it is bad}$$

For a drop from 90% to 80%: 7.84 × 0.8 × 0.2 ÷ 0.01 ≈ 126 answers.

<py-cell id="s2-wait" title="Step 2 · from answers to hours" uses="canary">
<script type="text/x-python" data-part="starter">
def answers_needed(drop, right_now=0.90):
    q = right_now - drop
    return math.ceil(2.8 ** 2 * q * (1 - q) / drop ** 2)

def hours_needed(drop, share, judged=0.25, an_hour=2400):
    """share: users in 100 who have the new version. judged: the part of the answers that is graded."""
    judged_an_hour = ____                      # judged answers of the NEW version in one hour
    return answers_needed(drop) / judged_an_hour

print("a drop of    answers    5% of users   25% of users   5%, every answer judged")
for drop in (0.20, 0.10, 0.05, 0.02):
    print(f"{100 * drop:4.0f} points {answers_needed(drop):8} {hours_needed(drop, 5):11.1f} h {hours_needed(drop, 25):11.1f} h {hours_needed(drop, 5, judged=1):13.1f} h")
</script>
<script type="text/x-python" data-part="solution">
def answers_needed(drop, right_now=0.90):
    q = right_now - drop
    return math.ceil(2.8 ** 2 * q * (1 - q) / drop ** 2)

def hours_needed(drop, share, judged=0.25, an_hour=2400):
    """share: users in 100 who have the new version. judged: the part of the answers that is graded."""
    judged_an_hour = an_hour * share / 100 * judged      # judged answers of the NEW version in one hour
    return answers_needed(drop) / judged_an_hour

print("a drop of    answers    5% of users   25% of users   5%, every answer judged")
for drop in (0.20, 0.10, 0.05, 0.02):
    print(f"{100 * drop:4.0f} points {answers_needed(drop):8} {hours_needed(drop, 5):11.1f} h {hours_needed(drop, 25):11.1f} h {hours_needed(drop, 5, judged=1):13.1f} h")
</script>
<script type="text/x-python" data-part="check">
_h = hours_needed(0.10, 5)
assert abs(_h - 0.042) > 1e-3, "share is a number of users in 100, so 5 means 5%. Divide it by 100."
assert abs(_h - 0.0525) > 1e-3 and abs(_h - 0.21) > 1e-3, "You counted the answers of both versions. Only the new version's answers are scarce: multiply by share / 100."
assert abs(_h - 1.05) > 1e-3, "Not every answer is judged. Multiply by judged as well."
assert abs(_h - 4.2) < 1e-9, f"2,400 questions an hour, 5 in 100 go to the new version, 1 in 4 is judged: 30 an hour. 126 answers then take 4.2 hours. Yours: {_h:.2f}."
assert abs(hours_needed(0.10, 5, judged=1) - 1.05) < 1e-9, "With every answer judged it is 120 an hour, so 1.05 hours. Use the parameter judged, not 0.25."
</script>
<div data-hint>Start with the questions in an hour. Keep the part that goes to the new version, then the part of those that is judged.</div>
<div data-hint><code>an_hour * share / 100 * judged</code></div>
</py-cell>

A 10-point drop takes 4.2 hours, and a 2-point drop almost three days. In this table, half the drop costs about three times the wait. You have two levers: more users, or more judging. Judging every canary answer is often the cheaper one, because the canary is small. If neither gets the wait below a day or two, say in the release note which drop this canary **cannot** see.

### Step 3: the verdict

<py-cell id="s3-decide" title="Step 3 · roll back, go on, or wait" uses="canary" needs="s1-add">
<script type="text/x-python" data-part="starter">
def decide(stable, canary, allowed=0.05):
    if canary["requests"] >= 40:                                      # errors: no judge needed, so this can be fast
        low, high = change_range(stable["errors"], stable["requests"], canary["errors"], canary["requests"])
        if low > 0.02:                                                # surely at least 2 points more errors
            return "roll back", "errors"
    if canary["judged"] < 50:
        return "wait", "too few judged answers"
    low, high = change_range(stable["right"], stable["judged"], canary["right"], canary["judged"])
    if ____:                                                          # all of the range is a drop
        return "roll back", f"answers are worse: {100 * low:+.1f} to {100 * high:+.1f} points"
    if ____:                                                          # even the worst case is a drop you allow
        return "go on", f"at most a small drop: {100 * low:+.1f} to {100 * high:+.1f} points"
    return "wait", f"could still be either: {100 * low:+.1f} to {100 * high:+.1f} points"

print("the four hours of step 1:", decide(stable, canary))
old = {"requests": 9120, "errors": 91, "judged": 2257, "right": 2031}          # 90% right
for new in [(480, 5, 118, 106), (960, 10, 237, 213), (480, 5, 118, 94), (480, 40, 110, 99)]:
    print(new, decide(old, dict(zip(("requests", "errors", "judged", "right"), new))))
</script>
<script type="text/x-python" data-part="solution">
def decide(stable, canary, allowed=0.05):
    if canary["requests"] >= 40:                                      # errors: no judge needed, so this can be fast
        low, high = change_range(stable["errors"], stable["requests"], canary["errors"], canary["requests"])
        if low > 0.02:                                                # surely at least 2 points more errors
            return "roll back", "errors"
    if canary["judged"] < 50:
        return "wait", "too few judged answers"
    low, high = change_range(stable["right"], stable["judged"], canary["right"], canary["judged"])
    if high < 0:                                                      # all of the range is a drop
        return "roll back", f"answers are worse: {100 * low:+.1f} to {100 * high:+.1f} points"
    if low > -allowed:                                                # even the worst case is a drop you allow
        return "go on", f"at most a small drop: {100 * low:+.1f} to {100 * high:+.1f} points"
    return "wait", f"could still be either: {100 * low:+.1f} to {100 * high:+.1f} points"

print("the four hours of step 1:", decide(stable, canary))
old = {"requests": 9120, "errors": 91, "judged": 2257, "right": 2031}          # 90% right
for new in [(480, 5, 118, 106), (960, 10, 237, 213), (480, 5, 118, 94), (480, 40, 110, 99)]:
    print(new, decide(old, dict(zip(("requests", "errors", "judged", "right"), new))))
</script>
<script type="text/x-python" data-part="check">
_old = {"requests": 9120, "errors": 91, "judged": 2257, "right": 2031}
def _d(requests, errors, judged, right, **k):
    return decide(_old, {"requests": requests, "errors": errors, "judged": judged, "right": right}, **k)[0]
assert _d(480, 5, 118, 106) != "roll back", "106 of 118 has a range from -5.7 to +5.4, and you roll it back. That tests low < 0. All of the range is a drop only when its upper end is below zero: high < 0."
assert _d(480, 5, 118, 106) != "go on", "106 of 118 has a range from -5.7 to +5.4, and you go on. A drop of 5.7 points is still possible, and you allow 5. Test the lower end: low > -allowed."
assert _d(480, 5, 118, 94) == "roll back", f"94 of 118 has a range from -17.7 to -3.0. All of it is a drop, so roll back. Yours: {_d(480, 5, 118, 94)!r}. Test high < 0."
assert _d(960, 10, 237, 213) == "go on", f"213 of 237 has a range from -4.1 to +3.9. The worst case is a drop of 4.1 points, and 5 are allowed. Yours: {_d(960, 10, 237, 213)!r}. Test low > -allowed: note the minus."
assert _d(480, 5, 118, 106, allowed=0.10) == "go on", "With 10 points allowed, the range from -5.7 to +5.4 is fine. Use the parameter allowed, not a fixed 0.05."
assert _d(480, 40, 110, 99) == "roll back" and _d(480, 5, 49, 30) == "wait", "Keep the rule for errors and the minimum of 50 judged answers as they were."
</script>
<div data-hint>The range runs from <code>low</code> to <code>high</code>. For "all of it is below 0", look at the end that is closest to 0.</div>
<div data-hint><code>high &lt; 0</code>, and <code>low &gt; -allowed</code>. The allowed drop is a positive number, so it needs a minus.</div>
</py-cell>

The number 5 is a decision about your product, not about statistics. A smaller allowed drop protects quality and makes every release slower.

### Step 4: a release without a person

Now the loop. It starts at 5 users in 100, looks once an hour, and moves on or back.

<py-cell id="s4-release" title="Step 4 · run it, then run it 100 times" uses="canary" needs="s1-add,s3-decide">
<script type="text/x-python" data-part="starter">
def run_release(change, seed, stages=(5, 25, 50)):
    draw, minute = rng(seed), 540                                      # it starts at 09:00
    for share in stages:
        rows, verdict = ____, "wait"                                   # every stage starts to count again
        while verdict == "wait":
            for _ in range(6):                                         # one hour
                rows.append(ten_minutes(minute, share, change, draw))
                minute += 10
            verdict, why = decide(add_up(rows, "stable"), add_up(rows, "canary"))
            if verdict == "wait" and len(rows) >= 48 * 6:
                verdict = "ask a person"                               # two days without an answer
        if ____:                                                       # nothing but this verdict may open the next stage
            return verdict, share, (minute - 540) / 60
    return "everybody", 100, (minute - 540) / 60

print("one release:", run_release(RELEASES["worse"], 0))
print("release          rolled back   everybody   a person   hours (middle)")
for kind, change in RELEASES.items():
    runs = [run_release(change, seed) for seed in range(100)]
    ends = [end for end, share, hours in runs]
    print(f"{kind:15} {ends.count('roll back'):10} {ends.count('everybody'):12} {ends.count('ask a person'):10} {sorted(r[2] for r in runs)[50]:14.0f}")
</script>
<script type="text/x-python" data-part="solution">
def run_release(change, seed, stages=(5, 25, 50)):
    draw, minute = rng(seed), 540                                      # it starts at 09:00
    for share in stages:
        rows, verdict = [], "wait"                                     # every stage starts to count again
        while verdict == "wait":
            for _ in range(6):                                         # one hour
                rows.append(ten_minutes(minute, share, change, draw))
                minute += 10
            verdict, why = decide(add_up(rows, "stable"), add_up(rows, "canary"))
            if verdict == "wait" and len(rows) >= 48 * 6:
                verdict = "ask a person"                               # two days without an answer
        if verdict != "go on":                                         # nothing but this verdict may open the next stage
            return verdict, share, (minute - 540) / 60
    return "everybody", 100, (minute - 540) / 60

print("one release:", run_release(RELEASES["worse"], 0))
print("release          rolled back   everybody   a person   hours (middle)")
for kind, change in RELEASES.items():
    runs = [run_release(change, seed) for seed in range(100)]
    ends = [end for end, share, hours in runs]
    print(f"{kind:15} {ends.count('roll back'):10} {ends.count('everybody'):12} {ends.count('ask a person'):10} {sorted(r[2] for r in runs)[50]:14.0f}")
</script>
<script type="text/x-python" data-part="check">
_keep = decide
try:
    decide = lambda s, c: ("wait", "")
    _r = run_release(RELEASES["harmless"], 0, stages=(5,))
    assert _r[0] == "ask a person", f"This release never got a verdict in two days, and yours ended with {_r[0]!r}. Only 'go on' may open the next stage: test verdict != \"go on\"."
    _seen = []
    decide = lambda s, c: (_seen.append(s["requests"] + c["requests"]) or "go on", "")
    _r = run_release(RELEASES["harmless"], 0)
    assert _r[0] == "everybody", f"Three times 'go on' must end with everybody. Yours: {_r}. Return early only when the verdict is not 'go on'."
    assert _seen == [2400, 2400, 2400], f"After the first hour of each stage there are 2,400 questions to compare. Yours: {_seen}. Start every stage with an empty list."
finally:
    decide = _keep
_ends = [run_release(RELEASES["harmless"], _s)[0] for _s in range(100)]
assert _ends.count("roll back") == 17, f"17 of the 100 harmless releases should be rolled back. Yours: {_ends.count('roll back')}."
</script>
<div data-hint>The rows of the last stage must not be mixed into the next one, so a stage starts with an empty list.</div>
<div data-hint>There are three verdicts here that stop the release or let it through. Name the one that lets it through: <code>verdict != "go on"</code>.</div>
</py-cell>

Read the table row by row. "broken" is gone after one look. All 100 of the "worse" releases are taken back, half of them within 3 hours. Nobody was woken up.

Then look at "harmless". 17 of 100 releases that change nothing are rolled back. The range is a 95% range, so why not 2 or 3? Because the code looks again every hour, and each look is a new chance to be unlucky. This is called [[peeking]]. Go deeper repairs it.

A false rollback costs an engineer an hour. A false "go on" costs users wrong answers. So this rule errs on the cheaper side, but 17 in 100 is too often for people to keep trusting it.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="The three verdicts as bands against two lines, zero and minus five. A band fully below zero: roll back. A band fully above minus five: go on. A band that crosses both: wait.">
  <text x="66" y="28" font-size="17">−5</text>
  <text x="156" y="28" font-size="17">0</text>
  <path class="ink" d="M78 36 L78 214 M162 36 L162 214" stroke-dasharray="5 5"/>
  <path class="ink no" d="M16 70 L140 70"/>
  <text x="184" y="76" font-size="19">roll back</text>
  <path class="ink" d="M40 126 L206 126"/>
  <text x="216" y="132" font-size="19">wait</text>
  <path class="ink hl" d="M96 182 L200 182"/>
  <text x="214" y="188" font-size="19">go on</text>
  <text x="14" y="232" font-size="15" class="soft">the bar is the range, not the score</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: compare with before.** A colleague has a simpler plan. No labels, no control: compare the new version with the numbers from the four hours before the release. The release changes nothing, and it starts at 09:00.

<predict-q id="b1-p" kind="choice">

How many of 100 harmless releases does the colleague roll back after six hours?

- About 5
- About 30
- <span data-correct>More than 80</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · before against now" uses="canary">
<script type="text/x-python" data-part="starter">
def rolled_back(change, start):
    before_after = same_hours = 0
    for seed in range(100):
        draw = rng(seed)
        before = [ten_minutes(start - 240 + 10 * i, 0, change, draw) for i in range(24)]       # 4 hours, nobody has it yet
        after = [ten_minutes(start + 10 * i, 5, change, draw) for i in range(36)]              # 6 hours, 5 users in 100
        new = add_up(after, "canary")
        before_after += decide(add_up(before, "stable"), new)[0] == "roll back"
        same_hours += decide(add_up(after, "stable"), new)[0] == "roll back"
    return before_after, same_hours

print("rolled back, of 100              against before   against the same hours")
print("harmless, released at 09:00  ", *(f"{n:14}" for n in rolled_back(RELEASES["harmless"], 540)))
print("10 points worse, at 17:00    ", *(f"{n:14}" for n in rolled_back(RELEASES["worse"], 1020)))
</script>
</py-cell>

<div slot="why">

**85 of 100**, against 4 with the control. The questions got harder at 09:00, and the new version was blamed for the morning. The second line is worse: a release that breaks 10 answers in 100, shipped at 17:00 when questions become easy, is caught 10 times instead of 94.

The workbook warns about this too: the degradation "may very well have happened in the control system too". For a model there is one more reason. The vendor can change something on the same day, and then both sides move together. The control shows that it was not you.

It also has a blind spot. If both versions get worse together, the difference is zero and the canary is green. Your [quality alert](#/l/12-production/alerts-worth-waking-for) has to catch that one.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a smaller canary is a safer canary.** Somebody asks for 1% instead of 5%, "to protect the users". Take the release that is 10 points worse and count the questions that the new version answers before it is rolled back.

<predict-q id="b2-p" kind="choice">

A first stage of 1% instead of 5%. How many questions get an answer from the worse version?

- About a fifth as many
- <span data-correct>Almost as many, but it takes about four times as long</span>
- None: at 1% it is never found

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · who is protected from what" uses="canary">
<script type="text/x-python" data-part="starter">
print("release   first share   hours until rollback   questions the new version answered")
for kind in ("worse", "broken"):
    for share in (1, 5, 25, 50):
        runs = [release(RELEASES[kind], seed, stages=[share, 100], look=10) for seed in range(100)]     # looks every 10 minutes
        back = [r for r in runs if r["end"] == "roll back"]
        print(f"{kind:7} {share:10}% {sum(r['minutes'] for r in back) / len(back) / 60:18.1f} {sum(r['exposed'] for r in back) / len(back):28.0f}")
</script>
</py-cell>

<div slot="why">

**309 questions at 1%, 366 at 5%.** But 12.9 hours instead of 3.1. The rule needs a certain number of judged answers, and it does not care how long they take. A smaller share only makes them arrive more slowly.

At 25% and 50% the number does grow, to 542 and 774. There ten minutes bring more answers than the rule needs, and the canary overshoots.

The release with 30% errors shows where a small share does help. It needs 40 questions. At 5% those take 20 minutes. At 50% the first ten minutes already hold 200. **A small share protects against a failure that is found quickly. It does not protect against a slow, quiet one.** For that one, judge more.

</div>
</break-it>

## In real models

What we expect to last:

- **The version is a label on every request**, every judged answer and every error.
- **Same hours, side by side.** Before against after is a guess.
- **Three verdicts.** "We cannot tell yet" must not open the next stage.
- **Plan the wait from the drop you want to see**, before you start.
- **The way back is a setting**, tested, and needs no build.

<right-now checked="2026-12-26">

**What a rollout tool gives you.** Argo Rollouts, a tool for Kubernetes, has the same three endings. We read its docs and did not run it. <claim-tag kind="documented"></claim-tag>

| This lesson | Argo Rollouts |
|---|---|
| 5, 25, 50 users in 100 | `setWeight` steps |
| A look every hour | `interval` on a metric |
| Roll back | A failed analysis "causes the Rollout to abort, setting the canary weight back to zero" |
| Go on | `successCondition` holds, and the next step starts |
| Ask a person | "Inconclusive runs causes a rollout to become paused at its current step. Manual intervention is then needed" |

What it does not give you: the judged answers, the comparison with the control, and the range. Its examples read an HTTP success rate from Prometheus. For a prompt, you publish your own number and let the tool read it. Check also whether your traffic split works by user or by request.

Sources: [Argo Rollouts: analysis](https://argo-rollouts.readthedocs.io/en/stable/features/analysis/) · [Google SRE Workbook: canarying releases](https://sre.google/workbook/canarying-releases/)

</right-now>

### When the canary is green and the release is bad

A canary sees what you measure. Read the problem, and say which signal you would trust.

<wild-card id="openai-sycophancy-rollback" ask></wild-card>

Anthropic described a related case in September 2025. Its teams "deploy to small "canary" groups first", and three faults still reached users, partly because the evaluations "simply didn't capture the degradation users were reporting". Both companies then said which evaluations they would add or improve. A canary rule needs that habit: after each incident, ask which metric would have seen it.

**What to do with this as an engineer**

1. Put the version on every request, and split one chart by it.
2. Compute the wait for a 10-point and a 3-point drop at your traffic. Write both next to the button.
3. Roll back once on purpose, on a quiet day, and time it.
4. Start with automatic rollback for errors only. Add quality when you have measured its false alarms on releases that change nothing.
5. Read twenty answers of the canary yourself before the last stage.

## Go deeper

### The price of looking every hour

One look at a 95% range is wrong about 2 or 3 times in 100 in the direction that matters here. But your code takes a look every hour, and it stops at the first bad one. In 400 harmless releases, the rule from step 3 rolled back 9.8% with a look every four hours, 15.8% with one every hour, and 22.8% with one every ten minutes.

Medical trials have this problem too: doctors must look early, because a harmful treatment has to stop. One old answer, the Haybittle–Peto rule, asks for much stronger evidence at every early look (a p-value of 0.001) and uses the usual bar only at the end. We borrow the idea, not the exact numbers: **3 standard errors to roll back, and 1.96 to go on.**

<py-cell id="d1-patient" title="Exercise · a stricter bar for rolling back" uses="canary">
<script type="text/x-python" data-part="starter">
def patient(stable, canary, allowed=0.05):
    if canary["requests"] >= 40:
        low, _ = change_range(stable["errors"], stable["requests"], canary["errors"], canary["requests"], z=3)
        if low > 0.02:
            return "roll back", "errors"
    if canary["judged"] < 50:
        return "wait", "too few judged answers"
    numbers = stable["right"], stable["judged"], canary["right"], canary["judged"]
    if ____:                                             # the whole WIDE range (z=3) is a drop
        return "roll back", "answers are worse"
    if ____:                                             # the usual range (z=1.96) is above the allowed drop
        return "go on", "at most a small drop"
    return "wait", "could still be either"

print("release          rolled back   everybody   hours (middle)")
for kind, change in RELEASES.items():
    runs = [release(change, seed, rule=patient) for seed in range(100)]
    ends = [r["end"] for r in runs]
    print(f"{kind:15} {ends.count('roll back'):10} {ends.count('everybody'):12} {sorted(r['minutes'] for r in runs)[50] / 60:14.0f}")
</script>
<script type="text/x-python" data-part="solution">
def patient(stable, canary, allowed=0.05):
    if canary["requests"] >= 40:
        low, _ = change_range(stable["errors"], stable["requests"], canary["errors"], canary["requests"], z=3)
        if low > 0.02:
            return "roll back", "errors"
    if canary["judged"] < 50:
        return "wait", "too few judged answers"
    numbers = stable["right"], stable["judged"], canary["right"], canary["judged"]
    if change_range(*numbers, z=3)[1] < 0:               # the whole WIDE range (z=3) is a drop
        return "roll back", "answers are worse"
    if change_range(*numbers, z=1.96)[0] > -allowed:     # the usual range (z=1.96) is above the allowed drop
        return "go on", "at most a small drop"
    return "wait", "could still be either"

print("release          rolled back   everybody   hours (middle)")
for kind, change in RELEASES.items():
    runs = [release(change, seed, rule=patient) for seed in range(100)]
    ends = [r["end"] for r in runs]
    print(f"{kind:15} {ends.count('roll back'):10} {ends.count('everybody'):12} {sorted(r['minutes'] for r in runs)[50] / 60:14.0f}")
</script>
<script type="text/x-python" data-part="check">
_old = {"requests": 9120, "errors": 91, "judged": 2257, "right": 2031}
def _p(requests, errors, judged, right):
    return patient(_old, {"requests": requests, "errors": errors, "judged": judged, "right": right})[0]
assert _p(480, 5, 118, 94) == "wait", f"94 of 118: the usual range is -17.7 to -3.0, but with z=3 it reaches from -21.6 to +1.0. That is not enough to roll back yet. Yours: {_p(480, 5, 118, 94)!r}. Use change_range(*numbers, z=3)[1] < 0."
assert _p(480, 5, 118, 84) == "roll back", f"84 of 118 is so low that even the wide range is all below zero. Yours: {_p(480, 5, 118, 84)!r}. The upper end is index [1]."
assert _p(960, 10, 237, 213) == "go on", f"213 of 237: the usual range is -4.1 to +3.9, so go on. With z=3 it reaches -6.3. Yours: {_p(960, 10, 237, 213)!r}. Going on uses z=1.96."
assert _p(480, 5, 118, 106) == "wait", f"106 of 118 can still be a drop of 5.7 points, so wait. Yours: {_p(480, 5, 118, 106)!r}."
</script>
<div data-hint><code>change_range(*numbers, z=3)</code> returns <code>(low, high)</code>. Take <code>[0]</code> or <code>[1]</code>.</div>
<div data-hint><code>change_range(*numbers, z=3)[1] &lt; 0</code>, then <code>change_range(*numbers, z=1.96)[0] &gt; -allowed</code>.</div>
</py-cell>

False rollbacks fall from 17 to 0 in 100 (0.5% in 400). The price is time for real problems: the release that is 10 points worse now takes 6 hours instead of 3, and the one that is 4 points worse takes 21 instead of 8. The broken one is still gone at the first look.

One more thing to notice. A new version that is surely worse, but by less than 5 points, may now go on: that is what "allowed" means. If you never want that, set `allowed` lower and pay in hours.

### Do not add up two stages

Step 4 starts to count again at every stage. That looks wasteful. Here is a harmless release whose first stage ran at night with 5% of users, and whose second stage ran in the working day with 50%. Add everything up and compare.

<py-cell id="d2-stages" title="Exercise · one comparison per stage" uses="canary">
<script type="text/x-python" data-part="starter">
draw = rng(0)
night = [ten_minutes(180 + 10 * i, 5, RELEASES["harmless"], draw) for i in range(36)]       # 6 hours from 03:00
day = [ten_minutes(540 + 10 * i, 50, RELEASES["harmless"], draw) for i in range(36)]        # 6 hours from 09:00

def difference(rows):
    return add_up(rows, "canary")["right_rate"] - add_up(rows, "stable")["right_rate"]

def stage_by_stage(stages):
    """Each stage has its own difference. Average them, weighted by the canary's judged answers."""
    weights = [add_up(rows, "canary")["judged"] for rows in stages]
    return ____

print(f"night {100 * difference(night):+.1f}   day {100 * difference(day):+.1f}   both added up {100 * difference(night + day):+.1f} points")
print("verdict on the sum:", decide(add_up(night + day, "stable"), add_up(night + day, "canary")))
print(f"stage by stage: {100 * stage_by_stage([night, day]):+.1f} points")
</script>
<script type="text/x-python" data-part="solution">
draw = rng(0)
night = [ten_minutes(180 + 10 * i, 5, RELEASES["harmless"], draw) for i in range(36)]       # 6 hours from 03:00
day = [ten_minutes(540 + 10 * i, 50, RELEASES["harmless"], draw) for i in range(36)]        # 6 hours from 09:00

def difference(rows):
    return add_up(rows, "canary")["right_rate"] - add_up(rows, "stable")["right_rate"]

def stage_by_stage(stages):
    """Each stage has its own difference. Average them, weighted by the canary's judged answers."""
    weights = [add_up(rows, "canary")["judged"] for rows in stages]
    return sum(w * difference(rows) for w, rows in zip(weights, stages)) / sum(weights)

print(f"night {100 * difference(night):+.1f}   day {100 * difference(day):+.1f}   both added up {100 * difference(night + day):+.1f} points")
print("verdict on the sum:", decide(add_up(night + day, "stable"), add_up(night + day, "canary")))
print(f"stage by stage: {100 * stage_by_stage([night, day]):+.1f} points")
</script>
<script type="text/x-python" data-part="check">
def _r(sj, sr, cj, cr):
    return [{"minute": 0, "stable": {"requests": sj, "errors": 0, "judged": sj, "right": sr}, "canary": {"requests": cj, "errors": 0, "judged": cj, "right": cr}}]
_a, _b = _r(1000, 900, 100, 80), _r(100, 50, 300, 180)          # differences -0.1 with weight 100, +0.1 with weight 300
_got = stage_by_stage([_a, _b])
assert abs(_got - 0.0) > 1e-9, "You took the plain average of the stages. A stage with 300 judged canary answers should count three times as much as one with 100. Multiply each difference by its weight and divide by sum(weights)."
assert abs(_got - difference(_a + _b)) > 1e-9, "You added up the rows of all stages first. That is the comparison that goes wrong. Call difference once per stage."
assert abs(_got - 0.05) < 1e-9, f"Differences of -0.1 (weight 100) and +0.1 (weight 300) average to +0.05. Yours: {_got:+.3f}. Divide by sum(weights)."
</script>
<div data-hint>Call <code>difference(rows)</code> for each stage and multiply it by that stage's weight.</div>
<div data-hint><code>sum(w * difference(rows) for w, rows in zip(weights, stages)) / sum(weights)</code></div>
</py-cell>

The new version is 0.8 points behind at night and 1.4 ahead in the day. Added up, it is **4.3 points behind**, and the rule rolls it back. Nothing is wrong with the arithmetic. Most of the canary's answers come from the hard day, and most of the control's from the easy night, so the sum compares day with night. Statisticians call this Simpson's paradox. The rule for you: never add up counts from periods with a different split.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="Night: new version minus 0.8 points. Day: plus 1.4 points. Both added up: minus 4.3 points, which is wrong. The old version's answers are mostly from the easy night, the new version's mostly from the hard day.">
  <text x="14" y="32" font-size="19">night, 5%</text>
  <text x="140" y="32" font-size="19">−0.8</text>
  <text x="14" y="64" font-size="19">day, 50%</text>
  <text x="140" y="64" font-size="19">+1.4</text>
  <path class="ink" d="M12 78 L200 78"/>
  <text x="14" y="106" font-size="19">added up</text>
  <text x="140" y="106" font-size="19">−4.3</text>
  <path class="ink no" d="M134 101 L186 95"/>
  <text x="236" y="40" font-size="16" class="soft">old version: mostly</text>
  <text x="236" y="62" font-size="16" class="soft">answers of the easy night</text>
  <text x="236" y="90" font-size="16" class="soft">new version: mostly</text>
  <text x="236" y="112" font-size="16" class="soft">answers of the hard day</text>
  <text x="14" y="152" font-size="19">compare inside a stage, then average</text>
  <path class="ink hl" d="M12 161 Q150 167 322 160"/>
</svg>
</figure>

### Shadow traffic: a stage with no users

Before 5% you can run the new version on a copy of real questions and throw its answers away. This is [[shadow traffic|shadow-traffic]]. Google's workbook calls it teeing: the canary "serves the copy and discards the responses".

| | Shadow | Canary |
|---|---|---|
| Users see it | No | A few do |
| Same question on both sides | Yes, so you can compare pair by pair | No |
| What it costs | A second model call for every copied question | Nothing extra |
| What it cannot show | What users do next: ask again, give up, call | What you do not measure |
| Danger | Tools that act. A shadow must not send, book or pay | Real users get real mistakes |

Shadow is the better first stage when a wrong answer is expensive and the feature only talks. When a mistake is cheap and the question is how users react, go to the small canary: a shadow cannot show that. For an [agent that acts](#/l/10-agents/human-approval), replace its writing tools with ones that record what they would have done.

### What a rollback does not bring back

Moving the share to 0 takes one write. These stay:

- **Answers already given**, and anything a user did because of them. Keep the list of requests that the bad version served. You have it, because of the label.
- **Conversations in progress.** The old prompt now reads turns that the new one wrote.
- **Data in a new shape.** If the new version writes a field that the old one cannot read, there is no way back. Ship the reader first, and the writer one release later.
- **The old model.** A rollback to a retired model fails. Keep the [end dates](#/l/12-production/versioning-prompts-and-models) of both versions in view.
- **Warm caches.** The new version starts with a cold [prompt cache](#/l/12-production/prompt-and-semantic-caching), so it can look slower and dearer in its first minutes. Do not roll back on that.

### What to compare besides right and wrong

The workbook says to pick "the top few metrics" and "perhaps no more than a dozen". Each extra metric is one more chance of a false alarm, so give most of them no power to act.

| Signal | Speed | May it roll back alone? |
|---|---|---|
| Errors, empty or cut-off answers | Minutes | Yes |
| Answers that break a [code check](#/l/11-evals/code-checks-first): invalid JSON, no source, a banned phrase | Minutes, on every answer | Yes, it is cheap and exact |
| Judged quality | Hours | Yes, with the stricter bar |
| p95 latency, [cost per task](#/l/12-production/cost-per-successful-task) | An hour | Only above a hard limit |
| Users ask again, ask for a person, press thumbs down | Hours to days | No. Show it to a person |
| Money, returns, cancellations | Weeks | No. The canary is long over |

Slices matter as well. A new prompt can be better on average and break one language. With 5% of the traffic you will not have enough answers for each slice, so put the critical ones into the [must-pass list](#/l/11-evals/regression-gates-in-ci) before the release.

### Two limits of our simulation

**Users come in groups.** We drew each answer on its own. In reality one user in the canary asks ten questions, all hard. Those ten are worth less than ten answers from ten users, and the true range is wider than ours. If a few users send most of the traffic, count per user.

**The judge is perfect here.** With a judge that is wrong 10 times in 100, in both directions, a true drop of 10 points shows up as 8. You need almost twice as many answers to see it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The canary looks fine, and users complain | The chart shows the total, or nobody measures what they complain about | Split it by version. Then read the answers |
| Rolled back every Monday morning | Compared with the weekend | Compare the same hours |
| Users see two styles of answer in one conversation | The split is by request | Log the version, look at one user |
| It never decides | Too little traffic or judging for the allowed drop | Step 2, with your numbers |
| The canary goes on with no judged answers at all | "No bad news" counts as good | Turn the judge off. The verdict must stay "wait" |
| A rollback changes nothing | The label is cached, or a second service pins the new version | Time a rollback on purpose |
| Two releases at once, one bad | Two canaries overlap | One at a time. The workbook "strongly" advises it |

### Trade-offs

- **Fast or sure.** Every hour less of waiting is a larger drop that you cannot see. With several releases a day, put more weight on shadow and evals.
- **Automatic or by hand.** Automatic rollback is safe because going back is cheap. Automatic **promotion** is the bolder half. Many teams automate the first and keep a person on the second.
- **Low traffic.** With 100 questions a day, a 5% canary is 5 answers a day. Skip the percentages: use shadow, let colleagues use it for a week, and read the answers.

### Harder exercises

1. Let the judge be wrong 10 times in 100. Change `ten_minutes` in your own copy. How many "worse" releases get to everybody, and how much longer do rollbacks take?
2. Judge every canary answer and 1 in 20 of the control. Compute the bill for a day against 1 in 4 on both sides, and compare the hours of step 2.
3. Add a rule that ends the release early when the new version is clearly **better**. Is there a reason to hurry?
4. Give each user ten questions with the same luck. Measure the false rollbacks again, then count per user and repeat.
5. Write the release note for a change that moves you to a cheaper model. Which drop do you allow, who signed it, and how long will the canary take?

### Interview questions

**How would you ship a new prompt safely?**
The eval gate runs in CI on fixed examples. Then a shadow run if mistakes are expensive. Then 5% of users, chosen by a hash of their id, compared with the others in the same hours. Errors can roll back in minutes. Quality needs a planned number of judged answers, so I compute the wait beforehand. All of the range below zero means back, all of it above the allowed drop means on, anything else means wait. The old version stays ready until the end.

**Quality on the canary is 3 points lower after an hour. What do you do?**
I look at the number of judged answers. At 30 an hour the range is more than 10 points to each side, so an hour says nothing. I check the errors, which are fast, and I wait for the planned number. I do not stop at the first bad hour, because looking every hour multiplies the false alarms.

**Why not simply use a 1% canary for everything?**
Against a quick, loud failure it helps. Against a quiet drop it does not: the evidence needs the same number of answers, so about as many people get a worse answer, only spread over a longer time. In our simulation 309 against 366 questions, and 12.9 hours against 3.1.

**What can go wrong with automatic rollback?**
False alarms from peeking and from too many metrics. A comparison with the wrong hours. And a rollback that does not work: new data that the old version cannot read, or a model that has been retired.

**The canary was green and the release was bad. Explain.**
Either the drop was smaller than what the canary could see, or it was in something nobody measured, or both versions got worse together. I look for each in that order, and I add the missing check to the eval.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="roll back when all of the range is below zero, go on when all of it is above the allowed drop, otherwise wait">

Name the three verdicts of the canary rule, and when each one is given.

<div slot="answer">

Roll back: the whole range of the change is below zero, or errors are surely up. Go on: the whole range is above the drop you allow, here −5 points. Wait: anything else, and always while too few answers are judged.

</div>
</recall-q>
<recall-q id="r2">

A release that changes nothing starts at 09:00 and is compared with the four hours before. What happens, and what is the right comparison?

<div slot="answer">

It was rolled back 85 times in 100, because the questions get harder at 09:00. Compare with the users who still have the old version, in the same hours: 4 in 100.

</div>
</recall-q>
<recall-q id="r3">

What does a 1% canary protect you from, and what not?

<div slot="answer">

From a failure that is found quickly, such as errors. Not from a quiet drop in quality: the rule needs about the same number of judged answers, so almost as many questions get the worse version (309 against 366), only over 12.9 hours instead of 3.1.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-canarying,argo-rollouts-analysis,openai-expanding-on-sycophancy,anthropic-three-issues-postmortem"></res-list>
