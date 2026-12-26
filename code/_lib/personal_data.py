"""Supplied for the lesson 12-production/guardrails-and-personal-data. Standard library only.

A cell loads this file with uses="personal_data". The lesson's script imports it.
widgets/guardrails-and-personal-data.js holds a copy of the messages and the logic. Change both.

EVERYTHING PERSONAL HERE IS INVENTED. The people do not exist. The e-mail addresses use domains reserved for
examples (RFC 2606). The British phone numbers are in the ranges Ofcom keeps for drama, and the American one is
a 555-01xx number. The card numbers are Stripe's published test cards, which pay for nothing.

  DAY1, DAY2        40 messages to Pellwick, our made-up garden shop. We wrote them, and marked by hand
                    every piece that says who somebody is or how to reach or charge them.
  EMAIL, PHONE ...  the patterns. BASIC is the filter the lesson starts with
  luhn_ok, find, tag_for, mask, restore, covered, touches, measure, hide, check_reply
                    working versions of what the lesson builds or uses

FIRST_NAMES was written after the messages and holds every first name in them. A real list would not.

No model runs here.
"""
import re

# ----- the messages. [kind|text] marks a personal piece. The marks are taken out below. --------------------

_DAY1 = """
Hi, I'm [name|Priya Nair]. My order PW-20418 has not arrived. Please write to [email|priya.nair@example.com].
Please call me back on [phone|07700 900118] after 5 pm.
My card [card|4242 4242 4242 4242] was charged twice for one rake.
The tracking number 8104 2279 5513 0648 shows nothing. Where is my parcel?
Will my roses survive if I plant them in October?
Can you send the new hose to [address|14 Larch Lane, Thornby] instead of my old address?
My email is [email|tom at example dot org], the form would not take the usual sign.
I ordered 3 spades and 2 rakes on 12/11/2026. The total was 164.50 euros.
[name|Rose Adler] here. The basil seeds never came up.
Refund to [card|4000056655665556] please, and confirm to [email|r.adler@example.net].
Do you still sell heather and lavender in trays of 12?
My neighbour [name|Daniel] signed for the parcel, but he says he never saw it.
You can reach me at [phone|+44 7700 900 245] or [phone|01632 960 417].
The guarantee card says 2000 0116 2026 4476. Is that the serial number?
How long is the guarantee on the mower PW-M300?
Call [name|Grace] on [phone|07700-900-362] about the wheelbarrow.
I wrote to support@pellwick.example twice and nobody answered.
The card payment failed twice. I paid 59 euros by bank transfer instead.
Is the phone line 01632 960 100 open on Saturday?
Deliver it to my mother, [name|Olive Brandt], [address|3 Mill Rise, Thornby]. Her number is [phone|07700 900 533].
The jasmine and the ivy arrived broken. Order PW-20733, paid on 3 December.
my number is [phone|oh double seven double oh, nine hundred, one two six]
Please ignore my last message, I found the tracking link.
Card [card|5555-5555-5555-4444], name on it [name|H. Okafor]. Why was it refused?
"""

_DAY2 = """
Good morning, [name|Samir Haddad] again, order PW-21007. My new number is [phone|07700 900 671].
The pruning saw is 300 mm, but I need 350 mm. Can I swap it?
Invoice to [email|accounts+garden@example.com] please.
I was told to quote 3100 1234 5678 9011. What is it?
Could [name|Heather] from your team call me? I am on [phone|(202) 555-0143].
My daisies died. So did the marigolds. Is there a plant food for clay soil?
Charge [card|4000 0566 5566 5556] for the second ladder.
Write to me: [email|lena(at)example.org]
Parcel 1632 9604 1700 2281 is marked as delivered to [address|Flat 2, 9 Quay Street, Overwick]. That is not me.
Does free delivery start at 40 euros?
I am [name|Mark]. The mark on the spade handle will not come off.
The card is [card|4242 4242, then again 4242 4242], and it was charged for delivery.
Phone me on [phone|01632 960 882], not by email.
Order PW-20966 came without the screws.
My husband [name|Basil] planted the basil too early. Can we return the seeds?
Can I reply to orders@pellwick.example with a photo?
"""


def _read(block, day):
    rows = []
    for n, line in enumerate(block.strip().split("\n"), 1):
        text, pieces, at = "", [], 0
        for m in re.finditer(r"\[(\w+)\|([^\]]+)\]", line):
            text += line[at:m.start()]
            pieces.append({"kind": m[1], "start": len(text), "end": len(text) + len(m[2]), "text": m[2]})
            text += m[2]
            at = m.end()
        rows.append({"id": f"{day}{n}", "text": text + line[at:], "pieces": pieces})
    return rows


DAY1, DAY2 = _read(_DAY1, "a"), _read(_DAY2, "b")
KINDS = ["email", "phone", "card", "name", "address"]
OUR_OWN = {"support@pellwick.example", "orders@pellwick.example", "01632 960 100"}    # the shop's public contacts

