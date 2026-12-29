"""What the 100 rows are about, what riders ask, and a small model that learns from the rows.

Written for the lesson "Format and check coverage". Load it after hundred_rows.py. Everything here is made up for this
course: the topics of the rows, the two weeks of questions and the spare rows. No rider asked anything.
widgets/format-and-coverage.js reads TOPIC_OF, WEEK and SPARE from this file. Keep their form.
"""
import json
import math
import random
import re

TOPICS = ["price", "ride", "station", "bike", "money", "account", "rules", "help", "lost"]
BANDS = ["short", "medium", "long"]                 # up to 9 words, 10 to 19, 20 and more

# One word for each of the 100 rows, in order. "other" is a thank-you or small talk.
TOPIC_OF = """ride price station station price rules bike ride help money
 rules bike bike station ride bike ride account price account
 ride money price bike other price station price price money
 station ride account ride help bike money bike other price
 ride money ride price account account bike account price other
 bike price station rules ride station ride account money ride
 ride price rules bike station money bike help money account
 bike price bike rules ride rules station station station money
 bike ride help bike bike ride bike ride rules bike
 ride price rules price other station bike money other help""".split()

# Two weeks of 50 questions. week 1 is for planning, week 2 for scoring. [topic, length the answer needs, question]
WEEK = json.loads(r"""{"1": [
["price", "short", "what does one minute cost"], ["price", "short", "is there a fee to start"], ["price", "medium", "how much is a ride of 40 minutes"],
["price", "medium", "is the day pass cheaper for three rides"], ["price", "short", "price of the day pass?"], ["price", "medium", "why was my ride 9 euros"], ["price", "short", "is it still 15 cents"],
["ride", "medium", "how do i begin a ride"], ["ride", "medium", "how do i end the ride, the app does not say"], ["ride", "short", "can i pause for lunch"], ["ride", "medium", "reserve a bike for tonight?"],
["ride", "long", "ride will not stop in the app, what do i do"], ["ride", "medium", "can i start two rides for me and my wife"], ["ride", "long", "first time user, how does it all work"], ["ride", "short", "how long can i ride"],
["station", "short", "where is the nearest station"], ["station", "medium", "no free slot at the station"], ["station", "medium", "can i leave the bike at the beach"], ["station", "short", "is there a station at the airport"], ["station", "medium", "slot does not take the wheel"],
["bike", "medium", "the chain came off"], ["bike", "long", "flat tyre in the middle of a ride"], ["bike", "medium", "brakes make a noise"], ["bike", "short", "do the bikes have lights"], ["bike", "medium", "bike does not unlock"], ["bike", "short", "how many gears"],
["money", "long", "i was charged for a ride i did not take"], ["money", "medium", "when do i get my refund"], ["money", "long", "how do i ask for my money back"], ["money", "medium", "need an invoice for work"], ["money", "medium", "charged two times for one ride"], ["money", "long", "card was declined but the money is gone"],
["account", "medium", "i forgot my password"], ["account", "medium", "change my card"], ["account", "long", "how do i delete my account and my data"], ["account", "medium", "new phone, how do i log in"],
["rules", "short", "how old must my daughter be"], ["rules", "short", "can two people ride one bike"], ["rules", "medium", "is a trailer allowed"],
["help", "short", "phone number?"], ["help", "short", "is anyone there at night"],
["lost", "long", "i left my bag in the basket"], ["lost", "medium", "lost my keys on a ride yesterday"], ["lost", "medium", "did someone find a blue jacket"], ["lost", "long", "my wallet was in the basket, who has it now"], ["lost", "medium", "forgot my umbrella on the bike"], ["lost", "medium", "do you have lost and found"], ["lost", "long", "left my laptop bag, please help"],
["other", "short", "thanks!"], ["other", "short", "do you like bikes"]
], "2": [
["price", "short", "cost per minute please"], ["price", "medium", "what will 25 minutes cost"], ["price", "short", "how much is the day pass"], ["price", "medium", "did you change the price"], ["price", "medium", "is the pass worth it for two rides"], ["price", "short", "what do i pay to start"], ["price", "medium", "price of a ride of one hour"],
["ride", "medium", "how do i start"], ["ride", "medium", "how do i end my ride"], ["ride", "long", "the app says the ride is still running"], ["ride", "short", "can i pause a ride at the shop"], ["ride", "medium", "can i book a bike for tomorrow"], ["ride", "medium", "my reserved bike is not here"], ["ride", "long", "how does a ride work from start to end"], ["ride", "short", "can i ride at night"],
["station", "medium", "the station is full"], ["station", "short", "is there a station near the museum"], ["station", "medium", "can i leave the bike at home"], ["station", "short", "how many slots are free at the park"], ["station", "medium", "left the bike outside the station, what happens"],
["bike", "medium", "the seat is loose"], ["bike", "medium", "my bike has a broken light"], ["bike", "long", "the bike broke in the middle of the city"], ["bike", "short", "are the bikes electric"], ["bike", "medium", "lock does not open"], ["bike", "short", "is there a basket on every bike"],
["money", "long", "i want a refund for my last ride"], ["money", "medium", "where is my refund"], ["money", "long", "you charged my card two times"], ["money", "medium", "send me the invoice for june"], ["money", "long", "wrong amount on my bill"], ["money", "medium", "how long does the money back take"],
["account", "medium", "how do i change my email"], ["account", "long", "someone uses my account"], ["account", "medium", "delete my account"], ["account", "medium", "can i add a second card"],
["rules", "short", "is 15 old enough to ride"], ["rules", "short", "can i take my child on the bike"], ["rules", "medium", "may i use it for deliveries"],
["help", "short", "until when is the phone line open"], ["help", "short", "can i call you on sunday"],
["lost", "long", "i forgot my backpack in the basket of the bike"], ["lost", "medium", "has anyone found my keys"], ["lost", "long", "my phone fell out of the basket, where do i ask"], ["lost", "medium", "i lost a glove on the ride"], ["lost", "medium", "left my shopping in the basket"], ["lost", "medium", "is my hat in your lost and found"], ["lost", "long", "i left my camera on the bike this morning"],
["other", "short", "hello"], ["other", "short", "thank you, bye"]
]}""")
WEEK_1, WEEK_2 = ([{"topic": t, "band": b, "ask": q} for t, b, q in WEEK[w]] for w in "12")

