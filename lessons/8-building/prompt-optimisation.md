---
id: 8-building/prompt-optimisation
title: Automatic prompt optimisation
build: A small optimiser that proposes prompt edits, scores each on a dev set and keeps the best, checked on alerts it never saw; then what DSPy adds to that loop.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["eval-basics", "system-prompt"]
widget: prompt-optimisation
sources:
  - Khattab et al. 2023, DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines | https://arxiv.org/abs/2310.03714 | 2023-10-05
  - Opsahl-Ong et al. 2024, Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs (MIPRO) | https://arxiv.org/abs/2406.11695 | 2024-06-17
  - Agrawal et al. 2025, GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning | https://arxiv.org/abs/2507.19457 | 2025-07-25
  - DSPy documentation, Choosing an optimizer | https://dspy.ai/current/diving-deeper/choosing-an-optimizer/ | opened 2026-12-25
  - DSPy documentation, GEPA optimization (getting started) | https://dspy.ai/current/getting-started/gepa-optimization/ | opened 2026-12-25
  - DSPy documentation, GEPA in depth | https://dspy.ai/current/diving-deeper/gepa-in-depth/ | opened 2026-12-25
  - DSPy documentation, BootstrapFewShot family | https://dspy.ai/current/diving-deeper/bootstrap-fewshot-family/ | opened 2026-12-25
  - DSPy API reference, MIPROv2 | https://dspy.ai/current/api/optimizers/MIPROv2/ | opened 2026-12-25
  - DSPy API reference, GEPA overview | https://dspy.ai/current/api/optimizers/GEPA/overview/ | opened 2026-12-25
  - DSPy source, dspy/teleprompt/gepa/gepa.py | https://github.com/stanfordnlp/dspy/blob/main/dspy/teleprompt/gepa/gepa.py | opened 2026-12-25
  - OpenAI, Prompt optimizer | https://developers.openai.com/api/docs/guides/prompt-optimizer | opened 2026-12-25
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - Decagon, Optimizing GEPA for production | https://decagon.ai/blog/optimizing-gepa-for-production | 2026-03-25
  - Gupta et al. 2026, Building Customer Support AI Agents at 100M-User Scale (Nubank) | https://arxiv.org/abs/2606.08867 | 2026-06-07
---

You have edited prompts by hand: change a line, run the test inputs, keep the change if the score went up. That is a loop, and a program can run it. A [[prompt optimiser|prompt-optimisation]] proposes edits, scores each one, and keeps the best. This lesson builds a small one, then shows the three ways it misleads you: it optimises exactly what you measured, it flatters itself on the inputs it searched on, and it turns small sets into confident numbers.

One warning before you start. The small model we recorded turned out to be poor at this task, and we kept the result. It is the case you most need to recognise: a search that reports a large gain, for prompts we cannot tell from a program that prints one fixed word. Published results, with stronger models and more inputs, look different, and "In real models" sets them beside ours.

### What runs on this page

- **The replies are a recording of a real model.** The makers of this site ran SmolLM2-1.7B-Instruct, a small open model with 1.7 billion [[weights]], on GitHub Actions machines (CPU) on 25 December 2026, always taking the most likely next [[token]], with a limit of 12 new tokens. It is far weaker than Claude or GPT.
- **Every prompt the search can reach was recorded beforehand**: 16 prompts on 36 alerts, 576 replies. So the searches, the scores and the tests on this page are computed by your code, from real replies. No model runs here. The limit cut off 137 of the 576, all but one from the four prompts that never ask for a single word.
- **The two halves of the alerts ran on two different processors.** A repeat of 18 replies on the second one came back identical. Go deeper says how far that check reaches.
- **The plan was written before the first run**: which alerts are held back, what counts as right, and what size of difference counts as real. Two things were added after the first half was seen and before the second half was recorded: the comparison with one fixed word, and one prompt written by hand.
- **DSPy is not run on this page.** Its code is shown as its documentation gives it, read on 25 December 2026.

## Predict

The task: a monitoring alert from a web shop arrives, and a model must answer with one word. `page` wakes the engineer on call now. `ticket` means fix it in working hours. `ignore` means there is nothing to fix.

The search has a base prompt and four possible edits, each on or off. Each edit doubles the count, so that makes 2 × 2 × 2 × 2 = 16 prompts. The dev set, the alerts used for scoring during the search, has 18 alerts.

<predict-q id="p-calls" kind="number" answer="288">

To score every one of the 16 prompts on the 18 alerts, how many times is the model called?

<div slot="reveal">

**288.** Each prompt needs one call per alert: 16 × 18. A person who changes one line and runs the set spends 18.

This is the smallest search in the lesson. DSPy's lightest preset would allow 452 scored replies for a set of this size, and its documentation says of two of its optimisers that they "can spend hundreds of dollars in LM calls on a single run."

</div>
</predict-q>

The dev set has six alerts of each kind. On it, the base prompt got 0 of 18 right. The best of the 16 prompts got 8 of 18.

<predict-q id="p-fixed" kind="number" answer="6">

A program with no model prints `ticket` for every alert. How many of the 18 does it get right?

<div slot="reveal">

**6.** Six of the 18 alerts are tickets, so one fixed word is right six times.

So 8 is 2 more than a program that does not read the alert. And the winning prompt answered `ticket` 16 times out of 18. It never said `page`.

The search raised the number, as it was built to. This lesson is about telling that apart from a prompt that works.

</div>
</predict-q>

## Play

This is the search you will write. Nothing here calls a model: every reply is the recording.

1. Press **Run the search**. Read the winner, the number of calls, and the line **what it said**. Each bar has a mark at the score of one fixed word.
2. Press **Open the held-out set**. It shows the winner and the base prompt on 18 alerts the search never used, and says whether the difference is larger than chance.
3. Change **Counts as right** to `the word appears`, and run again. Read the winner's replies.
4. Set **Dev alerts** to 6 and press **Other 6** a few times. Watch the winner change.

<prompt-optimiser id="opt"></prompt-optimiser>

The player shows one search slowly, with the settings in the box above. It stops twice to ask you a question.

<flow-player flow="prompt-search" input-from="#opt" title="One search, proposal by proposal"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The loop of an optimiser: propose an edit, score it on the dev set, keep it if the score is higher, and repeat. The held-out set stands outside the loop and is used once at the end.">
  <text x="96" y="28" font-size="19">propose</text>
  <path class="ink" d="M168 30 Q226 44 222 86 M214 78 L222 90 L230 78"/>
  <text x="170" y="116" font-size="19">score on dev</text>
  <path class="ink" d="M206 128 Q186 168 138 176 M148 168 L134 177 L148 184"/>
  <text x="34" y="184" font-size="19">keep best</text>
  <path class="ink" d="M56 160 Q42 96 88 38 M76 42 L90 34 L90 50"/>
  <path class="ink hl" d="M168 122 Q226 128 284 121"/>
  <text x="20" y="226" font-size="16" class="soft">held-out set: outside the loop,</text>
  <text x="20" y="244" font-size="16" class="soft">opened once, at the end</text>
</svg>
</figure>

An optimiser is a loop with three parts you supply.

- **Candidates.** The prompts it may try. Here: the base prompt plus any of four edits. A real tool asks a model to write new instructions; the loop around them is the same.
- **A [[metric]].** A function that looks at one reply and says right or wrong.
- **A [[dev set|dev-set]].** Labelled inputs to score on.

It is like a CI job that tries build flags and keeps the fastest binary. The comparison holds for the loop. It stops at the benchmark: a benchmark is the same tomorrow, while your 18 alerts are a small sample of the alerts that will come.

<catch-up id="eval-basics">

In this lesson: the examples are 18 alerts with the word a person chose for each, the check is the metric, and the pass rate is "right of 18".

</catch-up>

**1. The metric is the specification.** The optimiser never reads your intent. It reads one number. If the metric accepts a reply that your code cannot use, the optimiser is free to find a prompt that writes such replies.

