---
id: 12-production/alerts-worth-waking-for
title: Alerts worth waking up for
build: Targets for an AI service, a burn rate that says how fast the target is being missed, and three alerts tested on four simulated nights. One of them catches wrong answers that return status 200.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["latency-percentile", "eval-basics"]
widget: alerts-worth-waking-for
sources:
  - Google, The Site Reliability Workbook, ch. 5, Alerting on SLOs | https://sre.google/workbook/alerting-on-slos/ | opened 2026-12-26
  - Google, The Site Reliability Workbook, ch. 2, Implementing SLOs | https://sre.google/workbook/implementing-slos/ | opened 2026-12-26
  - Google, Site Reliability Engineering, ch. 6, Monitoring Distributed Systems | https://sre.google/sre-book/monitoring-distributed-systems/ | opened 2026-12-26
  - Google, Site Reliability Engineering, ch. 4, Service Level Objectives | https://sre.google/sre-book/service-level-objectives/ | opened 2026-12-26
  - Google, Site Reliability Engineering, ch. 11, Being On-Call | https://sre.google/sre-book/being-on-call/ | opened 2026-12-26
  - Anthropic, A postmortem of three recent issues | https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues | 2025-09-17
---

An alert is a request for a person's attention. At three in the morning that is expensive, so it has to be right. In most services an alert watches failed requests. An AI service has a second way to break: it answers quickly, returns status 200, and the answer is wrong. In this lesson you set a target for both, compute how fast each is being missed, and build three alerts. Two may wake somebody. One writes a ticket.

### What runs on this page

- **The nights are simulated.** Traffic, failures and wrong answers are numbers we chose. No service was measured and no model runs.
- **The method is Google's**, from its two books on site reliability engineering (SRE), read on 26 December 2026. The rules for wrong answers are ours, and the page says so each time.
- **The alert code is real.** Give it your own counts and it works.

## Predict

At 02:00 a new version of a prompt goes live. From then on half of the answers are wrong. Every request still returns 200, as fast as before. The team has three alerts:

- more than 1% of requests fail with a 5xx error
- the slowest 5% of requests take longer than 10 seconds
- a server's processor is more than 90% busy

<predict-q id="p-none" kind="number" answer="0">

How many of the three fire during the night?

<div slot="reveal">

**None.** Nothing failed, nothing was slow and no server was busy. The service is up, and it is misinforming half of its users.

Google's book on monitoring counted this as an error long before today's AI services. Its definition of a failed request includes one that fails "implicitly (for example, an HTTP 200 success response, but coupled with the wrong content)". What is new is how ordinary this failure is when a model writes the content.

</div>
</predict-q>

## Play

A target is set, and then something breaks. The chart shows how fast the target is being missed, measured over the last hour and over the last five minutes. Somebody is woken when both lines are above the dashed one. Three things to try:

1. Start with 20 bad events in 100 for 90 minutes. When does the page go out, and when does it stop?
2. Lower the damage step by step. At which value does the fast page never go out?
3. Set 100 bad in 100 and change the target to **90%**. What happens to the alert during a total failure?

<burn-lab id="burn"></burn-lab>

The player walks through the same incident, from the first bad minute to the end of the alarm.

<flow-player flow="one-page" input-from="#burn" title="One incident, two windows"></flow-player>

## The idea

Three terms, each built on the one before.

A **service level indicator** ([[SLI|sli]]) is the share of events that were good. "Good" is yours to define. For an AI service you need at least two definitions:

| Indicator | A good event | Counted on |
|---|---|---|
| **Answered** | The request succeeded within 10 seconds | Every request |
| **Right** | The answer passed a check | The answers that were judged, often a small sample |

A **service level objective** ([[SLO|slo]]) is the share you promise yourself, over a period. In this lesson: 99.5% answered and 90% right, over 30 days. These two numbers are ours. Yours come from what users accept and from what the service does today.

The [[error budget|error-budget]] is what the objective leaves over: 100% minus the SLO. It is the number of bad events you have decided to accept.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 214" role="img" aria-label="99.5 percent must be good, so 0.5 percent may be bad. Of 1,000,000 requests that is 5,000 bad ones. Burn rate is the bad share now divided by the bad share allowed.">
  <text x="12" y="30" font-size="20">99.5% must be good</text>
  <path class="ink" d="M40 40 L40 58 M33 50 L40 60 L47 50"/>
  <text x="12" y="82" font-size="20">0.5% may be bad</text>
  <text x="12" y="106" font-size="16" class="soft">5,000 in a million</text>
  <text x="12" y="150" font-size="19">burn = bad share now</text>
  <path class="ink" d="M70 160 L200 160"/>
  <text x="66" y="182" font-size="19">bad share allowed</text>
  <path class="ink hl" d="M10 194 Q100 201 218 193"/>
</svg>
</figure>

<predict-q id="p-budget" kind="number" answer="216000">

The service gets 43,200,000 requests in 30 days. The SLO for "answered" is 99.5%. How many requests may fail before the target is missed?

<div slot="reveal">

**216,000.** That is 0.5 in 100. It sounds like many. A total outage uses it up in 3.6 hours: the service gets 60,000 requests an hour.

</div>
</predict-q>

A budget turns "is this bad?" into arithmetic. The [[burn rate|burn-rate]] is the share of bad events now, divided by the share you allowed. Google's definition: "how fast, relative to the SLO, the service consumes the error budget". At a burn rate of 1 the budget lasts exactly 30 days. At 10 it lasts 3 days. If 20 in 100 requests fail and you allowed 0.5, you burn at 40, and the month's budget is gone in 18 hours.

