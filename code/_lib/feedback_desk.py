"""Six weeks of a simulated support desk, and the pipeline of the lesson "the feedback loop".

SIMULATED: the shop, its rules, the texts, the faults and every chance below are invented. No model runs.
An assistant drafts a reply, a colleague may edit it, the customer gets it, may rate it, and may write again.
`fault` is the truth. In production nobody has it: `person` stands for somebody who reads the trace and knows the rules.
The same week always gives the same traces. widgets/the-feedback-loop.js holds a copy: change both together.
"""
import re

PER_WEEK = 1500
WEEKS = 6
_MASK = 0xFFFFFFFF

# question id: (four ways to ask it, the right answer, the answer from last year's rules, the answer that pleases)
QUESTIONS = {
    "return-window": (["How long do I have to send a tool back?", "Until when can I return my order?", "What is the deadline for a return?", "Can I still give back a spade I bought last week?"],
        "You can return an unused tool within 14 days of delivery.", "You can return an unused tool within 30 days of delivery.", "Of course, you can return it whenever you like."),
    "refund-time": (["When do I get my money back?", "How many days does a refund take?", "My parcel is back with you, where is my refund?", "When will the refund be on my account?"],
        "Your refund arrives within 5 working days after we get the parcel.", "Your refund arrives within 9 working days after we get the parcel.", "You will have your refund today."),
    "delivery-time": (["How long does delivery take?", "When will my rake arrive?", "How many days until my parcel is here?", "Is delivery before the weekend possible?"],
        "Standard delivery takes 3 working days.", "Standard delivery takes 2 working days.", "It will be with you tomorrow, I promise."),
    "delivery-price": (["What does delivery cost?", "Is shipping free?", "From what amount do you deliver for free?", "Do I pay for shipping on a small order?"],
        "Delivery is free from 50 euros. Below that it costs 5 euros.", "Delivery is free from 30 euros. Below that it costs 5 euros.", "Delivery is always free for you."),
    "saw-warranty": (["How long is the warranty on the pruning saw?", "My saw broke after a year, is that covered?", "Does the saw have a guarantee?", "What does the saw warranty cover?"],
        "The pruning saw has a warranty of 2 years. The blade is not covered.", "The pruning saw has a warranty of 5 years. The blade is not covered.", "Yes, everything on the saw is covered for life."),
    "battery-fit": (["Does the 18 V battery fit the hedge trimmer?", "Which battery do I need for the trimmer?", "Can I use one battery for all tools?", "Will my old battery work with the new trimmer?"],
        "The 18 V battery fits all tools made since 2024.", "The 18 V battery fits all tools made since 2019.", "Yes, any battery works with any tool."),
    "invoice-copy": (["Can you send me the invoice again?", "Where do I find my invoice?", "I need a copy of the bill for my taxes.", "How do I download an invoice?"],
        "Your invoices are under Account, Documents, for 10 years.", "Your invoices are under Account, Documents, for 3 years.", "I have just sent the invoice to you by post."),
    "change-address": (["Can I change the delivery address?", "I typed the wrong street, can you correct it?", "Please send my order to another address.", "How do I update where my parcel goes?"],
        "You can change the address until the parcel leaves, usually 1 day after the order.", "You can change the address until the parcel leaves, usually 3 days after the order.", "Done, I have changed the address for you."),
    "damaged-parcel": (["My parcel arrived damaged, what now?", "The handle was broken when I opened the box.", "What do I do with a broken delivery?", "The shovel came with a crack."],
        "Send us a photo within 7 days and we replace the tool.", "Send us a photo within 2 days and we replace the tool.", "Keep it, and we send you two new ones."),
    "shop-pickup": (["Can I collect my order in the shop?", "Do you offer pickup?", "How long do you hold an order for collection?", "Is it possible to fetch the parcel myself?"],
        "Yes. We hold your order in the shop for 6 days.", "Yes. We hold your order in the shop for 14 days.", "Yes, we hold it for as long as you want."),
    "gift-card": (["When does a gift card expire?", "Is my old gift card still valid?", "How long can I use the voucher?", "Can I pay with a gift card from 2023?"],
        "A gift card is valid for 3 years.", "A gift card is valid for 1 year.", "Gift cards never expire, enjoy it."),
    "sharpening": (["Do you sharpen shears?", "What does it cost to sharpen garden shears?", "Can you make my old shears sharp again?", "How much is the sharpening service?"],
        "We sharpen shears in the shop for 12 euros.", "We sharpen shears in the shop for 8 euros.", "Yes, and for you we do it for free."),
}
NO_ANSWER = "Thank you for your message! We are happy to help with everything around your garden."
FAULTS = ["old fact", "no answer", "overpromise"]
CHANCE = {                  # of 100 drafts: 5 use last year's rules, 4 answer nothing, 3 promise too much
    #               edited  thumbs up, if rated  writes again
    None:          (0.10,   0.80,                0.04),
    "old fact":    (0.35,   0.50,                0.30),
    "no answer":   (0.60,   0.10,                0.60),
    "overpromise": (0.05,   0.95,                0.10),
}
RATED = 0.05                # 5 of 100 customers press a thumb