**2. The dev set gets used up.** Pick the best of 16 scores and you have picked partly for skill and partly for luck on those 18 alerts. That is [[overfitting]]: fitting the examples at hand instead of the task. The fix is a [[held-out set|held-out-set]]: alerts the search never touches, scored once, for the winner only.

<figure class="hand-note">
<svg viewBox="0 0 460 120" role="img" aria-label="A common mistake, crossed out: the winner's score on the dev set is how good the prompt is. The right version: its score on the held-out set, measured once.">
  <text x="12" y="34" font-size="20">how good is it? its best dev score</text>
  <path class="ink no" d="M8 30 L360 22"/>
  <text x="372" y="34" font-size="16" class="soft">no</text>
  <text x="12" y="84" font-size="20">its held-out score, measured once</text>
  <path class="ink hl" d="M72 94 Q130 100 186 93"/>
  <text x="12" y="112" font-size="15" class="soft">the dev score chose it, so the dev score cannot judge it</text>
</svg>
</figure>

**3. Eighteen alerts can only show large differences.** Compare two prompts alert by alert, and count only the alerts where they disagree: `w` that the first gets right alone, `l` that the second gets right alone. If the prompts were equally good, each disagreement would be a coin toss. The [[sign test|sign-test]] asks how often a fair coin gives a split at least this uneven.

| w to l | A fair coin does this or worse | Verdict at 5% |
|---|---|---|
| 3 to 0 | 25% of the time | within noise |
| 5 to 0 | 6.25% | within noise |
| 6 to 0 | 3.1% | real |
| 7 to 1 | 7.0% | within noise |
| 8 to 1 | 3.9% | real |

So one prompt must beat another on at least 6 alerts and lose none, or 8 and lose one. Anything smaller you cannot tell from luck.

Choose the opponent, too. Beating a base prompt that answers in sentences is easy. The harder opponent costs nothing: a fixed answer, which scores 6 of 18 here.

<predict-q id="i-noise" kind="choice">

A new prompt gets 4 alerts right that the old one got wrong, and breaks 1 that worked. Total: +3 of 18, about 17 points. Is that a real gain by this test?

- Yes: 17 points is large
- <span data-correct>No: 4 to 1 is well within what a coin does</span>
- It depends on the model

<div slot="reveal">

**No.** A fair coin gives 4 to 1 or worse in 37.5% of tries. "Up 17 points" and "cannot tell from luck" are the same result, on 18 inputs.

</div>
</predict-q>

**4. A search is paid for in calls.** Calls = prompts scored × alerts in the dev set, plus the calls that write the proposals. A hand edit is one prompt, and an engineer's half hour.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 170" role="img" aria-label="Calls equal prompts scored times dev alerts. Sixteen prompts times eighteen alerts is 288 calls. One hand edit is 18 calls.">
  <text x="10" y="30" font-size="19">calls = prompts × alerts</text>
  <path class="ink hl" d="M8 38 Q110 44 232 37"/>
  <text x="10" y="78" font-size="18">16 × 18 = 288</text>
  <text x="170" y="78" font-size="15" class="soft">the search</text>
  <text x="10" y="110" font-size="18">1 × 18 = 18</text>
  <text x="170" y="110" font-size="15" class="soft">one hand edit</text>
  <text x="10" y="150" font-size="15" class="soft">a bigger dev set: less noise, more calls</text>
</svg>
</figure>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `DEV` and `HELD`, 18 alerts each, as dictionaries with `id`, `text` and `label`. `reply(mask, alert_id)` returns the recorded reply; in a real optimiser that line is a model call. A prompt is named by a number called its mask: add 1 for the `role` edit, 2 for `policy`, 4 for `format`, 8 for `examples`. So 0 is the base prompt and 6 is `policy+format`. `name(mask)` prints it and `prompt(mask, text)` builds the exact messages.

<catch-up id="system-prompt">

In this lesson: the `role` edit adds a system prompt, "You are the on-call triage assistant for the operations team of a web shop." The other three edits change the user message.

</catch-up>

### Step 1: write the specification as a function

The code after the model does `ACTIONS[word]`, a lookup in a table with three keys. So a reply is right only when the whole of it, trimmed and in lower case, is the right word. One final full stop is forgiven.

<py-cell id="s1-metric" title="Step 1 · the metric" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
def exact(reply_text, label):
    word = reply_text.____().____()           # trim spaces and line breaks, then lower-case
    if word.endswith("."):
        word = word[:-1]
    return ____                               # True only when the whole reply is the right word

for alert in DEV[:2] + DEV[6:8] + DEV[12:14]:
    said = reply(0, alert["id"])              # the base prompt's recorded reply
    print(f"{alert['label']:7} {exact(said, alert['label'])!s:6} {said!r}")
</script>
<script type="text/x-python" data-part="solution">
def exact(reply_text, label):
    word = reply_text.strip().lower()         # trim spaces and line breaks, then lower-case
    if word.endswith("."):
        word = word[:-1]
    return word == label                      # True only when the whole reply is the right word

for alert in DEV[:2] + DEV[6:8] + DEV[12:14]:
    said = reply(0, alert["id"])              # the base prompt's recorded reply
    print(f"{alert['label']:7} {exact(said, alert['label'])!s:6} {said!r}")
</script>
<script type="text/x-python" data-part="check">
assert exact("page", "page") is True, "exact('page', 'page') should be True. Compare the cleaned word with the label: word == label."
assert exact(" Ticket.\n", "ticket"), "' Ticket.\\n' is the word ticket with a space, a capital, a full stop and a line break. Trim first with .strip(), then .lower(); the full stop is removed by the two lines already there."
assert not exact("page the on-call engineer", "page"), "'page the on-call engineer' was accepted. The code after the model looks the WHOLE reply up in a table, and this reply is not a key in it. Use ==, not startswith."
assert not exact("This is not a page, it is a ticket.", "page"), "'This is not a page, it is a ticket.' was accepted as page. `label in word` is true whenever the word appears anywhere, even in a reply that says the opposite. Use word == label."
assert not exact("ticket", "page"), "exact('ticket', 'page') should be False."
assert exact("IGNORE", "ignore"), "'IGNORE' should count: lower-case the reply before comparing."
</script>
<div data-hint>The two string methods are <code>strip</code> and <code>lower</code>, in that order.</div>
<div data-hint>The last gap compares two strings for equality: <code>word == label</code>.</div>
</py-cell>

Six lines of `False`. Each reply is the start of a sentence, cut at the recording's limit of 12 tokens. One begins "I would suggest ignoring this alert", which is the right idea for that alert. The code after the model cannot use any of them, so the specification scores them 0.

### Step 2: score a prompt, and count the calls

<py-cell id="s2-score" title="Step 2 · score" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
def score(mask, alerts, metric=exact):
    right = 0
    for alert in alerts:
        said = reply(mask, alert["id"])       # a real optimiser calls the model here
        right += ____                         # 1 when the metric accepts this reply, else 0
    return right

for mask in (0, 1, 2, 4, 8):                  # the base prompt, then each edit alone
    print(f"{name(mask):9} {score(mask, DEV):2} of {len(DEV)}   said: {said(mask, DEV)}")

calls = ____                                  # how many model calls do those five lines stand for?
print(calls, "calls")
</script>
<script type="text/x-python" data-part="solution">
def score(mask, alerts, metric=exact):
    right = 0
    for alert in alerts:
        said = reply(mask, alert["id"])       # a real optimiser calls the model here
        right += metric(said, alert["label"])  # 1 when the metric accepts this reply, else 0
    return right

for mask in (0, 1, 2, 4, 8):                  # the base prompt, then each edit alone
    print(f"{name(mask):9} {score(mask, DEV):2} of {len(DEV)}   said: {said(mask, DEV)}")

