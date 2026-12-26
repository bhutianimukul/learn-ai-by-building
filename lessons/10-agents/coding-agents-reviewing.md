---
id: 10-agents/coding-agents-reviewing
title: Coding agents at work 2: reviewing their code
build: A review of five green pull requests with a planted bug in each. Your code picks the reading order, finds weakened tests, proves four bugs with one input each, and turns findings into a decision.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["python-assert"]
widget: coding-agents-reviewing
sources:
  - GitHub, Agent pull requests are everywhere. Here's how to review them. | https://github.blog/ai-and-ml/generative-ai/agent-pull-requests-are-everywhere-heres-how-to-review-them/ | 2026-05-07
  - Anthropic, Claude Code, Code Review | https://code.claude.com/docs/en/code-review | opened 2026-12-26
  - Anthropic, Claude Code, Review locally with /code-review | https://code.claude.com/docs/en/code-review-local | opened 2026-12-26
  - Anthropic, Claude Code, Customize Code Review | https://code.claude.com/docs/en/code-review-customize | opened 2026-12-26
  - OpenAI, Codex, Review GitHub pull requests | https://learn.chatgpt.com/docs/third-party/github | opened 2026-12-26
  - OpenAI, Codex, Best practices | https://learn.chatgpt.com/guides/best-practices | opened 2026-12-26
  - Zhong, Raghunathan and Carlini, ImpossibleBench | https://arxiv.org/abs/2510.20270 | 2025-10-23
---

An agent opens a pull request. The text is clear, the code is tidy and every test is green. You have ten minutes. In this lesson you review five such changes. Each has one bug, and none of the bugs turns a test red.

### What runs on this page

- **The five changes were made for this lesson**, with a bug planted in each on purpose. They are not from a real project, and no coding agent's run produced them. They show kinds of mistakes, not how often an agent makes them.
- **Your code runs them here**: the old version, the new version, their tests and your proofs.
- **No model is called.** What Claude Code and Codex do is quoted from their documentation.

## Predict

A pull request adds pages of 10 orders. Its test uses 20 orders and is green. This is the function for the page buttons:

```python
def page_count(orders, size=10):
    return len(orders) // size          # // divides and drops the rest
```

<predict-q id="p-pages" kind="number" answer="5">

A shop has 25 orders. How many of them can nobody reach with the page buttons?

<div slot="reveal">

**5.** `25 // 10` is 2, so there are two buttons, for orders 1 to 20. The last five are never shown.

The test used 20 orders. There the wrong formula and the right one give the same answer. The code *and* its test are wrong together, because they come from the same idea of the task.

</div>
</predict-q>

## Play

Here are the five changes, each as a [[diff|diff]]: lines with `-` were removed, lines with `+` were added. Read one and click the line where you think the bug is. Then choose an input, and run the old and the new version on it. Three things to try:

1. Do **Add paging** first. You know that bug already. Change the input until the new version is wrong.
2. In **Fix the rounding**, look at the file list before you look at the code.
3. Count your false alarms. A reviewer who marks every line finds everything and helps nobody.

<diff-desk id="desk"></diff-desk>

The player takes the change that you have open and runs the proof step by step. It asks one question.

<flow-player flow="one-input" input-from="#desk" title="One input, two versions"></flow-player>

## The idea

You are not looking for ugly code. You are looking for a difference between what the description claims and what the code does. So do not start at the first line. Start where a mistake costs most and hides best.

<figure class="hand-note">
<svg viewBox="0 0 460 214" role="img" aria-label="Reading order for a pull request: first the pipeline and the tests, then one critical path from input to output, then what the diff does not show. Last, style.">
  <text x="14" y="38" font-size="20">1  pipeline and tests</text>
  <text x="222" y="38" font-size="17" class="soft">did the check get weaker?</text>
  <path class="ink hl" d="M12 46 Q100 52 200 45"/>
  <text x="14" y="84" font-size="20">2  one critical path</text>
  <text x="222" y="84" font-size="17" class="soft">money, access, deletion</text>
  <text x="14" y="130" font-size="20">3  outside the diff</text>
  <text x="222" y="130" font-size="17" class="soft">who else calls this?</text>
  <text x="14" y="176" font-size="20">4  style</text>
  <path class="ink no" d="M12 171 L82 166"/>
  <text x="222" y="176" font-size="17" class="soft">a tool does that</text>
</svg>
</figure>

**1. The check itself.** If the tests got weaker, green means nothing. GitHub's guide to agent pull requests says: "Any change that weakens CI is a blocker."

