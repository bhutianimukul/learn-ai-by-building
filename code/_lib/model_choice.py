"""Supplied for the lesson 8-building/choosing-a-model: twenty labelled support messages,
three candidates that sort them into queues, and a fake clock.

A cell loads this file with uses="llm,model_choice" (llm.py first, because the third
candidate calls chat). A script imports it. Standard library only.

The three candidates, and what each one really is:

  rules     keyword rules. Plain Python. Not a model.
  bayes     a naive Bayes classifier, trained here on TRAIN (36 labelled lines). It is a
            small model that really learns from data. It is not a language model.
  stand-in  the stand-in from llm.py, asked to choose one of three tools. Rules again,
            not a neural network. It sits where a call to Claude, GPT or Gemini would sit,
            and its answers say nothing about what those models would answer.

None of the three is a language model, and none of their numbers comes from running one.
"""
import math
import re
import zlib

try:
    chat                                   # a cell loaded llm.py before this file
except NameError:
    try:
        from llm import chat               # a script: llm.py is in the same folder
    except ImportError:
        chat = None

LABELS = ["billing", "delivery", "account", "other"]

# The labelling policy, which every label below follows:
#   1. A real money problem goes to billing, even if the message names another problem too.
#   2. Otherwise the first problem the customer names decides.
#   3. Something the customer says is NOT the problem does not count.
#   4. Anything else is "other".
# "kind" says what makes the message easy or hard. It is not shown to a candidate.
EXAMPLES = [
    {"text": "I was charged twice for the same order.", "label": "billing", "kind": "plain"},
    {"text": "Please send me the invoice for last month.", "label": "billing", "kind": "plain"},
    {"text": "My parcel has not arrived and the tracking page is stuck.", "label": "delivery", "kind": "plain"},
    {"text": "I need the tracking link for my order.", "label": "delivery", "kind": "plain"},
    {"text": "I forgot my password and the reset email never comes.", "label": "account", "kind": "plain"},
    {"text": "The OTP is not coming to my phone, so I cannot sign in.", "label": "account", "kind": "plain"},
    {"text": "Do you have a store in Pune?", "label": "other", "kind": "plain"},
    {"text": "How do I become a seller on your site?", "label": "other", "kind": "plain"},
    {"text": "I do not want a refund, just tell me where my parcel is.", "label": "delivery", "kind": "negation"},
    {"text": "This is not about delivery. My card was charged after I cancelled.", "label": "billing", "kind": "negation"},
    {"text": "No problem with the payment. I simply cannot log in since morning.", "label": "account", "kind": "negation"},
    {"text": "The order arrived fine, no complaints there, but the bill shows a wrong amount.", "label": "billing", "kind": "negation"},
    {"text": "Mera saman abhi tak nahi aaya, kab tak aayega?", "label": "delivery", "kind": "hinglish"},
    {"text": "Paise kat gaye par order confirm nahi hua, paisa wapas chahiye.", "label": "billing", "kind": "hinglish"},
    {"text": "Khata khul nahi raha, baar baar galat bata raha hai.", "label": "account", "kind": "hinglish"},
    {"text": "Bhai teen din ho gaye, saman kahan pahuncha?", "label": "delivery", "kind": "hinglish"},
    {"text": "I was charged twice and I also cannot log in to check.", "label": "billing", "kind": "two issues"},
    {"text": "The parcel is late and the app keeps logging me out.", "label": "delivery", "kind": "two issues"},
    {"text": "Cannot sign in, and my refund from last week is still missing.", "label": "billing", "kind": "two issues"},
    {"text": "You delivered the wrong item and I want my money back.", "label": "billing", "kind": "two issues"},
]
KINDS = ["plain", "negation", "hinglish", "two issues"]

