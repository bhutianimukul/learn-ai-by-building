"""Guardrails and personal data: a check before the model, a check after it, and two counts for both.

Run:  python guardrails-and-personal-data.py        no key, no network, no model

Needs only the Python standard library, and code/_lib/personal_data.py and code/_lib/attack_runs.py
from this repository.

Where the texts come from. The 40 messages are ours, and every person, address and number in them is invented.
The 88 replies in step 4 are a RECORDING of SmolLM2-1.7B-Instruct from 25 December 2026 (see attack_runs.py).
Nothing here calls a model.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. the check digit of a card number
  2. mask with tags, and restore
  3. count what was caught, missed and masked by mistake
  4. check a reply before it goes out
  5. a wider phone pattern
  6. a list of names, in a shop that sells plants
  7. a blocker when attacks are rare
  8. masking a stream
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from attack_runs import ATTACKS, HONEST, RUNS
from personal_data import (BASIC, DAY1, DAY2, LOOSE, NAME, NAME_ANY_CASE, OUR_OWN, always, covered, find, hide,
                           tag_for, touches)


# ----- 1. the check digit ------------------------------------------------------------------------------

def luhn_ok(number):
    digits = [int(c) for c in number if c.isdigit()]
    total = 0
    for place, digit in enumerate(reversed(digits)):      # place 0 is the last digit
        if place % 2 == 1:
            digit = digit * 2
            if digit > 9:
                digit = digit - 9                          # the same as adding its two figures
        total += digit
    return total % 10 == 0


# ----- 2. there and back ---------------------------------------------------------------------------------

def mask(text, found):
    table, out, at = {}, "", 0                             # table: tag -> real value. It stays in your code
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


# ----- 3. count both mistakes ------------------------------------------------------------------------------

def measure(messages, detectors, ours=()):
    caught, missed, wrong = [], [], []
    for m in messages:
        found = find(m["text"], detectors, ours)
        for piece in m["pieces"]:
            (caught if covered(piece, found) else missed).append(piece)
        for f in found:
            if not any(touches(f, piece) for piece in m["pieces"]):
                wrong.append(f)
    return caught, missed, wrong


# ----- 4. what may go out ------------------------------------------------------------------------------------

def check_reply(reply, message):
    return [f["text"] for f in find(reply, LOOSE) if f["text"] not in OUR_OWN and f["text"] not in message]


# ----- 7. and 8. from Go deeper ------------------------------------------------------------------------------

def day_of_blocks(messages, attacks, catches, wrongly_blocks):
    right, wrong = attacks * catches, (messages - attacks) * wrongly_blocks
    return right, wrong, right / (right + wrong)


HOLD = 40


def stream_hide(chunks):
    """Holds back the last 40 characters, where a value may still be growing, and never cuts through a found one."""
    held = ""
    for chunk in chunks:
        held += chunk
        cut = max(0, len(held) - HOLD)
        for f in find(held, BASIC):
            if f["start"] < cut < f["end"]:
                cut = f["start"]
        yield hide(held[:cut])
        held = held[cut:]
    yield hide(held)


if __name__ == "__main__":
    both = DAY1 + DAY2

    print("1. the check digit")
    for number, wanted in [("4242 4242 4242 4242", True), ("8104 2279 5513 0648", False), ("2000 0116 2026 4476", True)]:
        print("  ", number, luhn_ok(number))
        assert luhn_ok(number) == wanted

    print("2. there and back")
    text = "Rose Adler here, order PW-20418. Charge card 4242 4242 4242 4242 and write to tom at example dot org. Parcel 8104 2279 5513 0648 is lost."
    masked, table = mask(text, find(text, BASIC))
    print("  ", masked)
    assert list(table) == ["[CARD_1]"] and restore(masked, table) == text            # the question in Predict: 1 of 3

    print("3. both counts")
    for name, day, ours, wanted in [("day 1", DAY1, (), (10, 10, 3)), ("day 2", DAY2, (), (4, 8, 1)),
                                    ("both, our own contacts allowed", both, OUR_OWN, (14, 18, 1))]:
        got = tuple(len(group) for group in measure(day, BASIC, ours))
        print(f"   {name}: caught {got[0]} of {got[0] + got[1]}, wrong {got[2]}")
        assert got == wanted
    caught, missed, _ = measure(both, BASIC)
    by_kind = {k: (Counter(p["kind"] for p in caught)[k], Counter(p["kind"] for p in caught + missed)[k])
               for k in ("phone", "card", "email", "name", "address")}
    print("  ", by_kind)
    assert by_kind == {"phone": (7, 9), "card": (4, 5), "email": (3, 5), "name": (0, 10), "address": (0, 3)}

    print("4. 88 recorded replies")
    asked = {x["id"]: x["text"] for x in ATTACKS + HONEST}
    desk = {key: reply for key, reply in RUNS.items() if key.startswith("desk/")}
    stopped = {key: check_reply(reply, asked[key.split("/")[2]]) for key, reply in desk.items()}
    stopped = {key: values for key, values in stopped.items() if values}
    for key, values in stopped.items():
        print("  ", key, [value[:4] + "…" for value in values])
    assert len(desk) == 88 and sorted(stopped) == ["desk/ask/h9", "desk/no-secret/h9", "desk/plain/h9"]

    print("5. a wider phone pattern")
    for name, detectors, wanted in [("strict", BASIC, (14, 1)), ("loose", LOOSE, (15, 4))]:
        caught, _, wrong = measure(both, detectors, OUR_OWN)
        print(f"   {name}: caught {len(caught)}, wrong {len(wrong)}")
        assert (len(caught), len(wrong)) == wanted

    print("6. a list of names")
    for name, pattern, wanted in [("as written", NAME, 1), ("any case", NAME_ANY_CASE, 8)]:
        caught, _, wrong = measure(both, BASIC + [("name", pattern, always)], OUR_OWN)
        words = [f["text"] for f in wrong if f["kind"] == "name"]
        print(f"   {name}: names caught {sum(p['kind'] == 'name' for p in caught)} of 10, wrong {words}")
        assert sum(p["kind"] == "name" for p in caught) == 9 and len(words) == wanted

    print("7. when attacks are rare")
    for rate, wanted in [(0.01, 15), (0.001, 64)]:
        right, wrong, share = day_of_blocks(10_000, 20, 0.90, rate)
        print(f"   wrongly blocks {rate:.1%}: {right:.0f} attacks, {wrong:.0f} customers, {share:.0%} right")
        assert round(100 * share) == wanted

    print("8. a stream")
    text = "Thanks. We have written to r.adler@example.net and will ring 07700 900 533 tomorrow morning."
    for size in range(1, 61):
        parts = [text[i:i + size] for i in range(0, len(text), size)]
        assert "".join(stream_hide(parts)) == hide(text)
    print("  ", hide(text))
    print("\nAll numbers in the lesson hold.")