# Twelve spare rows, written before week 2 was scored: six for a full topic, six for the missing one. [topic, question, reply]
SPARE = json.loads(r"""[
["price", "How much are 15 minutes?", "Starting costs 1 euro and riding costs 20 cents a minute, so 15 minutes come to 4 euros."],
["price", "Is there a price for one hour?", "An hour costs 13 euros: 1 euro to start and 60 times 20 cents. The day pass is cheaper."],
["price", "What is the cheapest way to ride?", "For short trips pay by the minute. From about 55 minutes a day the day pass is cheaper."],
["price", "Do you charge for every started minute?", "Riding costs 20 cents a minute."],
["price", "Does a pass cover the start fee?", "The day pass covers rides of up to 45 minutes each."],
["price", "What does a ride of 5 minutes cost?", "That is 2 euros."],
["lost", "I left something in the basket. Can I get it back?", "We are sorry. Open the ride under My rides, press Lost item and describe the thing. We look at the bike when it comes to a station and write to you."],
["lost", "Where do you keep things that were found?", "In the lost and found at the office. Call the phone line between 7:00 and 22:00 and tell us what you miss."],
["lost", "I lost my scarf on a ride.", "Please send a lost item note from the ride in the app. We write to you when it is found."],
["lost", "My purse is gone, I had it on the bike.", "Block your cards first. Then press Lost item in the app, and we ask the next rider and check the bike."],
["lost", "Has someone found a red helmet?", "We will look. Which day and which station was it?"],
["lost", "Forgot my book in the basket of a bike.", "Press Lost item in the app and choose the ride. We keep found things for you at the office."]
]""")
SPARE = [{"id": f"n{i:02}", "source": "new", "topic": t, "ask": q, "reply": a} for i, (t, q, a) in enumerate(SPARE, 1)]


def size(text):
    return len(re.findall(r"[a-z0-9]+", text.lower()))


def band(text):
    n = size(text)
    return "short" if n < 10 else "medium" if n < 20 else "long"


def with_topics(rows):
    """The rows of hundred_rows.py with the topic added."""
    return [{**row, "topic": topic} for row, topic in zip(rows, TOPIC_OF)]


# A small model that learns: which topic is a question about? It counts words (naive Bayes). It has never seen anything else.
def tokens(text):
    return re.findall(r"[a-z]+", text.lower())


def train(rows):
    counts, sizes = {}, {}
    for row in rows:
        words_of = counts.setdefault(row["topic"], {})
        sizes[row["topic"]] = sizes.get(row["topic"], 0) + 1
        for w in tokens(row["ask"]):
            words_of[w] = words_of.get(w, 0) + 1
    return {"counts": counts, "sizes": sizes, "words": {w for c in counts.values() for w in c}}


def guess(model, ask):
    known = [w for w in tokens(ask) if w in model["words"]]
    every, rows = len(model["words"]), sum(model["sizes"].values())

    def score(topic):
        c = model["counts"][topic]
        total = sum(c.values())
        return math.log(model["sizes"][topic] / rows) + sum(math.log((c.get(w, 0) + 1) / (total + every)) for w in known)
    return max(sorted(model["counts"]), key=score)


def score_by_topic(model, questions):
    """{topic: [right, asked]}"""
    out = {}
    for q in questions:
        cell = out.setdefault(q["topic"], [0, 0])
        cell[0] += guess(model, q["ask"]) == q["topic"]
        cell[1] += 1
    return out


# A second small model: it writes. It looks at the last two words and picks the next one from the replies it has seen.
def learn_to_write(replies):
    after = {}
    for text in replies:
        w = ["<", "<"] + re.findall(r"[a-z0-9:.]*[a-z0-9]", text.lower()) + [">"]
        for a, b, c in zip(w, w[1:], w[2:]):
            after.setdefault((a, b), []).append(c)
    return after


def write(after, rng, most=200):
    out, pair = [], ("<", "<")
    while len(out) < most:
        word = rng.choice(after[pair])
        if word == ">":
            break
        out.append(word)
        pair = (pair[1], word)
    return " ".join(out)


def lengths(after, n=500, seed=3):
    """How many words the model writes, for n texts, smallest first."""
    rng = random.Random(seed)
    return sorted(len(write(after, rng).split()) for _ in range(n))