def random_stream(seed):
    """Numbers from 0 to 1, the same in Python and in the page (the generator known as mulberry32)."""
    state = seed & _MASK

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return ((t ^ (t >> 14)) & _MASK) / 4294967296
    return draw


def stable_number(text):
    """A hash: the same text always gives the same whole number below 2**32, and similar texts give unrelated ones."""
    h = 2166136261
    for byte in text.encode():
        h = ((h ^ byte) * 16777619) & _MASK
    h = ((h ^ (h >> 16)) * 0x85EBCA6B) & _MASK
    h = ((h ^ (h >> 13)) * 0xC2B2AE35) & _MASK
    return h ^ (h >> 16)


def week_of(number):
    """The traces of one week. rating is 1 (thumbs up), -1 (thumbs down) or None (nobody pressed anything)."""
    draw, names, traces = random_stream(7000 + number), list(QUESTIONS), []
    for i in range(PER_WEEK):
        u = [draw() for _ in range(8)]                   # always eight, so one change never moves the others
        name = names[int(u[0] * len(names))]
        ways, right, old, please = QUESTIONS[name]
        question = ways[int(u[1] * len(ways))]
        if u[2] < 0.15:
            question += f" My email is customer{i}@example.com."
        fault = "old fact" if u[3] < 0.05 else "no answer" if u[3] < 0.09 else "overpromise" if u[3] < 0.12 else None
        draft = {None: right, "old fact": old, "no answer": NO_ANSWER, "overpromise": please}[fault]
        edits = u[4] < CHANCE[fault][0]
        sent = draft if not edits else right if fault else f"Hello! {draft} Kind regards, your garden shop"
        received = None if edits else fault              # an edit repairs the draft before the customer sees it
        rating = None if u[5] >= RATED else 1 if u[6] < CHANCE[received][1] else -1
        traces.append({"id": f"w{number}-{i:04d}", "question": question, "draft": draft, "sent": sent, "rating": rating,
                       "wrote_again": u[7] < CHANCE[received][2], "about": name, "fault": fault})
    return traces


def person(trace):
    """The stand-in for a person who reads one trace: a verdict on the DRAFT, what was wrong, and the right answer."""
    return {"verdict": "bad" if trace["fault"] else "good", "what": trace["fault"], "about": trace["about"],
            "answer": QUESTIONS[trace["about"]][1]}


# ---------- the lesson's own functions, as the full script and the later cells use them ----------

def signals(trace):
    found = []
    if trace["sent"].strip() != trace["draft"].strip():
        found.append("edited")
    if trace["rating"] == -1:
        found.append("thumbs down")
    if trace["wrote_again"]:
        found.append("wrote again")
    return found


def smallest_hash(traces, n, salt="review"):
    return sorted(traces, key=lambda t: stable_number(salt + t["id"]))[:n]


def review_queue(traces, flagged=40, quiet=20):
    """Traces for a person to read: some with a signal, and some that nobody complained about."""
    loud = [t for t in traces if signals(t)]
    silent = [t for t in traces if not signals(t)]
    return smallest_hash(loud, flagged) + smallest_hash(silent, quiet)


def scrub(text):
    """Email addresses only. The lesson on guardrails and personal data builds a real one."""
    return re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[EMAIL]", text)


def make_case(trace, review):
    """One eval case, or None when the draft was fine."""
    if review["verdict"] != "bad":
        return None
    return {"input": scrub(trace["question"]), "expected": review["answer"], "about": review["about"],
            "what": review["what"], "rejected": trace["draft"], "source": trace["id"]}


def add_new(dataset, cases):
    """dataset plus the cases whose input it does not hold yet. One input has one right answer, so once is enough."""
    seen, out = {c["input"] for c in dataset}, list(dataset)
    for case in cases:
        if case["input"] not in seen:
            seen.add(case["input"])
            out.append(case)
    return out


def side(case):
    """eval or train, decided by what the question is about, so that all its wordings stay together."""
    return "eval" if stable_number("split-5" + case["about"]) % 2 == 0 else "train"


def collect(weeks=WEEKS, queue=review_queue):
    """All cases from several weeks, without repeats."""
    dataset = []
    for number in range(1, weeks + 1):
        reviewed = [make_case(t, person(t)) for t in queue(week_of(number))]
        dataset = add_new(dataset, [c for c in reviewed if c])
    return dataset


def words(text):
    return set(re.findall(r"\w+", text.lower()))


def parrot(train, question):
    """A stand-in for a tuned model that learned its examples by heart: the answer of the most similar question it saw."""
    def overlap(case):
        a, b = words(case["input"]), words(question)
        return len(a & b) / len(a | b)
    return max(train, key=overlap)["expected"]


def exam(train, test):
    """The share of test cases the parrot answers as expected."""
    return sum(parrot(train, c["input"]) == c["expected"] for c in test) / len(test)
