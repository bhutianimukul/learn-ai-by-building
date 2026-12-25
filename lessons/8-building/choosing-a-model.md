---
id: 8-building/choosing-a-model
title: Choosing a model on your own task
build: A harness that runs 20 of your own examples through three candidates and reports quality, cost and latency side by side, and a rule that picks one.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["eval-basics", "token-pricing", "latency-percentile"]
widget: choosing-a-model
sources:
  - Anthropic, Choosing the right model | https://platform.claude.com/docs/en/about-claude/models/choosing-a-model | opened 2026-12-25
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Anthropic, Model IDs and versioning | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions | opened 2026-12-25
  - Anthropic, Model deprecations | https://platform.claude.com/docs/en/about-claude/model-deprecations | opened 2026-12-25
  - Anthropic, Define success criteria and build evaluations | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | opened 2026-12-25
  - Anthropic, Reducing latency | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency | opened 2026-12-25
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-25
  - OpenAI, GPT-6 Luna model page | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-25
  - OpenAI, Model selection | https://developers.openai.com/api/docs/guides/model-selection | opened 2026-12-25
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-25
  - Google, Choosing a model | https://aistudio.google.com/docs/choosing-a-model | opened 2026-12-25
  - Google, Gemini models | https://aistudio.google.com/docs/models | opened 2026-12-25
  - Google, Gemini deprecations | https://aistudio.google.com/docs/deprecations | opened 2026-12-25
  - Kokkodis, Demsyn-Jones, Raghavan, Beyond the Hype: Embeddings vs. Prompting for Multiclass Classification Tasks | https://arxiv.org/abs/2504.04277 | 2025-11-11 (v3)
  - Grab, LLM-powered data classification for data entities at scale | https://engineering.grab.com/llm-powered-data-classification | 2024-07-15
  - Chip Huyen, AI Engineering (O'Reilly Media, 2025), table of contents, chapter 4 | https://github.com/chiphuyen/aie-book/blob/main/ToC.md | opened 2026-12-25
---

Sooner or later someone asks which model your feature should use, and someone answers with a [[leaderboard]]: a public ranking of models, usually by their average score on somebody else's tests. This lesson gives you a better answer and the evidence to defend it in a review. You build a small harness that runs 20 labelled examples of one task through three candidates and prints quality, cost and [[latency]] side by side. Then you write the rule that picks one.

**None of the three candidates is a language model, and no real model was run for any number on this page.** They are small programs that need no API key, so every result is computed in your browser. What you learn here is the method. The same harness works for any model you can call, and [one cell near the end](#/l/8-building/choosing-a-model~point-the-harness-at-a-real-model) runs it on Claude or GPT with your own key.

## Predict

<predict-q id="p-what-decides" kind="choice">

Your team is building a sorter that sends each customer support message to the right queue. Your lead says: "Use the model at the top of the leaderboard. It is the best." That model costs 40 times as much per token as the smallest one from the same vendor. What should decide it?

- The leaderboard: a higher rank means better on every task
- The price list: take the cheapest model
- <span data-correct>Your own messages: run them through each candidate and take the cheapest one that passes</span>
- The release date: take the newest model

<div slot="reveal">

**Your own messages.** A leaderboard averages over tasks that are not yours. A price list says nothing about whether the answers are right. Only a run on your own examples shows both: which candidates are good enough, and what each one costs.

The 40 is real. On 25 December 2026, Claude Opus 5.6 is listed at $4 per million input tokens and Claude Haiku 5.5 at $0.10. For a million support messages a month that is about $1,239 against $31, by this lesson's count of tokens. Whether the difference buys anything is what you are about to measure.

</div>
</predict-q>

## Play

This is what you will build: a decision board. It holds 20 support messages, each with the queue a person chose for it: `billing`, `delivery`, `account` or `other`. Three candidates have sorted all 20. The board applies your limits and names a winner. Four of the messages are in Hinglish: Hindi written in Latin letters and mixed with English.

The three candidates, none of them a language model:

- **rules**: 17 keywords in plain Python. Not a model.
- **bayes**: a small classifier called [[naive Bayes|naive-bayes]]. It learned from 36 labelled lines by counting words. A model, but not a language model.
- **stand-in**: this course's [[stand-in]], a few hundred lines of rules that sit where a call to a hosted model would go. Not a language model. Its token counts are estimates, priced at Claude Haiku 5.5's list price. Its delays are simulated.

<choice-board id="board"></choice-board>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="A common mistake, crossed out: best means top of the leaderboard. The right version: best means the cheapest and fastest candidate that passes your own examples.">
  <text x="12" y="34" font-size="19">best = top of the leaderboard</text>
  <path class="ink no" d="M6 30 L262 22"/>
  <text x="270" y="34" font-size="16" class="soft">no</text>
  <path class="ink" d="M40 48 L40 74 M33 66 L40 76 L47 66"/>
  <text x="12" y="104" font-size="20">best = cheapest + fastest</text>
  <text x="12" y="132" font-size="20">that passes YOUR examples</text>
  <path class="ink hl" d="M10 141 Q130 149 262 140"/>
  <text x="12" y="176" font-size="16" class="soft">found by running them. not by reading.</text>
</svg>
</figure>

Three things to try, in order:

1. Read the **Result** table. **bayes** wins with 15 of 20. Find the reason in each of the other two rows.
2. Drag **quality bar** from 70% to 80%. Now nobody wins. That is a result too.
3. Put the bar back at 70%. Set **Hinglish messages that must pass** to 0. **rules** wins now. It ties with bayes on cost and on speed, and a tie goes to the simpler candidate, which is listed first.

If you want more: press **Claude Opus 5.6 price** to see the stand-in's cost at that model's list price, $1.24 per 1,000 messages in place of $0.03, for the same answers. Or change a label, edit a message, add your own, and press **Run the candidates**. **Reset** brings back the first table.

Now watch the same decision as a flow. It uses whatever the board shows, and stops twice to ask you something.

<flow-player flow="choose-model" input-from="#board" title="Twenty messages, three candidates, one winner"></flow-player>

## The idea

**The best model is the cheapest and fastest one that passes your own examples. You find it by running your examples, not by reading a leaderboard.**

A [[candidate]] is anything that takes your input and returns your output: a keyword rule, a small classifier, a call to a large model. To the harness they all look the same. For each one you measure three things on the same examples.

**1. Quality: how many examples pass, and which ones fail.**

<catch-up id="eval-basics">

In this lesson: the examples are 20 support messages. Each has the queue a person chose. The check is [[exact match|exact-match]]: the candidate's answer must equal that label. The keyword rules pass 14 of 20, a pass rate of 70%. Examples plus a check are called an [[eval]].

</catch-up>

The list of failures matters more than the percentage. "70%" does not tell you that every Hinglish message failed. The list does.

**2. Cost: dollars per 1,000 requests.**

<catch-up id="token-pricing">

In this lesson: one routed message is about 193 tokens in and 23 out for the stand-in. At $0.10 per million tokens in and $0.50 out, all 20 cost $0.00062. That is $0.031 per 1,000 messages.

</catch-up>

**3. Latency: the slowest request in twenty, not the average.** Latency is the time from sending a request to having the whole answer.

<catch-up id="latency-percentile">

In this lesson: the stand-in's 20 simulated calls average 1.01 seconds. Nineteen take 1.2 seconds or less. One takes 5.0 seconds.

</catch-up>

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Twenty calls drawn as dots on a time line. Nineteen dots sit between half a second and 1.2 seconds. One dot sits alone at 5 seconds. The average, 1.0 second, is marked among the nineteen. The limit, 2 seconds, is marked between the group and the lone dot. The lone dot is the one a user remembers.">
  <path class="ink" d="M20 96 L440 96"/>
  <g class="ink"><path d="M62 96 L62 104"/><path d="M104 96 L104 104"/><path d="M188 96 L188 104"/><path d="M440 96 L440 104"/></g>
  <text x="52" y="124" font-size="14" class="soft">0.5</text><text x="98" y="124" font-size="14" class="soft">1</text><text x="182" y="124" font-size="14" class="soft">2</text><text x="424" y="124" font-size="14" class="soft">5 s</text>
  <g class="ink"><circle cx="62" cy="84" r="4"/><circle cx="70" cy="84" r="4"/><circle cx="70" cy="72" r="4"/><circle cx="70" cy="60" r="4"/><circle cx="70" cy="48" r="4"/><circle cx="79" cy="84" r="4"/><circle cx="79" cy="72" r="4"/><circle cx="79" cy="60" r="4"/><circle cx="79" cy="48" r="4"/><circle cx="79" cy="36" r="4"/><circle cx="79" cy="24" r="4"/><circle cx="87" cy="84" r="4"/><circle cx="96" cy="84" r="4"/><circle cx="96" cy="72" r="4"/><circle cx="96" cy="60" r="4"/><circle cx="112" cy="84" r="4"/><circle cx="112" cy="72" r="4"/><circle cx="121" cy="84" r="4"/><circle cx="121" cy="72" r="4"/></g>
  <circle class="ink hl" cx="440" cy="84" r="5"/>
  <path class="ink" d="M188 30 L188 92" stroke-dasharray="4 4"/>
  <text x="196" y="42" font-size="16">limit: 2 s</text>
  <text x="130" y="150" font-size="16" class="soft">average 1.0 s: looks fine</text>
  <text x="330" y="62" font-size="17">this one</text>
  <text x="330" y="150" font-size="16">is a real user</text>
</svg>
</figure>

<predict-q id="p-slowest" kind="choice">

Your limit is "an answer within 2 seconds". The dots are the stand-in's 20 calls. Does it meet the limit?

- Yes: the average is 1.0 second
- <span data-correct>No: one user in twenty waits 5 seconds</span>
- Yes: nineteen of twenty are under 2 seconds, and that is a pass

<div slot="reveal">

**No.** An average hides the slow ones, and the slow ones are the requests people complain about. With real traffic you would report the time that 95 of 100 requests beat, called [[p95]]. With only 20 calls you report the slowest one and say that it is the slowest of twenty.

</div>
</predict-q>

**Then decide, in this order.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A funnel with three stages. First, hard limits: yes or no. Second, the quality bar: enough examples pass. Third, of what is left, the cheapest, then the fastest. One candidate comes out at the bottom.">
  <path class="ink" d="M20 20 L280 20 L236 82 L64 82 Z"/>
  <text x="74" y="46" font-size="18">1. hard limits</text>
  <text x="92" y="68" font-size="15" class="soft">yes or no</text>
  <path class="ink" d="M64 92 L236 92 L204 150 L96 150 Z"/>
  <text x="96" y="116" font-size="18">2. the bar</text>
  <text x="100" y="138" font-size="15" class="soft">enough pass</text>
  <path class="ink hl" d="M96 160 L204 160 L176 208 L124 208 Z"/>
  <text x="112" y="182" font-size="17">3. cheapest</text>
  <text x="118" y="201" font-size="14" class="soft">then fastest</text>
  <path class="ink" d="M150 212 L150 232 M143 224 L150 234 L157 224"/>
  <text x="166" y="234" font-size="17">one winner</text>
</svg>
</figure>

1. **[[Hard limits|hard-limit]].** Things a candidate either can do or cannot: the languages your users write in, the rule about where customer data may go, the latency limit, the [[context window]] your longest input needs. A candidate that fails one is out, whatever its score. A hard limit is not a score, so no score buys it back: a model that passes 20 of 20 and sends customer text where your contract forbids loses to one that passes 15 of 20 on your own servers.
2. **The [[quality bar|quality-bar]].** The pass rate you decided on before you looked at the results.
3. **The cheapest of what is left**, and the fastest if two cost the same. Every candidate over the bar is good enough, so the highest score does not win.

This is how you would pick a database: benchmark your own queries, not the vendor's. It is also a test suite with a gate, like CI. The comparison stops working in three places. A unit test proves its case, while 20 examples only sample your traffic. A real model can answer the same input differently on another run. And a vendor can retire the thing under test, so you keep the harness and run it again.

## Code along

Three cells: score one candidate, run all three, then decide. Each has gaps marked `____`. Replace them and press **Run**. `EXAMPLES` is supplied: 20 dicts with `text`, `label` and `kind`, where `kind` is `plain`, `negation`, `hinglish` or `two issues`. No candidate sees the kind.

### Step 1: score one candidate

Write the keyword rules and the scorer. A message goes to the first queue one of whose keywords it contains.

<py-cell id="s1-score" title="Step 1 · rules_predict and score" uses="llm,model_choice">
<script type="text/x-python" data-part="starter">
KEYWORDS = {
    "billing":  ["refund", "charged", "payment", "invoice", "money", "bill"],
    "delivery": ["parcel", "delivery", "delivered", "courier", "arrived", "tracking"],
    "account":  ["password", "otp", "log in", "sign in", "login"],
}

def rules_predict(text):
    text = text.lower()
    for label, keywords in KEYWORDS.items():
        if any(____ for k in keywords):   # is this one keyword, k, in the text?
            return label
    return "other"

def score(predict, examples):
    failures = []
    for ex in examples:
        got = predict(ex["text"])
        if ____:                          # exact match: anything but the label is a failure
            failures.append({"text": ex["text"], "want": ex["label"], "got": got})
    return {"passed": ____, "total": len(examples), "failures": failures}

result = score(rules_predict, EXAMPLES)
print(f"rules: {result['passed']}/{result['total']} passed")
for f in result["failures"]:
    print(f"  wanted {f['want']:8} got {f['got']:8} {f['text']}")
</script>
<script type="text/x-python" data-part="solution">
KEYWORDS = {
    "billing":  ["refund", "charged", "payment", "invoice", "money", "bill"],
    "delivery": ["parcel", "delivery", "delivered", "courier", "arrived", "tracking"],
    "account":  ["password", "otp", "log in", "sign in", "login"],
}

def rules_predict(text):
    text = text.lower()
    for label, keywords in KEYWORDS.items():
        if any(k in text for k in keywords):   # is this one keyword, k, in the text?
            return label
    return "other"

def score(predict, examples):
    failures = []
    for ex in examples:
        got = predict(ex["text"])
        if got != ex["label"]:                 # exact match: anything but the label is a failure
            failures.append({"text": ex["text"], "want": ex["label"], "got": got})
    return {"passed": len(examples) - len(failures), "total": len(examples), "failures": failures}

result = score(rules_predict, EXAMPLES)
print(f"rules: {result['passed']}/{result['total']} passed")
for f in result["failures"]:
    print(f"  wanted {f['want']:8} got {f['got']:8} {f['text']}")
</script>
<script type="text/x-python" data-part="check">
_mine, KEYWORDS = KEYWORDS, {"zoo": ["lion", "big cat"], "sea": ["whale"]}
try:
    _a, _b, _c, _d = rules_predict("A LION sleeps"), rules_predict("one big cat"), rules_predict("a whale"), rules_predict("zoo")
finally:
    KEYWORDS = _mine
assert _d != "zoo", "rules_predict matched the label's own name. Look for the keyword in the text, not the label: k in text."
assert (_a, _b, _c, _d) != ("zoo", "other", "sea", "other"), "'A LION sleeps' was sorted, but 'one big cat' was not, although 'big cat' is a keyword. A keyword may be two words, so test whether it appears anywhere in the text: k in text. Do not split the text into words."
assert (_a, _b, _c) == ("zoo", "zoo", "sea") and _d == "other", f"With the keywords lion and 'big cat' for zoo and whale for sea, the texts 'A LION sleeps', 'one big cat', 'a whale' and 'zoo' should give zoo, zoo, sea, other. You gave {_a}, {_b}, {_c}, {_d}. The test for one keyword is: k in text (the keyword is somewhere inside the text)."
_ex = [{"text": "a", "label": "x", "kind": "plain"}, {"text": "b", "label": "y", "kind": "plain"}, {"text": "c", "label": "x", "kind": "plain"}]
_r = score(lambda t: "x", _ex)
assert isinstance(_r, dict) and isinstance(_r.get("failures"), list), "score should return a dict with the keys passed, total and failures."
assert len(_r["failures"]) != 2, "A candidate that always answers x was scored on labels x, y, x. Your failures list holds the 2 it got RIGHT. A failure is when the answer differs from the label: got != ex['label']."
assert len(_r["failures"]) == 1 and _r["failures"][0]["text"] == "b", f"A candidate that always answers x, on labels x, y, x, fails only on 'b'. Your failures list is {_r['failures']!r}."
assert _r["passed"] != 1, "passed came out as 1, which is the number of failures. passed is the rest: len(examples) - len(failures)."
assert _r["passed"] != 3, "passed came out as 3, which is every example. Take the failures off: len(examples) - len(failures)."
assert _r["passed"] == 2, f"Two of the three examples pass, so passed should be 2. You returned {_r['passed']!r}. Use len(examples) - len(failures)."
</script>
<div data-hint><code>any(… for k in keywords)</code> asks whether the test is true for at least one keyword. The test for one keyword is <code>k in text</code>. If you see <code>TypeError: 'in &lt;string&gt;' requires string as left operand, not list</code>, you wrote <code>keywords in text</code>: test one keyword, <code>k</code>.</div>
<div data-hint>A failure is an answer that is not the label: <code>got != ex["label"]</code>.</div>
<div data-hint>Everything that did not fail passed: <code>len(examples) - len(failures)</code>.</div>
</py-cell>

14 of 20, and the six failures have a pattern. Two are negation: "I do not want a refund" contains the word `refund`. Four are Hinglish: no keyword is in them at all. A percentage would have hidden both facts.

Rules like these are a [[baseline]]: the simplest thing that could work, measured first, so that every dearer candidate has a number to beat.

### Step 2: the harness

Now the same loop for every candidate, with two more columns. `CANDIDATES` is supplied. Each one has an `answer` function that returns the label and the tokens it used, a `price` per million tokens, and two facts you need in step 3.

`clock` is a function that returns the time in seconds. Here it is a fake clock, as in a unit test: it moves only when the stand-in pretends to cross a network. The delays are invented, and the same on every machine. With a real model you pass a real clock.

<py-cell id="s2-harness" title="Step 2 · run_one" uses="llm,model_choice">
<script type="text/x-python" data-part="starter">
def run_one(candidate, examples, clock):
    failures, dollars, seconds = [], 0.0, []
    for ex in examples:
        start = clock()
        answer = candidate["answer"](ex["text"])       # {"label", "input_tokens", "output_tokens"}
        seconds.append(____)                           # how long this one call took
        dollars += request_cost(candidate["price"], answer["input_tokens"], answer["output_tokens"])
        if answer["label"] != ex["label"]:
            failures.append({"text": ex["text"], "want": ex["label"], "got": answer["label"]})
    return {
        "name": candidate["name"], "total": len(examples), "passed": len(examples) - len(failures),
        "failures": failures, "by_kind": passes_by_kind(examples, failures),
        "cost_per_1000": ____,                         # dollars for 1,000 messages like these
        "slowest_s": ____,                             # the slowest of the twenty
        "mean_s": sum(seconds) / len(seconds),
        "hosted": candidate["hosted"], "context": candidate["context"],
    }

report = [run_one(c, EXAMPLES, CLOCK) for c in CANDIDATES]
show(report)
</script>
<script type="text/x-python" data-part="solution">
def run_one(candidate, examples, clock):
    failures, dollars, seconds = [], 0.0, []
    for ex in examples:
        start = clock()
        answer = candidate["answer"](ex["text"])       # {"label", "input_tokens", "output_tokens"}
        seconds.append(clock() - start)                # how long this one call took
        dollars += request_cost(candidate["price"], answer["input_tokens"], answer["output_tokens"])
        if answer["label"] != ex["label"]:
            failures.append({"text": ex["text"], "want": ex["label"], "got": answer["label"]})
    return {
        "name": candidate["name"], "total": len(examples), "passed": len(examples) - len(failures),
        "failures": failures, "by_kind": passes_by_kind(examples, failures),
        "cost_per_1000": dollars / len(examples) * 1000,   # dollars for 1,000 messages like these
        "slowest_s": max(seconds),                         # the slowest of the twenty
        "mean_s": sum(seconds) / len(seconds),
        "hosted": candidate["hosted"], "context": candidate["context"],
    }

report = [run_one(c, EXAMPLES, CLOCK) for c in CANDIDATES]
show(report)
</script>
<script type="text/x-python" data-part="check">
_clock = FakeClock()
def _fake(text):
    _clock.advance({"a": 1.0, "b": 4.0, "c": 1.0, "d": 2.0}[text])
    return {"label": "x", "input_tokens": 1_000, "output_tokens": 200}
_cand = {"name": "t", "answer": _fake, "price": {"input": 2.0, "output": 10.0}, "hosted": True, "context": 8}
_ex = [{"text": t, "label": l, "kind": "plain"} for t, l in [("a", "x"), ("b", "x"), ("c", "y"), ("d", "x")]]
_r = run_one(_cand, _ex, _clock)
_near = lambda a, b: abs(a - b) < 1e-9
_s, _c = _r["slowest_s"], _r["cost_per_1000"]
assert isinstance(_s, (int, float)) and isinstance(_c, (int, float)), f"slowest_s and cost_per_1000 should be numbers. Yours are {_s!r} and {_c!r}."
assert not _near(_r["mean_s"], 5.0), "Four calls took 1, 4, 1 and 2 seconds, and your times came out as 1, 5, 6 and 8. You stored the clock reading. Store the difference: clock() - start."
assert not _near(_r["mean_s"], -2.0), "Your times are negative. It is clock() - start, the time now minus the time before the call."
assert _near(_r["mean_s"], 2.0), f"Four calls took 1, 4, 1 and 2 seconds, so mean_s should be 2.0. Yours is {_r['mean_s']!r}. Append clock() - start for each call."
assert not _near(_s, 2.0), "slowest_s came out as 2.0. That is the average of 1, 4, 1 and 2, and also the last call. The slowest call took 4 seconds: max(seconds)."
assert not _near(_s, 8.0), "slowest_s came out as 8.0, the total of all four calls. You want the single slowest one: max(seconds)."
assert _near(_s, 4.0), f"The four calls took 1, 4, 1 and 2 seconds, so slowest_s should be 4.0. Yours is {_s!r}. Use max(seconds)."
assert not _near(_c, 0.016), "cost_per_1000 came out as $0.016. That is the cost of these 4 requests. Divide by the number of examples, then multiply by 1000."
assert not _near(_c, 16.0), "cost_per_1000 came out as $16. You multiplied the cost of all 4 requests by 1000. Divide by len(examples) first: one request costs $0.004, so 1,000 cost $4."
assert not _near(_c, 0.004), "cost_per_1000 came out as $0.004. That is one request. Multiply by 1000."
assert _near(_c, 4.0), f"Each request costs $0.004 (1,000 tokens in at $2 and 200 out at $10 per million), so 1,000 of them cost $4. Yours is {_c!r}. Use dollars / len(examples) * 1000."
</script>
<div data-hint>The clock was read into <code>start</code> before the call. Read it again after, and subtract: <code>clock() - start</code>.</div>
<div data-hint><code>dollars</code> is the cost of all the examples together. One request costs <code>dollars / len(examples)</code>. A thousand cost 1000 times that.</div>
<div data-hint>The slowest of a list of times is <code>max(seconds)</code>.</div>
</py-cell>

Read the table. Only the stand-in costs anything: $0.031 per 1,000 messages, from estimated token counts at a hosted model's price. Only the stand-in waits: about 1 second on average and 5 seconds at worst, both simulated. The other two show 0.00 because the fake clock does not count your own processor's time, which is tiny next to a network call.

A zero in the cost column means no API bill. It does not mean free: rules need someone to maintain them, and a classifier needs labelled data and retraining.

### Step 3: decide

The decision is a function, so that anyone can rerun it and nobody argues from memory. `why_out` lists the hard limits a row fails. `decide` applies them, then the bar, then takes the cheapest.

<py-cell id="s3-decide" title="Step 3 · decide" uses="llm,model_choice" needs="s2-harness">
<script type="text/x-python" data-part="starter">
LIMITS = {"data_may_leave": True, "min_hinglish": 3, "max_slowest_s": 2.0, "needs_context": 2_000}

def why_out(row, limits):
    reasons = []
    if row["hosted"] and not limits["data_may_leave"]:
        reasons.append("sends data outside")
    if row["by_kind"]["hinglish"][0] < limits["min_hinglish"]:
        reasons.append("fails Hinglish")
    if ____:                                               # the latency limit
        reasons.append("too slow")
    if row["context"] is not None and row["context"] < limits["needs_context"]:
        reasons.append("context too small")
    return reasons

def decide(report, limits, bar):
    out = {row["name"]: why_out(row, limits) for row in report}          # 1. hard limits
    for row in report:
        if not out[row["name"]] and ____:                                # 2. the quality bar
            out[row["name"]] = [f"below the bar: {row['passed']}/{row['total']}"]
    left = [row for row in report if not out[row["name"]]]
    winner = min(left, key=lambda row: ____) if left else None           # 3. cheapest, then fastest
    return (winner["name"] if winner else None), out

winner, out = decide(report, LIMITS, bar=0.70)
for name, reasons in out.items():
    print(f"{name:10}", "out: " + ", ".join(reasons) if reasons else "still in")
print("winner:", winner)
</script>
<script type="text/x-python" data-part="solution">
LIMITS = {"data_may_leave": True, "min_hinglish": 3, "max_slowest_s": 2.0, "needs_context": 2_000}

def why_out(row, limits):
    reasons = []
    if row["hosted"] and not limits["data_may_leave"]:
        reasons.append("sends data outside")
    if row["by_kind"]["hinglish"][0] < limits["min_hinglish"]:
        reasons.append("fails Hinglish")
    if row["slowest_s"] > limits["max_slowest_s"]:         # the latency limit
        reasons.append("too slow")
    if row["context"] is not None and row["context"] < limits["needs_context"]:
        reasons.append("context too small")
    return reasons

def decide(report, limits, bar):
    out = {row["name"]: why_out(row, limits) for row in report}          # 1. hard limits
    for row in report:
        if not out[row["name"]] and row["passed"] / row["total"] < bar:  # 2. the quality bar
            out[row["name"]] = [f"below the bar: {row['passed']}/{row['total']}"]
    left = [row for row in report if not out[row["name"]]]
    winner = min(left, key=lambda row: (row["cost_per_1000"], row["slowest_s"])) if left else None   # 3. cheapest, then fastest
    return (winner["name"] if winner else None), out

winner, out = decide(report, LIMITS, bar=0.70)
for name, reasons in out.items():
    print(f"{name:10}", "out: " + ", ".join(reasons) if reasons else "still in")
print("winner:", winner)
</script>
<script type="text/x-python" data-part="check">
def _row(name, passed, cost, slowest, mean=0.5, hinglish=4, hosted=False, context=None):
    return {"name": name, "total": 20, "passed": passed, "failures": [], "by_kind": {"hinglish": [hinglish, 4]},
            "cost_per_1000": cost, "slowest_s": slowest, "mean_s": mean, "hosted": hosted, "context": context}
_lim = {"data_may_leave": True, "min_hinglish": 3, "max_slowest_s": 2.0, "needs_context": 2_000}
_slow = _row("slow", 20, 1.0, 5.0, mean=1.0)
assert why_out(_slow, _lim) != [], "A row whose slowest call took 5.0 s passed a limit of 2.0 s. A row is out when row['slowest_s'] > limits['max_slowest_s']. If you compared mean_s, that is the average, and it hides the slow call."
assert why_out(_slow, _lim) == ["too slow"], f"A row that only breaks the latency limit should give ['too slow']. You returned {why_out(_slow, _lim)!r}."
assert why_out(_row("edge", 20, 1.0, 2.0), _lim) == [], "A row whose slowest call took exactly 2.0 s was put out by a limit of 2.0 s. The limit is the most that is allowed: out only if slowest_s > max_slowest_s."
assert why_out(_slow, {**_lim, "max_slowest_s": 6.0}) == [], "With the limit raised to 6.0 s, a row whose slowest call took 5.0 s should stay in. Read the limit from limits['max_slowest_s'], not from a fixed number."
assert why_out(_row("quick", 20, 1.0, 0.4), _lim) == [], f"A row with slowest_s 0.4 against a limit of 2.0 was put out: {why_out(_row('quick', 20, 1.0, 0.4), _lim)!r}. The test is row['slowest_s'] > limits['max_slowest_s']."
_rep = [_row("dear", 20, 9.0, 1.8), _row("cheap", 15, 0.5, 1.5), _row("weak", 13, 0.1, 0.2), _row("outside", 20, 0.0, 0.1, hinglish=0)]
_w, _o = decide(_rep, _lim, 0.70)
assert _w != "outside", "The winner failed a hard limit (0 of 4 Hinglish messages). Do not change the line that builds `left`: it keeps only rows with no reasons."
assert _w != "weak", "The winner passed 13 of 20, below the bar of 0.70. A row is out when row['passed'] / row['total'] < bar."
assert _w != "dear", "You picked the dearest row that is left. Every row that clears the bar is good enough, so take the cheapest of them: key=lambda row: (row['cost_per_1000'], row['slowest_s'])."
assert _w == "cheap", f"Of four rows, one fails Hinglish, one is below the bar, and of the other two 'cheap' costs less. The winner should be 'cheap'. You returned {_w!r}."
assert _o["weak"] == ["below the bar: 13/20"], f"The row 'weak' passed 13/20 against a bar of 0.70, so its reason should be 'below the bar: 13/20'. Yours is {_o['weak']!r}."
_w2, _o2 = decide([_row("a", 14, 1.0, 1.0), _row("b", 13, 0.1, 1.0)], _lim, 0.70)
assert _w2 == "a" and _o2["a"] == [], "A row that passes 14 of 20 meets a bar of 0.70 exactly, and must stay in. Use < bar, not <= bar."
_w5, _ = decide([_row("good-cheap", 19, 0.5, 1.0), _row("worse-dear", 15, 2.0, 1.0)], _lim, 0.70)
assert _w5 == "good-cheap", f"Of a row at $0.50 and a row at $2.00, both over the bar, the cheaper one wins. You returned {_w5!r}. Sort by cost, not by passes: (row['cost_per_1000'], row['slowest_s'])."
_w3, _ = decide([_row("slower", 18, 1.0, 1.8), _row("faster", 15, 1.0, 0.6)], _lim, 0.70)
assert _w3 == "faster", f"Two rows cost the same, so the faster one wins. You returned {_w3!r}. The key is a pair: (row['cost_per_1000'], row['slowest_s'])."
_w4, _ = decide([_row("fast-dear", 16, 3.0, 0.3), _row("slow-cheap", 16, 1.0, 1.5)], _lim, 0.70)
assert _w4 == "slow-cheap", f"Cost comes first and speed only breaks a tie. Of a row at $3.00 with 0.3 s and a row at $1.00 with 1.5 s, the second wins. You returned {_w4!r}. The key is (row['cost_per_1000'], row['slowest_s']), in that order."
assert decide([_row("x", 10, 1.0, 1.0)], _lim, 0.70)[0] is None, "When no row is left, the winner is None."
</script>
<div data-hint>Each limit is one comparison between a column of the row and an entry of <code>limits</code>. For latency: <code>row["slowest_s"] &gt; limits["max_slowest_s"]</code>.</div>
<div data-hint>The pass rate is <code>row["passed"] / row["total"]</code>. A row is out when that is below <code>bar</code>.</div>
<div data-hint><code>min</code> can sort by two things at once if the key is a pair. Python compares the first items, and the second only on a tie: <code>(row["cost_per_1000"], row["slowest_s"])</code>.</div>
</py-cell>

**bayes** wins. The rules are out because 0 of 4 Hinglish messages passed. The stand-in is out twice: Hinglish, and a slowest call of 5 seconds against a limit of 2.

Now set `bar=0.80` near the end of the cell and run again. The winner is `None`. No candidate is good enough, and the function says so instead of picking the least bad one.

On a tie, `min` keeps the first of equals. That is why rules beat bayes on the board when the Hinglish limit was 0: list the simplest candidate first.

Every failure counted the same here. When a billing message in the wrong queue costs more than any other, the order of the candidates can change: see [When one mistake costs more than another](#/l/8-building/choosing-a-model~when-one-mistake-costs-more-than-another) in Go deeper. Building the example set is the job of [Your first eval](#/l/8-building/first-eval).

## Break it

<break-it id="b1">

**Experiment 1: an average that hides a total failure.** You have seen it once: the rules pass 70% overall and 0 of the 4 Hinglish messages. Now look at the winner. bayes has the best score, 75%. Each example has a `kind`. The cell splits every candidate's passes by kind.

<predict-q id="b1-p" kind="choice">

bayes passes 15 of 20 overall. Four of the messages name two problems at once. How many of those 4 does bayes pass?

- 4: it is the best of the three
- 3: about 75% of them, like everything else
- <span data-correct>1</span>

</predict-q>

<py-cell id="b1-cell" uses="llm,model_choice" needs="s2-harness">
<script type="text/x-python" data-part="starter">
print(f"{'':10}" + "".join(f"{kind:>12}" for kind in KINDS) + f"{'all':>8}")
for row in report:
    cells = "".join(f"{row['by_kind'][kind][0]:>9}/{row['by_kind'][kind][1]:<2}" for kind in KINDS)
    print(f"{row['name']:10}{cells}{row['passed']:>5}/{row['total']}")
</script>
</py-cell>

<div slot="why">

**1 of 4.** The best candidate on the board gets three of four wrong when a message has two problems in it. It passes 4 of 4 on Hinglish, because its training lines included some. The rules are the reverse: perfect on plain messages, 8 of 8, and 0 of 4 on Hinglish.

"70%" and "75%" are averages over rows like these. If a third of your customers write Hinglish, a third of your customers get a sorter that failed all four times it was tried. Every candidate has a weak row somewhere.

A public leaderboard is usually this average taken one step further: over many tasks, none of them yours. A model can sit at the top and still score 0 of 4 on the one kind of input your product depends on. So split your results by the groups you care about, and turn the ones you cannot lose into hard limits, as `min_hinglish` does.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: five points is one message.** bayes 75%, rules 70%. That sounds like a lead. The cell rewords one billing message, number 2, without changing what the customer wants.

<predict-q id="b2-p" kind="number" answer="1">

There are 20 examples. bayes passes 75% and the rules pass 70%. How many messages is that difference?

</predict-q>

<py-cell id="b2-cell" uses="llm,model_choice" needs="s1-score">
<script type="text/x-python" data-part="starter">
reworded = [dict(ex) for ex in EXAMPLES]
print("before:", reworded[1]["text"])
reworded[1]["text"] = "Is my invoice sent to the email on my account?"     # still a billing question
print("after: ", reworded[1]["text"])

for name, predict in [("rules", rules_predict), ("bayes", bayes_predict)]:
    before, after = score(predict, EXAMPLES), score(predict, reworded)
    print(f"{name:6} {before['passed']}/20 -> {after['passed']}/20")
</script>
</py-cell>

<div slot="why">

**One message.** 15 against 14. After one rewording it is 14 against 14. bayes saw the words `email` and `account` and sent an invoice question to the account queue.

With 20 examples, each one is worth five points. Twenty examples can tell you that a candidate fails badly, as in experiment 1. They cannot rank two candidates that are one or two messages apart. Say it that way in the review: "these two are tied on our examples, so we take the cheaper."

How many examples you need before a gap means something is worked out in [Sample size and confidence](#/l/11-evals/sample-size-and-confidence).

</div>
</break-it>

## In real models

Model names and prices change every few months. These things do not:

- **The procedure outlasts every model.** Your examples, a check, a table of quality, cost and tail latency, hard limits first, then the cheapest that clears the bar. When a new model ships you add a row.
- **A vendor's advice is a place to start testing.** All three vendors below say to test on your own inputs.
- **A "model" is one setting among several.** Many current models take an effort or thinking-level setting that trades quality for speed and cost. Each setting is another candidate, and another row.
- **A model ID is a dependency with an end date.** Vendors retire models on a published schedule. Pin an exact ID, keep the harness, and run it again when a notice arrives.
- **A candidate need not be a large model.** A rule, a small classifier or a small model can win a narrow task. [When not to use an LLM](#/l/8-building/when-not-to-use-an-llm) is the next lesson.

### What the vendors say today

<right-now checked="2026-12-25">

**How each vendor says to choose among its own models.** <claim-tag kind="documented"></claim-tag>

- **Anthropic** describes two routes. Start small: "For many applications, starting with a faster, more cost-effective model such as Claude Haiku 5.5 can be the optimal approach", then "Upgrade only if necessary for specific capability gaps." Or start strong for complex tasks, then "try a lower effort level or a more efficient model". The same page also says "Most workloads start with Claude Opus 5.6" and "Tuning effort often works better than switching models." On how to decide: "Create benchmark tests specific to your use case. Having a good evaluation set is the most important step in the process."
- **OpenAI**: "For most API workflows, start with GPT-6.2 Sol at medium reasoning effort." Then: "The best way to find the right model for your workflow is to experiment with different models and reasoning settings to see what works", and "experiment using the same inputs to compare results and keep the lightest setting that meets your quality bar." OpenAI's models page gives another starting point: "If you're not sure where to start, use GPT-6.3 Astra".
- **Google**: "Pick a Gemini model by matching its reasoning depth, response speed, and token price to your task." And: "Before switching to a larger or smaller model, tune `thinking_level`", then "pick the lowest `thinking_level` that passes your quality bar." For this lesson's kind of task, the same page's table names a purpose-built model, `gemini-decision-2`, in the row "Classification, routing, and scoring".

Two of the three use the words "quality bar". None of the pages tells you to choose from a public ranking.

**The current families, from largest to smallest.** <claim-tag kind="documented"></claim-tag> Prices for most of them are in [Tokens and cost](#/l/0-start/tokens-and-cost~prices-today). That table has no row for Gemini Neon or Gemini 3.5 Flash-Lite.

| Vendor | Models, in the vendor's own order | The vendor's speed label |
|---|---|---|
| Anthropic | Claude Fable 5.2, Claude Opus 5.6, Claude Sonnet 5.6, Claude Haiku 5.5 | Moderate, Moderate, Fast, Fastest |
| OpenAI | GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna | none on the page opened |
| Google | Gemini Carbon, Gemini Neon, Gemini Helium, Gemini 3.5 Flash-Lite | Deliberate, Moderate, Fast, Fastest |

Anthropic's page adds that its labels are "Relative to the current lineup. Actual latency depends on prompt length, output length, and thinking effort." None of the three tables gives a time in seconds. You measure that yourself.

**Names and pinning.** <claim-tag kind="documented"></claim-tag>

- Anthropic: "Each Claude model ID identifies a pinned version of the model." and "Anthropic does not update the weights or configuration of an existing model ID. When an updated version is available, it ships under a new model ID." With one caution: "Model weights are fixed for a given ID, but the serving infrastructure around the model can change over time."
- Google names four kinds of version. Stable: "Stable models usually don't change. Most production apps should use a specific stable model." Latest, such as `gemini-flash-latest`: "This alias will get hot-swapped with every new release of a specific model variation. A 2-week notice will be provided through email before the version behind latest is changed."
- OpenAI's page for `gpt-6-luna` says snapshots let you "lock in a specific version of the model so that performance and behavior remain consistent", and lists `gpt-6-luna` as the one snapshot.

**How much notice before a model is switched off.** <claim-tag kind="documented"></claim-tag>

- Anthropic: "For publicly released models, Anthropic gives at least 60 days’ notice before retirement." After that, "requests to it fail". Example: `claude-opus-4-5-20251101` was deprecated on 23 November 2026 and retires on 22 January 2027.
- OpenAI: "Generally available models: At least 6 months.", with the condition "Unless safety or compliance concerns require a faster timeline". Specialised variants and image models get 3 months. Preview models "may be retired with much shorter notice, such as 2 weeks."
- Google gives no fixed period for stable models on the page opened: "We will communicate the exact shutdown date to users with advance notice". Preview models "will be deprecated with at least 2 weeks notice." A retired model ID does not always fail. From 15 December 2026, "API requests to gemini-4-argon from existing projects automatically route to gemini-4-carbon at Gemini Carbon rates."

That last line is worth reading twice. The ID in your code stays the same, and a different model answers. Google lists the same rates for both, but says Carbon can spend more thinking tokens, so a request can cost more.

Sources: [Anthropic: choosing the right model](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) · [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [Anthropic: model IDs and versioning](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions) · [Anthropic: model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations) · [OpenAI: models](https://developers.openai.com/api/docs/models) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [OpenAI: model selection](https://developers.openai.com/api/docs/guides/model-selection) · [OpenAI: deprecations](https://developers.openai.com/api/docs/deprecations) · [Google: choosing a model](https://aistudio.google.com/docs/choosing-a-model) · [Google: Gemini models](https://aistudio.google.com/docs/models) · [Google: Gemini deprecations](https://aistudio.google.com/docs/deprecations)

</right-now>

### Point the harness at a real model

This cell is the same loop with two changes. The answer comes from `chat()`, which calls Claude or GPT if you add a key, and the stand-in if you do not. The clock is the real one, `time.perf_counter`.

<right-now checked="2026-12-25">

**What this cell costs with a key.** It makes 20 requests to the cheapest current model of your provider, `claude-haiku-5-5` or `gpt-6-luna`. Both are listed at $0.10 per million input tokens and $0.50 per million output tokens. Each request is a short message plus three tool descriptions, and may write at most 1,024 output tokens, thinking included. Allowing 1,500 input tokens a request, one run costs at most about $0.014, and usually far less. It is the only cell in this lesson that can spend money.

Sources: [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [OpenAI: models](https://developers.openai.com/api/docs/models)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-real" title="The same twenty, through chat()" uses="model_choice" llm>
<script type="text/x-python" data-part="starter">
import time

def real_answer(text):
    try:
        reply = chat([{"role": "user", "content": text}], system=SYSTEM, tools=TOOLS)
    except LLMError as e:                      # a failed call is a failed example, not a crash
        return {"label": f"error: {e.kind}", "input_tokens": 0, "output_tokens": 0, "model": "none"}
    if reply["stop_reason"] in ("max_tokens", "refusal"):      # cut off or refused: no answer, so not "other"
        return {"label": f"none: {reply['stop_reason']}", **reply["usage"], "model": reply["model"]}
    return {"label": label_from(reply), **reply["usage"], "model": reply["model"]}

failures, dollars, seconds = [], 0.0, []
for ex in EXAMPLES:                            # 20 requests, never more
    start = time.perf_counter()
    answer = real_answer(ex["text"])
    seconds.append(time.perf_counter() - start)
    dollars += request_cost(HOSTED_PRICE, answer["input_tokens"], answer["output_tokens"])
    if answer["label"] != ex["label"]:
        failures.append((ex["label"], answer["label"], ex["text"]))

print("answered by:", answer["model"])
print(f"passed {len(EXAMPLES) - len(failures)}/{len(EXAMPLES)}   ${dollars / len(EXAMPLES) * 1000:.4f} per 1,000")
print(f"slowest {max(seconds):.3f} s   mean {sum(seconds) / len(seconds):.3f} s   (measured on this machine, this minute)")
for want, got, text in failures:
    print(f"  wanted {want:8} got {got:8} {text}")
</script>
</py-cell>

Without a key the line under the cell says the stand-in answered. You get its 12 of 20 again, and times far below anything a network call takes, because nothing crossed a network.

With a key, the row is a real model, and the lesson cannot tell you what it will say. Read three things. Which examples fail, and whether they are the same ones. The slowest time, which will differ on every run: treat one run as a rough reading, not a measurement. And the cost, which now comes from the provider's own token counts and includes any thinking the model did.

### Two companies, one kind of task, opposite choices

Both companies had to sort things into categories. Read the first problem and write what you would compare before you open the answer.

<wild-card id="thumbtack-embeddings-beat-prompting" ask></wild-card>

<wild-card id="grab-llm-replaced-regex"></wild-card>

One team had tens of thousands of labelled requests and found that a small trained classifier beat prompting GPT-4o mini with no examples. The other had rules that misfired, and says that training its own classifier would have needed a data science team and hand-labelled data, so a prompted model was the cheap way out. Neither result transfers to you. What transfers is where they looked: at their own task and their own data. Thumbtack reports numbers side by side. Grab's post reports only how its chosen model did.

### What to bring to the review

1. The examples: where they came from, who labelled them, and the labelling policy in two lines.
2. The table: every candidate, with passes, cost per 1,000 and the slowest latency. Include a baseline that is not a large model.
3. The failures of each candidate, listed and grouped, not only counted.
4. The hard limits and the bar, written down before the run.
5. The pick, the reason each other candidate is out, and the date you will run it again.

If the argument in the room is "use the top model for everything", make that model one row of the table. If it is the only row that clears your limits and your bar, it wins, and now you can show why. If a row at a fortieth of the price clears them too, you can show that instead.

## Go deeper

### When one mistake costs more than another

In Code along every failure counted the same. In a real queue they do not. Suppose a billing message in the wrong queue costs $0.50, because a customer who was charged twice waits a day and writes again. Any other message in the wrong queue costs $0.10. Both figures are invented for this exercise.

<py-cell id="s4-mistakes" title="Exercise · mistakes_per_1000" uses="llm,model_choice" needs="s2-harness">
<script type="text/x-python" data-part="starter">
MISTAKE_COST = {"billing": 0.50, "delivery": 0.10, "account": 0.10, "other": 0.10}    # dollars, invented

def mistakes_per_1000(row, cost_of):
    dollars = sum(____ for f in row["failures"])      # a miss costs what the message really was
    return dollars / row["total"] * 1000

for row in report:
    wrong = mistakes_per_1000(row, MISTAKE_COST)
    total = ____                                      # the API bill and the mistakes, per 1,000 messages
    print(f"{row['name']:10} {row['passed']}/{row['total']}   api ${row['cost_per_1000']:.2f}   mistakes ${wrong:.2f}   total ${total:.2f}")
</script>
<script type="text/x-python" data-part="solution">
MISTAKE_COST = {"billing": 0.50, "delivery": 0.10, "account": 0.10, "other": 0.10}    # dollars, invented

def mistakes_per_1000(row, cost_of):
    dollars = sum(cost_of[f["want"]] for f in row["failures"])      # a miss costs what the message really was
    return dollars / row["total"] * 1000

for row in report:
    wrong = mistakes_per_1000(row, MISTAKE_COST)
    total = row["cost_per_1000"] + wrong              # the API bill and the mistakes, per 1,000 messages
    print(f"{row['name']:10} {row['passed']}/{row['total']}   api ${row['cost_per_1000']:.2f}   mistakes ${wrong:.2f}   total ${total:.2f}")
</script>
<script type="text/x-python" data-part="check">
_cost = {"billing": 0.50, "delivery": 0.10, "account": 0.10, "other": 0.10}
_r = {"total": 20, "failures": [{"text": "a", "want": "billing", "got": "other"}, {"text": "b", "want": "delivery", "got": "billing"},
                                {"text": "c", "want": "billing", "got": "account"}]}
_m = mistakes_per_1000(_r, _cost)
_near = lambda a, b: abs(a - b) < 1e-9
assert isinstance(_m, (int, float)), f"mistakes_per_1000 should return a number of dollars. You returned {_m!r}."
assert not _near(_m, 35.0), "You priced each miss by the queue the candidate CHOSE (f['got']). The damage depends on what the message really was: cost_of[f['want']]."
assert not _near(_m, 15.0), "Every miss was charged $0.10. Two of the three missed messages were billing messages, which cost $0.50 each: cost_of[f['want']]."
assert not _near(_m, 75.0), "Every miss was charged $0.50. Only billing messages cost that much. Look the price up by the true label: cost_of[f['want']]."
assert _near(_m, 55.0), f"Three misses whose true labels are billing, delivery, billing cost 0.50 + 0.10 + 0.50 = $1.10 per 20 messages, which is $55 per 1,000. You returned {_m!r}."
_last = report[-1]
_want = _last["cost_per_1000"] + mistakes_per_1000(_last, MISTAKE_COST)
assert not _near(total, mistakes_per_1000(_last, MISTAKE_COST)) or _last["cost_per_1000"] == 0, "total leaves out the API bill. Add the two: row['cost_per_1000'] + wrong."
assert _near(total, _want), f"total should be the API bill plus the mistakes. For the last row that is {_want:.2f}. Yours is {total!r}. Use row['cost_per_1000'] + wrong."
</script>
<div data-hint>Each failure <code>f</code> has the true label in <code>f["want"]</code>. Its price is <code>cost_of[f["want"]]</code>. If you see <code>TypeError: cannot use 'dict' as a dict key</code>, you wrote <code>cost_of[f]</code>: <code>f</code> is the whole failure, not its label.</div>
<div data-hint>Both numbers are already dollars per 1,000 messages. Add them: <code>row["cost_per_1000"] + wrong</code>.</div>
</py-cell>

**The order changed.** bayes passes one more example than the rules, and its mistakes cost more: $65 per 1,000 messages against $50. Two of its five misses are billing messages. The rules miss one.

**The sizes are far apart.** The API bill is $0.03 per 1,000 messages. The mistakes are $50 to $120. At Claude Opus 5.6's list price the same tokens would cost $1.24. A model at that price that removed one billing miss in twenty would save $25 per 1,000, twenty times what it costs. One that removed none would be $1.24 wasted. Only your failure list can tell you which.

So when mistakes have prices, the bar becomes a budget: the most you accept in mistakes per 1,000 requests. The order of the decision stays the same.

[Tokens and cost](#/l/0-start/tokens-and-cost~price-per-token-against-price-per-task) compares models on the cost of one successful task, where a failed attempt is tried again. Trying again buys nothing from a sorter that gives the same answer every time, so here a wrong answer is priced as a mistake instead.

### How the small classifier learns

The bayes candidate is the only one of the three that was trained. Its whole training is counting. For each label it counts how often each word appears in that label's training lines. To score a new message for a label it multiplies:

- the share of training lines that have this label, and
- for each word of the message, the share of that label's words that are this word.

Then it picks the label with the largest product. The word "naive" is for the assumption that words appear independently of each other, which is false and works anyway.

Two practical changes turn that into code.

1. **Add logs instead of multiplying.** Twenty small fractions multiplied together underflow to zero. The log of a product is the sum of the logs, and the largest sum is still the largest product.
2. **Add 1 to every count.** A word never seen under a label would have a share of 0, and one zero wipes out the whole product. So every count gets 1 added, and the denominator gets the size of the vocabulary added, to keep the shares summing to 1. This is called smoothing.

```
score(label) = log(lines with this label / all lines)
             + for each known word:  log((count of word under label + 1) / (words under label + vocabulary size))
```

A word that is in no training line at all is skipped. It says nothing about any label.

By hand, for the message bayes gets wrong, "I need the tracking link for my order." There are 36 training lines, 10 each for billing and delivery, so the first term is the same for both: log(10 ÷ 36). The vocabulary has 132 words. Billing's lines hold 62 words and delivery's 52. Every word of the message is in the vocabulary, so none is skipped.

| word | count under billing | count under delivery |
|---|---|---|
| i | 2 | 0 |
| need | 1 | 0 |
| the | 2 | 1 |
| tracking | 0 | 1 |
| link | 0 | 0 |
| for | 2 | 1 |
| my | 5 | 4 |
| order | 2 | 2 |

`link` is in the vocabulary only because of an account line, "reset link is not working". Its count is 0 under both labels here, and smoothing turns that into 1 ÷ 194 for billing and 1 ÷ 184 for delivery. `tracking` votes for delivery. `i`, `need`, `the` and `for` outvote it, because the billing lines happen to contain them more often. The classifier learned that people who write "I need" are asking for money. That is a fact about 36 lines, not about customers.

<py-cell id="d1-bayes" title="Exercise · score one label" uses="llm,model_choice">
<script type="text/x-python" data-part="starter">
import math

def label_score(model, text, label):
    seen = model.counts[label]                 # {word: count} for this label
    n = sum(seen.values())                     # how many words this label's lines hold
    score = math.log(____)                     # the share of training lines with this label
    for w in words(text):
        if w in model.vocab:
            score += math.log(____)            # the smoothed share of this word under this label
    return score

text = "I need the tracking link for my order."
for label in ["billing", "delivery"]:
    print(f"{label:9} {label_score(BAYES, text, label):.2f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def label_score(model, text, label):
    seen = model.counts[label]                 # {word: count} for this label
    n = sum(seen.values())                     # how many words this label's lines hold
    score = math.log(model.lines[label] / model.total)     # the share of training lines with this label
    for w in words(text):
        if w in model.vocab:
            score += math.log((seen.get(w, 0) + 1) / (n + len(model.vocab)))   # the smoothed share of this word under this label
    return score

text = "I need the tracking link for my order."
for label in ["billing", "delivery"]:
    print(f"{label:9} {label_score(BAYES, text, label):.2f}")
</script>
<script type="text/x-python" data-part="check">
_t = "I need the tracking link for my order."
try:
    _b = label_score(BAYES, _t, "billing")
except KeyError as _e:
    raise AssertionError(f"KeyError {_e}: a word that this label has never seen is not in `seen`. Read it with seen.get(w, 0), which gives 0 instead of an error.")
except ValueError:
    raise AssertionError("math.log was given 0. A word never seen under this label has count 0, so add 1 to every count: (seen.get(w, 0) + 1) / (n + len(model.vocab)).")
_want = BAYES.scores(_t)
assert isinstance(_b, float), f"label_score should return a number. You returned {_b!r}."
assert abs(_b - (_want["billing"] - math.log(10 / 36))) > 1e-6, "The score is missing its first term: math.log(model.lines[label] / model.total)."
assert abs(_b - _want["billing"]) < 1e-9, f"For billing the score should be {_want['billing']:.2f}. You returned {_b:.2f}. The word term is (seen.get(w, 0) + 1) / (n + len(model.vocab)), and the first term is model.lines[label] / model.total."
assert abs(label_score(BAYES, _t, "delivery") - _want["delivery"]) < 1e-9, f"For delivery the score should be {_want['delivery']:.2f}. You returned {label_score(BAYES, _t, 'delivery'):.2f}."
assert abs(label_score(BAYES, "zzz qqq", "other") - math.log(6 / 36)) < 1e-9, "A text made only of unknown words should score exactly the first term, log(6/36) for the label 'other'."
</script>
<div data-hint>The first term: <code>model.lines[label] / model.total</code>. For billing that is 10 / 36.</div>
<div data-hint>If you see <code>KeyError: 'tracking'</code>, the word is not in this label's counts: read it with <code>seen.get(w, 0)</code>, which gives 0. If you see <code>ValueError: expected a positive input</code>, you took the log of 0: that is what the + 1 prevents.</div>
<div data-hint>The word term: <code>(seen.get(w, 0) + 1) / (n + len(model.vocab))</code>.</div>
</py-cell>

Billing scores −36.54 and delivery −38.21. The larger one, billing, wins, and it is the wrong queue.

### More training data, and the failure it causes

The classifier fails three of the four two-issue messages. The obvious fix is three more training lines of that kind.

<py-cell id="d2-more" title="Three more training lines" uses="llm,model_choice" needs="s1-score">
<script type="text/x-python" data-part="starter">
MORE = [
    ("charged twice and also cannot log in", "billing"),
    ("cannot sign in and my refund is missing", "billing"),
    ("the parcel is late and the app logs me out", "delivery"),
]
bigger = NaiveBayes(TRAIN + MORE)

before, after = score(bayes_predict, EXAMPLES), score(bigger.predict, EXAMPLES)
print(f"before: {before['passed']}/20    after: {after['passed']}/20")
old, new = {f["text"] for f in before["failures"]}, {f["text"] for f in after["failures"]}
for text in sorted(old - new):
    print("  fixed: ", text)
for text in sorted(new - old):
    print("  BROKEN:", text)
</script>
</py-cell>

15 becomes 16. That looks like a small, clean gain. The lists say otherwise: four messages were fixed and three that used to pass now fail. Two of the three new failures are billing messages, the expensive kind in the first section of Go deeper. Three extra lines were enough to shift the counts for words they share with other messages.

This is a regression, and a total hides it. When you compare two versions of a candidate, compare the sets of failures. It also shows why the 20 examples must not be used as training data: the three lines above are close copies of test messages, which is how a candidate learns the test and nothing else.

### Two candidates in a row

A candidate can be built from candidates. The rules answer `other` when no keyword matches. That is also the moment they know nothing. So ask the classifier only then.

<py-cell id="d3-cascade" title="Rules first, then the classifier" uses="llm,model_choice" needs="s1-score">
<script type="text/x-python" data-part="starter">
def cascade_predict(text):
    first = rules_predict(text)
    return first if first != "other" else bayes_predict(text)     # ask the second only when the first has no answer

for name, predict in [("rules", rules_predict), ("bayes", bayes_predict), ("cascade", cascade_predict)]:
    result = score(predict, EXAMPLES)
    print(f"{name:8} {result['passed']}/20")
for f in score(cascade_predict, EXAMPLES)["failures"]:
    print(f"  wanted {f['want']:8} got {f['got']:8} {f['text']}")
</script>
</py-cell>

18 of 20, better than either part. The rules handle what they are sure of, the classifier takes the Hinglish messages, and the only failures left are the two negations that fool the keywords.

The same shape is used with large models: a cheap candidate first, a dear one only when the cheap one cannot answer. It depends on the first candidate knowing when it does not know. The rules do, in one narrow way. A large model usually does not say. Anthropic's guide calls the pattern "Multimodel strategies" that "pair a lower-cost model with a frontier model so that most tokens are billed at the lower rate". [Routing between cheap and strong models](#/l/12-production/routing-cheap-and-strong) builds one.

### The slowest of twenty is not p95

A percentile is a rank. Sort the times. The 95th percentile, p95, is the time that 95% of requests are at or under. The usual simple rule is "nearest rank": for `n` values, take the value at position `ceil(p ÷ 100 × n)`, counting from 1.

<py-cell id="d4-percentile" title="Exercise · percentile by nearest rank" uses="llm,model_choice">
<script type="text/x-python" data-part="starter">
import math

def percentile(values, p):
    ordered = sorted(values)
    rank = ____                                # nearest rank, counting from 1
    return ordered[rank - 1]

times = [simulated_delay(ex["text"]) for ex in EXAMPLES]
print("sorted:", sorted(times))
print("p50:", percentile(times, 50), "  p95:", percentile(times, 95), "  slowest:", max(times))
</script>
<script type="text/x-python" data-part="solution">
import math

def percentile(values, p):
    ordered = sorted(values)
    rank = math.ceil(p / 100 * len(ordered))   # nearest rank, counting from 1
    return ordered[rank - 1]

times = [simulated_delay(ex["text"]) for ex in EXAMPLES]
print("sorted:", sorted(times))
print("p50:", percentile(times, 50), "  p95:", percentile(times, 95), "  slowest:", max(times))
</script>
<script type="text/x-python" data-part="check">
_v = list(range(1, 101))
try:
    _p = percentile(_v, 95)
except TypeError:
    raise AssertionError("rank must be a whole number, because it is used as a list position. Wrap it: math.ceil(p / 100 * len(ordered)).")
except IndexError:
    raise AssertionError("rank went past the end of the list. It should be between 1 and len(ordered): math.ceil(p / 100 * len(ordered)).")
assert _p != 96, "percentile(1..100, 95) returned 96. The rank already counts from 1 and the code subtracts 1 for the list position, so do not add 1: math.ceil(p / 100 * len(ordered))."
assert _p != 94, "percentile(1..100, 95) returned 94. The code already subtracts 1 for the list position. rank itself should be 95: math.ceil(p / 100 * len(ordered))."
assert _p == 95, f"percentile of the numbers 1 to 100 at p=95 should be 95. You returned {_p!r}."
assert percentile([5, 1, 3], 50) == 3, f"percentile([5, 1, 3], 50) should be 3, the middle value: rank ceil(0.5 * 3) = 2. You returned {percentile([5, 1, 3], 50)!r}. Round up with math.ceil, not down."
assert percentile(list(range(1, 21)), 92) == 19, f"For 20 values and p=92 the rank is ceil(18.4) = 19. You returned {percentile(list(range(1, 21)), 92)!r}. Round UP with math.ceil, not to the nearest whole number."
assert percentile(_v, 100) == 100 and percentile([7], 95) == 7, "p=100 should give the largest value, and a list of one value should give that value."
</script>
<div data-hint>The share is <code>p / 100</code>, not <code>p</code>. The position is that share of <code>len(ordered)</code>. <code>IndexError: list index out of range</code> means the rank came out larger than the list.</div>
<div data-hint>A list position must be a whole number, or Python says <code>TypeError: list indices must be integers</code>. Round up: <code>math.ceil(p / 100 * len(ordered))</code>.</div>
</py-cell>

With 20 values, rank `ceil(0.95 × 20)` is 19: the second slowest. So p95 by this rule is 1.2 seconds, and the 5-second call has vanished. Twenty values are too few to pin down p95 at all. One slow call sits at the 100th percentile of your sample and, in real traffic, might be one request in twenty or one in a thousand.

That is why this lesson reports the slowest of twenty and calls it that. It is a deliberately harsh reading from a small sample. For a number you can put in an alert, you need hundreds of requests, measured from where your users are, at the hour they use the product. [Measuring latency](#/l/12-production/measuring-latency) does that.

### What latency is made of

For a hosted model, the time for one request has three parts: the network and any queueing, the wait until the first token, and then the answer, written one [[token]] at a time. Anthropic's latency guide names the middle part "Time to first token (TTFT)", which matters "when you’re using streaming". The last part grows with the length of the answer and with any thinking the model does first.

Two consequences for a harness. A sorter that returns one word has almost no third part, so the gap between a large and a small model is mostly in the first two. A feature that writes 500 words is the opposite. Measure latency on the task you have, with the output length you will really ask for.

The same guide gives the order of work: "It’s always better to first engineer a prompt that works well without model or prompt constraints, and then try latency reduction strategies afterward." That is the capability-first route. It is a fair way to learn what is possible. It is not yet a choice.

### What 20 examples can tell you

- **A candidate fails a whole group.** 0 of 4 on Hinglish is clear from four messages.
- **A candidate is far from the bar.** 12 of 20 against a bar of 16 is very unlikely to be rescued by more examples.
- **Which failures to read.** Six failures can be read in a minute, and they tell you what to fix.

And what they cannot:

- **Rank close candidates.** One message is five points.
- **Promise a production rate.** Your 20 are a sample. If they were written by you in one sitting, they are also not your traffic.
- **Cover a real model's variation.** A real model may answer the same input differently on another run. Run each example several times and count it as passed only if every run passes.

Anthropic's guide to building evaluations says to "Prioritize volume over quality: More questions with slightly lower signal automated grading is better than fewer questions with high-quality human hand-graded evals." Twenty is where you start because you can write and label twenty in an afternoon.

### Buying a model or running your own

A hosted model is one of the choices. An open-weight model on your own machines is another, and the board's `hosted` column is where that difference first shows: a rule that customer text may not leave your servers removes every hosted row at step 1.

What changes when you run it yourself is who carries each cost. The price per token becomes the price of machines that are busy or idle. Latency becomes your capacity planning. The deprecation schedule goes away, and so do the vendor's upgrades. These are trade-offs to measure. Quality and latency are measured the same way for both. Cost needs your machine bill. [Self-hosting against an API](#/l/7-inference/self-hosting-against-an-api) works through the comparison.

Optional reading: chapter 4 of Chip Huyen's *AI Engineering* (O'Reilly Media, 2025) has sections titled "Model Selection Workflow", "Model Build Versus Buy" and "Navigate Public Benchmarks". Its [table of contents](https://github.com/chiphuyen/aie-book/blob/main/ToC.md) is free. The book is not.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The chosen model does badly in production on one kind of input | The score was an average over all examples | Split passes by kind, language and customer type |
| Two candidates swap places every time someone edits the examples | They are one or two examples apart | Count the difference in examples, not in points |
| Every candidate passes everything | The examples are too easy, or were written by the person who wrote the prompt | Add real messages, including the ones support got wrong |
| A small classifier scores far better than expected | Test examples, or close copies of them, are in its training data | Search the training lines for the test texts |
| The latency limit passed in testing and fails in production | The average was compared with the limit, or the test ran from a different region | Report the slowest call. Measure from where users are |
| The bill is several times the harness estimate | The harness priced the visible answer only | Price `usage` from each response, which includes thinking |
| Quality changed and nobody touched the code | An alias moved, or a deprecated model was re-routed | Pin exact model IDs. Log the `model` field of every response |
| A new version scores one point higher and users complain | It fixed some examples and broke others | Compare the two failure lists |
| The winner was the model someone already wanted | The bar and limits were set after seeing the table | Write them down, with a date, before the run |

### Harder exercises

1. Add a `min_pass` dict to `LIMITS`, such as `{"hinglish": 3, "negation": 3}`, and change `why_out` to check every kind in it. Which candidates survive?
2. Change `decide` to take `max_mistakes_per_1000` in place of `bar`, using `mistakes_per_1000` from the first section of Go deeper. With a budget of $60 and no Hinglish limit, who wins? With the Hinglish limit?
3. Give `run_one` a `repeats` argument. Call each candidate that many times per example and count an example as passed only if every answer is right. The three candidates here are deterministic, so nothing changes. Say why it would for a real model.
4. Add `cascade_predict` from Go deeper as a fourth candidate in the harness. What should its `hosted` and `context` be if its second stage were a hosted model?
5. The stand-in chooses a tool by shared words. Rewrite one tool description in `TOOLS` so that it passes one more example without breaking any. Then explain why doing this over and over on the same 20 examples is a mistake.

### Interview questions

**How would you choose a model for a new feature?**
Collect a few dozen real inputs with the right outputs. Write a check. Run every candidate, including one that is not a large model, and record passes with the failures, cost per 1,000 requests and tail latency. Remove candidates that break a hard limit: language, data rules, latency, context. Of those that clear a bar set in advance, take the cheapest. Keep the harness and rerun it when a model, a price or the traffic changes.

**A model is top of a public leaderboard. Why not use it?**
It may be the right choice, and the leaderboard cannot show that. Its score is an average over tasks that are not mine. It says nothing about my inputs, my latency limit or my cost at my volume, and an average can hide total failure on the one group I depend on.

**Why report p95 latency and not the mean?**
Users feel the slow requests, and the mean hides them. Nineteen calls at one second and one at five have a mean near 1.2 and one user in twenty waiting five seconds. With a small sample, report the slowest and say how many calls it is the slowest of.

**Candidate A scores 75% and candidate B 70% on 20 examples. Which is better?**
Unknown. The gap is one example. I would call them tied on quality and choose on cost, latency and which failures each makes, or collect more examples before claiming a difference.

**When is the most expensive model the right choice?**
When the cost of its mistakes, not of its tokens, dominates and it measurably makes fewer of the expensive ones. Price the failures. If a mistake costs $0.50 and a request costs a fraction of a cent, a model that removes one mistake in twenty pays for a large price difference.

**What do you do when the vendor announces that your model will be retired?**
Read the retirement date and the suggested replacement. Add the replacement as a row in the harness, with the same examples and limits. Compare failure lists, not totals. Migrate before the date. This is cheap only if the model ID was pinned and the harness was kept.

**What belongs in a hard limit and what in the score?**
A hard limit is something no amount of quality can buy back: a legal rule about data, a language your users write in, a response time the product cannot exceed, an input that does not fit. Everything else is a trade and goes into the bar or the cost.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="hard limits, then the quality bar, then the cheapest (and fastest) of what is left">

You have a table of candidates with passes, cost and latency. In what order do you apply the three steps of the decision, and why does that order matter?

<div slot="answer">

Hard limits first (language, data rules, latency, context), then the quality bar, then the cheapest of what is left, and the fastest on a tie. A hard limit is yes or no, so a candidate that breaks one is out whatever it scores. Every candidate over the bar is good enough, so price decides among them, not the highest score.

</div>
</recall-q>
<recall-q id="r2" answer="1">

On 20 examples, candidate A passes 75% and candidate B passes 70%. How many examples apart are they, and what do you say in the review?

<div slot="answer">

One example: 15 against 14. That is not a lead. Rewording a single message can remove it. Say they are tied on these examples and choose on cost, latency and the kind of failures each one makes.

</div>
</recall-q>
<recall-q id="r3">

A candidate's 20 calls average 1.0 second. Your limit is 2 seconds. Why is that not enough to pass it, and what do you report instead?

<div slot="answer">

An average hides slow calls. Nineteen calls near 0.8 seconds and one at 5 seconds also average about 1.0. Report the slowest of the twenty, and with real traffic the p95: the time that 95 of 100 requests are at or under.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-choosing-a-model,openai-model-selection,gemini-choosing-a-model,anthropic-develop-tests,anthropic-model-ids-versioning,anthropic-model-deprecations,openai-deprecations,gemini-deprecations,anthropic-reducing-latency,thumbtack-embeddings-vs-prompting-paper,grab-llm-classification-post,huyen-ai-engineering-toc"></res-list>