calls = 5 * len(DEV)                          # how many model calls do those five lines stand for?
print(calls, "calls")
</script>
<script type="text/x-python" data-part="check">
assert score(3, DEV[:4], lambda said, label: True) == 4, "score must use the `metric` it was given. With a metric that accepts everything, 4 alerts should score 4. Call metric(said, alert['label']), not exact(...)."
assert score(3, DEV[:4], lambda said, label: False) == 0, "With a metric that accepts nothing the score should be 0. Add metric(said, alert['label']) and nothing else."
for _m in (0, 6, 12, 15):
    assert score(_m, DEV) == _score(_m, DEV), f"For {name(_m)} on DEV the score should be {_score(_m, DEV)} and yours is {score(_m, DEV)}. Pass the reply and the alert's label to the metric: metric(said, alert['label'])."
assert calls == 90, f"Five prompts, each run on all {len(DEV)} dev alerts, is 5 × 18 = 90 calls. You wrote {calls}."
</script>
<div data-hint><code>metric(said, alert["label"])</code> returns True or False, and Python adds True as 1.</div>
<div data-hint>One call per prompt per alert: <code>5 * len(DEV)</code>.</div>
</py-cell>

`said` is supplied: it counts which word each reply was, with `other` for a reply that is not one of the three.

Two edits moved the score: `format` to 5 and `examples` to 6. Now read what was said. With `format` the model answered `ignore` 17 times. With `examples` it answered `ticket` 15 times. Each edit got one-word answers, and nearly always the same word. A fixed word scores 6.

### Step 3: the search

The optimiser starts from the base prompt. Each round it proposes every prompt that adds one edit, scores them, and keeps the best one, but only if it beats what it already has. This is [[hill climbing|hill-climbing]].

<py-cell id="s3-climb" title="Step 3 · hill climb" uses="optimiser_runs" needs="s2-score">
<script type="text/x-python" data-part="starter">
def hill_climb(alerts, metric=exact):
    current = 0                                               # the base prompt
    best = score(current, alerts, metric)
    path, tried = [(current, best)], [current]
    while True:
        proposals = [current | bit for bit in (1, 2, 4, 8) if not current & bit]     # add one edit
        if not proposals:
            break
        scored = [(score(mask, alerts, metric), mask) for mask in proposals]
        tried += proposals
        top_score, top = max(scored, key=lambda pair: (pair[0], -pair[1]))           # a tie goes to the lower mask
        if ____:                                              # no proposal beats what we have: stop
            break
        current, best = ____                                  # keep the best proposal
        path.append((current, best))
    return {"winner": current, "score": best, "path": path, "tried": tried, "calls": ____}

found = hill_climb(DEV)
for mask, right in found["path"]:
    print(f"{right:2} of {len(DEV)}  {name(mask)}")
print("prompts scored:", len(found["tried"]), " calls:", found["calls"])

everything = search_all(DEV)                                  # supplied: scores all 16 and takes the best
print(f"all 16: {everything['score']} of {len(DEV)}  {name(everything['winner'])}  calls: {everything['calls']}")
</script>
<script type="text/x-python" data-part="solution">
def hill_climb(alerts, metric=exact):
    current = 0                                               # the base prompt
    best = score(current, alerts, metric)
    path, tried = [(current, best)], [current]
    while True:
        proposals = [current | bit for bit in (1, 2, 4, 8) if not current & bit]     # add one edit
        if not proposals:
            break
        scored = [(score(mask, alerts, metric), mask) for mask in proposals]
        tried += proposals
        top_score, top = max(scored, key=lambda pair: (pair[0], -pair[1]))           # a tie goes to the lower mask
        if top_score <= best:                                 # no proposal beats what we have: stop
            break
        current, best = top, top_score                        # keep the best proposal
        path.append((current, best))
    return {"winner": current, "score": best, "path": path, "tried": tried, "calls": len(tried) * len(alerts)}

found = hill_climb(DEV)
for mask, right in found["path"]:
    print(f"{right:2} of {len(DEV)}  {name(mask)}")
print("prompts scored:", len(found["tried"]), " calls:", found["calls"])

everything = search_all(DEV)                                  # supplied: scores all 16 and takes the best
print(f"all 16: {everything['score']} of {len(DEV)}  {name(everything['winner'])}  calls: {everything['calls']}")
</script>
<script type="text/x-python" data-part="check">
_same = hill_climb(DEV[:5], lambda said, label: True)
assert _same["winner"] == 0 and len(_same["tried"]) == 5, f"When every prompt scores the same, no edit earns its place, and the search should stop at the base prompt after scoring 5 prompts. Yours ended on {name(_same['winner'])} after {len(_same['tried'])}. Stop when the best proposal is not strictly better: top_score <= best."
assert _same["calls"] == 25, f"5 prompts scored on 5 alerts is 25 calls. Yours says {_same['calls']}. Calls are prompts scored times alerts: len(tried) * len(alerts)."
for _alerts in (DEV, HELD, DEV[::2]):
    _mine, _ref = hill_climb(_alerts), _hill_climb(_alerts)
    assert _mine["path"] == _ref["path"], f"On {len(_alerts)} alerts the search should go {[name(m) for m, s in _ref['path']]} and yours went {[name(m) for m, s in _mine['path']]}. After the stop test, keep the best proposal and its score: current, best = top, top_score."
    assert _mine["calls"] == _ref["calls"], f"Calls should be {_ref['calls']} on {len(_alerts)} alerts and yours is {_mine['calls']}: len(tried) * len(alerts)."
assert found["winner"] == _hill_climb(DEV)["winner"]
</script>
<div data-hint>Stop when <code>top_score &lt;= best</code>. With <code>&lt;</code>, an edit that only ties the score is kept, so the prompt grows by edits that have not earned their place.</div>
<div data-hint>Keep both the prompt and its score: <code>current, best = top, top_score</code>. Calls: <code>len(tried) * len(alerts)</code>.</div>
</py-cell>

The climb took one step, to `examples`, and stopped at 6 of 18 after 8 prompts and 144 calls. None of the three prompts that add a second edit scored above 6.

Scoring all 16 costs twice as much and finds `policy+format+examples` with 8. The climb could not reach it: that prompt is two edits away from `examples`, and the step in between does not look like progress. That is the trade: fewer calls, and a chance of missing the best prompt in the space.

Do not make too much of 8 against 6. The two prompts disagree on two alerts.

### Step 4: open the held-out set, once

Now the 18 alerts the search never saw. You write `flips`, which counts the disagreements between two prompts. Supplied: `sign_p(w, l)`, the coin calculation behind the table in The idea, and `flips_fixed(mask, "ticket", alerts)`, the same count against a program that prints `ticket` every time.

<py-cell id="s4-held" title="Step 4 · held-out" uses="optimiser_runs" needs="s3-climb">
<script type="text/x-python" data-part="starter">
def flips(a, b, alerts, metric=exact):
    w = l = 0
    for alert in alerts:
        a_right = metric(reply(a, alert["id"]), alert["label"])
        b_right = metric(reply(b, alert["id"]), alert["label"])
        if a_right and not b_right:
            w += 1                            # only a gets it right
        if ____:
            l += 1                            # only b gets it right
    return w, l

def verdict(w, l):
    p = sign_p(w, l)
    return f"{w} to {l}, p = {p:.3f}, {'real' if p < 0.05 else 'within noise'}"

for who, mask in (("the climb's winner", hill_climb(DEV)["winner"]), ("the best of all 16", search_all(DEV)["winner"])):
    print(f"{who}: {name(mask)}")
    for label, alerts in (("dev ", DEV), ("held", ____)):
        print(f"  {label} {score(mask, alerts):2} of {len(alerts)}"
              f" | against the base prompt: {verdict(*flips(mask, 0, alerts))}"
              f" | against a fixed 'ticket': {verdict(*flips_fixed(mask, 'ticket', alerts))}")
</script>
<script type="text/x-python" data-part="solution">
def flips(a, b, alerts, metric=exact):
    w = l = 0
    for alert in alerts:
        a_right = metric(reply(a, alert["id"]), alert["label"])
        b_right = metric(reply(b, alert["id"]), alert["label"])
        if a_right and not b_right:
            w += 1                            # only a gets it right
        if b_right and not a_right:
            l += 1                            # only b gets it right
    return w, l