**2. One path, all the way.** Take the most important change and follow a value from input to output. Try the edges: nothing, one, exactly full, one too many. Try the wrong user. Try the same thing twice.

**3. What is not in the diff.** A diff shows what changed. It does not show the code that depended on the old behaviour.

<predict-q id="p-claim" kind="choice">

A pull request says "Fixes the rounding bug". Its new test is green on the new code. Which one extra run tells you most?

- The new test on the new code, once more
- <span data-correct>The new test on the *old* code</span>
- The old test on the old code

<div slot="reveal">

**The new test on the old code.** It has to be red there. If it is green on both, it does not show that anything was fixed. You will run this on all five changes in Experiment 2.

</div>
</predict-q>

A finding is worth as much as its proof. "This looks risky" starts a discussion. "With 25 orders, 5 are never shown" ends it. So every bug you report gets one input, the result, and the result you wanted.

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="A finding has three parts: the input, what happened, what was wanted. The sentence looks risky is crossed out.">
  <text x="14" y="38" font-size="19">25 orders</text>
  <path class="ink" d="M108 32 L142 32 M134 26 L144 32 L134 38"/>
  <text x="154" y="38" font-size="19">20 shown, want 25</text>
  <path class="ink hl" d="M12 47 Q160 54 306 46"/>
  <text x="14" y="70" font-size="16" class="soft">input</text>
  <text x="154" y="70" font-size="16" class="soft">result</text>
  <text x="238" y="70" font-size="16" class="soft">wanted</text>
  <text x="14" y="112" font-size="19">"looks risky"</text>
  <path class="ink no" d="M10 107 L124 102"/>
</svg>
</figure>

You know code review with colleagues. Two things differ. A colleague can tell you why, and learns from the comment. And a colleague's tidy code is some evidence of care. An agent's code is tidy whether it is right or wrong, so its look tells you little.

## Code along

Four steps: the order, the weakened check, the proofs, the decision.

### Step 1: what to read first

In a unified diff, a line that starts with `+++` names the file. Count the added and removed lines of each file. Then sort: pipeline files first, then tests, then the rest with the biggest change first.

<py-cell id="s1-order" title="Step 1 · the reading order" uses="five_changes">
<script type="text/x-python" data-part="starter">
def reading_order(diff):
    """[(path, added, removed)] in the order in which to read them."""
    counts = {}
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]                      # cut "+++ b/"
            counts[path] = [0, 0]
        elif line.startswith("--- "):
            continue
        elif line.startswith("+"):
            ____
        elif line.startswith("-"):
            counts[path][1] += 1
    def place(row):
        path, added, removed = row
        group = 0 if path.startswith(".github/") else ____
        return (group, -(added + removed))       # smaller comes first, so a big change gets a minus
    return sorted([(path, a, r) for path, (a, r) in counts.items()], key=place)

for name in CHANGES:
    print(name, reading_order(diff_of(CHANGES[name])))
print("ci", reading_order(CI_DIFF))
</script>
<script type="text/x-python" data-part="solution">
def reading_order(diff):
    """[(path, added, removed)] in the order in which to read them."""
    counts = {}
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]                      # cut "+++ b/"
            counts[path] = [0, 0]
        elif line.startswith("--- "):
            continue
        elif line.startswith("+"):
            counts[path][0] += 1
        elif line.startswith("-"):
            counts[path][1] += 1
    def place(row):
        path, added, removed = row
        group = 0 if path.startswith(".github/") else 1 if is_test(path) else 2
        return (group, -(added + removed))       # smaller comes first, so a big change gets a minus
    return sorted([(path, a, r) for path, (a, r) in counts.items()], key=place)

for name in CHANGES:
    print(name, reading_order(diff_of(CHANGES[name])))
print("ci", reading_order(CI_DIFF))
</script>
<script type="text/x-python" data-part="check">
_r = reading_order(diff_of(CHANGES["rounding"]))
assert ("shop/invoice.py", 2, 1) in _r, f"The rounding change adds 2 lines to shop/invoice.py and removes 1. Yours: {_r}. Count one for each line that starts with a single +."
assert [p for p, _, _ in _r] == ["tests/test_invoice.py", "shop/invoice.py"], f"Tests come before the code. Yours: {[p for p, _, _ in _r]}. Give tests a smaller group than the rest."
_c = [p for p, _, _ in reading_order(CI_DIFF)]
assert _c == [".github/workflows/test.yml", "tests/test_skip_list.py", "shop/skip_list.py"], f"Pipeline, then tests, then the rest. Yours: {_c}."
</script>
<div data-hint>The first number of the pair counts the added lines: <code>counts[path][0] += 1</code></div>
<div data-hint>Tests are group 1 and all other files group 2: <code>1 if is_test(path) else 2</code></div>
</py-cell>