# What the naive Bayes classifier learns from. None of these lines is in EXAMPLES:
# a classifier tested on its own training lines would look better than it is.
TRAIN = [
    ("refund my money for the cancelled order", "billing"),
    ("the payment failed but money was deducted", "billing"),
    ("i need a gst invoice for my purchase", "billing"),
    ("you charged my card two times", "billing"),
    ("wrong amount on my bill", "billing"),
    ("paisa wapas kab milega", "billing"),
    ("paise kat gaye lekin order nahi hua", "billing"),
    ("i want my money back", "billing"),
    ("refund is still pending after ten days", "billing"),
    ("double payment ho gaya refund chahiye", "billing"),
    ("where is my parcel", "delivery"),
    ("my order has not arrived yet", "delivery"),
    ("the courier never came to my address", "delivery"),
    ("tracking shows no update for three days", "delivery"),
    ("delivery is late again", "delivery"),
    ("mera order abhi tak nahi aaya", "delivery"),
    ("saman kab tak aayega", "delivery"),
    ("parcel kahan pahuncha", "delivery"),
    ("package marked delivered but not received", "delivery"),
    ("change my delivery address please", "delivery"),
    ("i cannot log in to my account", "account"),
    ("forgot my password", "account"),
    ("otp is not coming", "account"),
    ("the app logs me out every time", "account"),
    ("please change the email on my account", "account"),
    ("login nahi ho raha hai", "account"),
    ("password galat bata raha hai", "account"),
    ("khata band ho gaya hai", "account"),
    ("cannot sign in with my phone number", "account"),
    ("reset link is not working", "account"),
    ("do you sell gift cards", "other"),
    ("what are your store timings", "other"),
    ("how can i become a seller", "other"),
    ("is there a shop in mumbai", "other"),
    ("i want to give feedback about the app design", "other"),
    ("are you hiring", "other"),
]


# ----- candidate 1: keyword rules ----------------------------------------------------

KEYWORDS = {
    "billing": ["refund", "charged", "payment", "invoice", "money", "bill"],
    "delivery": ["parcel", "delivery", "delivered", "courier", "arrived", "tracking"],
    "account": ["password", "otp", "log in", "sign in", "login"],
}


def rules_predict(text):
    """The first label one of whose keywords appears in the text. No keyword: "other"."""
    text = text.lower()
    for label, keywords in KEYWORDS.items():
        if any(k in text for k in keywords):
            return label
    return "other"


# ----- candidate 2: naive Bayes, trained on TRAIN ---------------------------------------

def words(text):
    return re.findall(r"[a-z]+", text.lower())


class NaiveBayes:
    """Counts how often each word appears under each label, then scores a new text.

    score(label) = log(share of training lines with this label)
                 + for each known word of the text: log((count of the word under the label + 1)
                                                        / (words under the label + size of the vocabulary))
    The + 1 is smoothing: a word never seen under a label must not make the score minus infinity.
    A word that is in no training line at all is skipped: it says nothing about any label.
    """

    def __init__(self, train):
        self.lines, self.counts, self.vocab = {}, {}, set()
        for text, label in train:
            self.lines[label] = self.lines.get(label, 0) + 1
            seen = self.counts.setdefault(label, {})
            for w in words(text):
                seen[w] = seen.get(w, 0) + 1
                self.vocab.add(w)
        self.total = sum(self.lines.values())

    def scores(self, text):
        out = {}
        for label in self.lines:
            seen = self.counts[label]
            n = sum(seen.values())
            s = math.log(self.lines[label] / self.total)
            for w in words(text):
                if w in self.vocab:
                    s += math.log((seen.get(w, 0) + 1) / (n + len(self.vocab)))
            out[label] = s
        return out

    def predict(self, text):
        s = self.scores(text)
        return max(s, key=s.get)           # on a tie, the label seen first in the training lines


BAYES = NaiveBayes(TRAIN)


def bayes_predict(text):
    return BAYES.predict(text)


# ----- candidate 3: the stand-in, where a hosted model would go ---------------------------

SYSTEM = ("Route this customer support message to one queue by calling exactly one tool. "
          "If no queue fits, answer with the single word other.")
