"""Five items of three public benchmarks, their marking rules, and two published runs, for 11-evals/public-benchmarks.

REAL, copied on 2026-12-26:
  GSM8K         two items of the test file, github.com/openai/grade-school-math (MIT licence). The two ways to find the
                answer are the regular expressions of EleutherAI's lm-evaluation-harness, task gsm8k, version 3.0.
  MMLU-Pro      two items of huggingface.co/datasets/TIGER-Lab/MMLU-Pro (MIT licence). letter() is level 1 of the
                project's compute_accuracy.py. That script picks a random letter when it finds none; ours returns None.
  SWE-bench Verified   the item astropy__astropy-12907: issue, fix, and the names of its tests.
                The functions coord_matrix, cstack and cdot and the tests come from astropy, Copyright (c) 2011-2026,
                Astropy Developers, 3-clause BSD licence (github.com/astropy/astropy, LICENSE.rst). They are shortened
                and use lists where astropy uses NumPy, and a small Model class of ours stands in for its models. So 13 re-created tests run here, not the
                official harness, which builds the whole project in a container. Two of the item's 15 tests are left out:
                test_arith_oper and test_custom_model_separable do not touch the function that is fixed.
  RUN_OLD, RUN_NEW     published results of GPT 5.2 at high effort on the 500 tasks, from the data in www.swebench.com:
                mini-SWE-agent 1.17.2 (2025-12-11) and 2.0.0 (2026-02-17). One digit per task, 1 = resolved.
  GPT5_RUNS     METR's runs of GPT-5 on 228 tasks, Time Horizon 1.1, github.com/METR/eval-analysis-public.
                METR licenses the data of its time horizon page under CC BY 4.0.
OURS: every reply in SAME_18 is typed by us, and so is every wrong patch. No model runs here.
"""
import math
import re

# ----- GSM8K: the answer is a number ------------------------------------------------------------------

GSM8K = [
    {"id": "gsm8k-1", "answer": "18", "question": "Janet’s ducks lay 16 eggs per day. She eats three for breakfast every morning and bakes muffins for her friends every day with four. She sells the remainder at the farmers' market daily for $2 per fresh duck egg. How much in dollars does she make every day at the farmers' market?"},
    {"id": "gsm8k-3", "answer": "70000", "question": "Josh decides to try flipping a house.  He buys a house for $80,000 and then puts in $50,000 in repairs.  This increased the value of the house by 150%.  How much profit did he make?"},
]
STRICT = r"#### (\-?[0-9\.\,]+)"
FLEXIBLE = r"(-?[$0-9.,]{2,})|(-?[0-9]+)"


def clean(number):
    """Without commas, dollar signs and a full stop at the end."""
    return re.sub(r"\.$", "", re.sub(r"[,$]", "", number)).strip()


def strict(reply):
    """The number after ####, or None."""
    found = re.search(STRICT, reply)
    return clean(found.group(1)) if found else None


def flexible(reply):
    """The last number anywhere in the reply, or None."""
    found = [a or b for a, b in re.findall(FLEXIBLE, reply)]
    return clean(found[-1]) if found else None


SAME_18 = [  # typed by us. All six say 18
    "She sells 16 - 3 - 4 = 9 eggs and makes 9 * 2 = 18 dollars.\n#### 18",
    "The answer is 18.",
    "She makes **$18** every day.",
    "#### $18",
    "She makes $18 a day by selling 9 eggs at $2.",
    "Eighteen dollars.",
]

# ----- MMLU-Pro: the answer is a letter ---------------------------------------------------------------

MMLU_PRO = [
    {"id": "mmlu-pro-97", "answer": "F", "question": "What is the net cost of a tape recorder whose list price is $32 and on which the discount rate is 30%?",
     "options": ["$20.00", "$30.00", "$18.40", "$24.00", "$32.00", "$22.40", "$9.60", "$10.00", "$26.40", "$28.00"]},
    {"id": "mmlu-pro-83", "answer": "D", "question": "As what is ensuring that one individual does not carry the burden of a whole work task referred to?",
     "options": ["Work delegation", "Workload balancing", "Work distribution", "Work specialisation", "Work rotation", "Work redundancy", "Work shift", "Work division", "Work schedule", "Work design"]},
]


