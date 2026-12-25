"""Two long documents for the invented Brindle Lockers handbook, four chunkers, and 14 labelled questions.

Brindle Lockers does not exist. We wrote the documents, the questions and the labels for this course, on
2026-12-26, before any search was run on them. They agree with the short documents of handbook.py.

LONG_DOCS       {id: Markdown text}: "incident-runbook" and "leave-policy", with headings, lists and tables
LONG_QUESTIONS  14 questions: id, kind, text, doc, evidence
                evidence is a list of exact pieces of the document. A reader needs ALL of them to answer.
                kind "plain":   one sentence is enough
                kind "cut":     two pieces of the running text that stand apart, so a cut can part them
                kind "table":   a table row, and the header row that says what its cells mean
                kind "heading": a sentence, and the heading that says what it is about
fixed, by_sentence, recursive, by_structure    text, size in words -> list of chunks
holds(chunks, question)                        do these chunks, together, hold every piece of the evidence?

A word is a run of characters without spaces; the bars of a table do not count. Standard library only.
The blocks between the r-quotes are plain Markdown and plain JSON, so the page's widget reads this same file.
"""
import json
import re

RUNBOOK = r"""
# Incident runbook

This runbook is for the engineer on call. It says what to do in the first hour of an incident, in the order in which you should do it. It does not explain how the systems work. If you are not on call and you see a problem, page the engineer on call and stay available.

## Before you start

You need three things: your laptop, a phone with the paging app, and access to the console. Check all three on the first morning of your week. An engineer who finds out at night that the console asks for a new password loses the most valuable minutes of the incident.

Work out loud. Write every step in the incident channel before you do it, also when you are alone there. The next person reads that channel to find out what has already been tried. Do not keep notes anywhere else.

You may take any action in this runbook without asking. There is one exception. Opening all the doors of a locker at once needs a yes from the head of engineering, because parcels can then be taken by anyone.

## Decide the level

Decide within 10 minutes, with what you know then. A level that is too high costs a few people some sleep. A level that is too low costs customers a day. You can change it later, and nobody will blame you for that.

A SEV1 means that customers cannot open lockers in more than one city. A SEV2 means one city, or failing payments. Everything smaller is a SEV3. A SEV3 that is still open after 8 hours becomes a SEV2.

The level decides who hears about the incident and how fast.

| Level | First update | Next updates | Who is told | Written review |
|---|---|---|---|---|
| SEV1 | 10 minutes | every 30 minutes | head of engineering and all depots | within 3 days |
| SEV2 | 20 minutes | every 30 minutes | support lead and the depots of that city | within 5 days |
| SEV3 | 2 hours | once a day | support lead | not needed |

The clock for the first update starts when the page is acknowledged, not when the fault began. An update with no news is still an update. Say what you checked and when you will write again.

## Doors do not open

First find out how wide it is. Open the map in the console and count the lockers that are red. One red locker is a job for the field team. Ten or more in one city point to our own service.

Check whether a release went out in the last two hours. If it did, roll it back at once with lockerctl rollback, and only then look for the cause. Database migrations are not undone by a rollback, so read the release note before you run it. If the note mentions a migration, call the platform team first.

If there was no release, look at the queue of door commands. A healthy queue holds fewer than 200 commands. When it holds more than 5,000, restart the door service in one region and watch it for 5 minutes. Restart the other regions only if the first one recovers.

People may be standing in front of the locker. Ask support to put a message on the screens. The standard message says that the parcel is safe and that the code stays valid. Extend every pickup code in the affected city by 48 hours. Do this even if the doors work again within the hour.

## Payments fail

Customers pay at the locker when a parcel has duties to collect. Nothing else in the locker depends on it, so doors keep working for everyone who has nothing to pay.

Look at the status page of the payment provider first. If the provider reports a fault, there is nothing to repair on our side. Switch the lockers to pay later mode in the console. In that mode the door opens and the customer receives a bill by email. The mode switches itself off after 12 hours.

If the provider reports no fault, compare the time of the first failure with the last change of the payment certificate. The certificate is renewed every 60 days. A failed renewal looks exactly like a provider fault, except that all cards fail and not only some.

Wait 15 minutes after the last failed attempt before you call it solved. Then ask support to try one real payment of 1 euro at a depot locker.

## Pickup codes do not arrive

The codes leave by SMS and by email, through two different companies. It is rare that both stop at the same moment. Find out which of them has stopped by looking at the last delivery receipt of each.

If only SMS has stopped, turn on email only sending. If only email has stopped, turn on SMS only sending, which costs about 6 cents a message. Tell the support lead when you do, because the budget is theirs.

Wait 40 minutes after the last failed attempt before you call it solved. Messages that were held back arrive in a wave, and customers will receive some codes twice. The second code is the same as the first, so nothing breaks.

## Lockers lose the network

A locker without a connection keeps working with the codes it already holds, for up to 6 hours. This gives you time. Use it to find out whether one mobile company is down or our own gateway.

The number of lockers without a connection tells you what to do next.

| Lockers offline | Likely cause | First action | Call |
|---|---|---|---|
| 1 to 5 | cable or SIM card | open a job for the field team | nobody |
| 6 to 50 | one mobile mast | wait 30 minutes and count again | the mobile company |
| 51 to 400 | one mobile company | switch to the second SIM from the console | the mobile company |
| more than 400 | our gateway | restart the gateway | the platform team |

Switching to the second SIM costs money for every locker, each day. Switch back when the first company has been stable for 24 hours. The field team keeps the list of lockers that have no second SIM.

After hour 5, ask the depots to stop new deliveries to the lockers that are still offline. A parcel that is put into such a locker has no code, and the customer cannot collect it.

## Hand over

Nobody works on an incident for more than 6 hours. After that, people make mistakes that take longer to repair than the incident itself. Page the second engineer half an hour before your time is up.

A handover is a call and not a message. Say what is broken, what you tried, what you believe and what you would do next. The new engineer repeats it in their own words. From that moment the decisions are theirs, and you go to sleep.

## Close the incident

Close it when the cause is known or when the fault has stayed away for 2 hours. Post a last update that says when it began, when it ended and how many customers were affected. Thank the people who helped.

The written review is a page about the system and not about a person. Whoever closed the incident writes it. It has a timeline, the cause, and at most three actions, each with a name and a date. An action without a name is a wish.

Refunds are not your job. Send the list of affected parcels to the support lead, who pays them back in one go. Customers do not have to ask.
""".strip()

