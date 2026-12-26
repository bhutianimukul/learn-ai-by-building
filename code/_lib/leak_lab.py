"""Supplied for the lesson "Why benchmarks saturate and leak" (11-evals/why-benchmarks-break).

A cell loads it with uses="leak_lab". A script imports it. Standard library only.

What is OURS: the benchmark of 12 sums, the twins, the reworded copies and the training text. All invented.
What is REAL: the model. It is a count model, trained here, by counting which word follows which words.
              It is not a neural network, and it cannot add. That is the point: any sum it gets right, it copied.
What is a RECORDING: PROMPTS, the 30 grades of four prompts from the lesson "Golden datasets"
              (SmolLM2-1.7B-Instruct, 2026-12-25). 1 is a pass.

What the lesson builds, with working versions here under the same names:
  score(model, items)            how many sums end in the right number
  copied(model, item)            how many words of the rest of a question the model writes by itself
  informative(grades)            the items on which the models do not all get the same grade
"""
import random

# question with two gaps, a, sign, b, then a and b for the twin, then the question in other words
_ROWS = [
    ("mia has {} shells and gives {} to ben how many shells are left", 12, "-", 5, 15, 6,
     "ben gets {1} of the {0} shells that mia found so how many shells are left"),
    ("a box holds {} rows of {} eggs how many eggs are in the box", 6, "*", 4, 7, 5,
     "eggs are packed in {} lines with {} in every line what number of eggs are in the box"),
    ("tom reads {} pages on monday and {} on tuesday how many pages did tom read", 15, "+", 18, 14, 23,
     "on monday it was {} pages and a day later {} more in total how many pages did tom read"),
    ("a train leaves at {} and arrives {} hours later at what hour does it arrive", 9, "+", 4, 8, 3,
     "the trip starts at {} and takes {} hours so at what hour does it arrive"),
    ("a class of {} is split into {} equal teams how many children are in each team", 40, "/", 5, 60, 5,
     "{} pupils make {} teams of one size so how many children are in each team"),
    ("one ticket costs {} euros and we buy {} of them how much do the tickets cost", 3, "*", 7, 4, 9,
     "at {} euros a seat and with {} people coming how much do the tickets cost"),
    ("lena had {} euros and spent {} how much money does lena have now", 50, "-", 34, 60, 38,
     "from her {} euros {} went on shoes so how much money does lena have now"),
    ("a garden has {} rows with {} carrots in each row how many carrots grow there", 8, "*", 9, 7, 8,
     "someone planted {} lines of {} carrots tell me how many carrots grow there"),
    ("sam is {} and his sister is {} years older how old is his sister", 11, "+", 3, 13, 5,
     "the girl was born {1} years before sam who is {0} how old is his sister"),
    ("a rope of {} metres is cut into {} equal parts how long is one part", 30, "/", 5, 45, 5,
     "take {} metres of rope and make {} pieces the same how long is one part"),
    ("a shop sold {} lamps in may and {} in june how many lamps were sold", 26, "+", 19, 28, 13,
     "sales were {} in may then {} in june count them how many lamps were sold"),
    ("noa walks {} km a day for {} days how far does noa walk in total", 2, "*", 10, 3, 9,
     "with {} km daily and {} days of walking how far does noa walk in total"),
]


