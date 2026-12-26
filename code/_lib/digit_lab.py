"""Generated digits on 8 by 8 pixels, and a small network for them, in plain Python.

Used by the lessons "When a simple baseline beats a neural network or an LLM" and "Project: a classifier,
trained and debugged". No person wrote these digits and no public data set is used: a program draws each one
from a few strokes. Every made-up "writer" has a slant, a width, a pen and habits (a bar through the 7, an open 4).
widgets/project-digit-classifier.js draws the same digits from the same numbers: change both together.
Standard library only.

An image is a list of 64 numbers from 0 (paper) to 1 (ink), row by row.
A net is a dictionary: W, B (hidden layer) and V, C (one row and one bias per digit).
"""
import math

STROKES = {
    0: [[(.5, .06), (.28, .16), (.2, .5), (.28, .84), (.5, .94), (.72, .84), (.8, .5), (.72, .16), (.5, .06)]],
    1: [[(.34, .26), (.56, .07), (.56, .94)]],
    2: [[(.22, .27), (.4, .07), (.66, .1), (.75, .31), (.55, .58), (.22, .93), (.8, .93)]],
    3: [[(.25, .12), (.55, .06), (.74, .25), (.48, .47), (.76, .69), (.55, .94), (.22, .86)]],
    4: [[(.6, .95), (.6, .07), (.2, .65), (.82, .65)]],
    5: [[(.75, .08), (.31, .08), (.27, .45), (.6, .42), (.77, .67), (.58, .93), (.23, .87)]],
    6: [[(.66, .07), (.36, .35), (.25, .7), (.48, .94), (.74, .74), (.55, .52), (.28, .66)]],
    7: [[(.22, .09), (.78, .09), (.45, .95)]],
    8: [[(.5, .48), (.28, .28), (.5, .06), (.72, .28), (.5, .48), (.24, .73), (.5, .95), (.76, .73), (.5, .48)]],
    9: [[(.72, .3), (.5, .07), (.27, .28), (.48, .5), (.72, .3), (.66, .95)]],
}
HABITS = {     # how some writers do it instead
    1: [[(.52, .07), (.5, .94)]],
    4: [[(.27, .08), (.23, .56), (.8, .56)], [(.66, .08), (.63, .95)]],
    7: [[(.22, .09), (.78, .09), (.45, .95)], [(.36, .5), (.74, .5)]],
}


