"""A bandit: one choice, one reward, again and again. Plain Python.

Built by the lesson 6-post-training/rl-rewards-and-policies, and used by the lessons after it.

    bandit = Bandit(RATES, seed=1)
    reward = bandit.pull(2)                      # one try, one number: 1 or 0
    state = bandit.reset()                       # the same thing in the shape every environment has
    state, reward, done = bandit.step(2)         # grid_world.py has the same two methods

The users are simulated: each one is a random number compared with a rate.
"""


class Dice:
    """A seeded random number generator (mulberry32). The widgets use the same one, so page and cells agree."""

    def __init__(self, seed):
        self.state = seed & 0xFFFFFFFF

    def random(self):
        """A number from 0 up to, not including, 1."""
        self.state = (self.state + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.state
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return (t ^ (t >> 14)) / 4294967296

    def below(self, n):
        """A whole number from 0 to n - 1, each as likely as the others."""
        return int(self.random() * n)


STYLES = ["steps", "short", "example"]     # three ways an assistant can answer
RATES = [0.50, 0.35, 0.65]                 # how often each gets a thumbs up. The learner never sees this list


class Bandit:
    def __init__(self, rates, seed):
        self.rates = list(rates)
        self.n = len(self.rates)
        self.dice = Dice(1000 + seed)      # its own dice, apart from the learner's

    def pull(self, action):
        """One user sees this action. 1 for a thumbs up, 0 for none."""
        return 1 if self.dice.random() < self.rates[action] else 0

    def reset(self):
        return 0                           # a bandit has one state, and nothing you do changes it

    def step(self, action):
        return 0, self.pull(action), True  # state, reward, done: every episode is one step long


def pick_best(estimates, dice):
    """The action with the highest estimate. Ties are broken at random."""
    top = max(estimates)
    best = [a for a, value in enumerate(estimates) if value == top]
    return best[dice.below(len(best))] if len(best) > 1 else best[0]


def epsilon_greedy(estimates, epsilon, dice):
    """Explore with probability epsilon, otherwise take the best-looking action."""
    if dice.random() < epsilon:
        return dice.below(len(estimates))
    return pick_best(estimates, dice)


def learn(bandit, epsilon, tries, seed, step_size=None):
    """Choose, act, update, `tries` times. step_size None means the plain average of all rewards."""
    dice = Dice(seed)
    estimates, counts, rewards = [0.0] * bandit.n, [0] * bandit.n, []
    for _ in range(tries):
        action = epsilon_greedy(estimates, epsilon, dice)
        reward = bandit.pull(action)
        counts[action] += 1
        gap = reward - estimates[action]
        estimates[action] += gap * step_size if step_size else gap / counts[action]
        rewards.append(reward)
    return {"estimates": estimates, "counts": counts, "rewards": rewards}


def average(values):
    values = list(values)
    return sum(values) / len(values)


def spread(values):
    """(lowest, middle, highest) of a list of results: what one run can look like."""
    s = sorted(values)
    return s[0], s[len(s) // 2], s[-1]
