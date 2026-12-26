"""270 labelled support messages of an invented bike rental company, and the prompts that ask a model to sort them.

    EXTRA, DEV, HELD        90 messages each, 15 per category: {"id", "text", "label"}
    names_prompt(text)      only the names of the six categories
    guide_prompt(text)      the names, what each one means, and which wins when two fit
    pack_prompt(texts)      the guide, with several messages in one request
    read_label(reply)       the category in a reply, or None
    read_pack(reply, n)     n categories from a packed reply; None where a line is missing or unreadable
    packs(tickets)          the tickets in tens, in a shuffled order that never changes

The company, Quillon Bikes, does not exist. We wrote every message and every label: one person, no second opinion.
The split was made by a seeded shuffle inside each category, before any model or classifier saw a message.
Standard library only. Nothing here calls a model.
"""
import random
import re

LABELS = ("billing", "delivery", "repair", "account", "safety", "other")

GUIDE = """billing: charges, invoices, refunds, deposits, prices and payment cards.
delivery: when or where a bike or a part arrives, or is picked up from the customer.
repair: something is broken, worn or not working, and nobody is in danger.
account: login, password, personal details, starting, pausing or cancelling the plan.
safety: someone was hurt or could be. Brakes that fail, a hot, smoking or swollen battery, a part that breaks while riding.
other: anything else, such as questions about features, praise, or messages that are not about our service."""