You know this from money: the burn rate of a company and its runway. The comparison is close, with one difference. This budget comes back day by day, as old days leave the 30-day window.

Now the question that matters at 3 a.m. Is it worth waking somebody? Google's book on monitoring gives the tests. We shortened them to three:

1. **Are users being hurt, now or very soon?**
2. **Is there something to do that cannot wait until morning?**
3. **Does it take a person?** "If a page merely merits a robotic response, it shouldn't be a page."

An alert that wakes somebody is called a [[page|page-alert]]. A ticket waits for working hours.

| Alert | Hurt? | Urgent? | A person? | So |
|---|---|---|---|---|
| 20 in 100 requests fail | yes | yes | yes | page |
| Half of the answers are wrong | yes | yes: go back to the old prompt | yes | page |
| 1.5 in 100 fail, for days | yes, a few | no, the budget lasts ten days | yes | ticket |
| The model's API refuses requests, and every retry works | no | no | no | a graph |
| A processor is 95% busy | unknown | unknown | unknown | a graph |

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="Crossed out: alert on everything that could be a cause. Instead: alert on what users feel, and keep causes on a dashboard.">
  <text x="12" y="34" font-size="21">alert on every possible cause</text>
  <path class="ink no" d="M8 29 L286 22"/>
  <text x="12" y="80" font-size="21">alert on what users feel</text>
  <path class="ink hl" d="M10 89 Q130 96 236 88"/>
  <text x="12" y="114" font-size="16" class="soft">causes go on a graph. you open it after the page</text>
</svg>
</figure>

The first three rows are symptoms: something users feel. The last two are possible causes. Alert on symptoms. A busy processor may hurt nobody. If it does, the first row fires.

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

### Step 1: two indicators from one table of requests

Each row is one request. `judged` is `None` for half of them, because only a sample is checked. Decide what a good event is, and what to divide by.

<py-cell id="s1-sli" title="Step 1 · answered, and right">
<script type="text/x-python" data-part="starter">
rows = [
    {"status": 200, "ms": 2100,  "judged": "pass"},
    {"status": 200, "ms": 3400,  "judged": None},
    {"status": 200, "ms": 1900,  "judged": "fail"},
    {"status": 503, "ms": 60,    "judged": None},
    {"status": 200, "ms": 2700,  "judged": "pass"},
    {"status": 200, "ms": 14000, "judged": None},
    {"status": 200, "ms": 2200,  "judged": "fail"},
    {"status": 200, "ms": 2500,  "judged": None},
    {"status": 200, "ms": 3100,  "judged": "pass"},
    {"status": 200, "ms": 2000,  "judged": None},
]

def answered(rows):
    """The share of requests, in percent, that succeeded within 10 seconds."""
    good = [r for r in rows if ____]
    return 100 * len(good) / len(rows)

def right(rows):
    """The share of JUDGED answers, in percent, that passed. None when nothing was judged."""
    judged = [r for r in rows if ____]
    if not judged:
        return None
    return 100 * sum(r["judged"] == "pass" for r in judged) / len(judged)

print("status is 200:", 100 * sum(r["status"] == 200 for r in rows) / len(rows))
print("answered:     ", answered(rows))
print("right:        ", right(rows))
</script>
<script type="text/x-python" data-part="solution">
rows = [
    {"status": 200, "ms": 2100,  "judged": "pass"},
    {"status": 200, "ms": 3400,  "judged": None},
    {"status": 200, "ms": 1900,  "judged": "fail"},
    {"status": 503, "ms": 60,    "judged": None},
    {"status": 200, "ms": 2700,  "judged": "pass"},
    {"status": 200, "ms": 14000, "judged": None},
    {"status": 200, "ms": 2200,  "judged": "fail"},
    {"status": 200, "ms": 2500,  "judged": None},
    {"status": 200, "ms": 3100,  "judged": "pass"},
    {"status": 200, "ms": 2000,  "judged": None},
]

def answered(rows):
    """The share of requests, in percent, that succeeded within 10 seconds."""
    good = [r for r in rows if r["status"] == 200 and r["ms"] <= 10_000]
    return 100 * len(good) / len(rows)

def right(rows):
    """The share of JUDGED answers, in percent, that passed. None when nothing was judged."""
    judged = [r for r in rows if r["judged"] is not None]
    if not judged:
        return None
    return 100 * sum(r["judged"] == "pass" for r in judged) / len(judged)

print("status is 200:", 100 * sum(r["status"] == 200 for r in rows) / len(rows))
print("answered:     ", answered(rows))
print("right:        ", right(rows))
</script>
<script type="text/x-python" data-part="check">
_a, _r = answered(rows), right(rows)
assert _a != 90, "90% is what one test alone gives: status 200, or fast enough. One request failed and another took 14 seconds. Both tests must hold: r['status'] == 200 and r['ms'] <= 10_000."
assert _a == 80, f"8 of the 10 requests succeeded within 10 seconds, so answered is 80. Yours is {_a}. Both tests must hold: status 200 and ms <= 10_000."
assert _r != 30, "You divided by all ten rows. The five that nobody judged are not wrong, they are unknown. Keep only rows where r['judged'] is not None."
assert _r != 100, "You kept only the answers that passed, so the share is always 100. Keep every judged row, the failed ones too: r['judged'] is not None."
assert _r == 60, f"5 answers were judged and 3 passed, so right is 60. Yours is {_r}."
assert right([{"status": 200, "ms": 1, "judged": None}]) is None, "With nothing judged there is no share. Return None, not 100 and not 0."
</script>
<div data-hint>Two conditions joined by <code>and</code>: <code>r["status"] == 200</code> and <code>r["ms"] &lt;= 10_000</code>.</div>
<div data-hint>A row was judged when <code>r["judged"] is not None</code>.</div>
</py-cell>

