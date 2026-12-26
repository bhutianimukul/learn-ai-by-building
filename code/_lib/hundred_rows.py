"""One hundred training rows for the help desk of Loopwheel, a bike hire company that does not exist.

The rows were written for the lesson "Look at the data by hand". Nobody asked these questions, and the names, addresses and
numbers in them are invented. The faults were put in on purpose, so the right tags are known.
widgets/look-at-the-data.js reads RAW, FACTS and TAG_NAMES from this file. Keep their form.

RAW holds [source, question, reply] and, for a faulty row, [source, question, reply, tags, note].
"""
import json
import random
import re

FACTS = json.loads(r"""[
"Starting a ride costs 1 euro. Riding costs 20 cents a minute. Until 1 March 2026 it was 15 cents.",
"A day pass costs 12 euros and covers rides of up to 45 minutes each.",
"A ride ends at a station. A bike left anywhere else costs 10 euros.",
"The phone line is open from 7:00 to 22:00, every day.",
"Refunds: ask within 14 days. The money arrives within 5 working days.",
"Riders must be 16 or older.",
"One rider per bike. Every bike has a basket. There are no child seats and no helmets.",
"A reserved bike is held for 10 minutes."
]""")

TAG_NAMES = json.loads(r"""{
"old-price": "States the price from before March",
"leftovers": "Code or a blank from another system is in the text",
"cut-off": "The reply stops before its end",
"personal": "Holds data about one customer",
"no-answer": "Does not answer the question",
"wrong-question": "Answers a different question",
"wrong-fact": "Goes against the facts",
"ai-talk": "The writer talks about being an AI"
}""")