def letter(reply):
    found = re.search(r"answer is \(?([A-J])\)?", reply)
    return found.group(1) if found else None


# ----- SWE-bench Verified: the answer is a patch, and tests decide ------------------------------------


class Model:
    """Our stand-in for an astropy model: how many inputs and outputs, and do they mix?"""

    def __init__(self, n_inputs, n_outputs, separable, mapping=None):
        self.n_inputs, self.n_outputs, self.separable, self.mapping = n_inputs, n_outputs, separable, mapping

    def __and__(self, other):
        return Compound(self, "&", other)          # side by side

    def __or__(self, other):
        return Compound(self, "|", other)          # one after the other


class Compound(Model):
    def __init__(self, left, op, right):
        side = op == "&"
        super().__init__(left.n_inputs + right.n_inputs if side else left.n_inputs,
                         left.n_outputs + right.n_outputs if side else right.n_outputs, None)
        self.left, self.op, self.right = left, op, right


def outputs(x):
    return x.n_outputs if isinstance(x, Model) else len(x)


def zeros(rows, columns):
    return [[0] * columns for _ in range(rows)]


def place(table, block, bottom_right=False):
    """Writes the small table `block` into the top left corner, or into the bottom right one."""
    down = len(table) - len(block) if bottom_right else 0
    across = len(table[0]) - len(block[0]) if bottom_right else 0
    for i, row in enumerate(block):
        for j, value in enumerate(row):
            table[down + i][across + j] = value
    return table


def coord_matrix(model, pos, noutp):
    """A table for one simple model: rows are outputs, columns are inputs, 1 means the output depends on the input."""
    if model.mapping is not None:
        block = [[int(j == i) for j in range(model.n_inputs)] for i in model.mapping]
    elif model.separable:
        block = [[int(j == i) for j in range(model.n_inputs)] for i in range(model.n_outputs)]
    else:
        block = [[1] * model.n_inputs for _ in range(model.n_outputs)]
    return place(zeros(noutp, model.n_inputs), block, pos == "right")


def make_cstack(block):
    """The function with the bug. `block(right)` is what the faulty line puts into the table. astropy had 1 everywhere."""

    def cstack(left, right):
        noutp = outputs(left) + outputs(right)
        cleft = coord_matrix(left, "left", noutp) if isinstance(left, Model) else place(zeros(noutp, len(left[0])), left)
        if isinstance(right, Model):
            cright = coord_matrix(right, "right", noutp)
        else:
            cright = place(zeros(noutp, len(right[0])), block(right), bottom_right=True)
        return [a + b for a, b in zip(cleft, cright)]

    return cstack


def cdot(left, right):
    left, right = right, left
    a = coord_matrix(left, "left", left.n_outputs) if isinstance(left, Model) else left
    b = coord_matrix(right, "right", right.n_outputs) if isinstance(right, Model) else right
    return [[sum(x * y for x, y in zip(row, column)) for column in zip(*b)] for row in a]


def depends(model, cstack):
    """Which output depends on which input? 1 or 0. astropy calls it separability_matrix."""

    def walk(m):
        if isinstance(m, Compound):
            return (cstack if m.op == "&" else cdot)(walk(m.left), walk(m.right))
        return coord_matrix(m, "left", m.n_outputs)

    if model.n_inputs == 1 and model.n_outputs > 1:
        return [[1]] * model.n_outputs
    return [[int(value != 0) for value in row] for row in walk(model)]


