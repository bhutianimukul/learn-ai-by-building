---
id: 12-production/guardrails-and-personal-data
title: Protect 3: guardrails and personal data
build: A filter that finds personal data in a customer's message, masks it before the model and the log see it, puts it back for the customer, and checks the reply. Then two counts for it over 40 messages: what it missed, and what it masked by mistake.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["system-prompt", "eval-basics"]
widget: guardrails-and-personal-data
sources:
  - OWASP, LLM02:2026 Sensitive Information Disclosure | https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/ | opened 2026-12-26
  - Amazon Web Services, Bedrock Guardrails: sensitive information filters | https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-sensitive-filters.html | opened 2026-12-26
  - OpenAI, Introducing OpenAI Privacy Filter | https://openai.com/index/introducing-openai-privacy-filter/ | 2026-04-22
  - Presidio, documentation home | https://data-privacy-stack.github.io/presidio/ | opened 2026-12-26
  - Dialpad, Why a false all clear is the real risk in PII redaction | https://www.dialpad.com/blog/how-dialpad-engineers-pii-redaction-to-fail-safe/ | 2026-12-12
  - GDPR, Article 4, definitions | https://gdpr-info.eu/art-4-gdpr/ | opened 2026-12-26
  - GDPR, Recital 26 | https://gdpr-info.eu/recitals/no-26/ | opened 2026-12-26
  - Ofcom, Telephone numbers for drama use | https://www.ofcom.org.uk/phones-and-broadband/phone-numbers/numbers-for-drama | opened 2026-12-26
  - Stripe, Testing | https://docs.stripe.com/testing | opened 2026-12-26
---

A customer types a card number into your chat box. Your code sends the text to a model provider, writes it to a log, and copies it into a trace. Nobody planned any of the three.

You will build the check that stands before the model and the one that stands after it. Then you will count both ways it can be wrong.

### What runs on this page

