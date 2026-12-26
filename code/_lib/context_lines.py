"""The pieces, the questions, the prompts and the score of the lesson 9-rag/contextual-retrieval.

Load handbook_long.py (for by_sentence) and long_reports.py (for REPORTS) before this file: pieces are cut from the
four invented reports of long_reports.py, a ticket shop, a tea warehouse, a chain of bakeries and a town library.

CUTS       {piece id: {"report", "title", "heading", "text"}}, 96 pieces of whole sentences, at most 60 words, never
           across two parts of a report. "move5.1" is part 5 of the report "move", second piece.
CLAIMS     60 questions: id, split, kind, text, evidence. One exact piece of text settles each question, and exactly
           one piece holds it.
           split "practice" (24) is for choosing, split "held" (36) for the numbers we report.
           kind "named":  the question names the company or the project, and the piece that answers does not
           kind "rival":  the same, and another report has a fact of the same sort (a meeting, a correction, a cost)
           kind "plain":  the question uses the words of the piece and names nobody. Context should not help here, and
                          it can hurt
           We wrote the questions, the labels, the prompts and the score on 2026-12-26, before any search or model was
           run on them.
HOME       {question id: the id of the piece that answers it}

ask_whole(piece id)      the prompt that Anthropic published for contextual retrieval: the whole report and the piece
ask_outline(piece id)    a cheaper prompt of ours: the title, the opening sentence and the headings, and the piece
read_context(reply)      the reply on one line. Nothing is repaired: a bad line is part of the result
with_title(piece id)     the piece with its title and heading in front. No model is needed for this
with_line(id, line)      the piece with a generated line in front
failed(rankings, k)      the ids of the questions whose piece is not among the first k
new_numbers(line, id)    numbers in a line that its report does not contain: a sign of an invented fact

A ranking is a list of piece ids, best first. The block between the r-quotes is plain JSON. Standard library only.
"""
import json
import re

CUTS = {}
for _r in REPORTS:
    for _n, _part in enumerate(_r["parts"], 1):
        for _m, _text in enumerate(by_sentence(_part, 60)):
            CUTS[f"{_r['id']}{_n}.{_m}"] = {"report": _r["id"], "title": _r["title"],
                                            "heading": _part.split("\n")[0], "text": _text}