Three numbers for the same ten requests: 90, 80 and 60. The status code gave the friendliest one.

### Step 2: the burn rate

From here on, time runs in minutes. `events` is a list with one pair per minute: how many events, and how many of them were bad. Compute the bad share in percent over the last `minutes`, and divide it by the share that the SLO allows.

<py-cell id="s2-burn" title="Step 2 · how fast is the budget going?" uses="slo">
<script type="text/x-python" data-part="starter">
def burn(events, now, minutes, slo):
    window = events[max(0, now - minutes):now]             # the last `minutes` minutes
    total = sum(t for t, b in window)
    bad = sum(b for t, b in window)
    if total == 0:
        return 0.0
    bad_share = 100 * bad / total                          # in percent
    return bad_share / ____                                # the share that the SLO allows, in percent

for bad in (1, 5, 15, 200, 1000):                          # bad requests in every 1,000
    hour = [(1000, bad)] * 60
    rate = burn(hour, 60, 60, slo=99.5)
    print(f"{bad:5} bad in 1,000: burn rate {rate:6.1f}   the month's budget lasts {30 * 24 / rate:7.1f} hours")
</script>
<script type="text/x-python" data-part="solution">
def burn(events, now, minutes, slo):
    window = events[max(0, now - minutes):now]             # the last `minutes` minutes
    total = sum(t for t, b in window)
    bad = sum(b for t, b in window)
    if total == 0:
        return 0.0
    bad_share = 100 * bad / total                          # in percent
    return bad_share / (100 - slo)                         # the share that the SLO allows, in percent

for bad in (1, 5, 15, 200, 1000):                          # bad requests in every 1,000
    hour = [(1000, bad)] * 60
    rate = burn(hour, 60, 60, slo=99.5)
    print(f"{bad:5} bad in 1,000: burn rate {rate:6.1f}   the month's budget lasts {30 * 24 / rate:7.1f} hours")
</script>
<script type="text/x-python" data-part="check">
_h = [(1000, 200)] * 60
_g = burn(_h, 60, 60, 99.5)
assert abs(_g - 20 / 99.5) > 1e-6, "You divided by the SLO. The budget is what the SLO leaves over: 100 - slo."
assert abs(_g - 40) < 1e-6, f"20 in 100 fail and 0.5 in 100 may, so the burn rate is 20 / 0.5 = 40. Yours is {_g}. Mind the brackets: bad_share / (100 - slo)."
assert abs(burn([(20, 10)] * 60, 60, 60, 90) - 5) < 1e-6, "Half of the answers wrong against an SLO of 90% is 50 / 10 = 5. The SLO must come from the argument `slo`, not be fixed at 99.5."
assert abs(burn([(1000, 0)] * 60 + [(1000, 5)] * 5, 65, 5, 99.5) - 1) < 1e-6, "Keep the first line: only the last `minutes` minutes before `now` count."
</script>
<div data-hint>With an SLO of 99.5%, the allowed share is 0.5%. That is <code>100 - slo</code>.</div>
<div data-hint>Division comes before subtraction, so the brackets are needed: <code>bad_share / (100 - slo)</code>.</div>
</py-cell>

Now one number means the same for every service: 1 is on target, and anything above 1 will miss it if it lasts.

### Step 3: fire on two windows

A long window avoids false alarms, because a short blip barely moves it. It also keeps ringing long after the fix, because the bad minutes stay inside it. So Google's workbook adds a short window, and asks for both: "A good guideline is to make the short window 1/12 the duration of the long window."

The incident below: 20 in 100 requests fail for 40 minutes, and then it is fixed. The threshold of 14.4 is the workbook's starting point for one hour. At that rate one hour uses 2% of the month's budget.

<py-cell id="s3-fires" title="Step 3 · the alert" uses="slo" needs="s2-burn">
<script type="text/x-python" data-part="starter">
def fires(events, now, long, short, threshold, slo):
    long_burn = burn(events, now, long, slo)
    short_burn = burn(events, now, short, slo)
    return ____                                            # both must be above the threshold

events = night(answered_bad=200, minutes=40)["answered"]   # normal days, then 40 bad minutes, then normal again
start = BEFORE                                             # the first bad minute

for minute in (5, 21, 22, 40, 43, 44, 78, 79):
    now = start + minute
    print(f"minute {minute:2}: last hour {burn(events, now, 60, 99.5):5.1f}   last 5 minutes {burn(events, now, 5, 99.5):5.1f}   ",
          "PAGE" if fires(events, now, 60, 5, 14.4, 99.5) else "-")
</script>
<script type="text/x-python" data-part="solution">
def fires(events, now, long, short, threshold, slo):
    long_burn = burn(events, now, long, slo)
    short_burn = burn(events, now, short, slo)
    return long_burn > threshold and short_burn > threshold       # both must be above the threshold

events = night(answered_bad=200, minutes=40)["answered"]   # normal days, then 40 bad minutes, then normal again
start = BEFORE                                             # the first bad minute

