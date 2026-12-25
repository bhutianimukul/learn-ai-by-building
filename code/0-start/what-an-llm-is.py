"""What an LLM is: a next-word predictor made by counting, and the wall it hits.

Run:  python what-an-llm-is.py
Needs only the Python standard library.

The model is four small functions (tokenize, count_next, to_probs, generate).
Everything after them is a demonstration that checks its own results:

  1. count which word follows which, and turn a row of counts into probabilities
  2. write text with the same generate loop that drives any language model
  3. look further back, and measure rows seen against rows possible
  4. swap the table for a function with one parameter
  5. three things a language model is not: a lookup, a search, a set of rules
  6. two repairs for empty rows: back off, and share rows between similar words
"""
import random

TEXT = """Once upon a time there was a little girl named Lily. Lily loved the red ball.
One day Lily went to the park with the red ball.
Once upon a time there was a little boy named Tom. Tom loved the blue kite.
One day Tom went to the park with the blue kite.
The little girl saw the little boy. The little boy saw the little girl.
Lily and Tom played in the park all day. They were happy."""


def tokenize(text):
    # Words are the tokens here. Punctuation becomes a word of its own, so
    # that "ball." and "ball" are not two unrelated entries in the table.
    for mark in ".,!?;:":
        text = text.replace(mark, f" {mark} ")
    return text.lower().split()


def count_next(words, k=1):
    # The whole "training" of this model: one pass over the text.
    # Rows are keyed on a tuple of k words even when k is 1, so that every
    # table has the same shape and one model function serves them all.
    table = {}
    for i in range(len(words) - k):
        context = tuple(words[i:i + k])
        nxt = words[i + k]
        row = table.setdefault(context, {})
        row[nxt] = row.get(nxt, 0) + 1
    return table


def to_probs(row):
    # A count divided by the row total. An empty row gives an empty dict,
    # with no division, which is how the model says "I have no row for this".
    total = sum(row.values())
    return {nxt: count / total for nxt, count in row.items()}


def make_model(table, k):
    # Wraps a table in the interface every language model has:
    # the tokens so far go in, the probabilities for the next token come out.
    def model(tokens):
        return to_probs(table.get(tuple(tokens[-k:]), {}))
    return model


def sample(probs, rng):
    # Lay the probabilities end to end from 0 to 1 and see where r lands.
    r = rng.random()
    for token, p in probs.items():
        r -= p
        if r < 0:
            return token
    return token  # only reached through rounding error


def generate(model, tokens, max_new=15, seed=1):
    # The loop does not know what kind of model it drives. It only calls it.
    rng = random.Random(seed)
    tokens = list(tokens)
    for _ in range(max_new):
        probs = model(tokens)
        if not probs:  # no row for this context: nothing to pick from
            break
        tokens.append(sample(probs, rng))
    return tokens


def step_model(tokens, params):
    # A model that is a function. Its behaviour is in one number, not in rows.
    return {str(int(tokens[-1]) + params["step"]): 1.0}


def backoff_model(tables):
    # When the long context has no row, answer from a shorter one.
    def model(tokens):
        for k in sorted(tables, reverse=True):
            row = tables[k].get(tuple(tokens[-k:]))
            if row:
                return to_probs(row)
        return {}
    return model


def as_classes(tokens, classes):
    # A word without a class stands for itself.
    return tuple(classes.get(w, w) for w in tokens)


def count_next_shared(words, k, classes):
    # The same counting, but similar words share one row.
    table = {}
    for i in range(len(words) - k):
        context = as_classes(words[i:i + k], classes)
        nxt = words[i + k]
        row = table.setdefault(context, {})
        row[nxt] = row.get(nxt, 0) + 1
    return table


def make_shared_model(table, k, classes):
    def model(tokens):
        return to_probs(table.get(as_classes(tokens[-k:], classes), {}))
    return model