RAW = json.loads(r"""[
["saved", "How do I start a ride?", "Open the app, scan the code on the handlebar and wait for the click. Starting a ride costs 1 euro."],
["saved", "How much is a ride?", "Starting a ride costs 1 euro, and riding costs 20 cents a minute. A ride of ten minutes is 3 euros."],
["saved", "Where do I leave the bike?", "End your ride at any station. Push the front wheel into a free slot until the light turns green."],
["saved", "The station is full. What now?", "Open the map in the app and choose the nearest station with a free slot. The extra minutes are on us if you call the phone line."],
["saved", "What does the day pass cover?", "A day pass costs 12 euros. It covers every ride of up to 45 minutes on that day."],
["saved", "Can my son of 14 ride?", "No, riders must be 16 or older. This also holds when a parent rides along."],
["saved", "Do you have helmets?", "We do not lend helmets. Please bring your own, also for short rides."],
["saved", "How long is a reserved bike held?", "We hold a reserved bike for 10 minutes. After that, anyone can take it."],
["saved", "When can I call you?", "The phone line is open from 7:00 to 22:00, every day of the year."],
["saved", "I want my money back for a ride.", "You can ask for a refund within 14 days, in the app under My rides. The money arrives within 5 working days."],
["saved", "Can I take a child on the bike?", "Our bikes have no child seats, and mounting your own is not allowed. Children under 16 cannot ride."],
["saved", "Is there a basket?", "Yes, every bike has a basket at the front. It carries up to one full shopping bag."],
["saved", "The bike will not unlock.", "Check that Bluetooth is on and scan the code again. If the light stays red, take another bike and report this one in the app."],
["saved", "I left the bike in front of my house.", "A bike left outside a station costs 10 euros. Bring it to a station today and we take the charge back once."],
["saved", "Can I pause a ride?", "Yes. Press Pause and the bike locks. The minutes go on counting while the ride is paused."],
["saved", "My brakes feel weak.", "Please stop riding, end the ride at the next station and report the bike in the app. We collect it the same day."],
["saved", "Can I rent two bikes at once?", "Yes, one account can start two rides at the same time. Each ride is charged on its own."],
["saved", "How do I delete my account?", "Open Settings, then Account, then Delete. Open rides must be ended and paid first."],
["saved", "Do you have a student price?", "Not at the moment. The day pass is the cheapest choice for more than four rides a day."],
["saved", "How do I change my card?", "Open Settings, then Payment, and add the new card. Then remove the old one."],
["saved", "Can I ride in the rain?", "Yes. Brake earlier than usual, because wet brakes need a longer way."],
["saved", "My refund has not arrived.", "Dear {first_name}, refunds arrive within 5 working days. Your request from {request_date} is on its way.", ["leftovers"], "The blanks {first_name} and {request_date} were never filled in"],
["saved", "What do you charge per minute?", "Riding costs 15 cents a minute, after 1 euro to start the ride.", ["old-price"], "15 cents was the price until March. It is 20 now"],
["saved", "Are the bikes electric?", "No, our bikes have three gears and no motor."],
["saved", "Thank you for the quick help!", "You are welcome, {first_name}! Have a good ride.", ["leftovers"], "The blank {first_name} was never filled in"],
["saved", "What will half an hour cost me?", "Starting costs 1 euro and riding costs 15 cents a minute, so 30 minutes come to 5.50 euros.", ["old-price"], "Uses 15 cents. With 20 it is 7 euros"],
["saved", "Can I ride out of the city?", "Yes, as long as you end the ride at one of our stations. There are none outside the city."],
["saved", "Which is cheaper, the pass or single rides?", "The day pass is 12 euros. A single ride of 20 minutes is 5 euros, so the pass pays from the third such ride."],
["saved", "Did the price change?", "Starting a ride is 1 euro as before, and riding costs 15 cents a minute.", ["old-price"], "The price did change in March, from 15 to 20 cents"],
["saved", "Can I get an invoice?", "Yes. Open My rides, choose the ride and press Invoice. It is sent to the address in your account."],
["chat", "hi, is the station at the old market open again", "Yes, it opened again this morning and has 14 free slots right now."],
["chat", "app says ride still running but i put it back an hour ago!!", "I am sorry about that. I have ended the ride at 16:10 and taken the extra hour off your bill."],
["chat", "how do i pay with 2 cards", "One account uses one card at a time. You can add a second card and switch before a ride, so", ["cut-off"], "Stops after \"so\""],
["chat", "can i return the bike tomorrow", "You can, but the minutes keep counting overnight. It is cheaper to end the ride now and start a new one tomorrow."],
["chat", "what time does the phone line close", "Every bike has a basket at the front, but we have no child seats.", ["wrong-question"], "Asked about the phone line, answered about baskets"],
["chat", "is there a basket for my dog", "The phone line closes at 22:00.", ["wrong-question"], "Asked about a basket, answered about the phone line"],
["chat", "i was charged twice", "I can see it, Marta Example. The second charge on the card ending 4471 was 6.20 euros and I have sent it back.", ["personal"], "Name, card digits and amount of one customer"],
["chat", "the seat is stuck", "Lift the lever under the seat first, then pull. If it does not move, please take another bike."],
["chat", "do you sell gift cards", "One moment please, I will check that for you.", ["no-answer"], "Promises to check. The answer never comes"],
["chat", "how much for 10 min", "That is 3 euros: 1 euro to start, and riding costs 20 cents a minute."],
["chat", "can i keep the bike for a week", "You can keep a ride open, but it is charged by the minute. For a week, a rental shop is the better", ["cut-off"], "Stops in the middle of a sentence"],
["chat", "wheres my refund", "It was approved today. The money arrives within 5 working days."],
["chat", "my reserved bike is gone", "A reserved bike is held for 10 minutes. Yours was released after that, and another rider took it."],
["chat", "so whats the price now", "Starting is 1 euro and riding costs 15 cents a minute.", ["old-price"], "The chat is from before March. The price is 20 cents now"],
["chat", "i think someone uses my account", "I have locked it. Please choose a new password with the link I sent to jo.sample@mail.example, and call 555 0142 if", ["cut-off", "personal"], "An address and a phone number, and the reply stops after \"if\""],
["chat", "do i need the app", "Yes, a ride starts and ends in the app. There is no card reader at the station."],
["chat", "the light is red", "Let me ask a colleague, one moment.", ["no-answer"], "Promises to ask. The answer never comes"],
["chat", "can my friend use my account", "Please do not share it. You pay for every ride on your account, also for damage."],
["chat", "is the pass valid at night", "Yes, a day pass runs until midnight of the day you bought it."],
["chat", "hello?", "Hello! How can I help you today?"],
["chat", "do you have ebikes", "No motors on our bikes, but three gears help on the hills."],
["chat", "can i cancel the day pass", "Yes, if you have not started a ride with it. Open the app and go to: 1.", ["cut-off"], "A list of steps that stops at the number 1"],
["chat", "bike left at a tree, bad?", "It is outside a station, so it costs 10 euros. Move it today and I will take the charge back."],
["chat", "how old for riding", "You have to be 16 or older."],
["chat", "what if i lose my phone on a ride", "Call the phone line between 7:00 and 22:00. We end the ride for you when the bike is in a slot."],
["chat", "are the slots free at central station", "Thank you for your patience. Is there anything else I can do for you?", ["no-answer"], "A closing phrase, not an answer"],
["chat", "can i book for tomorrow 8am", "Not for tomorrow. You can reserve a bike at 7:50 and it is held until 8:00."],
["chat", "do you do company accounts", "Yes, from five riders. Write to us with the name of the company and we send you", ["cut-off"], "Stops in the middle of a sentence"],
["chat", "the invoice is missing", "Dear Mr Placeholder of 12 Sample Street, your invoice over 41.80 euros is attached.", ["personal"], "Name, home address and amount of one customer"],
["chat", "what if it snows", "We close the stations when the streets are icy. The app shows it on the map."],
["chat", "how long can one ride be", "There is no limit, and the minutes keep counting. With the day pass, each ride may take 45 minutes."],
["chat", "price for 1 hour?", "Riding costs 15 cents a minute, so an hour is 10 euros with the start.", ["old-price"], "Uses 15 cents. With 20 it is 13 euros"],
["chat", "can i use the bike for deliveries", "I will forward your question to the right team.", ["no-answer"], "Hands the question on. The answer never comes"],
["chat", "code on the bike is scratched", "Type the number under the code into the app. It has five digits."],
["chat", "is parking at the park ok", "Only in a slot of a station. Anywhere else costs 10 euros."],
["chat", "can i get a receipt for all rides in may", "Yes. Choose the month under My rides and press Export."],
["chat", "do i pay when the bike breaks", "No. End the ride, report the damage and we take the whole ride off your bill."],
["chat", "are you open on sunday", "The front wheel goes into the slot first, then wait for the green light.", ["wrong-question"], "Asked about Sunday, answered about the slot"],
["chat", "my ride shows 0 minutes", "Then nothing was charged except the start. I have sent you the 1 euro back."],
["chat", "how do i turn off emails", "Open Settings, then Messages, and switch off News. You still get your invoices, because", ["cut-off"], "Stops after \"because\""],
["forum", "Anyone else hear a click when the bike locks?", "Yes, that is the lock closing. No click means the ride is still running"],
["forum", "Is the day pass worth it?", "For me it is. Three rides of 20 minutes would be 15 euros, the pass is 12."],
["forum", "Bluetooth keeps failing", "Turn it off and on.<br><br>Then scan again.&nbsp;Worked for me.", ["leftovers"], "HTML tags in the text"],
["forum", "Can I ride with a trailer?", "same here, would like to know", ["no-answer"], "Another reader with the same question"],
["forum", "Longest ride you ever did?", "Two hours along the river. Cost me 25 euros, so take the pass and change bikes"],
["forum", "Do they check your age?", "No, nobody cares, my brother is 13 and rides every day.", ["wrong-fact"], "Riders must be 16 or older"],
["forum", "Where is the cheapest station?", "All stations cost the same. Riding costs 20 cents a minute everywhere."],
["forum", "Bike left outside, what happens?", "[quote=kai]left mine at the lake[/quote] 10 euros on the bill the next day.", ["leftovers"], "Forum code in the text"],
["forum", "Is there a trick for full stations?", "Reserve nothing, just look at the map before you ride. The one behind the library is mostly empty"],
["forum", "Refund after a month?", "Sure, they always pay, no matter how old the ride is.", ["wrong-fact"], "Refunds only within 14 days"],
["forum", "Why is my bike so slow?", "lol", ["no-answer"], "Says nothing"],
["forum", "Can I lock the bike at a cafe?", "Yes, press Pause. It locks, but you keep paying for the minutes."],
["forum", "Phone line on holidays?", "They pick up every day, I called at New Year around nine."],
["forum", "Which gear for hills?", "First gear, and change before the hill starts."],
["forum", "Seat too low for tall people?", "It goes up quite far. I am 1.95 m &amp; it works.<br>", ["leftovers"], "HTML in the text"],
["forum", "Any good routes?", "bump", ["no-answer"], "Says nothing"],
["forum", "How do I report a broken bike?", "In the app under Report. They picked mine up within a few hours"],
["forum", "Reserved bike, how long?", "You get 10 minutes, then it is free for others."],
["forum", "Two people on one bike?", "Works fine on the rack, I do it all the time.", ["wrong-fact"], "One rider per bike"],
["forum", "Is the basket strong?", "Mine held a crate of water, but steer slowly."],
["generated", "How do I end a ride correctly?", "Great question! Push the front wheel into a free slot and wait for the green light. Your ride has now ended."],
["generated", "What are the benefits of a day pass?", "Great question! For 12 euros you can take as many rides of up to 45 minutes as you like on one day."],
["generated", "Does Loopwheel offer child seats?", "Great question! Child seats can be booked in the app for 3 euros a day.", ["wrong-fact"], "There are no child seats"],
["generated", "How much does riding cost?", "Great question! Starting a ride is 1 euro, and riding costs 20 cents a minute."],
["generated", "What is your opinion on cycling?", "Great question! As an AI language model, I have no opinions, but cycling is good for your health.", ["ai-talk"], "A help desk does not say \"as an AI language model\""],
["generated", "What if I leave the bike at home?", "Great question! That is free, as long as others can see the bike from the street.", ["wrong-fact"], "A bike left outside a station costs 10 euros"],
["generated", "Can I get a helmet at the station?", "Great question! Helmets hang at every large station and are free.", ["wrong-fact"], "There are no helmets"],
["generated", "How long does a refund take?", "Great question! Ask within 14 days, and the money arrives within 5 working days."],
["generated", "What is the weather today?", "Great question! As an AI language model, I cannot see the weather. Please check a weather site.", ["ai-talk"], "The writer talks about being an AI"],
["generated", "Can I ride at 3 in the morning?", "Great question! Yes, but the phone line is closed until 6:00.", ["wrong-fact"], "The phone line opens at 7:00"]
]""")

ROWS = [{"id": f"r{n:03}", "source": row[0], "ask": row[1], "reply": row[2]} for n, row in enumerate(RAW, 1)]
TAGS = {f"r{n:03}": row[3] if len(row) > 3 else [] for n, row in enumerate(RAW, 1)}
NOTES = {f"r{n:03}": row[4] for n, row in enumerate(RAW, 1) if len(row) > 3}
SOURCES = ["saved", "chat", "forum", "generated"]


def bad_share(rows):
    """The share of these rows with at least one tag."""
    return sum(bool(TAGS[row["id"]]) for row in rows) / len(rows)


def words(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def next_words(rows, first, second):
    """A count model: which word follows these two words in the replies, and how often?"""
    counts = {}
    for row in rows:
        w = words(row["reply"])
        for a, b, c in zip(w, w[1:], w[2:]):
            if (a, b) == (first, second):
                counts[c] = counts.get(c, 0) + 1
    return counts