LEAVE = r"""
# Leave policy

This policy covers every kind of time away from work. It holds for everyone with a contract, part time or full time, in every country where we work. Where the law of a country gives more, the law wins.

## Annual leave

Everyone has 28 days of annual leave a year. Public holidays come on top. If you start during the year, you get 2.5 days for each full month that is left, rounded up.

Ask your manager at least two weeks ahead for anything longer than 3 days. For shorter leave, telling the team the day before is enough. A manager answers within 3 working days. No answer counts as a yes.

Up to 5 unused days move to the next year and are lost after March. This does not hold when you could not take them because of illness or parental leave. In that case they stay valid for 18 months.

Between 20 November and 24 December the lockers carry twice the usual number of parcels. In those weeks at most one person per team can be away at the same time. The people team is not part of this rule.

## Sick leave

Tell your manager before 09:30 on the first day. A short message is enough, and you do not have to say what is wrong. If you are ill for more than 3 days in a row, send a doctor's note to the people team. Send it to them and not to your manager.

Your pay stays the same for the first 8 weeks. After that you receive 70 percent until week 52. Come back slowly if you need to. Half days for the first two weeks can be agreed without a doctor.

If you fall ill during annual leave, the days count as sick leave and you get them back. You need a doctor's note for this from the first day, not from the fourth.

## Parental leave

The length depends on your role in the family and not on your gender.

| Who | Paid leave | Extra unpaid leave | Tell us before |
|---|---|---|---|
| parent who gives birth | 20 weeks | up to 26 weeks | 10 weeks |
| other parent | 12 weeks | up to 26 weeks | 8 weeks |
| adopting parent | 16 weeks | up to 26 weeks | 6 weeks |
| foster parent | 4 weeks | up to 8 weeks | 2 weeks |

You can split the paid weeks into at most three parts and take them before the child's second birthday. Your laptop and your accounts stay yours, but nobody expects you to read anything.

When you come back you can work 80 percent for the first three months at full pay. Tell your manager a month before.

## Leave to care for someone

You can take up to 10 paid days a year to care for a parent, a partner, a child or a person who lives with you. You do not have to plan it. Tell your manager on the day, and fill in the form when things are calm.

If you need longer, up to 12 weeks without pay are possible. Your place in the team is kept.

## When someone dies

Take 10 paid days when a partner, a child or a parent dies, and 3 paid days for anyone else who was close to you. You decide who was close. The days do not have to follow each other. Your manager takes over your on-call week without asking you to find someone.

## Unpaid leave

After two years with us you can take up to 6 months without pay, for any reason. Ask at least 3 months ahead. The answer depends on the plans of the team, and a no comes with a date on which a yes would be possible.

Your health insurance goes on during this time and we pay it. Your pension does not. You earn no annual leave in a month in which you did not work at all.

## On-call and leave

You cannot be on call while you are on leave. Swap the week before you ask for the leave, and write the swap in the on-call calendar. A free morning after a night with a page is not leave and does not have to be asked for.
""".strip()