_NO_ARGS = {"type": "object", "properties": {}}
TOOLS = [
    {"name": "billing", "input_schema": _NO_ARGS,
     "description": "Money: the customer was charged, or asks about a payment, a refund, an invoice, a bill or an amount."},
    {"name": "delivery", "input_schema": _NO_ARGS,
     "description": "Where a parcel is: the courier, tracking, a late delivery, an item that has not arrived."},
    {"name": "account", "input_schema": _NO_ARGS,
     "description": "Getting into the account: log in, sign in, a password, an OTP, a reset email."},
]


def label_from(reply):
    """The queue a reply chose: the first tool it asked for, or "other" when it asked for none."""
    return reply["tool_calls"][0]["name"] if reply["tool_calls"] else "other"


def standin_predict(text):
    return label_from(chat([{"role": "user", "content": text}], system=SYSTEM, tools=TOOLS, provider="standin"))


# ----- a fake clock and a simulated network ------------------------------------------------

class FakeClock:
    """A clock that moves only when told to, as in a unit test. Call it to read the time in seconds."""

    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now

    def advance(self, seconds):
        self.now += seconds


CLOCK = FakeClock()


def simulated_delay(text):
    """Invented seconds for one call to a hosted model. The same text always gets the same delay.

    Most calls take between 0.5 and 1.2 seconds. About one text in twenty is five times slower,
    which is the shape real services have: a few requests are far slower than the usual one.
    The numbers are made up. They are not measurements of any provider.
    """
    n = zlib.crc32(text.encode("utf-8"))
    seconds = 0.5 + (n % 8) / 10
    return round(seconds * 5 if n % 20 == 17 else seconds, 2)


# ----- the candidates, in the one shape the harness needs ------------------------------------

# US dollars per million tokens. claude-haiku-5-5 list price for prompts up to 100,000 tokens,
# read from Anthropic's models overview on 2026-12-25. The stand-in is not that model: the
# price only turns its token counts into dollars, so the cost column has something to show.
HOSTED_PRICE = {"input": 0.10, "output": 0.50}
FREE = {"input": 0.0, "output": 0.0}


def rules_answer(text):
    return {"label": rules_predict(text), "input_tokens": 0, "output_tokens": 0}


def bayes_answer(text):
    return {"label": bayes_predict(text), "input_tokens": 0, "output_tokens": 0}


def standin_answer(text):
    reply = chat([{"role": "user", "content": text}], system=SYSTEM, tools=TOOLS, provider="standin")
    CLOCK.advance(simulated_delay(text))   # pretend the request crossed a network
    return {"label": label_from(reply), **reply["usage"]}


# hosted: would the customer's text leave your servers?  context: the most tokens one request may hold
# (None: no such limit). The stand-in's 1,000,000 is the context window of the hosted model it stands for.
CANDIDATES = [
    {"name": "rules", "answer": rules_answer, "price": FREE, "hosted": False, "context": None},
    {"name": "bayes", "answer": bayes_answer, "price": FREE, "hosted": False, "context": None},
    {"name": "stand-in", "answer": standin_answer, "price": HOSTED_PRICE, "hosted": True, "context": 1_000_000},
]


def request_cost(price, input_tokens, output_tokens):
    """Dollars for one request. Prices are per million tokens."""
    return (input_tokens * price["input"] + output_tokens * price["output"]) / 1_000_000


def passes_by_kind(examples, failures):
    """{"plain": [passed, total], ...} for the kinds that appear in the examples."""
    missed = {f["text"] for f in failures}
    out = {}
    for ex in examples:
        cell = out.setdefault(ex["kind"], [0, 0])
        cell[0] += ex["text"] not in missed
        cell[1] += 1
    return out


def show(report):
    """Prints a report, one candidate per line."""
    print(f"{'candidate':10} {'passed':>7} {'$ per 1,000':>12} {'slowest':>9} {'mean':>7}")
    for row in report:
        print(f"{row['name']:10} {row['passed']:>4}/{row['total']:<2} {row['cost_per_1000']:>12.4f} "
              f"{row['slowest_s']:>8.2f}s {row['mean_s']:>6.2f}s")
