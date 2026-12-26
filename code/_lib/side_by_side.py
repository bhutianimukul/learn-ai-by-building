"""Supplied, working version of what the lesson 9-rag/keyword-vs-semantic builds: which of two searches wins a question.

Standard library only. A ranking is a list of document ids, best first.

    place(ranking, answers)              # position of the first right document, or NOT_FOUND
    winner(words_place, meaning_place)   # "words", "meaning" or "tie"
    tally(rows)                          # {"words": 5, "meaning": 10, "tie": 15}, rows of (id, words place, meaning place)

SMALL_WORDS  a list of common English words, ours, in the style of a search engine's stop word list
REPORTS      the same two searches on another collection: 60 questions about four invented reports, cut into 96 pieces.
             One row per question: (id, words place, meaning place, question). The places were computed by
             code/9-rag/keyword-vs-semantic.py from recordings/context-embeddings.out.json (all-MiniLM-L6-v2), and that
             script checks every row again. The questions are those of context_lines.py, every piece has its title and
             heading in front. Ids: n = names the company, r = another report has a similar fact, p = uses the words
             of the piece.
"""
NOT_FOUND = 999


def place(ranking, answers):
    return next((position for position, doc_id in enumerate(ranking, start=1) if doc_id in answers), NOT_FOUND)


def winner(words_place, meaning_place):
    if words_place == meaning_place:
        return "tie"
    return "words" if words_place < meaning_place else "meaning"


def tally(rows):
    counts = {"words": 0, "meaning": 0, "tie": 0}
    for row in rows:
        counts[winner(row[1], row[2])] += 1
    return counts


SMALL_WORDS = set("""
a about after all am an and any are as at be been but by can could did do does for from had has have he her his how i if
in into is it its me my no not of off on once one or our out she should so some than that the their them then there these
they this to too up us was we were what when where which who why will with would you your must get
""".split())

REPORTS = [
    ("pn1", 4, 2, "How much money did Lantern Tickets have to give back?"),
    ("pn2", 2, 1, "How many messages did the support desk get after the Lantern Tickets outage?"),
    ("pn3", 3, 1, "How many pallets does Copperleaf Tea store?"),
    ("pn4", 1, 1, "How many people at the tea warehouse will retire?"),
    ("pn5", 1, 2, "How much extra were staff at Fennel and Rye paid for an evening shift?"),
    ("pn6", 1, 7, "Which product sold best in the evening at Fennel and Rye?"),
    ("pn7", 1, 2, "How many members of the Wexcombe library have no email address on file?"),
    ("pn8", 2, 11, "What do people complain about most on the website of the Wexcombe library?"),
    ("pr1", 1, 3, "How many Lantern Tickets customers were charged without a ticket, by the final count?"),
    ("pr2", 2, 3, "Who has a task to finish after the ticket shop outage, and by when?"),
    ("pr3", 4, 2, "What is the approved budget for the move of the tea warehouse?"),
    ("pr4", 2, 1, "When does the next report about the tea warehouse come?"),
    ("pr5", 5, 4, "By how much did sales really rise in the Fennel and Rye trial?"),
    ("pr6", 2, 2, "When does the management of Fennel and Rye decide?"),
    ("pr7", 4, 1, "How many books are missing at the Wexcombe library, by the latest count?"),
    ("pr8", 1, 4, "When does the council meet about the Wexcombe library?"),
    ("pp1", 1, 14, "Which change was released on 12 May?"),
    ("pp2", 1, 1, "When did the pizza order arrive?"),
    ("pp3", 1, 1, "Why does mint need its own closed room?"),
    ("pp4", 1, 1, "Can the old bell come with us?"),
    ("pp5", 1, 1, "Why was coffee not sold in the evening?"),
    ("pp6", 1, 1, "What is the prize for the first person who finds another mistake?"),
    ("pp7", 1, 1, "Why was the voice of the machine made slower?"),
    ("pp8", 1, 1, "When did the heating in the main building fail?"),
    ("hn1", 1, 1, "How many database connections did the ticket shop allow?"),
    ("hn2", 1, 3, "When did the bank tell Lantern Tickets that its own systems were fine?"),
    ("hn3", 1, 2, "Why did the tests at Lantern Tickets not show the problem?"),
    ("hn4", 2, 2, "On which weekend does Copperleaf Tea move?"),
    ("hn5", 1, 1, "What did the fire department want changed at the new tea warehouse?"),
    ("hn6", 1, 1, "How long is the training for staff of the tea warehouse?"),
    ("hn7", 2, 9, "What did one evening of late opening cost a Fennel and Rye shop?"),
    ("hn8", 1, 3, "How many customers does a Fennel and Rye bakery need before an evening pays for itself?"),
    ("hn9", 1, 2, "Which rule did Fennel and Rye make after the theft?"),
    ("hn10", 5, 1, "How much money did the Wexcombe library keep back from its supplier?"),
    ("hn11", 1, 1, "What share of loans at the Wexcombe library goes through a machine?"),
    ("hn12", 35, 3, "For how long can you borrow a book in Wexcombe?"),
    ("hr1", 2, 2, "When are the decisions about the ticket shop outage reviewed again?"),
    ("hr2", 2, 2, "By what date do customers of Lantern Tickets have their money back?"),
    ("hr3", 3, 5, "Which idea did Lantern Tickets reject for now?"),
    ("hr4", 1, 1, "Who leads the tea warehouse project?"),
    ("hr5", 5, 3, "When does the board of Copperleaf Tea meet to decide?"),
    ("hr6", 2, 5, "What does each week of delay cost the tea warehouse?"),
    ("hr7", 4, 2, "How much would Fennel and Rye lose by opening every bakery late?"),
    ("hr8", 5, 4, "When does Fennel and Rye prepare its next trial?"),
    ("hr9", 14, 16, "What was wrong in the first report of Fennel and Rye?"),
    ("hr10", 5, 6, "When is the next report about the Wexcombe library due?"),
    ("hr11", 1, 2, "Until when can the Wexcombe library leave its contract for free?"),
    ("hr12", 1, 1, "What would the end of fines for children cost the Wexcombe library?"),
    ("hp1", 1, 52, "What did the two local newspapers write about?"),
    ("hp2", 1, 1, "How many minutes did the rollback itself take?"),
    ("hp3", 1, 1, "Why was the load test switched off in March?"),
    ("hp4", 1, 3, "At what time does the first bus reach Northgate?"),
    ("hp5", 1, 1, "Why does the loading ramp need a deeper foundation?"),
    ("hp6", 1, 1, "Which building had a leaking roof?"),
    ("hp7", 1, 4, "How much did the amount of bread thrown away fall?"),
    ("hp8", 1, 1, "Why will the ovens need their service earlier?"),
    ("hp9", 1, 1, "After what time did cake hardly sell at all?"),
    ("hp10", 1, 1, "How many problems did the two blind members find?"),
    ("hp11", 1, 2, "What was decided about snacks in the reading room?"),
    ("hp12", 1, 1, "Why were old loans from before 2010 not moved?"),
]