for minute in (5, 21, 22, 40, 43, 44, 78, 79):
    now = start + minute
    print(f"minute {minute:2}: last hour {burn(events, now, 60, 99.5):5.1f}   last 5 minutes {burn(events, now, 5, 99.5):5.1f}   ",
          "PAGE" if fires(events, now, 60, 5, 14.4, 99.5) else "-")
</script>
<script type="text/x-python" data-part="check">
_e = night(answered_bad=200, minutes=40)["answered"]
_at = lambda m: fires(_e, BEFORE + m, 60, 5, 14.4, 99.5)
assert _at(22) and _at(40), "At minute 22 the last hour burns at 14.8 and the last five minutes at 40. Both are above 14.4, so the alert must fire."
assert not _at(5), "It fired at minute 5, when only the short window was above the threshold. Both must be: use `and`, not `or`."
assert not _at(60), "It still fires at minute 60, twenty minutes after the fix. The last five minutes are clean by then. Both windows must be above the threshold."
assert not fires([(1000, 72)] * 60, 60, 60, 5, 15, 99.5), "The threshold is an argument. Compare with `threshold`, not with 14.4."
</script>
<div data-hint>Compare each of the two numbers with <code>threshold</code>.</div>
<div data-hint>Join the comparisons with <code>and</code>: the long window says it is serious, the short one says it is still happening.</div>
</py-cell>

The page goes out at minute 22, and the alarm is over at minute 44, four minutes after the fix. With the long window alone it would ring until minute 78.

<figure class="hand-note">
<svg viewBox="0 0 440 122" role="img" aria-label="Last hour: is it serious? Last 5 minutes: is it still going on? Wake somebody only when both say yes.">
  <text x="12" y="32" font-size="20">last hour</text><text x="164" y="32" font-size="20">is it serious?</text>
  <text x="12" y="66" font-size="20">last 5 minutes</text><text x="164" y="66" font-size="20">is it still going on?</text>
  <path class="ink" d="M352 16 Q366 18 362 34 Q360 42 370 44 Q360 46 362 54 Q366 70 352 72"/>
  <text x="12" y="106" font-size="19">wake somebody only when both say yes</text>
  <path class="ink hl" d="M10 114 Q160 120 322 112"/>
</svg>
</figure>

### Step 4: three alerts, four nights

Now the whole set. The rules for "answered" use the workbook's windows and burn rates. The rule for wrong answers is ours: page when more than 30 in 100 judged answers were wrong, over an hour and over the last five minutes. Turn that share into a burn rate. The SLO is 90%. Then decide what each night deserves.

<py-cell id="s4-nights" title="Step 4 · replay four nights" uses="slo">
<script type="text/x-python" data-part="starter">
WRONG_ANSWERS = ____                       # the burn rate when 30 in 100 are wrong and 10 in 100 are allowed

RULES = [
    # indicator   what happens   long  short  burn rate
    ("answered", "page",           60,    5,  14.4),
    ("answered", "page",          360,   30,  6),
    ("right",    "page",           60,    5,  WRONG_ANSWERS),
    ("answered", "ticket",       4320,  360,  1),          # three days and six hours
    ("right",    "ticket",       4320,  360,  1),
]

def verdict(fired):
    """fired: a list of "page" and "ticket", one for each rule that fired. Page beats ticket beats "sleep"."""
    ____

for name, events in NIGHTS.items():
    fired = []
    for indicator, action, long, short, threshold in RULES:
        hit = when(events[indicator], long, short, threshold, SLO[indicator])     # (first, last) minute, or None
        if hit:
            fired.append(action)
            print(f"   {action:6} at minute {hit[0]:4}: {indicator} above {threshold} over {long} minutes")
    print(f"{name}: {verdict(fired)}\n")
</script>
<script type="text/x-python" data-part="solution">
WRONG_ANSWERS = 30 / 10                    # the burn rate when 30 in 100 are wrong and 10 in 100 are allowed

RULES = [
    # indicator   what happens   long  short  burn rate
    ("answered", "page",           60,    5,  14.4),
    ("answered", "page",          360,   30,  6),
    ("right",    "page",           60,    5,  WRONG_ANSWERS),
    ("answered", "ticket",       4320,  360,  1),          # three days and six hours
    ("right",    "ticket",       4320,  360,  1),
]

def verdict(fired):
    """fired: a list of "page" and "ticket", one for each rule that fired. Page beats ticket beats "sleep"."""
    if "page" in fired:
        return "page"
    if "ticket" in fired:
        return "ticket"
    return "sleep"

for name, events in NIGHTS.items():
    fired = []
    for indicator, action, long, short, threshold in RULES:
        hit = when(events[indicator], long, short, threshold, SLO[indicator])     # (first, last) minute, or None
        if hit:
            fired.append(action)
            print(f"   {action:6} at minute {hit[0]:4}: {indicator} above {threshold} over {long} minutes")
    print(f"{name}: {verdict(fired)}\n")
