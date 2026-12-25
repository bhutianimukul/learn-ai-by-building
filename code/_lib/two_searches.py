"""The two searches of module 9 as two functions that rank document ids: by words (BM25) and by meaning.

Plain Python, no NumPy: 25 documents of 384 numbers need no matrix library. The scores are those of bm25.py and semantic.py.

    by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
    by_words("Locker shows E17")          # ["error-e17", ...] best first, only documents that share a word
    by_meaning("The doors are frozen")    # all 25 ids, best first
    by_words.scores(question)             # {id: BM25 score}
    by_meaning.scores(question)           # {id: cosine similarity}

`embed` looks up a recording, so by_meaning knows only the handbook's own questions.
"""


def best_first(scores):
    # Highest score first. Equal scores: by id, so that the order never changes between runs.
    return sorted(scores, key=lambda doc_id: (-scores[doc_id], doc_id))


def make_searches(texts, build_index, bm25_search, embed):
    index = build_index(texts)

    def unit(v):
        size = sum(x * x for x in v) ** 0.5
        return [x / size for x in v]

    rows = {doc_id: unit(embed(text)) for doc_id, text in texts.items()}

    def searcher(score):
        kept = {}                                   # question -> its scores: a lesson asks the same 30 many times

        def scores(question):
            if question not in kept:
                kept[question] = score(question)
            return dict(kept[question])

        def rank(question):
            return best_first(scores(question))

        rank.scores = scores
        return rank

    def cosines(question):
        q = unit(embed(question))
        return {doc_id: sum(x * y for x, y in zip(row, q)) for doc_id, row in rows.items()}

    return searcher(lambda question: dict(bm25_search(question, index))), searcher(cosines)