CLAIMS = json.loads(r"""
[
{"id": "pn1", "split": "practice", "kind": "named", "text": "How much money did Lantern Tickets have to give back?", "evidence": "The total amount is 27,400 euros"},
{"id": "pn2", "split": "practice", "kind": "named", "text": "How many messages did the support desk get after the Lantern Tickets outage?", "evidence": "received 640 messages during the day"},
{"id": "pn3", "split": "practice", "kind": "named", "text": "How many pallets does Copperleaf Tea store?", "evidence": "We hold about 900 pallets"},
{"id": "pn4", "split": "practice", "kind": "named", "text": "How many people at the tea warehouse will retire?", "evidence": "Two people will retire in the summer"},
{"id": "pn5", "split": "practice", "kind": "named", "text": "How much extra were staff at Fennel and Rye paid for an evening shift?", "evidence": "was paid 20 percent more"},
{"id": "pn6", "split": "practice", "kind": "named", "text": "Which product sold best in the evening at Fennel and Rye?", "evidence": "The most popular product was the small sourdough"},
{"id": "pn7", "split": "practice", "kind": "named", "text": "How many members of the Wexcombe library have no email address on file?", "evidence": "1,150 members had no email address"},
{"id": "pn8", "split": "practice", "kind": "named", "text": "What do people complain about most on the website of the Wexcombe library?", "evidence": "Searching is the most common complaint"},
{"id": "pr1", "split": "practice", "kind": "rival", "text": "How many Lantern Tickets customers were charged without a ticket, by the final count?", "evidence": "is 318, not 210"},
{"id": "pr2", "split": "practice", "kind": "rival", "text": "Who has a task to finish after the ticket shop outage, and by when?", "evidence": "Ravi owns this and will finish it by 5 June"},
{"id": "pr3", "split": "practice", "kind": "rival", "text": "What is the approved budget for the move of the tea warehouse?", "evidence": "a new total of 236,000 euros"},
{"id": "pr4", "split": "practice", "kind": "rival", "text": "When does the next report about the tea warehouse come?", "evidence": "The next report follows in September"},
{"id": "pr5", "split": "practice", "kind": "rival", "text": "By how much did sales really rise in the Fennel and Rye trial?", "evidence": "rose by 12 percent"},
{"id": "pr6", "split": "practice", "kind": "rival", "text": "When does the management of Fennel and Rye decide?", "evidence": "decides about this advice on 12 May"},
{"id": "pr7", "split": "practice", "kind": "rival", "text": "How many books are missing at the Wexcombe library, by the latest count?", "evidence": "is 4,100, and not 2,300"},
{"id": "pr8", "split": "practice", "kind": "rival", "text": "When does the council meet about the Wexcombe library?", "evidence": "at its meeting on 14 July"},
{"id": "pp1", "split": "practice", "kind": "plain", "text": "Which change was released on 12 May?", "evidence": "On 12 May a change was released"},
{"id": "pp2", "split": "practice", "kind": "plain", "text": "When did the pizza order arrive?", "evidence": "A pizza order arrived at 12:30"},
{"id": "pp3", "split": "practice", "kind": "plain", "text": "Why does mint need its own closed room?", "evidence": "needs its own closed room"},
{"id": "pp4", "split": "practice", "kind": "plain", "text": "Can the old bell come with us?", "evidence": "One person asked if the old bell can come with us"},
{"id": "pp5", "split": "practice", "kind": "plain", "text": "Why was coffee not sold in the evening?", "evidence": "Coffee was not sold in the evening"},
{"id": "pp6", "split": "practice", "kind": "plain", "text": "What is the prize for the first person who finds another mistake?", "evidence": "a prize of one cake"},
{"id": "pp7", "split": "practice", "kind": "plain", "text": "Why was the voice of the machine made slower?", "evidence": "it has been made a little slower"},
{"id": "pp8", "split": "practice", "kind": "plain", "text": "When did the heating in the main building fail?", "evidence": "The heating in the main building failed"},

{"id": "hn1", "split": "held", "kind": "named", "text": "How many database connections did the ticket shop allow?", "evidence": "That number was 40"},
{"id": "hn2", "split": "held", "kind": "named", "text": "When did the bank tell Lantern Tickets that its own systems were fine?", "evidence": "The bank confirmed at 10:40"},
{"id": "hn3", "split": "held", "kind": "named", "text": "Why did the tests at Lantern Tickets not show the problem?", "evidence": "The tests use a fake bank that answers at once"},
{"id": "hn4", "split": "held", "kind": "named", "text": "On which weekend does Copperleaf Tea move?", "evidence": "The move is planned for the weekend of 29 August"},
{"id": "hn5", "split": "held", "kind": "named", "text": "What did the fire department want changed at the new tea warehouse?", "evidence": "a second emergency exit on the east side"},
{"id": "hn6", "split": "held", "kind": "named", "text": "How long is the training for staff of the tea warehouse?", "evidence": "Training on the new packing line takes one day"},
{"id": "hn7", "split": "held", "kind": "named", "text": "What did one evening of late opening cost a Fennel and Rye shop?", "evidence": "one evening cost 310 euros in each shop"},
{"id": "hn8", "split": "held", "kind": "named", "text": "How many customers does a Fennel and Rye bakery need before an evening pays for itself?", "evidence": "about 95 customers"},
{"id": "hn9", "split": "held", "kind": "named", "text": "Which rule did Fennel and Rye make after the theft?", "evidence": "nobody closes a shop alone any more"},
{"id": "hn10", "split": "held", "kind": "named", "text": "How much money did the Wexcombe library keep back from its supplier?", "evidence": "kept back 8,000 euros"},
{"id": "hn11", "split": "held", "kind": "named", "text": "What share of loans at the Wexcombe library goes through a machine?", "evidence": "82 percent of all loans"},
{"id": "hn12", "split": "held", "kind": "named", "text": "For how long can you borrow a book in Wexcombe?", "evidence": "stays at three weeks"},
{"id": "hr1", "split": "held", "kind": "rival", "text": "When are the decisions about the ticket shop outage reviewed again?", "evidence": "The next review of these points is planned"},
{"id": "hr2", "split": "held", "kind": "rival", "text": "By what date do customers of Lantern Tickets have their money back?", "evidence": "will get their money back by 22 May"},
{"id": "hr3", "split": "held", "kind": "rival", "text": "Which idea did Lantern Tickets reject for now?", "evidence": "An idea to move to another database was discussed and rejected"},
{"id": "hr4", "split": "held", "kind": "rival", "text": "Who leads the tea warehouse project?", "evidence": "He leads the project and is the person to call"},
{"id": "hr5", "split": "held", "kind": "rival", "text": "When does the board of Copperleaf Tea meet to decide?", "evidence": "two decisions at its meeting on 2 July"},
{"id": "hr6", "split": "held", "kind": "rival", "text": "What does each week of delay cost the tea warehouse?", "evidence": "at 9,000 euros a week"},
{"id": "hr7", "split": "held", "kind": "rival", "text": "How much would Fennel and Rye lose by opening every bakery late?", "evidence": "would lose about 5,500 euros a month"},
{"id": "hr8", "split": "held", "kind": "rival", "text": "When does Fennel and Rye prepare its next trial?", "evidence": "In September we choose two new places for a second trial"},
{"id": "hr9", "split": "held", "kind": "rival", "text": "What was wrong in the first report of Fennel and Rye?", "evidence": "the gift cards of one shop had been counted twice"},
{"id": "hr10", "split": "held", "kind": "rival", "text": "When is the next report about the Wexcombe library due?", "evidence": "The next report comes in January"},
{"id": "hr11", "split": "held", "kind": "rival", "text": "Until when can the Wexcombe library leave its contract for free?", "evidence": "can be ended without cost until 31 October"},
{"id": "hr12", "split": "held", "kind": "rival", "text": "What would the end of fines for children cost the Wexcombe library?", "evidence": "This would cost about 3,400 euros a year"},
{"id": "hp1", "split": "held", "kind": "plain", "text": "What did the two local newspapers write about?", "evidence": "Two local newspapers wrote about the problem"},
{"id": "hp2", "split": "held", "kind": "plain", "text": "How many minutes did the rollback itself take?", "evidence": "The rollback itself took only six minutes"},
{"id": "hp3", "split": "held", "kind": "plain", "text": "Why was the load test switched off in March?", "evidence": "had been switched off in March because it was slow"},
{"id": "hp4", "split": "held", "kind": "plain", "text": "At what time does the first bus reach Northgate?", "evidence": "the first bus reaches Northgate at 6:15"},
{"id": "hp5", "split": "held", "kind": "plain", "text": "Why does the loading ramp need a deeper foundation?", "evidence": "the ramp needs a deeper foundation"},
{"id": "hp6", "split": "held", "kind": "plain", "text": "Which building had a leaking roof?", "evidence": "a leaking roof"},
{"id": "hp7", "split": "held", "kind": "plain", "text": "How much did the amount of bread thrown away fall?", "evidence": "thrown away fell by a quarter"},
{"id": "hp8", "split": "held", "kind": "plain", "text": "Why will the ovens need their service earlier?", "evidence": "the ovens will need their service earlier"},
{"id": "hp9", "split": "held", "kind": "plain", "text": "After what time did cake hardly sell at all?", "evidence": "Cake hardly sold at all after 18:00"},
{"id": "hp10", "split": "held", "kind": "plain", "text": "How many problems did the two blind members find?", "evidence": "found eleven problems"},
{"id": "hp11", "split": "held", "kind": "plain", "text": "What was decided about snacks in the reading room?", "evidence": "A proposal to allow snacks in the reading room"},
{"id": "hp12", "split": "held", "kind": "plain", "text": "Why were old loans from before 2010 not moved?", "evidence": "Old loans from before 2010 were not moved"}
]
""")