</script>
<script type="text/x-python" data-part="check">
assert WRONG_ANSWERS != 30, "30 is the share of wrong answers, not a burn rate. Divide it by the share that is allowed: 100 - 90 = 10."
assert abs(WRONG_ANSWERS - 3) < 1e-9, f"30 in 100 wrong against 10 in 100 allowed is a burn rate of 30 / 10 = 3. Yours is {WRONG_ANSWERS}."
assert verdict(["ticket", "page"]) == "page" and verdict(["page", "ticket"]) == "page", f"One rule says page and another says ticket. Somebody must be woken, whatever the order. Yours says {verdict(['ticket', 'page'])!r}. Test for 'page' first."
assert verdict(["ticket", "ticket"]) == "ticket", f"Only tickets fired, so the verdict is 'ticket'. Yours is {verdict(['ticket', 'ticket'])!r}."
assert verdict([]) == "sleep", f"No rule fired, so the verdict is 'sleep'. Yours is {verdict([])!r}."
</script>
<div data-hint>The burn rate is the bad share divided by the allowed share: <code>30 / 10</code>.</div>
<div data-hint>Three returns: <code>"page"</code> if it is in the list, else <code>"ticket"</code> if that is in the list, else <code>"sleep"</code>.</div>
</py-cell>

Read the four verdicts as the person on call would:

- **Provider down for 3 minutes: sleep.** Every request failed for three minutes, which cost 1.4% of the month's budget. It was over before you could have found your laptop.
- **Bad deploy: page**, at minute 22.
- **Slow leak: ticket**, after 1,235 minutes, about 20 hours. Somebody fixes it during the day.
- **Bad prompt: page**, at minute 34. This is the night from Predict. The first two rules saw nothing.

## Break it

<break-it id="b1">

**Experiment 1: copy the numbers to another target.** Your quality SLO is 90%. A colleague copies the workbook's first rule for it: burn rate 14.4 over one hour and five minutes. Then the worst happens, and for two hours every single answer is wrong.

<predict-q id="b1-p" kind="choice">

When does the copied alert fire?

- After about 5 minutes
- After about 9 minutes
- After one hour
- <span data-correct>Never</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the alert that cannot fire" uses="slo">
<script type="text/x-python" data-part="starter">
all_wrong = night(right_bad=20, minutes=120)["right"]          # 20 of 20 judged answers are wrong

print("copied rule, 14.4:", when(all_wrong, 60, 5, 14.4, slo=90))
print("our rule, 3:      ", when(all_wrong, 60, 5, 3, slo=90))
print()
print("SLO      highest possible burn rate")
for slo in (99.9, 99.5, 99, 95, 93, 90):
    highest = 100 / (100 - slo)                               # everything is bad
    print(f"{slo:5}%   {highest:6.1f}   ", "14.4 can fire" if highest > 14.4 else "14.4 can NEVER fire")
</script>
</py-cell>

<div slot="why">

**Never.** You cannot have more than 100 bad events in 100. With 10 allowed, the burn rate stops at 10.

The workbook warns about exactly this. For a service with a 90% target, a total outage uses only 1.4% of the budget in an hour, so "this alert could never fire". For the quality of a model's answers, a target near 90% is easy to end up with, because a model that is right 99.9% of the time is hard to find. So check this first whenever you copy the table.

There is a second reading. The arithmetic says that a night of wrong answers does not endanger the month's target, so nobody needs to wake up. If that feels wrong, the budget does not describe the harm. Then choose the threshold from the harm, as Step 4 did: more than 30 in 100 wrong for an hour is worth a person's sleep. And test every rule against a total failure, on paper, before you need it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a quiet service.** Another service gets 10 requests an hour. It is healthy: about 2 requests in 1,000 fail. The SLO is 99.5% and the alert is the one from Step 3.

<predict-q id="b2-p" kind="number" answer="20">

One request in one hour fails. What is the burn rate over that hour?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · 30 days of a healthy, quiet service" uses="slo">
<script type="text/x-python" data-part="starter">
quiet = quiet_service(days=30, per_hour=10, bad_in_1000=2)
print("requests in 30 days:", sum(t for t, _ in quiet), "  failed:", sum(b for _, b in quiet))
print("pages:                          ", separate_alarms(quiet, 60, 5, 14.4, 99.5))
print("pages, with at least 2 failures:", separate_alarms(quiet, 60, 5, 14.4, 99.5, at_least=2))
</script>
</py-cell>

<div slot="why">

**20.** One in ten is 10%, and 10 ÷ 0.5 = 20. That is above 14.4, so every failure pages somebody: 18 failures, 18 pages in a month, and nothing was wrong.

A share needs a crowd. With ten events in the window, the only possible bad shares are 0, 10, 20 and so on. Asking for at least two failures silences all 18 here, at a price: a real problem is noticed one failure later.

The workbook's own options for quiet services are to send artificial requests, to watch several small services as one, to change the product so that one failure hurts less, or to lower the target or lengthen the window.

Your AI service can have this problem even when it is busy. The indicator "right" rests on the judged sample. A service with 1,000 requests a minute that judges 10 answers an hour is a quiet service. Go deeper computes how many you need.

</div>
</break-it>

## In real models

What we expect to last:

- **Status 200 says that a reply arrived.** An AI service needs a second indicator, about what the reply said.
- **Alert on what users feel.** Put causes on a graph that you open afterwards.
- **A burn rate beats a fixed error threshold**, because it says how long you have.
- **Every number in a copied rule belongs to somebody else's target.** Check that it can fire at all.
- **An alert without an action is a notification.** For wrong answers a common first action is to go back to the last good version of a prompt, a model or a search index.

<right-now checked="2026-12-26">

**Google's starting points**, for an SLO of 99.9% over 30 days. <claim-tag kind="documented"></claim-tag> The workbook calls its budget shares "reasonable starting numbers", and says that the right ones "depend on the service and the baseline page load".

