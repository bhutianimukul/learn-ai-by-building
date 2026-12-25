---
id: 8-building/project-document-extraction
title: Project: document extraction
build: A program that turns an invoice into checked JSON. It tests each reply against the invoice's own arithmetic, asks again with the reason, sends what it cannot settle to a person, and is measured on twelve invoices.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["json-schema", "eval-basics", "messages-list"]
widget: project-document-extraction
sources:
  - Peppol BIS Billing 3.0, rules for invoice totals (BR-CO-10 to BR-CO-16) | https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/ | opened 2026-12-26
  - Anthropic, Structured outputs schema rules | https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, GPT-6 Luna model page | https://developers.openai.com/api/docs/models/gpt-6-luna | opened 2026-12-26
  - Alan, Lessons from Running an LLM Document Processing Pipeline in Production | https://medium.com/alan/lessons-from-running-an-llm-document-processing-pipeline-in-production-33d87f99cdb1 | 2026-03-23
---

An invoice arrives as a page of text, and the payment system wants JSON. A model can do the reading. This project is about everything around that call: which replies you accept, which you send back, which go to a person, and how you know the split is right. It joins three lessons, and each part links to its own: [Structured output](#/l/8-building/structured-output), [Errors, timeouts and retries](#/l/8-building/errors-and-retries) and [Your first eval](#/l/8-building/first-eval).

### What runs on this page

- **The twelve invoices are ours.** The companies do not exist. Each page is given as text, as [Images, PDFs and files](#/l/8-building/images-and-files) describes getting it.
- **The replies come from a stand-in: a script, not a model.** We typed its mistakes, because each is a kind worth being ready for. So the page shows what your code does with a bad reply. It cannot show how often a real model writes one.
- **Every check, count and decision is computed by your code.** One optional cell calls a real model with your key. We had no key, so that cell has not been run against one.

## Predict

An invoice from a print shop has three lines: 420.00, 260.00 and 120.00. Its subtotal is 800.00. This reply comes back:

```json
{"lines": [{"description": "Brochure", "amount": 420.00},
           {"description": "Poster",   "amount": 260.00}],
 "subtotal": 800.00, "tax": 160.00, "total": 960.00}
```

<predict-q id="p-cheapest" kind="choice">

The third line is missing. Every key is there and every type is right. What is the cheapest thing that can notice?

- Parsing the reply as JSON
- Checking it against a schema
- <span data-correct>Adding up the lines</span>
- Asking the model whether it is sure

<div slot="reveal">

**Adding up the lines.** 420 + 260 is 680, and the reply itself says 800. The document carries its own test, and running it costs one line of code and no call to a model.

The parser is happy: it is JSON. The schema is happy too: a list of two lines is as valid as a list of three.

</div>
</predict-q>

## Play

This is the finished program on all twelve invoices. The replies are the stand-in's.

<invoice-desk id="desk"></invoice-desk>

Three things to try:

1. All rules are off. Look at the counts: how many invoices would be paid with a wrong value in them? Then choose `QC-0907` and find the mistake yourself.
2. Turn on **Arithmetic**. Which wrong ones are left?
3. Choose `SP-4120`, turn on **Amounts are printed** as well, and read what the stand-in did when it was told that its lines did not add up.

The player follows the invoice you chose through the program, one attempt at a time.

<flow-player flow="one-document" input-from="#desk" title="One invoice, attempt by attempt"></flow-player>

## The idea

A schema describes shape. `"total": 1746.00` is a perfect number and the wrong one. So the program asks four questions of each reply, from cheap and general to specific:

| Question | What asks it | What it catches |
|---|---|---|
| Is it JSON? | the parser | text around the object |
| Does it have the right shape? | the schema | a missing key, a text where a number belongs |
| Does it agree with itself? | rules about the document | a missing line, a wrong total, a due date before the invoice date |
| Does it agree with the page? | a search in the text | a number that is not there |

<catch-up id="json-schema">

In this project: the schema says `lines` is a list of objects, `currency` is one of four codes and dates are written YYYY-MM-DD. It is loaded for you, with a function that checks it.

</catch-up>

The third row is the one worth your time. It is made of things you know about invoices, and no API can know them for you. In accounting they are written down: the European Peppol standard for electronic invoices has a rule that the total with VAT equals the total without VAT plus the VAT (rule BR-CO-15).

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Three outcomes for a document. Right: pay it. Review: a person looks, which costs minutes. Wrong: accepted with a wrong value, and nobody looks. The third is the one to drive to zero.">
  <text x="12" y="30" font-size="20">three outcomes</text>
  <text x="12" y="72" font-size="20">right</text>
  <text x="104" y="72" font-size="16" class="soft">pay it</text>
  <text x="12" y="112" font-size="20">review</text>
  <text x="104" y="112" font-size="16" class="soft">a person looks</text>
  <text x="12" y="152" font-size="20">wrong</text>
  <text x="104" y="152" font-size="16" class="soft">paid, and nobody looks</text>
  <path class="ink hl" d="M10 162 Q130 170 270 160"/>
  <text x="12" y="202" font-size="16" class="soft">move documents out of</text>
  <text x="12" y="224" font-size="16" class="soft">"wrong", even into "review"</text>
</svg>
</figure>

What happens to a reply that fails? Two things, in order. **Ask again, with the reason.** The new request holds the page, the bad reply and one line for each problem. Then, after a fixed number of attempts, **give it to a person**, with those same lines attached.

That gives each document one of three outcomes. **Right**: accepted, and every value is correct. **Review**: a person gets it. **Wrong**: accepted, with a wrong value in it. A review costs a few minutes. A wrong one is paid.

<predict-q id="p-wrong" kind="choice">

Two programs read the same 100 invoices. A: 96 right, 4 wrong. B: 88 right, 12 for review. Which would you connect to the payment system?

- A, it gets more right
- <span data-correct>B, it knows which ones it could not read</span>

<div slot="reveal">

**B, for most payment systems.** With A, four wrong payments go out and nothing says which four. With B a person reads twelve pages. The choice is a price: if a review costs more than a mistake, A can win. So a report on an extractor needs all three counts, and "96% accurate" is only one of them.

</div>
</predict-q>

## Code along

Four steps, one program. Fill each gap marked `____` and press **Run**.

Already loaded: `INVOICES`, a list of twelve examples, each with an `id`, the `page` as text, and `gold`, the answer a person wrote down. `stand_in(messages)` returns the text of a reply. `cents(12.5)` is `1250`, and `money(1250)` is `"12.50"`.

### Step 1: the rules inside an invoice

A rule takes the extracted `data` and the `page`, and returns a list of problems in words. The words matter: they go back to the model, or to a person.

<py-cell id="s1-rules" title="Step 1 · arithmetic" uses="invoices">
<script type="text/x-python" data-part="starter">
def arithmetic(data, page):
    found = []
    for line in data["lines"]:
        if cents(line["quantity"] * line["unit_price"]) != cents(line["amount"]):
            found.append(f"{line['description']}: quantity times unit price is not {money(cents(line['amount']))}")
    lines = ____                                         # the line amounts, in cents, added up
    subtotal, tax, total = cents(data["subtotal"]), cents(data["tax"]), cents(data["total"])
    if lines != subtotal:
        found.append(f"the lines add up to {money(lines)}, but subtotal is {money(subtotal)}")
    if ____:                                             # subtotal and tax do not make the total
        found.append(f"subtotal plus tax is {money(subtotal + tax)}, but total is {money(total)}")
    if ____:                                             # due before it was written
        found.append(f"due_date {data['due_date']} is before invoice_date {data['invoice_date']}")
    return found

for invoice in INVOICES:
    data, error = parse(stand_in([{"role": "user", "content": INSTRUCTIONS + invoice["page"]}]))
    print(invoice["id"], error or arithmetic(data, invoice["page"]) or "ok")
</script>
<script type="text/x-python" data-part="solution">
def arithmetic(data, page):
    found = []
    for line in data["lines"]:
        if cents(line["quantity"] * line["unit_price"]) != cents(line["amount"]):
            found.append(f"{line['description']}: quantity times unit price is not {money(cents(line['amount']))}")
    lines = sum(cents(line["amount"]) for line in data["lines"])      # the line amounts, in cents, added up
    subtotal, tax, total = cents(data["subtotal"]), cents(data["tax"]), cents(data["total"])
    if lines != subtotal:
        found.append(f"the lines add up to {money(lines)}, but subtotal is {money(subtotal)}")
    if subtotal + tax != total:                          # subtotal and tax do not make the total
        found.append(f"subtotal plus tax is {money(subtotal + tax)}, but total is {money(total)}")
    if data["due_date"] < data["invoice_date"]:          # due before it was written
        found.append(f"due_date {data['due_date']} is before invoice_date {data['invoice_date']}")
    return found

for invoice in INVOICES:
    data, error = parse(stand_in([{"role": "user", "content": INSTRUCTIONS + invoice["page"]}]))
    print(invoice["id"], error or arithmetic(data, invoice["page"]) or "ok")
</script>
<script type="text/x-python" data-part="check">
def _with(invoice_id, **changes):
    return {**BY_ID[invoice_id]["gold"], **changes}
_good = arithmetic(_with("KP-1042"), "")
assert _good == [], f"KP-1042 adds up, so it should give no problems. Yours gave {_good}. Is one of the tests the wrong way round? Each `if` must be true when something is WRONG. And the lines are added in cents: sum(cents(line['amount']) for line in data['lines'])."
_short = arithmetic(_with("HL-3307", lines=BY_ID["HL-3307"]["gold"]["lines"][:2]), "")
assert _short == ["the lines add up to 305.28, but subtotal is 371.28"], f"With the last line of HL-3307 removed, expect one problem: the lines add up to 305.28, but subtotal is 371.28. Yours gave {_short}. Add the amounts of the lines, not the unit prices."
_total = arithmetic(_with("QC-0907", total=1746.00), "")
assert _total == ["subtotal plus tax is 1476.00, but total is 1746.00"], f"With the total read as 1746.00, expect one problem about subtotal plus tax. Yours gave {_total}. The test is subtotal + tax != total."
_low = arithmetic(_with("QC-0907", total=1000.00), "")
assert len(_low) == 1, f"A total that is too LOW is wrong too. Yours gave {_low}. Compare with !=, not with < or >."
_dates = arithmetic(_with("PG-614", invoice_date="2026-09-07"), "")
assert _dates == ["due_date 2026-08-08 is before invoice_date 2026-09-07"], f"With the invoice date read as 7 September and the due date 8 August, expect one problem about dates. Yours gave {_dates}. Dates written YYYY-MM-DD can be compared as text: data['due_date'] < data['invoice_date']."
_same = arithmetic(_with("PG-614", due_date="2026-07-09"), "")
assert _same == [], f"An invoice due on the day it is written is allowed. Yours gave {_same}. Use <, not <=."
</script>
<div data-hint><code>sum(...)</code> takes a generator: <code>sum(cents(line["amount"]) for line in data["lines"])</code>.</div>
<div data-hint>The other two gaps are true when something is wrong: <code>subtotal + tax != total</code>, and <code>data["due_date"] &lt; data["invoice_date"]</code>. Dates written year first sort correctly as text.</div>
</py-cell>

Six invoices are stopped on the first reply: one is not JSON and five break a rule. `DV-209` is one of the five, and there the stand-in read the page correctly. Keep it in mind.

### Step 2: ask again, with the reason

<catch-up id="messages-list">

In this project: the second request holds three messages. The page, the reply that failed, and your list of problems. The model remembers nothing, so all three are sent again.

</catch-up>

This is the retry for a reply that arrived whole and is wrong. It is not the retry for a server error, which sends the same request again after a wait. That one is built in [Errors, timeouts and retries](#/l/8-building/errors-and-retries).

`find_problems(data, page, rules)` is given. It checks the shape first, then runs your rules.

<py-cell id="s2-extract" title="Step 2 · extract" uses="invoices" needs="s1-rules">
<script type="text/x-python" data-part="starter">
def extract(page, ask, rules, max_attempts=3):
    messages = [{"role": "user", "content": INSTRUCTIONS + page}]
    data, found = None, []
    for attempt in range(1, max_attempts + 1):
        reply = ask(messages)
        data, error = parse(reply)
        found = [error] if error else find_problems(data, page, rules)
        if ____:                                         # nothing is wrong
            return {"status": "accepted", "data": data, "attempts": attempt, "problems": []}
        reasons = "\n".join(f"- {problem}" for problem in found)
        messages.append({"role": "assistant", "content": reply})
        messages.append({"role": "user", "content": f"{REJECTED}. Read the invoice again.\n" + ____})
    return {"status": ____, "data": data, "attempts": max_attempts, "problems": found}

for invoice_id in ("KP-1042", "QC-0907", "DV-209"):
    result = extract(BY_ID[invoice_id]["page"], stand_in, [arithmetic])
    print(invoice_id, result["status"], "after", result["attempts"], "attempt(s)", result["problems"])
</script>
<script type="text/x-python" data-part="solution">
def extract(page, ask, rules, max_attempts=3):
    messages = [{"role": "user", "content": INSTRUCTIONS + page}]
    data, found = None, []
    for attempt in range(1, max_attempts + 1):
        reply = ask(messages)
        data, error = parse(reply)
        found = [error] if error else find_problems(data, page, rules)
        if not found:                                    # nothing is wrong
            return {"status": "accepted", "data": data, "attempts": attempt, "problems": []}
        reasons = "\n".join(f"- {problem}" for problem in found)
        messages.append({"role": "assistant", "content": reply})
        messages.append({"role": "user", "content": f"{REJECTED}. Read the invoice again.\n" + reasons})
    return {"status": "review", "data": data, "attempts": max_attempts, "problems": found}

for invoice_id in ("KP-1042", "QC-0907", "DV-209"):
    result = extract(BY_ID[invoice_id]["page"], stand_in, [arithmetic])
    print(invoice_id, result["status"], "after", result["attempts"], "attempt(s)", result["problems"])
</script>
<script type="text/x-python" data-part="check">
_seen = []
def _spy(messages):
    _seen.append([dict(m) for m in messages])
    return stand_in(messages)
_r = extract(BY_ID["KP-1042"]["page"], _spy, [arithmetic])
assert _r["status"] == "accepted" and _r["attempts"] == 1, f"KP-1042 is read correctly the first time, so it should be accepted after 1 attempt. Yours: {_r['status']} after {_r['attempts']}. The first gap is true when the list of problems is empty: not found."
_seen.clear()
_r = extract(BY_ID["QC-0907"]["page"], _spy, [arithmetic])
assert _r["status"] != "accepted" or _r["data"]["total"] == 1476.00, "QC-0907 was accepted with the wrong total, 1746.00. The first gap must be true only when NO problem was found: not found."
assert len(_seen) > 1 and "subtotal plus tax" in _seen[1][-1]["content"], f"The second request must say what was wrong. Its last message is {_seen[1][-1]['content']!r}. Put the reasons in: the second gap is reasons."
assert _r["status"] == "accepted" and _r["attempts"] == 2, f"Told the reason, the stand-in reads QC-0907 correctly on the second attempt. Yours: {_r['status']} after {_r['attempts']}."
_r = extract(BY_ID["DV-209"]["page"], stand_in, [arithmetic])
assert _r["status"] == "review", f"DV-209 still has a problem after three attempts, so its status should be 'review'. Yours is {_r['status']!r}. A document that never passed must not be accepted, whatever it holds."
assert _r["problems"], "A document for review should carry its problems, so the person knows where to look."
</script>
<div data-hint>An empty list is false in Python, so "nothing is wrong" is <code>not found</code>.</div>
<div data-hint>The message ends with <code>reasons</code>, the text built one line above. The last status is the text <code>"review"</code>.</div>
</py-cell>

`QC-0907` was fixed by one line of feedback. `DV-209` went to a person after three attempts, and that is the correct result: its own subtotal is a mistake by the supplier. 150 + 275 is 425 and the page says 452. No reading of the page can pass. A person has to phone them.

### Step 3: the eval

<catch-up id="eval-basics">

In this project: twelve invoices, each with the answer a person wrote down. The check is exact: every field equal, or it is not right. And there are three results, not two.

</catch-up>

[Your first eval](#/l/8-building/first-eval) built a pass rate. An extractor needs one more count, because it can also say "I do not know".

<py-cell id="s3-eval" title="Step 3 · three outcomes" uses="invoices" needs="s2-extract">
<script type="text/x-python" data-part="starter">
def outcome(result, gold):
    if ____:                                             # a person gets it
        return "review"
    return ____                                          # "right" only when every field equals the written answer

def run_eval(run):
    board = {"right": [], "wrong": [], "review": [], "calls": 0}
    for invoice in INVOICES:
        result = run(invoice["page"])
        board[outcome(result, invoice["gold"])].append(invoice["id"])
        board["calls"] += result["attempts"]
    return board

print("any reply that parses")
show(run_eval(lambda page: extract(page, stand_in, rules=[], max_attempts=1)))
print("arithmetic, up to 3 attempts")
show(run_eval(lambda page: extract(page, stand_in, [arithmetic])))
</script>
<script type="text/x-python" data-part="solution">
def outcome(result, gold):
    if result["status"] == "review":                     # a person gets it
        return "review"
    return "right" if result["data"] == gold else "wrong"     # every field equals the written answer

def run_eval(run):
    board = {"right": [], "wrong": [], "review": [], "calls": 0}
    for invoice in INVOICES:
        result = run(invoice["page"])
        board[outcome(result, invoice["gold"])].append(invoice["id"])
        board["calls"] += result["attempts"]
    return board

print("any reply that parses")
show(run_eval(lambda page: extract(page, stand_in, rules=[], max_attempts=1)))
print("arithmetic, up to 3 attempts")
show(run_eval(lambda page: extract(page, stand_in, [arithmetic])))
</script>
<script type="text/x-python" data-part="check">
_g = BY_ID["LW-7750"]["gold"]
_ok = {"status": "accepted", "data": dict(_g), "attempts": 1, "problems": []}
_bad = {"status": "accepted", "data": {**_g, "invoice_date": "2026-03-04"}, "attempts": 1, "problems": []}
_rev = {"status": "review", "data": dict(_g), "attempts": 3, "problems": ["x"]}
assert outcome(_ok, _g) == "right", f"An accepted result equal to the written answer is 'right'. Yours is {outcome(_ok, _g)!r}. Compare result['data'] with gold."
assert outcome(_bad, _g) == "wrong", f"An accepted result with one wrong date is 'wrong'. Yours is {outcome(_bad, _g)!r}. Compare the whole object, result['data'] == gold, not only the totals."
assert outcome(_rev, _g) == "review", f"A document for a person is 'review', even when its data happens to be correct: nobody knew. Yours is {outcome(_rev, _g)!r}. Test the status first."
_b = run_eval(lambda page: extract(page, stand_in, [arithmetic]))
assert (len(_b["right"]), len(_b["wrong"]), len(_b["review"])) == (8, 3, 1), f"With the arithmetic rule expect 8 right, 3 wrong and 1 for review. Yours: {len(_b['right'])}, {len(_b['wrong'])}, {len(_b['review'])}."
</script>
<div data-hint>The status is in the result: <code>result["status"] == "review"</code>.</div>
<div data-hint>One line decides the rest: <code>"right" if result["data"] == gold else "wrong"</code>. Python compares nested dictionaries and lists for you.</div>
</py-cell>

Before your rules: 5 right, 6 wrong. After: 8 right, 3 wrong, 1 for a person, with 19 calls instead of 12. All twelve were valid, or became valid, JSON.

Three are still wrong, and they passed every rule you wrote. That is what the eval is for. Read one.

### Step 4: read a failure, then add a rule

`SP-4120` lost its third line. Your program said: the lines add up to 680.00, but subtotal is 800.00. The stand-in answered with subtotal 680.00 and total 840.00. The numbers now agree with each other, and not with the page.

We scripted that reply. The risk behind it is general: a message that says two numbers disagree does not say which one is wrong. So add a rule that asks the page.

`amounts_on(page)` is given. It returns the set of amounts printed on the page, in cents, and reads `1,476.00` and `1.476,00` alike.

<py-cell id="s4-printed" title="Step 4 · printed on the page?" uses="invoices" needs="s3-eval">
<script type="text/x-python" data-part="starter">
def printed(data, page):
    on_page = amounts_on(page)
    found = []
    for name in ("subtotal", "tax", "total"):
        if ____:                                         # this amount is nowhere on the page
            found.append(f"{name} {money(cents(data[name]))} is not printed on the invoice")
    return found

result = extract(BY_ID["SP-4120"]["page"], stand_in, [arithmetic, printed])
print("SP-4120", result["status"], result["problems"])
print()
both = ____                                              # the list of both rules
show(run_eval(lambda page: extract(page, stand_in, both)))
</script>
<script type="text/x-python" data-part="solution">
def printed(data, page):
    on_page = amounts_on(page)
    found = []
    for name in ("subtotal", "tax", "total"):
        if cents(data[name]) not in on_page:             # this amount is nowhere on the page
            found.append(f"{name} {money(cents(data[name]))} is not printed on the invoice")
    return found

result = extract(BY_ID["SP-4120"]["page"], stand_in, [arithmetic, printed])
print("SP-4120", result["status"], result["problems"])
print()
both = [arithmetic, printed]                             # the list of both rules
show(run_eval(lambda page: extract(page, stand_in, both)))
</script>
<script type="text/x-python" data-part="check">
_e = BY_ID["SP-4120"]
_fit = {**_e["gold"], "subtotal": 680.00, "total": 840.00}
_p = printed(_fit, _e["page"])
assert len(_p) == 2 and "680.00" in _p[0] and "840.00" in _p[1], f"680.00 and 840.00 are not on the page of SP-4120, and 160.00 is. Expect two problems. Yours gave {_p}. on_page holds cents, so test cents(data[name]) not in on_page."
assert printed(_e["gold"], _e["page"]) == [], "The written answer of SP-4120 was copied from its page, so it should give no problems. Is the test the right way round? It must be true when the amount is NOT there."
_rm = BY_ID["RM-88"]
assert printed(_rm["gold"], _rm["page"]) == [], "RM-88 writes 2.391,42. Compare through cents() and amounts_on(), not by searching for the text of the number."
assert isinstance(both, (list, tuple)) and arithmetic in both and printed in both, f"both should be a list that holds the two functions, [arithmetic, printed]. Yours is {both!r}. A second rule does not replace the first."
_b = run_eval(lambda page: extract(page, stand_in, both))
assert (len(_b["right"]), len(_b["wrong"]), len(_b["review"])) == (8, 2, 2), f"With both rules expect 8 right, 2 wrong and 2 for review. Yours: {len(_b['right'])}, {len(_b['wrong'])}, {len(_b['review'])}."
</script>
<div data-hint>Both sides must be in cents: <code>cents(data[name]) not in on_page</code>.</div>
<div data-hint>The rules are a list of functions, without brackets after their names: <code>[arithmetic, printed]</code>.</div>
</py-cell>

8 right, 2 wrong, 2 for review. The rule did not make one more invoice right. It moved one, `SP-4120`, from **wrong** to **review**, which is the move you want.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A retry message says the lines add up to 680 but the subtotal is 800. Two answers satisfy it: find the missing line, or change the subtotal to 680. Only the page can tell them apart.">
  <text x="12" y="30" font-size="19">"lines make 680, subtotal says 800"</text>
  <path class="ink" d="M90 42 L60 72 M60 60 L58 74 L72 71"/>
  <path class="ink" d="M250 42 L290 72 M276 71 L292 74 L289 59"/>
  <text x="12" y="98" font-size="18">find the lost line</text>
  <text x="236" y="98" font-size="18">make subtotal 680</text>
  <path class="ink no" d="M230 93 L402 88"/>
  <text x="12" y="138" font-size="17" class="soft">both pass the sum. only the page can tell.</text>
  <path class="ink hl" d="M160 148 Q290 155 416 146"/>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: leave out the cents.** A colleague finds `cents()` fussy and compares the amounts directly with `==`. Eleven of the twelve written answers add up. `DV-209` does not, and it is left out here.

<predict-q id="b1-p" kind="number" answer="1">

How many of the eleven correct invoices does the simpler rule refuse?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · == on amounts" uses="invoices">
<script type="text/x-python" data-part="starter">
def adds_up(d):                                          # the same rules, without cents()
    return (all(l["quantity"] * l["unit_price"] == l["amount"] for l in d["lines"])
            and sum(l["amount"] for l in d["lines"]) == d["subtotal"]
            and d["subtotal"] + d["tax"] == d["total"])

correct = [e for e in INVOICES if arithmetic(e["gold"], e["page"]) == []]
refused = [e["id"] for e in correct if not adds_up(e["gold"])]
print(len(correct), "correct invoices, refused:", refused)
for line in BY_ID["MT-5531"]["gold"]["lines"]:
    print(line["quantity"], "x", line["unit_price"], "=", line["quantity"] * line["unit_price"], " printed:", line["amount"])
</script>
</py-cell>

<div slot="why">

**One.** Six pairs of gloves at 4.20 make `25.200000000000003`. The amount 4.20 has no exact form as a binary number, as [Just enough Python](#/l/0-start/just-enough-python) showed with `0.1 + 0.2`.

<figure class="hand-note">
<svg viewBox="0 0 460 104" role="img" aria-label="Crossed out: 6 times 4.20 equals 25.20, compared as decimals. Below: 6 times 420 cents equals 2520 cents, compared as whole numbers.">
  <text x="12" y="34" font-size="20">6 × 4.20 == 25.20</text>
  <path class="ink no" d="M8 29 L186 23"/>
  <text x="212" y="34" font-size="16" class="soft">25.200000000000003</text>
  <text x="12" y="78" font-size="20">2520 == 2520</text>
  <path class="ink hl" d="M10 87 Q70 92 136 86"/>
  <text x="212" y="78" font-size="16" class="soft">round to whole cents, then compare</text>
</svg>
</figure>

Look at what this bug does in the full program. The reply was right. The rule refuses it, asks twice more, gets the same right answer each time, and sends it to a person with a complaint nobody can understand. A wrong rule costs three calls and a review for every document it hits, and the model gets the blame. So **test your rules on the written answers**: every one of them should pass, or you should know why it does not.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: more attempts.** Two invoices end in review after three attempts. Someone suggests ten.

<predict-q id="b2-p" kind="number" answer="0">

How many more invoices come out right with ten attempts?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · three attempts, then ten" uses="invoices">
<script type="text/x-python" data-part="starter">
for limit in (1, 2, 3, 10):
    print("up to", limit, "attempts")
    show(run_eval(lambda page: extract(page, stand_in, [arithmetic, printed], max_attempts=limit)))
</script>
</py-cell>

<div slot="why">

**None**, for 34 calls instead of 20. Every invoice that a second look could fix was fixed on the second attempt. One of the other two cannot pass at all: `DV-209` is wrong on paper. The other, `SP-4120`, answers its third request with the same reply as its second, because we scripted it to.

With a real model the curve is not this clean, so measure it: record on which attempt each document was accepted, and set the limit where the line goes flat. What carries over is the `DV-209` case. Some documents break your rules because the world does, and a retry has nothing to fix. The one danger is a model that is asked ten times to make a wrong page add up, and at last does.

</div>
</break-it>

## In real models

What we expect to last:

- **Shape can be guaranteed. Truth cannot.** Vendors can hold a reply to your schema while it is written. Whether 1746 is the total is still yours to check.
- **A document carries its own tests.** Totals, dates, ids with check digits, a currency that fits the country. Look for what must be true before you look for a better model.
- **A retry needs a reason and a limit.** Without a reason you ask the same question again. Without a limit you pay for a document that cannot pass.
- **Three counts, not one.** Right, wrong, review.

<right-now checked="2026-12-26">

**What a schema can and cannot say at one vendor.** Read on Anthropic's page on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| You would like to write | On Anthropic's API |
|---|---|
| Every key required, no others | supported. `additionalProperties` must be `false` |
| A date | supported: the string format `date` |
| One of four currencies | supported: `enum` |
| `"total": {"minimum": 0}` | "Numerical constraints (such as `minimum`, `maximum`, `multipleOf`)" return a 400 error |
| "at least two lines" | array limits "beyond `minItems` of 0 or 1" return a 400 error |
| "the lines add up to the subtotal" | JSON Schema has no way to say it, at any vendor |

The page also advises you "to make each property required and to allow `null` for a value that your input might lack". An invoice with no due date needs that: if a date is required, the model has to write one.

Source: [Anthropic: structured outputs schema rules](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules)

</right-now>

### One invoice, with a real model

This cell is optional, and **we have not run it with a key**. It sends one invoice through the finished program with a real model in place of the stand-in. Without a key it says so and stops.

<right-now checked="2026-12-26">

**What it costs with a key.** At most 3 requests to `claude-haiku-5-5` or `gpt-6-luna`, both listed at $0.10 per million input tokens and $0.50 per million output tokens. The first request is about 800 characters, near 200 tokens at 4 characters a token (an estimate). Allowing 1,500 tokens in and 1,024 out for every request, the whole run stays under $0.002 (3 × (1,500 × $0.10 + 1,024 × $0.50) ÷ 1,000,000). Use a personal key with a spending limit.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

</right-now>

<api-key provider="anthropic"></api-key>

<py-cell id="m1-live" title="Optional · a real model reads LW-7750" uses="invoices" llm>
<script type="text/x-python" data-part="starter">
class NoKey(Exception):
    pass

def ask_model(messages):
    reply = chat(messages, max_tokens=1024)
    if reply["provider"] == "standin":                   # the course's own stand-in cannot read an invoice
        raise NoKey
    return reply["text"]

invoice = BY_ID["LW-7750"]                               # its dates are written 03/04/2026 and 04/05/2026
try:
    result = extract(invoice["page"], ask_model, [arithmetic, printed, known_supplier])
    print(result["status"], "after", result["attempts"], "attempt(s)", result["problems"])
    print("outcome:", outcome(result, invoice["gold"]))
    if result["data"]:
        print("fields that differ:", wrong_fields(result["data"], invoice["gold"]))
except NoKey:
    print("No key, so no model was called. Everything else in this lesson works without one.")
except LLMError as error:
    print("the call failed:", error.kind, error.message)
</script>
</py-cell>

Some models put the JSON inside a code fence. Then the parser refuses the first reply and your loop asks again, which works and costs a call. In production use the vendor's structured output setting instead. The lesson on [structured output](#/l/8-building/structured-output) has the request.

### A company that does this

<wild-card id="alan-ocr-text-plus-image" ask></wild-card>

## Go deeper

### The two that are still wrong

After step 4 two invoices are accepted with a wrong value. Neither breaks any rule about numbers.

- `FE-3081` prints the customer at the top and the supplier at the bottom. The stand-in gave the customer as the supplier.
- `LW-7750` is dated 03/04/2026 and due 04/05/2026. Read day first, that is 3 April and 4 May. Read month first, it is 4 March and 5 April. Both are possible, both are in order, and 31 or 32 days is a normal time to pay.

The first is fixed by something your company already has: the list of suppliers it pays. `known_supplier` looks the name up. Your own company is never on that list, so the reply fails, and the retry says why. When a value must come from a list you own, check it against the list, or give the list to the model as an `enum`.

The second cannot be fixed by asking. The page does not say which way to read the date, so a second reply is a second guess. What code can do is notice that the page is unclear.

### Exercise: notice a date nobody can read

`date_pairs(page)` is given. For each date such as `28/06/2026` on the page it returns the first number, the second number and the text. Month names and dates written year first are not included: they are already clear.

<py-cell id="d1-dates" title="Exercise · ambiguous_dates" uses="invoices">
<script type="text/x-python" data-part="setup">
import re
def date_pairs(page):
    return [(int(a), int(b), text) for text, a, b in re.findall(r"\b((\d{2})[/.](\d{2})[/.]\d{4})\b", page)]
</script>
<script type="text/x-python" data-part="starter">
def ambiguous_dates(page):
    pairs = date_pairs(page)
    # One date with a number above 12 shows which number is the day, for the whole page.
    if any(____ for first, second, text in pairs):
        return []
    # What is left could be read both ways, unless both ways give the same date.
    return [text for first, second, text in pairs if ____]

for invoice in INVOICES:
    pairs = [text for _, _, text in date_pairs(invoice["page"])]
    if pairs:
        print(invoice["id"], pairs, "->", ambiguous_dates(invoice["page"]) or "clear")
</script>
<script type="text/x-python" data-part="solution">
def ambiguous_dates(page):
    pairs = date_pairs(page)
    # One date with a number above 12 shows which number is the day, for the whole page.
    if any(first > 12 or second > 12 for first, second, text in pairs):
        return []
    # What is left could be read both ways, unless both ways give the same date.
    return [text for first, second, text in pairs if first != second]

for invoice in INVOICES:
    pairs = [text for _, _, text in date_pairs(invoice["page"])]
    if pairs:
        print(invoice["id"], pairs, "->", ambiguous_dates(invoice["page"]) or "clear")
</script>
<script type="text/x-python" data-part="check">
_l = ambiguous_dates(BY_ID["LW-7750"]["page"])
assert _l == ["03/04/2026", "04/05/2026"], f"Both dates of LW-7750 can be read two ways. Yours returned {_l}."
_b = ambiguous_dates(BY_ID["BH-2217"]["page"])
assert _b == [], f"BH-2217 is dated 04/22/2026. There is no month 22, so its order is month first and nothing is unclear. Yours returned {_b}. Test both numbers: first > 12 or second > 12."
_p = ambiguous_dates(BY_ID["PG-614"]["page"])
assert _p == [], f"PG-614 also prints 28/06/2026, which settles the order for the page. Yours returned {_p}. Is the first test looking for a number above 12 in ANY date?"
_s = ambiguous_dates("Date 08/08/2026")
assert _s == [], f"08/08/2026 is 8 August whichever way you read it. Yours returned {_s}. Keep a date only when first != second."
_t = ambiguous_dates("Date 12/11/2026")
assert _t == ["12/11/2026"], f"12/11/2026 can be 12 November or 11 December. Yours returned {_t}. The limit is above 12, not 12."
</script>
<div data-hint>A month is never above 12. If either number is, that number is the day: <code>first &gt; 12 or second &gt; 12</code>.</div>
<div data-hint>The two readings differ when the numbers differ: <code>first != second</code>.</div>
</py-cell>

It assumes one page uses one order. That is a reasonable rule about a supplier's template and it can be wrong, for example when a page quotes somebody else's document.

An unclear date is a property of the page, not of a reply. So the finished program tests for it **before** it calls a model, and saves the call.

<py-cell id="d1b-all" title="The finished program" uses="invoices">
<script type="text/x-python" data-part="starter">
def pipeline(page):
    unclear = ambiguous_dates(page)
    if unclear:                                          # no reply can settle this, so ask nobody
        return {"status": "review", "data": None, "attempts": 0, "problems": [f"day or month first? {d}" for d in unclear]}
    return extract(page, stand_in, [arithmetic, printed, known_supplier])

show(run_eval(pipeline))
for invoice in INVOICES:
    result = pipeline(invoice["page"])
    if result["status"] == "review":
        print(f"  {invoice['id']}: {result['problems'][0]}")
</script>
</py-cell>

9 right, 0 wrong, 3 for a person, 20 calls. Each of the three arrives with a reason.

A better fix for `LW-7750` than review exists: store the date order with the supplier, once a person has settled it. The second invoice from the same company is then clear.

### What "0 wrong" is worth

It looks finished, and two things say it is not. We wrote the mistakes and we wrote the rules, so the rules fit. And twelve is a small number.

The second can be put in figures. Suppose the program really gets a share $p$ of all invoices wrong. The chance that one invoice is not wrong is $1-p$. The chance that twelve in a row are not wrong is $(1-p)^{12}$. With $p = 0.10$ that is $0.9^{12} = 0.28$. So a program that ruins one invoice in ten still shows a clean run of twelve more than one time in four.

Turn the question round: what is the highest $p$ that would still give a clean run at least 5 times in 100? Solve $(1-p)^n = 0.05$ and get $p = 1 - 0.05^{1/n}$.

<py-cell id="d2-rate" title="Exercise · what a clean run rules out" uses="invoices">
<script type="text/x-python" data-part="starter">
def highest_rate(n, chance=0.05):
    """No error in n documents. The highest error rate that still gives a clean run with this chance."""
    return ____

def documents_needed(rate, chance=0.05):
    """How many documents without an error before you may say 'below this rate'."""
    for n in range(1, 100_000):
        if ____:                                         # n clean documents are enough
            return n

for n in (12, 100, 300):
    print(f"0 wrong in {n:3}: the true rate could still be {highest_rate(n):.1%}")
print("to say 'below 1 in 100':", documents_needed(0.01), "clean documents")
print("to say 'below 1 in 1000':", documents_needed(0.001), "clean documents")
</script>
<script type="text/x-python" data-part="solution">
def highest_rate(n, chance=0.05):
    """No error in n documents. The highest error rate that still gives a clean run with this chance."""
    return 1 - chance ** (1 / n)

def documents_needed(rate, chance=0.05):
    """How many documents without an error before you may say 'below this rate'."""
    for n in range(1, 100_000):
        if highest_rate(n, chance) <= rate:              # n clean documents are enough
            return n

for n in (12, 100, 300):
    print(f"0 wrong in {n:3}: the true rate could still be {highest_rate(n):.1%}")
print("to say 'below 1 in 100':", documents_needed(0.01), "clean documents")
print("to say 'below 1 in 1000':", documents_needed(0.001), "clean documents")
</script>
<script type="text/x-python" data-part="check">
_h = highest_rate(12)
assert isinstance(_h, float) and 0 < _h < 1, f"The result is a share between 0 and 1. Yours for 12 is {_h!r}. The formula is 1 - chance ** (1 / n)."
assert abs((1 - _h) ** 12 - 0.05) < 1e-9, f"Put your answer back in: (1 - p) to the power 12 should be 0.05. With your p = {_h:.4f} it is {(1 - _h) ** 12:.4f}. Mind the brackets: chance ** (1 / n), not chance ** 1 / n."
assert abs(highest_rate(1) - 0.95) < 1e-9, "One clean document rules out almost nothing: for n = 1 the answer is 0.95."
_n = documents_needed(0.01)
assert _n == 299, f"For 1 in 100 the answer is 299. Yours is {_n}. Stop at the first n where highest_rate(n, chance) <= rate."
assert documents_needed(0.25) == 11, f"For a rate of 0.25 the answer is 11. Yours is {documents_needed(0.25)}."
</script>
<div data-hint>The formula from the text, in Python: <code>1 - chance ** (1 / n)</code>.</div>
<div data-hint>Enough means that the highest rate you cannot rule out has come down to the one you want: <code>highest_rate(n, chance) &lt;= rate</code>.</div>
</py-cell>

Twelve clean invoices leave room for an error rate of 22%. To claim "below 1 in 100" you need 299 without a single error. A quick rule for the same sum is 3 divided by n. All of it assumes that the documents are a fair sample of what will arrive, and ours are not: a sample of your own post is.

So a new supplier, a new layout or a new language starts the count again. Teams handle that by sending a random share of **accepted** documents to a person as well. It is the only way to see the count of wrong ones in production, because nothing else in the program knows about them.

### Which rules to write

Read failures first, then write the rule that catches the most of them. Some candidates for invoices, and where each stops:

| Rule | Catches | Does not catch |
|---|---|---|
| Lines add up to the subtotal | a missing or doubled line, a misread amount | two mistakes that cancel out, or a document with a discount you did not model |
| Subtotal plus tax is the total | a misread total | a wrong tax rate read consistently |
| The amount is printed on the page | an invented or adjusted number | a real number from the wrong row |
| Due date is not before invoice date | many swapped dates | a swap that stays in order |
| Supplier is on our list | buyer and seller exchanged, a misread name | the right group, the wrong subsidiary |
| This supplier and invoice number are new | the same invoice sent twice | a duplicate with a retyped number |

The last row belongs to the payment, not to the reading, and it is the cheapest of all. It is the [[idempotency key|idempotency-key]] of accounting.

Real invoices need more rules. The Peppol list also has document level discounts and charges, amounts already paid and a rounding amount: "Amount due for payment (BT-115) = Invoice total amount with VAT (BT-112) -Paid amount (BT-113) +Rounding amount (BT-114)." If your rule leaves these out, honest invoices end in review. Watch the review pile for a rule that is wrong. <claim-tag kind="documented"></claim-tag>

### Should code do the sums?

A tempting design: take only the lines from the model, and let code compute subtotal, tax and total. The result always adds up. It also throws away the test. If a line is missing, the computed total is confidently wrong, and the number that would have shown it was never read.

Read the redundant numbers **because** they are redundant. Then compare. The same argument says: tell the model to copy, not to correct. The instructions on this page do. If a model silently repairs `DV-209`, you pay an invoice that the supplier wrote wrongly, and nobody knows.

Money is worth one more decision. The cells keep amounts as JSON numbers and compare in cents. In production, ask for amounts as text and parse them with `Decimal`, or use whole cents throughout. And not every currency has two decimals: the yen has none.

### The order of the checks

Parse, then shape, then rules, then page. It is not only tidy. `arithmetic` reads `data["lines"]`, so on a reply with no `lines` it would raise a `KeyError` in the middle of your batch. `find_problems` runs the rules only when the shape is right.

Cost has an order too. Everything here is free next to a model call, so run all rules and send all problems back at once. One problem at a time turns three mistakes into three retries.

### Where the retry comparison stops

A retry after a timeout sends the same request and hopes the world has changed. This retry changes the request. Two results follow. It is not safe to hide it inside a client library that retries by itself: the reason has to come from your rules. And each attempt is longer than the last, because it carries the page, every bad reply and every complaint.

Keep the two apart in the log as well. "Three attempts" can mean a slow morning at the vendor or a document nobody can read.

### What the person sees

The review queue is part of the program. Useful for each document: the page next to the fields, the problems in words, and the field each one is about. Store what the person corrects. Those corrections are new examples with a written answer, chosen by your own failures, and next month's eval should hold them. Alan, in the card above, sends documents "to human review with structured validation errors explaining exactly what went wrong".

One trap: a person who confirms ninety correct documents will confirm the ninety-first. Mix in a few with a known mistake, and count how many are found.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Correct documents end in review | A rule is wrong, or money is compared as floats | Run every rule on the written answers. Each should pass |
| Retries never help | The message says "invalid", with no reason | Print the last request of a document in review |
| The totals agree and are wrong | The reply was changed to satisfy the rule | Check amounts against the page. Tell the model to copy |
| Dates are wrong for one supplier | Day and month order | Group wrong fields by supplier |
| The due date is invented | The field is required and the page has none | Allow `null`, and add a test invoice without one |
| A batch dies in the middle | A rule ran on data with the wrong shape | Shape first. Give each document its own `try` |
| The eval is green and finance is unhappy | "Review" is counted as success, or accepted documents are never sampled | Report three counts. Sample the accepted ones |

### In production

- **Keep the page, the reply, the problems and the versions** of prompt, schema and rules for each document. When a payment is questioned, this is the answer.
- **Run the eval before any change**, as [Your first eval](#/l/8-building/first-eval) sets up. A new rule is a change too.
- **Watch the review rate per supplier and per day.** A jump means a new layout, or a rule that broke.
- **Limit what the program can do.** It proposes a payment, and a different system pays it. An invoice is text from a stranger, and [Prompt attacks](#/l/8-building/prompt-attacks) shows what such text can ask for.
- **Batch it.** Nobody waits for an invoice at a screen. Anthropic's Batch API and OpenAI's Batch prices were both half the normal price on the pages we opened on 26 December 2026.

### Harder exercises

1. Write `not_seen(data, page)` for duplicates: keep a set of (supplier, invoice number) and refuse the second. Then decide where the set is updated: when a document is accepted, or when it is paid?
2. Extend `printed` to every line amount. Run the eval. Then invent an invoice where the rule refuses a correct reply.
3. Break the stand-in in a new way: add a reply where quantity and unit price are exchanged, 6.25 × 18 for 18 × 6.25. Which rule notices? Write one that does.
4. Change `outcome` so that it reports which fields are wrong, and count wrong fields over the twelve for the program without rules. Which field would you work on first?
5. Give each outcome a price: 2.00 for a review, 150.00 for a wrong payment, 0.01 for a call. Which of the four versions on this page is cheapest? At what price for a review does the order change?

### Interview questions

**"Design a system that extracts data from 50,000 invoices a month."**
Say what the output feeds and what a mistake costs. Then: get the text, call the model with a schema, check shape, check the invoice's own arithmetic and the page, retry with reasons and a limit, and send the rest to a review queue. Measure right, wrong and review on a labelled sample by supplier. Sample accepted documents for ever. Run it as a batch.

**"The model gives valid JSON every time. Why are you still validating?"**
Valid JSON fits a shape. A missing line, a misread total and a swapped date all fit it. In this lesson eleven of twelve first replies parsed and five of the twelve were right.

**"How would you choose the number of retries?"**
Record the attempt on which each document was accepted, and stop where the curve is flat. Separate documents that cannot pass, because no limit helps them. Count the cost of the last useful attempt over all documents that needed it.

**"Your extractor is 96% accurate. Is that good?"**
Ask per what: per field or per document. Ten fields at 99.6% each make about 96% per document if mistakes are independent. Then ask what happens to the 4%: known and sent to a person, or paid.

**"A supplier's invoice does not add up. What should the system do?"**
Read it as printed, notice, and give it to a person with the reason. It must not correct the number, and it must not ask the model until the number changes.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the four questions the program asks of every reply, from the most general to the most specific, and one mistake that only the third can catch.

<div slot="answer">

Is it JSON? Does it have the right shape? Does it agree with itself? Does it agree with the page? A missing line, a misread total or a due date before the invoice date passes the first two and fails the third.

</div>
</recall-q>
<recall-q id="r2">

You tell a model that its lines add up to 680 and its subtotal says 800. Name the two replies that would satisfy your rule, and what tells them apart.

<div slot="answer">

It can find the missing line, or it can change the subtotal to 680. Both make the sum right. A second rule tells them apart: every amount must be printed on the page, and 680 is not.

</div>
</recall-q>
<recall-q id="r3">

Twelve invoices, none accepted with a wrong value. What may you say about the error rate, and which three counts belong in the report?

<div slot="answer">

Very little: a true rate of 22% would still give a clean run of twelve 5 times in 100. About 300 clean documents are needed to say "below 1 in 100". Report right, wrong and review, because a document sent to a person is not a mistake and not a success.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="peppol-invoice-rules,anthropic-structured-outputs-schema-rules,openai-structured-outputs-guide,alan-llm-document-pipeline,husain-field-guide,anthropic-pdf-support"></res-list>