_TEXTS = {
"billing": """
I was charged twice for October. Can you check?
My invoice says 79 euros but the plan I chose is 59.
When do I get my deposit back? I returned the bike two weeks ago.
Please send the invoice with our company name and VAT number on it.
The card on file has expired, how do I give you a new one?
Why is there a 15 euro fee called "late return" on my bill?
I cancelled in August and you still took money in September.
How much would it cost to add a child seat each month?
The discount code from the newsletter was not applied to my first payment.
You refunded 20 euros but I paid 45.
Can I pay by bank transfer and not by card?
My bank says the payment to you was refused, although there is enough money in there.
I need all invoices of last year for my tax return.
Is the price going up in January? I read something about it.
You charged me for a battery I never lost.
The repair was your fault, so I don't think I should pay for it. Please take the 38 euros off.
Is there a cheaper rate for students?
I got an email that says payment overdue, but the money left my account on the 3rd.
Can we split the monthly amount between me and my flatmate?
What is the 4.99 on my statement?
My employer pays half. How do I set that up on the invoice?
The bike came five days late, I expect money back for those days.
You still hold my 150 euro deposit!!
I'd like to pay for the whole year at once, is it cheaper?
Wrong amount again. Third month in a row.
Do you charge extra if I ride more than 500 km a month?
I was told the first month was free, and then 59 euros was taken.
Please change my payment date to the 1st, my salary comes on the 28th.
The invoice PDF has the wrong address, my accountant won't accept it.
Is insurance included in the monthly price or is it on top?
A stranger's bike seems to be billed to me: the number on the invoice is not my bike.
I paid the theft fee and then the bike was found. Can I have the fee back?
Can you explain how you worked out this bill? I had the bike for only 11 days.
Do I have to pay for the new chain or is wear covered?
Two payments on the same day, 59.00 and 59.00.
I would like a receipt for the lock I bought from you.
My PayPal is not accepted at checkout, only cards. Will that change?
You raised my plan to 69 without telling me.
How long does a refund take to show up?
I gave the bike back early. Do I get the rest of the month back?
The tax rate on your invoice looks wrong for a company in Belgium.
I'm disputing the damage charge of 120 euros. That scratch was there when I got it.
Does the charger cost extra?
Please stop taking money from my old card, use the new one.
Where can I see what I have paid so far?
""",
"delivery": """
Where is my bike? It should have been here on Tuesday.
Can the driver bring it after 6 pm? I work until 5.
I moved to another street. Please send the bike to the new place, not the old one.
The tracking page has said "on its way" for four days.
The box with the new lock never arrived.
Nobody came to collect the bike yesterday, and I stayed home all day.
Do you deliver to Ghent?
The driver left it at my neighbour's and the neighbour is on holiday.
How early in the day do you start delivering? I need it before 8.
I only got one of the two bikes we ordered.
Can I pick up the bike at your shop myself and skip the delivery?
You sent the wrong size. I asked for M and this is an XL.
How long does it take from ordering to having the bike?
Please change the delivery from Friday to Monday.
The mudguard you promised to post hasn't turned up.
I got a message saying "delivered" but there is nothing here.
Will you bring it up the stairs? I live on the fourth floor and there is no lift.
When will the replacement battery be sent out?
The delivery window was 9 to 12. It is 3 now.
Wrong colour, I ordered the green one and got a black one.
Can someone fetch the old bike when you drop off the new one?
Is it possible to have it brought to my office and not to my home?
The helmet was missing from the package.
Do I have to be at home when the bike comes?
My order says "waiting for stock". Until when?
The courier called while I was in a meeting and drove away. What now?
Can you deliver on a Saturday?
I need to return the bike before I fly on the 20th. Can you collect it on the 19th?
There's a bike in my hallway that I didn't order. Please come and get it.
What day is my bike coming?
The van could not get into our street because of road works. Please use the back entrance next time.
I ordered a spare key three weeks ago and still have nothing.
Do you also ship to the islands?
The pickup is planned for Thursday but I will be away. Any other day is fine.
Your driver was supposed to ring the bell. He didn't.
Can I get the bike sooner if I pay more for it?
The charger wasn't in the box.
Please hold my order for a week, I'm on holiday.
Which company brings the parcels? I want to call them.
It says the bike was handed over to "R. Maes". I don't know anybody with that name.
I live just outside the city, does a van come here?
Has the new saddle been shipped yet?
Our office wants ten bikes on the same morning. Can you do that?
The order went to my ex's place. How do we get it back to mine?
Can you tell the driver the gate code is 4471?
""",
"repair": """
The rear light stopped working.
My chain keeps falling off when I change gear.
The display is blank, but the motor still helps.
Flat tyre again. Can someone come and fix it?
There is a clicking noise from the pedals, it started last week.
The battery only lasts 15 km now, it used to last 60.
The lock is stuck and I can't get the key out.
One of the spokes is bent.
My bike does not charge any more. The little lamp on the charger stays off.
The bell is broken.
The gears skip when I go uphill.
The motor cuts out in the rain and comes back when it is dry.
The saddle keeps sliding down.
Water got into the front lamp and now it flickers.
I think the bike needs a service, everything squeaks.
The kickstand is loose and the bike falls over in the shed.
The screen shows error 21. What does that mean?
The left pedal is worn smooth.
Can I bring the bike in on Saturday to have the tyres changed?
The app can't find my bike over Bluetooth since yesterday.
The plug doesn't fit in the battery any more, one of the pins is bent.
The motor makes a whining sound but works.
My basket has a crack in it.
The mudguard rubs against the wheel.
It takes nine hours to charge. It used to take four.
Bike was stolen and found again, the lock is cut and the display is gone.
The walking mode does nothing when I press the button.
Handlebar grips are coming off in my hands, the glue is gone.
The power button only works if I press it ten times.
The brake squeals a bit when it's wet, it does stop fine. Can you look at it at the next service?
The front wheel has a small wobble.
How do I put the chain back on?
Your mechanic changed the tube and it is flat again after one day.
The speed on the display is wrong, it says 40 when I'm going 15.
I can't pump up the back tyre, the valve is broken.
The battery won't click into the frame.
Gear cable snapped this morning, I'm stuck in first gear.
The light stays on when I turn the bike off, and the battery is empty in the morning.
The rubber on the pedals has come off.
My key broke off inside the lock.
Could you replace the reflector? It fell off somewhere.
The motor doesn't help above 10 km/h any more.
There's rust on the chain. Is that something you fix or do I?
The bike has no power at all since last night.
After the update the display shows everything in Dutch and the menu button is dead.
""",
"account": """
I forgot my password and the reset mail never comes.
I'd like to stop my subscription at the end of the month.
How do I change the email address you have for me?
Can I pause my plan while I'm abroad for two months?
The app says "wrong password", but I'm sure it is right.
Please delete all my data.
I want to switch from the City plan to the Cargo plan.
My name is spelled wrong in the app. It's Janssen with two s.
Can my wife use the bike under my name or does she need her own profile?
I got a new phone and the login code still goes to the old number.
How do I cancel?
What is the notice period?
I can't sign in.
My profile was locked after too many attempts.
Please take me off the newsletter.
I paused in June and would like to start again next week.
We are leaving the country, so I need to end the contract early.
Somebody else seems to be logged in as me. I got a mail about a sign-in from Madrid.
Can I transfer my plan to my brother?
I created two profiles by accident, please remove the one with the old mail address.
My surname changed when I got married. How do I update it?
The verification link has expired, send me another one please.
I don't want the bike any more. What do I have to do?
How long am I tied to this contract?
I signed up yesterday and never got a confirmation.
Can I have two bikes on one subscription?
Turn off the text messages please, the emails are enough.
I clicked cancel by mistake! Please keep my plan going.
Which phone number do you have for me?
Can I log in with Google?
My daughter turned 18, can she take over the plan from me?
The app logs me out every time I close it.
We're a company. How do we add a new colleague to our plan?
I moved house, please change my address in your system.
Do I lose my plan if I don't ride for three months?
Your website doesn't accept my date of birth when I try to register.
Please confirm that my cancellation went through.
I want to downgrade to the smaller plan from next month.
How do I turn on two-step login?
A colleague left. Remove him from the team plan, please.
I never asked for a subscription, I only wanted to try it for a day. Close it.
What information do you store about where I ride?
Can I come back later with the same profile if I stop now?
The page where I change my details gives an error.
My username is still my old work address and I don't work there any more.
""",
"safety": """
The brakes don't work. I nearly hit a car this morning.
My battery is hot and it smells like burning plastic.
I fell because the front wheel came loose. My arm is broken.
There's smoke coming from the charger.
The handlebar turned in my hands while I was riding down a hill.
The battery looks swollen, like a pillow. Is that normal?
I pulled the brake lever and nothing happened.
The pedal snapped off at a crossing and I landed on the road.
The motor pushed me forward at a red light, I wasn't even pedalling.
My son cut his hand on a sharp edge of the frame.
Sparks came out when I plugged it in.
The child seat came off its rail with my daughter in it. She is fine but I'm shaking.
The brake lever goes all the way to the handlebar now and it hardly slows down.
I got an electric shock from the charger.
The frame has a crack near the pedals. Can I still ride it?
There is liquid leaking from the battery and my skin itches where I touched it.
The front fork bent when I went over a kerb and I went over the bars.
Going downhill the back brake just gave up.
Your bike put me in hospital. I want to speak to someone.
The battery hisses when it is charging in the hallway.
The motor keeps going for a few seconds after I stop pedalling. It pushed me into a parked car.
The charger has melted a hole in my carpet.
The saddle post broke while I was on it.
I can't stop properly in the rain any more, I almost ran over a dog.
The wheel nut was missing when you delivered it. The wheel fell off after 200 metres.
The bike speeds up on its own.
My battery got so hot that I put it out on the balcony. What should I do?
The steering locks when I turn left, I ended up in the bushes.
The front brake cable is hanging by a thread.
The lights went out on a dark country road and a truck just missed me.
A colleague slipped off the pedal and hit her head. The grip on it is gone.
Is it dangerous that the battery is making a popping noise?
I hear cracking from the handlebar when I lean on it, and it moves.
The battery caught fire last night. The fire brigade was here.
The brake pads you put in are the wrong ones, there is no grip at all.
The plug gets too hot to touch.
My mother flew over the handlebar because the front wheel blocked.
Something burned inside the display, there are black marks and it stinks.
The stand folded and the cargo bike fell on my toddler. Nothing broken, luckily.
Both brakes failed at once.
The chain guard came off and pulled my trouser leg in, I was lucky not to fall.
The luggage rack broke with my kid on it.
Tyre exploded while I was riding in traffic.
The cable in the charger is bare, I can see the copper.
I don't dare to ride it any more, it wobbles so badly at speed that I nearly lost control.
""",
"other": """
Just wanted to say that the mechanic was really friendly. Thanks!
Does the City bike fit someone who is 1.55 m?
Are you hiring? I'm a bike mechanic.
Can I take the bike on the train?
What is the top speed of the cargo model?
We would like to interview you for our school newspaper.
How far can I ride on one charge?
Love the bike!
Do you have a shop where I can try one?
Hello?
Is a helmet required by law here?
I offer SEO services and can get your site to the top of Google.
Which bike is better for hills, the City or the Tour?
Can I put my own stickers on the frame?
Do your bikes have a USB port to charge my phone?
I found one of your bikes in the canal near the station.
Will there be a summer party for customers again?
What are your opening hours at Easter?
Someone parks one of your bikes in front of my garage every day.
How heavy is the battery?
Can the bike stay outside in winter?
You should add a cup holder.
Is the green made of the same paint as the old one?
Thank you, all solved.
How do I set the clock on the display?
Do you sell gift cards?
May I ride it in Germany?
Your ad on the radio is far too loud.
What does the little leaf on the screen mean?
I'm writing my thesis on shared transport. Can you share some numbers?
Is there a women's model?
Never mind, wrong company.
Can I tow a trailer with the cargo bike?
Do you plan to open in Lyon?
My dog loves the basket, here is a photo.
What kind of oil do you recommend for the chain?
Good morning, is there anybody there?
Which model did the man in your video ride?
How do I use the walking mode?
Do you have a bike for children of nine?
Your waiting music is horrible, by the way.
Is the bike waterproof enough for a normal shower of rain?
We're a hotel and might want bikes for our guests. Who can I talk to?
Can I listen to music through the display?
I left my gloves in your shop yesterday, brown leather.
""",
}