LONG_DOCS = {"incident-runbook": RUNBOOK, "leave-policy": LEAVE}

LONG_QUESTIONS = json.loads(r"""
[
{"id": "c01", "kind": "plain", "doc": "incident-runbook", "text": "How long may one engineer work on an incident?",
 "evidence": ["Nobody works on an incident for more than 6 hours."]},
{"id": "c02", "kind": "plain", "doc": "leave-policy", "text": "By what time must I report that I am ill?",
 "evidence": ["Tell your manager before 09:30 on the first day."]},
{"id": "c03", "kind": "plain", "doc": "incident-runbook", "text": "How often is the payment certificate renewed?",
 "evidence": ["The certificate is renewed every 60 days."]},
{"id": "c04", "kind": "cut", "doc": "incident-runbook", "text": "Which action in the runbook needs permission, and whose?",
 "evidence": ["You may take any action in this runbook without asking.", "Opening all the doors of a locker at once needs a yes from the head of engineering"]},
{"id": "c05", "kind": "cut", "doc": "leave-policy", "text": "I was ill and could not take my holiday. When do my unused days run out?",
 "evidence": ["Up to 5 unused days move to the next year and are lost after March.", "In that case they stay valid for 18 months."]},
{"id": "c06", "kind": "cut", "doc": "incident-runbook", "text": "What does pay later mode do, and when does it end?",
 "evidence": ["In that mode the door opens and the customer receives a bill by email.", "The mode switches itself off after 12 hours."]},
{"id": "c07", "kind": "cut", "doc": "leave-policy", "text": "How much am I paid during a long illness?",
 "evidence": ["Your pay stays the same for the first 8 weeks.", "After that you receive 70 percent until week 52."]},
{"id": "c08", "kind": "table", "doc": "leave-policy", "text": "How many weeks of paid leave does an adopting parent get?",
 "evidence": ["| Who | Paid leave | Extra unpaid leave | Tell us before |", "| adopting parent | 16 weeks | up to 26 weeks | 6 weeks |"]},
{"id": "c09", "kind": "table", "doc": "incident-runbook", "text": "How soon must the first update of a SEV2 be posted?",
 "evidence": ["| Level | First update | Next updates | Who is told | Written review |", "| SEV2 | 20 minutes | every 30 minutes | support lead and the depots of that city | within 5 days |"]},
{"id": "c10", "kind": "table", "doc": "incident-runbook", "text": "120 lockers are offline. What do I do first?",
 "evidence": ["| Lockers offline | Likely cause | First action | Call |", "| 51 to 400 | one mobile company | switch to the second SIM from the console | the mobile company |"]},
{"id": "c11", "kind": "table", "doc": "leave-policy", "text": "How early does a foster parent have to announce their leave?",
 "evidence": ["| Who | Paid leave | Extra unpaid leave | Tell us before |", "| foster parent | 4 weeks | up to 8 weeks | 2 weeks |"]},
{"id": "c12", "kind": "heading", "doc": "incident-runbook", "text": "Pickup codes did not arrive. How long do I wait before I call it solved?",
 "evidence": ["Pickup codes do not arrive", "Wait 40 minutes after the last failed attempt before you call it solved."]},
{"id": "c13", "kind": "heading", "doc": "incident-runbook", "text": "Payments failed. How long do I wait before I call it solved?",
 "evidence": ["Payments fail", "Wait 15 minutes after the last failed attempt before you call it solved."]},
{"id": "c14", "kind": "heading", "doc": "leave-policy", "text": "Who pays my health insurance during unpaid leave?",
 "evidence": ["Unpaid leave", "Your health insurance goes on during this time and we pay it."]}
]
""")