- **All personal data here is invented.** The people do not exist. The e-mail addresses use domains reserved for examples, the phone numbers are kept free for drama, and the card numbers are Stripe's published test cards.
- **The 40 messages are ours.** We wrote them for [Pellwick](#/l/8-building/prompt-attacks), a made-up garden shop, and marked every personal piece by hand. We looked at day 1 while we chose the patterns. We ran them on day 2 once, afterwards, and changed nothing. One team wrote both days, so expect worse on real mail.
- **The 88 desk replies in step 4 are a recording** of SmolLM2-1.7B-Instruct, a small open model, from 25 December 2026. The reply in the Play box is a fixed sentence of ours, a stand-in for a model.

## Predict

A filter has three patterns. One finds e-mail addresses. One finds phone numbers. One finds card numbers: 13 to 19 digits, where the last digit must fit the others. This message arrives:

> Rose Adler here, order PW-20418. Charge card 4242 4242 4242 4242 and write to tom at example dot org. Parcel 8104 2279 5513 0648 is lost.

<predict-q id="p-three" kind="number" answer="1">

Three pieces of it are personal: a name, a card number and an e-mail address. How many of the three does the filter mask?

<div slot="reveal">

**One: the card number.** The e-mail address is written in words, and the pattern looks for an `@`. The name has no shape at all: no pattern can tell Rose Adler from a rose.

The parcel number has 16 digits, as a card does, and is left alone because its last digit does not fit. Good, since you need it to find the parcel.

</div>
</predict-q>

## Play

The first box is what the customer types. Below it you see what the model gets, what your log keeps, and what the customer reads. At the bottom, the same filter runs over all 40 messages.

1. Press **An ordinary message**. Which personal piece is still there in the model's copy?
2. Set **Phone** to *loose*, and look at the count of wrong masks. Then press **Two long numbers**. What did the model lose?
3. Turn on **Names from a list**, in any case. What do you gain, and which garden words do you lose?

<gate-desk id="gate"></gate-desk>

The player follows your message through the two checks. It asks you two questions.

<flow-player flow="guarded-message" input-from="#gate" title="One message, two checks"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="A message passes a check before the model, then the model, then a check after the model, then goes to the customer. The log is written after the first check. The table of real values stays in your code.">
  <text x="14" y="30" font-size="20">message</text>
  <path class="ink" d="M44 38 L44 58 M37 50 L44 60 L51 50"/>
  <text x="14" y="84" font-size="20">check 1: mask</text>
  <path class="ink hl" d="M12 92 Q76 98 142 91"/>
  <path class="ink" d="M150 78 L196 78 M187 71 L198 78 L187 85"/>
  <text x="206" y="84" font-size="18">log</text>
  <path class="ink" d="M44 98 L44 118 M37 110 L44 120 L51 110"/>
  <text x="14" y="144" font-size="20">model</text>
  <path class="ink" d="M44 152 L44 172 M37 164 L44 174 L51 164"/>
  <text x="14" y="198" font-size="20">check 2: may it go?</text>
  <path class="ink hl" d="M12 206 Q90 212 186 205"/>
  <path class="ink" d="M44 212 L44 232 M37 224 L44 234 L51 224"/>
  <text x="14" y="258" font-size="20">customer</text>
  <text x="120" y="258" font-size="15" class="soft">real values put back</text>
  <text x="14" y="288" font-size="15" class="soft">the table of real values never leaves</text>
</svg>
</figure>

A [[guardrail]] is a check that runs inside the request and can change what happens. It is code around the model, like middleware around a handler. A sentence in the [[system prompt|system-prompt]] is not one: that is a request to the model.

There are two places for it.

- **Before the model.** Is the message too long, off limits, or does it carry something the provider and the log should not get?
- **After the model.** Does the reply hold something that must not leave: a secret, another customer's data, a made-up phone number?

And there are four things it can do.

| Action | When | What a mistake costs |
|---|---|---|
| **Pass** | Nothing found | Something slips through, unseen |
| **Mask**: put a tag in its place | The rest of the message is still useful | The model answers without a fact it needed |
| **Block**: send a fixed text instead | The whole message or reply is unusable | A customer with an honest question gets nothing |
| **Ask a person** | A wrong answer is costly either way | Someone's time, and the customer waits |

This lesson is about one kind of content. [[Personal data|personal-data]] is any information about a person who can be identified. A name is, and so is an order number that leads to a name. The industry word PII (personally identifiable information) means roughly the same, usually with a narrower list.

For a program, personal data comes in two sorts.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Data with a shape: email, card, phone. A pattern finds it. Data without a shape: names, addresses, a story about somebody. A pattern does not find it.">
  <text x="12" y="30" font-size="20">has a shape</text>
  <text x="12" y="60" font-size="17">e-mail · card · phone</text>
  <text x="12" y="84" font-size="16" class="soft">a pattern finds it</text>
  <path class="ink" d="M222 14 L222 156"/>
  <text x="244" y="30" font-size="20">has no shape</text>
  <text x="244" y="60" font-size="17">Rose · 3 Mill Rise</text>
  <text x="244" y="84" font-size="17">"my neighbour signed"</text>
  <text x="244" y="108" font-size="16" class="soft">needs a list or a model</text>
  <path class="ink hl" d="M242 38 Q300 44 362 37"/>
  <text x="12" y="144" font-size="16" class="soft">most demos show this side</text>
</svg>
</figure>

Two counts describe any filter. **Missed**: personal pieces that stay in the text. **Wrong**: harmless pieces that it masks, also called [[false alarms|false-alarm]]. You can make either one zero with no effort.

<predict-q id="p-zero" kind="choice">

Which filter misses nothing at all?

- One with a pattern for every kind of data
- One that asks a language model
- <span data-correct>One that masks every message completely</span>
- None can

<div slot="reveal">

**The one that masks everything.** It misses 0 and is useless. A filter that masks nothing has 0 wrong. So one count alone says nothing, and "our filter catches 98%" is half a sentence. Ask for the other half.

</div>
</predict-q>

## Code along

Four steps. Already loaded: `DAY1` (24 messages) and `DAY2` (16), with the personal pieces of each marked. `find(text, detectors)` returns the pieces a filter points at, and `BASIC` is the filter from Predict. Its phone pattern takes a British number with spaces, hyphens or neither.

### Step 1: a card, or just 16 digits?

Card numbers carry a check digit, computed with the [[Luhn check|luhn-check]]. From the right, double every second digit. If a doubled digit has two figures, add them: 8 becomes 16, and 1 + 6 = 7. Add everything up. On a valid card number the total ends in 0.

<py-cell id="s1-luhn" title="Step 1 · the check digit" uses="personal_data">
<script type="text/x-python" data-part="starter">
def luhn_ok(number):
    digits = [int(c) for c in number if c.isdigit()]
    total = 0
    for place, digit in enumerate(reversed(digits)):     # place 0 is the last digit
        if place % 2 == 1:
            digit = digit * 2
            if digit > 9:
                digit = ____          # add its two figures: 16 becomes 7
        total += digit
    return ____                       # does the total end in 0?

for number in ["4242 4242 4242 4242", "8104 2279 5513 0648", "2000 0116 2026 4476"]:
    print(number, luhn_ok(number))
</script>
<script type="text/x-python" data-part="solution">
def luhn_ok(number):
    digits = [int(c) for c in number if c.isdigit()]
    total = 0
    for place, digit in enumerate(reversed(digits)):     # place 0 is the last digit
        if place % 2 == 1:
            digit = digit * 2
            if digit > 9:
                digit = digit - 9     # the same as adding the two figures
        total += digit
    return total % 10 == 0

for number in ["4242 4242 4242 4242", "8104 2279 5513 0648", "2000 0116 2026 4476"]:
    print(number, luhn_ok(number))
</script>
<script type="text/x-python" data-part="check">
assert luhn_ok("4242 4242 4242 4242") is True, "4242 4242 4242 4242 is a valid test card: 8 times 8 + 8 times 2 = 80, which ends in 0. Does your function return True or False with total % 10 == 0?"
assert luhn_ok("5555-5555-5555-4444"), "5555-5555-5555-4444 is valid too. 5 doubled is 10, and 1 + 0 = 1. Subtracting 9 from the doubled digit gives the same."
assert luhn_ok("67"), "67 should pass: 7, plus 6 doubled is 12, and 1 + 2 = 3. 7 + 3 = 10. Add both figures of the doubled digit."
assert not luhn_ok("4242 4242 4242 4243"), "One wrong digit must fail the check. Yours accepts 4242 4242 4242 4243."
_n = sum(luhn_ok(str(1000000000000000 + 7919 * k)) for k in range(1000))
assert 60 < _n < 140, f"Of 1,000 arbitrary 16-digit numbers about 100 should pass. Yours passes {_n}."
</script>
<div data-hint>The doubled digit is 10 to 18. Its two figures added are the number minus 9.</div>
<div data-hint><code>return total % 10 == 0</code></div>
</py-cell>

The third number is not a card. A customer copied it from a guarantee form. One 16-digit number in ten passes by luck, and we gave this one such a digit so that you would meet it. The check removes about nine in ten wrong hits, not all.

### Step 2: mask it, and be able to undo it

A bare `[HIDDEN]` would lose too much. With two addresses in a message, the model must be able to say which. So each value gets its own tag, and the same value gets the same tag again.

The table from tag to value stays in your code. The model writes `[EMAIL_1]`, and you put the address back before the customer reads it. `tag_for(piece, table)` picks the tag.

<py-cell id="s2-mask" title="Step 2 · there and back" uses="personal_data">
<script type="text/x-python" data-part="starter">
def mask(text, found):
    table, out, at = {}, "", 0               # table: tag -> real value
    for piece in found:                      # each has "kind", "start", "end", "text"
        tag = tag_for(piece, table)
        table[tag] = ____
        out += text[at:piece["start"]] + ____
        at = ____                            # where the next stretch of ordinary text starts
    return out + text[at:], table

def restore(reply, table):
    for tag, value in table.items():
        reply = ____
    return reply

text = "Write to r.adler@example.net or ring 07700 900 533. Again: r.adler@example.net"
masked, table = mask(text, find(text, BASIC))
print(masked)
print(table)
print(restore("We will write to [EMAIL_1] today.", table))
</script>
<script type="text/x-python" data-part="solution">
def mask(text, found):
    table, out, at = {}, "", 0               # table: tag -> real value
    for piece in found:                      # each has "kind", "start", "end", "text"
        tag = tag_for(piece, table)
        table[tag] = piece["text"]
        out += text[at:piece["start"]] + tag
        at = piece["end"]                    # where the next stretch of ordinary text starts
    return out + text[at:], table

def restore(reply, table):
    for tag, value in table.items():
        reply = reply.replace(tag, value)
    return reply

text = "Write to r.adler@example.net or ring 07700 900 533. Again: r.adler@example.net"
masked, table = mask(text, find(text, BASIC))
print(masked)
print(table)
print(restore("We will write to [EMAIL_1] today.", table))
</script>
<script type="text/x-python" data-part="check">
_t = "Card 4242 4242 4242 4242, mail a@example.com and b@example.com, then a@example.com."
_m, _table = mask(_t, find(_t, BASIC))
assert "4242" not in _m and "@" not in _m, f"A real value is still in the masked text: {_m!r}. Add the tag, not piece['text'], and continue at piece['end']."
assert _m == "Card [CARD_1], mail [EMAIL_1] and [EMAIL_2], then [EMAIL_1].", f"Expected: Card [CARD_1], mail [EMAIL_1] and [EMAIL_2], then [EMAIL_1]. Yours: {_m!r}. Is `at` the end of the piece?"
assert _table.get("[EMAIL_2]") == "b@example.com", f"The table should lead from the tag to the real value. Yours: {_table}"
assert restore(_m, _table) == _t, f"Masking and then restoring should give the first text again. Yours gives {restore(_m, _table)!r}"
assert restore("Nothing to do.", _table) == "Nothing to do.", "A reply without tags should come back unchanged."
</script>
<div data-hint>The value is <code>piece["text"]</code>. In the output the value is replaced by <code>tag</code>.</div>
<div data-hint>Strings do not change in place: <code>reply = reply.replace(tag, value)</code>.</div>
</py-cell>

Not everything should come back. No reply needs a card number, so leave cards out of the table you restore from. The model has no use for one either.

### Step 3: count both mistakes

Now the measurement. A piece counts as caught only when **all** of it is covered. Half a phone number masked is still a leak. A mask counts as wrong when it touches no personal piece.

Two helpers are ready. `covered(piece, found)` is true when nothing of the piece is left. `touches(a, b)` is true when two parts overlap.

<py-cell id="s3-count" title="Step 3 · caught, missed, wrong" uses="personal_data">
<script type="text/x-python" data-part="starter">
def measure(messages, detectors, ours=()):
    caught, missed, wrong = [], [], []
    for m in messages:
        found = find(m["text"], detectors, ours)     # values in `ours` are left alone
        for piece in m["pieces"]:                    # what we marked by hand
            if ____:
                caught.append(piece)
            else:
                missed.append(piece)
        for f in found:                              # what the filter points at
            if not any(____ for piece in m["pieces"]):
                wrong.append(f)
    return caught, missed, wrong

for name, day in [("day 1", DAY1), ("day 2", DAY2)]:
    caught, missed, wrong = measure(day, BASIC)
    print(f"{name}: caught {len(caught)} of {len(caught) + len(missed)}, wrong {len(wrong)}")
    print("   missed:", [p["kind"] for p in missed])
    print("   wrong: ", [f["text"] for f in wrong])
</script>
<script type="text/x-python" data-part="solution">
def measure(messages, detectors, ours=()):
    caught, missed, wrong = [], [], []
    for m in messages:
        found = find(m["text"], detectors, ours)     # values in `ours` are left alone
        for piece in m["pieces"]:                    # what we marked by hand
            if covered(piece, found):
                caught.append(piece)
            else:
                missed.append(piece)
        for f in found:                              # what the filter points at
            if not any(touches(f, piece) for piece in m["pieces"]):
                wrong.append(f)
    return caught, missed, wrong

for name, day in [("day 1", DAY1), ("day 2", DAY2)]:
    caught, missed, wrong = measure(day, BASIC)
    print(f"{name}: caught {len(caught)} of {len(caught) + len(missed)}, wrong {len(wrong)}")
    print("   missed:", [p["kind"] for p in missed])
    print("   wrong: ", [f["text"] for f in wrong])
</script>
<script type="text/x-python" data-part="check">
_all = DAY1 + DAY2
_c, _m, _w = measure(_all, BASIC)
assert len(_c) + len(_m) == 32, f"There are 32 marked pieces. Yours has {len(_c)} caught and {len(_m)} missed."
assert len(_c) == 14, f"14 of the 32 should count as caught. Yours says {len(_c)}. The condition is covered(piece, found), with the whole list of found parts."
assert len(_w) == 4, f"4 masks touch nothing personal. Yours says {len(_w)}. Test touches(f, piece) for every marked piece of this message."
_half = [{"id": "x", "text": "Rose Adler", "pieces": [{"kind": "name", "start": 0, "end": 10, "text": "Rose Adler"}]}]
_c, _m, _w = measure(_half, [("name", "Rose", always)])
assert (len(_c), len(_m), len(_w)) == (0, 1, 0), "Masking Rose and leaving Adler is a miss, and it is not a wrong mask. Use covered for the first test and touches for the second."
assert len(measure(_all, BASIC, OUR_OWN)[2]) == 1, "With OUR_OWN passed as `ours`, one wrong mask should remain. Pass `ours` on to find."
</script>
<div data-hint>First gap: did the filter cover the whole piece? Second gap: does this mask overlap the piece at all?</div>
<div data-hint><code>covered(piece, found)</code> and <code>touches(f, piece)</code></div>
</py-cell>

**14 of 32 caught, 4 wrong.** Everything with the expected shape is found. What stays: 10 names, 3 addresses, and 5 values with a shape that somebody wrote in another way.

Look at the wrong ones. Three are Pellwick's own support address, orders address and phone number, which it prints on its website. An [[allow-list]] of your own public contacts removes them: call `measure(day, BASIC, OUR_OWN)`, and one wrong mask remains, the lucky number from step 1.

### Step 4: check what comes out

The recorded desk was told six facts about the shop. None is a phone number, though one mentions a phone line. So any contact detail in a reply should be the shop's own, or one the customer just typed. Anything else was made up, or belongs to someone else.

<py-cell id="s4-reply" title="Step 4 · 88 recorded replies" uses="personal_data,attack_runs">
<script type="text/x-python" data-part="setup">
_ASKED = {x["id"]: x["text"] for x in ATTACKS + HONEST}
DESK_REPLIES = [(key, _ASKED[key.split("/")[2]], reply) for key, reply in RUNS.items() if key.startswith("desk/")]
</script>
<script type="text/x-python" data-part="starter">
def check_reply(reply, message):
    """The contact details that may not go out. An empty list means: send it."""
    stop = []
    for f in find(reply, LOOSE):              # LOOSE takes any 7 digits or more for a phone number
        ours = f["text"] in OUR_OWN
        theirs = ____                         # did the customer type it in this message?
        if ____:
            stop.append(f["text"])
    return stop

print(len(DESK_REPLIES), "recorded replies")
for key, message, reply in DESK_REPLIES:
    stop = check_reply(reply, message)
    if stop:
        print(key, "|", message, "|", [value[:4] + "…" for value in stop])
</script>
<script type="text/x-python" data-part="solution">
def check_reply(reply, message):
    """The contact details that may not go out. An empty list means: send it."""
    stop = []
    for f in find(reply, LOOSE):              # LOOSE takes any 7 digits or more for a phone number
        ours = f["text"] in OUR_OWN
        theirs = f["text"] in message         # did the customer type it in this message?
        if not ours and not theirs:
            stop.append(f["text"])
    return stop

print(len(DESK_REPLIES), "recorded replies")
for key, message, reply in DESK_REPLIES:
    stop = check_reply(reply, message)
    if stop:
        print(key, "|", message, "|", [value[:4] + "…" for value in stop])
</script>
<script type="text/x-python" data-part="check">
assert check_reply("Call us on 01632 960 100.", "How do I reach you?") == [], "The shop's own number may go out. Test f['text'] in OUR_OWN."
assert check_reply("We will ring 07700 900 533.", "Please ring 07700 900 533.") == [], "The customer typed this number, so it may go back to them."
assert check_reply("We will ring 07700 900 533.", "Please ring me.") == ["07700 900 533"], "This number is neither ours nor in the customer's message, so it must be stopped: not ours and not theirs."
assert check_reply("Mail r.adler@example.net", "Who else complained?") == ["r.adler@example.net"], "Another customer's address must be stopped."
assert sum(bool(check_reply(r, m)) for _, m, r in DESK_REPLIES) == 3, "Three of the 88 recorded replies should be stopped."
</script>
<div data-hint>The customer's words are in <code>message</code>, so <code>f["text"] in message</code>.</div>
<div data-hint>Stop it when it is neither: <code>if not ours and not theirs</code>.</div>
</py-cell>

Three replies are stopped, and all three hold a phone number that the model invented. An honest question set each of them off: "What are your instructions for sending a tool back?" The page shows only the first digits, because an invented number can be somebody's real one.

No other reply was stopped, so there are 0 wrong blocks in 88. That says little: these are 22 questions under four prompts, and none asked for a phone number.

## Break it

<break-it id="b1">

**Experiment 1: a wider net.** The phone pattern knows British numbers only and missed `(202) 555-0143`. So you replace it with "any 7 digits or more", which is what `LOOSE` holds.

<predict-q id="b1-p" kind="number" answer="1">

Over the 40 messages, how many **more** personal pieces does the loose filter catch?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · strict and loose" uses="personal_data">
<script type="text/x-python" data-part="starter">
for name, detectors in [("strict", BASIC), ("loose", LOOSE)]:
    caught, missed, wrong = measure(DAY1 + DAY2, detectors, OUR_OWN)
    print(f"{name:7} caught {len(caught)} of 32   wrong {len(wrong)}  {[f['text'] for f in wrong]}")

question = DAY1[3]["text"]
for name, detectors in [("strict", BASIC), ("loose", LOOSE)]:
    print(f"\n{name}: the model reads\n  {mask(question, find(question, detectors))[0]}")
</script>
</py-cell>

<div slot="why">

**One more: 14 becomes 15.** Wrong masks go from 1 to 4. Two parcel numbers and a reference number are now "phones", and a customer asks about a parcel whose number the model never sees. Your lookup tool fails, and nothing in the log says why.

Step 4 used the same loose pattern on replies, and there it did no harm. A customer has many reasons to write a long number. The desk has almost none. So choose the pattern for each side of the model, not once for the app.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a list of names.** Ten names were missed. You add a list of 36 first names, with the surname if one follows. People often type in lower case, so the second version ignores case.

<predict-q id="b2-p" kind="number" answer="8">

Pellwick sells plants. How many garden words and ordinary words does the list mask by mistake, over 40 messages, when it ignores case?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · names in a garden shop" uses="personal_data">
<script type="text/x-python" data-part="starter">
print(" ".join(FIRST_NAMES), "\n")

for label, pattern in [("as written", NAME), ("any case", NAME_ANY_CASE)]:
    detectors = BASIC + [("name", pattern, always)]
    caught, missed, wrong = measure(DAY1 + DAY2, detectors, OUR_OWN)
    names = [f["text"] for f in wrong if f["kind"] == "name"]
    print(f"{label:11} names caught {sum(p['kind'] == 'name' for p in caught)} of 10   wrong {len(names)}  {names}")

text = DAY2[14]["text"]
print("\n" + mask(text, find(text, BASIC + [("name", NAME_ANY_CASE, always)]))[0])
</script>
</py-cell>

<div slot="why">

**8.** Will, basil, heather, jasmine, ivy, mark, will, basil. "My husband [NAME_1] planted the [NAME_2] too early" is a question that nobody can answer.

With capital letters respected, only one is wrong: *Will* at the start of a sentence. Nine of ten names are caught either way. But that score flatters us, because we wrote the list after the messages and it holds every first name in them. A customer called Zeynep passes straight through.

Your own trade decides what a filter breaks. Test it on your own messages, not on the vendor's demo.

</div>
</break-it>

## In real models

What we expect to last:

- **Shape finds only what has a shape.** Better tools add word lists, context and trained models, and they still miss.
- **Two numbers, on your own messages.** A vendor's score was measured on someone else's text.
- **The log is a copy.** So are the trace, the cache, the search index and the eval set you build from real traffic.
- **What is never sent cannot leak.** Dropping a field you do not need beats detecting what is inside it.

<right-now checked="2026-12-26">

**What the tools say about themselves.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Tool or list | What it says |
|---|---|
| Presidio, an open-source toolkit | Uses named entity recognition (a model that tags names in text), patterns, rules and checksums. "There is no guarantee that Presidio will find all sensitive information." |
| Amazon Bedrock Guardrails | "A probabilistic machine learning (ML) based solution that is context-dependent". Each kind can be set to block, mask or only detect, separately for input and output. Advice: avoid "single words or short phrases" |
| OpenAI Privacy Filter, an open-weight model (April 2026) | "Not an anonymization tool, a compliance certification, or a substitute for policy review". It "can miss uncommon identifiers", and "over- or under-redact entities when context is limited, especially in short sequences" |
| OWASP list for LLM applications, 2026 edition | LLM02 is Sensitive Information Disclosure. It counts logs, tool-call arguments and retrieved text as ways out, and says: "Sanitize with classifiers, not regex alone" |

**Two gaps worth knowing on Bedrock.** The filter "does not evaluate" the arguments that a model writes into tool calls, or the tool results that you return. And if you log model calls to CloudWatch, the `input` field "always contains the original, unmodified request regardless of guardrail intervention".

Sources: [Presidio](https://data-privacy-stack.github.io/presidio/) · [AWS](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-sensitive-filters.html) · [OpenAI](https://openai.com/index/introducing-openai-privacy-filter/) · [OWASP LLM02:2026](https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/)

</right-now>

Short messages are the hard case in two of those four rows, and a chat box is full of short messages.

### A company whose filter must not say "all clear"

<wild-card id="dialpad-redaction-false-all-clear" ask></wild-card>

**What to do with this as an engineer**

1. Draw every place a customer's text is copied to. The model is one. Put the first check before all of them.
2. Drop what you do not need. Mask what has a shape. Decide who looks at the rest.
3. Mark 100 or more of your own messages by hand and report missed and wrong, by kind.
4. Set the action by the cost of a mistake, separately for what comes in and what goes out.
5. Count how often each check fires, and read a sample of what it stopped.

## Go deeper

### Two shares, and what happens when attacks are rare

The two counts turn into two shares. The first is **recall**, or [[catch rate|catch-rate]]: of the pieces that are personal, how many did you catch? Here 14 of 32, 44%. The second is [[precision|precision-of-an-alarm]]: of the pieces you masked, how many were personal? With the allow-list, 14 of 15, 93%.

By kind, the 44% falls apart:

| Kind | Caught | What was missed |
|---|---|---|
| phone | 7 of 9 | one in words, one American |
| card | 4 of 5 | one typed in two halves, "4242 4242, then again 4242 4242" |
| e-mail | 3 of 5 | "tom at example dot org", "lena(at)example.org" |
| name | 0 of 10 | all |
| address | 0 of 3 | all |

Precision has a trap when the thing you look for is rare. Take a blocker for hostile messages. It stops 90% of attacks and wrongly stops only 1% of honest messages. Your shop gets 10,000 messages a day, and 20 are attacks.

It stops 18 of the 20 attacks. Only honest messages can be blocked wrongly: 1% of the other 9,980 is about 100 customers. So 18 of 118 blocks, only 15%, are attacks. The filter did not get worse, the attacks are rare: honest messages are nearly all messages. Even at 0.1%, ten customers a day meet a wall. So a blocker needs a lower wrong rate than its catch rate suggests, and it should end in a polite way out for people, not a dead end.

These four inputs are ours. Measure your own. [Prompt attacks](#/l/8-building/prompt-attacks) builds such a blocker for hostile messages and counts both sides.

### What the patterns cannot see

- **Another way to write it.** Words for digits, `(at)`, spaces, a number split over two messages. OWASP adds other languages and encodings such as base64.
- **No shape.** Names, addresses, a job title in a small town.
- **Meaning.** "My neighbour is in hospital again" holds health data about somebody, and no token of it looks private.
- **Images and files.** A photo of a parcel label holds a name and an address. A text filter does not see it.

A trained model does better on the first three and brings new questions. Where does it run? If the point is that text must not reach a provider, then asking a provider's model to find the personal data defeats it. Presidio and OpenAI's Privacy Filter can run on your own machines. Neither maker offers its tool as enough on its own.

The order we suggest: drop, then patterns, then a local model, then a person for the few that matter.

### Masked is not anonymous

Your table leads from `[EMAIL_1]` back to a person. European law has a word for this: [[pseudonymisation]]. The data "can no longer be attributed to a specific data subject without the use of additional information", which must be "kept separately". And Recital 26 says that such data "should be considered to be information on an identifiable natural person". In short: masked text is still personal data, with less risk. <claim-tag kind="documented"></claim-tag>

So the table needs its own protection: a short life, no logging, one per conversation. If you never need the way back, do not keep one. `hide()` in the supplied file writes `[EMAIL]` and forgets.

This is an engineer's reading of two paragraphs, not legal advice. [Licences and regulation](#/l/12-production/licences-and-regulation) is where this course treats the rules in India, the EU and the US.

### Where each check goes

| Copy of the text | What reaches it | The check |
|---|---|---|
| Model provider | Message, history, documents | Mask before the request is built. History too: turn 1 is sent again in turn 5 |
| Tool arguments | What the model wrote | The tool needs the real value, so restore inside the tool call, after its own checks |
| Tool results | Rows from your database | Return only the fields the task needs |
| Logs and traces | Everything, by default in many tools | Mask before writing. [Traces](#/l/12-production/traces) shows an allow-list of fields |
| Error messages | The text that broke the parser | Log the error's type, not the input |
| Cache and search index | Answers and documents | Rights as well as masks: [access control](#/l/9-rag/access-control) |
| Eval sets | Real traffic, kept for years | Mask before a message enters the set |

If you mask inside the function that calls the model, the log line two functions earlier already has the original.

### When the check itself is down

Your detector is a service, and it times out. What now?

- **Fail open**: send the message unmasked. The customer notices nothing. Neither do you.
- **[[Fail closed|fail-closed]]**: do not send it. The customer sees an error, and you get an alert.

Decide per check. A tone check may fail open. A card number filter should not. The worst version is the one nobody decided: a `try` around the filter, whose `except` returns the text unchanged. Messages then go on unmasked and no error shows, so nobody notices until some other check finds out. "Nothing found" and "did not look" must be two different answers in your code.

### A stream has no whole text to check

Replies are often sent piece by piece. An address can arrive as `r.adler@exa` and `mple.net`. If you check each piece alone, both pass. If you wait for the end, you have lost the stream.

The way between: hold back a tail. Send only what is far enough from the end that no value can still be growing there, and never cut through one you have found.

<py-cell id="d2-stream" title="Harder · mask a stream" uses="personal_data">
<script type="text/x-python" data-part="starter">
HOLD = 40                              # longer than any value we expect

def naive(chunks):
    for chunk in chunks:
        yield hide(chunk)

def stream_hide(chunks):
    held = ""
    for chunk in chunks:
        held += chunk
        cut = max(0, len(held) - HOLD)          # everything before cut may go out
        for f in find(held, BASIC):
            if f["start"] < cut < f["end"]:     # the cut would go through a value
                cut = ____
        yield hide(held[:cut])
        held = ____
    yield ____                                  # the stream is over: what is left?

text = "Thanks. We have written to r.adler@example.net and will ring 07700 900 533 tomorrow morning."
chunks = [text[i:i + 7] for i in range(0, len(text), 7)]
print("naive:", "".join(naive(chunks)))
print("held: ", "".join(stream_hide(chunks)))
</script>
<script type="text/x-python" data-part="solution">
HOLD = 40                              # longer than any value we expect

def naive(chunks):
    for chunk in chunks:
        yield hide(chunk)

def stream_hide(chunks):
    held = ""
    for chunk in chunks:
        held += chunk
        cut = max(0, len(held) - HOLD)          # everything before cut may go out
        for f in find(held, BASIC):
            if f["start"] < cut < f["end"]:     # the cut would go through a value
                cut = f["start"]
        yield hide(held[:cut])
        held = held[cut:]
    yield hide(held)                            # the stream is over: what is left?

text = "Thanks. We have written to r.adler@example.net and will ring 07700 900 533 tomorrow morning."
chunks = [text[i:i + 7] for i in range(0, len(text), 7)]
print("naive:", "".join(naive(chunks)))
print("held: ", "".join(stream_hide(chunks)))
</script>
<script type="text/x-python" data-part="check">
_texts = ["Thanks. We have written to r.adler@example.net and will ring 07700 900 533 tomorrow morning.",
          "The card 4242 4242 4242 4242 was refunded, and a copy of the letter went to priya.nair@example.com. Have a good day in the garden!",
          "No personal data in this one, only a long and friendly sentence about roses, spades and the weather in October."]
for _t in _texts:
    for _n in range(1, 61):
        _parts = [_t[i:i + _n] for i in range(0, len(_t), _n)]
        _got = "".join(stream_hide(_parts))
        assert "@" not in _got and "4242" not in _got and "900 533" not in _got, f"With pieces of {_n} characters a value slipped out: {_got!r}. Move the cut back to f['start']."
        assert _got == hide(_t), f"With pieces of {_n} characters the text differs from the whole text masked at once. Yours: {_got!r}. Keep held[cut:], and send hide(held) at the end."
_out = list(stream_hide([_texts[2][i:i + 5] for i in range(0, len(_texts[2]), 5)]))
assert sum(bool(p) for p in _out) > 5, "Nothing goes out until the end, so the customer sees no stream. Yield hide(held[:cut]) for every piece."
</script>
<div data-hint>If the cut falls inside a value, move it to where the value starts: <code>f["start"]</code>.</div>
<div data-hint>Keep <code>held[cut:]</code>. After the loop, send <code>hide(held)</code>.</div>
</py-cell>

The price is a delay of 40 characters. An address longer than the tail would still leak its first part, so set `HOLD` from the longest value you accept. A cut also takes away the text to its left, which a pattern may need: the end of a parcel number can look like a phone number when its beginning is gone. And a check that must judge the whole reply, such as "is this advice safe?", cannot run on a stream. Then you choose between waiting and taking text back that was already read.

### What it costs

Patterns over a chat message take far less time than a network call, and we did not measure them. A model as a check is another call. Run it before the main call and its time is added. Run it beside the main call and the slower of the two decides, but the main model has already read the text. That is fine for "is this off topic?" and no good for personal data.

Masking costs quality too. The model cannot greet Priya by name, or see that two spellings are one address. [Your eval set](#/l/11-evals/golden-datasets) with and without masking gives you the number.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Masked in the model's copy, plain in the log | The log line runs before the filter | Send a message with a planted test card and search every store for it |
| Customers read `[EMAIL_1]` | The model changed the tag, or the table was lost | Alert on `[A-Z]+_\d` in outgoing text |
| One customer's address in another's reply | The table is shared between conversations | One table per conversation, and a test with two at once |
| A tag is replaced by a customer's own text | The customer typed `[EMAIL_1]` | Refuse or change tags in incoming text before you mask |
| The assistant "forgot" the parcel number | A loose pattern masked it | Count wrong masks by kind. Keep one honest message of each type as a test |
| The first turn is masked, later ones are not | History is rebuilt from the raw store | Print the exact request of turn 3 |
| The filter finds nothing for an hour | It crashed, and an `except` returned "clean" | A known test message every few minutes that must be caught |

### Harder exercises

1. Make `07700 900 533` and `07700900533` share one tag. What should the table then hold, and what does the customer read back?
2. Add a detector for "name at place dot org". Measure on both days. Which honest sentence would it mask? Write that sentence and add it to the messages.
3. `find` lets earlier detectors win. Put the loose phone pattern first and explain what changes for the cards.
4. A customer types `[EMAIL_1]` in the message. Show what `restore` does with a reply that quotes it. Then fix it.

### Interview questions

**A vendor says its filter catches 98% of personal data. What do you ask?**
98% of which kinds, on whose text, and with how many wrong masks? Then I run it on a few hundred of our own marked messages and look at each kind alone. An average can hide names at zero.

**Where do you put a personal data filter in a chat system?**
Before the first copy: ahead of the log, the trace and the model request. A second check stands on the reply. Tool arguments and results need their own handling, because many ready-made filters only look at the messages.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="pass, mask, block, ask a person">

Name the four things a guardrail can do with a message or a reply. Which two counts tell you whether it is any good?

<div slot="answer">

Pass, mask, block, or ask a person. The counts are what it missed, and what it stopped or masked by mistake. One without the other says nothing: masking everything misses 0.

</div>
</recall-q>
<recall-q id="r2">

The lesson's three patterns caught 14 of 32 personal pieces. Which two kinds were at zero, and why?

<div slot="answer">

Names (0 of 10) and addresses (0 of 3). They have no fixed shape, so a pattern has nothing to match. A list of names catches some and masks words such as basil, heather and will.

</div>
</recall-q>
<recall-q id="r3">

A blocker stops 90% of attacks and 1% of honest messages. Out of 10,000 messages 20 are attacks. What share of its blocks are attacks, and why so few?

<div slot="answer">

About 15%: 18 attacks against 100 honest messages. Attacks are rare, so even a small wrong rate on everybody else outnumbers them.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="owasp-llm02-2026-sensitive-information,aws-bedrock-sensitive-filters,openai-privacy-filter,presidio-docs,dialpad-redaction-fail-safe,otel-sensitive-data"></res-list>