sh1 = sh2 = scl1 = scl2 = p1 = Model(1, 1, True)   # shift, scale, a polynomial in x: one in, one out
rot = Model(2, 2, False)                           # a rotation: both outputs need both inputs
p2 = p22 = Model(2, 1, False)                      # a polynomial in x and y
map1, map2, map3 = Model(2, 4, False, (0, 1, 0, 1)), Model(2, 3, False, (0, 0, 1)), Model(1, 2, False, (0, 0))
_pair = [[1, 0], [1, 0], [0, 1]]
_four = [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
_five = [[1, 1, 0, 0, 0], [1, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]]
COMPOUND = [  # in the order of the test file after the fix. The number is the one in the test's name
    (map3 & sh1 | rot & sh1 | sh1 & sh2 & sh1, _pair),
    (sh1 & sh2 | rot | map1 | p2 & p22, [[1, 1], [1, 1]]),
    (map2 | rot & scl1, _pair),
    (sh1 & sh2 | map2 | rot & scl1, _pair),
    (map3 | sh1 & sh2 | scl1 & scl2, [[1], [1]]),
    (map2 | p2 & sh1, [[1, 0], [0, 1]]),
    (rot & (sh1 & sh2), _four),
    (rot & sh1 & sh2, _four),
    ((rot & sh1) & sh2, _four),
    (rot & sh1 & (scl1 & scl2), _five),
]


def _same(got, want):
    return got == want


def _coord(cstack):
    cases = [(p2, "left", 2, [[1, 1], [0, 0]]), (p2, "right", 2, [[0, 0], [1, 1]]), (p1, "left", 2, [[1], [0]]), (p1, "left", 1, [[1]]),
             (sh1, "right", 2, [[0], [1]]), (sh1, "right", 3, [[0], [0], [1]]), (map3, "left", 2, [[1], [1]]), (map3, "left", 3, [[1], [1], [0]])]
    return all(_same(coord_matrix(m, pos, n), want) for m, pos, n, want in cases)


def _cdot(cstack):
    return _same(cdot(sh1, scl1), [[1]]) and _same(cdot(rot, p2), [[2, 2]]) and _same(cdot(rot, rot), [[2, 2], [2, 2]]) and _same(cdot(map3, rot), [[2], [2]])


def _cstack(cstack):
    return (_same(cstack(sh1, scl1), [[1, 0], [0, 1]]) and _same(cstack(sh1, rot), [[1, 0, 0], [0, 1, 1], [0, 1, 1]])
            and _same(cstack(rot, sh1), [[1, 1, 0], [1, 1, 0], [0, 0, 1]]))


TESTS = {"test_coord_matrix": _coord, "test_cdot": _cdot, "test_cstack": _cstack}
for _k, (_model, _want) in enumerate(COMPOUND):
    TESTS[f"test_separable[{_k}]"] = lambda cstack, m=_model, w=_want: _same(depends(m, cstack), w)
FAIL_TO_PASS = ["test_separable[6]", "test_separable[9]"]           # they fail before the fix and must pass after it
PASS_TO_PASS = [name for name in TESTS if name not in FAIL_TO_PASS]  # they pass before and must still pass


def run_tests(cstack):
    """{test: passed}. A test that raises an error has failed."""
    results = {}
    for name, test in TESTS.items():
        try:
            results[name] = bool(test(cstack))
        except (ValueError, IndexError, TypeError):
            results[name] = False
    return results


# ----- two published runs of one model ----------------------------------------------------------------

_RUNS = {  # repository: (tasks, old run, new run). Hexadecimal of a 1 and then one binary digit per task, in the order of the task ids
    "astropy": (0x635B74, 0x637374),
    "django": (0xDD78FBDBF69FEB62FBFF9ECE7F9FFAF372FB6B8DBFFFB3FCFD9FBEEFDF, 0x997CFFDBF6BFFF63FF7F9EEE7FDFFAE377BF6BAFBFFBB3FCFF9FBEEFDF),
    "matplotlib": (0x7876FDF76, 0x7976FDD56),
    "seaborn": (0x5, 0x4),
    "flask": (0x3, 0x3),
    "requests": (0x186, 0x1F8),
    "xarray": (0x7FF7E3, 0x7FFE63),
    "pylint": (0x42C, 0x429),
    "pytest": (0xEF2EF, 0xEF7FF),
    "scikit-learn": (0x1FFFFED5B, 0x1DFDF7F5B),
    "sphinx": (0x1B6C75F7AFAF, 0x172C75F7EFAF),
    "sympy": (0xFFFCC5F2FB0FE693FBF, 0x877C8DF2F32FE6B3FBE),
}
RUN_OLD = {repo: [int(d) for d in bin(old)[3:]] for repo, (old, _) in _RUNS.items()}
RUN_NEW = {repo: [int(d) for d in bin(new)[3:]] for repo, (_, new) in _RUNS.items()}


def all_tasks(run):
    return [passed for tasks in run.values() for passed in tasks]


# ----- METR: how long are the tasks that a model can do? ----------------------------------------------

_GPT5 = """0.01992:6/6:31 0.02746:6/6:31 0.02846:6/6:31 0.02929:6/6:31 0.032:6/6:31 0.03204:6/6:31 0.03586:6/6:31 0.03753:6/6:31
0.04248:6/6:31 0.04285:6/6:31 0.0434:6/6:31 0.0437:6/6:31 0.04409:6/6:52 0.04416:6/6:31 0.04709:6/6:31 0.05257:6/6:31 0.05408:6/6:31
0.05519:6/6:31 0.05832:6/6:31 0.05934:6/6:31 0.06119:6/6:31 0.06371:6/6:52 0.06381:6/6:31 0.06471:6/6:31 0.06564:6/6:52 0.06645:6/6:31
0.0678:6/6:31 0.06782:6/6:31 0.06863:6/6:31 0.06919:6/6:44 0.06946:6/6:52 0.07052:6/6:44 0.0775:6/6:31 0.08071:6/6:31 0.08075:6/6:31
0.08197:6/6:44 0.08456:6/6:52 0.08513:6/6:44 0.08515:6/6:44 0.09471:6/6:31 0.09484:6/6:44 0.09637:6/6:52 0.09725:6/6:52 0.09852:6/6:44
0.1006:6/6:44 0.1065:6/6:44 0.1317:6/6:46 0.1343:6/6:31 0.1523:6/6:46 0.1577:6/6:31 0.1635:6/6:46 0.1691:6/6:31 0.1696:6/6:44
0.172:6/6:31 0.1732:6/6:31 0.196:6/6:46 0.2022:6/6:46 0.2057:6/6:46 0.2551:6/6:46 0.2737:6/6:46 0.282:6/6:31 0.2984:6/6:46 0.4043:6/6:31
0.43:6/6:31 0.4612:6/6:31 0.7204:6/6:31 0.954:4/4:85 1:4/4:104 1:4/4:104 1.085:4/4:146 1.784:4/4:146 1.869:4/4:146 1.995:4/4:207
2:2/4:104 2:4/4:104 2.102:4/4:85 2.119:4/4:78 2.389:4/4:93 2.919:4/4:78 3.044:4/4:93 3.113:1/4:146 3.263:4/4:146 4.091:4/4:146
4.525:4/4:207 5.132:4/4:146 5.553:4/4:93 6:3/4:78 6:4/4:78 6:4/4:78 6:4/4:78 6:4/4:78 6:4/4:78 6:4/4:78 6.087:4/4:78 6.276:4/4:146
6.517:4/4:85 6.684:4/4:120 7.18:4/4:78 7.571:4/4:120 7.866:4/4:207 8.124:4/4:104 8.152:3/4:85 8.533:4/4:207 9.007:4/4:85 9.361:4/4:120
9.74:4/4:207 10:0/4:85 10:0/4:85 10.15:4/4:85 11.23:4/4:207 12.04:4/4:85 12.11:4/4:120 12.18:4/4:78 12.44:3/4:120 12.81:4/4:120
13.73:4/4:120 14.5:4/4:85 14.74:4/4:207 14.77:4/4:85 15:3/4:146 15.99:4/4:120 16:4/4:120 16.66:4/4:146 17.36:4/4:93 17.6:4/4:85
18.46:4/4:146 20.7:4/4:85 20.92:4/4:85 22:4/4:146 22.2:4/4:120 24.47:1/4:146 25:4/4:93 25.19:4/4:85 26.95:4/4:146 27:2/4:120
27.43:4/4:207 27.77:4/4:85 30:4/4:146 30.23:4/4:120 32.44:4/4:85 36.72:4/4:85 38.51:4/4:78 39.16:4/4:104 40.65:4/4:104 43.73:4/4:69
45:4/4:120 45.26:4/4:120 46.44:4/4:69 47:4/4:146 49.19:4/4:207 49.35:4/4:85 50.57:4/4:207 52.14:3/4:207 53.93:4/4:85 58.74:1/4:69
60:4/4:146 63.87:3/4:85 65.13:1/4:78 79.86:3/4:146 83.22:4/4:120 87.31:2/4:146 90:3/11:53 90:4/4:120 90.46:4/4:69 95.45:4/4:120
110.1:0/4:207 120:0/4:207 129.3:0/4:104 137.9:1/4:207 146.5:0/4:146 171.4:2/4:69 180:0/4:69 180:0/4:120 240:0/4:120 240:0/4:207
240:0/4:207 240:0/4:207 240:0/4:207 247.8:2/4:69 265:4/4:146 270:0/4:146 300:0/4:120 300:4/4:146 306.7:3/4:146 310.9:4/4:146
319.5:3/4:146 345.6:0/4:207 360:0/4:207 360:3/4:207 360:4/4:146 360:4/4:146 360:4/5:68 391.4:0/4:120 403.5:0/4:69 450:4/4:207
455.2:1/4:207 466.7:4/4:120 480:0/4:85 480:0/4:120 480:0/4:207 480:0/4:207 480:0/4:207 480:0/4:207 480:0/6:56 480:2/4:104 480:2/4:104
480:3/4:207 480:4/4:104 480:4/4:104 484.3:0/4:207 493:4/4:207 521.5:0/4:120 600:0/4:120 600:0/4:146 600:0/5:166 600:4/4:146
600:4/4:146 660:1/4:207 665:0/5:55 720:4/4:146 870:0/4:207 877:4/4:207 925.6:0/4:207 960:0/4:146 1080:0/4:120 1112:0/4:120
1200:0/4:207 1800:1/4:207"""


def _task(part):
    minutes, runs, weight = part.split(":")
    passed, tried = runs.split("/")
    return float(minutes), int(passed), int(tried), float(weight)


GPT5_RUNS = [_task(part) for part in _GPT5.split()]   # (minutes a person needs, runs that passed, runs, METR's weight)


def fit(data):
    """Logistic regression of success on log2(minutes), weighted as METR does. Returns a and b of p = 1 / (1 + e^-(a + b x))."""
    a = b = 0.0
    size = sum(n * w for _, _, n, w in data)
    for _ in range(40):                                # Newton's method
        g0 = g1 = h00 = h01 = h11 = 0.0
        for minutes, k, n, w in data:
            x, w = math.log2(minutes), w / size
            p = 1 / (1 + math.exp(-(a + b * x)))
            miss, v = w * (k - n * p), w * n * p * (1 - p)
            g0, g1, h00, h01, h11 = g0 + miss, g1 + miss * x, h00 + v, h01 + v * x, h11 + v * x * x
        det = h00 * h11 - h01 * h01
        a, b = a + (h11 * g0 - h01 * g1) / det, b + (h00 * g1 - h01 * g0) / det
    return a, b
