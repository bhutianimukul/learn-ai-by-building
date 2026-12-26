"""Citations: read them, check that they exist, check that they support the sentence, or let code add them.

    python code/9-rag/citations.py

The replies are recorded (code/_lib/cited_runs.py). The checker is code/_lib/cite_check.py. Standard library only.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bm25 import build_index, search  # noqa: E402
from cite_check import check_answer, cite_or_reject, key_words, read_citations, support, supports  # noqa: E402
from cited_runs import ASKED, HELD_OUT, PRACTICE, is_refusal, is_right, reply_of  # noqa: E402
from handbook import TEXTS  # noqa: E402

INDEX = build_index(TEXTS)
WRITTEN = ("A pickup code works for 72 hours after delivery. [code-expired] An agent can extend it twice, by 48 hours. "
           "[code-expired] The customer pays nothing for this. [pricing-policy] Never read a code out over the phone.")


def given_for(question):
    """{id: text} of the two documents that were in the prompt."""
    return {doc: TEXTS[doc] for doc, _ in search(question, INDEX)[:2]}


def near(claim, source, window, enough=0.65):
    """Like supports(), but the evidence must stand in `window` sentences in a row."""
    sentences = re.split(r"(?<=[.!?])\s+", source)
    return any(supports(claim, " ".join(sentences[i:i + window]), enough) for i in range(max(1, len(sentences) - window + 1)))


def find_quote(quote, source):
    """(start, end) of the quote in the source, end not included, or None. White space may differ, nothing else."""
    words = quote.split()
    hit = re.search(r"\s+".join(map(re.escape, words)), source) if words else None
    return hit.span() if hit else None


def precision_and_recall(rows):
    cited = [r for r in rows if r["ids"]]
    good = sum(r["verdict"] == "ok" for r in rows)
    return good / len(cited) if cited else 0.0, good / len(rows)


def accepted(questions, test):
    """(right replies that pass, right replies, wrong replies that pass, wrong replies), for the replies without a rule."""
    n = [0, 0, 0, 0]
    for q in questions:
        reply = reply_of("norule", q["id"])
        at = 0 if is_right(q, reply) else 2
        n[at] += bool(test(reply, given_for(q["text"])))
        n[at + 1] += 1
    return tuple(n)


def main():
    print("1. THE MODEL WAS ASKED FOR IDS IN SQUARE BRACKETS")
    replies = [reply_of("cite", q["id"]) for q in ASKED]
    answers = [r for r in replies if not is_refusal(r)]
    cited = [r for r in answers if any(ids for _, ids in read_citations(r))]
    print(f"   {len(replies)} replies, {len(answers)} answers, {len(cited)} with a citation")
    assert (len(replies), len(answers), len(cited)) == (36, 7, 0)

    print("\n2. AN ANSWER THAT WE WROTE, CHECKED")
    given = given_for("How long does a pickup code work, and can it be extended?")
    print("   in the prompt:", list(given))
    rows = check_answer(WRITTEN, given)
    for r in rows:
        print(f"   {r['verdict']:14} {r['ids']}  {r['claim']}")
    assert [r["verdict"] for r in rows] == ["ok", "not supported", "unknown id", "no citation"]
    print("   precision {:.2f}, recall {:.2f}".format(*precision_and_recall(rows)))

    print("\n3. CODE ADDS THE CITATION, OR REJECTS THE ANSWER")
    for name, questions, want in (("practice", PRACTICE, (8, 8, 3, 10)), ("held out", HELD_OUT, (7, 8, 3, 10))):
        got = accepted(questions, cite_or_reject)
        print(f"   {name}: {got[0]} of {got[1]} right replies pass, {got[2]} of {got[3]} wrong ones pass")
        assert got == want
    for q in PRACTICE + HELD_OUT:
        reply = reply_of("norule", q["id"])
        out = cite_or_reject(reply, given_for(q["text"]))
        if bool(out) != is_right(q, reply):
            print(f"      {q['id']} {q['text']}  ->  {out or 'REJECTED: ' + reply}")

    print("\n4. WHAT THE CHECK CANNOT SEE")
    for claim, doc in (("The head of engineering is the second engineer.", "on-call-2025"),
                       ("An agent can not extend a code.", "code-expired"),
                       ("A pickup code works for 24 hours after delivery.", "code-expired")):
        print(f"   {support(claim, TEXTS[doc])}  {supports(claim, TEXTS[doc])}  {claim}")
        assert supports(claim, TEXTS[doc])

    print("\n5. WITHOUT THE NUMBER RULE")
    for name, questions in (("practice", PRACTICE), ("held out", HELD_OUT)):
        loose = accepted(questions, lambda reply, g: all(max(support(c, t)[0] for t in g.values()) >= 0.65 for c, _ in read_citations(reply)))
        print(f"   {name}: {loose}")
    print("   72 changed to 27:", support("A pickup code works for 27 hours after delivery.", TEXTS["code-expired"]))

    print("\n6. EVIDENCE IN ONE PLACE")
    for window in (1, 2, 3, 9):
        test = lambda reply, g: all(any(near(c, t, window) for t in g.values()) for c, _ in read_citations(reply))  # noqa: E731, B023
        print(f"   {window} sentences: practice {accepted(PRACTICE, test)}, held out {accepted(HELD_OUT, test)},",
              "24 hours:", near("A pickup code works for 24 hours after delivery.", TEXTS["code-expired"], window))

    print("\n7. EXACT QUOTES")
    text = TEXTS["code-expired"]
    print("  ", find_quote("works for 72 hours", text), find_quote("works for  72\nhours", text), find_quote("works for 24 hours", text))
    start, end = find_quote("works for 72 hours", text)
    assert text[start:end] == "works for 72 hours" and find_quote("works for 24 hours", text) is None
    print("   key words:", sorted(key_words("The battery is replaced every 3 years.")))
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