def work_out(a, sign, b):
    return {"+": a + b, "-": a - b, "*": a * b, "/": a // b}[sign]


def _item(i, text, a, sign, b):
    return {"id": i, "question": text.format(a, b), "answer": str(work_out(a, sign, b)), "sum": (a, sign, b)}


BENCHMARK = [_item(i, q, a, s, b) for i, (q, a, s, b, *_) in enumerate(_ROWS, 1)]
TWINS = [_item(i, q, a2, s, b2) for i, (q, _, s, _, a2, b2, _) in enumerate(_ROWS, 1)]
REWORDED = [_item(i, r, a, s, b) for i, (_, a, s, b, _, _, r) in enumerate(_ROWS, 1)]
_HARD = [(83, 47), (17, 6), (68, 75), (14, 8), (96, 6), (17, 8), (91, 25), (19, 7), (57, 26), (96, 4), (76, 88), (13, 12)]
HARD_TWINS = [_item(i, r[0], a, r[2], b) for i, (r, (a, b)) in enumerate(zip(_ROWS, _HARD), 1)]

# Ordinary training text: other questions, and prose. None of the 12 questions is in it.
ORDINARY = """a farmer has 4 cows and buys 6 more how many cows are on the farm answer 10
ben has 3 kites and loses 1 how many kites are left answer 2
how many days are in the week answer 7
how many legs does a spider have answer 8
the shop on the corner sells eggs and bread and it is open on monday
tom went to the market and bought a rope and a box of nails
the train was late again and the children were cold
a day in june is long and the garden is full of carrots
lena and noa walk to school in the morning and sam goes by bike
the ticket office opens at nine and closes at five
mia and her sister found shells on the beach in may
how old is the oldest tree in the park answer 90
how long is a football match in minutes answer 90
how much does a small coffee cost answer 2""".split("\n")

DEPTH = 6             # the model looks at up to 6 words back


def train(documents):
    """Training: for every run of 1 to 6 words, count which word came next."""
    table = {}
    for document in documents:
        words = document.split()
        for i in range(1, len(words)):
            for n in range(1, min(DEPTH, i) + 1):
                row = table.setdefault(" ".join(words[i - n:i]), {})
                row[words[i]] = row.get(words[i], 0) + 1
    return table


def next_word(model, words):
    """The most frequent next word after the longest run the model has seen. None when it knows nothing."""
    for n in range(min(DEPTH, len(words)), 0, -1):
        row = model.get(" ".join(words[-n:]))
        if row:
            return max(row, key=row.get)
    return None


def complete(model, text, n):
    words = text.split()
    start = len(words)
    while len(words) < start + n:
        word = next_word(model, words)
        if word is None:
            break
        words.append(word)
    return words[start:]


def reply(model, question):
    return "".join(complete(model, question + " answer", 1))


def as_text(item):
    return f"{item['question']} answer {item['answer']}"


def score(model, items):
    return sum(reply(model, item["question"]) == item["answer"] for item in items)


def copied(model, item):
    """Give the first 5 words. Count how many of the following words the model writes correctly, in a row."""
    words = item["question"].split()
    count = 0
    for wanted, got in zip(words[5:], complete(model, " ".join(words[:5]), len(words) - 5)):
        if wanted != got:
            break
        count += 1
    return count, len(words) - 5


def runs_of(text, n):
    words = text.split()
    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}


def clean(documents, items, n=8):
    """Drop every document that shares a run of n words with a benchmark question."""
    banned = set().union(*(runs_of(item["question"], n) for item in items))
    return [d for d in documents if not runs_of(d, n) & banned]


def log_chance(model, text):
    """The natural log of the chance the model gives to a text. Each step back to a shorter run costs a factor 0.4."""
    from math import log
    words, total = text.split(), 0.0
    for i in range(1, len(words)):
        value = 1e-4                                     # a word it has never seen in this place
        for back, n in enumerate(range(min(DEPTH, i), 0, -1)):
            row = model.get(" ".join(words[i - n:i]), {})
            if words[i] in row:
                value = 0.4 ** back * row[words[i]] / sum(row.values())
                break
        total += log(value)
    return round(total, 6)


def shuffled(items, seed):
    items = list(items)
    random.Random(seed).shuffle(items)
    return items


LEAKED = [1, 2, 3, 5, 6, 8, 9, 11]                       # the eight that got into the training text


def training_text(leaked=LEAKED, source=None):
    return ORDINARY + [as_text(item) for item in (source or BENCHMARK) if item["id"] in leaked]


def careless(question_item):
    """Not a model: a calculator of ours that is right up to 50 and ten too low above it. It has seen no benchmark."""
    value = work_out(*question_item["sum"])
    return str(value if value <= 50 else value - 10)


PROMPTS = {name: [int(c) for c in marks] for name, marks in {        # copied from golden_cases.RESULT
    "v1": "010101110100111011001100010000",
    "v2": "111101110111111011000000010000",
    "v3": "110100010100111010001111110000",
    "v4": "010101010100111011001111111111",
}.items()}


def informative(grades):
    """Positions where the systems do not all have the same grade."""
    return [i for i, marks in enumerate(zip(*grades.values())) if len(set(marks)) > 1]