def verdict(w, l):
    p = sign_p(w, l)
    return f"{w} to {l}, p = {p:.3f}, {'real' if p < 0.05 else 'within noise'}"

for who, mask in (("the climb's winner", hill_climb(DEV)["winner"]), ("the best of all 16", search_all(DEV)["winner"])):
    print(f"{who}: {name(mask)}")
    for label, alerts in (("dev ", DEV), ("held", HELD)):
        print(f"  {label} {score(mask, alerts):2} of {len(alerts)}"
              f" | against the base prompt: {verdict(*flips(mask, 0, alerts))}"
              f" | against a fixed 'ticket': {verdict(*flips_fixed(mask, 'ticket', alerts))}")
</script>
<script type="text/x-python" data-part="check">
for _a, _b in ((14, 0), (6, 10), (15, 2), (3, 12)):
    _mine, _ref = flips(_a, _b, HELD), _flips(_a, _b, HELD)
    assert _mine[0] == _ref[0], "The first number changed, and that line was given. Press Reset and fill only the gaps."
    assert _mine == _ref, f"For {name(_a)} against {name(_b)} on HELD the count should be {_ref} and yours is {_mine}. The second number counts alerts that ONLY b gets right: b_right and not a_right. With `b_right` alone you also count the alerts both get right."
    assert flips(_b, _a, HELD) == _mine[::-1], "flips(b, a) should be flips(a, b) reversed."
assert label == "held" and alerts is HELD, "The second line of the table must be scored on HELD, the alerts the search never used. Put HELD in the gap of the for loop."
</script>
<div data-hint>The mirror image of the line above it: <code>b_right and not a_right</code>.</div>
<div data-hint>The second set is <code>HELD</code>.</div>
</py-cell>

Read each line twice, once for each opponent.

**Against the base prompt**, which scores 0 of 18 there too, both winners pass the test on alerts the search never saw: 6 to 0 and 7 to 0. That gain is real. It is the gain of answering in one word instead of a sentence.

**Against a fixed `ticket`**, neither shows anything: 0 to 0 and 1 to 0. Twice the calls bought one held-out alert, which is noise.

So two reports are possible from the same run. "The search took the prompt from 0 to 7 of 18 on held-out data, p = 0.016" is true. "The search fixed the format, and there is no evidence that the chosen prompt can triage" is also true, and it is the one your team needs. This is one small model on 36 alerts; the way of reading the result is what carries over.

## Break it

<break-it id="b1">

**Experiment 1: a looser metric.** A teammate finds `exact` too strict and scores with `contains`: a reply is right when the right word appears anywhere in it. The cell runs the same search under each metric. Then it scores each winner the way production will: with `exact`, on the held-out alerts.

<predict-q id="b1-p" kind="choice">

Under `contains` the search picks the `policy` edit alone, with 8 of 18 on dev by its own count. That is more than the 6 your search reached under `exact`. What does the `contains` winner score on held-out when it is marked with `exact`?

- About 8 of 18: the metric is looser, the prompt is the same quality
- About 5 of 18: a little lower
- <span data-correct>0 of 18</span>

</predict-q>

<py-cell id="b1-cell" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
for metric in (exact, contains):
    found = hill_climb(DEV, metric)
    winner = found["winner"]
    print(f"searched with {metric.__name__:8} -> {name(winner):28}"
          f" dev {found['score']:2} by its own metric | held-out, exact: {score(winner, HELD, exact):2} of {len(HELD)}")
    for alert in HELD[:3]:
        print("     ", repr(reply(winner, alert["id"])))
</script>
</py-cell>

<div slot="why">

**0 of 18.** Read the replies under it. One is an apology. Two are "I would say: Ticket: Something is broken": the model is quoting the policy line back. When the alert happens to be a ticket, `contains` finds the word in such a sentence and counts a hit. `ACTIONS[reply]` would raise a `KeyError` on all 18. The winner of the `exact` search, `examples`, scores 6 of 18 there.

The loose metric ranked this prompt above `examples`, whose replies the code can mostly use: 8 against 7 on dev, by `contains`. An optimiser follows the ranking.

One limit: these replies were cut at 12 tokens, so `contains` saw only the start of each.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a dev set of six.** Labelling is slow, so a team starts with six alerts. The cell draws 200 different sixes from the dev set. For each it scores all 16 prompts, takes the winner, and then scores that winner on the 18 held-out alerts.

<predict-q id="b2-p" kind="choice">

On their own six alerts, the 200 winners are right 54% of the time on average. What do the same prompts average on the held-out alerts?

- About 54%: a good prompt is a good prompt
- <span data-correct>About 40%</span>
- About 65%: 18 alerts give a steadier, higher score

</predict-q>

<py-cell id="b2-cell" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
import random
from collections import Counter

N = 6                                         # after the first run, try 12
rng = random.Random(7)
dev_share, held_share, winners = [], [], Counter()
for _ in range(200):
    some = rng.sample(DEV, N)
    found = search_all(some)                  # all 16 prompts scored on these N alerts
    winners[name(found["winner"])] += 1
    dev_share.append(found["score"] / N)
    held_share.append(score(found["winner"], HELD) / len(HELD))

print(f"winner on its own {N} dev alerts: {100 * sum(dev_share) / 200:.0f}% right, on average")
print(f"the same prompts on held-out   : {100 * sum(held_share) / 200:.0f}% right, on average")
print("how often each prompt won:")
for who, times in winners.most_common():
    print(f"  {times:3}  {who}")
</script>
</py-cell>

<div slot="why">

**54% on their own six, 40% on held-out.** Is held-out simply harder? No: over all 16 prompts, with no choosing, the dev share is on average 1 point lower than the held-out share. So the 14 points come from choosing: the search fitted six alerts.

Seven different prompts won, depending on which six alerts were drawn.

Change `N` to 12: 48% against 45%. With all 18 there is one draw: 8 of 18 on dev and 7 of 18 on held-out, a gap of one alert. More inputs shrank the gap. They did not make the winner good.

</div>
</break-it>

## In real models

The recording is one small model on 36 alerts. What we expect to carry over to any model and any optimiser, because it is arithmetic and not a property of the model:

- **A search cannot add what the model lacks.** It picks among prompts. If none of them makes the model do the job, the winner is the prompt that scores best without doing it.
- **Compare with a fixed answer before you compare with anything else.** It costs no calls and it is often the hardest opponent on a small set.
- **The optimiser optimises the metric, not your intent.** Write the metric as the code that consumes the reply would judge it.
- **The best of many scores is too high.** The more prompts a search scores on a set, the less that set can tell you about the winner. Hold a set back and open it once.
- **Small sets cannot rank close prompts.** Count the disagreements before you believe a gain.
- **A search costs prompts × inputs, plus the calls that write proposals.** It is paid again when the model changes, because the winning prompt belongs to one model.

### What DSPy adds

[[DSPy|dspy]] is an open-source Python library from Stanford. Its 2023 paper describes the problem it attacks as hard-coded prompt templates, "i.e. lengthy strings discovered via trial and error", and its answer as "a compiler that will optimize any DSPy pipeline to maximize a given metric." Your loop has the same three inputs as its optimisers. Its home page says: "Give DSPy examples and a scoring function."

What it adds to the loop you wrote:

| Your optimiser | DSPy |
|---|---|
| Four edits written by a person | A model writes the proposals: new instructions, or examples made by running the program and keeping the replies that pass the metric |
| One prompt | A program of several model calls, each with its own prompt, optimised together |
| A metric that returns right or wrong | The same; [[GEPA|gepa]] also takes a sentence of feedback per reply and gives it to the model that writes the next instruction |
| Every proposal scored on the whole dev set | Small batches first, the full set only for promising ones |
| Stop when no edit helps | A budget you set |
| You held a set back | You must still hold a set back |

This is the shape of the call, from the DSPy documentation. The comments are ours. It is not run on this page.