def dice(seed):
    """A small random number generator. The page's widget has the same one."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def far(x, y, a, b):
    """The distance from a point to the line piece between a and b."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-12)
    t = 0 if t < 0 else 1 if t > 1 else t
    return math.sqrt((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2)


def paint(strokes, pen):
    """Ink per pixel, in ninths: full inside the pen's width, then fading over one pixel."""
    pieces = [(a, b) for stroke in strokes for a, b in zip(stroke, stroke[1:])]
    out = []
    for row in range(8):
        for column in range(8):
            ink = 1 + pen - min(far(column + .5, row + .5, a, b) for a, b in pieces)
            out.append(math.floor(9 * max(0, min(1, ink)) + .5) / 9)
    return out


def write_digits(writer, times=2):
    """Everything one made-up writer writes: each digit `times` times, as (image, digit, writer)."""
    roll = dice(writer * 7919 + 13)
    for _ in range(3):
        roll()
    slant, width, tall = .5 * roll() - .25, .72 + .36 * roll(), .82 + .22 * roll()
    pen, wobble = .1 + .4 * roll(), .02 + .07 * roll()
    habit = {digit: roll() < .4 for digit in (1, 4, 7)}
    made = []
    for _ in range(times):
        for digit in range(10):
            turn, right, down = .3 * roll() - .15, 1.4 * roll() - .7, 1.2 * roll() - .6
            c, s = math.cos(turn), math.sin(turn)
            strokes = []
            for stroke in HABITS[digit] if habit.get(digit) else STROKES[digit]:
                points = []
                for x, y in stroke:
                    x, y = (x - .5 + wobble * (2 * roll() - 1)) * width, (y - .5 + wobble * (2 * roll() - 1)) * tall
                    x -= slant * y
                    points.append((4 + 7 * (c * x - s * y) + right, 4 + 7 * (s * x + c * y) + down))
                strokes.append(points)
            made.append((paint(strokes, pen), digit, writer))
    return made


def many(writers, times=2):
    return [example for writer in writers for example in write_digits(writer, times)]


def show(images, captions=None, shades=" .:-=+*#%@"):
    """Prints images side by side, six to a line."""
    for start in range(0, len(images), 6):
        group = images[start:start + 6]
        if captions:
            print("  ".join(f"{str(c):<16}" for c in captions[start:start + 6]))
        for row in range(8):
            print("  ".join("".join(shades[round(9 * v)] * 2 for v in image[8 * row:8 * row + 8]) for image in group))
        print()


# ---------- a network with one hidden layer and ten outputs ----------

def new_net(hidden=16, seed=1, inputs=64, outputs=10):
    """Small random weights, biases at zero."""
    roll = dice(seed * 7919 + 1)
    size = 1 / math.sqrt(inputs)
    return {"W": [[size * (2 * roll() - 1) for _ in range(inputs)] for _ in range(hidden)], "B": [0.0] * hidden,
            "V": [[size * (2 * roll() - 1) for _ in range(hidden)] for _ in range(outputs)], "C": [0.0] * outputs}


def softmax(scores):
    top = max(scores)
    powers = [math.exp(s - top) for s in scores]
    total = sum(powers)
    return [p / total for p in powers]


def forward(net, image):
    """The hidden answers, and one probability per digit."""
    seen = [(i, v) for i, v in enumerate(image) if v]               # paper adds nothing, so skip it
    hidden = []
    for w, b in zip(net["W"], net["B"]):
        z = b
        for i, v in seen:
            z += w[i] * v
        hidden.append(z if z > 0 else 0.0)
    return hidden, softmax([sum(v * h for v, h in zip(row, hidden)) + c for row, c in zip(net["V"], net["C"])])


def learn_one(net, image, digit, rate):
    """One step of gradient descent on one image. Changes the net, returns the loss before the step."""
    hidden, p = forward(net, image)
    blame = [q - (k == digit) for k, q in enumerate(p)]             # slope of the loss for each of the ten scores
    back = [0.0] * len(hidden)
    for k, d in enumerate(blame):
        row = net["V"][k]
        for j, h in enumerate(hidden):
            if h:
                back[j] += d * row[j]
                row[j] -= rate * d * h
        net["C"][k] -= rate * d
    seen = [(i, v) for i, v in enumerate(image) if v]
    for j, h in enumerate(hidden):
        if h:                                                       # a neuron at 0 passes no blame on
            w, d = net["W"][j], rate * back[j]
            for i, v in seen:
                w[i] -= d * v
            net["B"][j] -= d
    return -math.log(max(p[digit], 1e-12))


def shuffled(items, roll):
    """The same items in another order."""
    items = list(items)
    for i in range(len(items) - 1, 0, -1):
        j = int(roll() * (i + 1))
        items[i], items[j] = items[j], items[i]
    return items


def train(net, examples, rounds, rate=.1, seed=1):
    """`rounds` passes over the examples, in a new order each time. The rate falls to almost 0 on the way.

    Changes the net and returns it.
    """
    roll = dice(seed * 104729 + 7)
    for k in range(rounds):
        for image, digit, *_ in shuffled(examples, roll):
            learn_one(net, image, digit, rate * (1 - k / rounds))
    return net


def moved(image, right=0, down=0):
    """The same image, some pixels to the right and down (negative: left and up). Paper fills the gap."""
    return [image[8 * (r - down) + c - right] if 0 <= r - down < 8 and 0 <= c - right < 8 else 0.0
            for r in range(8) for c in range(8)]


def guess(net, image):
    p = forward(net, image)[1]
    return p.index(max(p))


def right(net, examples):
    """The share of examples the net gets right."""
    return sum(guess(net, image) == digit for image, digit, *_ in examples) / len(examples)


def mean_loss(net, examples):
    return sum(-math.log(max(forward(net, image)[1][digit], 1e-12)) for image, digit, *_ in examples) / len(examples)


# ---------- two simple things to beat ----------

def average_images(examples):
    """For each digit, the average of its images."""
    out = {}
    for digit in range(10):
        own = [image for image, d, *_ in examples if d == digit]
        out[digit] = [sum(column) / len(own) for column in zip(*own)]
    return out


def closest(averages, image):
    """The digit whose average image is nearest."""
    return min(averages, key=lambda d: sum((a - b) ** 2 for a, b in zip(averages[d], image)))