| What happens | Long window | Short window | Burn rate | Budget used |
|---|---|---|---|---|
| Page | 1 hour | 5 minutes | 14.4 | 2% |
| Page | 6 hours | 30 minutes | 6 | 5% |
| Ticket | 3 days | 6 hours | 1 | 10% |

**How often is too often?** The SRE book derives a limit. An incident takes 6 hours to handle, follow-up included, so "the maximum number of incidents per day is 2 per 12-hour on-call shift". It says the likely median should be 0.

Sources: [SRE Workbook, ch. 5](https://sre.google/workbook/alerting-on-slos/) · [SRE Book, ch. 11](https://sre.google/sre-book/being-on-call/)

</right-now>

### Quality fell, and detection was hard

Read the problem and decide what you would have measured. Then open the card.

<wild-card id="anthropic-three-bugs-quality" ask></wild-card>

### The three alerts, written out

A page should arrive with everything the person needs. This is the set from Step 4, in a form you can adapt.

| | 1. Not answered | 2. Wrong answers | 3. Slow burn |
|---|---|---|---|
| **Users feel** | Errors, or no reply in 10 seconds | Wrong answers | A few more failures than promised |
| **Fires when** | Burn 14.4 over 1 h and 5 min, or 6 over 6 h and 30 min | More than 30 in 100 judged answers wrong, over 1 h and 5 min | Burn 1 over 3 days and 6 h, for either indicator |
| **Goes to** | The person on call | The person on call | A ticket |
| **First action** | Check the provider, then switch route or go back one release | Go back to the last good prompt, model or index | Group the failures by cause, during the day |
| **Look at** | [Traces](#/l/12-production/traces) with an error or a timeout | Traces of judged failures: version, passages found, finish reason | The same, over three days |

**What to do with this as an engineer**

1. Write two indicators, answered and right. For each, say what is counted and what it is divided by.
2. Set the targets from what the service does today, then agree on them with whoever owns the product.
3. Replay old incidents and quiet weeks through the rules before you connect them to a phone.
4. Give each alert one owner and one first action. If you cannot name the action, it is a graph.
5. After every page, write down whether somebody had to do something. Delete the alerts for which the answer stays no.

## Go deeper

### Where 14.4 comes from

A rule starts from a decision: how much of the budget may go before somebody is woken? If 2% may go in one hour, the budget is going 0.02 × 720 = 14.4 times faster than planned, because 30 days have 720 hours.

**burn rate = share of the budget × hours in the period ÷ hours in the window**

The second question is how long the alert takes. The long window starts out clean and fills with bad minutes. It passes the threshold when enough of it is bad: window × threshold ÷ burn rate now. If the damage never exceeds the threshold, the answer is never.

<py-cell id="d1-rules" title="Exercise · make a rule, and time it">
<script type="text/x-python" data-part="starter">
def threshold(budget_share, window_hours, period_hours=720):
    """budget_share: 0.02 means 2% of the budget."""
    return ____

def minutes_to_fire(bad_percent, slo, limit, window_minutes):
    """Minutes of damage before the long window passes the limit. None if it never does."""
    now = bad_percent / (100 - slo)                      # the burn rate while the damage lasts
    if ____:
        return None
    return round(window_minutes * limit / now, 1)

for share, hours in [(0.02, 1), (0.05, 6), (0.10, 72)]:
    print(f"{share:4.0%} of the budget in {hours:2} h: burn rate {threshold(share, hours):.1f}")
print()
for bad in (100, 20, 8, 5):
    print(f"{bad:3} in 100 fail, SLO 99.5%:", minutes_to_fire(bad, 99.5, 14.4, 60))
print("all answers wrong, SLO 90%:", minutes_to_fire(100, 90, 14.4, 60))
</script>
<script type="text/x-python" data-part="solution">
def threshold(budget_share, window_hours, period_hours=720):
    """budget_share: 0.02 means 2% of the budget."""
    return budget_share * period_hours / window_hours

def minutes_to_fire(bad_percent, slo, limit, window_minutes):
    """Minutes of damage before the long window passes the limit. None if it never does."""
    now = bad_percent / (100 - slo)                      # the burn rate while the damage lasts
    if now <= limit:
        return None
    return round(window_minutes * limit / now, 1)

for share, hours in [(0.02, 1), (0.05, 6), (0.10, 72)]:
    print(f"{share:4.0%} of the budget in {hours:2} h: burn rate {threshold(share, hours):.1f}")
print()
for bad in (100, 20, 8, 5):
    print(f"{bad:3} in 100 fail, SLO 99.5%:", minutes_to_fire(bad, 99.5, 14.4, 60))
print("all answers wrong, SLO 90%:", minutes_to_fire(100, 90, 14.4, 60))
</script>
<script type="text/x-python" data-part="check">
_t = threshold(0.02, 1)
assert abs(_t - 14.4) < 1e-6, f"2% of 720 hours is 14.4 hours' worth of budget, spent in 1 hour: 0.02 * 720 / 1. Yours is {_t}."
assert abs(threshold(0.05, 6) - 6) < 1e-6, f"5% in 6 hours is 0.05 * 720 / 6 = 6. Yours is {threshold(0.05, 6)}. Divide by the window."
assert abs(threshold(0.02, 1, 168) - 3.36) < 1e-6, "Use the argument period_hours, not a fixed 720. For a 7-day SLO the same decision gives 3.36."
assert minutes_to_fire(100, 90, 14.4, 60) is None, "With an SLO of 90% the burn rate cannot exceed 10, so a limit of 14.4 is never passed. Return None when now <= limit."
assert minutes_to_fire(5, 99.5, 14.4, 60) is None, "5 in 100 against 0.5 allowed is a burn rate of 10, below 14.4. The result should be None."
_m = minutes_to_fire(20, 99.5, 14.4, 60)
assert _m is not None and abs(_m - 21.6) < 1e-6, f"20 in 100 burns at 40, so 60 * 14.4 / 40 = 21.6 minutes. Yours is {_m}."
</script>
<div data-hint>In words: the share, times the hours in the period, divided by the hours in the window.</div>
<div data-hint>The rule can only fire when the damage burns faster than the limit. So it never fires when <code>now &lt;= limit</code>.</div>
</py-cell>

21.6 minutes, and the simulated night said 22, because it counts whole minutes. A total failure is noticed after 4.3 minutes. The rule is slow where there is time and fast where there is none. A fixed "wait before you alert" setting does not do that. The workbook advises against it: with a one-hour wait, "a 100% outage alerts after one hour, the same detection time as a 0.2% outage".

### How many answers must be judged?

The indicator "right" rests on a sample, and samples are noisy. Take a service that is just on target: 10 in 100 answers are wrong. By luck, a sample can hold far more. How often does a sample of `n` show more than 30 in 100 wrong? Say each answer is wrong or not independently of the others. Then the chance of exactly `k` wrong ones is the binomial formula: the number of ways to choose `k` of `n`, times 0.1 to the power `k`, times 0.9 to the power `n − k`.

<py-cell id="d2-sample" title="Exercise · false alarms from a small sample">
<script type="text/x-python" data-part="starter">
from math import comb

def chance_exactly(k, n, p):
    """The chance that exactly k of n answers are wrong, when each is wrong with chance p."""
    return comb(n, k) * p**k * ____

def chance_above(limit_percent, n, p):
    """The chance that MORE than limit_percent of n answers are wrong."""
    return sum(chance_exactly(k, n, p) for k in range(n + 1) if ____)

print("judged per hour   alarms by luck in 1,000 hours   half really wrong: noticed")
for n in (5, 10, 20, 60, 200):
    print(f"{n:15}   {1000 * chance_above(30, n, 0.10):29.2f}   {chance_above(30, n, 0.50):26.1%}")
</script>
<script type="text/x-python" data-part="solution">
from math import comb

def chance_exactly(k, n, p):
    """The chance that exactly k of n answers are wrong, when each is wrong with chance p."""
    return comb(n, k) * p**k * (1 - p)**(n - k)

def chance_above(limit_percent, n, p):
    """The chance that MORE than limit_percent of n answers are wrong."""
    return sum(chance_exactly(k, n, p) for k in range(n + 1) if 100 * k > limit_percent * n)

print("judged per hour   alarms by luck in 1,000 hours   half really wrong: noticed")
for n in (5, 10, 20, 60, 200):
    print(f"{n:15}   {1000 * chance_above(30, n, 0.10):29.2f}   {chance_above(30, n, 0.50):26.1%}")
</script>
<script type="text/x-python" data-part="check">
_one = chance_exactly(1, 2, 0.1)
assert abs(_one - 0.18) < 1e-9, f"Two answers, each wrong with chance 0.1. Exactly one wrong: 2 * 0.1 * 0.9 = 0.18. Yours is {_one}. The other n - k answers are right, each with chance 1 - p: (1 - p)**(n - k)."
assert abs(sum(chance_exactly(k, 7, 0.3) for k in range(8)) - 1) < 1e-9, "The chances of 0, 1, 2 … n wrong answers must add up to 1."
_ten = chance_above(30, 10, 0.1)
assert abs(_ten - 0.0701908264) > 1e-6, "You counted exactly 30% as above. The rule says MORE than: 100 * k > limit_percent * n."
assert abs(_ten - 0.0127951984) < 1e-9, f"With 10 judged answers, more than 30% means 4 or more: about 12.8 times in 1,000. Yours is {1000 * _ten:.1f}. Compare k as a share of n: 100 * k > limit_percent * n."
</script>
<div data-hint>If <code>k</code> answers are wrong, the other <code>n - k</code> are right, each with chance <code>1 - p</code>.</div>
<div data-hint><code>k</code> of <code>n</code> is more than the limit when <code>100 * k > limit_percent * n</code>.</div>
</py-cell>

With 5 judged answers an hour, luck alone raises an alarm in 81 of 1,000 hours, which is about twice a day. With 10 it is 13 in 1,000. With 60 it practically never happens, and a real collapse is noticed almost every time. These are single hours that do not overlap. A rule that is evaluated every minute gets more chances to be unlucky, and the short window works against that. The habit matters more than the exact numbers: **compute the noise of an indicator before you give it a phone number.**

Our simulated service judges 20 answers a minute, or 28,800 a day. If a model does the judging, that is a bill, and this arithmetic tells you how far you can cut it.

### The judge is part of the alert

- **It is late.** A check that runs twenty minutes after the answer adds twenty minutes to every detection time above.
- **It can be wrong.** Suppose 5 in 100 answers are really wrong. The judge misses a fifth of those, and fails 5 in 100 of the good ones. It reports 5 × 0.8 + 95 × 0.05 = 8.75 in 100. Compare its verdicts with a person's before you set the target. The lessons on evals build that comparison.
- **It can stop.** With nothing judged, the share of wrong answers is not zero. It is unknown. Your `right` returns `None` for that reason, but `burn` returns 0 for an empty window. So add a rule: no verdicts for an hour is a ticket.
- **It can change.** A new version of the judge moves the indicator while the service stays the same. Version it like a prompt.

Cheaper signals can be counted on every answer, without a judge: empty replies, replies that do not parse, replies cut off at the output limit, refusals, searches that found nothing. Each is a rough sign of quality. They make good graphs, and tickets when they drift. Whether one deserves to wake somebody is decided by the same three questions. How to build and watch them is the subject of [quality monitoring](#/l/12-production/quality-monitoring-and-drift).

### Choosing the targets

- **Not 100%.** The workbook: "100% reliability is the wrong target". With no budget, every change is forbidden and every failure is an emergency.
- **Start from today.** Measure for a few weeks, and set the target a little below what the service does. A target that is missed on its first day teaches everyone to ignore it.
- **Split by harm.** A wrong answer about opening hours and a wrong answer about the dose of a medicine are not the same event. Give the dangerous kind its own indicator, or its own rule: one confirmed case can be a page.
- **Agree on what happens when the budget is gone.** The workbook asks for a written policy, and names a freeze on changes as one common action. For an AI service, that policy should name prompts and models. They are releases too.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| A shorter long window | Earlier alarms | More false ones, more noise from small samples |
| A higher threshold | Quiet nights | Slow damage goes unnoticed, so you need the ticket rule |
| A bigger judged sample | A steadier indicator | A bigger bill |
| A stricter quality target | A better promise | A model may never reach it, and the alert becomes noise |
| One indicator for everything | One graph | A total failure of a small feature disappears in the average |

The last row matters for AI services. If the assistant for refunds is 3% of traffic and gives only wrong answers, the total moves by about 3 points. Compute the indicators per feature, and per model and prompt version.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The alert has never fired | It cannot: the target is too low for the threshold | Compute 100 ÷ (100 − SLO) and compare |
| It fires in the quiet hours of the night | Little traffic, so one failure is a large share | Count the events in the window |
| It keeps ringing after the fix | No short window | Replay the incident with both |
| Quality looks perfect | Nothing was judged, and "no data" was counted as good | Alert on missing verdicts |
| Wrong answers rise after a judge update | The judge changed, not the service | Judge an old fixed set with both versions |
| Three messages for one incident | Several rules saw the same damage. The bad deploy in Step 4 fires three | Send only the most urgent one |
| Everyone mutes the channel | Alerts without an action | Go through a month of them. Delete those that led to nothing |

### Interview questions

**Your chatbot returns 200 for everything and users say it got worse. What do you alert on?**
A second indicator: the share of judged answers that pass, on a sample of live traffic. Page when it collapses, with a threshold chosen from the harm and a sample large enough to trust. The first action is to go back to the last good version.

**Why burn rate, and not "error rate above 1%"?**
A fixed threshold does not know the target. One percent is a disaster at 99.99% and fine at 95%. The burn rate says how fast the budget goes, so one rule works for many services and the urgency is in the number.

**Why two windows?**
The long one shows that the damage is large enough to matter. The short one shows that it is still going on, so the alarm stops soon after the fix.

**You set a quality SLO of 90% and copied the standard rules. What is wrong?**
The highest possible burn rate is 10, so the rule at 14.4 can never fire, and the one at 6 needs more than 60 in 100 answers to be wrong. Choose the threshold yourself and test it against a total failure.

**The provider returned many 429 errors last night and nobody was woken. Is that a bug in the alerts?**
Not if retries worked and users got their answers in time. That is a cause without a symptom. It belongs on a graph, and in a ticket if it grows, because it uses up the room you have for a real problem.

### Harder exercises

1. Let a bad prompt run for two days, with 8, then 7, then 6 wrong answers in 20 judged ones. When does our rule fire, and what catches the case it misses?
2. Build a night in which the provider is down for 3 minutes in every hour, for a day. No single hour passes 14.4. Which rule fires, and after how long?
3. Write `most_urgent(fired)` that gets a list of rules with the minute each fired, and sends one message for one incident instead of three.
4. Write down a real or invented week of your own service as minutes, and find the highest threshold that would still have caught every incident you care about.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="6, and 5 days">

The SLO is 99%. In the last hour 6 in 100 requests failed. What is the burn rate, and how long would the month's budget last?

<div slot="answer">

6 ÷ (100 − 99) = 6. The budget for 30 days would be gone in 5 days.

</div>
</recall-q>
<recall-q id="r2">

Why does the standard rule "burn rate above 14.4" fail for a quality target of 90%, and what do you do instead?

<div slot="answer">

With 10 in 100 allowed, the burn rate cannot exceed 10, so the rule never fires, not even when every answer is wrong. Choose the threshold from the harm, for example 30 in 100 wrong, which is a burn rate of 3. Then test the rule against a total failure.

</div>
</recall-q>
<recall-q id="r3">

Name the three questions an alert must pass before it may wake somebody. What do they say about "a processor is 95% busy"?

<div slot="answer">

Are users being hurt, now or very soon? Is there something to do that cannot wait until morning? Does it take a person? A busy processor does not pass the first: it is a possible cause, and it does not say that anybody is hurt. It belongs on a graph.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-workbook-alerting,google-sre-workbook-slos,google-sre-monitoring,google-sre-slos,google-sre-being-on-call,anthropic-three-issues-postmortem"></res-list>