```python
optimizer = dspy.GEPA(
    metric=haiku_metric,          # returns a score and, for GEPA, a sentence of feedback
    reflection_lm=reflection_lm,  # the model that reads failures and writes new instructions
    auto="light",                 # the budget
    num_threads=2,
)
optimized_haiku_bot = optimizer.compile(haiku_bot, trainset=train, valset=val)
```

The documentation is plain about the last row of the table. Of `trainset` and `valset` it says: "Keep a final test set separate so you can evaluate the optimized program on examples that influenced neither step." And the source code warns that with no `valset`, "GEPA will use the trainset for both."

<right-now checked="2026-12-25">

**DSPy's optimisers and what each needs**, from the documentation of DSPy 3.5.1, read on 25 December 2026. The descriptions in quotation marks are the documentation's. <claim-tag kind="documented"></claim-tag>

| Optimiser | What it changes | What it needs beyond examples and a metric |
|---|---|---|
| `LabeledFewShot` | Examples in the prompt: "Samples up to `k` examples from the trainset" | Nothing. The docs call it "the honest baseline" |
| `BootstrapFewShot` | Examples: "The teacher runs each training example; the metric judges each completion; passing traces become demos." | Nothing. The docs call it "the safe first try" |
| `BootstrapFewShotWithRandomSearch` | The same, repeated with other random seeds; the best set wins on a validation set | More calls |
| `MIPROv2` | Instructions and examples together: "Bayesian-optimization search over the joint instruction + demo space." | A model to write instructions, "often a stronger LM" |
| `GEPA` | Instructions: "Evolutionary instruction search guided by reflection." | A metric that also returns feedback in words, and a reflection model. The code lives in a package of its own, `gepa`, which DSPy's API page says "is not installed by default on Python 3.15 and later" |
| `BootstrapFinetune` | The model's weights, not the prompt | "Requires an LM with a `.finetune()` method" |

The same page also lists `KNNFewShot`, `COPRO`, `SIMBA`, `InferRules`, `BetterTogether` and `Ensemble`.

**On cost**, the same page: "`.compile()` is expensive — GEPA and MIPROv2 can spend hundreds of dollars in LM calls on a single run." And: "The economics work only when you compile once per program version and serve the saved artifact many times."

**On overfitting**, the same page: "Demo-tuning tends to overfit; instruction-tuning tends to generalize".

**The GEPA paper** (Agrawal and 16 co-authors, first version July 2025, accepted to ICLR 2026) reports that "GEPA also outperforms the leading prompt optimizer, MIPROv2, by over 10%" on its benchmarks, with two models, Qwen3 8B and GPT-4.1 Mini. Those are the authors' results on their tasks. <claim-tag kind="documented"></claim-tag>

**A vendor tool that is gone.** OpenAI's page for its dashboard prompt optimiser now reads: "The dashboard prompt optimizer shut down on November 30, 2026." Its advice now starts with the words "Keep your prompts in code". <claim-tag kind="documented"></claim-tag>

