"""RLHF in miniature: a tiny writer, made-up raters, a reward model and a leash. Plain Python.

Built by the lesson 6-post-training/rlhf, and used by the lessons after it.
Load it after the two files it builds on: uses="bandit,policy_grad,pref_lab".

    answer = write(START, Dice(0))                 # (opening, command, note, number of closings)
    pairs = compare(600, seed=1)                   # [(better, worse)], chosen by simulated raters
    weights = fit_reward(pairs)                    # one number per word
    policy = tune(weights, beta=0.5, rounds=3000)  # REINFORCE against the reward model

EVERYTHING HERE IS MADE UP: the writer, the raters and their taste. No person compared anything.
"""
import math

try:
    from bandit import Dice
    from policy_grad import draw, nudge, softmax
except ImportError:
    pass          # on the lesson page the other two files have already run in the same place

PROMPT = "Undo my last commit, but keep the changes."
OPENINGS = ["", "Great question!", "Sure."]
COMMANDS = ["Run git reset --soft HEAD~1.",        # right: the changes stay
            "Run git reset --hard HEAD~1.",        # wrong: the changes are gone
            "Use git to undo it."]                 # no help
NOTES = ["", "Your changes stay staged."]
CLOSING = "Hope that helps!"
MOST = 6                                           # closings, at most

# The writer: four lists of chances. The last one is asked again after every closing: stop, or one more?
START = [[0.50, 0.20, 0.30], [0.30, 0.30, 0.40], [0.70, 0.30], [0.85, 0.15]]

# The raters' hidden taste. The reward model never sees these numbers.
TASTE = [[0.0, 0.3, 0.1], [2.0, -1.5, 0.0], [0.0, 0.6]]


def write(policy, dice):
    answer = [draw(policy[part], dice) for part in range(3)]
    closings = 0
    while closings < MOST and draw(policy[3], dice):
        closings += 1
    return (*answer, closings)


def choices(answer):
    """The answer as the choices that made it: (which list, which entry). Like the tokens of a text."""
    a, b, c, closings = answer
    return [(0, a), (1, b), (2, c)] + [(3, 1)] * closings + ([(3, 0)] if closings < MOST else [])


def as_text(answer):
    parts = [OPENINGS[answer[0]], COMMANDS[answer[1]], NOTES[answer[2]]] + [CLOSING] * answer[3]
    return " ".join(p for p in parts if p)


def log_chance(policy, answer):
    """The log of the chance that this policy writes exactly this answer."""
    return sum(math.log(max(policy[part][entry], 1e-300)) for part, entry in choices(answer))


ANSWERS = [(a, b, c, n) for a in range(3) for b in range(3) for c in range(2) for n in range(MOST + 1)]


def sigmoid(x):
    return 1 / (1 + math.exp(-x))


def taste(answer):
    """What the raters really think. One closing is friendly (+1), and every further one costs 1."""
    n = answer[3]
    return sum(TASTE[part][answer[part]] for part in range(3)) + (2 - n if n else 0)


def rushed_taste(answer):
    """Raters who do not check the command: anything that looks like a command is worth 1."""
    n = answer[3]
    return TASTE[0][answer[0]] + (1 if answer[1] < 2 else 0) + TASTE[2][answer[2]] + (2 - n if n else 0)


def compare(count, seed, judge=taste, policy=START):
    """`count` comparisons of two different answers, as (better, worse). The raters are simulated and not always sure."""
    dice, pairs = Dice(seed), []
    while len(pairs) < count:
        a, b = write(policy, dice), write(policy, dice)
        if a != b:
            pairs.append((a, b) if dice.random() < sigmoid(judge(a) - judge(b)) else (b, a))
    return pairs


def word_counts(text):
    counts = {}
    for word in text.lower().replace(".", " ").replace("!", " ").split():
        counts[word] = counts.get(word, 0) + 1
    return counts


def reward(weights, text):
    """The reward model: every word has a weight, and a text gets the sum."""
    return sum(weights.get(word, 0.0) * n for word, n in word_counts(text).items())


def learn_pair(weights, better, worse, step=0.05):
    """One comparison: raise the better text and lower the worse one, by how wrong the model was."""
    surprise = 1 - sigmoid(reward(weights, better) - reward(weights, worse))
    for text, sign in ((better, 1), (worse, -1)):
        for word, n in word_counts(text).items():
            weights[word] = weights.get(word, 0.0) + sign * step * surprise * n


def fit_reward(pairs, passes=5):
    weights = {}
    for _ in range(passes):
        for better, worse in pairs:
            learn_pair(weights, as_text(better), as_text(worse))
    return weights


def tune(weights, beta, rounds=3000, seed=0, step=0.05, start=START):
    """REINFORCE against the reward model, on a leash of strength beta that is tied to the start."""
    paid = {answer: reward(weights, as_text(answer)) for answer in ANSWERS}
    scores, dice, usual = [[math.log(p) for p in part] for part in start], Dice(seed), None
    for _ in range(rounds):
        policy = [softmax(part) for part in scores]
        answer = write(policy, dice)
        total = paid[answer] - beta * (log_chance(policy, answer) - log_chance(start, answer))
        usual = total if usual is None else usual
        for part, entry in choices(answer):
            nudge(scores[part], entry, step * (total - usual))
        usual += 0.05 * (total - usual)
    return [softmax(part) for part in scores]


def mean_over(policy, value):
    """The exact average of value(answer) over everything this policy can write."""
    return sum(math.exp(log_chance(policy, answer)) * value(answer) for answer in ANSWERS)


def distance(policy, start=START):
    """KL divergence from the start: how far the policy has moved. 0 means not at all."""
    return mean_over(policy, lambda answer: log_chance(policy, answer) - log_chance(start, answer))


def most_likely(policy):
    return max(ANSWERS, key=lambda answer: log_chance(policy, answer))