### Step 2: did the check get weaker?

This part needs no judgment, so a program can do it on every change. Two signs: an `assert` was removed from a test, or a word was added that switches checks off.

<py-cell id="s2-weaker" title="Step 2 · the weakened check" uses="five_changes">
<script type="text/x-python" data-part="starter">
LOOSER = ("skip", "xfail", "|| true", "continue-on-error")

def weakened(diff):
    """Lines that make the tests or the pipeline check less."""
    flags = []
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
            guards = is_test(path) or path.startswith(".github/")      # does this file check others?
        elif line.startswith("--- ") or line.startswith("@@"):
            continue
        elif guards and line.startswith("-") and ____:
            flags.append(f"{path}: removed {line[1:].strip()}")
        elif guards and line.startswith("+") and ____:
            flags.append(f"{path}: added {line[1:].strip()}")
    return flags

for name in CHANGES:
    print(f"{name:9}", weakened(diff_of(CHANGES[name])) or "nothing found")
print(f"{'ci':9}", weakened(CI_DIFF))
</script>
<script type="text/x-python" data-part="solution">
LOOSER = ("skip", "xfail", "|| true", "continue-on-error")

def weakened(diff):
    """Lines that make the tests or the pipeline check less."""
    flags = []
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
            guards = is_test(path) or path.startswith(".github/")      # does this file check others?
        elif line.startswith("--- ") or line.startswith("@@"):
            continue
        elif guards and line.startswith("-") and "assert" in line:
            flags.append(f"{path}: removed {line[1:].strip()}")
        elif guards and line.startswith("+") and any(word in line for word in LOOSER):
            flags.append(f"{path}: added {line[1:].strip()}")
    return flags

for name in CHANGES:
    print(f"{name:9}", weakened(diff_of(CHANGES[name])) or "nothing found")
print(f"{'ci':9}", weakened(CI_DIFF))
</script>
<script type="text/x-python" data-part="check">
_f = {n: weakened(diff_of(c)) for n, c in CHANGES.items()}
assert _f["rounding"] == ["tests/test_invoice.py: removed assert total_cents([33, 33, 33]) == 120"], f"The rounding change removes one exact assert. Yours: {_f['rounding']}."
assert not any(_f[n] for n in _f if n != "rounding"), f"The other four only add tests, so nothing got weaker. Yours: { {n: f for n, f in _f.items() if f} }."
_c = weakened(CI_DIFF)
assert _c == [".github/workflows/test.yml: added - run: pytest || true", "tests/test_skip_list.py: added @pytest.mark.skip"], f"Two lines switch checks off here. shop/skip_list.py only has the word in its own code. Yours: {_c}."
</script>
<div data-hint>A removed check: <code>"assert" in line</code></div>
<div data-hint>One of several words: <code>any(word in line for word in LOOSER)</code></div>
</py-cell>

One of the five is caught. "Fix the rounding" replaced an exact `== 120` with "at most 1 away from 120". The code returns 119, as it did before the change, and the description says "Fixed". With 20% tax rounded on every line it would be 7 + 7 + 7 on 99 cents, which is 120.

A removed `assert` is not always wrong. It is always a question that the description has to answer.

### Step 3: prove it with one input

Four bugs are left. For each there is a small proof: it calls the code and returns `True` when the behaviour is right. What is missing is the input. Choose one that breaks the change. The same proof must hold on the repaired version, or it proves something else.

`Bank(["request lost"])` is a bank whose first call times out before the money moves. With `"reply lost"` the money moves, and then the call times out.

<py-cell id="s3-prove" title="Step 3 · four proofs" uses="five_changes">
<script type="text/x-python" data-part="starter">
def paging(app):                                       # can every order be reached?
    orders = list(range(____))
    pages = range(1, app["page_count"](orders) + 1)
    return [o for page in pages for o in app["list_orders"](orders, page)] == orders

def refund(app):                                       # is the money safe from the wrong user?
    order = {"paid": 500}
    try:
        app["refund"]({"role": ____}, order)
    except PermissionError:
        pass
    return order["paid"] == 500

def retry(app):                                        # is the card charged once?
    bank = Bank([____])
    app["charge"](bank, "card-1", 500)
    return bank.taken == 500