HOME = {}
for _q in CLAIMS:
    _found = [i for i, cut in CUTS.items() if _q["evidence"] in cut["text"]]
    assert len(_found) == 1, (_q["id"], _found)
    HOME[_q["id"]] = _found[0]


def claims(split, kind=None):
    return [q for q in CLAIMS if q["split"] == split and kind in (None, q["kind"])]


def whole_report(report_id):
    report = next(r for r in REPORTS if r["id"] == report_id)
    return "\n\n".join([report["title"], *report["parts"]])


SITUATE = ("Please give a short succinct context to situate this chunk within the overall document for the purposes of "
           "improving search retrieval of the chunk. Answer only with the succinct context and nothing else.")


def ask_whole(piece_id):
    cut = CUTS[piece_id]
    return [{"role": "user", "content": f"<document>\n{whole_report(cut['report'])}\n</document>\n"
             "Here is the chunk we want to situate within the whole document\n"
             f"<chunk>\n{cut['text']}\n</chunk>\n{SITUATE}"}]


def outline(report_id):
    """The title, the opening sentence and the headings: all that ask_outline knows about the rest of the report."""
    report = next(r for r in REPORTS if r["id"] == report_id)
    opening = report["parts"][0].split("\n", 1)[1].split(". ")[0] + "."
    return "\n".join([report["title"], opening, *(part.split("\n")[0] for part in report["parts"])])


def ask_outline(piece_id):
    cut = CUTS[piece_id]
    return [{"role": "user", "content": f"<outline>\n{outline(cut['report'])}\n</outline>\n"
             f"Here is a chunk from the part \"{cut['heading']}\" of this document\n"
             f"<chunk>\n{cut['text']}\n</chunk>\n"
             "Write one sentence that says which organisation and which project this chunk is about, and what it tells "
             "about them. Answer only with that sentence and nothing else."}]


def read_context(reply):
    return " ".join(reply.split())


def with_title(piece_id):
    cut = CUTS[piece_id]
    head = [cut["title"]] + ([] if cut["text"].startswith(cut["heading"]) else [cut["heading"]])
    return "\n".join([*head, cut["text"]])


def with_line(piece_id, line):
    return f"{line}\n{CUTS[piece_id]['text']}"


def failed(rankings, k):
    """rankings: {question id: [piece ids, best first]}. One piece answers each question, so this is 1 - recall@k."""
    return [q for q, ranking in rankings.items() if HOME[q] not in ranking[:k]]


NUMBER = re.compile(r"\d+(?:[.,:]\d+)*")


def new_numbers(line, piece_id):
    known = set(NUMBER.findall(whole_report(CUTS[piece_id]["report"])))
    return [n for n in NUMBER.findall(line) if n not in known]