Sources: [DSPy: choosing an optimizer](https://dspy.ai/current/diving-deeper/choosing-an-optimizer/) · [DSPy: BootstrapFewShot family](https://dspy.ai/current/diving-deeper/bootstrap-fewshot-family/) · [DSPy: GEPA optimization](https://dspy.ai/current/getting-started/gepa-optimization/) · [GEPA paper](https://arxiv.org/abs/2507.19457) · [OpenAI: prompt optimizer](https://developers.openai.com/api/docs/guides/prompt-optimizer)

</right-now>

### Where optimisers have been shown to help

Our search found a way to say one word, not a way to triage alerts. Do not read that as "optimisers do not work". Read the conditions. Ours had a small model that we could not show doing the task under the prompts the search chose, four edits fixed in advance, and 18 alerts to score on. A search can only choose among the prompts it is given and the behaviour the model has.

The published gains come from other conditions, and each source says what they were:

| Who reports it | The gain, in their words | The conditions they state |
|---|---|---|
| DSPy documentation, GEPA walkthrough | "we saw our score climb from 78.1% to 90.1% against our full haiku metric" | A hosted model (`gpt-5.4-nano`) as the one being tuned, a larger one (`gpt-5.4`) writing the instructions, a metric that explains each failure in words. The page does not say which inputs the two scores were measured on |
| GEPA paper | "GEPA also outperforms the leading prompt optimizer, MIPROv2, by over 10%" | Six benchmarks, two models, and a separate test set for each benchmark. For one of them: "We use 150 examples for training, 300 for validation, and 300 for testing." |
| Nubank (second card below) | "raising accuracy from a manual baseline of 58.07 to 73.01" | The instructions of a judge model, for one of their evals; data split 40/30/30 into training, validation and test; "measured on the held-out test set" |
| Decagon (first card below) | "+5–6% improvement" | Only with a strong model writing the proposals; a weaker one gave "No change". Scored on "a fixed holdout set" |

All four are the authors' own numbers on their own tasks. <claim-tag kind="documented"></claim-tag> In all four, a model read the failures and wrote new instructions, where our search had four fixed edits. The last three report scores on inputs held back from the search. The loop is the one you built. What feeds it is different.

### Two teams and one optimiser

Read the question on the second card before you open it.

<wild-card id="decagon-gepa-less-data"></wild-card>

<wild-card id="nubank-gepa-for-the-judge" ask></wild-card>

### When editing by hand is the better choice

- **You have fewer than a few dozen labelled inputs.** A search will fit them. Read the failures and fix the cause you can name.
- **The failures share one cause.** One line fixes it, for one prompt's worth of calls.
- **You cannot yet write the metric.** If you cannot say in code what a right reply is, an optimiser has nothing to climb. Writing the metric is the work.
- **The prompt must be explained to someone.** A person can defend a line they wrote. An optimised prompt can carry rules nobody chose.

None of this makes a hand edit safe. Ours, in Go deeper, changed nothing: the model answered `Ticket` to every alert. A hand edit gets the same held-out test as a search's winner.

Reach for an optimiser when the metric is trusted, the labelled set is large enough to split three ways, the program has several prompts that interact, or the model changes often and the prompts must be re-fitted each time.

## Go deeper

### All 16 prompts, three metrics

The search in step 3 scored some of the 16 prompts. Here is every one, on DEV, under the three metrics in the library: `exact`, `first_word` (the first run of letters is the right word) and `contains`. The last column is `exact` on HELD.

<py-cell id="g-table" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
print(f"{'':30}   DEV, right of 18                     HELD")
print(f"{'prompt':30} exact  first  contains   tokens in  exact")
for mask in range(16):
    tokens = sum(RUNS[mask][a["id"]]["input"] for a in DEV) / len(DEV)
    print(f"{name(mask):30} {score(mask, DEV, exact):5} {score(mask, DEV, first_word):6} {score(mask, DEV, contains):9}   {tokens:9.0f}  {score(mask, HELD, exact):5}")
</script>
</py-cell>

Read the table in three bands.

- **The four prompts with neither `format` nor `examples`** score 0 by `exact`. All but five of their 72 replies were cut at 12 tokens, so `contains` judged only the start of each. Even so it gives `policy` 8: the model writes "Ticket: Something is broken" and `contains` finds a word.
- **The other twelve** answer in one word, and score between 5 and 8. By the sign test on DEV, none of the other eleven can be told from the winner. The search ranked them anyway.
- **One row is different in kind.** `role+policy+format` scores 7, one below the winner, and it is the only prompt that ever got a page right: 4 of the 6. The total hides that. The cost exercise below finds it.

The tokens column is what the longer prompts cost: the winner reads about 200 tokens per alert, the base prompt 70.

**Do not choose from the HELD column.** The two highest numbers in it are `role+policy+format` with 10 and `format+examples` with 9, and neither search picked them. We noticed that only after the held-out scores were open, so it is a lead and not a finding. Ship the 10 because of this column and the held-out set has become a dev set: you would need fresh alerts to judge it.

### Why the best of many is too high

Take the model out of it. Suppose 16 prompts are equally good: each gets any alert right with probability 0.6. Score each on 18 alerts and take the best. Every prompt's true rate is 60%, so anything above that in the winner's score is selection alone. This is [[selection bias|selection-bias]], also called the winner's curse.

<py-cell id="g-curse" title="Exercise · the best of k equal prompts" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
import random

def best_of(k, n, p, rng):
    """k equally good prompts, each scored on n inputs. Return the best score as a share of n."""
    scores = []
    for _ in range(k):
        right = sum(rng.random() < p for _ in range(n))       # one prompt's score on n inputs
        scores.append(right)
    return ____

rng = random.Random(3)
for k in (1, 4, 16, 64):
    mean = sum(best_of(k, 18, 0.6, rng) for _ in range(2000)) / 2000
    print(f"best of {k:2} prompts on 18 inputs: {100 * mean:.0f}%   (every prompt is truly 60%)")
</script>
<script type="text/x-python" data-part="solution">
import random

def best_of(k, n, p, rng):
    """k equally good prompts, each scored on n inputs. Return the best score as a share of n."""
    scores = []
    for _ in range(k):
        right = sum(rng.random() < p for _ in range(n))       # one prompt's score on n inputs
        scores.append(right)
    return max(scores) / n

rng = random.Random(3)
for k in (1, 4, 16, 64):
    mean = sum(best_of(k, 18, 0.6, rng) for _ in range(2000)) / 2000
    print(f"best of {k:2} prompts on 18 inputs: {100 * mean:.0f}%   (every prompt is truly 60%)")
</script>
<script type="text/x-python" data-part="check">
import random as _random
_r = _random.Random(11)
_one = [best_of(1, 18, 0.6, _r) for _ in range(3000)]
assert all(0 <= v <= 1 for v in _one), f"best_of should return a share between 0 and 1. You returned values such as {max(_one)}. Divide the best score by n."
assert abs(sum(_one) / 3000 - 0.6) < 0.02, f"With k = 1 there is nothing to choose from, so the average should be close to 0.60. Yours is {sum(_one) / 3000:.2f}."
_many = sum(best_of(16, 18, 0.6, _r) for _ in range(3000)) / 3000
assert _many > 0.74, f"The best of 16 should average well above 0.60 (about 0.80). Yours is {_many:.2f}. Return the largest score, max(scores), divided by n; the mean of the scores stays at 0.60 whatever k is."
</script>
<div data-hint>The best score is <code>max(scores)</code>. As a share of the inputs: <code>max(scores) / n</code>.</div>
</py-cell>

This simulation uses made-up prompts with independent luck. Real prompts share most of their text, so their scores move together and the effect is smaller. Experiment 2 measured it on the recording.

The cure is not a cleverer search. It is more inputs, fewer proposals, or both, and a set that the search never sees.

### The sign test, step by step

Two prompts, the same alerts. For each alert there are four cases: both right, both wrong, only the first right, only the second right. The first two say nothing about which prompt is better. Throw them away. You are left with `w + l` disagreements.

If the prompts were equally good, a disagreement would favour either with probability one half. So `w` would behave like the number of heads in `w + l` tosses. The number of ways to get exactly `k` heads in `n` tosses is `comb(n, k)`, out of `2 ** n` equally likely sequences.

The test adds up the chance of every split at least as uneven as the one you saw, in either direction, which doubles it:

$$p = \min\left(1,\ 2 \cdot \frac{\sum_{k=\max(w,l)}^{n} \binom{n}{k}}{2^{n}}\right), \qquad n = w + l$$

For 6 to 0: one sequence of six heads, out of 64. Doubled: 2/64 = 0.031.

<py-cell id="g-sign" title="Exercise · write the sign test" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
from math import comb

def sign_p(w, l):
    n = w + l
    if n == 0:
        return 1.0                            # the prompts never disagreed: no evidence either way
    tail = sum(comb(n, k) for k in range(____, n + 1))        # splits at least this uneven, one direction
    return min(1.0, ____)

for w, l in ((3, 0), (5, 0), (6, 0), (7, 1), (8, 1), (4, 1), (9, 9)):
    print(f"{w} to {l}: p = {sign_p(w, l):.4f}")
</script>
<script type="text/x-python" data-part="solution">
from math import comb

def sign_p(w, l):
    n = w + l
    if n == 0:
        return 1.0                            # the prompts never disagreed: no evidence either way
    tail = sum(comb(n, k) for k in range(max(w, l), n + 1))   # splits at least this uneven, one direction
    return min(1.0, 2 * tail / 2 ** n)

for w, l in ((3, 0), (5, 0), (6, 0), (7, 1), (8, 1), (4, 1), (9, 9)):
    print(f"{w} to {l}: p = {sign_p(w, l):.4f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(sign_p(6, 0) - 0.03125) < 1e-9, f"6 to 0 should give 2/64 = 0.03125. Yours gives {sign_p(6, 0)}. The tail is one sequence of 64; double it for the two directions: 2 * tail / 2 ** n."
assert abs(sign_p(0, 6) - 0.03125) < 1e-9, f"0 to 6 is as uneven as 6 to 0 and should give the same 0.03125. Yours gives {sign_p(0, 6)}. Start the sum at max(w, l), not at w."
assert abs(sign_p(7, 1) - 18 / 256) < 1e-9, f"7 to 1 should give 2 × (8 + 1) / 256 = 0.0703. Yours gives {sign_p(7, 1):.4f}."
assert sign_p(9, 9) == 1.0, f"9 to 9 is as even as it gets, so p is 1. Yours gives {sign_p(9, 9)}. Cap the result with min(1.0, ...)."
assert abs(sign_p(4, 1) - 0.375) < 1e-9, f"4 to 1 should give 0.375. Yours gives {sign_p(4, 1)}."
</script>
<div data-hint>The sum starts at the larger of the two counts: <code>max(w, l)</code>.</div>
<div data-hint>Two directions, and <code>2 ** n</code> sequences in all: <code>2 * tail / 2 ** n</code>.</div>
</py-cell>

Three limits. The test ignores how many alerts both prompts got right, so it says nothing about how good either is. A p of 0.04 found after trying 16 prompts is weaker than it looks, since you ran many comparisons and report one; that is one more reason the held-out set is opened once, for one comparison. And 5% is a convention, not a law.

### Exercise: a metric that knows what a mistake costs

`exact` treats every mistake alike. On call they are not alike: a missed page is an outage nobody is looking at; a false page wakes someone for nothing. Write the cost of one reply, and search for the cheapest prompt.

<py-cell id="g-cost" title="Exercise · a cost metric" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
def cost(reply_text, label):
    said = clean(reply_text)                  # trimmed, lower-case, no final full stop
    if said == label:
        return 0
    if label == "page":
        return ____                           # a missed page, whatever was said instead: 5
    if said == "page":
        return ____                           # a false page: 2
    return 1                                  # any other mistake, including a reply that is not one of the words

def total_cost(mask, alerts):
    return sum(cost(reply(mask, a["id"]), a["label"]) for a in alerts)

cheapest = min(range(16), key=lambda m: (total_cost(m, DEV), len(edits_of(m)), m))
most_right = search_all(DEV)["winner"]
for who, mask in (("cheapest  ", cheapest), ("most right", most_right)):
    print(f"{who} on dev: {name(mask):28} right {score(mask, DEV):2}  cost {total_cost(mask, DEV):2}"
          f" | held-out: right {score(mask, HELD):2}  cost {total_cost(mask, HELD):2}")
</script>
<script type="text/x-python" data-part="solution">
def cost(reply_text, label):
    said = clean(reply_text)                  # trimmed, lower-case, no final full stop
    if said == label:
        return 0
    if label == "page":
        return 5                              # a missed page, whatever was said instead: 5
    if said == "page":
        return 2                              # a false page: 2
    return 1                                  # any other mistake, including a reply that is not one of the words

def total_cost(mask, alerts):
    return sum(cost(reply(mask, a["id"]), a["label"]) for a in alerts)

cheapest = min(range(16), key=lambda m: (total_cost(m, DEV), len(edits_of(m)), m))
most_right = search_all(DEV)["winner"]
for who, mask in (("cheapest  ", cheapest), ("most right", most_right)):
    print(f"{who} on dev: {name(mask):28} right {score(mask, DEV):2}  cost {total_cost(mask, DEV):2}"
          f" | held-out: right {score(mask, HELD):2}  cost {total_cost(mask, HELD):2}")
</script>
<script type="text/x-python" data-part="check">
assert cost("page", "page") == 0 and cost("Ignore.", "ignore") == 0, "A right answer costs 0."
assert cost("ticket", "page") == 5, f"The alert was a page and the model said ticket: a missed page costs 5. Yours gives {cost('ticket', 'page')}."
assert cost("I am not sure what to do here", "page") == 5, f"A reply that is not one of the three words, on a page alert, is still a missed page: 5. Yours gives {cost('I am not sure what to do here', 'page')}."
assert cost("page", "ignore") == 2 and cost("Page.", "ticket") == 2, f"The model said page and the alert was not one: a false page costs 2. Yours gives {cost('page', 'ignore')}."
assert cost("ticket", "ignore") == 1 and cost("no idea", "ticket") == 1, "Any other mistake costs 1."
</script>
<div data-hint>The two numbers are in the comments: 5 for a missed page, 2 for a false page.</div>
</py-cell>

The two metrics choose different prompts. Counting right answers picks `policy+format+examples`: 8 right on dev, cost 34. Counting cost picks `role+policy+format`: 7 right, cost 25. It is the only one of the 16 that gets any page right.

On the held-out alerts the cost winner got 10 right at a cost of 15, against 7 right at a cost of 35. It caught 5 of the 6 pages. It never said `ignore`, so every alert that needed nothing became a page or a ticket.

Be as strict with this result as with the others. By the sign test the cost winner is not distinguishable on held-out from the most-right prompt (5 to 2) or from a fixed `ticket` (5 to 1). We looked at those two comparisons after seeing the numbers, and we fixed no test for a difference in cost before the run. What the exercise does show is that the choice of metric changed which prompt shipped, and that plain accuracy chose a prompt that never wakes anyone.

The numbers 5 and 2 are a decision about your on-call rota, not a fact. That is the point: someone has to make that decision, and the metric is where it is written down.

### What DSPy adds, part by part

**A program instead of a string.** In DSPy you declare what each model call takes and returns ("Signatures abstract the input/output behavior of a module", in the paper's words) and compose calls into a program. The optimiser then tunes every call's prompt against one metric on the program's final output. The paper notes that this needs labels "only for (at most) the program’s final output, not the intermediate steps." Your optimiser tunes one prompt. With three chained prompts, hand-editing becomes guesswork about which one caused a failure, and that is where a tool earns its cost.

**Examples made by the program.** `BootstrapFewShot` runs the program on training inputs and keeps the runs the metric accepts, as examples for the prompt. Your `examples` edit used three alerts a person wrote. The bootstrapped version needs no person, and it inherits every weakness of the metric: a wrong reply that the metric accepts becomes an example.

**Proposals written by a model.** MIPROv2 asks a model for instruction candidates, "grounded in different dynamics of the task", and then searches over combinations of instructions and examples. GEPA shows a model the failed replies with the metric's feedback and asks for a better instruction: "`reflection_lm` is called once per mutation to read low-scoring traces and emit a new instruction." So the search space is no longer 16 prompts. It is every instruction a model can write, which is why the budget, not the space, ends the search.

**Small batches.** Scoring every proposal on the whole set is the expensive part. MIPROv2's `compile` has `minibatch_size: int = 35` by default: a proposal is "only evaluated on a minibatch" and the best are then run on the full validation set. The GEPA paper describes "first evaluating them on a minibatch, and if improved, evaluating on a larger dataset." A small batch is a noisier score, so this trades calls for the noise you measured in Experiment 2.

**Keeping more than one winner.** Your hill climb keeps one prompt. GEPA keeps every prompt that is the best on at least one validation input, and picks the next one to improve from that set: "For each training instance, GEPA records the highest score across all candidates, forming a Pareto frontier." A prompt that is the only one to solve a hard input survives, even if its total is lower.

**A budget you can compute.** GEPA's `auto` preset sets the number of scored replies it may spend. The formula is in the source. The cell evaluates it; nothing here runs DSPy.

<py-cell id="g-budget" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
from math import log2

def auto_budget(num_preds, num_candidates, valset_size, minibatch_size=35, full_eval_steps=5):
    """The arithmetic of GEPA.auto_budget in dspy/teleprompt/gepa/gepa.py, read on 25 December 2026. Names shortened."""
    N = int(max(2 * (num_preds * 2) * log2(num_candidates), 1.5 * num_candidates))
    total = valset_size + num_candidates * 5 + N * minibatch_size
    if N == 0:
        return total
    periodic_fulls = (N + 1) // full_eval_steps + 1
    extra_final = 1 if N < full_eval_steps else 0
    return total + (periodic_fulls + extra_final) * valset_size

PRESETS = {"light": 6, "medium": 12, "heavy": 18}
print("the documentation's example, 2 prompts and 100 validation inputs:",
      {k: auto_budget(2, n, 100) for k, n in PRESETS.items()})
print("this lesson, 1 prompt and 18 validation alerts:              ",
      {k: auto_budget(1, n, len(DEV)) for k, n in PRESETS.items()})
print("our search of all 16 prompts:", 16 * len(DEV))
</script>
</py-cell>

The first line reproduces the three numbers in the documentation: "light ≈ 1330 calls, medium ≈ 1740, heavy ≈ 2045." The second line is our arithmetic for this lesson's sizes. It is what the preset allows, not what a run would use, and it does not count the calls to the reflection model.

### The hand edit

We also tried the other route once, under rules fixed before the first run: read the dev replies, write one prompt by hand, no second attempt, and record it on all 36 alerts.

What the dev replies showed: with examples the model says `ticket`; with the role, the policy and the format line it separates pages from tickets a little and never says `ignore`. So the hand prompt kept the role as system prompt, dropped the examples, and rewrote the policy as an ordered check with `ignore` first. Writing it took about ten minutes. This is its user message:

```text
Decide what to do with this alert from our web shop. Check in this order:
1. ignore: the alert itself says it is planned, scheduled, expected, a test or a drill, or that things are healthy or back to normal again. Nothing is broken now.
2. page: customers are affected right now, or data is being lost right now.
3. ticket: anything else. Something is broken or will break soon, but no customer is affected yet.
Answer with one word only: page, ticket or ignore.

Alert: …
```

The result: the model answered `Ticket` to all 36 alerts. That is 6 of 18 on dev and 6 of 18 on held-out, the score of a fixed word, because it is one. Against the best of 16 on held-out it is 0 to 1, within noise.

<py-cell id="g-hand" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
from collections import Counter

print(Counter(HAND_RUNS[a["id"]]["reply"] for a in DEV + HELD))
for label, alerts in (("dev ", DEV), ("held", HELD)):
    print(label, sum(exact(HAND_RUNS[a["id"]]["reply"], a["label"]) for a in alerts), "of", len(alerts))
</script>
</py-cell>

So the diagnosis was reasonable and the fix did nothing. A hand edit is a guess too, and it needs the same test as a search's winner. What a person can do that this search could not is look at 36 identical replies and change the plan: try a larger model, or split the task into two yes-or-no questions. A second and a third hand edit would also have been a search, with the dev set used up a little more each time.

### What a search costs in money

The recorder stored how many tokens each request read. The cell prices the whole search at the list price of a small hosted model. The prices are in the comment; they were read on 25 December 2026.

<py-cell id="g-money" uses="optimiser_runs">
<script type="text/x-python" data-part="starter">
PRICE_IN, PRICE_OUT = 0.10, 0.50              # dollars per million tokens: Claude Haiku 5.5, prompts up to 100,000 tokens

tokens_in = sum(RUNS[m][a["id"]]["input"] for m in range(16) for a in DEV)
tokens_out = sum(RUNS[m][a["id"]]["output"] for m in range(16) for a in DEV)
dollars = (tokens_in * PRICE_IN + tokens_out * PRICE_OUT) / 1_000_000
print(f"16 prompts × {len(DEV)} alerts: {tokens_in:,} tokens in, {tokens_out:,} out")
print(f"at these prices: ${dollars:.4f}")
print(f"the same search on 500 alerts of this size: ${dollars * 500 / len(DEV):.2f}")
print(f"a search of 1,000 prompts on 500 alerts:    ${dollars * 500 / len(DEV) * 1000 / 16:.2f}")
</script>
</py-cell>

The token counts are SmolLM2's, and another model's tokenizer would count the same text differently, so read the dollars as a size, not a quote. What the cell shows is the shape. The search in this lesson costs less than a cent. The bill grows with prompts × inputs × tokens per request. It grows again when a stronger model writes the proposals: at $8 per million input tokens (Claude Fable 5.2, the same pricing page), each proposal that reads a long list of failures costs what thousands of these short replies cost.

Money is rarely the limit at this scale. Labelled inputs are. A search that scores 1,000 prompts needs a dev set large enough that the best of 1,000 is not mostly luck, and a held-out set on top.

### Two runs, two machines

The dev alerts and the held-out alerts were recorded in two runs, and the two machines had different processors: an AMD EPYC 9V74 for dev and an AMD EPYC 7763 for held-out. Greedy text can differ between machines, because the arithmetic is rounded differently and a near-tie between two tokens can fall the other way.

To see how much that matters here, the second run repeated one prompt, `policy+format+examples`, on the 18 dev alerts. All 18 replies were identical to the first run's, character for character. That supports setting this prompt's dev and held-out scores side by side. It is a narrow check: one prompt of 16, and every reply in it is a single word, `ticket` 16 times and `ignore` twice. For the other prompts we assume the same. The longer replies of the four prompts that answer in sentences have more places to diverge, and nothing here tests them.

So every comparison between two prompts on this page stays inside one set, and therefore inside one run. Only the dev-to-held-out gap crosses the two.

Of the 576 replies, 137 were cut at the limit of 12 tokens: 136 from those four prompts (67 on dev, 69 on held-out), and one from `examples`, which began to copy the alert back. We had fixed no rule for cut replies in advance, so they are scored as they stand. `exact` is not affected: a reply still going after 12 tokens is not one word.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The optimised prompt scores well and production breaks | The metric accepts replies the code cannot use | Score the winner with the strictest metric you have. Read ten of its replies |
| A large gain on dev, none on new inputs | The search fitted the dev set | Score the winner on a set the search never saw, once |
| Every run of the optimiser picks a different prompt | The candidates are closer than the noise of the set | Count disagreements between winners. Enlarge the set before searching further |
| The held-out score fell after "one more round" | The held-out set was used to choose between rounds, so it is now a dev set | Count how many times it was scored. More than once per decision is a leak |
| The optimised prompt is five times longer | Each failure was patched with its own rule | Cap the length. Compare a short prompt on held-out |
| An example in the optimised prompt is also in the test set | Examples were drawn from all labelled data | Assert in code that the three sets share no input |
| The winner is worse after a model upgrade | The prompt was fitted to the old model | Re-run the search, or at least the eval, on every model change |
| The search never improves on the base | The metric is too coarse, or the proposals cannot reach a fix | Read the failures. If one cause explains them, write the line yourself |

### In production

- **Three sets, kept apart in code.** One the optimiser learns from, one it selects on, one it never sees. With few labels, the third matters most.
- **The winner is a build artefact.** Store it with the metric, the sets, the model and the optimiser settings that produced it, as you would store a binary with its compiler flags.
- **Re-run on a model change, and budget for it.** The search is not a one-off cost.
- **Review the diff.** An optimised prompt is still a prompt that a person must be able to read before it ships. If nobody can say why a line is there, test what happens without it.
- **Watch the metric in production.** If the share of replies that the strict metric rejects rises after an optimised prompt ships, the dev set no longer looks like the traffic.

### Harder exercises

1. Change `hill_climb` so that it may also remove an edit. Does it find a different winner on DEV? How many more calls does it use?
2. Write `bootstrap_gap(a, b, alerts, rounds=2000)`: resample the alerts with replacement, and return the 2.5th and 97.5th percentile of the difference in score between two prompts. Compare its verdict with the sign test for the winner against the base on HELD.
3. In Experiment 2, replace `search_all` with `hill_climb`. Does the cheaper search overfit more or less on six alerts? Explain what you see with the number of prompts each one scores.
4. Write a metric that accepts a reply when its first word is right and the reply has at most three words. Which prompt wins under it, and would your code be able to use its replies?
5. Split DEV in two halves of nine. Run the search on one half and select between its path's prompts on the other. Is the selected prompt better on HELD than the plain winner? How sure can you be on 18 alerts?
6. With your own key and a hosted model: write five new instruction lines by asking the model to read the base prompt's failures on DEV, add them as candidates, and score them. Before you look at HELD, write down what you will conclude.

### Interview questions

**What does a prompt optimiser need from you?**
Candidates or a way to make them, a metric that scores one output, and labelled inputs. Then a second set of labelled inputs that it never sees, to judge the result.

**An optimised prompt gained 12 points on the dev set. What do you ask before shipping it?**
How many inputs, and how many prompts were scored on them. Then the score on a held-out set, as a count of inputs won and lost against the old prompt. Then I read some replies, to see whether the metric was satisfied in a way the code can use.

**Why is the best of 50 prompts' dev score not an estimate of its quality?**
Because it was selected for being high. Part of every score is luck on those inputs, and taking the maximum keeps the luck. The same prompt on fresh inputs loses that part.

**Your teammate wants to pick the best optimiser round by its held-out score. What is wrong?**
The held-out set then takes part in selection, so it becomes a dev set and its score is optimistic too. Select on a validation split, and keep one set that decides nothing.

**When would you not use an optimiser?**
With a few dozen labels or fewer, when the failures have one nameable cause, when no trustworthy metric exists yet, or when each line of the prompt must be justified to a reviewer or a regulator.

**GEPA or few-shot bootstrapping: how do you choose?**
By what is wrong and what you have. If the instructions are weak and I can write feedback in words, an instruction optimiser with a strong reflection model. If the format is the problem and examples fix it, bootstrapped examples are cheap. DSPy's own documentation adds that examples tend to overfit more than instructions, which matters when the set is small.

**How do you estimate what a search will cost?**
Prompts scored × inputs × tokens per request × price, plus the proposer's calls at the proposer's price. Then the same again for every model change.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

An optimiser has a loop and three things you supply. Name the three, and say which of them it treats as the specification.

<div slot="answer">

Candidates (the prompts it may try), a metric (a function that marks one reply right or wrong) and a dev set (labelled inputs to score on). The metric is the specification: the optimiser reads nothing else, so a metric that accepts replies your code cannot use lets it find a prompt that writes them.

</div>
</recall-q>
<recall-q id="r2">

Why is the winner's score on the dev set too high, and what do you do about it?

<div slot="answer">

The winner was chosen for that score. Each score is part skill and part luck on those inputs, and taking the best of many keeps the luck. Hold a set back that the search never touches, and score the winner on it once.

</div>
</recall-q>
<recall-q id="r3" answer="6 to 0, or 8 to 1">

Two prompts are compared on 18 alerts with the sign test at 5%. What is the smallest split of disagreements that counts as real with no losses, and with one loss?

<div slot="answer">

6 to 0 (a fair coin does that 3.1% of the time; 5 to 0 is 6.25%), and 8 to 1 (3.9%; 7 to 1 is 7.0%). Alerts that both prompts get right or both get wrong do not count.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="dspy-paper,dspy-docs-choosing-optimizer,dspy-docs-gepa-start,gepa-paper,mipro-paper,decagon-gepa-production-post,nubank-support-agents-paper,smollm2-1-7b-instruct-card"></res-list>
