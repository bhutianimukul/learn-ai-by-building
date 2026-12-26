"""RL basics 2: a small game solved by code. Q-learning on a grid world.

Run:  python rl-a-small-game.py          about three seconds, no key, no network

Needs only the Python standard library, code/_lib/bandit.py and code/_lib/grid_world.py.

The idea: a reward at the end of twenty moves has to reach the choices made at the start. Keep a
number for every move on every square. After each move, push that number towards the reward plus
0.9 times the best number on the next square. What is known walks back from the goal, about one
square per visit.

Every number printed here is asserted, so the file fails if the lesson's numbers stop being true.
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bandit import Dice, average, epsilon_greedy
from grid_world import BONUS_MAP, NAMES, GridWorld, new_table, q_learn, show, show_values, walk

SHORT = [1, 1, 0, 1, 1, 2]         # right, right, up, right, right, down


def random_games(games=1000):
    env, dice, wins = GridWorld(), Dice(0), 0
    for _ in range(games):
        env.reset()
        for _ in range(200):
            _, reward, done = env.step(dice.below(4))
            if done:
                break
        wins += reward == 1
    return wins


def route_length(games, seed):
    env = GridWorld()
    path, total = walk(env, q_learn(env, games, seed)[0])
    return len(path) - 1 if total == 1 else "no goal"


def solve(env, gamma=0.9, sweeps=50):
    """Value iteration: the exact table, from the rules, without playing."""
    q = new_table(env)
    for _ in range(sweeps):
        for state in env.states:
            if not env.is_end(state):
                for action in range(4):
                    after, reward, done = env.look(state, action)
                    q[state][action] = reward if done else reward + gamma * max(q[after])
    return q


def compare(seed, on_policy, games=1000, epsilon=0.2, gamma=0.9, step=0.1):
    """Share of the later games that end in a pit, and the preferred first move."""
    env, dice = GridWorld(), Dice(seed)
    q, falls = new_table(env), 0
    for game in range(games):
        state = env.reset()
        action = epsilon_greedy(q[state], epsilon, dice)
        for _ in range(200):
            after, reward, done = env.step(action)
            following = epsilon_greedy(q[after], epsilon, dice)
            next_worth = q[after][following] if on_policy else max(q[after])
            target = reward if done else reward + gamma * next_worth
            q[state][action] += step * (target - q[state][action])
            state, action = after, following
            if done:
                break
        falls += game >= games // 2 and reward == -1
    return falls / (games - games // 2), NAMES[q[env.start].index(max(q[env.start]))]


def main():
    wins = random_games()
    print(f"1. Random moves reach the goal in {wins} of 1,000 games")
    assert wins == 37

    print("\n2. The short route, walked four times from an empty table")
    env, q = GridWorld(), new_table(GridWorld())
    for number in range(1, 5):
        state = env.reset()
        for action in SHORT:
            after, reward, done = env.step(action)
            target = reward if done else reward + 0.9 * max(q[after])
            q[state][action] += 0.5 * (target - q[state][action])
            state = after
        values = [round(max(q[s]), 3) for s in [(3, 0), (3, 1), (3, 2), (2, 2), (2, 3), (2, 4)]]
        print("   walk", number, values)
    assert values == [0.0, 0.0, 0.046, 0.253, 0.619, 0.938]

    print("\n3. 200 games, seed 0")
    q, lengths = q_learn(env, 200, 0)
    print("   first games:", lengths[:8], "  last games:", lengths[-8:])
    print(show(env, q))
    print(show_values(env, q))
    assert lengths[:8] == [7, 19, 5, 4, 22, 42, 20, 45]
    assert round(max(q[(3, 0)]), 2) == 0.59 == round(0.9 ** 5, 2)

    print("\n4. 100 learners: moves on the route they found")
    want = {10: {7: 60, 6: 36, "no goal": 2, 9: 2}, 50: {6: 90, 10: 6, 8: 4}, 200: {6: 94, 10: 6}}
    for games, expected in want.items():
        got = Counter(route_length(games, seed) for seed in range(100))
        print(f"   after {games:3} games: {dict(got.most_common())}")
        assert got == expected

    print("\n5. A bonus square on the way")
    env = GridWorld(BONUS_MAP)
    for seed in range(20):
        q, _ = q_learn(env, 100, seed)
        path, total = walk(env, q, limit=30)
        assert path[-1] == (2, 0) and round(total, 1) == 9.0 and round(max(q[(2, 0)]), 2) == 3.0
    print("   20 of 20 learners stay on the bonus: 9.0 in 30 moves, and never the goal")

    print("\n6. Gamma 0.9 and gamma 0")
    env = GridWorld()
    for gamma, squares, moves in [(0.9, 13, 6.3), (0, 1, 49.0)]:
        above = sum(max(row) > 0 for row in q_learn(env, 200, 0, gamma=gamma)[0].values())
        late = average(average(q_learn(env, 200, seed, gamma=gamma)[1][-50:]) for seed in range(12))
        print(f"   gamma {gamma}: {above} squares above 0, late games take {late:.1f} moves")
        assert above == squares and round(late, 1) == moves

    print("\n7. The exact table, from the rules")
    exact, (learned, _) = solve(env), q_learn(env, 200, 0)
    print(show_values(env, exact))
    route, _ = walk(env, learned)

    def gap(states):
        return max(abs(max(exact[s]) - max(learned[s])) for s in states)
    print(f"   largest gap on the learned route {gap(route[:-1]):.3f}, anywhere {gap(s for s in env.states if not env.is_end(s)):.2f}")
    assert gap(route[:-1]) < 0.0005 and round(gap(s for s in env.states if not env.is_end(s)), 2) == 0.81

    print("\n8. Q-learning against Sarsa, 12 seeds, exploring 2 moves in 10")
    for name, on_policy, expected in [("Q-learning", False, (0.22, 12, 0)), ("Sarsa", True, (0.12, 5, 7))]:
        results = [compare(seed, on_policy) for seed in range(12)]
        falls, first = average(f for f, _ in results), [m for _, m in results]
        print(f"   {name:10} falls in {falls:.0%} of games. First move right {first.count('right')}, up {first.count('up')}")
        assert (round(falls, 2), first.count("right"), first.count("up")) == expected
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()
