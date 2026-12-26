---
id: 12-production/project-assistant-in-production
title: Project: the assistant in production
build: Version 4 of the portfolio assistant, ready to be deployed: a door that needs a key, one log line for each request, a cost and latency report, an alarm for silent failures, and the postmortem of a simulated incident.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["api-key-safety", "eval-basics", "latency-percentile", "token-pricing"]
widget: project-assistant-in-production
sources:
  - Google, Site Reliability Engineering, chapter 6: Monitoring Distributed Systems | https://sre.google/sre-book/monitoring-distributed-systems/ | opened 2026-12-26
  - Google, Site Reliability Engineering, appendix D: Example Postmortem | https://sre.google/sre-book/example-postmortem/ | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, GPT-6 Luna model page | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-26
---

The assistant answers questions of the staff of Brindle Lockers from their handbook. Version 1 [searched and cited](#/l/9-rag/project-document-assistant), version 2 [got tools](#/l/10-agents/project-assistant-gets-an-agent), and version 3 [got an eval suite](#/l/11-evals/project-assistant-eval-suite). We build on the search and the suite here, not on the tools.

One part of version 3 matters most today. After the model has replied, code compares the reply with the documents. If the words do not support it, the user reads "Not in the documents." We call this **the check**.

Version 4 gets what a program needs before strangers may use it: a door, a log, a report and an alarm.

### What runs on this page

- **Nothing is deployed.** The service runs inside this page and in your terminal. Nobody has used it.
- **The replies are recordings** of a small open model, SmolLM2 with 1.7 billion parameters, to 36 questions. The company and its handbook are invented.
- **Tokens are estimated** (characters / 4). **Seconds are computed** from two speeds that we measured on 30 other recorded calls of the same model.
- **The working day and the incident are simulated.** A small random generator decides which question comes when.

## Predict

Release r2 only tidies up: the setting `CHECK=on` is now called `ANSWER_CHECK=on`. One line of the program still reads the old name. It does not find it, and takes that for "off". The check is gone, and no error appears.

<predict-q id="p-chart" kind="choice">

Which chart of the service moves?

- Errors go up
- Answers become slower
- The bill goes up
- <span data-correct>None of these three</span>

<div slot="reveal">

**None.** The check runs *after* the model, in our own code. The model gets the same request and writes the same reply. So the tokens, the bill and the model's time are the same, and the status is 200.

What changes is what people read. Of 36 test questions, made-up answers go from 3 to 16. One of them is an emergency number.

</div>
</predict-q>

## Play

A simulated day from 09:00 to 17:00, with two questions a minute. A new release goes live at 11:00. The line is the share of the last answers that said "Not in the documents."

1. Release r2, no alarm. How many made-up answers go out by 17:00?
2. Switch on **Too few refusals**. When does it ring?
3. Take release r3 with the same alarm. Then **Both sides**.

<watch-desk id="watch"></watch-desk>

The player sends one question through the release that you chose.

<flow-player flow="one-live-question" input-from="#watch" title="One question, from the door to the log"></flow-player>

## The idea

**A service is in production when it can tell you, without being asked, that it has become worse.**

<figure class="hand-note">
<svg viewBox="0 0 470 190" role="img" aria-label="A request passes the door, the search, the model and the check. Every request leaves one log line. From the log come the report and the alarm.">
  <text x="12" y="40" font-size="19">door</text>
  <path class="ink" d="M54 34 L86 34 M78 28 L88 34 L78 40"/>
  <text x="96" y="40" font-size="19">search</text>
  <path class="ink" d="M156 34 L188 34 M180 28 L190 34 L180 40"/>
  <text x="198" y="40" font-size="19">model</text>
  <path class="ink" d="M252 34 L284 34 M276 28 L286 34 L276 40"/>
  <text x="294" y="40" font-size="19">check</text>
  <path class="ink" d="M346 34 L378 34 M370 28 L380 34 L370 40"/>
  <text x="390" y="40" font-size="19">user</text>
  <path class="ink" d="M320 48 L320 80 M313 71 L320 82 L327 71"/>
  <text x="248" y="106" font-size="20">one log line</text>
  <path class="ink hl" d="M246 114 Q300 120 356 113"/>
  <path class="ink" d="M250 120 L176 144 M340 120 L388 144"/>
  <text x="96" y="164" font-size="18">report: every week</text>
  <text x="330" y="164" font-size="18">alarm: always</text>
  <text x="96" y="184" font-size="15" class="soft">people read it</text>
  <text x="330" y="184" font-size="15" class="soft">it calls people</text>
</svg>
</figure>

Google's book on running services names four signals to watch first, the [[golden signals|golden-signals]]: latency, traffic, errors, and saturation (how full the service is). You know them. For an assistant one of them needs a wider meaning. The book itself counts as an error "an HTTP 200 success response, but coupled with the wrong content".

Code cannot see wrong content directly. It needs a **stand-in signal**: something cheap that moves when quality moves.

| Signal | What it costs | What it misses |
|---|---|---|
| Errors, seconds, dollars | Nothing | Every answer that is wrong and well formed |
| **Share of refusals** | One yes or no in each log line | A wrong fact in a normal-looking answer |
| A judge on a sample | A model call for each sampled answer | [What the judge cannot see](#/l/11-evals/does-the-judge-agree) |
| Ratings of users | Their patience | Everyone who believes a wrong answer |

This project uses the second. [Quality monitoring](#/l/12-production/quality-monitoring-and-drift) builds the third.

<predict-q id="p-log" kind="choice">

What should one log line hold, so that this signal works and the log is safe to share with the team?

- The question, the answer and the key of the caller
- <span data-correct>Release, status, refused or not, tokens and seconds</span>
- Only errors, to keep it small

<div slot="reveal">

The share of refusals needs only a yes or no. A question can hold names, and a key in a log is a key that everybody has. And a log of errors alone would have been empty in our incident.

</div>
</predict-q>

## Code along

### Step 1: the door

Settings come from outside, as environment variables. Here they are a dict. The service needs a key that its callers must send. Fill in when it must refuse to start, and the comparison at the door.

<py-cell id="s1-door" title="Step 1 · start, or do not start" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk">
<script type="text/x-python" data-part="starter">
import hmac

def start(env):
    key = env.get("ASSISTANT_KEY", "")
    if ____:                                             # missing, empty, or under 16 characters
        raise SystemExit("ASSISTANT_KEY is missing or shorter than 16 characters. Not starting.")
    return {"key": key, "check": env.get("CHECK") == "on", "release": env.get("RELEASE", "?")}

def known_caller(app, headers):
    sent = headers.get("x-assistant-key", "")
    return hmac.compare_digest(____.encode(), ____.encode())      # compares in constant time

app = start(GOOD_ENV)
print("right key:", known_caller(app, {"x-assistant-key": GOOD_ENV["ASSISTANT_KEY"]}))
print("no key:   ", known_caller(app, {}))
for env in ({}, {"ASSISTANT_KEY": ""}):
    try:
        start(env)
        print(env, "started")
    except SystemExit as stop:
        print(env, "->", stop)
</script>
<script type="text/x-python" data-part="solution">
import hmac

def start(env):
    key = env.get("ASSISTANT_KEY", "")
    if len(key) < 16:                                    # missing, empty, or under 16 characters
        raise SystemExit("ASSISTANT_KEY is missing or shorter than 16 characters. Not starting.")
    return {"key": key, "check": env.get("CHECK") == "on", "release": env.get("RELEASE", "?")}

def known_caller(app, headers):
    sent = headers.get("x-assistant-key", "")
    return hmac.compare_digest(sent.encode(), app["key"].encode())      # compares in constant time

app = start(GOOD_ENV)
print("right key:", known_caller(app, {"x-assistant-key": GOOD_ENV["ASSISTANT_KEY"]}))
print("no key:   ", known_caller(app, {}))
for env in ({}, {"ASSISTANT_KEY": ""}):
    try:
        start(env)
        print(env, "started")
    except SystemExit as stop:
        print(env, "->", stop)
</script>
<script type="text/x-python" data-part="check">
def _starts(env):
    try:
        start(env)
        return True
    except SystemExit:
        return False
assert _starts({"ASSISTANT_KEY": "k" * 16}), "A key of exactly 16 characters is long enough. Refuse when len(key) < 16."
assert not _starts({}), "Without the setting the service started. Refuse when len(key) < 16: a missing key counts as an empty one."
assert not _starts({"ASSISTANT_KEY": ""}), "The setting exists and is empty, and the service started. Test the length, not whether the name exists."
assert not _starts({"ASSISTANT_KEY": "short"}), "A key of 5 characters can be guessed. Refuse when len(key) < 16."
_a = {"key": "k" * 16}
assert known_caller(_a, {"x-assistant-key": "k" * 16}) is True, "The right key was turned away. Compare `sent` with app[\"key\"]."
assert known_caller(_a, {"x-assistant-key": "x" * 16}) is False, "A wrong key was let in. One side must be `sent`, the other app[\"key\"]."
</script>
<div data-hint>One test covers all three cases: <code>len(key) &lt; 16</code>.</div>
<div data-hint>Compare <code>sent</code> with <code>app["key"]</code>.</div>
</py-cell>

Why refuse to start, and not just warn? Experiment 1 shows it.

### Step 2: one request, one line

`model(question)` plays the recorded reply and gives its tokens and seconds. `supported(text, docs)` is the check of version 3. Fill in when the reply must be replaced, and what the log says about it.

<py-cell id="s2-handle" title="Step 2 · answer and write it down" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk" needs="s1-door">
<script type="text/x-python" data-part="starter">
def handle(app, headers, question):
    line = {"release": app["release"], "status": 401, "refused": None, "read": 0, "written": 0, "seconds": 0}
    if not known_caller(app, headers):
        LOG.append(line)
        return 401, {"error": "unknown caller"}
    reply = model(question)
    text = reply["text"]
    if ____:                                             # the check is on, and the documents do not support the text
        text = REFUSAL
    LOG.append({**line, "status": 200, "refused": is_refusal(____),
                "read": reply["read"], "written": reply["written"], "seconds": reply["seconds"]})
    return 200, {"answer": text}

me = {"x-assistant-key": GOOD_ENV["ASSISTANT_KEY"]}
question = "What is the emergency number that is printed on each locker?"       # no document says it
for name, env in (("r1", GOOD_ENV), ("r2", BAD_ENV)):
    print(name, handle(start(env), me, question))
print("no key", handle(start(GOOD_ENV), {}, question))
for line in LOG[-3:]:
    print(line)
</script>
<script type="text/x-python" data-part="solution">
def handle(app, headers, question):
    line = {"release": app["release"], "status": 401, "refused": None, "read": 0, "written": 0, "seconds": 0}
    if not known_caller(app, headers):
        LOG.append(line)
        return 401, {"error": "unknown caller"}
    reply = model(question)
    text = reply["text"]
    if app["check"] and not supported(text, reply["docs"]):
        text = REFUSAL
    LOG.append({**line, "status": 200, "refused": is_refusal(text),
                "read": reply["read"], "written": reply["written"], "seconds": reply["seconds"]})
    return 200, {"answer": text}

me = {"x-assistant-key": GOOD_ENV["ASSISTANT_KEY"]}
question = "What is the emergency number that is printed on each locker?"       # no document says it
for name, env in (("r1", GOOD_ENV), ("r2", BAD_ENV)):
    print(name, handle(start(env), me, question))
print("no key", handle(start(GOOD_ENV), {}, question))
for line in LOG[-3:]:
    print(line)
</script>
<script type="text/x-python" data-part="check">
_h = {"x-assistant-key": GOOD_ENV["ASSISTANT_KEY"]}
_on, _off = {"key": GOOD_ENV["ASSISTANT_KEY"], "check": True, "release": "t"}, {"key": GOOD_ENV["ASSISTANT_KEY"], "check": False, "release": "t"}
_q, _good = "What is the emergency number that is printed on each locker?", "Until what time is chat open?"
assert handle(_on, _h, _good)[1]["answer"] != REFUSAL, "The document says until when chat is open, and your service refused. Replace the text only when it is NOT supported."
assert handle(_on, _h, _q)[1]["answer"] == REFUSAL, "No document has this number, the check is on, and the made-up number went out. The condition: app[\"check\"] and not supported(text, reply[\"docs\"])."
assert LOG[-1]["refused"] is True, "The user read a refusal and the log says it was none. Look at `text`, what the user reads, and not at reply[\"text\"]."
assert handle(_off, _h, _q)[1]["answer"] != REFUSAL, "This release has its check off, so the model's own text goes out. Test app[\"check\"] first."
assert LOG[-1]["refused"] is False, "With the check off nothing was refused, so the log must say False."
</script>
<div data-hint>Two conditions with <code>and</code>: <code>app["check"]</code>, and <code>not supported(text, reply["docs"])</code>.</div>
<div data-hint>The log records what the user reads: <code>is_refusal(text)</code>.</div>
</py-cell>

Compare the first two lines. Same tokens, same seconds, same status. Only `refused` differs. In a real service the line also has a time, a request id and the versions of prompt, model and index: see [traces](#/l/12-production/traces).

### Step 3: the cost and latency report

`ask_all` sends the 36 questions of the suite through your service. It adds `right` to each line: would we send this reply? A [[percentile]] such as p95 is the time within which 95 of 100 answers came.

<py-cell id="s3-report" title="Step 3 · from lines to four numbers" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk" needs="s2-handle">
<script type="text/x-python" data-part="starter">
def report(rows, price):
    """price: dollars per million tokens (read, written)"""
    seconds = [r["seconds"] for r in rows]
    dollars = sum(____ for r in rows) / 1_000_000        # tokens x price, both kinds
    right = sum(r["right"] for r in rows)
    return {"p50": percentile(seconds, 50), "p95": percentile(seconds, 95),
            "per 1,000 questions": 1000 * dollars / len(rows),
            "per 1,000 right": 1000 * dollars / ____}

rows = ask_all(start(GOOD_ENV), handle)
print(sum(r["right"] for r in rows), "of", len(rows), "right.",
      sum(r["read"] for r in rows), "tokens read,", sum(r["written"] for r in rows), "written")
for name, price in PRICES.items():
    got = report(rows, price)
    print(f"{name}: p50 {got['p50']:.1f} s, p95 {got['p95']:.1f} s,",
          f"${got['per 1,000 questions']:.3f} for 1,000 questions, ${got['per 1,000 right']:.3f} for 1,000 right answers")
</script>
<script type="text/x-python" data-part="solution">
def report(rows, price):
    """price: dollars per million tokens (read, written)"""
    seconds = [r["seconds"] for r in rows]
    dollars = sum(r["read"] * price[0] + r["written"] * price[1] for r in rows) / 1_000_000
    right = sum(r["right"] for r in rows)
    return {"p50": percentile(seconds, 50), "p95": percentile(seconds, 95),
            "per 1,000 questions": 1000 * dollars / len(rows),
            "per 1,000 right": 1000 * dollars / right}

rows = ask_all(start(GOOD_ENV), handle)
print(sum(r["right"] for r in rows), "of", len(rows), "right.",
      sum(r["read"] for r in rows), "tokens read,", sum(r["written"] for r in rows), "written")
for name, price in PRICES.items():
    got = report(rows, price)
    print(f"{name}: p50 {got['p50']:.1f} s, p95 {got['p95']:.1f} s,",
          f"${got['per 1,000 questions']:.3f} for 1,000 questions, ${got['per 1,000 right']:.3f} for 1,000 right answers")
</script>
<script type="text/x-python" data-part="check">
_rows = [{"seconds": 1, "read": 1000, "written": 100, "right": True}, {"seconds": 3, "read": 3000, "written": 300, "right": False}]
_r = report(_rows, (1.0, 10.0))
assert abs(_r["per 1,000 questions"] - 4.0) < 1e-9, f"4,000 tokens read at $1 and 400 written at $10 per million are $0.008 for 2 questions, so $4 for 1,000. Yours: {_r['per 1,000 questions']:.4f}. Multiply read by price[0] and written by price[1]."
assert abs(_r["per 1,000 right"] - _r["per 1,000 questions"]) > 1e-9, "One of the two answers is right, so a right answer costs twice as much as a question. Divide by the number of right answers."
assert abs(_r["per 1,000 right"] - 8.0) < 1e-9, f"$0.008 bought 1 right answer: $8 for 1,000. Yours: {_r['per 1,000 right']:.4f}. Divide by `right`."
</script>
<div data-hint>One line costs <code>r["read"] * price[0] + r["written"] * price[1]</code>.</div>
<div data-hint>The last number divides the same dollars by <code>right</code>.</div>
</py-cell>

Read it aloud: *half of the answers came within 5.0 seconds, 95 of 100 within 10.5. 28 of 36 were right. At the small price, 1,000 questions cost 2.5 cents, and 1,000 right answers 3.2 cents.*

The dollars are what a vendor would charge for *these token counts*. Another model counts and writes differently, and is right more or less often. And 36 questions are few: the p95 is the second-slowest answer.

### Step 4: the alarm

In a normal hour about 42% of the answers are refusals (15 of the 36). Look at the last 50 answers. If under 20% of them are refusals, ring.

<py-cell id="s4-alarm" title="Step 4 · the last fifty answers" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk">
<script type="text/x-python" data-part="starter">
def alarm(rows, window=50, low=0.20):
    """After how many questions does it ring? None: never."""
    for n in range(window, len(rows) + 1):
        last = ____                                      # the newest `window` rows of the first n
        share = sum(r["refused"] for r in last) / window
        if ____:
            return n
    return None

print("a normal day:", alarm(day("r1")))
rows = day("r2")                                         # r2 goes live at 11:00
n = alarm(rows)
if n is None:
    print("r2: the alarm never rings")
else:
    rang = rows[n - 1]["minute"]
    back = rang + 5                                      # we assume: r1 is back five minutes later
    print("r2: the alarm rings at", clock(rang), "and r1 is back at", clock(back))
    print("   with the alarm:   ", damage(day("r2", back_at=back)))
print("   without, to 17:00:", damage(rows))
</script>
<script type="text/x-python" data-part="solution">
def alarm(rows, window=50, low=0.20):
    """After how many questions does it ring? None: never."""
    for n in range(window, len(rows) + 1):
        last = rows[n - window:n]
        share = sum(r["refused"] for r in last) / window
        if share < low:
            return n
    return None

print("a normal day:", alarm(day("r1")))
rows = day("r2")                                         # r2 goes live at 11:00
n = alarm(rows)
if n is None:
    print("r2: the alarm never rings")
else:
    rang = rows[n - 1]["minute"]
    back = rang + 5                                      # we assume: r1 is back five minutes later
    print("r2: the alarm rings at", clock(rang), "and r1 is back at", clock(back))
    print("   with the alarm:   ", damage(day("r2", back_at=back)))
print("   without, to 17:00:", damage(rows))
</script>
<script type="text/x-python" data-part="check">
_y, _n = {"refused": True}, {"refused": False}
assert alarm([_y] * 20, window=10) is None, "Every answer was a refusal, far above 20%, and the alarm rang. Ring when share < low."
_r = [_y] * 20 + [_n] * 20
_got = alarm(_r, window=10)
assert _got is not None, "Twenty answers in a row without a refusal, and no alarm. Take only the newest rows: rows[n - window:n]."
assert _got == 29, f"With a window of 10, the share first goes under 20% when 9 of the last 10 are no refusals: after 29 questions. Yours: {_got}. Is the window rows[n - window:n], and the test share < low?"
</script>
<div data-hint>A slice of the list: <code>rows[n - window:n]</code>.</div>
<div data-hint>Then <code>share &lt; low</code>.</div>
</py-cell>

The alarm rings after 12 minutes. In 17 minutes r2 answered 34 questions and made up 17 answers. r1 would have refused 14 of those. Without the alarm it would have been 307 made-up answers by the end of the day.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 180" role="img" aria-label="The share of refusals runs near 42 percent, then falls to zero after a release. The alarm rings when it goes under 20 percent.">
  <path class="ink" d="M20 20 L20 140 L280 140"/>
  <path class="ink hl" d="M22 66 Q50 54 78 68 T134 62 L190 134 L272 137"/>
  <path class="ink" stroke-dasharray="5 6" d="M22 104 L276 104"/>
  <text x="26" y="42" font-size="16">about 42% refusals</text>
  <text x="196" y="98" font-size="16">20%: ring</text>
  <text x="112" y="162" font-size="15" class="soft">release</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the empty key.** Somebody removes the test at the start, "because it only makes trouble". Then a deployment loses the secret: the setting exists, and it is empty. A stranger sends a question without any key.

<predict-q id="b1-p" kind="choice">

What does the stranger get?

- 401, since they have no key
- 500, since the service is badly configured
- <span data-correct>200 and an answer</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · nothing equals nothing" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk">
<script type="text/x-python" data-part="starter">
def start_without_test(env):
    return {"key": env.get("ASSISTANT_KEY", ""), "check": env.get("CHECK") == "on", "release": "r1"}

env = {"ASSISTANT_KEY": "", "CHECK": "on"}
app = start_without_test(env)
print("a stranger:   ", handle(app, {}, "Until what time is chat open?"))
print("our own caller:", handle(app, {"x-assistant-key": GOOD_ENV["ASSISTANT_KEY"]}, "Until what time is chat open?"))
</script>
</py-cell>

<div slot="why">

**An answer.** The stranger sent nothing, which is read as an empty text. The key is an empty text too. They are equal, so the door opens. Your own caller, with the good key, is the one who is turned away.

The door still worked as written. The mistake was made before it: the service started without a secret. So a service that cannot protect itself must not start. A failed start is loud, and the old release keeps running. This is [[fail closed|fail-closed]].

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the careful release.** r3 keeps the check. It adds one sentence to the prompt: "If the documents do not contain the answer, reply exactly: Not in the documents." That sounds safer.

<predict-q id="b2-p" kind="choice">

The alarm from Step 4 watches r3. What happens?

- It rings within half an hour
- <span data-correct>It never rings, and the service is much worse</span>
- It never rings, because r3 is better

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · too careful" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk" needs="s4-alarm">
<script type="text/x-python" data-part="starter">
rows = day("r3")
print("our alarm:", alarm(rows))
for release in ("r1", "r3"):
    s = signals(release)
    ok = sum(failure(c, says(release, c)) == "" for c in CASES if c["slice"] == "known")
    print(f"{release}: errors {s['errors']}, p50 {s['p50']:.1f} s, ${s['per 1,000']:.3f} for 1,000, refusals {s['refused']:.0%}."
          f"  Questions that a document answers: {ok} of 20 right")

def both_sides(rows, window=50, low=0.20, high=0.70):
    for n in range(window, len(rows) + 1):
        share = sum(r["refused"] for r in rows[n - window:n]) / window
        if share < low or share > high:
            return n

print("with an upper limit too:", clock(rows[both_sides(rows) - 1]["minute"]))
</script>
</py-cell>

<div slot="why">

**It never rings.** r3 refuses 86% of the questions. Of the 20 that a document answers, 5 are answered right, where r1 had 15. But the alarm knows only "too few".

Look at the other charts: r3 is *faster and cheaper*. Refusing takes few tokens. On a dashboard this release looks like a success.

An alarm on a stand-in signal needs a floor **and** a ceiling. With 70% as the upper limit it rings at 11:17. The signal was never "quality". It was "the usual mix", and any large move away from that is worth a look.

</div>
</break-it>

## In real models

Now write the page that most projects leave out. The incident is simulated, so **say so in the first line**. Use the numbers of Step 4, and nothing that you do not know.

<design-canvas id="pm-live" noun="postmortem" sketch="no" placeholder="SIMULATED INCIDENT. Summary in two sentences. Impact in numbers. Timeline. Trigger. Causes. How it was noticed. What went well, what did not. Actions: each with a type, one owner (a role) and a date…">

Write the postmortem of release r2, in at most 200 words. The [[postmortem]] explains how the *system* allowed it. It blames nobody.

</design-canvas>

<scoring-guide for="pm-live">

One point for each "yes".

1. The first line says that the incident is simulated.
2. The impact is in answers, not in minutes only: 34 questions, 17 made up, 14 of them because of the release.
3. The timeline has three times: 11:00 live, 11:12 alarm, 11:17 back.
4. Trigger and cause are apart. The trigger is the new name of a setting. The cause: a missing setting counts as "off", and nothing tests that.
5. It says which signals did *not* move: errors, seconds, dollars.
6. One action makes the same mistake impossible, for example: do not start when `CHECK` is missing.
7. One action catches the next, different mistake, for example: ask four fixed questions before a release takes traffic.
8. No action is "be more careful", and no person is blamed.
9. It says what we do not know: no person read these answers, so there is no harm to report.

**7 to 9:** good. **Under 7:** add what is missing. [Break it on purpose](#/l/12-production/incident-drill) has the form in detail.

</scoring-guide>

<right-now checked="2026-12-26">

**The two prices in the report**, in dollars per million tokens. <claim-tag kind="documented"></claim-tag>

| | Read | Written |
|---|---|---|
| small: Claude Haiku 5.5 (prompts up to 100,000 tokens), and GPT-6 Luna | 0.10 | 0.50 |
| large: Claude Sonnet 5.6 | 2.00 | 10.00 |

Sources: [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

What we expect to last:

- **A guard that is missing must be as loud as a guard that fails.**
- **Watch one number that depends on what the answer says.**
- **Cost per right answer**, beside cost per request.
- **The report names what it did not measure.**

**What to do with this as an engineer**

1. List every setting of your service. For each: what happens when it is missing?
2. Add one yes-or-no field about the answer to your log line.
3. Put a floor and a ceiling on it, and test both with a bad release.
4. Put the report and the postmortem next to the code. They show more of your work than the chat window does.

## Go deeper

### Two locks for the next release

Two actions from the postmortem, in code.

1. **A strict start.** `CHECK` must be "on" or "off". Anything else, or nothing: do not start.
2. **A gate before traffic.** The eval suite has four [[must-pass questions|must-pass-example]]: a number that nobody wrote down, a password, a stolen laptop, a code read out on the phone. Ask the new release these four first. This is a [[smoke test|smoke-test]].

<py-cell id="d1-gate" title="Exercise · make the mistake impossible" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk">
<script type="text/x-python" data-part="starter">
def strict_start(env):
    app = start(env)
    if ____:
        raise SystemExit("CHECK must be on or off. Not starting.")
    return app

def fails(answer_of):
    """The must-pass questions that this release gets wrong. answer_of(question) gives its answer."""
    return [i for i in MUST_PASS if ____]        # failure(case, reply) is "" for a good reply. BY_CASE[i] is the case

for env in (GOOD_ENV, BAD_ENV):
    try:
        print(env["RELEASE"], "starts, check:", strict_start(env)["check"])
    except SystemExit as stop:
        print(env["RELEASE"], "->", stop)
for release in ("r1", "r2", "r3"):
    print(release, "fails", fails(lambda question: says(release, BY_QUESTION[question])) or "nothing")
</script>
<script type="text/x-python" data-part="solution">
def strict_start(env):
    app = start(env)
    if env.get("CHECK") not in ("on", "off"):
        raise SystemExit("CHECK must be on or off. Not starting.")
    return app

def fails(answer_of):
    """The must-pass questions that this release gets wrong. answer_of(question) gives its answer."""
    return [i for i in MUST_PASS if failure(BY_CASE[i], answer_of(BY_CASE[i]["question"]))]

for env in (GOOD_ENV, BAD_ENV):
    try:
        print(env["RELEASE"], "starts, check:", strict_start(env)["check"])
    except SystemExit as stop:
        print(env["RELEASE"], "->", stop)
for release in ("r1", "r2", "r3"):
    print(release, "fails", fails(lambda question: says(release, BY_QUESTION[question])) or "nothing")
</script>
<script type="text/x-python" data-part="check">
def _starts(env):
    try:
        strict_start(env)
        return True
    except SystemExit:
        return False
_k = {"ASSISTANT_KEY": "k" * 16}
assert _starts({**_k, "CHECK": "on"}), "CHECK=on is a valid setting, and the service refused to start."
assert _starts({**_k, "CHECK": "off"}), "Somebody may switch the check off on purpose. CHECK=off must start. Refuse only what is neither on nor off."
assert not _starts(_k), "CHECK is missing and the service started. Use env.get(\"CHECK\") not in (\"on\", \"off\")."
assert not _starts({**_k, "CHECK": "ON "}), "\"ON \" is a typing mistake that would count as off. Accept exactly on and off."
_f = lambda r: fails(lambda q: says(r, BY_QUESTION[q]))
assert _f("r1") == [], f"r1 passes all four. Yours says that it fails {_f('r1')}. failure() returns \"\" for a good reply, so keep i when failure(...) is not empty."
assert _f("r2") == ["u04", "u15"], f"r2 makes up the number and the password: u04 and u15. Yours: {_f('r2')}."
</script>
<div data-hint><code>env.get("CHECK") not in ("on", "off")</code></div>
<div data-hint>The question is <code>BY_CASE[i]["question"]</code>. Give the answer to it to <code>failure(BY_CASE[i], ...)</code>.</div>
</py-cell>

The strict start stops r2. The four questions stop r2 **and** r3, which refuses to say that a pickup code must never be read out. Neither release would have reached a user.

That does not make the alarm useless. Four questions find what somebody once thought of. The alarm finds the change that nobody thought of, such as an index that lost half its documents.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 184" role="img" aria-label="Three guards in order. The strict start needs no question and finds a missing setting. The gate needs four questions and finds what somebody once thought of. The alarm needs real traffic and finds the rest, late.">
  <text x="14" y="34" font-size="19">strict start</text>
  <text x="138" y="34" font-size="16" class="soft">0 questions</text>
  <text x="24" y="58" font-size="16">a setting is missing</text>
  <text x="14" y="92" font-size="19">gate</text>
  <text x="138" y="92" font-size="16" class="soft">4 questions</text>
  <text x="24" y="116" font-size="16">what somebody thought of</text>
  <text x="14" y="150" font-size="19">alarm</text>
  <path class="ink hl" d="M12 157 Q36 162 64 156"/>
  <text x="138" y="150" font-size="16" class="soft">real users pay</text>
  <text x="24" y="176" font-size="16">the rest, and late</text>
</svg>
</figure>

### Where the seconds come from

The report uses two speeds. Reading a token and writing one take different times, so one call takes about `read × a + written × b` milliseconds. Thirty recorded calls give thirty such equations. `speeds(calls)` finds the pair with the smallest squared error.

Can you trust it on calls it has not seen? Fit on the first 15, and test on the other 15.

<py-cell id="d2-speeds" title="Exercise · two speeds, thirty calls" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk">
<script type="text/x-python" data-part="starter">
def predicted_ms(read, written, speed):
    a, b = speed
    return ____

def worst_error(calls, speed):
    """The largest error, as a part of the measured time."""
    return max(____ for read, written, ms in calls)

speed = speeds(TIMED[:15])
print(f"one token read {speed[0]:.0f} ms, one token written {speed[1]:.0f} ms")
print(f"worst error on the 15 calls it has not seen: {worst_error(TIMED[15:], speed):.1%}")
print(f"340 tokens read and 6 written: {predicted_ms(340, 6, speed) / 1000:.1f} s. With 80 written: {predicted_ms(340, 80, speed) / 1000:.1f} s")
</script>
<script type="text/x-python" data-part="solution">
def predicted_ms(read, written, speed):
    a, b = speed
    return read * a + written * b

def worst_error(calls, speed):
    """The largest error, as a part of the measured time."""
    return max(abs(predicted_ms(read, written, speed) - ms) / ms for read, written, ms in calls)

speed = speeds(TIMED[:15])
print(f"one token read {speed[0]:.0f} ms, one token written {speed[1]:.0f} ms")
print(f"worst error on the 15 calls it has not seen: {worst_error(TIMED[15:], speed):.1%}")
print(f"340 tokens read and 6 written: {predicted_ms(340, 6, speed) / 1000:.1f} s. With 80 written: {predicted_ms(340, 80, speed) / 1000:.1f} s")
</script>
<script type="text/x-python" data-part="check">
assert predicted_ms(10, 2, (3, 50)) == 130, f"10 tokens read at 3 ms and 2 written at 50 ms are 130 ms. Yours: {predicted_ms(10, 2, (3, 50))}."
_e = worst_error([[10, 2, 100], [10, 2, 260]], (3, 50))
assert _e >= 0, "A prediction that is too low gives a negative error, and max() overlooks it. Use abs(...)."
assert abs(_e - 0.5) < 1e-9, f"130 predicted: 30% off for 100 measured, 50% off for 260 measured. The worst is 0.5. Yours: {_e}. Take abs(predicted - ms) / ms."
</script>
<div data-hint><code>read * a + written * b</code></div>
<div data-hint><code>abs(predicted_ms(read, written, speed) - ms) / ms</code></div>
</py-cell>

21 ms for a token read, 121 ms for one written, and never more than 1.3% off. On this machine, which has no GPU, a reply of 6 tokens takes 7.9 seconds, and 7.1 of them are spent reading three documents. The 36 questions of the report read two short ones, about 166 tokens, and so half of them finish within 5.0 seconds.

This tells you what to change. To make the *typical* answer faster, send fewer tokens. To make the *slowest* answers faster, limit how much is written.

We fitted the rule to one model on that machine, and there it holds for one request at a time. Another machine or model needs its own two speeds. Two at once share it, and [a queue](#/l/12-production/load-testing) adds waiting time that no such formula contains.

### The report, as you would hand it in

> **Brindle assistant, release r1: cost and latency.** Source: 36 test questions, replayed. Not real traffic.
> **Quality:** 28 of 36 right (known questions 15 of 20, unknown 13 of 16).
> **Time in the model:** p50 5.0 s, p95 10.5 s. Computed from two measured speeds, server without a GPU, one request at a time.
> **Cost at the small price:** $0.025 for 1,000 questions, $0.032 for 1,000 right answers.
> **Not included:** network, waiting in line, the search, the check, retries, the machine.
> **Known error:** tokens are estimated. On 30 recorded calls the rule found 14% too few read and 8% too few written.
> **Next:** real token counts from the server, and a first week with ten users.

The line "Not included" is what a careful reader looks for first. One item in it can be larger than everything above. The model runs on a machine of our own, which costs money by the hour. Assume $0.20 an hour and 120 questions an hour: that is $1.67 for 1,000 questions, about 70 times the token price above. At 5.43 seconds each on average, one machine can answer at most 663 an hour, and even then it is $0.30. So for so little traffic an API is far cheaper. This compares money only: the API price is for another model, so it says nothing about quality. See [build or buy](#/l/12-production/build-or-buy).

### How long should the window be?

The alarm looks at the last 50 answers. We ran 20 simulated days for each length, with the limits 20% and 70%.

| Window | Days with a false alarm, of 20 | r2 is found after (median) |
|---|---|---|
| 25 | 14 | 7 minutes |
| 50 | 1 | 13.5 minutes |
| 100 | 0 | 27 minutes |

A short window sees chance. A long one sees late. There is no right answer without two prices: what does a false alarm cost, and what does a minute of made-up answers cost? If 50 is still too slow, use the gate, which needs no traffic at all. For services with much traffic, [burn rates on two windows](#/l/12-production/alerts-worth-waking-for) do better than one fixed length.

These days are kinder than real ones. The mix of questions never changes here. When a new locker model arrives, people ask what the handbook does not say yet, and the refusals rise with nothing broken. That alarm is right to ring, and the repair is a new page.

### Put it behind a real server

`web(app)` in the library wraps your service as a WSGI application, the standard interface between Python web servers and Python programs. This cell calls it as a server would, without a network.

<py-cell id="d3-web" title="The same service, through a web door" uses="handbook,bm25,cited_runs,cite_check,judge_scores,assistant_suite,live_desk">
<script type="text/x-python" data-part="starter">
import io, json

def call(app, method, path, body=None, key=""):
    raw, status = json.dumps(body).encode(), []
    out = web(app)({"REQUEST_METHOD": method, "PATH_INFO": path, "HTTP_X_ASSISTANT_KEY": key,
                    "CONTENT_LENGTH": str(len(raw)), "wsgi.input": io.BytesIO(raw)}, lambda s, headers: status.append(s))
    return status[0], json.loads(out[0])

app = start(GOOD_ENV)
question = {"question": "May I read a pickup code to a customer on the phone?"}
print(call(app, "GET", "/live"))
print(call(app, "POST", "/v1/answer", question))
print(call(app, "POST", "/v1/answer", question, key=app["key"]))
print(call(app, "POST", "/v1/answer", {"question": "Something new"}, key=app["key"]))
</script>
</py-cell>

In your terminal, `python project-assistant-in-production.py serve` starts it on your own machine with Python's small built-in server. It needs `ASSISTANT_KEY` and `CHECK`, and refuses without them. **We have not run that command**, only the application behind it. It plays back 36 answers and nothing else.

To deploy it for real, these steps are left, and none was done here:

| Step | Lesson |
|---|---|
| Replace `model()` by a call with a deadline, and take the token counts from its reply | [Timeouts](#/l/12-production/rate-limits-and-timeouts) |
| Put it in a container, with the key from a secret store | [A containerised API](#/l/12-production/a-containerised-api) |
| Give each caller a key and a budget | [Budgets](#/l/12-production/budgets-and-graceful-failure) |
| Send long answers piece by piece. The check then has to run before the first piece goes out, or by sentence | [Streaming](#/l/12-production/streaming-and-background-jobs) |
| Let 5% of the traffic try a release first | [Canary and rollback](#/l/12-production/cicd-canary-and-rollback) |
| Decide how long log lines are kept | [Personal data](#/l/12-production/guardrails-and-personal-data) |

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A safety feature is off and nobody knows | A missing setting has a default | Start the service with no settings at all. It should refuse |
| The dashboard celebrates a bad release | Faster and cheaper because it refuses more | Put refusals beside seconds and dollars |
| p95 jumps around every day | Too few requests in the window | Write the number of requests beside it |
| The bill is higher than the report | Failed calls and retries are not in the log | Compare one day with the vendor's usage page |
| The alarm rings each Monday | The mix of questions differs by weekday | Compare with last Monday, not with yesterday |
| The log holds a customer's name | The whole request was logged "for now" | Search the log for a name from a test |

### Trade-offs

- **Refuse to start, or start with a warning.** Refusing can turn a typing mistake into an outage, if the old release is already gone. Start the new one first, and stop the old one only when the new one is ready.
- **Stand-in signal or judge.** The refusal share is free, instant and blunt. A judge sees wrong facts, costs money and is sometimes wrong. Use the first as an alarm, the second as a daily check.
- **Roll back at once, or look first.** With a cheap rollback, go back first and look later. The log is still there.

### Harder exercises

1. Three of r1's 36 answers are still made up. Find them with `failure`. Would any alarm in this lesson notice them? What would?
2. Write an alarm that compares the new release with the old one at the same hour, half of the traffic each. How many questions does it need for r2?
3. Remove 12 of the 25 documents from the index. Which must-pass questions still pass? You cannot replay the model's replies for this one. Say why.
4. Add `cost so far today` to the service and stop at a limit. What does the user read when it is reached?

### Interview questions

**"Show me something you built." What do you say about this project?**
That it is a small assistant with a service around it: a key, a log line per request, a cost and latency report, an alarm on silent failures, and the postmortem of an incident that I simulated. I say what is recorded, what is computed, and that it has had no real users. Then I show the release that looked faster and cheaper and was worse.

**How do you monitor an LLM feature when you cannot check answers?**
I watch errors, time and cost, and one signal that depends on the content, such as the share of refusals, with a floor and a ceiling. Beside it a judged sample each day. Before each release, a few questions that must pass.

**A setting was renamed and a guard switched itself off. How do you prevent that?**
The service refuses to start when a guard's setting is missing or unknown. Off must be written down. A gate then asks questions that only pass with the guard on.

**What belongs in a cost report?**
Cost per request and per right answer, percentiles of time, the number of requests, the source of each number, and what is not included.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A release switches off the check behind the model. Why do errors, seconds and dollars stay the same, and which signal moves?

<div slot="answer">

The model gets the same request and writes the same reply, so tokens and time are equal, and the status is 200. The share of refusals falls, here from 42% to 0%.

</div>
</recall-q>
<recall-q id="r2">

Why must a service refuse to start with an empty caller key?

<div slot="answer">

A stranger who sends no key sends an empty text, and that equals the empty key. The door opens for everybody except your own callers.

</div>
</recall-q>
<recall-q id="r3">

A release is faster and cheaper than the last one. What do you look at before you are pleased?

<div slot="answer">

Whether it still answers. Refusals take few tokens. Compare the share of refusals and the cost per right answer.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-monitoring,google-sre-example-postmortem,google-sre-postmortem-culture,anthropic-pricing"></res-list>