if __name__ == "__main__":
    words = tokenize(TEXT)
    V = len(set(words))
    story = " ".join(words)
    assert (len(words), V) == (90, 33)

    # ---- 1. count, then divide -------------------------------------------
    table = count_next(words, 1)
    row = table[("the",)]
    assert row == {"red": 2, "park": 3, "blue": 2, "little": 4}
    probs = to_probs(row)
    assert abs(sum(probs.values()) - 1) < 1e-9
    assert round(probs["little"], 2) == 0.36 and round(probs["park"], 2) == 0.27
    assert to_probs(table[("little",)]) == {"girl": 0.5, "boy": 0.5}
    print("after 'the':", {w: round(p, 3) for w, p in probs.items()})

    # ---- 2. the loop -------------------------------------------------------
    one_back = make_model(table, 1)
    first = " ".join(generate(one_back, ["once"], seed=1))
    assert first == "once upon a little girl saw the little boy named lily and tom played in the"
    assert first not in story  # every pair is from the story, the sentence is not
    print("\nlooking 1 word back:")
    for seed in [1, 2, 3]:
        print("  ", " ".join(generate(one_back, ["once"], seed=seed)))

    # ---- 3. look further back, and measure ---------------------------------
    print(f"\n{'k':>2} {'rows seen':>10} {'rows possible':>14} {'rows with one next word':>24}")
    seen = {}
    for k in [1, 2, 3, 4]:
        t = count_next(words, k)
        seen[k] = len(t)
        one_choice = sum(1 for r in t.values() if len(r) == 1)
        assert len(t) <= len(words) - k  # a row needs a place in the text
        print(f"{k:>2} {len(t):>10} {V ** k:>14,} {one_choice:>17} of {len(t)}")
        print("      ", " ".join(generate(make_model(t, k), words[:k], max_new=14, seed=2)))
    assert seen == {1: 33, 2: 56, 3: 68, 4: 76}
    assert [V ** k for k in (1, 2, 3, 4)] == [33, 1089, 35937, 1185921]
    # With a long context the table recites: the sample is a piece of the story.
    assert " ".join(generate(make_model(count_next(words, 4), 4), words[:4], max_new=14, seed=2)) in story

    # ---- 4. a function instead of a table ----------------------------------
    numbers = "1 2 3 4 5 6 7 8 9 10".split()
    table_10 = count_next(numbers, 1)
    table_model = make_model(table_10, 1)
    params = {"step": 1}
    function_model = lambda tokens: step_model(tokens, params)
    assert generate(table_model, ["7"], max_new=5) == ["7", "8", "9", "10"]
    assert generate(table_model, ["41"], max_new=5) == ["41"]  # no row: silence
    assert generate(function_model, ["41"], max_new=5) == ["41", "42", "43", "44", "45", "46"]
    params["step"] = 5  # no code changed, only the parameter
    assert generate(function_model, ["41"], max_new=3) == ["41", "46", "51", "56"]
    print("\ntable from 41:   ", generate(table_model, ["41"], max_new=5))
    print("function from 41:", generate(function_model, ["41"], max_new=5), "(step 5)")
    print("numbers stored: table", sum(len(r) for r in table_10.values()), "· function", len(params))

    # ---- 5a. not a lookup: a new sentence gets "ball" or nothing ------------
    new = tokenize("Zorblat loved the red boat. One day Zorblat went to the park with the red")
    print()
    for k in [1, 3, 7, 8, len(new)]:
        answer = make_model(count_next(words, k), k)(new)
        assert answer == ({"ball": 1.0} if k <= 7 else {})
        print(f"table that looks {k:>2} back:", answer or "no row. Nothing to say.")

    # ---- 5b. not a search: it writes sentences that are nowhere in its text --
    two_back = make_model(count_next(words, 2), 2)
    answers = {}
    for seed in range(1, 21):
        sentence = " ".join(generate(two_back, ["tom", "loved"], max_new=4, seed=seed))
        answers[sentence] = answers.get(sentence, 0) + 1
    assert answers == {"tom loved the blue kite .": 14, "tom loved the red ball .": 6}
    assert "tom loved the red ball ." not in story
    print()
    for sentence, times in answers.items():
        print(f"{times:>2} times: {sentence:26} in the story: {sentence in story}")

    # ---- 5c. not rules: other text, same code -------------------------------
    hindi = "एक समय की बात है एक छोटी लड़की थी । लड़की को लाल गेंद पसंद थी । एक समय की बात है एक छोटा लड़का था । लड़के को नीली पतंग पसंद थी ।"
    w = tokenize(hindi)
    print()
    print(" ".join(generate(make_model(count_next(w, 1), 1), w[:1], max_new=14, seed=2)))

    # ---- 6. two repairs ------------------------------------------------------
    backoff = backoff_model({k: count_next(words, k) for k in [1, 2, 3]})
    assert backoff(new) == {"ball": 1.0}  # an answer now, and still not "boat"
    classes = {"red": "COLOUR", "blue": "COLOUR", "green": "COLOUR",
               "ball": "TOY", "kite": "TOY", "boat": "TOY", "lily": "NAME", "tom": "NAME"}
    shared_table = count_next_shared(words, 2, classes)
    shared = make_shared_model(shared_table, 2, classes)
    assert two_back(["the", "green"]) == {}  # "green" is not in the story
    assert shared(["the", "green"]) == {"ball": 0.5, "kite": 0.5}  # told green is a colour
    assert len(shared_table) == 47 < len(count_next(words, 2)) == 56
    print("\n'the green' ->", shared(["the", "green"]), "from a table told that green is a colour")

    # Add-one smoothing on the row for 'the': most of the row goes to unseen words.
    unseen = V - len(row)
    assert (unseen, sum(row.values()) + V) == (29, 44)
    print(f"add-one smoothing gives the {unseen} unseen words {unseen / 44:.0%} of the row for 'the'")
    print("\nAll checks passed.")
