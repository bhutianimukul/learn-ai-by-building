---
id: 12-production/versioning-prompts-and-models
title: Versioning prompts and models in production
build: A release log for prompts, models and settings, a receipt stored with every answer, a function that goes from one answer back to the change behind it, and a calendar that says when each model may stop.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["api-request", "max-output-tokens"]
widget: versioning-prompts-and-models
sources:
  - Anthropic, Model deprecations | https://platform.claude.com/docs/en/about-claude/model-deprecations | opened 2026-12-26
  - Anthropic, Model IDs and versioning | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions | opened 2026-12-26
  - OpenAI, Deprecations | https://developers.openai.com/api/docs/deprecations | opened 2026-12-26
  - Google, Gemini deprecations | https://aistudio.google.com/docs/deprecations | opened 2026-12-26
---

A customer sends a screenshot of a strange answer from last Tuesday. Which prompt wrote it, on which model, with which settings? [Prompts are code: versioning](#/l/8-building/prompt-versioning) gave a prompt an id and a gate before release. This lesson is about what happens after the release. You build the record that takes you from one answer back to the change that caused it, and a calendar for the part you do not control: the model belongs to a vendor, and one day it stops.

### What runs on this page

- **The 20 days of answers are a simulation.** The model is a stand-in: a rule that says "right" or "wrong", with chances we invented. The names `vendor-m-1` and `vendor-m-2` are invented too.
- **The retirement dates are real.** We read them on the vendors' own pages on 26 December 2026. They change, so look them up again.

## Predict

Your app has asked for the model `gemini-4-argon` since October. Google's page lists 15 December 2026 as its shutdown date. You missed the notice and changed nothing.

<predict-q id="p-after" kind="choice">

What happens to your existing project's requests on 16 December?

- They fail with an error
- The same model answers for a few more weeks
- <span data-correct>Another model answers them, at that model's price</span>

<div slot="reveal">

**Another model answers.** Google's page: "Effective December 15, 2026, API requests to `gemini-4-argon` from existing projects automatically route to `gemini-4-carbon` at Gemini Carbon rates."

No request fails and no deploy happens on your side. Your code still says `gemini-4-argon`. Other vendors do the opposite: at Anthropic, "requests to retired models fail". An outage wakes somebody up. This does not, unless you record which model really answered.

</div>
</predict-q>

## Play

Twenty simulated days of a help assistant, with three releases in them. Someone asks you about one answer. How much you can say depends on what was stored beside it.

1. Choose **during a rollout** and read the list. Then switch what was stored from **only the time** to **the release id**.
2. Choose **16 December** with **the release id**. One line is still not known. Switch to **the whole receipt**.
3. Look at the bars. On which days does the quality drop, and which drops have a release under them?

<release-lab id="lab"></release-lab>

The player takes the answer you picked and walks back to its cause.

<flow-player flow="answer-to-change" input-from="#lab" title="From one answer back to the change"></flow-player>

## The idea

<catch-up id="api-request">

In this lesson: the request names a model and a reply cap. The reply carries a model name of its own, and we store both.

</catch-up>

Three things you control decide a reply: the prompt, the model id and the settings. You keep two records about them.

| Record | One row per | It answers |
|---|---|---|
| The [[release log|release-log]] | change | What changed, when, who did it, and why |
| The [[receipt|answer-receipt]] | answer | What produced this one |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="An answer points to its receipt, the receipt names a release, and the release names a person and a reason. The model that answered is written on the receipt only, because the vendor decides it.">
  <text x="14" y="30" font-size="20">a strange answer</text>
  <path class="ink" d="M40 40 L40 62 M33 53 L40 64 L47 53"/>
  <text x="14" y="88" font-size="20">its receipt: release r3</text>
  <path class="ink" d="M40 98 L40 120 M33 111 L40 122 L47 111"/>
  <text x="14" y="146" font-size="20">r3: who, why, what</text>
  <path class="ink hl" d="M12 154 Q90 161 186 153"/>
  <text x="14" y="192" font-size="16" class="soft">the model that ANSWERED is</text>
  <text x="14" y="212" font-size="16" class="soft">on the receipt only. the</text>
  <text x="14" y="232" font-size="16" class="soft">vendor decides it, not you</text>
</svg>
</figure>

A *version* is content, a *release* is an event. If you undo a prompt, the old content is back, but the undo is a new event with its own time, person and reason. So the log only grows, and it never edits a row.

You know this from deploys: a deploy history, and a build number in every log line. The comparison stops at the model. Your binary does not change after you ship it. A hosted model has a second owner.

A *pinned* model id names one [[snapshot|model-snapshot]], which the vendor promises not to change. It holds for a while. Then the model reaches its [[retirement date|model-retirement]], and one of two things happens to requests that still name it.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="A pinned model id is stable until its retirement date. After that date either requests fail, which you notice, or another model answers under the same id, which you do not notice.">
  <text x="12" y="34" font-size="19">pinned: same model every day</text>
  <path class="ink" d="M12 60 L262 60"/>
  <path class="ink hl" d="M262 42 L262 80"/>
  <text x="222" y="100" font-size="16">the date</text>
  <path class="ink no" d="M270 54 L322 34"/>
  <text x="330" y="38" font-size="18">requests fail</text>
  <path class="ink" d="M270 66 L322 92 M310 92 L324 93 L316 81"/>
  <text x="330" y="98" font-size="18">another model</text>
  <text x="330" y="118" font-size="18">answers</text>
  <text x="12" y="140" font-size="16" class="soft">the first one pages you. the second one does not.</text>
  <text x="12" y="162" font-size="16" class="soft">so: a calendar for the date, a receipt for the rest</text>
</svg>
</figure>

<predict-q id="p-days" kind="number" answer="27">

Anthropic lists 22 January 2027 as the retirement date of `claude-opus-4-5-20251101`. Today is 26 December 2026. How many days are left?

<div slot="reveal">

**27.** Five days until 31 December, then 22 more. If testing a new model and moving to it takes you 30 days, you are already 3 days late. The date that matters is the one on which you have to start.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Times are minutes since 1 December 00:00, and `when(minutes)` prints them.

### Step 1: a log that only grows

Each row stores what changed and also the whole configuration after the change. Then you never have to replay old rows to know what release r2 was.

<py-cell id="s1-log" title="Step 1 · one row per change" uses="releases">
<script type="text/x-python" data-part="starter">
def add_release(log, at, by, why, change):
    before = log[-1]["config"] if log else {}
    if not why.strip():
        raise ValueError("a release needs a reason")
    changed = {}
    for field, value in change.items():
        if before.get(field) != value:
            changed[field] = ____                  # [the value before, the value after]
    if not changed:
        raise ValueError("nothing changed")
    log.append({"id": f"r{len(log) + 1}", "at": at, "by": by, "why": why, "changed": changed,
                "config": ____})                   # EVERYTHING that is live now, not only the change
    return log[-1]

log = []
add_release(log, 0, "launch", "first version", START)
for c in CHANGES:
    add_release(log, c["at"], c["by"], c["why"], c["change"])
for r in log:
    print(r["id"], f"{when(r['at']):<13}", f"{r['by']:<13}", r["changed"], "·", r["why"])
print()
print("live now:", log[-1]["config"])
</script>
<script type="text/x-python" data-part="solution">
def add_release(log, at, by, why, change):
    before = log[-1]["config"] if log else {}
    if not why.strip():
        raise ValueError("a release needs a reason")
    changed = {}
    for field, value in change.items():
        if before.get(field) != value:
            changed[field] = [before.get(field), value]
    if not changed:
        raise ValueError("nothing changed")
    log.append({"id": f"r{len(log) + 1}", "at": at, "by": by, "why": why, "changed": changed,
                "config": {**before, **change}})
    return log[-1]

log = []
add_release(log, 0, "launch", "first version", START)
for c in CHANGES:
    add_release(log, c["at"], c["by"], c["why"], c["change"])
for r in log:
    print(r["id"], f"{when(r['at']):<13}", f"{r['by']:<13}", r["changed"], "·", r["why"])
print()
print("live now:", log[-1]["config"])
</script>
<script type="text/x-python" data-part="check">
_l = []
add_release(_l, 0, "x", "first", {"prompt": "a", "model": "m", "max_tokens": 400})
try:
    add_release(_l, 5, "y", "shorter", {"max_tokens": 100})
except TypeError as _e:
    raise AssertionError(f"The second release failed with {_e}. Merge two dictionaries with {{**before, **change}}.")
assert _l[1]["config"] != {"max_tokens": 100}, "Release r2 stored only its change. The prompt and the model are live too: start from `before` and lay the change over it."
assert _l[1]["config"] == {"prompt": "a", "model": "m", "max_tokens": 100}, f"After r2 the prompt is a, the model is m and the cap is 100. Yours is {_l[1]['config']}. In {{**x, **y}} the later one wins, so the change comes last."
assert _l[0]["config"]["max_tokens"] == 400, "Adding r2 changed the row of r1. A log never edits a row. Build a new dictionary, do not call before.update()."
assert _l[1]["changed"] == {"max_tokens": [400, 100]}, f"`changed` should say 400 became 100, as a list: [before, after]. Yours is {_l[1]['changed']}."
assert _l[0]["changed"]["prompt"] == [None, "a"], "For the first release there is no value before. before.get(field) gives None."
</script>
<div data-hint>The value before is <code>before.get(field)</code>. It gives <code>None</code> in the first release, where <code>before["prompt"]</code> would fail.</div>
<div data-hint>The whole configuration is the old one with the change on top: <code>{**before, **change}</code>.</div>
</py-cell>

Release r4 puts prompt p1 back. Its content is the same as that of r2, and it is still a row of its own. Keep the reason of r4 in mind: "answers got worse, so undo the prompt".

### Step 2: a receipt with every answer

The receipt is written at the moment of the call, from the things that were really used. Two model names go on it: the one you asked for and the one in the reply.

<py-cell id="s2-receipt" title="Step 2 · write it when it happens" uses="releases">
<script type="text/x-python" data-part="starter">
def receipt(release, request, reply):
    return {"release": release["id"],
            "prompt": release["config"]["prompt"],
            "asked": ____,                         # the model name we sent
            "answered": ____,                      # the model name that came back
            "settings": {k: v for k, v in ____.items() if k not in ("model", "messages")}}

release = build_log()[2]                                             # r3: prompt p2, replies capped at 150
request = {"model": "vendor-m-1", "max_tokens": 300, "messages": ["…"]}     # this caller asked for longer replies
reply = stand_in(request, "p2", now=17_000, luck=0.5)
print("on 12 December:", receipt(release, request, reply))
reply = stand_in(request, "p2", now=21_000, luck=0.5)
print("on 15 December:", receipt(release, request, reply))
</script>
<script type="text/x-python" data-part="solution">
def receipt(release, request, reply):
    return {"release": release["id"],
            "prompt": release["config"]["prompt"],
            "asked": request["model"],
            "answered": reply["model"],
            "settings": {k: v for k, v in request.items() if k not in ("model", "messages")}}

release = build_log()[2]                                             # r3: prompt p2, replies capped at 150
request = {"model": "vendor-m-1", "max_tokens": 300, "messages": ["…"]}     # this caller asked for longer replies
reply = stand_in(request, "p2", now=17_000, luck=0.5)
print("on 12 December:", receipt(release, request, reply))
reply = stand_in(request, "p2", now=21_000, luck=0.5)
print("on 15 December:", receipt(release, request, reply))
</script>
<script type="text/x-python" data-part="check">
_rel = {"id": "r9", "config": {"prompt": "p7", "model": "from-config", "max_tokens": 150}}
_r = receipt(_rel, {"model": "sent", "max_tokens": 300, "messages": ["hello"]}, {"model": "came-back", "right": True})
assert _r["asked"] != "from-config", "`asked` came from the release. A caller, a fallback or a test can send another model than the release names. Read it from the request."
assert _r["asked"] == "sent", f"`asked` is the model in the request. Yours is {_r['asked']!r}."
assert _r["answered"] != "sent", "You wrote down the name you asked for a second time. The model that answered is named in the reply: reply['model']."
assert _r["answered"] == "came-back", f"`answered` is the model in the reply. Yours is {_r['answered']!r}."
assert _r["settings"] != {"prompt": "p7", "max_tokens": 150}, "The settings came from the release. This caller sent 300, and the release says 150. Store what was sent: request."
assert _r["settings"] == {"max_tokens": 300}, f"The settings are every field of the request except the model and the messages: {{'max_tokens': 300}}. Yours are {_r['settings']}."
</script>
<div data-hint>Two of the gaps are the request, one is the reply. The release only tells you its id and its prompt.</div>
<div data-hint><code>request["model"]</code>, <code>reply["model"]</code> and <code>request.items()</code>.</div>
</py-cell>

Look at the second line. The code, the release and the request are the same as on 12 December. One word differs, and only the reply knew it. The receipt holds no customer text, so it can live in ordinary logs. Put it on the [trace](#/l/12-production/traces) of the request if you have one.

### Step 3: from an answer back to its cause

Take a good receipt and a bad one. Two kinds of suspect exist: releases of yours that lie between them, and a model that changed although you asked for the same one.

<py-cell id="s3-suspects" title="Step 3 · who could have done it" uses="releases">
<script type="text/x-python" data-part="starter">
def number(release_id):
    return int(release_id[1:])                     # "r12" -> 12. As text, "r12" comes before "r2"

def suspects(log, good, bad):
    """Releases after the good answer, up to and including the bad one's. And: did the vendor change the model?"""
    ours = [r for r in log if ____]
    vendor = good["asked"] == bad["asked"] and ____
    return ours, vendor

log, answers = twenty_days()
good = answers[0]["receipt"]
for i in (720, 1652, 2214, 2646):
    bad = answers[i]["receipt"]
    ours, vendor = suspects(log, good, bad)
    print(when(answers[i]["at"]), "·", [f"{r['id']} by {r['by']}" for r in ours], "· vendor changed the model:", vendor)
</script>
<script type="text/x-python" data-part="solution">
def number(release_id):
    return int(release_id[1:])                     # "r12" -> 12. As text, "r12" comes before "r2"

def suspects(log, good, bad):
    """Releases after the good answer, up to and including the bad one's. And: did the vendor change the model?"""
    ours = [r for r in log if number(good["release"]) < number(r["id"]) <= number(bad["release"])]
    vendor = good["asked"] == bad["asked"] and good["answered"] != bad["answered"]
    return ours, vendor

log, answers = twenty_days()
good = answers[0]["receipt"]
for i in (720, 1652, 2214, 2646):
    bad = answers[i]["receipt"]
    ours, vendor = suspects(log, good, bad)
    print(when(answers[i]["at"]), "·", [f"{r['id']} by {r['by']}" for r in ours], "· vendor changed the model:", vendor)
</script>
<script type="text/x-python" data-part="check">
_log = [{"id": f"r{n}"} for n in range(1, 13)]
_rc = lambda rel, asked="m", answered="m": {"release": rel, "asked": asked, "answered": answered}
def _ids(a, b):
    return [r["id"] for r in suspects(_log, a, b)[0]]
_g = _ids(_rc("r2"), _rc("r4"))
assert "r2" not in _g, "r2 gave the good answer, so it is not a suspect. Start after it: number(good['release']) < number(r['id'])."
assert "r4" in _g, "r4 gave the bad answer and is the first suspect. Include it: <= number(bad['release'])."
assert _g == ["r3", "r4"], f"Between a good answer from r2 and a bad one from r4 the suspects are r3 and r4. Yours are {_g}."
_g = _ids(_rc("r9"), _rc("r11"))
assert _g == ["r10", "r11"], f"From r9 to r11 the suspects are r10 and r11. Yours are {_g}. Did you compare the ids as text? Use number(...)."
assert suspects(_log, _rc("r2"), _rc("r2", "m", "n"))[1] is True, "Both asked for m. One was answered by m and one by n: the vendor changed it. Compare good['answered'] with bad['answered']."
assert suspects(_log, _rc("r2", "m-short", "m-long"), _rc("r2", "m-short", "m-long"))[1] is False, "Some vendors answer with a longer name than the one you sent, on every reply. That is no change. Compare the two answers with each other, not `asked` with `answered`."
assert suspects(_log, _rc("r2"), _rc("r3", "n", "n"))[1] is False, "Here you asked for another model yourself. That is a release, not the vendor."
</script>
<div data-hint>A release is a suspect when its number is greater than the good one's and not greater than the bad one's.</div>
<div data-hint>The vendor changed something when <code>good["answered"] != bad["answered"]</code> although both asked for the same model.</div>
</py-cell>

On 6 December there is no suspect. That is an answer too: nothing you control changed, so look at the question itself or at the documents the assistant was given. On 16 December there are two releases and the vendor. Three suspects are still a long way better than "sometime this month".

### Step 4: the date on which you have to start

The vendor's page gives one of two dates. For a model that is being retired, the day it ends. For the others, at most a "not sooner than" date. For those, the earliest possible end is the later of that date and today plus the promised notice.

<py-cell id="s4-calendar" title="Step 4 · real model ids, real dates" uses="releases">
<script type="text/x-python" data-part="starter">
from datetime import date, timedelta

def earliest_end(entry, today):
    if entry["ends"]:                              # the vendor has announced a day
        return entry["ends"]
    return ____(entry["not_before"], today + timedelta(days=entry["notice_days"]))

def start_by(entry, today, lead_days):
    """The last day to start, if testing and moving takes lead_days."""
    return ____

today = date(2026, 12, 26)                         # change it to today's date, and read the vendors' pages again
for model, entry in sorted(CALENDAR.items(), key=lambda item: earliest_end(item[1], today)):
    left = (start_by(entry, today, 30) - today).days
    said = "announced" if entry["ends"] else "at the earliest"
    todo = f"start within {left} days" if left > 0 else f"LATE by {-left} days"
    print(f"{model:<27} ends {earliest_end(entry, today)} ({said}). {todo}")
</script>
<script type="text/x-python" data-part="solution">
from datetime import date, timedelta

def earliest_end(entry, today):
    if entry["ends"]:                              # the vendor has announced a day
        return entry["ends"]
    return max(entry["not_before"], today + timedelta(days=entry["notice_days"]))

def start_by(entry, today, lead_days):
    """The last day to start, if testing and moving takes lead_days."""
    return earliest_end(entry, today) - timedelta(days=lead_days)

today = date(2026, 12, 26)                         # change it to today's date, and read the vendors' pages again
for model, entry in sorted(CALENDAR.items(), key=lambda item: earliest_end(item[1], today)):
    left = (start_by(entry, today, 30) - today).days
    said = "announced" if entry["ends"] else "at the earliest"
    todo = f"start within {left} days" if left > 0 else f"LATE by {-left} days"
    print(f"{model:<27} ends {earliest_end(entry, today)} ({said}). {todo}")
</script>
<script type="text/x-python" data-part="check">
_t = date(2026, 12, 26)
_old = {"ends": None, "not_before": date(2026, 10, 15), "notice_days": 60}
_new = {"ends": None, "not_before": date(2027, 10, 7), "notice_days": 60}
_e = earliest_end(_old, _t)
assert _e != date(2026, 10, 15), "You returned 15 October 2026, which is in the past, and the model still runs. The vendor owes you 60 days' notice from today. Take the LATER of the two dates: max."
assert _e == date(2027, 2, 24), f"60 days after 26 December 2026 is 24 February 2027. Yours is {_e}."
assert earliest_end(_new, _t) == date(2027, 10, 7), f"Here the vendor promises 7 October 2027 at the soonest, and that is later than 60 days from now. Yours is {earliest_end(_new, _t)}."
_a = {"ends": date(2027, 1, 22), "not_before": None, "notice_days": 60}
_s = start_by(_a, _t, 30)
assert _s != date(2027, 1, 22) + timedelta(days=30), "You added the lead time. You have to start before the end: subtract it."
assert _s == date(2026, 12, 23), f"30 days before 22 January 2027 is 23 December 2026. Yours is {_s}."
assert start_by(_old, _t, 30) == date(2027, 1, 25), "For a model without an announced day, start_by must use earliest_end(entry, today)."
</script>
<div data-hint>Two promises hold at once: not before this date, and not without this notice. The model stops only when both are over.</div>
<div data-hint><code>max(...)</code> for the first gap. The second is <code>earliest_end(entry, today) - timedelta(days=lead_days)</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 140" role="img" aria-label="A time line. The end is 22 January. Thirty days before it, on 23 December, you have to start. Today, 26 December, is already past the start.">
  <path class="ink" d="M20 62 L430 62 M420 55 L432 62 L420 69"/>
  <path class="ink hl" d="M70 46 L70 78"/>
  <text x="34" y="34" font-size="18">start: 23 Dec</text>
  <path class="ink" d="M126 52 L126 72"/>
  <text x="96" y="98" font-size="17">today: 26 Dec</text>
  <path class="ink" d="M390 46 L390 78"/>
  <text x="334" y="34" font-size="18">end: 22 Jan</text>
  <text x="226" y="54" font-size="16" class="soft">30 days</text>
  <text x="20" y="130" font-size="16" class="soft">the vendor sets the end. you set the start</text>
</svg>
</figure>

Two models are late if a move takes 30 days. A third, `claude-haiku-4-5-20251001`, is not late yet and is the instructive one: nothing is announced, yet its "not sooner than" date passed in October. An email could arrive tomorrow and leave you 60 days. The 30 is our assumption. Use the time your last move took.

## Break it

<break-it id="b1">

**Experiment 1: no receipt, only timestamps.** "We have the release log, and every answer has a time. We can look it up." A release goes to 10 in 100 users at once, to 50 after 4 hours and to everybody after 24 hours.

<predict-q id="b1-p" kind="choice">

Take the answers from the 24 hours after each release. For how many does the clock name the wrong release?

- None, because the log has exact times
- About 1 in 10
- <span data-correct>About half</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the clock against the receipt" uses="releases">
<script type="text/x-python" data-part="starter">
log, answers = twenty_days()
rolling = [a for a in answers if any(0 <= a["at"] - r["at"] < 24 * 60 for r in log[1:])]
wrong = [a for a in rolling if by_time(log, a["at"])["id"] != a["receipt"]["release"]]
print(f"{len(rolling)} answers while a release was rolling out, {len(wrong)} filed under the wrong release")

print("\nscored by the clock");   table(answers, lambda a: by_time(log, a["at"])["id"])
print("scored by the receipt"); table(answers, lambda a: a["receipt"]["release"])
</script>
</py-cell>

<div slot="why">

**233 of 432, a little more than half.** During a rollout two releases are live, and the clock knows only the newer one. The old release's answers are filed under the new one.

The scores move by one or two points here. The direction is the problem: r2 looks better than it is (81 instead of 79), because answers from the better r1 are counted as its own. The comparison is blurred in exactly the hours in which you decide whether to go on or roll back.

The log is still needed. The receipt says *which* release, and the log says what it was and why.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: roll back the wrong thing.** On 15 December the scores fall. The last release was r3, a new prompt. So on 17 December the support team undoes the prompt. That is release r4.

<predict-q id="b2-p" kind="choice">

What happens to the quality after the rollback?

- It returns to where it was before 15 December
- It gets better, but not fully
- <span data-correct>It does not get better</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · what changed on 15 December?" uses="releases">
<script type="text/x-python" data-part="starter">
log, answers = twenty_days()
print("by release")
table(answers, lambda a: a["receipt"]["release"])
print("by release and answering model")
table(answers, lambda a: a["receipt"]["release"] + ", answered by " + a["receipt"]["answered"])
print("requests that failed:", sum(a["status"] != 200 for a in answers))
</script>
</py-cell>

<div slot="why">

**It does not get better.** Grouped by release, r3 looks bad: 73 in 100. Split by the model that answered, r3 is two stories. With `vendor-m-1` it had 85, better than r2 before it. With `vendor-m-2` it had 64. The prompt was an improvement, and the team threw it away.

r4 has 59, below the 64. A gap of five points between groups of about 430 can be chance. Here we know that it is not, because we wrote the rule: p2 is worth 6 points.

No request failed. No dashboard of errors, latency or deploys had anything to show. The one witness was the model name in the reply.

</div>
</break-it>

## In real models

What we expect to last:

- **A pin has an end.** Treat it like a certificate: write down the expiry date the day you start using it.
- **Record both model names**, the one you sent and the one that came back.
- **A release is an event.** Prompt, model and settings go through one log, whichever team changes them.

<right-now checked="2026-12-26">

**What each vendor says a pin is, and how it ends.** <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI | Google (Gemini API) |
|---|---|---|---|
| The pin | "Each Claude model ID identifies a pinned version of the model." Ids without a date, from the 4.6 generation on, are pins too | Recommends "pinning your production applications to specific model snapshots", such as `gpt-4.1-2025-04-14` | Stable and preview models, each with its own id |
| Notice | "at least 60 days' notice", for publicly released models | Generally available models "at least 6 months", specialised variants 3 months, preview models possibly "2 weeks" | The dates listed are "the earliest possible dates" |
| After the date | "Requests to retired models fail." The Messages API returns a 404 `not_found_error` | "The model no longer accepts requests through the standard API." | For some models, requests "automatically route to" a replacement at its rates |
| Where to look | The model status table, and an email to customers with active use | The page, an email, and a `shutdown_date` field when you retrieve a model through the API | The page and the release notes |

**Dates close to today.** `claude-sonnet-4-5-20250929` was announced on 30 September 2026 and retired on 30 November. `claude-opus-4-5-20251101` ends on 22 January 2027. OpenAI's `gpt-4o`, `gpt-4.1` and their small versions end on 14 January 2027.

**Two things to notice.** OpenAI lists `gpt-4.1` with a notice date of 14 October 2026 and a shutdown date of 14 January 2027. That is three months, not six. The page does not say why, so plan with the listed date and not with the promise. And Google released `gemini-4-argon` on 13 October 2026. By its page, another model has answered for it since 15 December: 63 days.

Sources: [Anthropic: model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations) · [Anthropic: model IDs](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions) · [OpenAI: deprecations](https://developers.openai.com/api/docs/deprecations) · [OpenAI: prompt engineering](https://developers.openai.com/api/docs/guides/prompt-engineering) · [Google: Gemini deprecations](https://aistudio.google.com/docs/deprecations)

</right-now>

**What to do with this as an engineer**

1. Pick one real answer from last month. Try to name its prompt, model and settings. The gaps you find are your list of work.
2. Store the receipt with every answer, retries and fallbacks included.
3. Put prompt, model and settings changes into one log, with a reason that somebody else can understand.
4. Keep a calendar of every model id you use. Let CI fail when a pin ends within your lead time.
5. Alert when a model name appears in replies that was not there yesterday.

## Go deeper

### Find every pin you own

The model behind the chat window is easy to remember. The others are not: the judge in your [evals](#/l/8-building/first-eval), the embedding model behind your search, the backup in your [fallback chain](#/l/12-production/fallbacks-and-outages), a nightly batch job. OpenAI's page warns about one of them: "Look for model IDs in your eval assertions, including nested ones."

So collect them by a walk through your configuration, not from memory. `CONFIG` below is our example. `pins` returns every value whose key is `model`, with the path to it.

<py-cell id="d1-pins" title="Exercise · walk the configuration" uses="releases">
<script type="text/x-python" data-part="starter">
from datetime import date

CONFIG = {"chat": {"model": "claude-haiku-5-5", "max_tokens": 400, "fallback": {"model": "gpt-5.1-2025-11-13"}},
          "evals": {"cases": 60, "judges": [{"name": "tone", "model": "claude-opus-4-5-20251101"},
                                            {"name": "facts", "model": "gpt-4.1-2025-04-14"}]},
          "nightly": {"model": "our-own-model"}}

def pins(node, path=""):
    """{path: model id} for every 'model' key, however deep it sits. Lists count too."""
    found = {}
    if isinstance(node, dict):
        children = node.items()
    elif isinstance(node, list):
        children = ____                            # pairs of (position, item)
    else:
        return found                               # a number or a text: nothing below it
    for key, value in children:
        here = f"{path}/{key}"
        if key == "model":
            found[here] = value
        else:
            ____                                   # look inside, and keep what is found there
    return found

today = date(2026, 12, 26)
for path, model in pins(CONFIG).items():
    entry = CALENDAR.get(model)
    print(f"{path:<24} {model:<27}", f"ends {earliest_end(entry, today)}" if entry else "NOT IN THE CALENDAR")
</script>
<script type="text/x-python" data-part="solution">
from datetime import date

CONFIG = {"chat": {"model": "claude-haiku-5-5", "max_tokens": 400, "fallback": {"model": "gpt-5.1-2025-11-13"}},
          "evals": {"cases": 60, "judges": [{"name": "tone", "model": "claude-opus-4-5-20251101"},
                                            {"name": "facts", "model": "gpt-4.1-2025-04-14"}]},
          "nightly": {"model": "our-own-model"}}

def pins(node, path=""):
    """{path: model id} for every 'model' key, however deep it sits. Lists count too."""
    found = {}
    if isinstance(node, dict):
        children = node.items()
    elif isinstance(node, list):
        children = enumerate(node)
    else:
        return found                               # a number or a text: nothing below it
    for key, value in children:
        here = f"{path}/{key}"
        if key == "model":
            found[here] = value
        else:
            found.update(pins(value, here))
    return found

today = date(2026, 12, 26)
for path, model in pins(CONFIG).items():
    entry = CALENDAR.get(model)
    print(f"{path:<24} {model:<27}", f"ends {earliest_end(entry, today)}" if entry else "NOT IN THE CALENDAR")
</script>
<script type="text/x-python" data-part="check">
_g = pins({"a": {"model": "m1", "b": {"model": "m2"}}, "n": 3})
assert _g != {"/a/model": "m1"}, "The model inside b is missing. When the key is not 'model', call pins on the value and add what it finds: found.update(pins(value, here))."
assert _g == {"/a/model": "m1", "/a/b/model": "m2"}, f"Expected the paths /a/model and /a/b/model. Yours: {_g}. Pass the path down as the second argument: pins(value, here)."
_g = pins({"j": [{"model": "x"}, {"model": "y"}]})
assert _g == {"/j/0/model": "x", "/j/1/model": "y"}, f"Two judges in a list should give /j/0/model and /j/1/model. Yours: {_g}. enumerate(node) gives the pairs."
assert pins([]) == {} and pins("model") == {}, "An empty list and a plain text hold no pins."
</script>
<div data-hint>For a list, <code>enumerate(node)</code> gives (0, first), (1, second) and so on.</div>
<div data-hint>The function can call itself: <code>found.update(pins(value, here))</code>.</div>
</py-cell>

The two pins that end first are both judges. If a judge changes, your scores move while your product stands still. A pin that is missing from the calendar is a finding of its own: nobody is watching it.

### Notice the day it changes

A calendar covers what was announced. For the rest, watch the replies. The rule is small: remember every pair of (asked, answered) you have seen, and report a new one. Compare with the past, not with the name you sent, because some vendors accept a short name and report a longer one.

<py-cell id="d2-news" title="Exercise · a pair never seen before" uses="releases">
<script type="text/x-python" data-part="starter">
def news(answers):
    """[(at, asked, answered)] the first time each pair appears, except on a model we have never asked for before."""
    seen, out = {}, []                             # seen: asked -> the set of names that have answered it
    for a in answers:
        asked, answered = a["receipt"]["asked"], a["receipt"]["answered"]
        if asked not in seen:
            seen[asked] = {answered}               # a model we just started to use: not news
        elif ____:
            ____                                   # report each pair once
            out.append((a["at"], asked, answered))
    return out

log, answers = twenty_days()
for at, asked, answered in news(answers):
    print(f"{when(at)}: we asked for {asked}, and {answered} answered for the first time")
</script>
<script type="text/x-python" data-part="solution">
def news(answers):
    """[(at, asked, answered)] the first time each pair appears, except on a model we have never asked for before."""
    seen, out = {}, []                             # seen: asked -> the set of names that have answered it
    for a in answers:
        asked, answered = a["receipt"]["asked"], a["receipt"]["answered"]
        if asked not in seen:
            seen[asked] = {answered}               # a model we just started to use: not news
        elif answered not in seen[asked]:
            seen[asked].add(answered)              # report each pair once
            out.append((a["at"], asked, answered))
    return out

log, answers = twenty_days()
for at, asked, answered in news(answers):
    print(f"{when(at)}: we asked for {asked}, and {answered} answered for the first time")
</script>
<script type="text/x-python" data-part="check">
def _mk(*pairs):
    return [{"at": i, "receipt": {"asked": x, "answered": y}} for i, (x, y) in enumerate(pairs)]
_g = news(_mk(("m", "m-long"), ("m", "m-long")))
assert _g == [], f"This vendor always answers m with the name m-long. Nothing changed, and yours reported {_g}. Compare with seen[asked], not with asked."
_g = news(_mk(("m", "m"), ("m", "z"), ("m", "z"), ("m", "m")))
assert len(_g) != 2, "The same pair was reported twice. Add the new name to seen[asked] when you report it."
assert _g == [(1, "m", "z")], f"m was answered by z for the first time at 1. Expected [(1, 'm', 'z')]. Yours: {_g}."
assert news(_mk(("m", "m"), ("n", "n"))) == [], "Starting to use a new model yourself is a release, not news."
</script>
<div data-hint>It is news when <code>answered</code> is not in the set <code>seen[asked]</code>.</div>
<div data-hint>A set grows with <code>.add(...)</code>.</div>
</py-cell>

One line, at midnight on 15 December. Compare that with two days of falling scores and a wrong rollback.

This works only if the vendor's reply names the model that really ran. We did not test how each vendor fills that field after a reroute. If yours repeats the name you sent, you are left with the calendar and with a probe: a small fixed set of questions that you score every day.

### What a pin does not hold still

- **The machinery around the weights.** Anthropic's page says that infrastructure updates "occasionally" produce "minor differences in observable behavior even when the model ID and weights have not changed". <claim-tag kind="documented"></claim-tag>
- **Defaults.** A setting that you do not send has a value too, and the vendor chooses it. Send the ones you depend on. Then they are on the receipt.
- **The parameters themselves.** They retire as well. Anthropic lists `temperature`, `top_p` and `top_k` as removed in API version `2026-10-21`, where a request that sends them gets a 400. So the API version belongs in the configuration.
- **A cloud platform's copy.** The same model can have other dates there. Anthropic's page says that partner-operated platforms "set their own retirement schedules".
- **Everything you put into the prompt at run time.** Retrieved documents, tool results and the customer's own text are not versions of yours. Store ids of the documents you used, so that you can tell a changed prompt from a changed document.

### Save a baseline while the model still answers

Once a model is retired you cannot ask it anything, so you cannot compare. OpenAI's page says what to do then: "If the old model has shut down, use saved outputs, timings, and usage as your baseline." You can only use what you saved. On the day a date is announced, run your eval set on the old model once more and keep the outputs, the times and the token counts.

Finish the move before the date, and check it in the receipts: the newest ones should no longer name the old model, in `asked` or in `answered`. Look again the day after. A caller that you missed now gets an error, or an answer from another model.

This also limits what a receipt can do. It proves what produced an answer. It does not let you produce it again after the model is gone, and even before that a model may give another answer to the same request. The planned lesson [migrating to a new model](#/l/12-production/migrating-to-a-new-model) turns the date into a plan of work.

### One change at a time

A release may change three fields at once, and the log allows it. You pay later: if quality falls, one release holds three suspects. A model change often forces a prompt change, though, because a prompt that suits one model may not suit the next. Then do it in two releases when you can: first the new model with the old prompt, to a small share of users, then the prompt. When you cannot, write in the reason that both changed and that the eval was run on the pair. Whether two scores really differ is the subject of [comparing two versions](#/l/11-evals/comparing-two-versions).

### Where the two records live

**The log** fits well in git, if every change to prompt, model and settings is a commit and passes review. Then `by`, `at` and `why` come from the commit. If a tool lets people change prompts without a deploy, the tool has to write the row, and it must refuse a change without a reason.

**The receipt** is a handful of fields per answer. Keep it as long as you keep the answer. Write it before you show the answer, or an answer can exist without one. Ids are enough for the prompt, as long as the id leads to an exact text that nobody can edit.

A caution about fallbacks: an answer that came from the backup model has other `asked` and `answered` values than the release suggests. That is why step 2 reads them from the request and the reply.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Pin an exact id | Your evals stay valid | A forced move on the vendor's date |
| Use a name that follows the newest model | No moves to plan | Behaviour changes on a day you did not choose |
| Whole configuration in every row | Any release can be read alone | Repetition |
| Long lead time | Room for a failed attempt | You move away from a model that still works |
| Store the full prompt text per answer | Everything in one place | Customer data in your logs, and volume |

### Common bugs, and how to find them

| Symptom | Likely cause | What to look at |
|---|---|---|
| Quality falls with no release on that day | The model that answers has changed, or its defaults | Group the scores by `answered` |
| A rollback changes nothing | The last release was blamed because it was the last | Split the scores by receipt before you roll back |
| Receipts name a release that did not answer | The id is read from the current configuration when the log line is written | Pass the release object along with the request |
| Requests fail on the first of a month | A pin nobody listed: a judge, an embedding model, a batch job | Walk the configuration, and export usage by model |
| The calendar is green and a model stops | Dates copied once and never read again | Store the date of the last look, and fail when it is old |
| All replies raise the "new model" alert | `asked` is compared with `answered`, and the vendor reports longer names | Compare with the pairs seen before |

### Harder exercises

1. Add a field `depends_on` to a release, for a prompt that needs a certain model. Make `add_release` refuse a model change that leaves the prompt behind.
2. Change `STAGES` in your own copy of `releases.py` so that a release reaches everybody at once. How many answers does the clock get wrong now, and what do you give up for it?
3. Write `ship(log, change, calendar, today, lead_days)`. It refuses a release whose model ends within the lead time, with a message that names the date.
4. The support team wants proof that p2 is better. Which answers of the 20 days form a fair comparison of p1 and p2, and which must be left out?
5. A regulator asks which model wrote one letter 14 months ago. List every record that must still exist.

### Interview questions

**A user reports a bad answer from last week. Walk me through it.**
I open the receipt stored with the answer: release id, prompt id, the model we asked for, the model that answered, the settings. I compare it with the receipt of a good answer to a similar question. The release log gives me what changed in between, by whom and why. If nothing changed, I look at the input and the retrieved documents.

**Why store the model from the reply when you already pin the model in the request?**
A pin is a promise with an end. After retirement some vendors reject the id, and some send the request to a replacement. In the second case nothing fails, and only the reply can tell me. A fallback in my own code makes the two differ as well.

**Quality dropped two days after a prompt release. Do you roll back?**
Not on timing alone. I split the scores by release and by answering model. If the same release was good before the drop and bad after it, the release is not the cause. A rollback is cheap when the harm is large, but I say that it is a guess and I check it with the split.

**How do you keep model retirements from becoming incidents?**
An inventory of every model id, taken from configuration and from the vendor's usage export. A calendar with the announced or earliest possible end of each. A start date, which is the end minus the time a move takes us. CI that fails when a pin passes its start date. And a saved baseline of the old model's outputs.

**What can you not reproduce, even with perfect records?**
An answer from a retired model. And exact wording even from a live one, since the same request can give different replies and the serving system can change. The records prove the cause. They do not replay it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A receipt has two fields for the model. What are they, and when do they differ?

<div slot="answer">

The model you asked for, from the request, and the model that answered, from the reply. They can differ after a vendor reroutes a retired id, and when the vendor reports a longer name than the one you sent. A change in the pair is the thing to report.

</div>
</recall-q>
<recall-q id="r2" answer="2026-12-23">

A model ends on 22 January 2027. Testing and moving takes you 30 days. On which day must you start?

<div slot="answer">

23 December 2026. The start date is the end minus the lead time.

</div>
</recall-q>
<recall-q id="r3">

You have a release log with exact times, and every answer has a time. Why is that not enough?

<div slot="answer">

During a rollout two releases answer at the same time, and the clock names only the newer one. In the lesson 233 of 432 answers were filed under the wrong release. And no release log contains a change the vendor made.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-model-deprecations,anthropic-model-ids-versioning,openai-deprecations,gemini-deprecations,xai-grok-prompts-repo"></res-list>
