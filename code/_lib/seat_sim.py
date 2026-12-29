"""A simulated model server with a fixed number of seats, for the lesson "Continuous batching" (7-inference/continuous-batching).

    static_passes(ANSWERS, 3)                    # ['ABC', 'ABC', '.BC', ...]: who writes a token in each pass
    continuous_passes(ANSWERS, 3)                # the same requests, but a free seat is filled before the next pass
    first, seconds = simulate(chats(300, per_second=10), seats=32)

A SIMULATION. No GPU and no real traffic. The eight answer lengths are invented. chats() draws its lengths and arrival
times from a random generator. simulate() takes the time of a pass from two_phases.py: a best case from published figures.
In a cell, load two_phases first: uses="two_phases,seat_sim". widgets/continuous-batching.js holds a JavaScript copy of
ANSWERS, static_passes and continuous_passes: change both together. Standard library only.
"""
import math
from collections import deque

try:
    pass_ms                                              # already there when a cell loads two_phases.py first
except NameError:
    from two_phases import pass_ms

ANSWERS = {"A": 2, "B": 9, "C": 3, "D": 2, "E": 7, "F": 2, "G": 3, "H": 4}      # request: tokens it will write


def static_passes(answers, seats):
    """Fill the seats, run until the longest answer is done, only then fill them again."""
    names, passes = list(answers), []
    for start in range(0, len(names), seats):
        batch = names[start:start + seats]
        for t in range(max(answers[name] for name in batch)):
            passes.append("".join(name if t < answers[name] else "." for name in batch).ljust(seats, "."))
    return passes


def continuous_passes(answers, seats):
    """Before every pass, give each free seat to the next request."""
    queue, taken, left, passes = list(answers), [None] * seats, dict(answers), []
    while queue or any(taken):
        for i in range(seats):
            if taken[i] is None and queue:
                taken[i] = queue.pop(0)
        passes.append("".join(name or "." for name in taken))
        for i, name in enumerate(taken):
            if name:
                left[name] -= 1
                if left[name] == 0:
                    taken[i] = None
    return passes


def busy(passes):
    """The share of all seats, over all passes, in which somebody writes."""
    row = "".join(passes)
    return 1 - row.count(".") / len(row)


def dice(seed):
    """A repeatable source of random numbers between 0 and 1."""
    state = seed * 7919 + 1

    def roll():
        nonlocal state
        state = state * 48271 % 2147483647
        return state / 2147483647
    return roll


def chats(count, per_second=None, longest=1536, prompt=512, mean=128, seed=1):
    """Made-up requests: (arrives in ms, prompt tokens, answer tokens).

    Answer lengths are exponential, and those above `longest` are drawn again: many short ones, a few very long ones.
    That is the recipe of Anyscale's benchmark (2023). per_second=None: all arrive at once.
    """
    roll, now, made = dice(seed), 0.0, []
    for _ in range(count):
        if per_second:
            now -= 1000 / per_second * math.log(1 - roll())
        answer = longest + 1
        while answer > longest:
            answer = 1 + int(-mean * math.log(1 - roll()))
        made.append((now, prompt, answer))
    return made


def tokens_in_pass(prompts, writers):
    """Whoever joins brings a whole prompt. Whoever writes already brings one token."""
    return sum(prompts) + writers


def simulate(requests, seats, policy="continuous", tokens=tokens_in_pass):
    """Returns (ms from arrival to the first token for each request, seconds until everything is written)."""
    queue, taken, first, clock, at = deque(), {}, [0.0] * len(requests), 0.0, 0
    while at < len(requests) or queue or taken:
        while at < len(requests) and requests[at][0] <= clock:
            queue.append(at)
            at += 1
        if not queue and not taken:
            clock = requests[at][0]                       # nothing to do until the next one arrives
            continue
        joined = []
        if policy == "continuous" or not taken:           # static: nobody joins while anybody is still writing
            while queue and len(taken) + len(joined) < seats:
                joined.append(queue.popleft())
        clock += pass_ms(tokens([requests[i][1] for i in joined], len(taken)))
        for i in list(taken):
            taken[i] -= 1
            if taken[i] == 0:
                del taken[i]
        for i in joined:                                  # the pass that reads the prompt gives the first token
            first[i] = clock - requests[i][0]
            if requests[i][2] > 1:
                taken[i] = requests[i][2] - 1
    return first, clock / 1000


def middle(values):
    return sorted(values)[len(values) // 2]
