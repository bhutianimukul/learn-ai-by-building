"""Run a tiny model: the generate loop, from scratch.

Run:  python run-a-tiny-model.py
Needs only the Python standard library.

A language model does one thing: given the tokens so far, it returns one
probability for every token in its vocabulary. Writing text is a loop around
that call: pick a token, append it, call again.

The "model" in this file is a stand-in: a table typed by hand, with the same
interface as a real model. The loop does not care what is inside the model,
which is the point of the lesson.
"""

import random

# ---------------------------------------------------------------------------
# The stand-in model. Not a real model: a lookup table you can read.
# ---------------------------------------------------------------------------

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


# ---------------------------------------------------------------------------
# The loop. Everything from here on is ordinary code AROUND the model.
# ---------------------------------------------------------------------------


def pick_greedy(probs):
    # The top token. ">" and not ">=" so that a tie goes to the first token,
    # which makes the same probabilities always give the same pick.
    best_token, best_p = None, -1.0
    for token, p in probs.items():
        if p > best_p:
            best_token, best_p = token, p
    return best_token


def pick_sample(probs, rng):
    # Lay the probabilities end to end as one bar from 0 to 1 and see which
    # slice a random number lands in. A token with 0.8 is hit 80% of the time.
    r = rng.random()
    for token, p in probs.items():
        r -= p
        if r < 0:
            return token
    return token  # only reached through rounding error


def generate(tokens, max_new_tokens=30, seed=None, context=None):
    """Greedy when seed is None, sampled otherwise.

    context=None sends the whole text to the model on every call, which is
    what a correct loop does. context=1 sends only the last token, to show
    what happens when the loop "forgets".
    """
    rng = random.Random(seed)
    tokens = list(tokens)  # a copy: the caller's list is not changed
    for _ in range(max_new_tokens):  # stop rule 1: a length limit
        seen = tokens if context is None else tokens[-context:]
        probs = next_probs(seen)  # the only line that touches the model
        token = pick_greedy(probs) if seed is None else pick_sample(probs, rng)
        tokens.append(token)  # the model keeps nothing, so the loop must
        if token == END:  # stop rule 2: the model picked its end token
            break
    return tokens


def generate_stream(tokens, max_new_tokens=30):
    # The same loop as a generator: each token reaches the caller as soon as
    # it exists. This is what "streaming" means.
    tokens = list(tokens)
    for _ in range(max_new_tokens):
        token = pick_greedy(next_probs(tokens))
        tokens.append(token)
        yield token
        if token == END:
            return


def story_probability(tokens, prompt_length):
    # The probability of a whole text is the product of the probability the
    # model gave each token at the moment it was written.
    p_story = 1.0
    for i in range(prompt_length, len(tokens)):
        p_story *= next_probs(tokens[:i])[tokens[i]]
    return p_story


def all_stories(tokens):
    # Every finished story the model can write from here, with its probability.
    # Only possible because the stand-in is tiny: a real model has too many.
    if tokens[-1] == END:
        return [(1.0, tokens)]
    found = []
    for token, p in next_probs(tokens).items():
        if p > 0:
            for p_rest, story in all_stories(tokens + [token]):
                found.append((p * p_rest, story))
    return found


if __name__ == "__main__":
    prompt = ["once", "upon"]

    # 1. One call: tokens in, one probability per vocabulary token out.
    probs = next_probs(["once", "upon", "a", "time"])
    print(len(probs), "numbers came back, adding up to", round(sum(probs.values()), 6))
    print("above zero:", {token: p for token, p in probs.items() if p > 0})
    assert len(probs) == len(VOCAB) == 31
    assert abs(sum(probs.values()) - 1) < 1e-9
    assert pick_greedy(probs) == ","

    # 2. The loop, greedy: the same story every time.
    greedy = generate(prompt)
    print("\ngreedy :", " ".join(greedy))
    assert " ".join(greedy) == (
        "once upon a time , there was a little girl named Lily . "
        "She loved to play with the ball . <end>"
    )
    assert generate(prompt) == greedy
    assert len(generate(prompt, max_new_tokens=5)) == 7  # the length limit fired

    # 3. The loop, sampled: the model is unchanged, only the random numbers differ.
    for seed in [1, 2, 3]:
        print("seed", seed, ":", " ".join(generate(prompt, seed=seed)))
    assert generate(prompt, seed=1) == generate(prompt, seed=1)  # same seed, same story
    assert len({" ".join(generate(prompt, seed=s)) for s in range(1, 6)}) >= 3

    # 4. No memory: give the model only the last token and it goes in circles.
    forgetful = generate(prompt, context=1)
    print("\nlast token only:", " ".join(forgetful))
    assert forgetful == prompt + ["a", "time", ",", "there", "was"] * 6
    assert generate(prompt, context=2) == greedy  # this stand-in reads two tokens

    # 5. Streaming is the same loop, handing over each token as it is made.
    print("\nstream:", end=" ")
    for token in generate_stream(prompt):
        print(token, end=" ")
    print()
    assert list(generate_stream(prompt)) == greedy[2:]

    # 6. A whole text has a probability too, and greedy does not maximise it.
    p_greedy = story_probability(greedy, len(prompt))
    stories = all_stories(prompt)
    p_best, best = max(stories)
    print(f"\n{len(stories)} possible stories, probabilities add up to {sum(p for p, _ in stories):.6f}")
    print(f"greedy story      {p_greedy:.7f}")
    print(f"most likely story {p_best:.7f}  {' '.join(best)}")
    assert abs(p_greedy - 0.0197568) < 1e-9
    assert len(stories) == 198 and abs(sum(p for p, _ in stories) - 1) < 1e-9
    assert abs(p_best - 0.04704) < 1e-9 and p_best > p_greedy
