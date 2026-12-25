"""Ten real scores from a small language model, copied as constants.

The model is TinyStories-3M, the one that runs in this site's pages. It was
given PROMPT and asked for the next token. It answered with 50,257 scores
(logits), one for every token it knows. These are the ten highest, rounded
to two decimals and listed alphabetically.

Copied on 2026-12-25 from the model running in a browser (WASM backend).
Your browser's numbers may differ in the last digit.

Lessons treat these ten as if they were the whole vocabulary, so that every
result can be checked by hand. The real model gave about 4% to the other
50,247 tokens. So a share computed from this list comes out a little higher
than the same share in the page: "girl" is about 70% here and about 67% there.
"""

PROMPT = "Once upon a time, there was a little"

# In the model each of these tokens starts with a space: " girl", not "girl".
TOKENS = ["bear", "bird", "boy", "bunny", "dog", "duck", "fish", "girl", "mouse", "rabbit"]
LOGITS = [14.24, 15.65, 17.80, 14.93, 14.62, 14.29, 13.60, 18.92, 13.76, 14.13]


def show(probs, tokens=TOKENS, width=40):
    """Prints one bar per token, biggest first. A token with probability 0 is shown as cut."""
    total = sum(probs)
    if min(probs) < 0 or abs(total - 1) > 0.001:
        # Not probabilities yet. Say so instead of drawing bars that would be millions of characters wide.
        print(f"These are not probabilities: they add up to {total:.4g}, not 1.")
        print([float(f"{q:.4g}") for q in probs])
        return
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    for i in order:
        if probs[i] == 0:
            print(f"{tokens[i]:7}    cut")
        else:
            print(f"{tokens[i]:7} {probs[i] * 100:5.1f}%  " + "█" * round(probs[i] * width))
    kept = sum(1 for q in probs if q > 0)
    print(f"({kept} of {len(probs)} can be picked. Total: {total * 100:.1f}%)")
