"""Prompting 4: long documents. A position test, the source of the wrong answers, five layouts, a quote check.

Run:  python prompting-long-documents.py           no key needed, nothing is sent anywhere
      python prompting-long-documents.py --real    also sends 15 short requests to Claude or GPT, if a key
                                                   is set (ANTHROPIC_API_KEY or OPENAI_API_KEY; at most about
                                                   $0.01 at the prices of December 2026)

Needs only the Python standard library, and code/_lib/llm.py and code/_lib/long_runs.py
from this repository.

The idea: a model does not use every part of a long prompt equally. You find out how unequally
with a position test: fix the question and the other documents, move the one document that holds
the answer, and score each place.

What is real here. The replies in long_runs.py are RECORDINGS of two small open models on the
same 720 prompts, made on 2026-12-25 with greedy decoding: SmolLM2-135M-Instruct in a browser, and
SmolLM2-1.7B-Instruct on GitHub runners. This file computes every number from them. "Long" is 20
short notes, about 840 tokens. The small model fails the test, with 5 notes too, and the larger one
passes it flat. So neither recording shows a large model failing on a long input. The larger model's
layouts ran on three kinds of processor, so none of them is ranked above another.
Take the method from this file, not the numbers. It runs no model unless you
pass --real, and the makers of this course never ran it with a key, so it claims no result for
Claude or GPT.

The steps, as in the lesson:
  1. place the note with the answer at a chosen position
  2. recall at each position
  3. trace each reply to the note it was copied from
  4. check a quote in code
  5. two experiments: a shorter prompt, and the question moved
  6. what the tags did, the baselines, and the price step
  7. the same test on the larger model
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat
from long_runs import (BY_ID, CUT_17, IDS, LAYOUTS, MODEL, MODEL_17, POSITIONS, RUNS, RUNS_17, TOKENS_IN, has, ids_in,
                       others, quote_of, recorded_prompt, reply, shared, squash)

LAYOUT_KEYS = ["plain-20", "qfirst-20", "both-20", "tagged-20", "quotes-20"]


# ---- 1. place the note -------------------------------------------------------------------------------------

def place(gold, rest, position):
    """A new list: `rest`, with `gold` put in so that it is number `position`, counting from 1.

    Slices, not insert: the same `rest` is reused for every position, so it must not change.
    """
    return rest[:position - 1] + [gold] + rest[position - 1:]


# ---- 2. recall at each position ----------------------------------------------------------------------------

def recall(key, position, runs=RUNS):
    """How many of the 24 questions got a reply that contains the right answer."""
    return sum(has(BY_ID[qid]["answer"], reply(key, qid, position, runs)) for qid in IDS)


def quote_counts(runs):
    """For the quote-first layout: (replies with a quote tag, quotes found in the notes, quotes from the right note)."""
    tagged = real = gold = 0
    for qid in IDS:
        for position in POSITIONS["quotes-20"]:
            quote = quote_of(reply("quotes-20", qid, position, runs))
            found = find_quote(quote, ids_in("quotes-20", qid, position))
            tagged += quote is not None
            real += found is not None
            gold += found == qid
    return tagged, real, gold


# ---- 3. where a reply came from ----------------------------------------------------------------------------

def source_of(reply_text, ids):
    """The place (1 = first) of the note the reply copied most from, or None.

    One shared run of three words can be chance, so a note needs at least two.
    """
    best, most = None, 1
    for position, note_id in enumerate(ids, start=1):
        n = shared(reply_text, BY_ID[note_id]["text"])
        if n > most:                    # > and not >=: on a tie the earlier note stays
            best, most = position, n
    return best


def from_first(key, position):
    """How many of the 24 replies were copied from the first note in the prompt."""
    return sum(source_of(reply(key, q, position), ids_in(key, q, position)) == 1 for q in IDS)


# ---- 4. check a quote --------------------------------------------------------------------------------------

def find_quote(quote, ids):
    """The id of the note that contains the quote word for word, or None.

    This proves where the words came from. It does not prove that the answer follows from them.
    """
    if quote is None or len(squash(quote)) < 20:      # too short a quote proves nothing
        return None
    for note_id in ids:
        if squash(quote) in squash(BY_ID[note_id]["text"]):
            return note_id
    return None


# ---- 6. two small tools from Go deeper ---------------------------------------------------------------------

def spread(key):
    """Best place minus worst place. Small is good only when the level is good too."""
    counts = [recall(key, p) for p in POSITIONS[key]]
    return max(counts) - min(counts)


def request_cost(input_tokens, output_tokens):
    """Dollars for one request to Claude Haiku 5.5 at the prices listed on 2026-12-25.

    Past 100,000 prompt tokens the higher prices apply to the whole request, not to the excess.
    """
    if input_tokens > 100_000:
        price_in, price_out = 0.50, 2.50
    else:
        price_in, price_out = 0.10, 0.50
    return (input_tokens * price_in + output_tokens * price_out) / 1_000_000


def show(key):
    row = [recall(key, p) for p in POSITIONS[key]]
    print(f"  {key:10} " + " ".join(f"{n:>3}" for n in row) + f"   {sum(row):>3} of {24 * len(row)}   {LAYOUTS[key.split('-')[0]]}")
    return row


def real_run():
    """The same test on a real model: 3 questions x 5 places = 15 requests, never more."""
    questions = ["wifi", "admin", "vpn"]
    right = {position: 0 for position in [1, 5, 10, 15, 20]}
    answered_by = "nobody"
    for qid in questions:
        for position in right:
            try:
                r = chat([{"role": "user", "content": recorded_prompt("plain", qid, 20, position)}])
                answered_by = r["model"]
                right[position] += has(BY_ID[qid]["answer"], r["text"])
            except LLMError as e:           # a failed call is a wrong answer, not a crash
                print("  failed:", e.kind)
    print("  answered by:", answered_by)
    for position, n in right.items():
        print(f"  note in place {position:2}: {n} of {len(questions)}")


def main():
    print(f"Recording: {MODEL['name']}, {MODEL['weights']} weights, {MODEL['recorded']}, greedy.\n")

    print("1. Place the note")
    rest = others("admin")[:4]
    for position in [1, 3, 5]:
        print("  ", position, place("admin", rest, position))
    assert place("g", ["a", "b", "c"], 1) == ["g", "a", "b", "c"] and place("g", ["a", "b", "c"], 4) == ["a", "b", "c", "g"]
    assert place("admin", others("admin")[:19], 20) == ids_in("plain-20", "admin", 20)

    print("\n2. Recall at each place (20 notes, then the question)")
    for position in POSITIONS["plain-20"]:
        n = recall("plain-20", position)
        print(f"   note in place {position:2}: {n:2} of 24  {'#' * n}")
    assert [recall("plain-20", p) for p in POSITIONS["plain-20"]] == [15, 10, 4, 3, 1]

    print("\n3. Where the replies came from")
    for position in POSITIONS["plain-20"]:
        print(f"   note in place {position:2}: {from_first('plain-20', position):2} of 24 copied from the FIRST note")
    assert [from_first("plain-20", p) for p in POSITIONS["plain-20"]] == [17, 7, 10, 15, 19]

    print("\n4. Check a quote")
    ids = ids_in("quotes-20", "admin", 1)
    assert find_quote("An idle admin session is signed out after 15 minutes.", ids) == "admin"
    assert find_quote("Admin sessions are signed out after 15 idle minutes.", ids) is None      # reworded: not a quote
    real = sum(find_quote(quote_of(reply("quotes-20", q, p)), ids_in("quotes-20", q, p)) is not None
               for q in IDS for p in POSITIONS["quotes-20"])
    print(f"   {real} of 120 replies hold a quote that is really in the notes")
    print("   what the model wrote instead:", repr(reply("quotes-20", "admin", 1)[:60]))
    assert real == 0

    print("\n5a. A shorter prompt: 5 notes instead of 20")
    for key in ["plain-20", "plain-5"]:
        print(f"   {key}: {TOKENS_IN[key][0]} to {TOKENS_IN[key][1]} tokens a prompt;",
              "right:", [recall(key, p) for p in POSITIONS[key]],
              "from the first note:", [from_first(key, p) for p in POSITIONS[key]])
    assert [recall("plain-5", p) for p in POSITIONS["plain-5"]] == [15, 6, 4]      # shorter did not fix it
    assert from_first("plain-5", 5) == 16

    print("\n5b. Move the question")
    print("   places:      1   5  10  15  20")
    assert show("plain-20") == [15, 10, 4, 3, 1]
    assert show("qfirst-20") == [15, 10, 9, 6, 9]
    assert show("both-20") == [19, 15, 13, 13, 15]
    # Did the question on top stop the copying of the first note? At place 1 the first note is the right one.
    for key in ["qfirst-20", "both-20"]:
        print(f"   {key}: copied from the first note", [from_first(key, p) for p in POSITIONS[key]])
    assert [from_first("both-20", p) for p in POSITIONS["both-20"]] == [13, 0, 0, 0, 1]
    assert [from_first("qfirst-20", p) for p in POSITIONS["qfirst-20"]] == [13, 1, 2, 1, 2]
    # Question first and not repeated has a failure of its own: the reply copies the question.
    echo = [sum(reply("qfirst-20", q, p).startswith("Question") for q in IDS) for p in POSITIONS["qfirst-20"]]
    print("   qfirst-20: replies that begin by copying the question", echo)
    assert echo == [5, 8, 7, 6, 8]

    print("\n6. Tags, baselines, spread, price")
    assert show("tagged-20") == [6, 5, 4, 5, 3]
    assert show("quotes-20") == [6, 1, 1, 1, 3]
    for key in ["tagged-20", "quotes-20"]:
        tags = sum(reply(key, q, p).startswith("<document index=") for q in IDS for p in POSITIONS[key])
        print(f"   {key}: {tags} of 120 replies start with a document tag")
    print("   no notes at all:", recall("closed", 1), "of 24.  The right note alone:", recall("oracle", 1), "of 24")
    assert (recall("closed", 1), recall("oracle", 1)) == (0, 20)
    # The right note alone is a reference point, not a ceiling: each question it misses is answered
    # right in at least one prompt with 20 notes.
    missed = [q for q in IDS if not has(BY_ID[q]["answer"], reply("oracle", q, 1))]
    assert missed == ["oncall", "logs", "reviews", "cdn"]
    for q in missed:
        assert any(has(BY_ID[q]["answer"], reply(key, q, p)) for key in LAYOUT_KEYS for p in POSITIONS[key]), q
    assert all(has("Skyrelay", reply("both-20", "cdn", p)) for p in POSITIONS["both-20"])
    assert max(recall(key, p) for key in LAYOUT_KEYS for p in POSITIONS[key]) == 19      # the best single cell
    print("   spread (best place minus worst):", {key: spread(key) for key in LAYOUT_KEYS})
    assert [spread(key) for key in LAYOUT_KEYS] == [14, 9, 6, 3, 5]
    for tokens in [100_000, 100_001]:
        print(f"   {tokens} tokens in, 500 out on Claude Haiku 5.5: ${request_cost(tokens, 500):.5f}")
    assert abs(request_cost(100_000, 0) - 0.01) < 1e-9 and abs(request_cost(150_000, 0) - 0.075) < 1e-9

    print(f"\n7. The second recording: {MODEL_17['name']}, {MODEL_17['weights']} weights, {MODEL_17['machine']}")
    print("   A different machine from the first recording: only large gaps between the two mean anything.")
    print("   These rows ran on three kinds of processor, and 6 or fewer of 120 is no difference: do not rank them.")
    totals = {}
    for key in ["plain-20", "plain-5"] + LAYOUT_KEYS[1:]:
        row = [recall(key, p, RUNS_17) for p in POSITIONS[key]]
        totals[key] = sum(row)
        cut = sum(k == key for k, q, p in CUT_17)
        print(f"   {key:10} {row}  {sum(row)} of {24 * len(row)}" + (f"  ({cut} replies cut by the token limit)" if cut else ""))
    assert [recall("plain-20", p, RUNS_17) for p in POSITIONS["plain-20"]] == [23, 24, 24, 23, 23]      # flat: no place effect
    assert totals == {"plain-20": 117, "plain-5": 72, "qfirst-20": 114, "both-20": 119, "tagged-20": 120, "quotes-20": 115}
    assert max(totals[k] for k in LAYOUT_KEYS) - min(totals[k] for k in LAYOUT_KEYS) <= 6            # no difference we can claim
    assert (recall("closed", 1, RUNS_17), recall("oracle", 1, RUNS_17)) == (0, 23)
    print("   quote-first, (with a quote tag, found in the notes, from the right note):",
          "small", quote_counts(RUNS), "larger", quote_counts(RUNS_17))
    assert quote_counts(RUNS) == (0, 0, 0) and quote_counts(RUNS_17) == (37, 18, 16)
    # The larger model's 83 replies without a quote tag: 76 answer directly, 7 begin a new document.
    untagged = [reply("quotes-20", q, p, RUNS_17) for q in IDS for p in POSITIONS["quotes-20"]
                if quote_of(reply("quotes-20", q, p, RUNS_17)) is None]
    assert (len(untagged), sum(r.startswith("<document") for r in untagged)) == (83, 7)
    # Its 19 quotes that are not in the notes: 7 are under 20 characters, 12 are reworded.
    lost = [quote_of(reply("quotes-20", q, p, RUNS_17)) for q in IDS for p in POSITIONS["quotes-20"]
            if quote_of(reply("quotes-20", q, p, RUNS_17)) is not None
            and find_quote(quote_of(reply("quotes-20", q, p, RUNS_17)), ids_in("quotes-20", q, p)) is None]
    assert (len(lost), sum(len(squash(x)) < 20 for x in lost)) == (19, 7)
    # A real quote from the wrong note, followed by an answer that is scored right and is false.
    bad = reply("quotes-20", "logs", 10, RUNS_17)
    assert find_quote(quote_of(bad), ids_in("quotes-20", "logs", 10)) == "status" and has("35", bad)
    print("   a real quote from the wrong note:", repr(bad[-66:]))

    if "--real" in sys.argv:
        print("\n8. The same test on a real model (the stand-in answers if no key is set)")
        real_run()
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