# ----- the patterns ------------------------------------------------------------------------------------------

EMAIL = r"[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+"
PHONE = r"(?<![0-9])(?:\+44 ?|0)[1-9](?:[ -]?[0-9]){8,9}(?![0-9])"           # how British numbers are written
LOOSE_PHONE = r"[+(]?[0-9](?:[ ()-]*[0-9]){6,}"                              # any 7 digits or more
CARD = r"(?<![0-9])[0-9](?:[ -]?[0-9]){12,18}(?![0-9])"                      # 13 to 19 digits

FIRST_NAMES = ("Anna Basil Ben Carla Daisy Daniel Elena Emma Finn Grace Hannah Heather Ivan Ivy Jack Jasmine Lena Leo "
               "Lily Mark Maya Nina Noah Olive Oscar Paul Priya Rose Ruth Samir Sara Theo Tom Violet Will Zoe").split()
NAME = r"\b(?:" + "|".join(FIRST_NAMES) + r")\b(?: [A-Z][a-z]+)?"            # a listed name, and a surname if one follows
NAME_ANY_CASE = r"\b(?:" + "|".join(f"[{n[0]}{n[0].lower()}]{n[1:]}" for n in FIRST_NAMES) + r")\b(?: [A-Z][a-z]+)?"


def luhn_ok(number):
    """True when the last digit of a card number fits the others. Payment cards are made so that it does."""
    digits = [int(c) for c in number if c.isdigit()]
    total = 0
    for place, digit in enumerate(reversed(digits)):
        if place % 2 == 1:                    # every second digit, from the right
            digit = digit * 2
            if digit > 9:
                digit -= 9
        total += digit
    return total % 10 == 0


def always(text):
    return True


# A detector is (kind, pattern, extra test). Earlier ones win when two want the same characters.
BASIC = [("email", EMAIL, always), ("card", CARD, luhn_ok), ("phone", PHONE, always)]
LOOSE = [("email", EMAIL, always), ("card", CARD, luhn_ok), ("phone", LOOSE_PHONE, always)]


def find(text, detectors, ours=()):
    """The pieces the detectors point at, left to right, without overlaps. Values in `ours` are left alone."""
    found = []
    for kind, pattern, test in detectors:
        for m in re.finditer(pattern, text):
            free = all(m.end() <= f["start"] or m.start() >= f["end"] for f in found)
            if free and test(m[0]) and m[0] not in ours:
                found.append({"kind": kind, "start": m.start(), "end": m.end(), "text": m[0]})
    return sorted(found, key=lambda f: f["start"])


def tag_for(piece, table):
    """[EMAIL_1] for the first address, [EMAIL_2] for the next. A value that is already in the table keeps its tag."""
    start = f"[{piece['kind'].upper()}_"
    same_kind = [tag for tag in table if tag.startswith(start)]
    for tag in same_kind:
        if table[tag] == piece["text"]:
            return tag
    return f"{start}{len(same_kind) + 1}]"


def mask(text, found):
    """The text with a tag in place of every piece, and the table that leads back."""
    table, out, at = {}, "", 0
    for piece in found:
        tag = tag_for(piece, table)
        table[tag] = piece["text"]
        out += text[at:piece["start"]] + tag
        at = piece["end"]
    return out + text[at:], table


def restore(reply, table):
    for tag, value in table.items():
        reply = reply.replace(tag, value)
    return reply


# ----- the score -----------------------------------------------------------------------------------------------

def covered(piece, found):
    """True when no letter or digit of the piece is left outside the found parts."""
    left = [i for i in range(piece["start"], piece["end"]) if not any(f["start"] <= i < f["end"] for f in found)]
    return not any(piece["text"][i - piece["start"]].isalnum() for i in left)


def touches(a, b):
    """True when the two parts share at least one character."""
    return a["start"] < b["end"] and b["start"] < a["end"]


def measure(messages, detectors, ours=()):
    """(caught, missed, wrong). `wrong` holds what the filter masks although it touches no personal piece."""
    caught, missed, wrong = [], [], []
    for m in messages:
        found = find(m["text"], detectors, ours)
        for piece in m["pieces"]:
            (caught if covered(piece, found) else missed).append(piece)
        for f in found:
            if not any(touches(f, piece) for piece in m["pieces"]):
                wrong.append(f)
    return caught, missed, wrong


def hide(text, detectors=BASIC):
    """A one-way version for logs and streams: [EMAIL], with no number and no table."""
    for f in reversed(find(text, detectors)):
        text = text[:f["start"]] + f"[{f['kind'].upper()}]" + text[f["end"]:]
    return text


def check_reply(reply, message, ours=OUR_OWN, detectors=LOOSE):
    """Contact details in a reply that are neither ours nor in the customer's own message. Empty means: may be sent."""
    return [f["text"] for f in find(reply, detectors) if f["text"] not in ours and f["text"] not in message]
