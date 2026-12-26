"""Working with logs of probabilities, for the lesson "Logarithms and exponents".

`fit` rounds a Python float (64 bits) to the nearest 32-bit or 16-bit float, and gives inf when the
number is too large for it. So the lesson can show what smaller number formats do without NumPy.

Standard library only. widgets/logarithms-and-exponents.js holds a copy of `fit`, `exp_in`,
`multiply_up` and `two_routes`.
"""
import math
import struct

# The probabilities a stand-in model (a table typed by hand, from the lesson "Run a tiny model")
# gave to nine tokens of one short story. The tokens it was certain of (1.0) are left out.
STORY = [0.8, 0.5, 0.6, 0.7, 0.7, 0.7, 0.8, 0.6, 0.5]

_CODE = {16: "e", 32: "f", 64: "d"}


def fit(x, bits):
    """x as a float of 16, 32 or 64 bits. Too large becomes inf, too small becomes 0."""
    try:
        return struct.unpack(_CODE[bits], struct.pack(_CODE[bits], x))[0]
    except OverflowError:
        return math.copysign(math.inf, x)


def exp_in(x, bits):
    """exp(x), rounded to the format. Python raises on overflow; this gives inf, as array hardware does."""
    try:
        return fit(math.exp(x), bits)
    except OverflowError:
        return math.inf


def multiply_up(p, n, bits):
    """1 × p × p × … (n times), rounded to the format after every step."""
    x = 1.0
    for _ in range(n):
        x = fit(x * fit(p, bits), bits)
    return x


def softmax(scores):
    """Scores to probabilities, shifted so that exp cannot overflow."""
    biggest = max(scores)
    exps = [math.exp(s - biggest) for s in scores]
    total = sum(exps)
    return [e / total for e in exps]


def log_softmax(scores):
    """The log of each probability, computed without ever making the probability."""
    biggest = max(scores)
    shifted = [s - biggest for s in scores]
    log_total = math.log(sum(math.exp(s) for s in shifted))
    return [s - log_total for s in shifted]


def logsumexp(logs):
    """log(exp(a) + exp(b) + …): add probabilities when all you hold is their logs."""
    biggest = max(logs)
    return biggest + math.log(sum(math.exp(x - biggest) for x in logs))


def _minus_log(p):
    if math.isnan(p):
        return math.nan
    return math.inf if p == 0 else 0.0 - math.log(p)


def two_routes(scores, correct, bits):
    """The loss of token number `correct` by the plain route and by the safe route, in one format."""
    def divide(exps):
        total = 0.0
        for e in exps:
            total = fit(total + e, bits)
        broken = total == 0 or math.isinf(total)
        # x / inf is 0, but inf / inf and 0 / 0 have no answer: nan, "not a number".
        return total, [math.nan if (total == 0 or math.isinf(e)) else 0.0 if broken else fit(e / total, bits) for e in exps]

    plain = [exp_in(s, bits) for s in scores]
    plain_total, plain_probs = divide(plain)
    biggest = max(scores)
    shifted = [s - biggest for s in scores]
    exps = [exp_in(s, bits) for s in shifted]
    total, probs = divide(exps)
    return {
        "plain_exps": plain, "plain_total": plain_total, "plain_probs": plain_probs,
        "plain_loss": _minus_log(plain_probs[correct]),
        "shifted": shifted, "exps": exps, "total": total, "probs": probs,
        "loss": fit(math.log(total) - shifted[correct], bits),
    }