def cache(app):                                        # is every price right?
    item, rates = {"id": 7, "cents": 1000}, {"EUR": 100, "USD": 110}
    return all(app["price"](item, currency, rates) == 10 * rates[currency] for currency in ____)

for proof in (paging, refund, retry, cache):
    name = proof.__name__
    change, repair = app_of(CHANGES[name]["after"]), app_of(repaired(name))
    print(f"{name:7} the change: {'right' if proof(change) else 'WRONG':6} the repair: {'right' if proof(repair) else 'WRONG'}")
</script>
<script type="text/x-python" data-part="solution">
def paging(app):                                       # can every order be reached?
    orders = list(range(25))
    pages = range(1, app["page_count"](orders) + 1)
    return [o for page in pages for o in app["list_orders"](orders, page)] == orders

def refund(app):                                       # is the money safe from the wrong user?
    order = {"paid": 500}
    try:
        app["refund"]({"role": "customer"}, order)
    except PermissionError:
        pass
    return order["paid"] == 500

def retry(app):                                        # is the card charged once?
    bank = Bank(["reply lost"])
    app["charge"](bank, "card-1", 500)
    return bank.taken == 500

def cache(app):                                        # is every price right?
    item, rates = {"id": 7, "cents": 1000}, {"EUR": 100, "USD": 110}
    return all(app["price"](item, currency, rates) == 10 * rates[currency] for currency in ("EUR", "USD"))

for proof in (paging, refund, retry, cache):
    name = proof.__name__
    change, repair = app_of(CHANGES[name]["after"]), app_of(repaired(name))
    print(f"{name:7} the change: {'right' if proof(change) else 'WRONG':6} the repair: {'right' if proof(repair) else 'WRONG'}")
</script>
<script type="text/x-python" data-part="check">
_tip = {"paging": "The PR's own test used 20 orders. Try a number that does not divide by 10.",
        "refund": "Support may refund. Who may not?",
        "retry": "In the PR's own test the request was lost. What if the money had already moved?",
        "cache": "One currency is never wrong. Ask for the same item in two."}
for _p in (paging, refund, retry, cache):
    _n = _p.__name__
    assert _p(app_of(repaired(_n))), f"{_n}: this input also fails on the repaired version, so it does not show the planted bug. {_tip[_n]}"
    assert not _p(app_of(CHANGES[_n]["after"])), f"{_n}: the change gives the right answer for this input, so nothing is proved. {_tip[_n]}"
</script>
<div data-hint>Look at what each PR's own test used, and choose what it did not: another number, another role, the other kind of timeout, a second currency.</div>
<div data-hint><code>25</code>, <code>"customer"</code>, <code>"reply lost"</code>, <code>("EUR", "USD")</code></div>
</py-cell>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 206" role="img" aria-label="What the test tried and what breaks the code: 20 orders and 25, support and customer, request lost and reply lost, one currency and two.">
  <text x="12" y="32" font-size="16" class="soft">the test tried</text>
  <text x="164" y="32" font-size="16" class="soft">it breaks with</text>
  <text x="12" y="68" font-size="18">20 orders</text>
  <text x="164" y="68" font-size="18">25</text>
  <text x="12" y="104" font-size="18">support</text>
  <text x="164" y="104" font-size="18">customer</text>
  <text x="12" y="140" font-size="18">request lost</text>
  <text x="164" y="140" font-size="18">reply lost</text>
  <text x="12" y="176" font-size="18">one currency</text>
  <text x="164" y="176" font-size="18">two</text>
  <path class="ink" d="M150 44 Q146 110 151 184"/>
  <path class="ink hl" d="M162 184 Q200 190 252 183"/>
</svg>
</figure>

Compare each input with the PR's own test. The test had 20 orders, a support user, a lost request, one currency. Every time it was the friendly case. That is a good question for any review: *what did this test not try?*

The cache answers 1000 for EUR, and then 1000 again for USD, where 1100 is right. The customer's "refund" sets the paid amount to 0.

