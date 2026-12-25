"""Supplied, working version of what the lesson 9-rag/rag-from-scratch builds: from a question to a prompt,
and the marking of the replies.

    pieces = load_chunks(DOCS)                          # [{"id", "source", "updated", "text"}, ...]
    found  = [...]                                      # the best few of them, by any search
    build_prompt(question, found)                       # the messages for the model

FACTS holds, for each of the 30 questions of handbook.py, what a right reply must contain, as a pattern.
We wrote FACTS, NOT_FOUND and the rules of mark() before the model answered anything. Standard library only.
"""
import re

RULES = ("You answer questions of the staff of Brindle Lockers. Use only the documents below. "
         "If the documents do not contain the answer, reply exactly: Not in the documents. "
         "If two documents disagree, use the one that was updated last. "
         "Answer in one or two short sentences.")
NO_RULE = RULES.replace("If the documents do not contain the answer, reply exactly: Not in the documents. ", "")
ALONE = "You answer questions of the staff of Brindle Lockers. Answer in one or two short sentences."


def load_chunks(docs, chunker=None):
    """One record per chunk. chunker(text) returns a list of texts; without one, each document is one chunk."""
    records = []
    for doc in docs:
        for n, text in enumerate(chunker(doc["text"]) if chunker else [doc["text"]]):
            records.append({"id": f"{doc['id']}#{n}", "source": doc["id"], "updated": doc["updated"],
                            "text": f"{doc['title']}. {text}"})      # the title goes with every chunk
    return records


def build_prompt(question, chunks, rules=RULES, dates=True):
    """The messages: rules first, then the chunks with their source, then the question."""
    if not chunks:
        return [{"role": "system", "content": rules}, {"role": "user", "content": question}]
    blocks = []
    for number, c in enumerate(chunks, 1):
        date = f", updated {c['updated']}" if dates and c.get("updated") else ""
        blocks.append(f"[Document {number}: {c['source']}{date}]\n{c['text']}")
    return [{"role": "system", "content": rules + "\n\n" + "\n\n".join(blocks)},
            {"role": "user", "content": question}]


# What a right reply must contain. Patterns, tried on the reply in lower case.
FACTS = {
    "q01": r"door", "q02": r"network|mobile connection|antenna|sim card", "q03": r"backup batter",
    "q04": r"\b72 hours|\b3 days", "q05": r"\bversion|\b3 minutes", "q06": r"\b0?2:00|\b2 ?a\.?m",
    "q07": r"(?<!more than )one city|payments?", "q08": r"new key|secrets portal|console", "q09": r"\b20 ?k",
    "q10": r"(\b0?8:00|\b8 ?a\.?m).*(20:00|\b8 ?p\.?m)", "q11": r"security team", "q12": r"\b28\b",
    "q13": r"photo|lost parcel", "q14": r"lockerctl rollback|roll(ing)? back", "q15": r"privacy ticket",
    "q16": r"heater", "q17": r"send again|spam|phone number", "q18": r"badge",
    "q19": r"\b60\b|\b20 ?k|depot", "q20": r"15:00|\b3 ?p\.?m|^no[,.]|not safe|(do not|don't|not) deploy",
    "q21": r"scan|in the app", "q22": r"antenna|sim card", "q23": r"\b40\b", "q24": r"\b5 (working|business) days",
    "q25": r"\b5 minutes|\bfive minutes", "q26": r"tuesday", "q27": r"\b25 seconds", "q28": r"\b10 seconds",
    "q29": r"^yes|is normal\b|about 4 minutes", "q30": r"second engineer",
}
# The fact of the OLD version of the same document, for the questions where two versions disagree.
OLD_FACTS = {"q23": r"\b20 euro", "q24": r"\b10 (working|business) days", "q25": r"\b15 minutes", "q26": r"monday",
             "q30": r"\b30 minutes|\b60\b"}
# For the long documents (handbook_long.py), one question of each kind.
LONG_FACTS = {"c01": r"\b6 hours|\bsix hours", "c05": r"\b18 months", "c09": r"\b20 minutes", "c13": r"\b15 minutes"}
NOT_FOUND = (r"not in the documents?\b|(documents?|text|information) (provided )?(do|does|did) ?(not|n't)|"
             r"not (mentioned|specified|provided|stated|given|included|available)|no information|"
             r"(do not|don't|cannot|can't) (have|know|find|answer|provide)")


def mark(reply, fact=None, old=None):
    """One word for a reply.

    "right"      it contains the fact (and not the old version's fact)
    "old"        it contains the old version's fact, even next to the new one
    "not found"  it says that it does not know, and contains no fact
    "other"      anything else: a wrong or an invented answer, or one that misses the fact
    """
    text = reply.lower()
    if old and re.search(old, text, re.S):
        return "old"
    if fact and re.search(fact, text, re.S):
        return "right"
    return "not found" if re.search(NOT_FOUND, text) else "other"
