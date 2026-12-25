"""A stand-in language model: a table typed by hand, not a real model.

It has the same interface as a real model: the tokens so far go in, and one
probability for every token in the vocabulary comes out. Nothing is learned
here. Every number was typed by hand so that you can check it.

Its tokens are whole words and punctuation marks. It looks at the last two
tokens only.
"""

END = "<end>"  # the token that means "the story is finished"

# (token before last, last token) -> the probability of each possible next token.
# Tokens that are not listed in a row have probability 0. Every row adds up to 1.
TABLE = {
    ("once", "upon"): {"a": 1.0},
    ("upon", "a"): {"time": 1.0},
    ("a", "time"): {",": 0.8, "there": 0.2},
    ("time", ","): {"there": 1.0},
    ("time", "there"): {"was": 1.0},
    (",", "there"): {"was": 1.0},
    ("there", "was"): {"a": 1.0},
    ("was", "a"): {"little": 0.5, "girl": 0.4, "boy": 0.1},
    ("a", "little"): {"girl": 0.6, "boy": 0.3, "dog": 0.1},
    ("a", "girl"): {"named": 1.0},
    ("a", "boy"): {"named": 1.0},
    ("little", "girl"): {"named": 1.0},
    ("little", "boy"): {"named": 1.0},
    ("little", "dog"): {"named": 1.0},
    ("girl", "named"): {"Lily": 0.7, "Mia": 0.3},
    ("boy", "named"): {"Tom": 0.8, "Ben": 0.2},
    ("dog", "named"): {"Rex": 1.0},
    ("named", "Lily"): {".": 1.0},
    ("named", "Mia"): {".": 1.0},
    ("named", "Tom"): {".": 1.0},
    ("named", "Ben"): {".": 1.0},
    ("named", "Rex"): {".": 1.0},
    ("Lily", "."): {"She": 1.0},
    ("Mia", "."): {"She": 1.0},
    ("Tom", "."): {"He": 1.0},
    ("Ben", "."): {"He": 1.0},
    ("Rex", "."): {"He": 1.0},
    (".", "She"): {"loved": 1.0},
    (".", "He"): {"loved": 1.0},
    ("She", "loved"): {"to": 0.7, "her": 0.3},
    ("He", "loved"): {"to": 0.6, "his": 0.4},
    ("loved", "to"): {"play": 0.7, "run": 0.3},
    ("loved", "her"): {"ball": 0.6, "kite": 0.4},
    ("loved", "his"): {"dog": 0.6, "ball": 0.4},
    ("to", "play"): {"with": 0.8, ".": 0.2},
    ("to", "run"): {".": 1.0},
    ("play", "with"): {"the": 0.6, "her": 0.2, "his": 0.2},
    ("with", "the"): {"ball": 0.5, "dog": 0.3, "kite": 0.2},
    ("with", "her"): {"ball": 0.6, "kite": 0.4},
    ("with", "his"): {"dog": 0.6, "ball": 0.4},
    ("the", "ball"): {".": 1.0},
    ("the", "dog"): {".": 1.0},
    ("the", "kite"): {".": 1.0},
    ("her", "ball"): {".": 1.0},
    ("her", "kite"): {".": 1.0},
    ("his", "dog"): {".": 1.0},
    ("his", "ball"): {".": 1.0},
    ("play", "."): {END: 1.0},
    ("run", "."): {END: 1.0},
    ("ball", "."): {END: 1.0},
    ("dog", "."): {END: 1.0},
    ("kite", "."): {END: 1.0},
}


def _vocabulary():
    # Every token the table mentions, in the order it first appears.
    seen = []
    for (before, last), row in TABLE.items():
        for token in (before, last, *row):
            if token not in seen:
                seen.append(token)
    return seen


VOCAB = _vocabulary()  # 31 tokens. This is everything the stand-in can ever write.


def _one_token_row(last):
    # With a single token to go on, the stand-in is less sure: it averages
    # every row whose last token matches.
    rows = [row for (_, token), row in TABLE.items() if token == last]
    if not rows:
        return None
    mixed = {}
    for row in rows:
        for token, p in row.items():
            mixed[token] = mixed.get(token, 0.0) + p / len(rows)
    return mixed


def next_probs(tokens):
    """Tokens so far in, a probability for every token in VOCAB out.

    The function keeps nothing between calls. All it knows is `tokens`.
    """
    if isinstance(tokens, str):
        raise TypeError(
            "next_probs wants a list of tokens, such as ['once', 'upon'], not one string. "
            "A slice keeps it a list: tokens[-1:] is a list, tokens[-1] is a string."
        )
    tokens = list(tokens)
    if not tokens:
        raise ValueError("Give the model at least one token, so that it has something to continue.")
    for token in tokens[-2:]:
        if not isinstance(token, str):
            raise TypeError(
                f"Every token must be a string such as 'once', but the list holds a {type(token).__name__}. "
                "Did you append the probabilities instead of the picked token?"
            )
    row = TABLE.get(tuple(tokens[-2:])) if len(tokens) >= 2 else None
    if row is None:
        row = _one_token_row(tokens[-1])
    if row is None:
        # It has never seen this token: every token is equally likely.
        return {token: round(1 / len(VOCAB), 6) for token in VOCAB}
    return {token: round(row.get(token, 0.0), 6) for token in VOCAB}


def show_table(limit=None):
    """Print the rows of the table, to read the stand-in's whole 'brain'."""
    for i, ((before, last), row) in enumerate(TABLE.items()):
        if limit is not None and i >= limit:
            print(f"... and {len(TABLE) - limit} more rows")
            break
        nexts = ", ".join(f"{token!r} {p}" for token, p in row.items())
        print(f"after {before!r:8} {last!r:8} -> {nexts}")