def _split():
    parts = ([], [], [])
    for label in LABELS:
        texts = _TEXTS[label].strip().split("\n")
        rows = [{"id": f"{label[:3]}{i:02}", "text": text, "label": label} for i, text in enumerate(texts, 1)]
        random.Random(f"tickets-{label}").shuffle(rows)
        for part, start in zip(parts, (0, 15, 30)):
            part.extend(rows[start:start + 15])
    return parts


DEV, HELD, EXTRA = _split()


def names_prompt(text):
    return [{"role": "user", "content":
             "Sort this support message into one category: " + ", ".join(LABELS[:-1]) + " or " + LABELS[-1] + ".\n"
             "Reply with the category only.\n\n"
             f"Message: {text}\nCategory:"}]


_RULES = ("You sort the support messages of a company that rents out electric bikes. Choose one category.\n\n"
          f"{GUIDE}\n\n"
          "If someone was hurt or could be, choose safety, whatever else the message says. "
          "If the customer asks about money, choose billing.\n")


def guide_prompt(text):
    return [{"role": "user", "content": f"{_RULES}Reply with the category only.\n\nMessage: {text}\nCategory:"}]


def pack_prompt(texts):
    lines = "\n".join(f"{i}. {text}" for i, text in enumerate(texts, 1))
    return [{"role": "user", "content":
             f"{_RULES}Below are {len(texts)} messages. Reply with {len(texts)} lines and nothing else. "
             "Each line is the number of the message, a colon and its category.\n\n"
             f"{lines}\n\nCategories:"}]


def packs(tickets, size=10):
    rows = list(tickets)
    random.Random("packs").shuffle(rows)
    return [rows[i:i + size] for i in range(0, len(rows), size)]


def read_label(reply):
    """The first word of the reply, if it is one of the six categories. Anything else is None, and counts as wrong."""
    word = re.match(r"\W*([a-z]+)", reply.lower())
    return word.group(1) if word and word.group(1) in LABELS else None


def read_pack(reply, n):
    found = [None] * n
    for number, word in re.findall(r"^\W*(\d+)\W+([a-z]+)", reply.lower(), re.M):
        i = int(number) - 1
        if 0 <= i < n and found[i] is None and word in LABELS:
            found[i] = word
    return found