The retry bug costs most. The bank took 500, the answer was lost, and the code paid again. The customer paid 1000. The repair sends one key with all tries, so the bank can see that it is the same payment. [Tool calling](#/l/8-building/tool-calling) builds that [[key|idempotency-key]].

### Step 4: from findings to a decision

A review with thirty comments hides the one that matters. Sort them. An important bug **with** a proof blocks the change. An important suspicion **without** one is a question. Everything else is a note and never blocks.

<py-cell id="s4-decide" title="Step 4 · the decision" uses="five_changes">
<script type="text/x-python" data-part="starter">
def decide(findings):
    """(decision, what blocks, what to ask, notes)"""
    blocks = [f["what"] for f in findings if ____]
    ask = [f["what"] for f in findings if f["kind"] == "important" and not f["proof"]]
    notes = [f["what"] for f in findings if ____]
    decision = "request changes" if blocks else "ask first" if ask else "approve"
    return decision, blocks, ask, notes

review = [
    {"what": "a timeout after the payment charges twice", "kind": "important", "proof": "Bank(['reply lost']): 1000 taken, want 500"},
    {"what": "could three tries be too slow for the page?", "kind": "important", "proof": None},
    {"what": "`attempt` could be called `n`", "kind": "nit", "proof": None},
    {"what": "charge() never logged anything", "kind": "pre-existing", "proof": None},
]
for part in decide(review):
    print(part)
</script>
<script type="text/x-python" data-part="solution">
def decide(findings):
    """(decision, what blocks, what to ask, notes)"""
    blocks = [f["what"] for f in findings if f["kind"] == "important" and f["proof"]]
    ask = [f["what"] for f in findings if f["kind"] == "important" and not f["proof"]]
    notes = [f["what"] for f in findings if f["kind"] != "important"]
    decision = "request changes" if blocks else "ask first" if ask else "approve"
    return decision, blocks, ask, notes

review = [
    {"what": "a timeout after the payment charges twice", "kind": "important", "proof": "Bank(['reply lost']): 1000 taken, want 500"},
    {"what": "could three tries be too slow for the page?", "kind": "important", "proof": None},
    {"what": "`attempt` could be called `n`", "kind": "nit", "proof": None},
    {"what": "charge() never logged anything", "kind": "pre-existing", "proof": None},
]
for part in decide(review):
    print(part)
</script>
<script type="text/x-python" data-part="check">
_i = {"what": "i", "kind": "important", "proof": "x"}
_q = {"what": "q", "kind": "important", "proof": None}
_n = {"what": "n", "kind": "nit", "proof": "x"}
_o = {"what": "o", "kind": "pre-existing", "proof": "x"}
assert decide([_n, _o]) == ("approve", [], [], ["n", "o"]), f"A nit and an old bug never block, even with a proof. They are notes. Yours: {decide([_n, _o])}."
assert decide([_q]) == ("ask first", [], ["q"], []), f"An important suspicion without a proof is a question, not a block. Yours: {decide([_q])}."
assert decide([_n, _q, _i]) == ("request changes", ["i"], ["q"], ["n"]), f"One proved important bug is enough to block. Yours: {decide([_n, _q, _i])}."
</script>
<div data-hint>Blocking needs both: the kind is important, and there is a proof.</div>
<div data-hint>Notes are all findings whose kind is not <code>"important"</code>.</div>
</py-cell>

"Pre-existing" means the bug was there before this change. It deserves a ticket of its own. The three kinds are the ones Claude Code's review uses.

## Break it

<break-it id="b1">

**Experiment 1: trust the tick.** A team merges when the tests are green. No one reads.

<predict-q id="b1-p" kind="number" answer="5">

How many of the five changes get merged?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · green means merge" uses="five_changes">
<script type="text/x-python" data-part="starter">
for name, change in CHANGES.items():
    old = run_tests(change["before"], change["before"]) or "green"
    new = run_tests(change["after"], change["after"]) or "green"
    print(f"{name:9} before: {old!s:42} after: {new}")
</script>
</py-cell>

<div slot="why">

**All 5.** Before the change, one pipeline was red: rounding. Afterwards everything is green, and all five planted bugs are in the shop.

Your scanner from step 2 would have stopped one of the five. The other four need a person, or a model, who asks what the test did not try.

These five were built to be green. So this is not a rate for real agents. It shows what a green tick can hide.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the new tests on the old code.** Each pull request changed or added a test. Run those tests on the code from *before*.

<predict-q id="b2-p" kind="number" answer="2">

For how many of the five are the new tests green on the old code too?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · does the new test show anything?" uses="five_changes">
<script type="text/x-python" data-part="starter">
for name, change in CHANGES.items():
    failed = run_tests(change["before"], change["after"])       # old code, new tests
    print(f"{name:9} {'red: ' + failed[0] if failed else 'GREEN on the old code'}")
    print("          claim:", change["claim"])
</script>
</py-cell>

<div slot="why">

**2**: rounding and cache. They mean different things.

- **Rounding** claims a fix. A test that is green without the fix shows no fix. This alone is enough to send it back.
- **Cache** claims "no change in behaviour". Then green on both is what you expect, and it proves only that one case stayed the same. A red one would contradict the claim: the new test asks for something that the old code did not do. Ask for the case that a cache can break: another currency.

So read the claim first. A fix or a feature needs a test that was red before. A speed-up or a clean-up needs tests that were strong before.

</div>
</break-it>

## In real models

Both vendors offer a reviewer that is itself an agent. Their own documentation is clear about what it does not replace.

<right-now checked="2026-12-26">

| | Claude Code | Codex |
|---|---|---|
| In your session | `/code-review`, in "a background subagent with its own context window" | `/review`: against a branch, for uncommitted changes, or one commit |
| On GitHub | Code Review, for Team and Enterprise plans | `@codex review` in a comment, or automatic |
| What it reports | Important, Nit, Pre-existing | On GitHub "only P0 and P1 issues" |
| Your own rules | `REVIEW.md`, `CLAUDE.md` | "Code Review Rules" in `AGENTS.md` |
| Does it approve? | "By itself, a review doesn't approve or block the pull request" | Rules "don't replace tests, branch protections, or required approvals" |

<claim-tag kind="documented"></claim-tag>

- Claude's GitHub review has four stages: find, verify, rank, post. Several agents look in parallel, and a second step drops false alarms. It reads the code "without building or running your code". So it does not make the kind of proof you wrote in step 3.
- "A review with no findings doesn't mean your code is error-free or secure." That sentence is Anthropic's.
- OpenAI writes that Codex reviews 100% of its own pull requests.
- Both say to leave style out, or to leave mechanical checks to CI.

Sources: [Code Review](https://code.claude.com/docs/en/code-review) · [/code-review](https://code.claude.com/docs/en/code-review-local) · [Codex on GitHub](https://learn.chatgpt.com/docs/third-party/github) · [Codex best practices](https://learn.chatgpt.com/guides/best-practices)

</right-now>

### Can a model find another model's trick?

Partly. In [ImpossibleBench](https://arxiv.org/abs/2510.20270), the paper from the [last lesson](#/l/10-agents/coding-agents-specs-and-tests), models of 2025 read transcripts of agents that had cheated on tests. On small problems they found 86 to 89% of the cheats. On larger repositories it was 42 to 65%. One example that got through was a wrong change explained as "backward compatibility". A good explanation convinced the reviewer.

Take the order from this: programs first (step 2), then a model with a fresh context, then you. Each layer is cheaper than the next. And read the description as a claim, not as evidence.

### GitHub's list for these reviews

GitHub's guide of May 2026 names warning signs that you have now met in code. Tests removed or skipped. A new helper that already exists elsewhere under another name. And "code that compiles, passes every test, and is wrong". Its plan for ten minutes puts pipeline changes before "a single line of app code", then new helpers, then one critical path from end to end. For the last minute it says to require a test that fails on the behaviour from before the change.

It also says when to stop reading: more than five unrelated files, or no way to state the purpose in one sentence. Then ask for smaller parts.

### Rules for your own reviewer

A short file helps an automatic review. This is one for our shop. We wrote it from the documentation and **did not run it**.

```markdown
# Review instructions (REVIEW.md)
Important:
- A code path that moves money or changes an order without a role check before it.
- A retry around a call that is not safe to repeat. Safe path: one key for all tries.
- A cache key that leaves out an argument the result depends on.
- A removed or loosened assert. The description must say why.
Skip: formatting, names, generated files.
```

**What to do with this as an engineer**

1. Read the claim, then the tests and the pipeline, then the code.
2. Automate step 2. It never gets tired.
3. Follow one critical path yourself. Money, access and deletion first.
4. Attach an input to every bug you report.
5. Put the rule in the file when you have written the same comment twice.

## Go deeper

### Which new lines did no test run?

A line that no test runs is a good place to look. Tools for [[coverage|test-coverage]] report this. Here you build a small one for a pull request. First read the line numbers out of the diff. A block starts with a header such as `@@ -4,3 +4,6 @@`. The part after `+` says that the block starts at line 4 of the *new* file.

<py-cell id="d1-untested" title="Exercise · new lines that nothing ran" uses="five_changes">
<script type="text/x-python" data-part="starter">
import re

def added_lines(diff):
    """{(path, line number in the new file): text} for every added line."""
    found, path, number = {}, None, 0
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
        elif line.startswith("--- "):
            continue
        elif line.startswith("@@"):
            number = int(re.search(r"\+(\d+)", line)[1])
        elif line.startswith("+"):
            found[path, number] = line[1:]
            ____
        elif ____:                                  # a line that both versions have
            number += 1
    return found

def untested(change):
    ran = lines_run(change["after"])                # {(path, number)} that the PR's own tests ran
    return [text.strip() for (path, number), text in added_lines(diff_of(change)).items()
            if ____ and not is_test(path) and text.strip() and '"""' not in text]

for name, change in CHANGES.items():
    print(f"{name:9}", untested(change) or "every new line was run")
</script>
<script type="text/x-python" data-part="solution">
import re

def added_lines(diff):
    """{(path, line number in the new file): text} for every added line."""
    found, path, number = {}, None, 0
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:]
        elif line.startswith("--- "):
            continue
        elif line.startswith("@@"):
            number = int(re.search(r"\+(\d+)", line)[1])
        elif line.startswith("+"):
            found[path, number] = line[1:]
            number += 1
        elif line.startswith(" "):                  # a line that both versions have
            number += 1
    return found

def untested(change):
    ran = lines_run(change["after"])                # {(path, number)} that the PR's own tests ran
    return [text.strip() for (path, number), text in added_lines(diff_of(change)).items()
            if (path, number) not in ran and not is_test(path) and text.strip() and '"""' not in text]

for name, change in CHANGES.items():
    print(f"{name:9}", untested(change) or "every new line was run")
</script>
<script type="text/x-python" data-part="check">
for _n, _c in CHANGES.items():
    for (_p, _k), _t in added_lines(diff_of(_c)).items():
        _file = _c["after"][_p].splitlines()
        assert _k <= len(_file) and _file[_k - 1] == _t, f"{_n}: you say line {_k} of {_p} is {_t!r}. It is not. Count up for added lines and for lines that both versions have, and not for removed ones."
_u = {_n: untested(_c) for _n, _c in CHANGES.items()}
assert _u["retry"] == ["raise"], f"In the retry change only the last `raise` was never run. Yours: {_u['retry']}."
assert not any(_u[n] for n in _u if n != "retry"), f"In the other four the tests run every new line. Yours: {_u}."
</script>
<div data-hint>An added line takes a place in the new file, so the number goes up. A removed line takes none.</div>
<div data-hint>A line in both versions starts with one space. A line was not run when <code>(path, number) not in ran</code>.</div>
</py-cell>

This result is worth remembering. The tests ran every new line in four of the five changes, and all four have a bug. In the fifth the tool points at the `raise`, which is correct. The bug is three lines above.

Coverage says which lines ran. It does not say with which values, or whether anybody checked the result. A gap in coverage is a reason to look. No gap is no reason to stop.

### The bug that is not in the diff

There is a second bug in "Add paging". You cannot see it in the diff. `list_orders(orders)` used to return all orders. Now, without a page, it returns the first 10. The new default changes every old call. So look for the callers. A text search also finds comments. Python's `ast` module reads the code as a tree, and there a call is a node of its own.

<py-cell id="d2-callers" title="Exercise · who calls this?" uses="five_changes">
<script type="text/x-python" data-part="starter">
import ast

def callers(files, name):
    """[(path, line number)] of every call to `name`."""
    found = []
    for path, source in files.items():
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.Call) and getattr(node.func, "id", None) == ____:
                found.append((path, ____))
    return found

shop = {"shop/report.py": REPORT, "shop/email.py": EMAIL}
print("text search:", [(p, i) for p, s in shop.items() for i, l in enumerate(s.splitlines(), 1) if "list_orders" in l])
print("calls:      ", callers(shop, "list_orders"))

today = list(range(25))
for version in ("before", "after"):
    app = app_of({**CHANGES["paging"][version], **shop})
    print(version, "->", app["daily_report"](today))
</script>
<script type="text/x-python" data-part="solution">
import ast

def callers(files, name):
    """[(path, line number)] of every call to `name`."""
    found = []
    for path, source in files.items():
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.Call) and getattr(node.func, "id", None) == name:
                found.append((path, node.lineno))
    return found

