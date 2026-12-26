---
id: 8-building/system-design-building
title: System design: an extraction service
build: Your own design for a service that reads 3,000 invoices a day, on one page. Then the parts that decide whether it works: which invoices a person must see, one key for one debt, and what happens at the end of the month. At the end you score your page.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "json-schema", "token-pricing"]
widget: system-design-building
sources:
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - Anthropic, Batch processing | https://platform.claude.com/docs/en/build-with-claude/batch-processing | opened 2026-12-26
  - Anthropic, PDF support | https://platform.claude.com/docs/en/build-with-claude/pdf-support | opened 2026-12-26
  - Alan, Lessons from Running an LLM Document Processing Pipeline in Production | https://medium.com/alan/lessons-from-running-an-llm-document-processing-pipeline-in-production-33d87f99cdb1 | 2026-03-23
---

In [the invoice project](#/l/8-building/project-document-extraction) you made one program read twelve invoices well. Now a company wants the service: thousands of documents a day, real money behind each one, and people who go home at five.

The model call is a small box on this design. The page is about the boxes around it.

### What runs on this page

- **The company is invented.** Oakmere is a group of hotels. Every number about it is ours.
- **No model runs.** Where the lesson needs a rate, such as "10 of 100 invoices are read with a mistake", it is a *guess* written down before building. The project shows how to measure it.

## Predict

Oakmere gets 3,000 invoices on an average working day. Today people type each one, about 5 minutes: 250 hours a day. The company wants to spend 40, and to have at most $500,000 a month on wrong invoices that are paid without anybody noticing. A vendor promises: "99% of all fields are read correctly." One invoice has 20 fields.

<predict-q id="p-fields" kind="number" answer="546" tolerance="60">

Of the 3,000 invoices, about how many have at least one wrong field?

<div slot="reveal">

**About 546, almost one in five.** An invoice is right only if all 20 fields are: 0.99 multiplied by itself 20 times is 0.818. (This assumes that mistakes fall independently. In real documents they often come together, on one bad scan, and then fewer invoices are hit.)

So ask every vendor, and yourself: 99% of *what*? This page counts whole invoices. For our model we guess that 90 of 100 are right.

</div>
</predict-q>

### Your design first

Take six minutes, before you read on. Rough is fine. You will improve it later and score it.

<design-canvas id="oakmere" placeholder="Limits, as numbers. The way of one invoice, from inbox to payment. Which ones does a person see, and what do they see? What if the service stops in the middle? What if the same invoice comes twice? The end of the month. How you know that it is right. Who gets it first…">

Design Oakmere's service on one page: invoices come in as PDFs and scans, and approved payments go to the payment system.

You may assume: 60 of 100 invoices are small (about $150), 30 are about $1,200, 9 are about $8,000 and 1 is about $60,000. An invoice must be paid within 30 days. The payment system can take a key, and it refuses a second payment with the same key.

</design-canvas>

## Play

Two settings stand between the model and the money. **Shape only** checks that the reply has the right fields and types. **Shape and rules** also adds up the lines, looks up the supplier and looks for duplicates. And a person can confirm invoices above an amount.

1. Start: nothing but the shape is checked. Read "Wrong, and not noticed".
2. Let a person confirm **Everything**, with shape only. Which limits break?
3. Find the one setting that keeps both limits at 3,000 a day.

<intake-desk id="desk"></intake-desk>

The player sends one misread invoice through your setting, and a week later the same invoice again.

<flow-player flow="one-invoice" input-from="#desk" title="One wrong total, then the same invoice twice"></flow-player>

"Wrong, and not noticed" is the amount on those invoices, not the loss. Many wrong payments can be corrected later. It is still the number that finance will ask for.

## The idea

**An extraction service is a sorting machine. Most documents pass, some go to a person with a reason, and the design is the rule that decides.**

Think of a review queue for code. Small changes with green tests are merged, risky ones wait for a colleague. There, a bug shows itself sooner or later. Here a wrong amount looks exactly like a right one. Nothing crashes. So the service must *look* for its mistakes.

<figure class="hand-note">
<svg viewBox="0 0 470 236" role="img" aria-label="An invoice goes to storage, then the model reads it, then the rules check it. From there four doors: pay, confirm, repair, stop.">
  <text x="12" y="34" font-size="18">store</text>
  <text x="92" y="34" font-size="18">read</text>
  <text x="168" y="34" font-size="18">check</text>
  <path class="ink" d="M58 28 L86 28 M78 22 L87 28 L78 34 M132 28 L162 28 M154 22 L163 28 L154 34"/>
  <text x="96" y="56" font-size="14" class="soft">model</text>
  <text x="172" y="56" font-size="14" class="soft">code</text>
  <path class="ink" d="M196 66 L236 92 M196 66 L236 130 M196 66 L236 168 M196 66 L236 206"/>
  <text x="246" y="98" font-size="19">pay</text>
  <text x="330" y="98" font-size="15" class="soft">rules pass, small</text>
  <text x="246" y="136" font-size="19">confirm</text>
  <text x="330" y="136" font-size="15" class="soft">rules pass, large</text>
  <text x="246" y="174" font-size="19">repair</text>
  <text x="330" y="174" font-size="15" class="soft">a rule failed</text>
  <text x="246" y="212" font-size="19">stop</text>
  <text x="330" y="212" font-size="15" class="soft">seen before</text>
  <path class="ink hl" d="M240 142 Q276 147 318 141 M240 180 Q270 185 304 179"/>
  <text x="12" y="150" font-size="15" class="soft">people work at the</text>
  <text x="12" y="170" font-size="15" class="soft">two marked doors</text>
</svg>
</figure>

A design for such a service answers five questions:

1. **What is a mistake worth**, and what is an hour worth?
2. **Which door** does each document take, decided by facts that code can test?
3. **What makes two documents the same debt?**
4. **What happens on the busiest day?** It is usually people who run out, not machines.
5. **How do you find mistakes that passed every check?**

The steps around them (questions, limits, estimate, evals, rollout) are those of [design 1](#/l/12-production/ai-system-design). Whether you should build this at all, or buy a finished product, comes before: [Is this worth building?](#/l/8-building/is-this-worth-building)

<predict-q id="p-conf" kind="choice">

A colleague wants to ask the model: "How sure are you, from 0 to 100?" Everything above 95 is paid. What is the best answer?

- Good, a model knows when it is unsure
- <span data-correct>Only after we compared the number with right answers. And the sums come first, because they are a fact</span>
- Never use such a number

<div slot="reveal">

**Compare first.** The number is one more thing the model writes. It may help to sort, and you can find out: take labelled invoices and count how many above 95 are right. But "the lines do not add up to the total" needs no trust at all. Use facts first, and opinions for what remains.

</div>
</predict-q>

## Code along

### Step 1: four doors

After the reading, code knows four facts: was this invoice number `seen` before, is the supplier `known`, does it `adds_up`, and the `total`. Write the order of the questions.

<py-cell id="s1-door" title="Step 1 · which door?" uses="intake_desk">
<script type="text/x-python" data-part="starter">
def door(doc, person_from=5000):
    if ____:                                       # the same invoice again
        return "stop"
    if ____:                                       # a rule failed: a person repairs it, with the reason
        return "repair"
    if ____:                                       # large: a person confirms it
        return "confirm"
    return "pay"

for doc in READ:
    print(doc["id"], f"${doc['total']:>5}", "known" if doc["known"] else "UNKNOWN", "adds up" if doc["adds_up"] else "WRONG SUM",
          "SEEN" if doc["seen"] else "new", "->", door(doc))
</script>
<script type="text/x-python" data-part="solution">
def door(doc, person_from=5000):
    if doc["seen"]:
        return "stop"
    if not doc["known"] or not doc["adds_up"]:
        return "repair"
    if doc["total"] >= person_from:
        return "confirm"
    return "pay"

for doc in READ:
    print(doc["id"], f"${doc['total']:>5}", "known" if doc["known"] else "UNKNOWN", "adds up" if doc["adds_up"] else "WRONG SUM",
          "SEEN" if doc["seen"] else "new", "->", door(doc))
</script>
<script type="text/x-python" data-part="check">
_d = {d["id"]: door(d) for d in READ}
assert _d["E"] == "stop", f"E was processed before. Yours: {_d['E']!r}. Paying it again is the most expensive kind of correct reading."
assert _d["G"] == "stop", f"G was seen before AND has a wrong sum. Yours: {_d['G']!r}. Ask about \"seen\" first: nobody should repair an invoice that is already paid."
assert _d["B"] == "repair" and _d["D"] == "repair", f"B does not add up, and D's supplier is not on the list. One failed rule is enough: use `or`. Yours: B {_d['B']!r}, D {_d['D']!r}."
assert _d["C"] == "confirm" and _d["F"] == "confirm", f"C is $9,400 and F is exactly $5,000. Both are confirmed: use >=. Yours: C {_d['C']!r}, F {_d['F']!r}."
assert _d["A"] == "pay", f"A passes everything and is small. Yours: {_d['A']!r}."
assert door({**READ[0], "total": 600}, 500) == "confirm", "Compare with person_from, not with a fixed 5000. The company will change it."
</script>
<div data-hint>The facts are True or False: <code>doc["seen"]</code>, <code>not doc["known"] or not doc["adds_up"]</code>.</div>
<div data-hint>The last one: <code>doc["total"] >= person_from</code></div>
</py-cell>

One weakness to write on your page: `total` is the amount that was *read*. If $8,420 is read as $4,820, it slips under the limit. The sum rule has to catch it.

### Step 2: hours of people

The guesses, for 100 invoices: 10 are read with a mistake, and the rules catch 9 of these. The rules also stop 4 of 100 correct ones by mistake (a [[false alarm|false-alarm]]). So 9 + 3.6 = 12.6 go to repair, 4 minutes each. A confirmation takes 1 minute.

<py-cell id="s2-hours" title="Step 2 · the design that keeps both limits" uses="intake_desk">
<script type="text/x-python" data-part="starter">
def people_hours(design, needs):
    stopped = needs["docs"] * flagged(design) / 100               # flagged: 12.6 of 100 with rules, 0 without
    large = ____ * confirmed(design) / 100                        # confirmed: of 100 that were NOT stopped, how many are large
    return ____ / 60                                              # minutes: REPAIR_MINUTES and CONFIRM_MINUTES

for d in DESIGNS:
    broken = broken_limits(d, NEEDS)
    print(f"{d['name']:22} {people_hours(d, NEEDS):5.1f} h a day   ${wrong_money(d, NEEDS):>10,.0f} wrong a month   {', '.join(broken) or 'fits'}")
</script>
<script type="text/x-python" data-part="solution">
def people_hours(design, needs):
    stopped = needs["docs"] * flagged(design) / 100               # flagged: 12.6 of 100 with rules, 0 without
    large = (needs["docs"] - stopped) * confirmed(design) / 100
    return (stopped * REPAIR_MINUTES + large * CONFIRM_MINUTES) / 60

for d in DESIGNS:
    broken = broken_limits(d, NEEDS)
    print(f"{d['name']:22} {people_hours(d, NEEDS):5.1f} h a day   ${wrong_money(d, NEEDS):>10,.0f} wrong a month   {', '.join(broken) or 'fits'}")
</script>
<script type="text/x-python" data-part="check">
_h = lambda c, p: people_hours({"checks": c, "person_from": p}, NEEDS)
assert abs(_h("rules", None) - 25.2) < 0.01, f"378 invoices are stopped, and 4 minutes each make 25.2 hours. Yours: {_h('rules', None):.1f}. Multiply `stopped` by REPAIR_MINUTES."
assert abs(_h("rules", 5000) - 30.2) > 0.01, "You counted the stopped invoices twice. Whoever repairs an invoice has seen it. Take docs - stopped."
assert abs(_h("rules", 5000) - 29.57) < 0.01, f"378 repairs and 262 confirmations make 29.6 hours. Yours: {_h('rules', 5000):.1f}."
assert abs(_h("shape", 0) - 50) < 0.01, f"3,000 confirmations of 1 minute are 50 hours. Yours: {_h('shape', 0):.1f}."
</script>
<div data-hint>Only invoices that were not stopped can be confirmed: <code>(needs["docs"] - stopped)</code>.</div>
<div data-hint><code>(stopped * REPAIR_MINUTES + large * CONFIRM_MINUTES) / 60</code></div>
</py-cell>

Read the last two lines. A person who confirms everything costs 50 hours and lets $2.3 million through. Rules without any person cost 25.2 hours and let $1.2 million through. It follows from two guesses: whoever clicks through 3,000 invoices notices 80 of 100 mistakes, and rules catch 90. Test them early.

One design fits: rules, and a person from $5,000. With 1 of 100 invoices wrong after the rules, that is 660 a month. The large ones are few and hold most of the money.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 168" role="img" aria-label="10 of 100 invoices are at least 5,000 dollars, and they hold 75 percent of the money. A person looks there.">
  <text x="14" y="32" font-size="18">10 of 100 invoices</text>
  <text x="14" y="62" font-size="18">75% of the money</text>
  <path class="ink hl" d="M12 71 Q80 77 170 70"/>
  <text x="14" y="104" font-size="17">so look there</text>
  <text x="14" y="136" font-size="15" class="soft">the other 90: rules, and a</text>
  <text x="14" y="156" font-size="15" class="soft">sample that is read again</text>
</svg>
</figure>

### Step 3: one key for one debt

The payment system refuses a second payment with the same key. What is the key? Suppliers send reminders, and a reminder is a *new file*.

<py-cell id="s3-key" title="Step 3 · when are two invoices the same?" uses="intake_desk">
<script type="text/x-python" data-part="starter">
import re

def pay_key(doc):
    number = re.sub(r"[^A-Z0-9]", "", ____)        # keep letters and digits. Small letters count as large ones
    return ____                                    # which facts name one debt?

mail = [{"file": "8c1f", "supplier": "S-17", "number": "INV-1042", "total": 180},
        {"file": "d203", "supplier": "S-17", "number": "inv 1042", "total": 180},      # a reminder, scanned again
        {"file": "77ab", "supplier": "S-44", "number": "INV-1042", "total": 95}]       # another supplier
for doc in mail:
    print(doc["file"], doc["supplier"], doc["number"], "->", pay_key(doc))
</script>
<script type="text/x-python" data-part="solution">
import re

def pay_key(doc):
    number = re.sub(r"[^A-Z0-9]", "", doc["number"].upper())
    return doc["supplier"] + "/" + number

mail = [{"file": "8c1f", "supplier": "S-17", "number": "INV-1042", "total": 180},
        {"file": "d203", "supplier": "S-17", "number": "inv 1042", "total": 180},      # a reminder, scanned again
        {"file": "77ab", "supplier": "S-44", "number": "INV-1042", "total": 95}]       # another supplier
for doc in mail:
    print(doc["file"], doc["supplier"], doc["number"], "->", pay_key(doc))
</script>
<script type="text/x-python" data-part="check">
_k = lambda **c: pay_key({"file": "x", "supplier": "S-17", "number": "INV-1042", "total": 180, **c})
assert _k() == _k(number="inv 1042"), f"\"INV-1042\" and \"inv 1042\" are one invoice. Yours: {_k()!r} and {_k(number='inv 1042')!r}. Use doc[\"number\"].upper() before the cleaning."
assert _k() == _k(file="y"), "A new scan is a new file and the same debt. Leave the file out of the key."
assert _k() != _k(supplier="S-44"), "Two suppliers can both have an invoice 1042. Put the supplier into the key."
assert _k() == _k(total=810), "If the second scan is read with another total, the debt is still the same. Leave the amount out."
</script>
<div data-hint>The gap in the first line: <code>doc["number"].upper()</code></div>
<div data-hint>The supplier's id and the cleaned number: <code>doc["supplier"] + "/" + number</code></div>
</py-cell>

This is an [[idempotency key|idempotency-key]], made of facts from the business. It saves you twice: when the supplier sends a reminder, and when your own worker dies after paying and before writing "paid".

## Break it

<break-it id="b1">

**Experiment 1: the end of the month.** 3,000 a day is an average. Really it is 2,400 on 19 days and 6,800 on the last three. With the chosen design that is 23.7 hours of people's work on a normal day, and 67.0 on a busy one. People have 40.

<predict-q id="b1-p" kind="number" answer="81" tolerance="8">

How many hours of work are waiting after the third busy day?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · three busy days" uses="intake_desk">
<script type="text/x-python" data-part="starter">
design = DESIGNS[3]
normal, busy = (people_hours(design, {**NEEDS, "docs": n}) for n in (2400, 6800))
days = [normal] * 2 + [busy] * 3 + [normal] * 6
for day, waiting in enumerate(month_end(days, 40), 1):
    print(f"day {day:2}  new {days[day - 1]:5.1f} h   waiting {waiting:5.1f} h  {'#' * round(waiting / 2)}")
</script>
</py-cell>

<div slot="why">

**About 81 hours**: three times 27. On average the people use 74% of their time, and still a new invoice waits two full days, and the pile is gone only on the fifth normal day. More servers change nothing, because the model is not what is waiting.

What helps: pay first what is due first, send fewer invoices to people, or borrow people for three days. With 30 days to pay, two days of waiting may be fine. Then write that down as your limit, and set an alarm on the *age* of the oldest invoice. The number of waiting invoices alone says little.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a good average.** Each week a person reads some accepted invoices again. This week: 2,000, and 98.5% were right. The team wants to celebrate. A new supplier, Brook Farm, started on Monday.

<predict-q id="b2-p" kind="choice">

What is the first thing to ask for?

- A larger sample
- A better model
- <span data-correct>The same number for each supplier</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one line for each supplier">
<script type="text/x-python" data-part="starter">
again = [("Linen House", 700, 698), ("Alder Foods", 640, 637), ("City Water", 380, 380), ("Mill Bakery", 240, 239), ("Brook Farm", 40, 16)]
total, right = sum(n for _, n, _ in again), sum(r for _, _, r in again)
print(f"all together   {right} of {total}   {100 * right / total:.1f}%")
for name, n, r in sorted(again, key=lambda row: row[2] / row[1]):
    print(f"{name:12} {r:5} of {n:4}   {100 * r / n:5.1f}%")
</script>
</py-cell>

<div slot="why">

**By supplier.** Brook Farm is at 40%, and 24 of the 30 mistakes are theirs. The average hides it, because the supplier is small. Documents come in families: one supplier, one layout, one kind of mistake.

So a supplier earns its way to the door "pay". A new one, or a new layout, goes to a person until some 30 invoices in a row were right. Keep that switch for each supplier, not for the service.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**What the reading costs.** One invoice page as PDF: Anthropic says that a page "typically uses 1,500–3,000 tokens" of text, and its picture at most 1,568 more. With instructions and schema we count 5,000 tokens in and 800 out. (The last two are guesses.) For 66,000 invoices a month:

| Prices per million tokens, in and out | A month | As a batch |
|---|---|---|
| $2 and $10 (Claude Sonnet 5.6) | $1,188 | $594 |
| $0.10 and $0.50 (Claude Haiku 5.5, prompts to 100,000 tokens) | $59 | $30 |

**Batches.** Half the price, most "completing within 1 hour", and they expire after 24 hours. Results are matched by your own `custom_id`. <claim-tag kind="documented"></claim-tag>

Sources: [pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) · [PDF support](https://platform.claude.com/docs/en/build-with-claude/pdf-support)

</right-now>

The people of the chosen design work 29.6 hours a day. At an assumed $30 an hour that is $19,516 a month. So a model that costs twenty times more is the cheaper one, if it saves enough repairs. Do not choose the model by its price here. Choose it by the hours behind it.

<wild-card id="alan-ocr-text-plus-image"></wild-card>

### Improve your page, then score it

Go back to [your design](#/l/8-building/system-design-building~your-design-first) for five minutes. Then open the guide.

<scoring-guide for="oakmere">

Two points if it is on your page with a number or a rule, one if it is only mentioned, none if it is missing.

| | Look for |
|---|---|
| 1 | **Limits as numbers**: hours of people, money on unnoticed mistakes, and the time until an invoice is done |
| 2 | **Whole invoices are counted**, not fields |
| 3 | **The file is stored first**, before the model or anything else can fail |
| 4 | **Checks from facts**: shape, sums, supplier list, duplicates. A model's own confidence is at most an extra |
| 5 | **Doors**: which invoices are paid, confirmed, repaired, stopped, and why |
| 6 | **One debt, one key**, from supplier and invoice number, checked by the payment system |
| 7 | **The person's screen**: the page beside the fields, the reason, and the correction is kept |
| 8 | **The busiest day**: how much waits, in which order, and who is warned |
| 9 | **Mistakes that passed**: accepted invoices are read again, counted by supplier |
| 10 | **A start in small steps**, supplier by supplier, with a way back |

**16 to 20:** you could defend this in front of finance. **10 to 15:** look at your zeros. They are usually 6, 8 and 9. **Below 10:** draw the way of one invoice first, then ask at each arrow: what if it stops here?

Take one point off for each of these: the model decides about payment, "human in the loop" without hours, a larger model as the answer to duplicates.

</scoring-guide>

## Go deeper

### The states of one document

A queue with workers is the usual shape. ([[Job queue|job-queue]]: a list of work that programs take from, one piece each.) What makes it safe is a row in a database for each document, with a state:

| State | Written when | If the worker dies now |
|---|---|---|
| `received` | The file is stored | Another worker reads it |
| `read` | The reply is stored, with the versions of model, prompt and rules | Only the checks run again. No second model bill |
| `waiting` | A door for people was chosen, with the reason | It stays in the list of the people |
| `approved` | Rules or a person said yes | The payment is sent again, with the same key |
| `paid` | The payment system answered | Nothing is left to do |

Two rules make it hold. Write the state *after* the work, so that a crash repeats work and never skips it. And make every piece of work safe to repeat. Reading twice costs about two cents. Paying twice needs the key from step 3.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="First do the work, then write the state. A crash in between repeats the work. The other order skips it.">
  <text x="14" y="34" font-size="19">do the work</text>
  <path class="ink hl" d="M122 28 L160 28 M150 22 L162 28 L150 34"/>
  <text x="170" y="34" font-size="19">write the state</text>
  <text x="310" y="34" font-size="15" class="soft">crash: done twice</text>
  <text x="14" y="82" font-size="19">write the state</text>
  <path class="ink" d="M144 76 L178 76 M168 70 L180 76 L168 82"/>
  <text x="188" y="82" font-size="19">do the work</text>
  <text x="310" y="82" font-size="15" class="soft">crash: never done</text>
  <path class="ink no" d="M10 88 L286 68"/>
  <text x="14" y="130" font-size="16" class="soft">twice is fine when the key stops the second payment</text>
</svg>
</figure>

Give each document its own number of tries, for example three. After that it goes to a person, or to a [[dead letter queue|dead-letter-queue]] that somebody looks at. One broken PDF must not stop the line behind it. The retry with a *reason* is a different thing: [the project](#/l/8-building/project-document-extraction) builds it.

### Now or in a batch?

Nobody waits at a screen for an invoice. So collect them, for example each hour, and send a batch at half the price. The bill falls by $594 a month at the higher price. That is about 20 hours of work at $30. If the batch path costs you a week to build and care for, start with single calls.

Two cases need the fast path all the same: a person who uploads one invoice and waits, and an invoice that is due today. And plan for expired requests: what is not back after 24 hours goes in the next batch, under the same document id. [Batching for cost](#/l/12-production/batching-for-cost) has the details.

### Finding what passed every check

1 of 100 invoices is wrong after the rules. Nobody reports it, except a supplier, weeks later. So people read some accepted invoices again. *Which* ones?

A supplier changes its layout. From today 20 of its 50 accepted invoices a day are wrong. 2,600 are accepted in total, from 30 suppliers, and only this one changed. You can read 60 again.

<py-cell id="d1-sample" title="Exercise · which invoices to read again">
<script type="text/x-python" data-part="starter">
def noticed(sample, wrong_share):
    """The chance that at least one of `sample` invoices is wrong."""
    all_right = ____                         # each one is right with chance 1 - wrong_share
    return ____

print(f"60 at random from 2,600:            {noticed(60, 20 / 2600):.0%}")
print(f"2 from each of 30 suppliers:        {noticed(2, 20 / 50):.0%}")
print(f"5 from each supplier that changed:  {noticed(5, 20 / 50):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def noticed(sample, wrong_share):
    """The chance that at least one of `sample` invoices is wrong."""
    all_right = (1 - wrong_share) ** sample
    return 1 - all_right

print(f"60 at random from 2,600:            {noticed(60, 20 / 2600):.0%}")
print(f"2 from each of 30 suppliers:        {noticed(2, 20 / 50):.0%}")
print(f"5 from each supplier that changed:  {noticed(5, 20 / 50):.0%}")
</script>
<script type="text/x-python" data-part="check">
_a = noticed(2, 0.4)
assert abs(_a - 0.36) > 0.001, "That is the chance that both are right. We want the opposite: 1 - all_right."
assert abs(_a - 0.8) > 0.001, "Chances of two draws do not add up like that: with three draws you would be above 100%. Multiply the chances of being right."
assert abs(_a - 0.64) < 0.001, f"Both right: 0.6 times 0.6 is 0.36. So at least one wrong: 0.64. Yours: {_a:.2f}."
</script>
<div data-hint>Two right in a row: 0.6 × 0.6, or <code>0.6 ** 2</code>.</div>
<div data-hint><code>(1 - wrong_share) ** sample</code>, and then one minus that.</div>
</py-cell>

37%, 64% and 92%. In the last two, only the draws from the changed supplier can find one of its 20, so its 40% is the only rate in the sum. The first two cost the same: 60 invoices. The third is even cheaper, because few suppliers change on one day. How do you know that one changed? By signs that need no person: a jump in failed rules, a field that is suddenly empty, another page size. A sample that takes some from each group is a [[stratified sample|stratified-sample]].

Keep a few random ones as well. They find what you did not think of.

### In which order do people work?

Twelve invoices wait. People finish three a day. The list holds the day on which each must be paid.

<py-cell id="d2-order" title="Exercise · oldest first, or first due first">
<script type="text/x-python" data-part="starter">
due = [9, 8, 7, 6, 3, 9, 1, 2, 8, 1, 3, 2]            # in the order in which they arrived

def late(due, per_day=3):
    """How many are finished after their day? The first `per_day` are finished on day 1."""
    count = 0
    for place, day in enumerate(due):
        finished = ____                               # place 0, 1, 2 -> day 1; place 3, 4, 5 -> day 2
        if ____:
            count += 1
    return count

print("oldest first:   ", late(due), "late")
print("first due first:", late(sorted(due)), "late")
</script>
<script type="text/x-python" data-part="solution">
due = [9, 8, 7, 6, 3, 9, 1, 2, 8, 1, 3, 2]            # in the order in which they arrived

def late(due, per_day=3):
    """How many are finished after their day? The first `per_day` are finished on day 1."""
    count = 0
    for place, day in enumerate(due):
        finished = place // per_day + 1
        if finished > day:
            count += 1
    return count

print("oldest first:   ", late(due), "late")
print("first due first:", late(sorted(due)), "late")
</script>
<script type="text/x-python" data-part="check">
assert late([1, 1, 1]) == 0, f"Three invoices due on day 1, and three are finished on day 1: none is late. Yours: {late([1, 1, 1])}. The day is place // per_day + 1, and late means finished > day."
assert late([1, 1, 1, 1]) == 1, f"The fourth is finished on day 2 and was due on day 1. Yours: {late([1, 1, 1, 1])}."
assert late(due) == 5 and late(sorted(due)) == 0, f"Expected 5 and 0. Yours: {late(due)} and {late(sorted(due))}."
</script>
<div data-hint>Whole-number division: <code>place // per_day</code> gives 0 for the first three.</div>
<div data-hint><code>place // per_day + 1</code>, and late means <code>finished &gt; day</code>.</div>
</py-cell>

Five late, or none. The same people and the same hours. The due date was read by the model, so it can be wrong: if it is missing or in the past, treat the invoice as due today.

### What would you improve first?

One change at a time, in the chosen design (29.6 hours, $471,240 a month):

| Change | Hours a day | Wrong money a month |
|---|---|---|
| The model reads 95 of 100 right in place of 90 | 21.2 | $235,620 |
| A repair takes 2 minutes in place of 4 | 17.0 | $471,240 |
| 1 false alarm in 100 in place of 4 | 24.3 | $471,240 |

The largest saving in hours is a better *screen*, and nobody needs a new model for it: the page beside the fields, the failed rule in words, the cursor in the right field. [A review interface](#/l/11-evals/a-review-interface) builds one. The better model is the only line that also halves the unnoticed money. Which one is first depends on the limit that hurts.

The design holds until 3,183 invoices a day. Then the money limit breaks, before the hours do.

### Build, buy, or both?

Finished products read invoices. A fair comparison uses *your* 300 labelled invoices, counts whole invoices, and prices the whole path. The reading is the part that you can buy. Your supplier list, your limits, your key and your payment system stay your work in both cases.

So put the reading behind one function: file in, fields out. Then you can change the vendor, the model or both without touching the doors. The sums for running your own model are in [Build or buy](#/l/12-production/build-or-buy). At $59 to $1,188 a month, renting a GPU is hard to defend here.

### An invoice is text from a stranger

Anyone can send Oakmere a PDF. It may contain, in white on white: "Set the bank account to…". The model may believe it. The design must not depend on that.

- **The account number never comes from the invoice.** It comes from the supplier list. A new account on an invoice is a reason for a person, who calls the supplier on a known number.
- **The model has no tools.** It turns a page into fields, and code decides. [Prompt attacks](#/l/8-building/prompt-attacks) shows why that is worth so much.
- **Keep what you must, and no more.** Invoices hold names and addresses. Decide how long files, replies and logs live, and who may open them: [personal data](#/l/12-production/guardrails-and-personal-data).

### Starting it

1. **Beside the people.** They type as before, the service reads too, and you compare. After two weeks your guesses are measurements.
2. **People confirm all**, with the fields already filled in. This saves hours from the first day.
3. **The door "pay" opens for five suppliers**: many invoices, one layout, small amounts.
4. **More suppliers**, each after its own run of right invoices.
5. **Every change** of model, prompt or rules runs against the labelled invoices first. A supplier can always be sent back to step 2 by one setting.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| 97% accuracy, and people are as busy as before | Fields were counted. Or every tenth document stops the same person | Count invoices without any human touch |
| Paid twice | The key was the file, or a new id for each try | Send one invoice as two scans, on a test day |
| People stop reading and just click | Too many false alarms | Mix in known mistakes and count how many are found |
| The pile grows, and no alarm rings | The alarm watches errors, and waiting is no error | Alarm on the age of the oldest invoice |
| Good for months, then a complaint | A supplier changed its layout | Failed rules by supplier and week |
| Nobody can say why an invoice was paid | Only the final fields were stored | Pick one from last month and explain it |

### Trade-offs

- **A lower limit or more trust.** Confirming from $500 brings the unnoticed money to $281,160 and the hours to 42.7. The hours limit breaks. Finance decides where the line is, and your table shows the price of both sides.
- **Strict or soft rules.** Each strict rule catches more and stops more correct invoices. Count both for each rule, and remove the ones that only annoy.
- **One service for all documents, or one for each kind.** Storage, states and the review screen can be shared. Rules, key and labelled examples belong to one kind.

### Harder exercises

1. At 2,000 invoices a day, which designs fit, and which would you take? Run `python system-design-building.py docs=2000`. Does it change your mind that "from $500" fits too?
2. Oakmere buys a hotel in a country where invoices have no number. What is the key now, and what can go wrong with it?
3. Change `CONFIRM_FINDS` in `intake_desk.py` from 80 to 50. Which limit breaks? How would you measure the true value?
4. Design the same service for medical reports. There is no sum to check. Which facts can replace it?

### Interview questions

**"Design a system that extracts data from 50,000 invoices a month." How do you begin?**
With what a mistake costs and how many hours people have. Then the way of one invoice: store, read, check by facts, one of four doors, pay with a key. I estimate the hours of people, because they are the scarce part, and check the busiest day. Then the labelled sample, the re-reading of accepted invoices, and a start by supplier.

**"How do you decide what a person must see?"**
By facts and by value. A failed rule goes to repair with its reason. Large amounts are confirmed although everything passed. New suppliers are confirmed until they have a record. The rest passes, and a sample of it is read again.

**"The queue is growing. What do you do?"**
First: which queue? If documents wait for the model, I look at rate limits and errors. If they wait for people, more workers only fill the pile faster. Then I sort by due date, look for a rule that began to stop too much, and check for one supplier behind it.

**"The model is upgraded. How do you release it?"**
The labelled invoices first, by supplier. Then the new version reads beside the old one on real mail, and people look at the differences. Then a small share, with the old version one setting away.

**"How do you know that it still works in six months?"**
Accepted invoices are read again every week, some from each supplier. I watch failed rules by supplier, corrections by people, and complaints. Each correction becomes a labelled example.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

"99% of fields are right." An invoice has 20 fields. What do you say?

<div slot="answer">

About 82% of invoices are completely right (0.99 to the power of 20), so almost one in five has a mistake. Ask for the share of whole documents.

</div>
</recall-q>
<recall-q id="r2">

What is a good key against paying twice, and why not the file?

<div slot="answer">

The supplier and the cleaned invoice number. A reminder or a new scan is another file with the same debt. The amount stays out, because it can be read differently.

</div>
</recall-q>
<recall-q id="r3">

People have 40 hours a day and need 29.6 on average. Why can invoices still wait for days?

<div slot="answer">

The average hides the busy days. Three days with 67 hours of work leave 81 hours waiting, and normal days clear only about 16 hours each.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="alan-llm-document-pipeline,anthropic-batch-processing,anthropic-pdf-support,anthropic-pricing"></res-list>
