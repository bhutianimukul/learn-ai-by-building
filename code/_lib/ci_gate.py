"""Supplied for the lesson 11-evals/regression-gates-in-ci. Standard library only.

A cell loads this file with uses="ci_gate". The lesson's script imports it.

1. RUN_A and RUN_B are REAL grades. They are the verdicts of the check in "Your first eval" on a RECORDING:
   SmolLM2-1.7B-Instruct answered the same 100 support messages under prompts A and B (2026-12-25).
   1 means every field was right. The strings are copies of the ones in eval_stats.py, and the lesson's script
   asserts that they are equal. An id names the template and the variant: acco3d is variant d of template acco3.
2. imaginary_pr() makes grades up from settings we chose. It stands in for a pull request. No model runs.
"""
import math

_A = "0000001000001000001110000011000110100001101000001010001011000000000010000100100000101001000000000000"
_B = "0001001000001000001100001101110110010001001001001110001001000000000010010101100010011001010000001000"
_IDS = ("acco3a ship4b bill1a acco2c ship2b ship3a acco2e bill5d ship5e bug1a bill1c bug4d bug2d bug1c ship3b "
        "ship2a bill5e ship3e acco3e bug2e acco4e ship3c bug4c ship3d acco5a acco3c acco1e bug3d bug2b acco3d "
        "bill1b ship1d bug3e acco1b acco1d bug1b bill3d bug5d ship5d acco5b acco4d bill2a bug3b bill2c bug2a "
        "acco5c bill4a bill4d acco5d ship2e acco2b acco4a acco1c bill3b acco3b acco1a bug3a acco2d bill1d bill2b "
        "acco4c bug5c bill5b bill5c ship2c ship4c ship4a bill3c ship1e ship1a bill4e bug5e bug2c acco5e bill5a "
        "acco2a bug4e bill3e acco4b ship5a bug4b ship5c bug3c bug1d ship4e ship1b ship4d bug1e bill2e bug5b "
        "ship5b bill4c bill3a bill1e bug4a bill2d ship2d bug5a ship1c bill4b").split()

# One run of the eval: {example id: 1 passed, 0 failed}. None means that no grade came back.
RUN_A = {name: int(g) for name, g in zip(_IDS, _A)}
RUN_B = {name: int(g) for name, g in zip(_IDS, _B)}


def change_range(main_passed, new_passed, n, z=1.96):
    """The 95% range of the change in pass rate, new minus main. Below zero means worse.

    The standard error of a difference: add the two squared standard errors, then take the root.
    It treats the two runs as separate sets of examples, which makes it wider than it has to be here."""
    a, b = main_passed / n, new_passed / n
    half = z * math.sqrt(a * (1 - a) / n + b * (1 - b) / n)
    return b - a - half, b - a + half


# ---------- a stand-in for a pull request ----------

_M = 0xFFFFFFFF


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    state = seed & _M

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _M)) & _M
        return ((t ^ (t >> 14)) & _M) / 4294967296
    return draw


def imaginary_pr(seed, n=100, drop=0):
    """Two runs of an eval with n examples: main's, and the pull request's. Returns two dicts of grades.

    In 100 examples: 70 always pass, 20 are flaky and pass on half of their runs, 10 always fail.
    So the true pass rate of main is 80%. The pull request breaks `drop` in 100: they come from
    the ones that always passed, and now always fail. drop=0 is a pull request that changes nothing."""
    draw = rng(seed)
    solid, flaky, lost = round(0.70 * n), round(0.20 * n), round(drop * n / 100)
    main, new = {}, {}
    for i in range(n):
        name = f"e{i:03d}"
        if i < solid:
            main[name], new[name] = 1, int(i >= lost)
        elif i < solid + flaky:
            main[name], new[name] = int(draw() < 0.5), int(draw() < 0.5)
        else:
            main[name], new[name] = 0, 0
    return main, new


def rate(passed, n):
    return f"{passed} of {n} ({passed / n:.0%})"
