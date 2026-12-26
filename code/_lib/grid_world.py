"""A small grid game with a reset and a step, and the tools to look at what was learned. Plain Python.

Built by the lesson 6-post-training/rl-a-small-game, and used by the lessons after it.
Load it together with bandit.py, which holds Dice and epsilon_greedy: uses="bandit,grid_world".

    env = GridWorld(MAP)
    state = env.reset()                          # (row, column) of the start
    state, reward, done = env.step(1)            # 0 up, 1 right, 2 down, 3 left

Rewards: +1 on G, -1 on X, 0 for every other move. G and X end the game. Walking into a wall
or off the map leaves you where you are.
"""
try:
    from bandit import Dice, epsilon_greedy, pick_best
except ImportError:
    pass          # on the lesson page bandit.py has already run in the same place

MAP = [".....",         # S start, G goal, X pit, # wall
       ".##..",
       ".X...",
       "S..XG"]
BONUS_MAP = [".....",   # the same map, with a bonus square just above the start
             ".##..",
             "BX...",
             "S..XG"]
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]
NAMES = ["up", "right", "down", "left"]
ARROWS = "^>v<"


class GridWorld:
    def __init__(self, rows=MAP, slip=0.0, seed=0, bonus=0.3):
        """`slip` is the chance that a move goes to one side instead. `B` on a map pays `bonus` on every visit."""
        self.rows, self.slip, self.bonus = rows, slip, bonus
        self.dice = Dice(1000 + seed)
        self.states = [(r, c) for r, row in enumerate(rows) for c, cell in enumerate(row) if cell != "#"]
        self.start = next(s for s in self.states if self.cell(s) == "S")
        self.n = len(MOVES)
        self.state = self.start

    def cell(self, state):
        return self.rows[state[0]][state[1]]

    def is_end(self, state):
        return self.cell(state) in "GX"

    def look(self, state, action):
        """Where this move leads, without slipping and without playing: (next state, reward, done)."""
        r, c = state[0] + MOVES[action][0], state[1] + MOVES[action][1]
        if not (0 <= r < len(self.rows) and 0 <= c < len(self.rows[0])) or self.rows[r][c] == "#":
            r, c = state
        reward = {"G": 1, "X": -1, "B": self.bonus}.get(self.rows[r][c], 0)
        return (r, c), reward, self.is_end((r, c))

    def outcomes(self, state, action):
        """Every (probability, next state, reward, done) of one move, slips included."""
        ways = [(1 - self.slip, action), (self.slip / 2, (action + 1) % 4), (self.slip / 2, (action + 3) % 4)]
        return [(p, *self.look(state, a)) for p, a in ways if p > 0]

    def reset(self):
        self.state = self.start
        return self.state

    def step(self, action):
        if self.slip and self.dice.random() < self.slip:
            action = (action + (1 if self.dice.random() < 0.5 else 3)) % 4
        self.state, reward, done = self.look(self.state, action)
        return self.state, reward, done


def new_table(env):
    """One row per square, one number per move, all 0."""
    return {state: [0.0] * env.n for state in env.states}


def q_learn(env, episodes, seed, gamma=0.9, step_size=0.5, epsilon=0.1, limit=200, table=None):
    """Q-learning. Returns the table and the number of moves of every episode."""
    q, dice, lengths = table or new_table(env), Dice(seed), []
    for _ in range(episodes):
        state = env.reset()
        for moves in range(1, limit + 1):
            action = epsilon_greedy(q[state], epsilon, dice)
            after, reward, done = env.step(action)
            target = reward if done else reward + gamma * max(q[after])
            q[state][action] += step_size * (target - q[state][action])
            state = after
            if done:
                break
        lengths.append(moves)
    return q, lengths


def walk(env, q, limit=30, seed=0):
    """Play once, always taking the best move. Returns the squares visited and the total reward."""
    dice, state = Dice(seed), env.reset()
    path, total = [state], 0
    for _ in range(limit):
        state, reward, done = env.step(pick_best(q[state], dice))
        path.append(state)
        total += reward
        if done:
            break
    return path, total


def show(env, q):
    """The map, with the best move of every square. A dot means nothing learned there yet."""
    lines = []
    for r, row in enumerate(env.rows):
        line = ""
        for c, cell in enumerate(row):
            if cell in "#GX":
                line += cell
            else:
                values = q[(r, c)]
                line += ARROWS[values.index(max(values))] if any(values) else "."
        lines.append(" ".join(line))
    return "\n".join(lines)


def show_values(env, q):
    """The map, with the value of the best move of every square."""
    lines = []
    for r, row in enumerate(env.rows):
        cells = [f"{cell * 3:>6}" if cell in "#GX" else f"{max(q[(r, c)]):6.2f}" for c, cell in enumerate(row)]
        lines.append("".join(cells))
    return "\n".join(lines)
