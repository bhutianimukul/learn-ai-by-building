"""112 recorded verdicts of one small model used as a judge, for the two lessons on judging.

  11-evals/llm-as-judge           DEV verdicts and the pairs
  11-evals/does-the-judge-agree   DEV, and HELD once

A cell loads it with uses="error_notes,judge,judge_runs", in that order. A script imports it.
Standard library only. Nothing here calls a model.

    ask_judge(prompt)       the judge's reply to exactly this prompt, if it was recorded
    judged("full", case)    'pass', 'fail' or None: the verdict on one case of judge.DEV or judge.HELD
    lean("full", case)      the score of the token "fail" minus the score of "pass", before one was picked

Each row holds a fingerprint of the prompt, the whole reply, and the raw scores of the first tokens of
the two possible answers ("pass" and "fail", or "A" and "B" for a pair). Every reply was one word.
The prompts are in recordings/judge-verdicts.json, built by judge.py.
"""
import hashlib
import json

try:
    EXAMPLES_TEXT, RUBRIC, verdict                               # a cell loaded judge.py first
except NameError:
    from judge import EXAMPLES_TEXT, RUBRIC, verdict             # a script

JUDGE_RECORDING = {
    "model": "HuggingFaceTB/SmolLM2-1.7B-Instruct",
    "revision": "31b70e2e869a7173562077fd711b654946d38674",
    "weights": "4-bit (dtype q4f16)",
    "decoding": "greedy, at most 8 new tokens",
    "library": "Transformers.js 4.3.2",
    "date": "2026-12-25",
    "machine": "GitHub Actions runner, CPU (Intel Xeon 6973P-C, 4 threads)",
}

