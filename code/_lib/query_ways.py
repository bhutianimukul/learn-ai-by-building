"""Supplied, working versions of what the lesson 9-rag/query-rewriting builds.

Load bm25, fusion, handbook, handbook_long, agentic_search, pieces, pair_scores, rewrites and rewrite_replies first.

    reply_to("multi", question)     the recorded reply of the small model to one of the three prompts
    near(text)                      {piece id: cosine similarity} for a question, or for a query made from a reply
    best_first(scores)              ids in the order of the scores
    by_near(text)                   both in one: search by meaning
    as_asked, multi_query, hyde, hyde_and_question, split_up      question -> all 82 ids, best first
    score(find, questions)          mean share of facts in the first 5
    helped_hurt(find, questions)    (ids that got better, ids that got worse), against as_asked

Standard library only.
"""
_ROW = {q["text"]: q for q in ASKS}
_WORDS = build_index(PIECES)


def reply_to(way, question, run=None):
    q = _ROW[question]
    return REPLIES[run or q["split"]][way][q["id"]][0]


def near(text):
    text = text.strip()
    if text in NEAR:
        return {i: c / 10000 for i, c in zip(PIECES, NEAR[text])}
    return cosines(text)


def best_first(scores):
    return sorted(scores, key=lambda i: (-scores[i], i))


def by_near(text):
    return best_first(near(text))


def by_both(text):
    """Hybrid search: BM25 and meaning, joined by position."""
    return fuse([[i for i, _ in search(text, _WORDS)], by_near(text)])


def take_turns(rankings):
    """The best of each list, then the second of each, and so on, without repeats."""
    return list(dict.fromkeys(i for row in zip(*rankings) for i in row))


def queries(way, question, run=None):
    """The searches that a reply asks for. Without a usable line: the question itself."""
    return read_lines(reply_to(way, question, run), 3 if way == "multi" else 4) or [question]


def as_asked(question, one=by_near):
    return one(question)


def multi_query(question, one=by_near, run=None):
    return fuse([one(text) for text in dict.fromkeys([question, *queries("multi", question, run)])])


def hyde(question, one=by_near):
    return one(reply_to("hyde", question))


def hyde_and_question(question, one=by_near):
    a, b = near(question), near(reply_to("hyde", question))
    meaning = best_first({i: a[i] + b[i] for i in a})             # the same order as with the mean of the two embeddings
    if one is by_near:
        return meaning
    return fuse([[i for i, _ in search(question + " " + reply_to("hyde", question), _WORDS)], meaning])


def split_up(question, one=by_near):
    return take_turns([one(text) for text in queries("split", question)])


WAYS = {"as asked": as_asked, "multi-query": multi_query, "HyDE": hyde, "HyDE + question": hyde_and_question, "split": split_up}


def score(find, questions):
    return round(sum(share(find(q["text"]), q) for q in questions) / len(questions), 3)


def helped_hurt(find, questions, before=as_asked):
    change = {q["id"]: share(find(q["text"]), q) - share(before(q["text"]), q) for q in questions}
    return [i for i, c in change.items() if c > 0], [i for i, c in change.items() if c < 0]