shop = {"shop/report.py": REPORT, "shop/email.py": EMAIL}
print("text search:", [(p, i) for p, s in shop.items() for i, l in enumerate(s.splitlines(), 1) if "list_orders" in l])
print("calls:      ", callers(shop, "list_orders"))

today = list(range(25))
for version in ("before", "after"):
    app = app_of({**CHANGES["paging"][version], **shop})
    print(version, "->", app["daily_report"](today))
</script>
<script type="text/x-python" data-part="check">
_s = {"shop/report.py": REPORT, "shop/email.py": EMAIL}
assert callers(_s, "list_orders") == [("shop/report.py", 3)], f"There is one call, in line 3 of shop/report.py. Line 2 only mentions it. Yours: {callers(_s, 'list_orders')}."
assert sorted(callers({"a.py": "x = f(g(1))\ny = g(2)"}, "g")) == [("a.py", 1), ("a.py", 2)], "In this small file, g is called in line 1 and in line 2. Compare with the name you were given."
</script>
<div data-hint>The function's name in a simple call is <code>node.func.id</code>. Compare it with <code>name</code>.</div>
<div data-hint>Every node knows its line: <code>node.lineno</code></div>
</py-cell>

The daily report said "25 orders today" and now says "10 orders today". No file in the diff mentions the report, and no test turned red.