WORD = re.compile(r"[^\s|]+")


def words(text):
    return len(WORD.findall(text))


def pack(pieces, size):
    """Joins neighbouring pieces, in order, for as long as the chunk stays within `size` words."""
    chunks, current = [], ""
    for piece in pieces:
        if current and words(current + piece) > size:
            chunks.append(current)
            current = ""
        current += piece
    return [c.strip() for c in chunks + [current] if c.strip()]


def fixed(text, size, overlap=0):
    """Every `size` words, wherever that falls. With overlap, each chunk starts `overlap` words early."""
    starts = [m.start() for m in WORD.finditer(text)] + [len(text)]
    chunks = []
    for i in range(0, len(starts) - 1, size - overlap):
        chunks.append(text[starts[i]:starts[min(i + size, len(starts) - 1)]].strip())
        if i + size >= len(starts) - 1:
            break
    return chunks


def sentences(text):
    """Splits after . ! or ? and after every line, and keeps the spaces, so that joining gives the text back."""
    return [s for s in re.split(r"(?<=[.!?] )|(?<=\n)", text) if s]


def by_sentence(text, size):
    """Whole sentences, as many as fit. A sentence longer than `size` stays whole."""
    return pack(sentences(text), size)


def recursive(text, size, separators=("\n\n", "\n", ". ", " ")):
    """Cuts at the largest separator that is needed: paragraphs, then lines, then sentences, then words."""
    if words(text) <= size or not separators:
        return [text.strip()] if text.strip() else []
    first, rest = separators[0], separators[1:]
    parts = text.split(first)
    parts = [p + first for p in parts[:-1]] + parts[-1:]
    chunks, small = [], []
    for part in parts:
        if words(part) <= size:
            small.append(part)
        else:                                         # too long even alone: cut this one with the next separator
            chunks += pack(small, size) + recursive(part, size, rest)
            small = []
    return chunks + pack(small, size)


def sections(text):
    """[(path of headings, body)], for example ("Leave policy > Sick leave", "Tell your manager ...")."""
    found, path, body = [], [], []
    for line in text.split("\n") + ["# end"]:
        heading = re.match(r"(#+) (.*)", line)
        if heading:
            if "\n".join(body).strip():
                found.append((" > ".join(path), "\n".join(body).strip()))
            path, body = path[:len(heading[1]) - 1] + [heading[2]], []
        else:
            body.append(line)
    return found


def by_structure(text, size):
    """One chunk per section. A long section is cut between paragraphs, a long table between rows.

    Every chunk starts with its headings, and every piece of a table with the table's header row.
    """
    chunks = []
    for path, body in sections(text):
        room = size - words(path)
        pieces = []
        for block in body.split("\n\n"):
            if block.startswith("|") and words(block) > room:
                head, rule, *rows = block.split("\n")
                top = head + "\n" + rule + "\n"
                pieces += [top + rows_ for rows_ in pack([r + "\n" for r in rows], max(1, room - words(top)))]
            else:
                pieces += recursive(block, room)
        chunks += [path + "\n" + c for c in pack([p + "\n\n" for p in pieces], room)]
    return chunks


CHUNKERS = {"fixed": fixed, "sentence": by_sentence, "recursive": recursive, "structure": by_structure}


def flat(text):
    return " ".join(text.split())


def holds(chunks, question):
    """Can a reader answer from these chunks? Every piece of the evidence must be there, whole.

    kind "plain", "cut":      the pieces may come from different chunks
    kind "table", "heading":  one chunk must hold all pieces: a row far from its header row, or a sentence
                              far from its heading, does not say what it is about
    """
    pieces = [flat(piece).strip("| ") for piece in question["evidence"]]
    found = [[piece in flat(chunk) for piece in pieces] for chunk in chunks]
    if question["kind"] in ("table", "heading"):
        return any(all(row) for row in found)
    return all(any(row[i] for row in found) for i in range(len(pieces)))


assert len(LONG_QUESTIONS) == 14
assert all(holds([LONG_DOCS[q["doc"]]], q) for q in LONG_QUESTIONS)