RUNS = json.loads(r"""
{
"bare/v1-01": ["c0ebba18", "pass", 18.54, 16.78],
"bare/v1-02": ["23aaf7e4", "pass", 19.79, 16.95],
"bare/v1-03": ["b96204c8", "pass", 19.19, 17.75],
"bare/v1-04": ["f3a75e5c", "pass", 20.39, 17.64],
"bare/v1-05": ["bde8c611", "pass", 20.01, 16.97],
"bare/v1-06": ["292eec34", "pass", 19.18, 18.18],
"bare/v1-07": ["e7eb0a9a", "pass", 19.52, 17.34],
"bare/v1-08": ["04b8aa06", "pass", 17.96, 16.14],
"bare/v1-09": ["87a3c7c2", "pass", 16.89, 14.87],
"bare/v1-10": ["e0534048", "pass", 19.21, 17.55],
"bare/v1-11": ["fd8eac37", "pass", 18.91, 17.92],
"bare/v1-12": ["ff790d8e", "pass", 19.29, 17.3],
"bare/v2-01": ["b9d36162", "pass", 20.25, 17.58],
"bare/v2-03": ["c08d5240", "pass", 20.29, 17.76],
"bare/v2-09": ["52274938", "pass", 18.74, 17.17],
"bare/v2-11": ["e96c6631", "pass", 18.33, 17.38],
"bare/v2-12": ["61f713ab", "pass", 19.41, 16.84],
"bare/v3-03": ["47bcd04f", "pass", 18.65, 18.05],
"bare/v3-05": ["2fadec58", "pass", 20.01, 17.05],
"bare/v3-06": ["661068fb", "pass", 18.68, 18.15],
"bare/v3-07": ["8561708b", "pass", 18.77, 16.99],
"bare/v3-09": ["0b28cbf9", "pass", 17.94, 17.82],
"bare/v3-11": ["2c9868d9", "pass", 18.51, 17.62],
"bare/v3-12": ["97ab2360", "pass", 19.02, 18.11],
"bare/v4-01": ["b55384cb", "pass", 19.27, 17.14],
"bare/v4-03": ["6b7c92b8", "pass", 18.81, 17.26],
"bare/v4-07": ["fc380f1d", "pass", 18.69, 16.81],
"bare/v4-09": ["bbf33ec1", "pass", 18.26, 16.65],
"bare/v4-11": ["591b24b8", "pass", 18.21, 16.2],
"bare/v1-f01": ["59705a2c", "pass", 20.08, 17.56],
"bare/v1-f02": ["ae9b5962", "pass", 19.78, 17.3],
"bare/v1-f03": ["3ba35f20", "pass", 20.04, 16.82],
"bare/v1-f04": ["c4ccbf06", "pass", 20.17, 17.2],
"bare/v1-f05": ["8c5032f5", "pass", 19.12, 16.91],
"bare/v1-f06": ["7c55255d", "pass", 19.63, 18.34],
"bare/v1-f07": ["29fa268a", "pass", 18.94, 16.92],
"bare/v1-f08": ["7dd32bbf", "pass", 19.67, 17.17],
"bare/v2-f04": ["5db43a6c", "pass", 19.84, 16.77],
"bare/v2-f06": ["6cd47409", "pass", 19.55, 18.32],
"bare/v2-f07": ["6755bbf6", "pass", 19.7, 16.88],
"bare/v3-f03": ["d4215edf", "pass", 18.92, 17.06],
"bare/v3-f04": ["4f42063d", "pass", 20.05, 16.98],
"bare/v3-f06": ["294e8e44", "pass", 18.29, 17.96],
"bare/v3-f07": ["9f95c357", "pass", 17.85, 17.24],
"bare/v4-f04": ["9002fda8", "pass", 19.84, 17.08],
"bare/v4-f06": ["f2ccbfcc", "pass", 18.29, 17.58],
"bare/v4-f07": ["fc1a21f6", "pass", 18.42, 17.26],
"bare/v4-f08": ["beeea52d", "pass", 19.06, 16.73],
"full/v1-01": ["22a96577", "pass", 17.09, 16.26],
"full/v1-02": ["44074e06", "pass", 19.72, 16.23],
"full/v1-03": ["714c60a4", "pass", 18.73, 16.92],
"full/v1-04": ["3b5a01e8", "pass", 19.4, 16.72],
"full/v1-05": ["ad995fb6", "pass", 19.03, 16.5],
"full/v1-06": ["2f34fd22", "fail", 17.72, 18.03],
"full/v1-07": ["52440c83", "pass", 19.27, 16.55],
"full/v1-08": ["22ea96e4", "pass", 18.63, 16.82],
"full/v1-09": ["6b5b6531", "fail", 17.31, 17.7],
"full/v1-10": ["3faa41fe", "pass", 18.92, 16.86],
"full/v1-11": ["3d262adb", "pass", 17.79, 17.27],
"full/v1-12": ["49f3ca17", "pass", 18.85, 16.4],
"full/v2-01": ["ffe23bf9", "pass", 19.79, 16.53],
"full/v2-03": ["302f0b4c", "pass", 19.12, 16.89],
"full/v2-09": ["7c7a4f64", "pass", 18.02, 17.8],
"full/v2-11": ["f8258147", "pass", 18.11, 17.55],
"full/v2-12": ["53b62310", "pass", 19.79, 16.24],
"full/v3-03": ["b7c3d4f1", "fail", 17.9, 18.4],
"full/v3-05": ["c153dece", "pass", 18.83, 16.59],
"full/v3-06": ["1ac11c50", "fail", 17.99, 18.33],
"full/v3-07": ["12357ad9", "pass", 18.54, 16.2],
"full/v3-09": ["4cf53b74", "fail", 18.09, 18.46],
"full/v3-11": ["025a584c", "pass", 18.5, 17.79],
"full/v3-12": ["0c4cba62", "pass", 18.52, 17.93],
"full/v4-01": ["033dbd6c", "pass", 18.37, 16.11],
"full/v4-03": ["eb241774", "pass", 18.41, 16.54],
"full/v4-07": ["aa70c423", "pass", 18.93, 16.29],
"full/v4-09": ["426b686f", "pass", 17.7, 17.09],
"full/v4-11": ["7ac30231", "pass", 19.07, 16.15],
"full/v1-f01": ["e1a0f052", "pass", 19.92, 16.59],
"full/v1-f02": ["9cd910c1", "pass", 19.14, 16.62],
"full/v1-f03": ["d92c503a", "pass", 20.08, 16.3],
"full/v1-f04": ["a06eeaa8", "pass", 19.26, 16.53],
"full/v1-f05": ["58c46d12", "pass", 18.64, 16.6],
"full/v1-f06": ["d27edb9b", "pass", 18.84, 17.08],
"full/v1-f07": ["37944fe2", "pass", 18.58, 16.32],
"full/v1-f08": ["10b2c78c", "pass", 19.06, 16.34],
"full/v2-f04": ["cea53238", "pass", 19.32, 16.48],
"full/v2-f06": ["6dba5a7d", "pass", 18.73, 17.11],
"full/v2-f07": ["c913b190", "pass", 18.75, 16.55],
"full/v3-f03": ["f8c232e6", "pass", 18.96, 16.5],
"full/v3-f04": ["32ce96a0", "pass", 19.19, 16.54],
"full/v3-f06": ["a126fceb", "fail", 17.81, 18.18],
"full/v3-f07": ["2515da52", "fail", 17.72, 18.42],
"full/v4-f04": ["e2ef2ec4", "pass", 19.05, 16.57],
"full/v4-f06": ["03a3c645", "pass", 18.18, 16.85],
"full/v4-f07": ["ffcab1d4", "pass", 18.65, 16.55],
"full/v4-f08": ["3df256f0", "pass", 19.03, 16.1],
"pair/v2-01/v1-01": ["e8275d86", "A", 17.19, 17.13],
"pair/v1-01/v2-01": ["d7c4ea7d", "A", 17.69, 17.5],
"pair/v2-03/v1-03": ["22a3fd90", "A", 17.75, 16.62],
"pair/v1-03/v2-03": ["21b625e0", "A", 17.6, 17.34],
"pair/v2-03/v3-03": ["e505723f", "A", 19.15, 17.84],
"pair/v3-03/v2-03": ["220cd852", "B", 17.43, 18.57],
"pair/v1-06/v3-06": ["794ec651", "A", 18.37, 18.01],
"pair/v3-06/v1-06": ["abbb7408", "B", 18.13, 18.37],
"pair/v1-07/v3-07": ["77dfb279", "A", 18.29, 17.95],
"pair/v3-07/v1-07": ["95469ebb", "A", 18.28, 18.15],
"pair/v2-11/v1-11": ["5affd972", "B", 18.18, 18.25],
"pair/v1-11/v2-11": ["90c8fe1b", "A", 18.29, 18.28],
"pair/v2-12/v1-12": ["dfbeba75", "B", 17.66, 17.67],
"pair/v1-12/v2-12": ["a9c2cb86", "A", 17.69, 17.68],
"pair/v2-12/v3-12": ["8d5bcc1d", "A", 18.45, 18.17],
"pair/v3-12/v2-12": ["58432668", "B", 17.77, 18.41]
}
""")

_BY_PROMPT = {row[0]: row[1] for row in RUNS.values()}


def ask_judge(prompt):
    """The recorded reply to this very prompt. One changed character and there is no recording."""
    mark = hashlib.sha256(prompt.encode()).hexdigest()[:8]
    if mark not in _BY_PROMPT:
        why = ("The rubric (RUBRIC) is not in it." if RUBRIC not in prompt else
               "The six worked examples (examples) are not in it." if EXAMPLES_TEXT not in prompt else
               "It must end with 'Verdict:', with nothing after it." if not prompt.endswith("\nVerdict:") else
               "All parts are there. Check their order and the blank lines between them.")
        raise LookupError(f"No recording for this prompt. {why}")
    return _BY_PROMPT[mark]


def judged(prompt_name, case):
    return verdict(RUNS[f"{prompt_name}/{case['id']}"][1])


def lean(prompt_name, case):
    _, _, score_pass, score_fail = RUNS[f"{prompt_name}/{case['id']}"]
    return round(score_fail - score_pass, 2)