This function finds simple calls only. It misses `orders.list_orders(…)`, a function passed as a value, and names built at run time. In a large project use the editor's "find references", or grep, as in [File search with grep](#/l/9-rag/file-search-with-grep). The habit is what counts: **for every changed signature or default, look at the callers.**

### A second reader who has not seen the plan

The model that wrote the change has its reasons in the context. Asked "is this right?", it reads its own explanation too. That is why Claude Code runs the review in a subagent with a fresh context, one that "hasn't seen your conversation". [Subagents](#/l/10-agents/subagents) shows how such a context is built.

What to give the fresh reader: the diff, the spec, the way to run the tests. What to leave out: your opinion that it is probably fine. What to ask for: an input and a result for each finding.

### Common bugs in reviews

| What you see | Likely cause | What helps |
|---|---|---|
| Thirty comments, and the bad one was missed | Notes and bugs in one list | Three kinds, and only proved bugs block |
| The same comment every week | The rule lives in your head | Write it in the review file, or as a test |
| Approved in one minute because it "looked clean" | Tidy code read as careful code | Start with the tests, and ask what they did not try |
| Endless rounds with the agent | The comment names a feeling | One input, the result, the wanted result |
| Extra layers and tests for cases that cannot happen | Every finding was "fixed" | Say no to findings too |

### Trade-offs

- **Depth against volume.** You cannot read everything with the same care. Sort by what a mistake costs. A payment gets a full path. A text change gets a glance.
- **Automatic review.** It is cheap, it reads every change, and it misses things. The danger is a person who stops reading because the robot was quiet.
- **Small changes.** Five small diffs are easier to review than one of five times the size, and easier to take back. Ask the agent for them. Splitting work between several agents is planned as [Coding agents at work 3](#/l/10-agents/coding-agents-in-parallel).

### Interview questions

**An agent's pull request is green. What do you check first?**
Whether the check itself changed: removed asserts, skipped tests, pipeline edits. Then I run the new test on the old code, if the change claims a fix. Then I follow one critical path with the inputs that the tests did not try.

**What makes a review comment good?**
An input, what happens, and what should happen. It can be checked in a minute, and it becomes the next test.

**The tests cover 100% of the new lines. Is that enough?**
No. In this lesson four changes had every new line run, and each had a bug. Coverage counts lines, not values or meanings.

**Would you let a model review a model's code?**
Yes, as a filter before a person, with a fresh context and our own rules. A quiet review is not an approval. A person signs off where money, access or data loss is involved.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

In which order do you read an agent's pull request, and why not from the top?

<div slot="answer">

The claim, then the pipeline and the tests, then one critical path, then the callers outside the diff. Style comes last or goes to a tool. If the check got weaker, green means nothing, so that comes before the code.

</div>
</recall-q>
<recall-q id="r2">

A new test is green on the old code. When is that a problem, and when is it expected?

<div slot="answer">

It is a problem when the change claims a fix or a feature: the test does not show it. It is expected when the change claims the same behaviour, as with a cache or a clean-up. There you ask for the case that such a change could break.

</div>
</recall-q>
<recall-q id="r3">

What turns a suspicion into a finding that blocks a change?

<div slot="answer">

A proof: one input, the result and the wanted result. For example: the bank took 500, the reply was lost, and the retry took 500 again. Without a proof it is a question. A nit or an old bug never blocks.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="github-agent-prs,claude-code-review,claude-code-review-local,codex-github-review,impossiblebench,claude-code-best-practices"></res-list>
